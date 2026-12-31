import sys,os,threading;sys.path.insert(0,'.')
import numpy as np
from PIL import Image
from scipy import ndimage as ni
E0,N0,E1,N1=428000,2826000,486000,2916000
d='20261005';L=np.load('../data/landr.npy').astype(np.float32);OUT='/home/user/sunaina360/deera/data/'
im=[np.load(f'../data/s2_{d}_{b}.npy').astype(np.float32) for b in('B04','B03','B02')];nir=np.load(f'../data/s2_{d}_B08.npy').astype(np.float32)
r=(N1-2895000)//10
for a in im:
    w=30;sea=(L[r-w:r+w]<.5);up=np.median(a[r-w:r][sea[:w]]);dn=np.median(a[r:r+w][sea[w:]]);k=np.linspace(0,1,400)[:,None]
    a[r:r+400]+=np.where(L[r:r+400]<.5,(up-dn)*(1-k),0)
rgb=np.dstack(im);nd=(nir-im[0])/(nir+im[0]+1)
lnd=np.clip((rgb-120)/5600,0,1)**(1/2.0);lum=lnd.mean(2,keepdims=True);lnd=np.clip(lum+(lnd-lum)*1.15,0,1)
g=np.clip((nd-.17)/.33,0,1)[...,None]*.75      # greener groves, also read back at run time to plant palms
lnd=lnd*(1-g)+(np.array([.40,.50,.24])*(.55+.75*lum))*g
G=ni.gaussian_filter(im[1],1.5);B=ni.gaussian_filter(im[2],1.5);R=ni.gaussian_filter(im[0],1.5)
s=np.clip((G-215)/1500,0,1)**.62
pal=np.array([[0,.035,.150,.225],[.16,.045,.215,.300],[.34,.070,.340,.400],[.55,.170,.520,.530],[.78,.420,.690,.640],[1,.760,.830,.730]])
sea=np.dstack([np.interp(s,pal[:,0],pal[:,k]) for k in(1,2,3)])
t=np.clip((G/(B+60)-1.05)*1.3,-.3,.6)[...,None]*s[...,None]     # keep a little of the real hue
sea=np.clip(sea*(1+t*np.array([.10,.16,-.16])),0,1)
S=ni.gaussian_filter(L,.8)[...,None]
o=lnd*S+sea*(1-S);o=(np.clip(o,0,1)*255).astype(np.uint8);I=Image.fromarray(o)
def save(im,n,q):im.save(OUT+n+'.webp',quality=q,method=6);print(n,im.size,round(os.path.getsize(OUT+n+'.webp')/1e6,2),'MB')
x0,z0=-20480,-22528;c0=int((x0+455000-E0)/10);r0=int((N1-(2893000-z0))/10)
Nn=I.crop((c0,r0,c0+4096,r0+3072));A=I.resize((2640,4096),Image.LANCZOS)
T=[threading.Thread(target=save,args=a) for a in[(A,'sat_all',80),(Nn,'sat_n',80),(I.resize((1320,2048),Image.LANCZOS),'sat_all_s',82),(Nn.resize((2048,1536),Image.LANCZOS),'sat_n_s',82)]]
[t.start() for t in T];[t.join() for t in T]
I.resize((1160,1800),Image.LANCZOS).save('../data/v_all.jpg',quality=88);Nn.crop((900,1100,3300,2300)).resize((1600,800)).save('../data/v_sn.jpg',quality=88)
