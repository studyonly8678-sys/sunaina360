# land, water and land-use polygons, clipped per 512 m cell; trees from NDVI
import sys;sys.path.insert(0,'.')
from geo import *
from codec import CELL
import pickle,collections,time,math
from shapely.strtree import STRtree
from shapely.geometry import box as bx
t0=time.time()
tf=lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]])
land=pickle.load(open('../data/land.pkl','rb'));edges,_=pickle.load(open('../data/edges2.pkl','rb'))
X0,X1,Z0,Z1=-53,56,-45,131
def polys(g):
    if g.is_empty:return []
    if g.geom_type=='Polygon':return [g]
    return [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
landS=shapely.make_valid(land.simplify(1.2));
wb,wg=load('water',50.31);wc=wb['class'].to_pylist();ws=wb['subtype'].to_pylist();wg=shapely.transform(wg,tf)
U=[]   # (type, polygon, priority order)
def add(t,p,tol=.8,mn=25):
    for q in polys(shapely.make_valid(p)):
        q=q.simplify(tol)
        for r in polys(shapely.make_valid(q)):
            if r.area>mn:U.append((t,r))
for i in range(len(wc)):
    if wg[i].geom_type.endswith('Polygon') and ws[i] not in('ocean','physical'):add(10,wg[i],.4,8)
    elif wc[i]=='canal' and wg[i].geom_type=='LineString':add(10,wg[i].buffer(1.6),.4,8)
lb,lg=load('land_use',50.31);lc=lb['class'].to_pylist();lg=shapely.transform(lg,tf)
LU={'grass':1,'garden':1,'park':1,'pitch':2,'farmland':3,'orchard':3,'farmyard':3,'plant_nursery':3,'meadow':1,'allotments':3,'industrial':5,'works':5,'cemetery':9,'grave_yard':9,'golf_course':11,'fairway':11,'green':11,'tee':11,'rough':11,'driving_range':11,'bunker':6,'water_hazard':10,'construction':12,'greenfield':12,'brownfield':12,'landfill':12,'school':15,'university':15,'college':15,'kindergarten':15,'retail':18,'commercial':18,'pedestrian':8,'plaza':8,'playground':8,'track':19,'recreation_ground':1,'stadium':8,'beach_resort':6,'flowerbed':1,'schoolyard':15,'hospital':18}
for i in range(len(lc)):
    if lc[i] in LU and lg[i].geom_type.endswith('Polygon'):add(LU[lc[i]],lg[i])
nb,ng=load('land',50.31);nc=nb['class'].to_pylist();ng=shapely.transform(ng,tf)
NU={'beach':6,'sand':6,'wood':3,'forest':3,'scrub':20,'heath':20,'wetland':17,'bare_rock':7,'grassland':1,'grass':1,'shingle':6}
for i in range(len(nc)):
    if nc[i] in NU and ng[i].geom_type.endswith('Polygon') and ng[i].area<3e7:add(NU[nc[i]],ng[i])
ib,ig=load('infrastructure',50.31);ic=ib['class'].to_pylist();ig=shapely.transform(ig,tf)
for i in range(len(ic)):
    if ic[i]=='parking' and ig[i].geom_type.endswith('Polygon'):add(4,ig[i])
    elif ic[i]=='apron' and ig[i].geom_type.endswith('Polygon'):add(13,ig[i])
    elif ic[i]=='runway' and ig[i].geom_type=='LineString':add(14,ig[i].buffer(29,cap_style='flat'))
    elif ic[i]=='taxiway' and ig[i].geom_type=='LineString':add(16,ig[i].buffer(11,cap_style='flat'))
    elif ic[i]=='fountain' and ig[i].geom_type.endswith('Polygon'):add(10,ig[i],.3,4)
ORD=[12,5,18,15,3,20,17,1,6,7,9,11,19,8,4,13,16,14,2,10]
U.sort(key=lambda a:(ORD.index(a[0]),-a[1].area))
print(collections.Counter(t for t,_ in U),time.time()-t0)
piers=[]
for i in range(len(ic)):
    if ic[i] in('pier','breakwater'):
        if ig[i].geom_type.endswith('Polygon'):piers.append(('p' if ic[i]=='pier' else 'b',ig[i].simplify(.4)))
        elif ig[i].geom_type=='LineString':piers.append(('p' if ic[i]=='pier' else 'b',ig[i].buffer(1.6 if ic[i]=='pier' else 4,cap_style='flat').simplify(.3)))
# natural shoreline test: far from roads and buildings, or next to a beach
bl=pickle.load(open('../data/bld.pkl','rb'))
from scipy.spatial import cKDTree
K=cKDTree(np.vstack([np.array([[o['x'],o['z']] for o in bl]),np.vstack([e['p'] for e in edges if e['c']<9])]))
beach=[p for t,p in U if t==6];TB=STRtree(beach)
cells={}
cb=[(i,j) for i in range(X0,X1+1) for j in range(Z0,Z1+1)]
CB=[bx(i*CELL,j*CELL,(i+1)*CELL,(j+1)*CELL) for i,j in cb]
shapely.prepare(landS);it=shapely.intersects(landS,np.array(CB,object));wi=shapely.contains(landS,np.array(CB,object))
for k,(i,j) in enumerate(cb):
    if wi[k]:cells[(i,j)]=dict(land=1,use=[])
    elif it[k]:
        q=polys(shapely.intersection(landS,CB[k]));q=[p for p in q if p.area>20]
        if q:cells[(i,j)]=dict(land=q,use=[])
TU=STRtree([p for _,p in U]);kk=list(cells);q=TU.query(np.array([bx(i*CELL,j*CELL,(i+1)*CELL,(j+1)*CELL) for i,j in kk],object),predicate='intersects')
o=np.lexsort((q[1],q[0]))
for a,r in zip(q[0][o],q[1][o]):
    i,j=kk[a]
    for p in polys(shapely.intersection(U[r][1],bx(i*CELL,j*CELL,(i+1)*CELL,(j+1)*CELL))):
        if p.area>6:cells[(i,j)]['use'].append((U[r][0],p))
for t,p in piers:
    c=p.centroid
    key=(math.floor(c.x/CELL),math.floor(c.y/CELL))
    cells.setdefault(key,dict(land=[],use=[])).setdefault('pier',[]).append((t,p))
pts=[];own=[]
for k,c in cells.items():
    if c['land']!=1:
        for n,p in enumerate(c['land']):
            for r,ring in enumerate([p.exterior]+list(p.interiors)):
                co=np.array(ring.coords)[:-1];pts.append(co);own.append((k,n,r,len(co)))
A=np.vstack(pts);d,_=K.query(A,distance_upper_bound=400);nat=d>70
near=TB.query(shapely.points(A),predicate='dwithin',distance=12);nat[near[0]]=True
s=0;flags={}
for (k,n,r,l) in own:flags[(k,n,r)]=nat[s:s+l];s+=l
print('cells',len(cells),'mixed',sum(1 for c in cells.values() if c['land']!=1),'coast pts',len(A),time.time()-t0)
pickle.dump((cells,flags),open('../data/cells.pkl','wb'))
