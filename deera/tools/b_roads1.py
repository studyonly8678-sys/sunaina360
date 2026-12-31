# Stage 1: Overture segments -> clean graph of edges (pickled)
import sys;sys.path.insert(0,'.')
from geo import *
import pickle,re,collections,time
t0=time.time()
KEEP={'motorway':0,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'residential':5,'living_street':6,'unclassified':7,'service':8,'pedestrian':9,'track':10}
b,g=load('segment');cl=b['class'].to_pylist();sc=b['subclass'].to_pylist();con=b['connectors'].to_pylist();rf=b['road_flags'].to_pylist();lr=b['level_rules'].to_pylist();ac=b['access_restrictions'].to_pylist();sl=b['speed_limits'].to_pylist();nm=b['names'].to_pylist();rs=b['road_surface'].to_pylist();ids=b['id'].to_pylist()
cb,cg=load('connector');cid={k:(x-OX,OZ-y) for k,x,y in zip(cb['id'].to_pylist(),shapely.get_x(cg),shapely.get_y(cg))}
print('loaded',time.time()-t0)
def name(n):
    a=ar(n)
    if not a and n:
        p=n['primary'] or '';e=dict(n['common'] or []).get('en') or p
        if 'Chal' in p or 'Khalifa Bin Salman Causeway' in e:return 'جسر الشيخ خليفة بن سلمان'
        if 'Isa Bin Salman Causeway' in e:return 'جسر الشيخ عيسى بن سلمان'
        m=re.match(r'(Avenue|Ave|Road|Rd|Highway|Way|Lane|Block)[ _.]*(\d+)',e,re.I)
        if m:return {'a':'شارع ','r':'طريق ','h':'شارع ','w':'ممر ','l':'ممر ','b':'مجمع '}[m.group(1)[0].lower()]+m.group(2)
        return None
    if a:
        a=re.sub('[\u064b-\u0652\u0640]','',a).strip();a=re.sub(r'\s+',' ',a)
        a=a.replace('ام النعسان','أم النعسان').replace('شارع اوال','شارع أوال')
    return a
def oneway(r):
    f=k=False
    for x in r or []:
        w=x.get('when') or {}
        if x['access_type']=='denied' and w.get('heading') and not w.get('mode') and not w.get('vehicle') and not w.get('using') and not w.get('during'):
            if w['heading']=='backward':k=True
            else:f=True
    return 1 if k and not f else -1 if f and not k else 0
