# buildings: classify, height, clip against main roads
import sys;sys.path.insert(0,'.')
from geo import *
import pickle,re,collections,time,math
from shapely.strtree import STRtree
t0=time.time()
edges,_=pickle.load(open('../data/edges2.pkl','rb'));land=pickle.load(open('../data/land.pkl','rb'))
b,g=load('building',50.31)
g=shapely.transform(g,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]]))
c=shapely.centroid(g);cx=shapely.get_x(c);cz=shapely.get_y(c);ar_=shapely.area(g)
m=(cx>-27000)&(cx<28500)&(cz>-23000)&(cz<67000)&(ar_>13)&~((cx>23500)&(cz>56500))
ix=np.nonzero(m)[0];print(len(ix))
st=b['subtype'].to_pylist();cl=b['class'].to_pylist();h=b['height'].to_pylist();fl=b['num_floors'].to_pylist();nm=b['names'].to_pylist();ug=b['is_underground'].to_pylist()
P=[]
for i in ix:
    q=g[i]
    if q.geom_type=='MultiPolygon':q=max(q.geoms,key=lambda a:a.area)
    if not q.is_valid:
        q=shapely.make_valid(q)
        if q.geom_type!='Polygon':
            q=[a for a in getattr(q,'geoms',[]) if a.geom_type=='Polygon'];q=max(q,key=lambda a:a.area) if q else None
    P.append(q)
ok=[k for k,q in enumerate(P) if q is not None and not ug[ix[k]]];ix=ix[ok];P=[P[k] for k in ok]
# main-road ribbons cut buildings; small streets crossing a building make it a canopy/remove it
big=[shapely.LineString(e['p']).buffer(e['hw']+1.0,cap_style='flat') for e in edges if e['c']<=4 and len(e['p'])>1]
TR=STRtree(big);q=TR.query(np.array(P,object),predicate='intersects')
hit=collections.defaultdict(list)
for a,r in zip(*q):hit[a].append(big[r])
sm=[shapely.LineString(e['p']) for e in edges if e['c'] in(5,6,7,8)];TS=STRtree(sm);q=TS.query(np.array(P,object),predicate='intersects')
cross=collections.defaultdict(float)
for a,r in zip(*q):cross[a]+=shapely.intersection(P[a],sm[r]).length
print('road tests',time.time()-t0)
# land-use lookup
lb,lg=load('land_use',50.31);lcl=lb['class'].to_pylist();lg=shapely.make_valid(shapely.transform(lg,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]])))
want={'industrial':'ind','works':'ind','farmland':'farm','orchard':'farm','farmyard':'farm','school':'school','university':'school','college':'school','hospital':'hosp','retail':'shop','commercial':'shop','military':'mil','base':'mil','airfield':'mil','naval_base':'mil','resort':'resort','beach_resort':'resort'}
U=[(want[a],p) for a,p in zip(lcl,lg) if a in want and p.geom_type.endswith('Polygon')];TU=STRtree([p for _,p in U])
C=np.array([shapely.centroid(p) for p in P],object);q=TU.query(C,predicate='within');use={}
for a,r in zip(*q):use.setdefault(a,set()).add(U[r][0])
# mosques from the places layer
pb,pg=load('place',50.31);pc=pb['basic_category'].to_pylist();pn=pb['names'].to_pylist();pg=shapely.transform(pg,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]]))
rx=re.compile('mosque|masjid|مسجد|جامع |مصلى',re.I)
mp=[pg[i] for i in range(len(pc)) if pc[i]=='muslim_place_of_worship' or (pn[i] and rx.search(pn[i]['primary'] or ''))]
TP=STRtree(P);mos=set()
for p in mp:
    k=[a for a in TP.query(p.buffer(25)) if 90<P[a].area<4000]
    if k:mos.add(min(k,key=lambda a:P[a].distance(p)*3+abs(P[a].area-450)/60))
print('mosque hits',len(mp),len(mos))
ib,ig=load('infrastructure',50.31);icl=ib['class'].to_pylist();ig=shapely.transform(ig,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]]))
for i in range(len(icl)):
    if icl[i]=='minaret':
        k=[a for a in TP.query(ig[i].buffer(30)) if 90<P[a].area<6000]
        if k:mos.add(min(k,key=lambda a:P[a].distance(ig[i])))
