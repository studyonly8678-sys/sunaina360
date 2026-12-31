import os,sys,time,numpy as np
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_MULTIRANGE='YES',GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES',VSI_CACHE='TRUE',GDAL_HTTP_MAX_RETRY='5',GDAL_HTTP_RETRY_DELAY='1',GDAL_CACHEMAX='256')
import rasterio
from rasterio.windows import from_bounds,Window
from concurrent.futures import ThreadPoolExecutor
B='/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/39/R/'
E0,N0,E1,N1=428000,2826000,486000,2916000
W=(E1-E0)//10;H=(N1-N0)//10
date=sys.argv[1];sat=sys.argv[2];bands=sys.argv[3].split(',')
y,m=date[:4],str(int(date[4:6]))
def one(a):
    q,b,y0,y1=a   # rows range in mosaic
    u=f'{B}{q}/{y}/{m}/{sat}_39R{q}_{date}_0_L2A/{b}.tif'
    with rasterio.open(u) as d:
        w=from_bounds(E0,N1-y1*10,E1,N1-y0*10,d.transform)
        return q,b,y0,y1,d.read(1,window=Window(round(w.col_off),round(w.row_off),W,y1-y0),boundless=True,fill_value=0)
t=time.time()
split=(N1-2895000)//10
jobs=[]
st=600
for b in bands:
    for a in range(0,split,st):jobs.append(('VK',b,a,min(split,a+st)))
    for a in range(split,H,st):jobs.append(('VJ',b,a,min(H,a+st)))
out={b:np.zeros((H,W),np.uint16) for b in bands}
with ThreadPoolExecutor(16) as ex:
    for q,b,a,c,d in ex.map(one,jobs):out[b][a:c]=d
for b in bands:np.save(f'../data/s2_{date}_{b}.npy',out[b]);print(date,b,out[b].shape,np.percentile(out[b],[1,50,99]),round(time.time()-t,1))
