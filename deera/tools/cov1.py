# how much of every 10 m square is roof? learned from well-mapped blocks, tested on blocks it has never seen
import sys;sys.path.insert(0,'.')
import numpy as np,pickle,time
from scipy import ndimage as ni
from PIL import Image,ImageDraw
from sklearn.ensemble import HistGradientBoostingRegressor as HGR
t0=time.time();E0,N1=428000,2916000;X0,Z0,X1,Z1=-22000,-20000,14000,22000;W,H=(X1-X0)//10,(Z1-Z0)//10;c0=(X0+455000-E0)//10;r0=(N1-(2893000-Z0))//10
B=[np.load(f'../data/s2_20261005_{b}.npy',mmap_mode='r')[r0:r0+H,c0:c0+W].astype(np.float32) for b in('B02','B03','B04','B08')]
land=np.load('../data/landr.npy',mmap_mode='r')[r0:r0+H,c0:c0+W]>.9
bl=pickle.load(open('../data/bld0.pkl','rb'))
s=5;I=Image.new('L',(W*s,H*s),0);d=ImageDraw.Draw(I)
for o in bl:
    if o['t'] in(7,12):continue
    d.polygon([((x-X0)*s/10,(z-Z0)*s/10) for x,z in (o['mr'] if o['mr'] is not None else o['p'])],fill=255)
cov=np.asarray(I).reshape(H,s,W,s).mean((1,3))/255;np.save('../data/cov_real.npy',cov.astype(np.float32))
br=(B[0]+B[1]+B[2])/3;nd=(B[3]-B[2])/(B[3]+B[2]+1);big=[]
for w in(3,5,9,15):
    a=ni.uniform_filter(br,w);big+=[a,np.sqrt(np.maximum(ni.uniform_filter(br*br,w)-a*a,0))/(a+100),ni.uniform_filter(nd,w)]
big+=[ni.gaussian_gradient_magnitude(br,1)/(br+100),(B[0]-B[2])/(br+1)]
R=[(dz,dx,b) for dz in range(-2,3) for dx in range(-2,3) for b in((br,) if max(abs(dx),abs(dz))==2 else B)]
def feat(ix):
    r,c=np.divmod(ix,W);O=np.empty((len(ix),len(R)+len(big)),np.float32)
    for k,(dz,dx,b) in enumerate(R):O[:,k]=b[np.clip(r+dz,0,H-1),np.clip(c+dx,0,W-1)]
    for k,b in enumerate(big):O[:,len(R)+k]=b.ravel()[ix]
    return O
print('features',len(R)+len(big),round(time.time()-t0,1))
blk=50;bi=(np.arange(H)[:,None]//blk)*1000+(np.arange(W)[None]//blk);m=ni.uniform_filter(cov.astype(np.float32),25);good=land&(m>.20)&(m<.75)
rs=np.random.default_rng(2);u=np.unique(bi);test=np.isin(bi,rs.choice(u,len(u)//4,False))
tr=np.flatnonzero(good&~test);te=np.flatnonzero(good&test);print('pixels',len(tr),len(te));tr=rs.choice(tr,min(200000,len(tr)),False)
# open ground as well, so that empty land is known to be empty
neg=np.flatnonzero(land&(ni.uniform_filter(cov.astype(np.float32),15)<.002)&~test);neg=rs.choice(neg,40000,False)
ix=np.r_[tr,neg];y=cov.ravel()[ix]
g=HGR(max_iter=200,learning_rate=.1,max_leaf_nodes=48,l2_regularization=1.).fit(feat(ix),y);print('fit',round(time.time()-t0,1))
p=np.zeros(W*H,np.float32);l=np.flatnonzero(land.ravel());
for a in range(0,len(l),1500000):p[l[a:a+1500000]]=g.predict(feat(l[a:a+1500000]))
p=np.clip(p,0,1).reshape(H,W);np.save('../data/cov_pred.npy',p)
r=lambda a,b:np.corrcoef(a,b)[0,1];c=cov.ravel()[te];q=p.ravel()[te];print('held-out 10 m corr %.2f mae %.3f'%(r(c,q),np.abs(c-q).mean()))
for w in(3,5,9):print('held-out window',w*10,'m corr %.2f'%r(ni.uniform_filter(cov.astype(np.float32),w).ravel()[te],ni.uniform_filter(p,w).ravel()[te]))
print('done',round(time.time()-t0,1))
