# Repairs of the road graph after b_roads2.py (reads ../data/edges2_raw.pkl, writes ../data/edges2.pkl):
#  - roads of other countries that lie at the edge of the map leave the graph (tracks of the Saudi shore)
#  - short stubs of streets that were never built on (loose ends at new roundabouts) are taken away
#  - one-way lanes that lead nowhere are joined to the lane beside them, or opened in both directions
#  - small separate pieces within 25 m of the network are joined; names lose stray quotes
import pickle,math,collections,os,shutil,numpy as np
from scipy.spatial import cKDTree
RAW='../data/edges2_raw.pkl';OUT='../data/edges2.pkl'
if not os.path.exists(RAW):shutil.copy(OUT,RAW)
E,cross=pickle.load(open(RAW,'rb'));n0=len(E);stat=collections.Counter()
mid=lambda e:e['p'][len(e['p'])//2]
def abroad(e):
    x,z=mid(e)
    return (x>24300 and z>56200) or (x<-24000 and z>20000)      # Qatar's coast, tracks of the Saudi shore
km=sum(e['L'] for e in E if abroad(e))/1000;gone=[i for i,e in enumerate(E) if abroad(e)];stat['edges abroad']=len(gone);print('abroad km',round(km,1),collections.Counter(E[i]['c'] for i in gone))
# the pairs of crossing roads (cross) refer to edge numbers, so nothing is renumbered before the end
dead=set(gone);pos={}
for e in E:pos[e['a']]=e['p'][0];pos[e['b']]=e['p'][-1]
live=lambda:[i for i in range(len(E)) if i not in dead]
def degrees(maxc=8):
    d=collections.Counter()
    for i in live():
        if E[i]['c']<=maxc:d[E[i]['a']]+=1;d[E[i]['b']]+=1
    return d
# stubs
for it in range(2):
    d=degrees(10)
    for i in live():
        e=E[i]
        if e['c']<=4 and e['L']<80 and (d[e['a']]==1 or d[e['b']]==1):
            x,z=pos[e['a']] if d[e['a']]==1 else pos[e['b']]
            if (abs(x-4146)<4 and abs(z-35110)<8):continue   # two halves of King Hamad highway at the gate of Durrat: joined below
            dead.add(i);stat['stubs']+=1;print('stub',e['c'],e['n'] or '-',round(x),round(z),round(e['L']))
def link(a,b,c,ow,hw=None,name=None):
    P=np.array([pos[a],pos[b]],float);L=float(np.hypot(*(P[1]-P[0])));m=2
    E.append(dict(p=P,lv=np.zeros(m),br=np.zeros(m,bool),tu=np.zeros(m,bool),c=c,link=False,ow=ow,n=name,sp=0,un=False,sub=None,uc=False,seg=-1,a=a,b=b,hw=hw or {2:4.4,3:3.6,4:3.4,5:3.0}.get(c,2.4),L=L,med=0.0));stat['links']+=1;return L
at=collections.defaultdict(list)
for i in live():at[E[i]['a']].append(i);at[E[i]['b']].append(i)
high=lambda n:any('h' in E[i] and (E[i]['h'][0] if E[i]['a']==n else E[i]['h'][-1])>.3 for i in at[n])
def node(x,z,r=6,maxc=8):
    b=min((n for n in at if any(E[i]['c']<=maxc for i in at[n])),key=lambda n:math.hypot(pos[n][0]-x,pos[n][1]-z));assert math.hypot(pos[b][0]-x,pos[b][1]-z)<r,(x,z,pos[b]);return b
# joins seen on the map: the ends lie a few metres apart
print('join Durrat gate',link(node(4146,35107.3,4),node(4146,35113.3,4),4,0,name='شارع الملك حمد'))
def split(i,x,z):   # a new node on a level road at its nearest corner or point
    e=E[i];P=e['p'];best=(1e9,0,0)
    for k in range(len(P)-1):
        v=P[k+1]-P[k];t=min(1,max(0,((x-P[k][0])*v[0]+(z-P[k][1])*v[1])/max(1e-9,v@v)));q=P[k]+v*t;d=math.hypot(q[0]-x,q[1]-z)
        if d<best[0]:best=(d,k,t)
    d,k,t=best;q=P[k]+(P[k+1]-P[k])*t;n=max(max(a['a'],a['b']) for a in E)+1;A=dict(e);B=dict(e)
    for key in('p','lv','br','tu','h','wt','dk'):
        if key not in e:continue
        V=np.asarray(e[key]);m=q if key=='p' else V[k];A[key]=np.concatenate([V[:k+1],[m]]);B[key]=np.concatenate([[m],V[k+1:]])
    for o in(A,B):o['L']=float(np.hypot(*np.diff(o['p'],axis=0).T).sum())
    A['b']=n;B['a']=n;dead.add(i);E.extend([A,B]);pos[n]=q;i1,i2=len(E)-2,len(E)-1;at[A['a']].append(i1);at[n]+=[i1,i2];at[B['b']].append(i2);stat['split']+=1;return n,d
a=node(4896,-7588);c=[(min(math.hypot(px-4896,pz+7588) for px,pz in E[i]['p']),i) for i in live() if E[i]['c']==2 and abs(mid(E[i])[0]-4896)<400 and abs(mid(E[i])[1]+7588)<400];n,d=split(min(c)[1],*pos[a]);print('join road 2209 to',E[-1]['n'],round(d,1));link(a,n,4,0,name='طريق 2209')
print('join Dilmunia pair',link(node(11798,-12771),node(11764,-12743),4,1))
# one-way lanes without a way on
def flow():
    inn=collections.defaultdict(list);out=collections.defaultdict(list)
    for i in live():
        e=E[i]
        if e['c']>8:continue
        out[e['a']].append(i);inn[e['b']].append(i)
        if not e['ow']:out[e['b']].append(i);inn[e['a']].append(i)
    return inn,out
inn,out=flow();trap=[n for n in inn if not out[n]];src=[n for n in out if not inn[n]];S=cKDTree([pos[n] for n in src]);used=set()
for n in trap:
    if pos[n][0]<-32000:continue                          # the Saudi end of the causeway, beyond the border gate
    d,k=S.query(pos[n]);m=src[k]
    if d<20 and m not in used and not high(n) and not high(m) and E[inn[n][0]]['c']>4:used.add(m);link(n,m,max(5,min(8,E[inn[n][0]]['c'])),1);continue
    i=inn[n][0]
    for _ in range(12):                                   # open the lane back to the last place with another way on
        e=E[i];e['ow']=0;stat['opened both ways']+=1;a=e['a']
        o=[j for j in out[a] if j!=i]
        if o or not inn[a]:break
        i=inn[a][0]
# separate pieces
par={}
def find(x):
    while par.setdefault(x,x)!=x:par[x]=par[par[x]];x=par[x]
    return x
def parts():
    par.clear()
    for i in live():
        if E[i]['c']!=9:
            a,b=find(E[i]['a']),find(E[i]['b'])
            if a!=b:par[a]=b
    L=collections.Counter()
    for i in live():
        if E[i]['c']!=9:L[find(E[i]['a'])]+=E[i]['L']
    return L
L=parts();main=L.most_common(1)[0][0]
mn=[n for n in {x for i in live() for x in(E[i]['a'],E[i]['b']) if E[i]['c'] in(4,5,6,7,8,10)} if find(n)==main and not high(n)];T=cKDTree([pos[n] for n in mn])
for r,l in L.most_common():
    if r==main:continue
    ns=list({x for i in live() if E[i]['c']!=9 and find(E[i]['a'])==r for x in(E[i]['a'],E[i]['b'])});d,k=T.query([pos[n] for n in ns]);j=int(np.argmin(d));x,z=pos[ns[j]]
    print('piece',round(l/1000,2),'km at',round(x),round(z),'gap',round(float(d[j])))
    if d[j]<25 and not high(ns[j]):link(ns[j],mn[k[j]],8,0)
for e in E:
    if e['n']:
        s=e['n'].strip().strip('"').strip()
        if s!=e['n']:e['n']=s;stat['names cleaned']+=1
keep=live();ren={i:k for k,i in enumerate(keep)};E2=[E[i] for i in keep]
cross2=[(ren[a],s,ren[b],t,x,z) for a,s,b,t,x,z in cross if a in ren and b in ren]
print('edges',n0,'->',len(E2),dict(stat));L=parts();print('parts left',len(L),'main',round(L.most_common(1)[0][1]/sum(L.values())*100,2),'%')
pickle.dump((E2,cross2),open(OUT,'wb'))
