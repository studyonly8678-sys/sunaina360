# Stage 2: widths, medians, bridge heights
import sys;sys.path.insert(0,'.')
from geo import *
from hs import ground
import pickle,collections,time,heapq
from shapely.strtree import STRtree
from scipy.spatial import cKDTree
t0=time.time()
edges=pickle.load(open('../data/edges1.pkl','rb'))
def ln(p):return np.concatenate([[0],np.cumsum(np.hypot(*np.diff(p,axis=0).T))])
# drop tiny dead-end service stubs
deg=collections.Counter()
for e in edges:deg[e['a']]+=1;deg[e['b']]+=1
edges=[e for e in edges if not(e['c']==8 and (deg[e['a']]==1 or deg[e['b']]==1) and ln(e['p'])[-1]<18)]
lb,lg=load('land',50.27);lc=lb['class'].to_pylist();ls_=lb['subtype'].to_pylist()
land=shapely.union_all([shapely.make_valid(shapely.intersection(lg[i],WB)) for i in range(len(lc)) if ls_[i]=='land' and lc[i] in('land','island','islet') and lg[i].geom_type!='Point'])
land=shapely.transform(land,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]]))
land=shapely.make_valid(land).buffer(0);pickle.dump(land,open('../data/land.pkl','wb'));shapely.prepare(land)
print('land',time.time()-t0)
def oversea(p):return ~shapely.contains_xy(land,p[:,0],p[:,1])
G=[shapely.LineString(e['p']) for e in edges];T1=STRtree(G)
# half widths by class
DW={0:7.2,1:6.2,2:5.8,3:4.2,4:3.7,5:2.7,6:2.6,7:2.7,8:2.2,9:2.5,10:1.9}
DB={0:9,1:8,2:7.2,3:5.6,4:4.3,5:3.4,6:2.8,7:3.6,8:2.6,9:2.8,10:2.0}
for e in edges:
    e['hw']=(3.3 if e['c']<=2 else 2.9) if e['link'] else (DW if e['ow'] else DB)[e['c']]
    e['L']=ln(e['p'])[-1];e['med']=0.0
# opposite carriageway spacing for one-way arterials
S=[];SH=[];SI=[]
for i,e in enumerate(edges):
    if e['ow'] and e['c']<=5 and not e['link'] and e['L']>12:
        d=ln(e['p']);t=np.arange(6,e['L'],12.);x=np.interp(t,d,e['p'][:,0]);z=np.interp(t,d,e['p'][:,1]);x2=np.interp(t+1.5,d,e['p'][:,0]);z2=np.interp(t+1.5,d,e['p'][:,1]);x1=np.interp(t-1.5,d,e['p'][:,0]);z1=np.interp(t-1.5,d,e['p'][:,1])
        S.append(np.column_stack([x,z]));SH.append(np.arctan2(z2-z1,x2-x1));SI+= [i]*len(t)
S=np.vstack(S);SH=np.concatenate(SH);SI=np.array(SI);K=cKDTree(S)
nb=K.query_ball_point(S,34);gap=collections.defaultdict(list);cnt=collections.Counter(SI.tolist())
for a in range(len(S)):
    best=99
    for q in nb[a]:
        if SI[q]==SI[a]:continue
        dh=np.cos(SH[q]-SH[a])
        if dh>-.9:continue
        v=S[q]-S[a];lat=v[0]*-np.sin(SH[a])+v[1]*np.cos(SH[a]);lon=v[0]*np.cos(SH[a])+v[1]*np.sin(SH[a])
        if abs(lon)<9 and lat<-1:best=min(best,-lat)      # opposite traffic is on the left (z is south)
    if best<34:gap[SI[a]].append(best)
for i,v in gap.items():
    if len(v)<max(1,cnt[i]*.4):continue
    e=edges[i];d=float(np.percentile(v,40));e['hw']=max(2.6,min(e['hw'],d/2-.35));e['med']=min(12.,max(0.,d/2-e['hw']))
print('gaps',len(gap),time.time()-t0)
# clearance to buildings for small streets
bb,bg=load('building');bs=bb['subtype'].to_pylist();bc=bb['class'].to_pylist()
roof=np.array([bc[i] in('roof','carport') for i in range(len(bc))])
ba=shapely.area(bg);bg=shapely.transform(bg,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]]))
ok=(ba>30)&~roof;B=[x for x,o in zip(bg,ok) if o];TB=STRtree(B)
small=[i for i,e in enumerate(edges) if e['c']>=5 and e['c']!=10]
q=TB.query([G[i] for i in small],predicate='dwithin',distance=4.5)
dist=shapely.distance(np.array(G,object)[np.array(small)[q[0]]],np.array(B,object)[q[1]])
mn=collections.defaultdict(list)
for a,d in zip(q[0],dist):
    if d>.8:mn[small[a]].append(d)
