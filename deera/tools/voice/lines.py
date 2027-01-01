# The spoken lines → small MP3s of equal loudness, one per line, for packs.mjs
# python lines.py want.json <spoken lines: voice_crc.wav> <recordings folder> <cuts.json> <out folder>
import json,sys,os,re,zlib,subprocess,unicodedata,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter,sosfiltfilt,resample_poly
want,src,raw,cuts,out=sys.argv[1:6];W=json.load(open(want));os.makedirs(out,exist_ok=True);SR=24000
ID=lambda w:w['v']+'_'+format(zlib.crc32((w['v']+w['s']).encode()),'08x')
def plain(t):
    t=re.sub(r'\[[^\]]*\]','',t);t=re.sub(r'^\s*\((تلفون|لاسلكي|يهمس)\)\s*','',t);t=re.sub('[\u064B-\u065F\u0670\u0640\u200c-\u200f\u2011]','',t);t=re.sub('[أإآٱ]','ا',t).replace('ى','ي');return ''.join(c for c in t if unicodedata.category(c)[0] in 'LN')
# the two voices that were recorded for the story
REC={'UuT3MUbH2JRJTHhqilBn':'khalid','tWbzqAZpOu9HoJ23QshI':'rashid','kbk7YlJlQkaugeYSWAqv':'rashid'};C={}
for g,L in json.load(open(cuts)).items():
    if g in REC:
        for l in L:C.setdefault((REC[g],plain(l['t'])),(g,l['a'],l['b']))
RAW={}
def recorded(g,a,b):
    if g not in RAW:
        p=subprocess.run(['ffmpeg','-v','error','-i',f'{raw}/{g}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout;RAW[g]=np.frombuffer(p,np.float32).copy()
    x=RAW[g][max(0,int((a-.03)*SR)):int((b+.09)*SR)].copy();n=min(240,len(x)//4);x[:n]*=np.linspace(0,1,n);m=min(1200,len(x)//3);x[-m:]*=np.linspace(1,0,m)**1.5;return x
HP=butter(3,75/(SR/2),'highpass',output='sos')
def level(x,db=-18.5):
    """the same loudness for every voice: measured over the parts where somebody speaks; peaks are rounded, not cut"""
    x=sosfiltfilt(HP,x);h=SR//50;n=len(x)//h;e=np.sqrt((x[:n*h].reshape(-1,h)**2).mean(1)+1e-12);a=e[e>e.max()*.12];x=x*(10**(db/20)/np.sqrt((a**2).mean()));t=.72;q=np.abs(x)>t;x[q]=np.sign(x[q])*(t+(.97-t)*np.tanh((np.abs(x[q])-t)/(.97-t)));return x
def enc(x,f):subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','32k','-write_xing','0','-id3v2_version','0',f],input=x.astype(np.float32).tobytes(),check=True)
J=[];miss=[];done=set()
for w in W:
    k=(w['v'],plain(w['t']))
    if k in done:continue
    f=f"{src}/{ID(w)}.wav";g=C.get(k)
    if g:y=lambda g=g:recorded(*g)
    elif os.path.exists(f):y=lambda f=f:sf.read(f,dtype='float32')[0]
    else:miss.append(w);continue
    done.add(k);J.append((w,y))
for g in REC:recorded(g,0,.1) if os.path.exists(f'{raw}/{g}.mp3') else None
def one(j):
    i,(w,y)=j;x=level(y());f=f'{i:04d}.mp3';enc(x,out+'/'+f);return dict(t=w['t'],v=w['v'],p=w['p'],f=f,ms=round(len(x)/SR*1000))
with ThreadPoolExecutor(3) as T:L=list(T.map(one,enumerate(J)))
json.dump(L,open(out+'/list.json','w'),ensure_ascii=False);from collections import Counter
print(len(L),'lines',round(sum(l['ms'] for l in L)/60000,1),'min; missing',len(miss),Counter(w['v'] for w in miss).most_common(12))
