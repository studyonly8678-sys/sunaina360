# add plausible houses where the photo shows a built-up block but the footprint data has holes
import sys;sys.path.insert(0,'.')
import numpy as np,pickle,time,math,collections,os
from PIL import Image,ImageDraw
from numba import njit
from scipy.spatial import cKDTree
from concurrent.futures import ProcessPoolExecutor
bl=pickle.load(open('../data/bld2.pkl','rb'));ed,_=pickle.load(open('../data/edges2.pkl','rb'));cells,_=pickle.load(open('../data/cells.pkl','rb'));U=np.load('../data/urban.npy');X0,Z0=-22000,-20000
from scipy import ndimage as ni
PR=np.load('../data/cov_pred.npy');CR=np.load('../data/cov_real.npy');old=np.zeros(PR.shape,np.float32)
for o in bl:
    if o['t']==5:
        r,c=int((o['z']-Z0)/10),int((o['x']-X0)/10)
        if 0<=r<PR.shape[0] and 0<=c<PR.shape[1]:old[r,c]=1
OLD=ni.uniform_filter(old,25)*625>=3
# only where the 2026 picture shows roofs and the footprint data is clearly short of them
Pm,Cm=ni.uniform_filter(PR,7),ni.uniform_filter(CR,7);land=np.load('../data/landr.npy',mmap_mode='r')[(2916000-(2893000-Z0))//10:(2916000-(2893000-Z0))//10+PR.shape[0],(X0+455000-428000)//10:(X0+455000-428000)//10+PR.shape[1]]>.9;inl=ni.binary_erosion(land,iterations=3)
W=inl&(ni.gaussian_filter(PR,.6)>np.where(OLD,.20,.40))&(CR<.35)&np.where(OLD,(Pm>.24)&(Cm<Pm+.30),(Pm>.27)&(Cm<Pm-.06));W=ni.binary_opening(W,iterations=1);print('to fill km2',W.sum()/1e4,'old',(W&OLD).sum()/1e4)
import shapely,pyarrow.parquet as pq
from geo import T as TR,OX,OZ
def parkings():
    t=pq.read_table('../real/osm_points_of_interest.parquet',columns=['amenity','geom']).to_pylist();g=shapely.from_wkb([q['geom'] for q in t if q['amenity'] in('parking','parking_space','grave_yard')]);g=[q for q in g if q.geom_type.endswith('Polygon')];g=shapely.transform(np.array(g,object),lambda p:np.column_stack(TR.transform(p[:,0],p[:,1])));return shapely.transform(g,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]]))
S=1024;M=40;N=S+2*M
key=lambda x,z:(math.floor(x/S),math.floor(z/S))
bb=collections.defaultdict(list);eb=collections.defaultdict(list);ub=collections.defaultdict(list)
for o in bl:
    i,j=key(o['x'],o['z'])
    for a in(-1,0,1):
        for b in(-1,0,1):
            if (i+a)*S-M-60<o['x']<(i+a+1)*S+M+60 and (j+b)*S-M-60<o['z']<(j+b+1)*S+M+60:bb[(i+a,j+b)].append(o)
for e in ed:
    P=e['p'];lo=P.min(0)-60;hi=P.max(0)+60
    for i in range(math.floor(lo[0]/S),math.floor(hi[0]/S)+1):
        for j in range(math.floor(lo[1]/S),math.floor(hi[1]/S)+1):eb[(i,j)].append(e)
OPEN={1,2,3,4,6,7,8,9,10,11,12,13,14,16,17,19}
for(i,j),c in cells.items():
    for t,p in c['use']:
        if t in OPEN:
            for g in getattr(p,'geoms',[p]):
                q=np.array(g.exterior.coords)
                for k in{key(q[:,0].min()-M,q[:,1].min()-M),key(q[:,0].max()+M,q[:,1].min()-M),key(q[:,0].min()-M,q[:,1].max()+M),key(q[:,0].max()+M,q[:,1].max()+M)}:ub[k].append(q)
from geo import load
def grounds():
    lb,lg=load('land_use',50.31);cl=lb['class'].to_pylist();lg=shapely.transform(lg,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]]));w={'school','university','college','hospital','cemetery','park','pitch','playground','garden','golf_course','stadium','recreation_ground','military','base','airfield','naval_base','plaza','grass','construction','brownfield','greenfield','landfill','zoo','theme_park','water_park','resort','beach_resort','religious','fairground','clinic','track','marina','industrial','works'}
    return [g for c,g in zip(cl,lg) if c in w and g.geom_type.endswith('Polygon')]
for p in list(parkings())+grounds():
    for g in getattr(p,'geoms',[p]):
        q=np.array(g.exterior.coords)
        for k in{key(q[:,0].min()-M,q[:,1].min()-M),key(q[:,0].max()+M,q[:,1].min()-M),key(q[:,0].min()-M,q[:,1].max()+M),key(q[:,0].max()+M,q[:,1].max()+M)}:ub[k].append(q)