for i,v in mn.items():
    e=edges[i];e['hw']=max(1.6,min(e['hw'],min(v)-.35))
print('widths',time.time()-t0)
# ---- grade separation
flag=[i for i,e in enumerate(edges) if e['br'].any() or e['tu'].any() or (e['lv']!=0).any()]
print('flagged',len(flag))
def at(e,s,k):
    d=e.get('d') if 'd' in e else ln(e['p']);j=int(np.clip(np.searchsorted(d,s),0,len(d)-1));j0=max(0,j-1)
    return max(e[k][j],e[k][j0]) if k!='tu' else (e[k][j] or e[k][j0])
cross=[]
for i in flag:
    for j in T1.query(G[i],predicate='intersects'):
        if j==i:continue
        e,f=edges[i],edges[j]
        X=shapely.intersection(G[i],G[j])
        for p in ([X] if X.geom_type=='Point' else list(getattr(X,'geoms',[]))):
            if p.geom_type!='Point':continue
            s=G[i].project(p);t=G[j].project(p)
            if min(np.hypot(p.x-c[0],p.y-c[1]) for c in(e['p'][0],e['p'][-1]))<2 and min(np.hypot(p.x-c[0],p.y-c[1]) for c in(f['p'][0],f['p'][-1]))<2:continue
            def lev(e,s):
                l=at(e,s,'lv');return l if l else (.5 if at(e,s,'br') else -.5 if at(e,s,'tu') else 0)
            le,lf=lev(e,s),lev(f,t)
            if le==lf:continue
            if le>lf:cross.append((i,s,j,t,p.x,p.y))
            elif j not in flag:cross.append((j,t,i,s,p.x,p.y))
cross=list({(a,round(s),b,round(t)):(a,s,b,t,x,y) for a,s,b,t,x,y in cross}.values())
# real underpasses of main roads: the road below goes down into the ground and the road above stays where it is
SINK=sorted(i for i,e in enumerate(edges) if e['c']<=2 and e['tu'].any() and e['L']>400)
def spans(e):
    d=ln(e['p']);o=[];k=0;tu=e['tu']
    while k<len(d):
        if tu[k]:
            j=k
            while j+1<len(d) and tu[j+1]:j+=1
            if d[j]-d[k]>5:o.append((d[k],d[j]))
            k=j+1
        else:k+=1
    return o
under={i:spans(edges[i]) for i in SINK};over=collections.defaultdict(list)
for a,s,b,t,x,z in cross:
    if b in under and any(u-12<t<v+12 for u,v in under[b]):over[b].append((round(t),edges[a]['c'],round(edges[a]['hw'],1)))
