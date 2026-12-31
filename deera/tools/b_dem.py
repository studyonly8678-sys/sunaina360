# bare-earth-ish terrain, 100 m grid in game coords; also exports a sampler used by the road builder
import sys;sys.path.insert(0,'.')
from geo import *
from scipy import ndimage as ni
import rasterio.features as rf
from affine import Affine
d=np.load('../data/dem50.npy');d=np.clip(d,-2,140)
L=np.load('../data/landr.npy')            # 10 m land raster 9000x5800
dist=ni.distance_transform_edt(L)*10      # metres inland
dist50=ni.zoom(dist,.2,order=1)           # ~1800x1160
dist50=np.pad(dist50,((0,1),(0,1)),mode='edge')
b,g=load('building');c=shapely.centroid(g);bx=shapely.get_x(c);by=shapely.get_y(c)
H,_,_=np.histogram2d(N1-by,bx-E0,bins=[1801,1161],range=[[0,1801*50],[0,1161*50]])
urb=np.clip(ni.gaussian_filter(H,6)/1.2,0,1)
lo=ni.gaussian_filter(ni.percentile_filter(ni.median_filter(d,3),25,size=9),3.0)
hi=ni.gaussian_filter(ni.median_filter(d,3),1.2)
m=lo*urb+hi*(1-urb)
m=ni.gaussian_filter(m,.8)
h=np.where(m<7,0,(m-7))                   # SRTM reads ~7 m on the flat coast
h=1.8+h*np.clip(dist50/600,0,1)**.8
h=np.clip(h,1.8,135)
h[dist50<=0]=1.8
h=ni.gaussian_filter(h,1.0)
np.save('../data/h50.npy',h.astype(np.float32))
g100=h[::2,::2];np.save('../data/h100.npy',g100);print(g100.shape,g100.max(),np.percentile(g100,[50,90,99]))