PO=collections.defaultdict(list)
_s=[p for p in pickle.load(open('../data/poi.pkl','rb')) if p['k']<100 and p['src']=='osm'];_b=shapely.STRtree([shapely.Polygon(o['p']) for o in bl]);_q=np.array([shapely.Point(p['x'],p['z']) for p in _s],object);_h=set(_b.query(_q,predicate='dwithin',distance=9.)[0].tolist())
for n_,p in enumerate(_s):
    if n_ not in _h:PO[key(p['x'],p['z'])].append((p['x'],p['z']))
print('mapped shops without any footprint',sum(map(len,PO.values())))
live=[o for o in bl if o['t'] in(0,1,4,5) and o['a']>45 and o['a']<900];tree=cKDTree([(o['x'],o['z']) for o in live])
@njit(cache=True)
def free(O,cx,cz,ux,uz,hw,hd):
    n=0;b=0;a=-hw
    while a<=hw:
        c=-hd
        while c<=hd:
            x=int(cx+ux*a-uz*c);z=int(cz+uz*a+ux*c);n+=1
            if x<0 or z<0 or x>=O.shape[1] or z>=O.shape[0] or O[z,x]:b+=1
            c+=.9
        a+=.9
    return b/n
@njit(cache=True)
def mark(O,cx,cz,ux,uz,hw,hd):
    a=-hw
    while a<=hw:
        c=-hd
        while c<=hd:
            x=int(cx+ux*a-uz*c);z=int(cz+uz*a+ux*c)
            if 0<=x<O.shape[1] and 0<=z<O.shape[0]:O[z,x]=1
            c+=.6
        a+=.6
def urb(x,z):
    c=int((x-X0)/10);r=int((z-Z0)/10);return float(W[r,c]) if 0<=r<W.shape[0] and 0<=c<W.shape[1] else 0
def roof(x,z,ux,uz,f,dp):
    n=0;s=0
    for a in(-.3,0,.3):
        for c in(-.3,0,.3):
            X=x+ux*a*f-uz*c*dp;Y=z+uz*a*f+ux*c*dp;k=int((X-X0)/10);r=int((Y-Z0)/10)
            if 0<=r<W.shape[0] and 0<=k<W.shape[1]:s+=PR[r,k];n+=1
    return s/max(1,n)
def isold(x,z):
    c=int((x-X0)/10);r=int((z-Z0)/10);return 0<=r<W.shape[0] and 0<=c<W.shape[1] and OLD[r,c]
