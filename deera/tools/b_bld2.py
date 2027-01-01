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

for p in pickle.load(open('../data/poi.pkl','rb')):
    if p['k']!=108:continue
    pt=shapely.Point(p['x'],p['z']);k=[a for a in TP.query(pt.buffer(25)) if 50<P[a].area<5000 and P[a].distance(pt)<18]
    if k:mos.add(min(k,key=lambda a:P[a].distance(pt)*3+(20 if P[a].area<90 else 0)))
print('mosque hits',len(mp),len(mos))
ib,ig=load('infrastructure',50.31);icl=ib['class'].to_pylist();ig=shapely.transform(ig,lambda p:np.column_stack([p[:,0]-OX,OZ-p[:,1]]))
for i in range(len(icl)):
    if icl[i]=='minaret':
        k=[a for a in TP.query(ig[i].buffer(30)) if 90<P[a].area<6000]
        if k:mos.add(min(k,key=lambda a:P[a].distance(ig[i])))
Z=[('old',6150,-10650,950),('old',2650,-8250,800),('old',3300,-7900,500),('jff',5900,-6750,1150),('seef',-900,-9300,1100),('seef',400,-8900,700),('off',3950,-9550,620),('off',2700,-9200,500),('mid',4500,-8450,800),('mid',3300,-7000,1200),('mid',1700,-7300,900),('jff',4800,-4900,700),('new',11300,-14600,1500),('new',9500,-15200,2500),('new',-300,-9750,500),('new',1600,-10000,700),('new',3300,-10300,900),('mid',750,-7900,700),('bay',12000,-12500,1200),('dur',10500,38500,3500)]
# ---- measured heights: map tags first, then the height atlas, then the neighbours
from scipy.spatial import cKDTree
GB=pickle.load(open('../gba/bh.pkl','rb'));tg=cKDTree(np.column_stack([GB['x'],GB['z']]));CX=shapely.get_x(C);CZ=shapely.get_y(C);dg,ig2=tg.query(np.column_stack([CX,CZ]));gh=np.where((dg<9)&(GB['h'][np.minimum(ig2,len(GB['h'])-1)]>.3),GB['h'][np.minimum(ig2,len(GB['h'])-1)],np.nan)
have=np.isfinite(gh);tn=cKDTree(np.column_stack([CX,CZ])[have]);gv=gh[have];print('atlas height for',have.mean().round(3))
mi=np.flatnonzero(~have);dd,ii=tn.query(np.column_stack([CX,CZ])[mi],k=7);gh[mi]=np.median(gv[ii],1)
ob=pq.read_table('../real/osm_buildings.parquet').to_pylist();og=shapely.centroid(shapely.from_wkb([q['geom'] for q in ob]));OXx,OYy=T.transform(shapely.get_x(og),shapely.get_y(og));to=cKDTree(np.column_stack([OXx-OX,OZ-OYy]));do,io=to.query(np.column_stack([CX,CZ]))
def num(v):
    try:return float(str(v).split(';')[0])
    except:return 0
LV=[num(ob[i]['building_levels']) if d<6 else 0 for d,i in zip(do,io)];OT=[(ob[i]['building'] or '') if d<6 else '' for d,i in zip(do,io)];ON=[(ob[i]['name_ar'] or ob[i]['name'] or '') if d<6 else '' for d,i in zip(do,io)]
# floors from the atlas: it reads low houses about a third too low and tall towers too low as well (checked on 893 buildings with known floors)
def floors(g):return 1 if g<2.3 else 2 if g<6.3 else 3 if g<9.4 else max(4,int(round(g*1.12/3.35))) if g<30 else int(round((33+(g-30)*1.75)/3.4))
poi=pickle.load(open('../data/poi.pkl','rb'));sh=[p for p in poi if p['k']<100];tp=cKDTree([(p['x'],p['z']) for p in sh]);PT=np.array([shapely.Point(p['x'],p['z']) for p in sh],object)
q=TP.query(PT,predicate='dwithin',distance=9.);hitp=collections.defaultdict(list)
for a,r in zip(*q):hitp[a].append(r)
SH=collections.Counter()
for a,l in hitp.items():
    k=min(l,key=lambda r:(P[r].distance(PT[a]),-P[r].area));SH[k]+=1
