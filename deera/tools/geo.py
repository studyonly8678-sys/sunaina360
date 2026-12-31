import pyarrow.parquet as pq, shapely, numpy as np
from pyproj import Transformer
from shapely.geometry import box
D='../data/'
E0,N0,E1,N1=428000,2826000,486000,2916000
OX,OZ=455000,2893000   # world origin (UTM39N)
T=Transformer.from_crs(4326,32639,always_xy=True)
def load(t,lon0=50.27):
    b=pq.read_table(D+t+'.parquet');bb=b['bbox'].combine_chunks()
    m=(bb.field('xmax').to_numpy()>lon0)&(bb.field('ymin').to_numpy()<26.40);b=b.filter(m)
    g=shapely.from_wkb(b['geometry'].to_numpy(zero_copy_only=False))
    g=shapely.transform(g,lambda p:np.column_stack(T.transform(p[:,0],p[:,1])))
    return b,g
WB=box(E0,N0,E1,N1)
def ar(n):
    if not n:return None
    d=dict(n['common'] or []);p=n['primary']
    if d.get('ar'):return d['ar']
    if p and any('\u0600'<=c<='\u06ff' for c in p):return p
    return None