def tile(k):
    i,j=k;ox,oz=i*S-M,j*S-M;I=Image.new('L',(N,N),0);d=ImageDraw.Draw(I);q=lambda P:[(x-ox,z-oz) for x,z in P]
    for c in ub.get(k,[]):d.polygon(q(c),fill=1)
    for o in bb.get(k,[]):p=q(o['mr'] if o['mr'] is not None else o['p']);d.polygon(p,fill=1);d.line(p+[p[0]],fill=1,width=2 if o['t']==5 or isold(o['x'],o['z']) else 6)
    for e in eb.get(k,[]):d.line(q(e['p']),fill=1,width=int(round(2*(e['hw']+(7 if e['c']<=2 else 3.5 if e['c']==3 else 1.6 if e['c']<=7 else .4)))),joint='curve')
    O=np.array(I);rs=np.random.default_rng(abs(hash(k))%2**31);out=[]
    def style(x,z):
        dd,ii=tree.query((x,z),k=14,distance_upper_bound=170);ii=[v for v in ii if v<len(live)]
        if len(ii)<3:return None
        o=live[ii[rs.integers(len(ii))]];md=float(np.median([live[v]['a'] for v in ii]));return o['t'],o['h'],min(19.,max(8.5,math.sqrt(md)))
    def put(x,z,ux,uz,f,dp,st,force=False):
        if not(i*S<=x<(i+1)*S and j*S<=z<(j+1)*S):return False
        if force:
            if free(O,x-ox,z-oz,ux,uz,f/2,dp/2)>.10:return False
        elif urb(x,z)<.55 or roof(x,z,ux,uz,f,dp)<(.20 if isold(x,z) else .41) or free(O,x-ox,z-oz,ux,uz,f/2,dp/2)>.03:return False
        g=.4 if isold(x,z) else 1.6;mark(O,x-ox,z-oz,ux,uz,f/2+g,dp/2+g);v=np.array([ux,uz]);w=np.array([-uz,ux]);c=np.array([x,z]);a,b=v*f/2,w*dp/2
        t,h=st[0],st[1]
        out.append(dict(est=1,sh=1 if force else 0,t=0 if t==4 and not force else t,h=float(h),p=np.array([c-a-b,c+a-b,c+a+b,c-a+b]),mr=np.array([c-a-b,c+a-b,c+a+b,c-a+b]),a=f*dp,n='',x=x,z=z));return True
    for x,z in PO.get(k,[]):
        b=None
        for e in eb.get(k,[]):
            if not 3<=e['c']<=9:continue
            P=e['p'];A=P[:-1];V=P[1:]-A;L2=(V**2).sum(1)+1e-9;tt=np.clip(((np.array([x,z])-A)*V).sum(1)/L2,0,1);F=A+V*tt[:,None];dd=np.hypot(F[:,0]-x,F[:,1]-z);m=int(dd.argmin())
            if dd[m]<26 and (b is None or dd[m]-e['hw']<b[0]):b=(dd[m]-e['hw'],F[m],V[m]/math.sqrt(L2[m]),e['hw'])
        if b is None:continue
        _,F,u,hw=b;nn=np.array([-u[1],u[0]]);s=np.sign((x-F[0])*nn[0]+(z-F[1])*nn[1]) or 1;ok=False
        for W_ in(9.5,7.5,5.5):
            for D in(10.,7.5,5.5):
                for sh in(0,2.5,-2.5,5,-5):
                    for g in(1.9,1.0):
                        c=F+u*sh+nn*s*(hw+g+D/2)
                        if put(c[0],c[1],u[0],u[1],W_,D,(4,8.0,W_),True):ok=True;break
                    if ok:break
                if ok:break
            if ok:break
    wz=W[max(0,(j*S-Z0)//10):((j+1)*S-Z0)//10,max(0,(i*S-X0)//10):((i+1)*S-X0)//10]
    if not wz.any():return out
    def nearw(e):
        for p in e['p'][::3]:
            r,c=int((p[1]-Z0)/10),int((p[0]-X0)/10)
            if W[max(0,r-4):r+5,max(0,c-4):c+5].any():return True
        return False
    E=[e for e in eb.get(k,[]) if 3<=e['c']<=8 and e['L']>14 and nearw(e)];E.sort(key=lambda e:e['c'])
    for row in range(3):
        for e in E:
            P=e['p'];sg=np.diff(P,axis=0);L=np.hypot(*sg.T);cs=np.r_[0,np.cumsum(L)];T=cs[-1]
            for side in(-1,1):
                s=3.+rs.random()*3
                while s<T-4:
                    n=min(len(L)-1,int(np.searchsorted(cs,s,'right')-1));u=sg[n]/(L[n] or 1);b=P[n]+u*(s-cs[n]);nn=np.array([-u[1],u[0]])*side
                    if urb(*(b+nn*(e['hw']+9+row*14)))<.5:s+=8;continue
                    st=style(*(b+nn*14))
                    if st is None:s+=25;continue
                    f=st[2]*(.8+rs.random()*.5);dp=st[2]*(.85+rs.random()*.5);ok=False
                    for kf in(1,.72,.52):
                        F,D=max(6.,f*kf),max(6.,dp*kf);off=e['hw']+2.1+rs.random()*1.2+D/2+row*(st[2]*1.12+(1.2 if isold(*b) else 4.5));m=b+u*F/2+nn*off
                        if put(m[0],m[1],u[0],u[1],F,D,st):s+=F+(.5 if isold(*m) else 3.4);ok=True;break
                    if not ok:s+=3.2
    # what is still open inside deep blocks
    for _ in range(1500):
        x=i*S+rs.random()*S;z=j*S+rs.random()*S
        if urb(x,z)<.62 or O[int(z-oz),int(x-ox)]:continue
        st=style(x,z)
        if st is None:continue
        dd,ii=tree.query((x,z),k=1);o=live[ii]['mr'] if live[ii]['mr'] is not None else None
        if o is None:continue
        u=o[1]-o[0];u=u/(np.hypot(*u) or 1);f=st[2]*(.7+rs.random()*.5);put(x,z,u[0],u[1],f,f*(.8+rs.random()*.4),st)
    return out
if __name__=='__main__':
    t0=time.time();free(np.zeros((4,4),np.uint8),1.,1.,1.,0.,1.,1.);mark(np.zeros((4,4),np.uint8),1.,1.,1.,0.,1.,1.)
    ks=[k for k in eb if any(True for _ in bb.get(k,[])) and X0//S<=k[0]<14000//S and Z0//S<=k[1]<22000//S];ks=[k for k in ks if PO.get(k) or W[max(0,(k[1]*S-Z0)//10):((k[1]+1)*S-Z0)//10,max(0,(k[0]*S-X0)//10):((k[0]+1)*S-X0)//10].sum()>4]
    with ProcessPoolExecutor(4) as ex:R=[o for r in ex.map(tile,ks,chunksize=4) for o in r]
    print('for shops',sum(o['sh'] for o in R));print('tiles',len(ks),'had',len(bl),'added',len(R),collections.Counter(o['t'] for o in R),round(time.time()-t0,1),'s')
    [o.update(est=1) for o in R];pickle.dump(bl+R,open('../data/bld3.pkl','wb'));print('done')
