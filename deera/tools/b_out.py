import sys;sys.path.insert(0,'.')
from geo import *
from codec import *
from hs import ground
import pickle,json,collections,math,time,os,re
from shapely.strtree import STRtree
OUT='/home/user/sunaina360/deera/data/';os.makedirs(OUT,exist_ok=True)
t0=time.time()
edges,_=pickle.load(open('../data/edges2.pkl','rb'));bl=pickle.load(open('../data/bld4.pkl','rb'));cells,flags=pickle.load(open('../data/cells.pkl','rb'));trees,kind=pickle.load(open('../data/trees.pkl','rb'));land=pickle.load(open('../data/land.pkl','rb'))
# a small building whose height nobody measured took the height of its neighbours: beside towers it became a needle -> keep it in proportion to its plan
from scipy.spatial import cKDTree
GB=pickle.load(open('../gba/bh.pkl','rb'));tg=cKDTree(np.column_stack([GB['x'],GB['z']]));slim=0
for o in bl:
    if o['t'] in(1,2) and not o.get('tag') and o['a']<260 and o['h']>1.75*math.sqrt(o['a']) and tg.query([o['x'],o['z']])[0]>=9:
        f=max(1,int(round(1.3*math.sqrt(o['a'])/3.35)));o['h']=3.35*f+1;o['t']=1 if f>=3 or o.get('sh') else 0;slim+=1
print('needles corrected',slim)
def hil(x,z,n=1<<16):
    d=0;s=n//2;x=int((x+30000));y=int((z+30000))
    while s>0:
        rx=1 if x&s else 0;ry=1 if y&s else 0;d+=s*s*((3*rx)^ry)
        if ry==0:
            if rx:x=s-1-(x&(s-1));y=s-1-(y&(s-1))
            else:x&=s-1;y&=s-1
            x,y=y,x
        else:x&=s-1;y&=s-1
        s//=2
    return d
# ---------------- roads
def dp(P,tol):
    n=len(P);keep=np.zeros(n,bool);keep[[0,-1]]=True;st=[(0,n-1)]
    while st:
        a,b=st.pop()
        if b-a<2:continue
        A,B=P[a],P[b];v=B-A;l=np.linalg.norm(v);Q=P[a+1:b]-A
        d=np.linalg.norm(Q,axis=1) if l<1e-6 else np.linalg.norm(Q-np.outer(np.clip(Q@v/l**2,0,1),v),axis=1)
        k=int(d.argmax())
        if d[k]>tol:keep[a+1+k]=True;st+=[(a,a+1+k),(a+1+k,b)]
    return keep
shapely.prepare(land)
E=[]
for e in edges:
    P=e['p'];H=e.get('h');cut=bool(e.get('cut')) and (H<-.25).any();up=H is not None and (cut or (H>.25).any());e['cut']=cut
    if up:
        k=dp(np.column_stack([P,H*3.0]),.45);dk=e['dk'];ch=np.nonzero(dk[1:]!=dk[:-1])[0];k[ch]=True;k[np.minimum(ch+1,len(k)-1)]=True
        if cut:z=H>-.02;ch=np.nonzero(z[1:]!=z[:-1])[0];k[ch]=True;k[ch+1]=True   # a ramp starts and ends exactly where it does
    else:k=dp(P,.35 if e['c']<=4 else .5)
    e['P']=P[k];e['H']=H[k] if up else None;e['D']=e['dk'][k] if up else None
    if not up and e['L']<.8:continue
    E.append(e)
nodes=sorted({e['a'] for e in E}|{e['b'] for e in E});pos={}
for e in E:pos[e['a']]=e['P'][0];pos[e['b']]=e['P'][-1]
order=sorted(nodes,key=lambda v:hil(*pos[v]));rk={v:i for i,v in enumerate(order)}
q=lambda v:int(round(v*4))
s=[];px=pz=0;QN=[]
for v in order:
    x,z=q(pos[v][0]),q(pos[v][1]);s.append(sv(x-px)+sv(z-pz));px,pz=x,z;QN.append((x,z))
