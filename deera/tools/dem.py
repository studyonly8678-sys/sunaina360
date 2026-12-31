import sys;sys.path.insert(0,'.')
from geo import *
import requests,io,math
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from scipy import ndimage as ni
z=12;n=2**z
def tx(lon):return (lon+180)/360*n
def ty(lat):r=math.radians(lat);return (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*n
x0,x1=int(tx(50.26)),int(tx(50.88));y0,y1=int(ty(26.38)),int(ty(25.51))
S=requests.Session()
def get(a):
    x,y=a;r=S.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=60);i=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(np.float64);return a,i[...,0]*256+i[...,1]+i[...,2]/256-32768
A=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
with ThreadPoolExecutor(16) as ex:
    for (x,y),d in ex.map(get,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]):A[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=d
print(A.shape,A.min(),A.max())
# sample on UTM grid 50 m
I=Transformer.from_crs(32639,4326,always_xy=True)
step=50
es=np.arange(E0,E1+1,step);ns=np.arange(N1,N0-1,-step);ee,nn=np.meshgrid(es,ns)
lon,lat=I.transform(ee.ravel(),nn.ravel());lat=np.radians(lat)
px=((np.array(lon)+180)/360*n-x0)*256-.5;py=((1-np.log(np.tan(lat)+1/np.cos(lat))/np.pi)/2*n-y0)*256-.5
D_=ni.map_coordinates(A,[py,px],order=1).reshape(ee.shape)
np.save('../data/dem50.npy',D_.astype(np.float32));print(D_.shape,D_.max())
def h(x,zz):
    r=(N1-(OZ-zz))/step;c=(x+OX-E0)/step;return D_[int(round(r)),int(round(c))]
for nme,x,zz in[('dukhan',216,14199),('peak',2000,11500),('riffa fort',1307,4208),('manama',2615,-8669),('tree',3264,17901),('muharraq',6340,-10853),('BIC',-3900,13600),('awali',1000,6400),('isa town',-525,-1528)]:print(nme,h(x,zz))
v=np.clip(D_/130,0,1);Image.fromarray((v*255).astype(np.uint8)).save('../data/v_dem.png')
i=np.unravel_index(np.argmax(D_),D_.shape);print('peak at',es[i[1]]-OX,OZ-ns[i[0]],D_[i])