ix=[i for i in range(len(cl)) if cl[i] in KEEP and g[i].geom_type=='LineString']
use=collections.Counter(c['connector_id'] for i in ix for c in con[i])
WX0,WX1,WZ0,WZ1=-27000,28500,-23000,67000
edges=[]
for i in ix:
    P=shapely.get_coordinates(g[i]);P=np.column_stack([P[:,0]-OX,OZ-P[:,1]])
    if P[:,0].max()<WX0 or P[:,0].min()>WX1 or P[:,1].max()<WZ0 or P[:,1].min()>WZ1:continue
    if P[:,0].mean()>23500 and P[:,1].mean()>56500:continue   # Qatar side
    d=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(P,axis=0).T))]);L=d[-1]
    if L<.5:continue
    # flag boundaries become vertices
    fl=[];cuts=[]
    for x in rf[i] or []:
        a,z_=x['between'] or (0,1)
        for v in x['values']:
            if v in('is_bridge','is_tunnel','is_link','is_covered','is_under_construction'):fl.append((v,a*L,z_*L));cuts+=[a*L,z_*L]
    for x in lr[i] or []:
        a,z_=x['between'] or (0,1);fl.append((x['value'],a*L,z_*L));cuts+=[a*L,z_*L]
    add=[c for c in cuts if 0.5<c<L-.5 and np.abs(d-c).min()>.5]
    if add:
        nd=np.sort(np.concatenate([d,add]));P=np.column_stack([np.interp(nd,d,P[:,0]),np.interp(nd,d,P[:,1])]);d=nd
    n=len(P);lvl=np.zeros(n,int);br=np.zeros(n,bool);tu=np.zeros(n,bool);link=cl[i]!='service' and sc[i]=='link';con_=False
    for v,a,z_ in fl:
        m=(d>=a-.3)&(d<=z_+.3)
        if v=='is_bridge':br|=m
        elif v=='is_tunnel':tu|=m
        elif v=='is_link':link=True
        elif v=='is_under_construction':con_=True
        elif isinstance(v,int):lvl[m]=v
    k=[0,n-1]
    for c in con[i]:
        q=c['connector_id']
        if use[q]>1 and q in cid:
            p=cid[q];e=np.hypot(P[:,0]-p[0],P[:,1]-p[1]);j=int(e.argmin())
            if e[j]<1.5:k.append(j)
    k=sorted(set(k));ow=oneway(ac[i])
    sp=0
    for s in sl[i] or []:
        if s['max_speed'] and s['between'] is None:sp=s['max_speed']['value']
    un=bool(rs[i]) and any(x['value'] in('unpaved','dirt','gravel') for x in rs[i])
    nme=name(nm[i]);cc=KEEP[cl[i]]
    for a,z_ in zip(k[:-1],k[1:]):
        Q=P[a:z_+1]
        e=dict(p=Q,lv=lvl[a:z_+1],br=br[a:z_+1],tu=tu[a:z_+1],c=cc,link=link,ow=ow,n=nme,sp=sp,un=un,sub=sc[i],uc=con_,seg=i)
        if ow<0:
            e['p']=Q[::-1];e['lv']=e['lv'][::-1];e['br']=e['br'][::-1];e['tu']=e['tu'][::-1];e['ow']=1
        edges.append(e)
print('edges',len(edges),time.time()-t0)
# nodes by rounded coordinate
def key(p):return (round(p[0]*4),round(p[1]*4))
nid={}
def node(p):
    k=key(p)
    for dx in(0,-1,1):
        for dz in(0,-1,1):
            q=(k[0]+dx,k[1]+dz)
            if q in nid:return nid[q]
    nid[k]=len(nid);return nid[k]
for e in edges:e['a']=node(e['p'][0]);e['b']=node(e['p'][-1])
edges=[e for e in edges if not(e['a']==e['b'] and len(e['p'])<4)]
# merge degree-2 chains of alike edges
adj=collections.defaultdict(list)
for i,e in enumerate(edges):adj[e['a']].append(i);adj[e['b']].append(i)
alive=[True]*len(edges);merged=0
def same(e,f):return e['c']==f['c'] and e['ow']==f['ow'] and e['link']==f['link'] and e['n']==f['n'] and e['un']==f['un'] and e['sub']==f['sub']
for v in list(adj):
    l=[i for i in adj[v] if alive[i]]
    if len(l)!=2 or l[0]==l[1]:continue
    e,f=edges[l[0]],edges[l[1]]
    if not same(e,f):continue
    if e['a']==e['b'] or f['a']==f['b']:continue
    if e['b']!=v:
        if e['ow']:
            if f['b']!=v:continue
            e,f=f,e;l=l[::-1]
        else:
            for q in('p','lv','br','tu'):e[q]=e[q][::-1]
            e['a'],e['b']=e['b'],e['a']
    if f['a']!=v:
        if f['ow']:continue
        for q in('p','lv','br','tu'):f[q]=f[q][::-1]
        f['a'],f['b']=f['b'],f['a']
    if e['a']==f['b']:continue
    n=len(e['p'])
    for q in('p','lv','br','tu'):e[q]=np.concatenate([e[q],f[q][1:]])
    e['b']=f['b'];e['sp']=max(e['sp'],f['sp']);alive[l[1]]=False;adj[f['b']]=[l[0] if i==l[1] else i for i in adj[f['b']]];merged+=1
edges=[e for i,e in enumerate(edges) if alive[i]]
print('after merge',len(edges),'merged',merged,time.time()-t0)
print(collections.Counter(e['c'] for e in edges));print('pts',sum(len(e['p']) for e in edges))
pickle.dump(edges,open('../data/edges1.pkl','wb'))