Z=[('old',6150,-10650,950),('old',2650,-8250,800),('old',3300,-7900,500),('jff',5900,-6750,1150),('seef',-900,-9300,1100),('seef',400,-8900,700),('off',3950,-9550,620),('off',2700,-9200,500),('mid',4500,-8450,800),('mid',3300,-7000,1200),('mid',1700,-7300,900),('jff',4800,-4900,700),('new',11300,-14600,1500),('new',9500,-15200,2500),('new',-300,-9750,500),('new',1600,-10000,700),('new',3300,-10300,900),('mid',750,-7900,700),('bay',12000,-12500,1200),('dur',10500,38500,3500)]
rng=np.random.default_rng(7);out=[];stat=collections.Counter()
for k,p in enumerate(P):
    i=ix[k];a=p.area;s,cc=st[i],cl[i];x,z=shapely.get_x(C[k]),shapely.get_y(C[k]);n=(nm[i] or {}).get('primary') or '';u=use.get(k,set());H=h[i] or 0;F=fl[i] or 0
    named=bool(n)
    if k in hit and not(H>25):
        r=shapely.union_all(hit[k]);d=shapely.difference(p,r)
        if d.geom_type!='Polygon':d=max([w for w in getattr(d,'geoms',[]) if w.geom_type=='Polygon'],key=lambda w:w.area,default=None)
        if d is None or d.area<.45*a:
            if a>900 or cc=='roof':cc='roof'   # bridge-like canopy over a road
            else:stat['cut']+=1;continue
        else:p=d;a=p.area
    canopy=cc in('roof','carport')
    if not canopy and cross.get(k,0)>4 and s!='religious' and k not in mos:
        if a<260:stat['streetcut']+=1;continue
        if cross[k]>.35*math.sqrt(a):canopy=a<3500
    zt=[t for t,zx,zz,zr in Z if (x-zx)**2+(z-zz)**2<zr*zr]
    r=rng.random();r2=rng.random()
    if cc=='storage_tank':t=13
    elif canopy:t=12
    elif s=='religious' or k in mos or cc=='mosque':t=8 if s!='religious' or cc in('mosque',None) else 9
    elif cc in('hangar','warehouse','industrial') or ('ind' in u and a>60):t=6
    elif cc in('stadium','grandstand'):t=17
    elif s=='medical' or 'hosp' in u and a>150:t=10
    elif s=='education' or 'school' in u and a>120:t=9
    elif cc=='hotel' or re.search('hotel|suites|فندق',n,re.I):t=14
    elif H>=38 or F>=11:t=3 if (cc in('office','commercial') or s=='commercial' or 'off' in zt) else 2
    elif a>3200 and cc not in('apartments','residential','house'):t=11 if 'shop' in u or cc=='retail' or a>5000 else 6
    elif cc in('retail','commercial','supermarket','kiosk') or s=='commercial' or 'shop' in u and a>80:t=4
    elif cc=='apartments':t=1
    elif a<38:t=7
    elif 'farm' in u and a<400:t=16
    elif 'old' in zt:t=5 if r<.55 else 4 if r<.8 else 1
    elif 'jff' in zt:t=(2 if r<.5 else 1) if a>330 else 1 if a>150 else 0
    elif 'seef' in zt or 'off' in zt:t=(3 if r<.45 else 2 if r<.75 else 4) if a>450 else 4
    elif 'mid' in zt:t=1 if a>220 and r<.65 else 4 if r<.25 else 0
    elif 'new' in zt or 'bay' in zt:t=1 if a>420 else 0
    else:t=0 if a<520 else (1 if r<.5 else 4 if r<.75 else 0)
    if not H:
        if F:H=F*3.4+1
        elif t==0:H=(7.6 if r2<.62 else 10.8 if r2<.93 else 4.4)+r*.5
        elif t==1:H=3.4*(rng.integers(6,12) if('jff' in zt or 'seef' in zt or 'new' in zt) else rng.integers(3,7))+1
        elif t==2:H=3.4*(rng.integers(12,28) if 'jff' in zt else rng.integers(10,20))+2
        elif t==3:H=3.8*rng.integers(9,24)+2
        elif t==4:H=3.7*(rng.integers(2,5) if a>120 else rng.integers(1,3))+.8
        elif t==5:H=3.5*(1 if r2<.18 else 2 if r2<.7 else 3)+.8
        elif t==6:H=5.5+min(6,a/900)+r*1.5
        elif t==7:H=2.8+r*.5
        elif t==8:H=6.5+min(4,a/300)
        elif t in(9,10):H=3.9*(1 if a<250 else 2 if r2<.6 else 3)+.8 if t==9 else 4.1*(2 if a<900 else 4)+1
        elif t==11:H=11+min(9,a/6000)
        elif t==12:H=4.6 if a>90 else 3
        elif t==13:H=min(17,5+math.sqrt(a)*.35)
        elif t==14:H=3.5*(rng.integers(7,16) if a>350 else rng.integers(4,9))+1
        elif t==16:H=3.2+r
        elif t==17:H=9
    H=float(np.clip(H,2.4,275))
    q=p.simplify(.45 if a<400 else .7)
    if q.geom_type!='Polygon' or q.area<8:stat['simp']+=1;continue
    mr=shapely.minimum_rotated_rectangle(q);co=np.array(mr.exterior.coords)[:4]
    rect=q.area/max(1e-3,mr.area)>(.93 if a<260 else .97)
    out.append(dict(t=t,h=H,p=np.array(q.exterior.coords)[:-1],mr=co if rect else None,a=a,n=n,x=x,z=z));stat[t]+=1
print(stat,len(out),'rect',sum(1 for o in out if o['mr'] is not None),time.time()-t0)
pickle.dump(out,open('../data/bld.pkl','wb'))