nstr=''.join(s)
E.sort(key=lambda e:(rk[e['a']],rk[e['b']]))
nc=collections.Counter(e['n'] for e in E if e['n']);names=[n for n,_ in nc.most_common()];ni_={n:i for i,n in enumerate(names)}
recs=[];pa=0;cuts='';pc=0          # cuts: roads that go below the ground
for e in E:
    a,b=rk[e['a']],rk[e['b']];f=0;up=e['H'] is not None and not e['cut']
    med=e['med']>=.6 and e['ow'] and e['c']<=5
    f=(1 if up else 0)|(2 if e['un'] or e['c']==10 else 0)|(4 if e['n'] else 0)|(8 if e['sp'] else 0)|(16 if med else 0)|(32 if e['sub']=='parking_aisle' else 0)
    r=sv(a-pa)+sv(b-a)+raw(e['c']+(16 if e['ow'] else 0)+(32 if e['link'] else 0))+raw(f)+raw(int(min(12.6,e['hw'])*5) if e['cut'] else int(round(min(12.6,e['hw'])*5)))
    if med:r+=raw(int(min(63,round(e['med']*4))))
    if e['n']:r+=uv(ni_[e['n']])
    if e['sp']:r+=raw(int(e['sp']//10))
    P=e['P'];r+=uv(len(P)-2);x,z=QN[a]
    for p in P[1:-1]:
        X,Y=q(p[0]),q(p[1]);r+=sv(X-x)+sv(Y-z);x,z=X,Y
    if up:
        for h,d in zip(e['H'],e['D']):r+=uv(int(round(h*10))*2+(1 if d else 0))
    if e['cut']:cuts+=uv(len(recs)-pc)+''.join(uv(int(round(max(0,-h)*10))*2+(1 if d else 0)) for h,d in zip(e['H'],e['D']));pc=len(recs)
    recs.append(r);pa=a
print('edges',len(E),'nodes',len(order),'names',len(names),'chars',sum(map(len,recs)),len(nstr),time.time()-t0)
# signals
ib,ig=load('infrastructure',50.31);ic=ib['class'].to_pylist();ig=shapely.transform(ig,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]]))
S=np.array([(ig[i].x,ig[i].y) for i in range(len(ic)) if ic[i]=='traffic_signals' and ig[i].geom_type=='Point'])
from scipy.cluster.hierarchy import fcluster,linkage
lab=fcluster(linkage(S,'average'),46,'distance');sig=[]
A=np.array([e['P'][0] for e in E]);B=np.array([e['P'][-1] for e in E]);cls=np.array([e['c'] for e in E]);ow=np.array([bool(e['ow']) for e in E]);nd=collections.Counter()
for k in np.unique(lab):
    c=S[lab==k].mean(0);da=np.hypot(*(A-c).T);db=np.hypot(*(B-c).T);R=44;inc=[]
    for i in np.nonzero((db<R)&(da>=R)&(cls<=7))[0]:inc.append((int(i),1))
    for i in np.nonzero((da<R)&(db>=R)&(cls<=7)&~ow)[0]:inc.append((int(i),0))
    if len(inc)<2:continue
    r=[]
    for i,en in inc:
        P=E[i]['P'];v=(P[-1]-P[-2]) if en else (P[0]-P[1]);r.append([i,en,int(round(math.degrees(math.atan2(v[1],v[0]))))%360])
    sig.append([round(float(c[0])),round(float(c[1])),r])
print('signals',len(sig))
lamps=[(round(ig[i].x),round(ig[i].y)) for i in range(len(ic)) if ic[i]=='street_lamp']
cw=[(round(float(ig[i].x),1),round(float(ig[i].y),1)) for i in range(len(ic)) if ic[i]=='crossing' and ig[i].geom_type=='Point']
json.dump(dict(names=names,nodes=nstr,edges=[''.join(recs[i:i+400]) for i in range(0,len(recs),400)],count=len(recs),nodeCount=len(order),signals=sig,cuts=cuts),open(OUT+'roads.json','w'),ensure_ascii=False,separators=(',',':'),indent=None)
# ---------------- cells
LM=[(2615,-8669,16),(3194,-9293,75),(2463,-9119,45),(2333,-9053,45),(3234,-10124,40),(2759,-10083,36),(4937,-6941,60),(4886,-9435,70),(4922,-9623,60),(968,-8252,90),(-93,-5832,40),(-3869,13297,30),(1307,4208,45)]
by=collections.defaultdict(list)
for o in bl:by[(math.floor(o['x']/CELL),math.floor(o['z']/CELL))].append(o)
# no tree grows out of a roof
_t=STRtree(np.array([shapely.Polygon(o['p']) for o in bl],object));_k=np.ones(len(trees),bool);_k[np.unique(_t.query(shapely.points(np.array(trees,float)[:,:2]),predicate='dwithin',distance=.9)[0])]=False;print('trees',len(trees),'inside houses',int((~_k).sum()));trees=[p for p,k in zip(trees,_k) if k];kind=[p for p,k in zip(kind,_k) if k]
tr=collections.defaultdict(list)
for p,k in zip(trees,kind):
    if k==0:tr[(math.floor(p[0]/CELL),math.floor(p[1]/CELL))].append(p)
