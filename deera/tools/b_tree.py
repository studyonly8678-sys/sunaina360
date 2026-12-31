# trees/palms from NDVI + mapped trees, avoiding roads and buildings
import sys;sys.path.insert(0,'.')
from geo import *
import pickle,time,collections
import rasterio.features as rf
from affine import Affine
from scipy import ndimage as ni
t0=time.time()
d='20261005';R=np.load(f'../data/s2_{d}_B04.npy').astype(np.float32);N=np.load(f'../data/s2_{d}_B08.npy').astype(np.float32);G=np.load(f'../data/s2_{d}_B03.npy').astype(np.float32)
nd=(N-R)/(N+R+1);L=np.load('../data/landr.npy')
nd[L==0]=0;nd=ni.gaussian_filter(nd,.6)
edges,_=pickle.load(open('../data/edges2.pkl','rb'));bl=pickle.load(open('../data/bld.pkl','rb'));cells,_=pickle.load(open('../data/cells.pkl','rb'))
rng=np.random.default_rng(3)
# occupancy per 2 m in tiles would be big: use distance tests through a 2.5 m raster per 5 km window
x=[];z=[];v=[]
rr,cc=np.nonzero(nd>.2)
print('green px',len(rr),np.percentile(nd[L>0],[50,90,97,99]))
val=nd[rr,cc];k=np.where(val>.42,2.2,np.where(val>.3,1.1,.28));n=rng.poisson(k*np.clip((val-.16)*3.2,0,1))
ii=np.repeat(np.arange(len(rr)),n);px=E0+(cc[ii]+rng.random(len(ii)))*10-OX;pz=OZ-(N1-(rr[ii]+rng.random(len(ii)))*10)
P=np.column_stack([px,pz]);val=val[ii]
lb,lg=load('land',50.31);lc=lb['class'].to_pylist();lg=shapely.transform(lg,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]]))
T=[];
for i in range(len(lc)):
    if lc[i]=='tree' and lg[i].geom_type=='Point':T.append((lg[i].x,lg[i].y))
    elif lc[i]=='tree_row' and lg[i].geom_type=='LineString':
        m=max(2,int(lg[i].length/7));T+=[(q.x,q.y) for q in shapely.line_interpolate_point(lg[i],np.linspace(0,lg[i].length,m))]
T=np.array(T);print('mapped trees',len(T),'ndvi trees',len(P))
kind=np.concatenate([np.zeros(len(T),int),np.where(val>.42,1,np.where(val>.3,2,3))]);P=np.vstack([T,P])
from shapely.strtree import STRtree
RL=[shapely.LineString(e['p']) for e in edges];hw=np.array([e['hw'] for e in edges]);TR=STRtree(RL)
q=TR.query(shapely.points(P),predicate='dwithin',distance=8.6);dd=shapely.distance(shapely.points(P)[q[0]],np.array(RL,object)[q[1]])
bad=np.zeros(len(P),bool);bad[q[0][dd<hw[q[1]]+1.1]]=True
TB=STRtree([shapely.Polygon(o['p']) for o in bl]);q=TB.query(shapely.points(P),predicate='dwithin',distance=1.4);bad[q[0]]=True
pit=[p for c in cells.values() for t,p in c['use'] if t in(2,4,10,13,14,16,19)];TP=STRtree(pit);q=TP.query(shapely.points(P),predicate='within');m=np.ones(len(P),bool);m[:len(T)]=False;bad[q[0]]|=m[q[0]]
P=P[~bad];kind=kind[~bad]
# thin overcrowded spots
o=np.random.default_rng(1).permutation(len(P));o=np.concatenate([o[kind[o]==0],o[kind[o]!=0]]);seen=set();keep=[]
for i in o:
    c=(int(P[i,0]//4.2),int(P[i,1]//4.2))
    if c in seen:continue
    seen.add(c);keep.append(i)
keep=np.array(keep);P=P[keep];kind=kind[keep]
print('trees',len(P),collections.Counter(kind.tolist()),time.time()-t0)
pickle.dump((P,kind),open('../data/trees.pkl','wb'))
