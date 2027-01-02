# Places where people gather outdoors, all from the open map: sports pitches, playgrounds, parks, beaches, building sites, bus stops.
# writes data/scenes.json: {"p":[pitch rows],"g":[playgrounds],"k":[parks],"b":[beaches],"c":[building sites],"s":[bus stops]}
# run: python3 -I b_scene.py <folder with the parquet files> <deera folder>
import sys,json,math,random
import numpy as np,shapely,pyarrow.parquet as pq
from shapely import STRtree
from pyproj import Transformer
D,OUT=sys.argv[1].rstrip('/')+'/',sys.argv[2].rstrip('/')+'/data/scenes.json'
OX,OZ=455000,2893000
T=Transformer.from_crs(4326,32639,always_xy=True)
def tf(g):return shapely.transform(g,lambda p:np.column_stack([np.array(T.transform(p[:,0],p[:,1])[0])-OX,OZ-np.array(T.transform(p[:,0],p[:,1])[1])]))
def read(n,cols=('class','source_tags','names')):
    t=pq.read_table(D+n+'.parquet');g=tf(shapely.make_valid(shapely.from_wkb(t['geometry'].to_pylist())));return[t[c].to_pylist() if c in t.column_names else [None]*t.num_rows for c in cols]+[g]
# Bahrain itself (with its waters), nothing of the neighbours
t=pq.read_table(D+'division_area.parquet');sub=t['subtype'].to_pylist();cc=t['country'].to_pylist();gg=t['geometry'].to_pylist()
BH=tf(shapely.make_valid(shapely.union_all([shapely.from_wkb(w) for w,s,c in zip(gg,sub,cc) if c=='BH' and s in('country','region','dependency')])));shapely.prepare(BH)
bc,_,bn,bg=read('building');bt=STRtree(bg)
def free(x,z,r):
    q=shapely.Point(x,z).buffer(r);return len(bt.query(q,predicate='intersects'))==0
def rect(g):
    p=shapely.get_coordinates(shapely.minimum_rotated_rectangle(g))[:4];a,b=p[1]-p[0],p[2]-p[1];la,lb=math.hypot(*a),math.hypot(*b)
    if la<lb:a,la,lb=b,lb,la
    c=p.mean(0);return float(c[0]),float(c[1]),math.atan2(a[1],a[0]),la,lb
random.seed(7);o=dict(p=[],g=[],k=[],b=[],c=[],s=[])
cl,tg,nm,g=read('land_use')
SP={'soccer':0,'football':0,'five-a-side':0,'tennis':1,'basketball':2,'volleyball':3,'cricket':4,'padel':5,'multi':6,'skateboard':7}
def inner(G,step,edge,n):
    """points inside a shape, apart from each other, away from its edge and from houses"""
    G=G.buffer(-edge);L=[]
    if G.is_empty:return L
    x0,z0,x1,z1=G.bounds;shapely.prepare(G)
    for _ in range(n*60):
        x,z=random.uniform(x0,x1),random.uniform(z0,z1)
        if G.contains(shapely.Point(x,z)) and all(math.hypot(x-a,z-b)>step for a,b in L) and free(x,z,2.5):
            L.append((x,z))
            if len(L)>=n:break
    return L
for c,q,n,s in zip(cl,tg,nm,g):
    if s.is_empty or not BH.intersects(s):continue
    if c=='pitch':
        sp=dict(q or []).get('sport');k=SP.get((sp or '').split(';')[0],6 if sp is None else None)
        if k is None:continue
        x,z,a,L,W=rect(s)
        if L<9 or L>160 or not free(x,z,min(3,W*.3)):continue
        if sp is None:k=0 if L>32 else 2 if L>20 else 6
        o['p'].append([k,round(x),round(z),round(a*100),round(L),round(W)])
    elif c=='playground':
        x,z,a,L,W=rect(s);P=s.representative_point();o['g'].append([round(P.x),round(P.y),round(min(L,W))])
    elif c in('park','recreation_ground') and s.area>600:
        for x,z in inner(s,26,4,2+min(7,int(s.area/5000))):o['k'].append([round(x),round(z)])
    elif c in('construction','brownfield') and 300<s.area<1.3e6:
        for x,z in inner(s,70,9,1+min(5,int(s.area/16000))):o['c'].append([round(x),round(z)])
cl,tg,nm,g=read('land')
for c,s in zip(cl,g):
    if c=='beach' and not s.is_empty and BH.intersects(s):
        for x,z in inner(s,30,2,1+min(6,int(s.area/1500))):o['b'].append([round(x),round(z)])
cl,tg,nm,g=read('infrastructure')
for c,q,s in zip(cl,tg,g):
    if c=='bus_stop' and s.geom_type=='Point' and BH.contains(s):q=dict(q or []);o['s'].append([round(s.x,1),round(s.y,1),1 if q.get('shelter')=='yes' else 0])
json.dump(o,open(OUT,'w'),separators=(',',':'));print({k:len(v) for k,v in o.items()},'bytes',sum(len(json.dumps(v,separators=(',',':'))) for v in o.values()))
import collections;print('pitches',collections.Counter(r[0] for r in o['p']))
