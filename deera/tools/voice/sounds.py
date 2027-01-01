# Cuts the game's real sounds out of free recordings (Freesound, all CC0, through the FSD50K collection) and packs them as MP3.
# python sounds.py <folder with id.wav> <out folder> [key …]      needs numpy scipy soundfile ffmpeg
# A loop is made periodic with a cross-fade and written with a little of its own beginning and end around it, so that the delay of an MP3 decoder does no harm.
import sys,os,json,subprocess,tempfile,numpy as np,soundfile as sf
from scipy.signal import resample_poly,butter,sosfilt,sosfiltfilt
from scipy.ndimage import uniform_filter1d
from math import gcd
D,OUT=sys.argv[1],sys.argv[2];ONLY=sys.argv[3:];SR=32000;PAD=.08
_c={}
def rd(i):
    if i not in _c:
        x,r=sf.read(f'{D}/{i}.wav',dtype='float64');x=x if x.ndim==1 else x.mean(1);g=gcd(r,SR);_c[i]=resample_poly(x,SR//g,r//g) if r!=SR else x
    return _c[i]
def hp(x,f):return sosfiltfilt(butter(2,f,'high',fs=SR,output='sos'),x)
def lp(x,f):return sosfiltfilt(butter(2,f,'low',fs=SR,output='sos'),x)
def shelf(x,f,db):"""lifts what lies above f""";h=hp(x,f);return x+h*(10**(db/20)-1)
def rms(x):return np.sqrt(np.mean(x**2)+1e-12)
def loud(x):"""loudness as a small speaker gives it""";y=sosfilt(butter(2,220,'high',fs=SR,output='sos'),x);return rms(y)
def cut(x,a,b):return x[int(a*SR):int(b*SR) if b else None].copy()
def fade(x,a=.003,b=.02):
    n,m=max(1,int(a*SR)),max(1,int(b*SR));x=x.copy();x[:n]*=np.linspace(0,1,n);x[-m:]*=np.linspace(1,0,m)**1.5;return x
def lev(x,db,peak=-1.2):
    """loudness to db, no peak over peak: soft bend at the top"""
    x=x*(10**(db/20)/loud(x));p=10**(peak/20);m=np.abs(x).max()
    if m>p:x=x if m<p*1.02 else np.where(np.abs(x)>p*.6,np.sign(x)*(p*.6+p*.4*np.tanh((np.abs(x)-p*.6)/(p*.4))),x)
    return x
def level_out(x,win=1.2,k=.8):
    """evens out slow changes of loudness"""
    e=np.sqrt(uniform_filter1d(x**2,int(win*SR),mode='reflect')+1e-10);return x*(np.median(e)/e)**k
def loop(x,sec,f=.25,lo=.75,hi=1.15):
    """the best place to close a circle of about sec seconds"""
    F=int(f*SR);best=(-9,0,0);N=len(x);Lm,LM=int(sec*lo*SR),int(min(sec*hi*SR,N-F-10))
    if LM<=Lm:Lm=max(F*2,int(LM*.7))
    for a in np.linspace(0,max(0,N-LM-F-1),9 if N>LM+F+2000 else 1).astype(int):
        h=x[a:a+F];s=x[a+Lm:a+LM+F];m=len(s)+len(h);C=np.fft.irfft(np.fft.rfft(s,m)*np.conj(np.fft.rfft(h,m)),m)[:LM-Lm];E=np.cumsum(np.r_[0,s**2]);E=np.sqrt(E[F:F+len(C)]-E[:len(C)]+1e-9)*np.sqrt((h**2).sum()+1e-9);r=C/E;e=10*np.log10(E/((h**2).sum()+1e-9)+1e-9);r=r-.02*np.abs(e);k=int(r.argmax())
        if r[k]>best[0]:best=(float(r[k]),int(a),Lm+k)
    r,a,L=best;t=(np.arange(F)+.5)/F;g,o=np.sin(t*np.pi/2),np.cos(t*np.pi/2);q=np.sqrt(g*g+o*o+2*max(-.3,min(1,r))*g*o);y=x[a:a+L].copy();y[:F]=(x[a+L:a+L+F]*o+x[a:a+F]*g)/q;return y,r
def unwarp(x,a,b,f0,f1,n=None):
    """a run of an engine from f0 to f1 Hz between a and b seconds becomes one steady note"""
    y=cut(x,a,b);w=int(.16*SR);h=int(.02*SR);T=[];P=[];z=lp(hp(y,20),900);prev=f0
    for o in range(0,len(z)-w,h):
        s=z[o:o+w]*np.hanning(w);R=np.fft.irfft(np.abs(np.fft.rfft(s,w*2))**2)[:w];g=f0+(f1-f0)*(o/max(1,len(z)-w));c=.5*g+.5*prev;k0,k1=int(SR/(c*1.14)),int(SR/(c*.88))+1;k=k0+int(R[k0:k1].argmax());prev=SR/k;T.append((o+w/2)/SR);P.append(prev)
    p=np.polyfit(T,P,5);t=np.arange(len(y))/SR;f=np.clip(np.polyval(p,t),min(f0,f1)*.8,max(f0,f1)*1.2);fc=float(np.median(f));ph=np.cumsum(f)/SR;u=np.arange(0,ph[-1],fc/SR);return np.interp(u,ph,np.arange(len(y))),y,fc
def steady(i,a,b,f0,f1):
    ix,y,fc=unwarp(rd(i),a,b,f0,f1);z=np.interp(ix,np.arange(len(y)),y);return z,fc
def onsets(x,gap=.28,th=.25):
    h=int(.004*SR);e=np.sqrt(np.convolve(hp(x,120)**2,np.ones(h*3)/(h*3),'same')[::h]);L=[];m=e.max();k=0
    while k<len(e):
        if e[k]>m*th:
            j=k+int(e[k:k+int(.07/.004)].argmax());s=j
            while s>0 and e[s-1]>e[j]*.12 and j-s<14:s-=1
            L.append((s*h/SR,float(e[j])));k=j+int(gap/.004)
        else:k+=1
    return L
def steps(i,n,sec=.30,gap=.28,th=.25,a=0,b=None):
    x=cut(rd(i),a,b);O=onsets(x,gap,th);O=[o for o in O if o[0]>.01 and o[0]+sec<len(x)/SR];m=np.median([o[1] for o in O]) if O else 0;O=sorted(O,key=lambda o:abs(np.log(o[1]/m)))[:n];return [fade(cut(x,max(0,t-.008),t+sec),.002,.09) for t,_ in O]
def mix(n,*L):
    y=np.zeros(int(n*SR))
    for x,g,o in L:
        k=int(o*SR);m=min(len(x),len(y)-k)
        if m>0:y[k:k+m]+=x[:m]*g
    return y
def pk(x):return x/(np.abs(x).max()+1e-9)
def speed(x,k):return np.interp(np.arange(0,len(x)-1,k),np.arange(len(x)),x)
# ------------------------------------------------------------------ the list: key → function giving a loop ('L', samples, extra) or shots ('S', [samples …])
T={}
def L(key,pack,db,br=48,**o):
    def d(f):T[key]=(pack,'L',db,br,f,o);return f
    return d
def S_(key,pack,db,br=56):
    def d(f):T[key]=(pack,'S',db,br,f,{});return f
    return d
def lo(key,pack,i,sec,a=0,b=None,db=-21,f=.3,hpf=60,even=.5,br=48,sh=None,**o):
    @L(key,pack,db,br,**o)
    def _():
        x=hp(cut(rd(i),a,b),hpf);x=level_out(x,k=even) if even else x
        if sh:x=shelf(x,*sh)
        return loop(x,sec,f)
def start(x,hit=0):
    """drops the silence in front: the first audible moment, or (hit) the strongest stroke"""
    h=int(.004*SR);e=np.sqrt(uniform_filter1d(hp(x,90)**2,h*2)[::h]);m=e.max();k=int(e.argmax())
    if hit:
        while k>0 and e[k-1]>m*.16:k-=1
    else:k=int(np.argmax(e>max(m*.05,np.percentile(e,8)*3.2 if len(e)>40 else 0)))
    return x[max(0,k*h-int((.012 if hit else .01)*SR)):]
def sh(key,pack,P,db=-15,br=56,a=.003,b=.05,hit=0,hpf=45):
    """P: [(id,from,to) …]; to counts from the start found"""
    @S_(key,pack,db,br)
    def _():return [fade(start(hp(cut(rd(i),p,None),hpf),hit)[:int(q*SR) if q else None],a,b) for i,p,q in P]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'soundlist.py')).read())
