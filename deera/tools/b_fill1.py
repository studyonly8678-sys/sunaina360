# where is the ground built up? learned from the satellite photo, using well-mapped blocks as examples
import sys;sys.path.insert(0,'.')
import numpy as np,pickle,time
from scipy import ndimage as ni
from PIL import Image,ImageDraw
from sklearn.ensemble import HistGradientBoostingClassifier as HGB
t0=time.time();E0,N1=428000,2916000
X0,Z0,X1,Z1=-22000,-20000,14000,22000;W,H=(X1-X0)//10,(Z1-Z0)//10
c0=(X0+455000-E0)//10;r0=(N1-(2893000-Z0))//10
B=[np.load(f'../data/s2_20261005_{b}.npy',mmap_mode='r')[r0:r0+H,c0:c0+W].astype(np.float32) for b in('B02','B03','B04','B08')]
land=np.load('../data/landr.npy',mmap_mode='r')[r0:r0+H,c0:c0+W]>.9
bl=pickle.load(open('../data/bld.pkl','rb'));ed,_=pickle.load(open('../data/edges2.pkl','rb'));cells,_=pickle.load(open('../data/cells.pkl','rb'))
def raster(draw,s=2):
    I=Image.new('L',(W*s,H*s),0);d=ImageDraw.Draw(I);k=s/10;draw(d,lambda P:[((x-X0)*k,(z-Z0)*k) for x,z in P]);return np.asarray(I).reshape(H,s,W,s).mean((1,3))/255
cov=raster(lambda d,q:[d.polygon(q(o['mr'] if o['mr'] is not None else o['p']),fill=255) for o in bl if o['t'] not in(7,12)],5)
road=raster(lambda d,q:[d.line(q(e['p']),fill=255,width=max(1,int(e['hw']*2*.2))) for e in ed if 4<=e['c']<=8],2)
OPEN={1,2,3,4,6,7,9,10,11,12,13,14,16,17,20}
def us(d,q):
    for(i,j),c in cells.items():
        for t,p in c['use']:
            if t in OPEN:
                for g in getattr(p,'geoms',[p]):d.polygon(q(np.array(g.exterior.coords)),fill=255)
use=raster(us,2)
m=[ni.uniform_filter(b,3) for b in B];br=(B[0]+B[1]+B[2])/3;nd=(B[3]-B[2])/(B[3]+B[2]+1)
F=[*m,ni.uniform_filter(nd,3)]
for w in(5,9):
    a=ni.uniform_filter(br,w);F+=[a,np.sqrt(np.maximum(ni.uniform_filter(br*br,w)-a*a,0))/(a+100)]
F+=[ni.gaussian_gradient_magnitude(br,1)/(a+100),ni.uniform_filter(B[3]/(B[2]+1),5),ni.minimum_filter(br,5)/(a+100),ni.maximum_filter(br,5)/(a+100)]
F=np.dstack(F).astype(np.float32);print('features',F.shape,round(time.time()-t0,1))
c5=ni.uniform_filter(cov,7);far=ni.distance_transform_edt(cov<.05)*10;fr=ni.distance_transform_edt(road<.1)*10
pos=land&(c5>.33)&(use<.1);neg=land&(((far>70)&(fr>70))|(use>.95))
rs=np.random.default_rng(1);ip=np.flatnonzero(pos);in_=np.flatnonzero(neg);n=120000;ip=rs.choice(ip,min(n,len(ip)),False);in_=rs.choice(in_,min(n,len(in_)),False)
Xt=F.reshape(-1,F.shape[2]);idx=np.r_[ip,in_];y=np.r_[np.ones(len(ip)),np.zeros(len(in_))];k=rs.permutation(len(idx));a=k[:len(k)*3//4];b=k[len(k)*3//4:]
clf=HGB(max_iter=140,learning_rate=.12).fit(Xt[idx[a]],y[a]);print('held-out accuracy',round(clf.score(Xt[idx[b]],y[b]),3),round(time.time()-t0,1))
P=np.zeros(W*H,np.float32);l=np.flatnonzero(land.ravel()&(fr.ravel()<150));P[l]=clf.predict_proba(Xt[l])[:,1];P=ni.gaussian_filter(P.reshape(H,W),1.2);np.save('../data/urban.npy',P);np.save('../data/cov10.npy',cov.astype(np.float32))
u=(P>.6)&(use<.3);print('urban km2',u.sum()/1e4,'covered share there',round(float(cov[u].mean()),3),round(time.time()-t0,1))
def show(cx,cz,w,h,o):
    a=slice((cz-h//2-Z0)//10,(cz+h//2-Z0)//10),slice((cx-w//2-X0)//10,(cx+w//2-X0)//10);r=np.clip((np.dstack([B[2][a],B[1][a],B[0][a]])-300)/4200,0,1)**.6;q=r.copy();q[...,0]=np.where(u[a],q[...,0]*.5+.5,q[...,0]);q[...,2]=np.where(cov[a]>.3,1,q[...,2]);S=np.vstack([r,q]);Image.fromarray((S*255).astype(np.uint8)).resize((1000,int(1000*h/w)*2)).save(o)
show(3000,-8000,5000,2600,'../data/p3.png');show(1500,3500,6000,3000,'../data/p4.png')