def ring(co,i,j,fl=None):
    Q=[(int(np.clip(round((x-i*CELL)*4),0,2048)),int(np.clip(round((z-j*CELL)*4),0,2048))) for x,z in co]
    o=[Q[0]];keep=[0]
    for n,p in enumerate(Q[1:],1):
        if p!=o[-1]:o.append(p);keep.append(n)
    if len(o)>1 and o[0]==o[-1]:o.pop();keep.pop()
    if len(o)<3:return ''
    s=uv(len(o))+raw2(o[0][0])+raw2(o[0][1])
    for a,b in zip(o[:-1],o[1:]):s+=sv(b[0]-a[0])+sv(b[1]-a[1])
    if fl is not None:
        v=[bool(fl[n]) for n in keep]
        for k in range(0,len(v),6):s+=raw(sum(1<<m for m,w in enumerate(v[k:k+6]) if w))
    return s
def poly(p,i,j,fl=None):
    r=[]
    for n,g in enumerate([p.exterior]+list(p.interiors)):
        s=ring(np.array(g.coords)[:-1],i,j,None if fl is None else fl(n))
        if not s:
            if n==0:return ''
            continue
        r.append(s)
    return '.'.join(r)
def bld(L,i,j):
    nb=0
    L=sorted(L,key=lambda o:hil(o['x'],o['z']));x=int((i+.5)*CELL*4);z=int((j+.5)*CELL*4);s=''
    for o in L:
        t=o['t'];h=max(1,int(round(o['h']*2)))
        if any((o['x']-a)**2+(o['z']-b)**2<r*r for a,b,r in LM) and (o['h']>30 or o['a']>250):t=15
        if o['mr'] is not None:
            m=o['mr'];c=m.mean(0);u=m[1]-m[0];v=m[2]-m[1];w,d=np.hypot(*u),np.hypot(*v);an=math.degrees(math.atan2(u[1],u[0]))%180
            if an>=90:an-=90;w,d=d,w
            k=int(round(an/90*64))
            if k==64:k=0;w,d=d,w
            o['ci']=nb;nb+=1;X,Y=q(c[0]),q(c[1]);s+=raw(t)+sv(X-x)+sv(Y-z)+uv(max(2,round(w*2)))+uv(max(2,round(d*2)))+raw(k)+uv(h);x,z=X,Y
        else:
            P=o['p'];Q=[(q(a),q(b)) for a,b in P];Q=[p for n,p in enumerate(Q) if p!=Q[n-1]]
            if len(Q)<3:continue
            o['ci']=nb;nb+=1;s+=raw(t+32)+sv(Q[0][0]-x)+sv(Q[0][1]-z)+uv(len(Q))
            for a,b in zip(Q[:-1],Q[1:]):s+=sv(b[0]-a[0])+sv(b[1]-a[1])
            s+=uv(h);x,z=Q[0]
    return s
rows=[];tot=collections.Counter()
for k in sorted(set(cells)|set(by)):
    i,j=k;c=cells.get(k,dict(land=[],use=[]))
    if c['land']==1:l='*'
    else:l=','.join(w for w in (poly(p,i,j,lambda r,n=n:flags[(k,n,r)]) for n,p in enumerate(c['land'])) if w)
    b=bld(by.get(k,[]),i,j)
    u=','.join(raw(t)+w for t,w in ((t,poly(p,i,j)) for t,p in c['use']) if w)
    t=''.join(raw2(int((p[0]-i*CELL)*2)%1024)+raw2(int((p[1]-j*CELL)*2)%1024) for p in tr.get(k,[]))
    pr=[]
    for ty,p in c.get('pier',[]):
        for g in ([p] if p.geom_type=='Polygon' else getattr(p,'geoms',[])):
            co=np.array(g.exterior.coords)[:-1];w=('p' if ty=='p' else 'b')+uv(len(co));x,z=i*CELL*4,j*CELL*4
            for a,b_ in co:X,Y=q(a),q(b_);w+=sv(X-x)+sv(Y-z);x,z=X,Y
            pr.append(w)
    pr=','.join(pr);r=f'{i},{j}|{l}|{b}|{u}|{t}|{pr}';rows.append(r)
    for n,w in zip('lbutp',(l,b,u,t,pr)):tot[n]+=len(w)
print('cells',len(rows),tot,time.time()-t0)
with open(OUT+'cells.json','w') as f:f.write('[\n'+',\n'.join(json.dumps(r) for r in rows)+'\n]\n')
# ---------------- the real places: cell -> streets shops | bigger places | places without a building; names in the same order
R_,IN,BG,MO,FR=pickle.load(open('../data/fit.pkl','rb'));poi=pickle.load(open('../data/poi.pkl','rb'));pc_=collections.defaultdict(lambda:[[],[],[]]);ce=lambda o:(math.floor(o['x']/CELL),math.floor(o['z']/CELL))
for r in R_:
    o=bl[r['b']]
    if 'ci' in o:pc_[ce(o)][0].append((o['ci'],r['ty'],r['row'],r['x'],r['z'],r['w'],r['a']))