def enc(x,br):
    with tempfile.TemporaryDirectory() as t:
        sf.write(t+'/a.wav',np.clip(x,-1,1),SR,subtype='PCM_16');subprocess.run(['ffmpeg','-y','-loglevel','error','-i',t+'/a.wav','-ac','1','-ar',str(SR),'-c:a','libmp3lame','-b:a',f'{br}k','-write_xing','0','-id3v2_version','0','-map_metadata','-1',t+'/a.mp3'],check=True);return open(t+'/a.mp3','rb').read()
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);rep=[]
    for k,(pack,kind,db,br,f,o) in T.items():
        if ONLY and k not in ONLY:continue
        r=f();V=[]
        if kind=='L':
            y,q=r[0],r[1];y=lev(y,db);n=int(PAD*SR);V=[(np.r_[y[-n:],y,y[:n]],len(y)/SR,round(q,2))]
        else:V=[(lev(x,db),0,0) for x in r]
        for j,(x,l,q) in enumerate(V):
            sf.write(f'{OUT}/{k}.{j}.wav',np.clip(x,-1,1),SR,subtype='PCM_16');open(f'{OUT}/{k}.{j}.mp3','wb').write(enc(x,br));rep.append([k,j,pack,kind,round(len(x)/SR,3),round(l,5),q,round(20*np.log10(np.abs(x).max()+1e-9),1),{a:b for a,b in o.items()} ,r[2] if kind=='L' and len(r)>2 else None])
        print(k,pack,kind,[(round(len(x)/SR,2),round(l,2),q) for x,l,q in V],flush=True)
    F=OUT+'/list.json';old=json.load(open(F)) if ONLY and os.path.exists(F) else [];json.dump([x for x in old if x[0] not in {r[0] for r in rep}]+rep,open(F,'w'))
