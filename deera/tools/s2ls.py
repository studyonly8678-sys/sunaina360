import requests,re,json
from concurrent.futures import ThreadPoolExecutor
B='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
S=requests.Session();S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=32))
def pre(p):
    t=S.get(B,params={'list-type':'2','prefix':p,'delimiter':'/'},timeout=60).text
    return re.findall(r'<Prefix>([^<]*)</Prefix>',t)[1:]
jobs=[f'sentinel-s2-l2a-cogs/39/R/{q}/{y}/{m}/' for q in('VJ','VK') for y in(2025,2026) for m in (1,2,3,4,10,11,12)]
with ThreadPoolExecutor(16) as ex: L=[s for r in ex.map(pre,jobs) for s in r]
def meta(p):
    n=p.rstrip('/').split('/')[-1]
    try:j=S.get(B+p+n+'.json',timeout=60).json();q=j['properties'];return n,q.get('eo:cloud_cover'),q.get('s2:nodata_pixel_percentage'),q.get('view:sun_elevation'),p
    except Exception as e:return n,999,None,None,p
with ThreadPoolExecutor(24) as ex:R=list(ex.map(meta,L))
R.sort(key=lambda r:(r[1] if r[1] is not None else 999))
for q in('VJ','VK'):
    print(q);[print(r) for r in [r for r in R if q in r[0]][:14]]