for b,l in IN.items():
    o=bl[b]
    if 'ci' in o:pc_[ce(o)][0]+=[(o['ci'],2,0,poi[a]['x'],poi[a]['z'],0,a) for a in l]
for b,a in BG.items():
    o=bl[b]
    if 'ci' in o:pc_[ce(o)][1]+=[(o['ci'],a)]+[(o['ci'],m) for m in MO.get(b,[])]
for a in FR:
    o=poi[a]
    if o['src']=='ov' and o['k'] in(108,110,111,114,120,131):continue   # no building there and no second source: the position cannot be trusted
    if shapely.contains_xy(land,o['x'],o['z']):pc_[ce(o)][2].append(a)
nm=lambda p:(p['ar']+'|'+p['en']) if p['en'] else p['ar'];PC={};NM=[];cn=collections.Counter()
for k in sorted(pc_):
    S,B,F=pc_[k];i,j=k;X0=int((i+.5)*CELL*4);Z0_=int((j+.5)*CELL*4);x,z=X0,Z0_;s=b='';f='';pb=0
    for bi,ty,row,px,pz,w,a in sorted(S,key=lambda r:(r[0],r[1],r[2],r[3],r[4])):
        p=poi[a];X,Y=q(px),q(pz);s+=uv(bi-pb)+raw(p['k'])+raw(ty+row*4)+sv(X-x)+sv(Y-z)+(raw(int(min(63,round(w*4)))) if ty<2 else '');x,z,pb=X,Y,bi;NM.append(nm(p));cn[ty]+=1
    pb=0;x,z=X0,Z0_
    for bi,a in sorted(B,key=lambda r:r[0]):p=poi[a];X,Y=q(p['x']),q(p['z']);b+=uv(bi-pb)+raw(p['k']-100)+sv(X-x)+sv(Y-z);x,z=X,Y;pb=bi;NM.append(nm(p));cn['big']+=1
    x,z=X0,Z0_
    for a in F:p=poi[a];X,Y=q(p['x']),q(p['z']);f+=raw(p['k']-100)+sv(X-x)+sv(Y-z);x,z=X,Y;NM.append(nm(p));cn['free']+=1
    PC[f'{i},{j}']=s+'|'+b+'|'+f
assert not any('\n' in n for n in NM)
json.dump(dict(cells=PC,names='\n'.join(NM)),open(OUT+'places.json','w'),ensure_ascii=False,separators=(',',':'));print('places',cn,len(NM),round(os.path.getsize(OUT+'places.json')/1e6,2),'MB')
print('buildings real',sum('est' not in o for o in bl),'estimated',sum('est' in o for o in bl))
# ---------------- terrain + track
g=np.round(np.load('../data/h100.npy')*10).astype(int);s=[]
for row in g:
    p=18;r='';n=0
    for v in row:
        d=int(v)-p;p=int(v)
        if d==0:n+=1;continue
        if n:r+='A'+uv(n-1);n=0
        r+=sv(d)
    if n:r+='A'+uv(n-1)
    s.append(r)
T_=np.load('../data/track.npy');T_=[[round(float(e-OX),1),round(float(OZ-n),1)] for e,n in T_[::3]]
pb,pg=load('place',50.31);pc=pb['basic_category'].to_pylist();pn=pb['names'].to_pylist();cf=pb['confidence'].to_pylist();pg=shapely.transform(pg,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]]))
gas=[(o['x'],o['z']) for o in bl if o['t']==12 and re.search('petrol|fuel|bapco|service station|محطة',o['n'],re.I)]
for i in range(len(pc)):
    if pc[i]=='gas_station' and cf[i]>.6 and shapely.contains_xy(land,pg[i].x,pg[i].y) and all((pg[i].x-a)**2+(pg[i].y-b)**2>120**2 for a,b in gas):gas.append((pg[i].x,pg[i].y))
json.dump(dict(origin=[OX,OZ],epsg=32639,cell=CELL,dem=dict(x0=E0-OX,z0=OZ-N1,step=100,w=int(g.shape[1]),h=int(g.shape[0]),rows=s),track=T_,gas=[[round(float(a)),round(float(b))] for a,b in gas],crossings=[[round(float(a)),round(float(b))] for a,b in cw]),open(OUT+'world.json','w'),separators=(',',':'))
for f in os.listdir(OUT):print(f,round(os.path.getsize(OUT+f)/1e6,2),'MB')
print(time.time()-t0)