print('shops standing in or beside a building',len(hitp),'of',len(sh),'buildings with shops',len(SH))
rng=np.random.default_rng(7);out=[];stat=collections.Counter()
for k,p in enumerate(P):
    i=ix[k];a=p.area;s,cc=st[i],cl[i];x,z=shapely.get_x(C[k]),shapely.get_y(C[k]);n=(nm[i] or {}).get('primary') or ON[k] or '';u=use.get(k,set());H=h[i] or 0;F=fl[i] or LV[k] or 0;ot=OT[k]
    if k in hit and not(H>25 or gh[k]>20):
        r=shapely.union_all(hit[k]);d=shapely.difference(p,r)
        if d.geom_type!='Polygon':d=max([w for w in getattr(d,'geoms',[]) if w.geom_type=='Polygon'],key=lambda w:w.area,default=None)
        if d is None or d.area<.45*a:
            if a>900 or cc=='roof':cc='roof'
            else:stat['cut']+=1;continue
        else:p=d;a=p.area
    canopy=cc in('roof','carport') or ot in('roof','carport')
    if not canopy and cross.get(k,0)>4 and s!='religious' and k not in mos:
        if a<260 and not SH.get(k):stat['streetcut']+=1;continue
        if cross[k]>.35*math.sqrt(a):canopy=a<3500
    if ot in('ruins','collapsed','demolished'):stat['ruin']+=1;continue
    zt=[t for t,zx,zz,zr in Z if (x-zx)**2+(z-zz)**2<zr*zr];r=rng.random();tag=bool(H or F)
    fn=int(round(F)) if F else max(1,int(round((H-1)/3.4))) if H else floors(float(gh[k]))
    if a<34 and not tag:fn=min(fn,2)
    if a>1500 and not tag and 'ind' in u:fn=min(fn,3)
    com=cc in('retail','commercial','supermarket','kiosk') or s=='commercial' or ot in('retail','commercial','supermarket','kiosk') or 'shop' in u and a>80
    church=bool(re.search('church|cathedral|chapel|temple|gurud|كنيسة|معبد',n,re.I))
    if cc=='storage_tank' or ot=='storage_tank':t=13
    elif canopy:t=12
    elif church:t=9
    elif s=='religious' or k in mos or cc=='mosque' or ot=='mosque':t=8 if s!='religious' or cc in('mosque',None) else 9
    elif cc in('hangar','warehouse','industrial') or ot in('warehouse','industrial','hangar') or ('ind' in u and a>60):t=6
    elif cc in('stadium','grandstand'):t=17
    elif s=='medical' or ot in('hospital','clinic') or 'hosp' in u and a>150:t=10
    elif s=='education' or ot in('school','university','college','kindergarten') or 'school' in u and a>120:t=9
    elif cc=='hotel' or ot=='hotel' or re.search('hotel|suites|فندق',n,re.I):t=14
    elif fn>=11:t=3 if (cc in('office','commercial') or ot=='office' or s=='commercial' or 'off' in zt) else 2
    elif a>3200 and cc not in('apartments','residential','house') and ot not in('apartments','residential','house','dormitory'):t=11 if 'shop' in u or cc=='retail' or ot=='retail' or a>5000 else 6
    elif com:t=4
    elif cc=='apartments' or ot in('apartments','dormitory'):t=1
    elif SH.get(k) and a>30:t=1 if fn>=4 else 4
    elif a<34:t=5 if 'old' in zt and a>20 else 7
    elif 'farm' in u and a<400:t=16
    elif 'old' in zt:t=1 if fn>=4 else 5 if r<.62 else 0
    else:t=1 if fn>=4 or a>620 and fn>=3 else 0
    r2=rng.random()
    if H:pass
    elif t==0:H=[4.4,7.6,10.8][min(fn,3)-1]+r2*.5 if not F else F*3.35+.9
    elif t==1:H=3.35*max(3 if not tag else 1,fn)+1
    elif t in(2,3):H=(3.4 if t==2 else 3.8)*fn+2
    elif t==4:H=3.6*max(1,fn)+.8
    elif t==5:H=3.5*min(fn,4)+.8
    elif t==6:H=max(5.,min(13.,float(gh[k])*1.15+1.5)) if not F else F*3.6+1
    elif t==7:H=2.8+r2*.5
    elif t==8:H=6.5+min(4,a/300)
    elif t==9:H=3.9*max(1,min(fn,4))+.8
    elif t==10:H=4.1*max(1,fn)+1
    elif t==11:H=max(9.,min(24.,float(gh[k])*1.25+2))
    elif t==12:H=4.6 if a>90 else 3
    elif t==13:H=min(17,5+math.sqrt(a)*.35)
    elif t==14:H=3.5*max(2,fn)+1
    elif t==16:H=3.2+r2
    elif t==17:H=9
    H=float(np.clip(H,2.4,275))
    q=p.simplify(.45 if a<400 else .7)
    if q.geom_type!='Polygon' or q.area<8:stat['simp']+=1;continue
    mr=shapely.minimum_rotated_rectangle(q);co=np.array(mr.exterior.coords)[:4]
    rect=q.area/max(1e-3,mr.area)>(.93 if a<260 else .97)
    out.append(dict(tag=tag,sh=SH.get(k,0),t=t,h=H,p=np.array(q.exterior.coords)[:-1],mr=co if rect else None,a=a,n=n,x=x,z=z));stat[t]+=1
print(stat,len(out),'rect',sum(1 for o in out if o['mr'] is not None),time.time()-t0)
pickle.dump(out,open('../data/bld2.pkl','wb'));print('done')