for i in SINK:
    e=edges[i];print('under',i,e['n'],'L',round(e['L']),'spans',[(round(u),round(v)) for u,v in under[i]],'above',sorted(over[i]),'at',[round(float(q)) for q in e['p'][len(e['p'])//2]])
cross=[c for c in cross if not(c[2] in under and any(u-12<c[3]<v+12 for u,v in under[c[2]]))]
print('crossings',len(cross),time.time()-t0)
# edges over water
cb=shapely.boundary(land);TW=[];
cand=set(int(k) for k in T1.query(cb,predicate='intersects'))
cand|=set(i for i in flag if oversea(edges[i]['p']).any())
grow=True
adj=collections.defaultdict(list)
for i,e in enumerate(edges):adj[e['a']].append(i);adj[e['b']].append(i)
sea=set()
st=[i for i in cand]
while st:
    i=st.pop()
    if i in sea:continue
    e=edges[i]
    if not oversea(e['p']).any() and i not in cand:continue
    sea.add(i)
    for v in(e['a'],e['b']):
        if oversea(np.array([e['p'][0] if v==e['a'] else e['p'][-1]]))[0]:st+=adj[v]
print('sea edges',len(sea))
# region of interest for the height solver
seed=set(a for a,*_ in cross)|sea|set(i for i in flag if edges[i]['br'].any())
roi=set(seed);fr=set(seed)
D0={}
h=[(0.,v) for i in seed for v in(edges[i]['a'],edges[i]['b'])];heapq.heapify(h)
while h:
    d,v=heapq.heappop(h)
    if D0.get(v,1e9)<=d or d>260:continue
    D0[v]=d
    for i in adj[v]:
        roi.add(i);e=edges[i];w=e['b'] if e['a']==v else e['a'];heapq.heappush(h,(d+e['L'],w))
print('roi',len(roi),time.time()-t0)
STEP=9.
V=[];nodeV={};E2=collections.defaultdict(list)
def addv(x,z):V.append((x,z));return len(V)-1
ev={}
for i in roi:
    e=edges[i];d=ln(e['p']);n=max(1,int(round(e['L']/STEP)));t=np.unique(np.round(np.concatenate([np.linspace(0,e['L'],n+1),d if e['L']<4000 and len(d)<400 else []]),2))
    keep=[t[0]]
    for q_ in t[1:-1]:
        if q_-keep[-1]>4 and t[-1]-q_>4:keep.append(q_)
    t=np.array(keep+[t[-1]])
    P=np.column_stack([np.interp(t,d,e['p'][:,0]),np.interp(t,d,e['p'][:,1])])
    j=np.clip(np.searchsorted(d,t-1e-6),0,len(d)-1);j0=np.maximum(0,j-1)
    e['lv']=np.where(np.abs(e['lv'][j])<np.abs(e['lv'][j0]),e['lv'][j],e['lv'][j0]) if len(t)>2 else np.array([e['lv'][0],e['lv'][-1]]);bb_=e['br'];e['br']=(bb_[j]&bb_[j0]) if len(t)>2 else np.array([bb_[0],bb_[-1]]);e['tu']=(e['tu'][j]&e['tu'][j0]) if len(t)>2 else np.array([e['tu'][0],e['tu'][-1]])
    e['p']=P;e['d']=t
    ids=[]
    for k in range(len(t)):
        if k==0 or k==len(t)-1:
            v=e['a'] if k==0 else e['b']
            if v not in nodeV:nodeV[v]=addv(*P[k])
            ids.append(nodeV[v])
        else:ids.append(addv(*P[k]))
    ev[i]=ids
    for k in range(len(t)-1):
        w=t[k+1]-t[k];E2[ids[k]].append((ids[k+1],w));E2[ids[k+1]].append((ids[k],w))
V=np.array(V);gr=ground(V[:,0],V[:,1]);wt=np.zeros(len(V),bool)
for i in sea:
    o=oversea(edges[i]['p'])
    for k,v in enumerate(ev[i]):wt[v]|=o[k]
req=gr.copy();req[wt]=np.maximum(req[wt],3.4)
# humps on long spans
for i in sea:
    e=edges[i];o=np.array([wt[v] for v in ev[i]]);br=e['br']&o;ids=np.array(ev[i])
    k=0
    while k<len(ids):
        if br[k]:
            j=k
            while j+1<len(ids) and br[j+1]:j+=1
            L=e['d'][j]-e['d'][k]
            if L>180 and e['c']<=4:
                t=(e['d'][k:j+1]-e['d'][k])/L;A=min(7.5,2+L*.012);w=min(.5,220/L)
                req[ids[k:j+1]]=np.maximum(req[ids[k:j+1]],3.4+A*np.exp(-((t-.5)/w)**2*2.2)*np.sin(np.pi*np.clip(t,0,1))**.5)
            k=j+1
        else:k+=1
SL=.062
def spread(H):
    h=[(-H[v],v) for v in range(len(H)) if H[v]>gr[v]+.05];heapq.heapify(h)
    while h:
        a,v=heapq.heappop(h);a=-a
        if a<H[v]-1e-6:continue
        for w,l in E2[v]:
            q=a-SL*l
            if q>H[w]+.01:H[w]=q;heapq.heappush(h,(-q,w))
    return H
H=spread(req.copy());deck=np.zeros(len(V),bool)
def vnear(i,s,r):
    d=edges[i]['d'];k=[a for a in range(len(d)) if abs(d[a]-s)<=r]
    return [ev[i][a] for a in(k or [int(np.abs(d-s).argmin())])]
def walk(i,s,r):   # vertices of edge i and its neighbours within r metres of position s
    e=edges[i];out={};h=[]
    for k,v in enumerate(ev[i]):
        dd=abs(e['d'][k]-s)
        if dd<=r:out[v]=dd
    h=list(out);
    while h:
        v=h.pop()
        for w,l in E2[v]:
            if out[v]+l<=r and out.get(w,1e9)>out[v]+l:out[w]=out[v]+l;h.append(w)
    return list(out)
# a flyover flagged as one bridge stays up along its whole length
vbr=np.zeros(len(V),bool)
for i in roi:
    e=edges[i]
    for k,v in enumerate(ev[i]):
        if e['br'][k]:vbr[v]=True
comp=-np.ones(len(V),int);cn=0
for v in np.nonzero(vbr)[0]:
    if comp[v]>=0:continue
    st=[v];comp[v]=cn
    while st:
        u=st.pop()
        for w,l in E2[u]:
            if vbr[w] and comp[w]<0:comp[w]=cn;st.append(w)
    cn+=1
hot=set()
for a,s,b,t,x,z in cross:
    if a in ev:
        for v in vnear(a,s,12):
            if comp[v]>=0:hot.add(comp[v])
for v in np.nonzero(vbr)[0]:
    if comp[v] in hot and not wt[v]:req[v]=max(req[v],gr[v]+5.6)
print('viaducts',cn,len(hot))
H=spread(np.maximum(H,req).copy())
for it in range(4):
    ch=0
    for a,s,b,t,x,z in cross:
        if a not in ev:continue
        hb=max(H[v] for v in vnear(b,t,6)) if b in ev else float(ground(x,z))
        need=hb+6.1
        for v in walk(a,s,edges[b]['hw']+4):
            deck[v]=True
            if req[v]<need-.05:req[v]=need;ch+=1
    H=spread(np.maximum(H,req).copy())
    print('iter',it,ch,round(H.max(),1))
    if not ch:break
# smooth crests
for _ in range(10):
    H2=H.copy()
    for v,l in E2.items():
        if H[v]>gr[v]+.05 and len(l)==2:H2[v]=max(req[v],.5*H[v]+.25*(H[l[0][0]]+H[l[1][0]]))
    H=np.maximum(H2,gr)
for i in roi:
    e=edges[i];ids=ev[i];e['h']=np.array([H[v]-gr[v] for v in ids]);e['h'][e['h']<.12]=0
    e['wt']=np.array([wt[v] for v in ids]);e['dk']=np.array([deck[v] or wt[v] for v in ids])|e['br']
    e['dk']&=e['h']>1.2
SINKD,RAMP=6.2,150.
# both directions of a road go under the same roof: each covered part reaches as far as the other's
LS={i:shapely.LineString(edges[i]['p']) for i in SINK};twin={}
for i in SINK:
    for j in SINK:
        if j!=i and under[i] and under[j]:
            m=shapely.distance(LS[j],shapely.line_interpolate_point(LS[i],np.linspace(under[i][0][0],under[i][0][1],9))).min()
            if m<edges[i]['hw']+edges[j]['hw']+3.6:twin[i]=j
new={}
for i,j in twin.items():
    (u,v),(a,b)=under[i][0],under[j][0];q=sorted(LS[i].project(LS[j].interpolate(t)) for t in(a,b));new[i]=[(min(u,q[0]),max(v,q[1]))]
under.update(new);print('twins',twin,{i:[(round(a),round(b)) for a,b in under[i]] for i in new})
for i in SINK:
    e=edges[i];d=ln(e['p']);L=d[-1];U=under[i]
    if not U:continue
    prof=lambda s:max(min(1.,max(0.,1-max(u-s,s-v,0)/min(RAMP,(u if s<u else L-v)-6))) for u,v in U)
    t=np.unique(np.round(np.concatenate([d]+[np.arange(max(2,u-RAMP),min(L-2,v+RAMP),8.) for u,v in U]+[[u,v] for u,v in U]),2));keep=[t[0]]
    must={round(q,2) for uv_ in U for q in uv_}
    for q in t[1:-1]:
        if round(q,2) in must and keep and q-keep[-1]<=3:keep.pop() if len(keep)>1 and round(keep[-1],2) not in must else None
        if q-keep[-1]>3 or round(q,2) in must:keep.append(q)
    t=np.array(keep+[t[-1]]);P=np.column_stack([np.interp(t,d,e['p'][:,0]),np.interp(t,d,e['p'][:,1])]);f=np.array([prof(s) for s in t]);f=f*f*(3-2*f)
    e['tu']=np.array([any(u-.1<=s<=v+.1 for u,v in U) for s in t]);n=len(t);e['lv']=np.zeros(n);e['br']=np.zeros(n,bool);e['wt']=np.zeros(n,bool);e['p']=P;e['d']=t;e['h']=-SINKD*f;e['h'][f<.01]=0;e['dk']=e['tu'].copy();e['cut']=1
    sl=np.abs(np.diff(e['h'])/np.diff(t)).max();print('sunk',i,e['n'],'points',n,'steepest',round(float(sl)*100,1),'%')
# both directions of one road share a trench: neither is wider than half the way to the other
for i in SINK:
    e=edges[i];A=shapely.LineString(e['p']);low=e['p'][e['h']<-.05]
    for j in SINK:
        if j==i:continue
        m=shapely.distance(shapely.LineString(edges[j]['p']),shapely.points(low)).min()
        if m<e['hw']+edges[j]['hw']+3.6 and e['hw']>m/2-.15:print('narrower',i,e['n'],round(e['hw'],2),'->',round(float(m/2-.15),2));e['hw']=float(m/2-.15)
up=[i for i in roi if (edges[i]['h']>.3).any()]
print('raised edges',len(up),'km',round(sum(edges[i]['L'] for i in up)/1000,1),'max',max(edges[i]['h'].max() for i in up),time.time()-t0)
pickle.dump((edges,cross),open(sys.argv[1] if len(sys.argv)>1 else '../data/edges2_raw.pkl','wb'))
