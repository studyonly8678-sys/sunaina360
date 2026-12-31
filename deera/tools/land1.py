import sys;sys.path.insert(0,'.')
from geo import *
import rasterio.features as rf
from affine import Affine
from PIL import Image
from scipy import ndimage as ni
b,g=load('land');cl=b['class'].to_pylist();st=b['subtype'].to_pylist()
sel=[i for i in range(len(cl)) if (st[i]=='land' and cl[i] in('land','island','islet') and g[i].geom_type!='Point')]
P=[shapely.make_valid(shapely.intersection(g[i],WB)) for i in sel]
for i,p in zip(sel,P):
    if p.area>2e6:print(cl[i],round(p.area/1e6,2),ar(b['names'][i].as_py()),[round(v) for v in p.bounds])
wb,wg=load('water');wc=wb['class'].to_pylist();ws=wb['subtype'].to_pylist()
W=[shapely.make_valid(shapely.intersection(wg[i],WB)) for i in range(len(wc)) if wg[i].geom_type.endswith('Polygon') and ws[i] not in('ocean','physical')]
oc=[shapely.make_valid(shapely.intersection(wg[i],WB)) for i in range(len(wc)) if ws[i]=='ocean']
print('ocean',[round(o.area/1e6) for o in oc])
land=shapely.union_all([p for p in P]);print('land km2',land.area/1e6)
tr=Affine(10,0,E0,0,-10,N1);sh=(9000,5800)
L=rf.rasterize([(land,1)],out_shape=sh,transform=tr,dtype=np.uint8)
O=rf.rasterize([(o,1) for o in oc if not o.is_empty],out_shape=sh,transform=tr,dtype=np.uint8)
IW=rf.rasterize([(w,1) for w in W if not w.is_empty],out_shape=sh,transform=tr,dtype=np.uint8)
d='20261005'
Gn=np.load(f'../data/s2_{d}_B03.npy').astype(np.float32);Nr=np.load(f'../data/s2_{d}_B08.npy').astype(np.float32);Rd=np.load(f'../data/s2_{d}_B04.npy').astype(np.float32)
sat=(Nr>1100)  # dry land bright in NIR
im=np.zeros(sh+(3,),np.uint8)
im[...,0]=np.where(sat,200,0);im[...,1]=np.where(L>0,160,0);im[...,2]=np.where(O>0,220,0)
Image.fromarray(im).resize((1160,1800),Image.BILINEAR).save('../data/v_land.png')
a=im[600:3000,2000:5000];Image.fromarray(a).resize((1500,1200),Image.BILINEAR).save('../data/v_land2.png')
np.save('../data/ocean.npy',O);np.save('../data/landr.npy',L);np.save('../data/satland.npy',sat)
print('sat land km2',sat.sum()/1e4,'osm land',L.sum()/1e4,'ocean-complement',(O==0).sum()/1e4,'sat&ocean',(sat&(O>0)).sum()/1e4,'notsat&notocean&noIW',((~sat)&(O==0)&(IW==0)).sum()/1e4)
