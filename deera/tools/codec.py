A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def raw(v):
    assert 0<=v<64,v
    return A[v]
def uv(n):
    n=int(n);assert n>=0
    s=''
    while True:
        if n<32:return s+A[n]
        s+=A[32+(n&31)];n>>=5
def sv(n):
    n=int(n);return uv(n*2 if n>=0 else -n*2-1)
def raw2(v):return A[v>>6]+A[v&63]
CELL=512
