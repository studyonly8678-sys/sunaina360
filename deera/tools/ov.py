import sys,re,io,struct,json,time,os
import requests, pyarrow as pa, pyarrow.parquet as pq
from concurrent.futures import ThreadPoolExecutor
BASE='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
REL='release/2026-12-16.0/'
S=requests.Session()
ad=requests.adapters.HTTPAdapter(pool_connections=32,pool_maxsize=32,max_retries=requests.adapters.Retry(total=6,backoff_factor=0.5,status_forcelist=[500,502,503,504]))
S.mount('https://',ad)
def ls(prefix):
    out=[];tok=None
    while True:
        p={'list-type':'2','prefix':prefix}
        if tok:p['continuation-token']=tok
        t=S.get(BASE,params=p,timeout=60).text
        out+= [(a,int(b)) for a,b in re.findall(r'<Key>([^<]*)</Key>.*?<Size>(\d+)</Size>',t)]
        m=re.search(r'<NextContinuationToken>([^<]*)<',t)
        if not m:break
        tok=m.group(1)
    return out
class RF(io.RawIOBase):
    """range-request file with tail cache"""
    def __init__(s,key,size):
        s.key=key;s.size=size;s.pos=0;s.cache={};s.n=0
    def seekable(s):return True
    def readable(s):return True
    def tell(s):return s.pos
    def seek(s,o,w=0):
        s.pos=o if w==0 else (s.pos+o if w==1 else s.size+o);return s.pos
    def get(s,a,b):
        for k,(x,y,d) in s.cache.items():
            if a>=x and b<=y:return d[a-x:b-x]
        r=S.get(BASE+s.key,headers={'Range':f'bytes={a}-{b-1}'},timeout=180);r.raise_for_status()
        s.n+=len(r.content);return r.content
    def pre(s,a,b):
        s.cache[a]=(a,b,s.get(a,b))
    def read(s,n=-1):
        if n<0:n=s.size-s.pos
        n=min(n,s.size-s.pos)
        d=s.get(s.pos,s.pos+n) if n>0 else b'';s.pos+=len(d);return d
    def readinto(s,b):
        d=s.read(len(b));b[:len(d)]=d;return len(d)
def footer(key,size):
    f=RF(key,size);t=f.get(size-8,size);n=struct.unpack('<I',t[:4])[0]
    f.pre(size-8-n,size);return f,n
