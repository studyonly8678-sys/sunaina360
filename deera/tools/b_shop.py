# every real shop gets a door and a sign on the wall of its own building, on the side of the street
import sys;sys.path.insert(0,'.')
from geo import *
from codec import *
import pickle,json,collections,math,time,re
from shapely.strtree import STRtree
import kinds as K
t0=time.time();OUT='/home/user/sunaina360/deera/data/'
q=lambda v:int(round(v*4))
def order(L,hil):return sorted(L,key=lambda o:hil(o['x'],o['z']))
def decoded(o):
    """corner points exactly as the game will read them"""
    if o['mr'] is not None:
        m=o['mr'];c=m.mean(0);u=m[1]-m[0];v=m[2]-m[1];w,d=np.hypot(*u),np.hypot(*v);an=math.degrees(math.atan2(u[1],u[0]))%180
        if an>=90:an-=90;w,d=d,w
        k=int(round(an/90*64))
        if k==64:k=0;w,d=d,w
        x,z=q(c[0])/4,q(c[1])/4;w=max(2,round(w*2))/2;d=max(2,round(d*2))/2;k=k/64*math.pi/2;ux,uz=math.cos(k)*w/2,math.sin(k)*w/2;vx,vz=-math.sin(k)*d/2,math.cos(k)*d/2
        P=[(x-ux-vx,z-uz-vz),(x+ux-vx,z+uz-vz),(x+ux+vx,z+uz+vz),(x-ux+vx,z-uz+vz)]
    else:P=[(q(a)/4,q(b)/4) for a,b in o['p']];P=[p for n,p in enumerate(P) if p!=P[n-1]]
    if len(P)<3:return None
    P=np.array(P);a=.5*np.sum(P[:,0]*np.roll(P[:,1],-1)-np.roll(P[:,0],-1)*P[:,1])
    return P if a>0 else P[::-1]
def fit(bl,poi,edges):
    D=[decoded(o) for o in bl];PG=np.array([shapely.Polygon(p) if p is not None else shapely.Polygon() for p in D],object);TB=STRtree(PG)
    rd=[(shapely.LineString(e['p']),e['hw']+e.get('side',0)) for e in edges if 2<=e['c']<=9 and len(e['p'])>1];TR_=STRtree([r[0] for r in rd])
    PT=np.array([shapely.Point(p['x'],p['z']) for p in poi],object);h=TB.query(PT,predicate='dwithin',distance=26.);cand=collections.defaultdict(list)
    for a,b in zip(*h):cand[a].append(b)
    G=collections.defaultdict(list);big={};more=collections.defaultdict(list);free=[];st=collections.Counter();OKT={108:(8,),110:(10,),111:(11,),114:(14,2,1,3)}
    for a,p in enumerate(poi):
        k=p['k'];c=[b for b in cand.get(a,[]) if bl[b]['t'] not in(12,13,16,17,15)]
        if not c:
            st['no building']+=1
            if k>=100:free.append(a)
            continue
        d={b:PG[b].distance(PT[a]) for b in c}
        if k<100:
            c=[b for b in c if d[b]<(12 if p['src']=='osm' else 16) and bl[b]['t']!=8 and bl[b]['a']>16]
            if not c:st['too far from a wall']+=1;continue
            b=min(c,key=lambda b:(d[b]+(4 if bl[b]['t']==7 else 0)+(3 if bl[b]['t'] in(9,10) and k not in(K.CLINIC,K.PHARM) else 0),-bl[b]['a']));G[b].append(a)
        else:
            w=OKT.get(k);c=[b for b in c if bl[b]['a']>40 and (bl[b]['t'] in w if w else bl[b]['t']!=8)]
            if k in(K.CHURCH,K.MATAM,K.SCHOOL,K.UNI,K.GOV,K.POLICE,K.LIB,K.MUSEUM,K.CINEMA,K.POST,K.CLUB):c=[b for b in c if bl[b]['t']!=8]
            if not c:st['big: no fitting building']+=1;free.append(a);continue
            b=min(c,key=lambda b:d[b]-min(12,math.sqrt(bl[b]['a'])*.3))
            rk=lambda a:(poi[a]['k']==111 and bl[b]['t']==11,poi[a]['k'] in(108,120,109,110,114),poi[a]['src']=='osm',bool(poi[a]['ar']),poi[a]['conf'])
            if b in big:
                o=big[b]
                if rk(a)>rk(o):big[b]=a;a=o
                if poi[big[b]]['k']==111 and poi[a]['k'] in(K.CINEMA,K.MUSEUM):more[b].append(a)
                else:st['big: building taken']+=1
                continue
            big[b]=a
    print('shops with a building',sum(map(len,G.values())),'in',len(G),'| bigger places',len(big),st,round(time.time()-t0,1))
    R=[];inside=collections.defaultdict(list)
    for b,L in G.items():
        P=D[b];n=len(P);E=[]
        mall=bl[b]['t']==11 and (bl[b]['a']>4200 or len(L)>7) or (b in big and poi[big[b]]['k']==111 and bl[b]['a']>900)
        if mall:
            inside[b]=L;continue
        pen={}
        for k in range(n):
            A,B=P[k],P[(k+1)%n];l=math.hypot(*(B-A))
            if l<2.5:continue
            nx,nz=(B[1]-A[1])/l,-(B[0]-A[0])/l;m=(A+B)/2
            # what stands in front, and how far is the street?
            bad=0
            for s in(.25,.5,.75):
                f=A+(B-A)*s+np.array([nx,nz])*1.6;pt=shapely.Point(*f)
                if any(w!=b and bl[w]['t'] not in(12,) for w in TB.query(pt,predicate='intersects')):bad+=1
            i=TR_.query(shapely.Point(m[0]+nx*4,m[1]+nz*4).buffer(26));sd=40
            for r in i:
                ln,hw=rd[r];w=shapely.Point(*m);o=ln.interpolate(ln.project(w));v=(o.x-m[0])*nx+(o.y-m[1])*nz
                if v>.3:sd=min(sd,ln.distance(w)-hw+max(0,1-v/max(.1,ln.distance(w)))*12)
            E.append(dict(k=k,A=A,B=B,l=l,nx=nx,nz=nz,pen=bad*14+max(0,sd)*.55,blk=bad>=2,use=[],up=[]))
        if not E:st['no wall']+=len(L);continue
        OPEN=[e for e in E if not e['blk']] or E;lo=min(e['pen'] for e in OPEN);OPEN=[e for e in OPEN if e['pen']<max(16,lo+9)]
        for a in sorted(L,key=lambda a:(-poi[a]['conf'],poi[a]['k'] in(K.OFFICE,K.ESTATE,K.CLINIC,K.GYM,K.LADIES))):
            p=np.array([poi[a]['x'],poi[a]['z']]);best=None
            for e in OPEN:
                v=e['B']-e['A'];u=float(np.clip(((p-e['A'])@v)/e['l'],0,e['l']));f=e['A']+v*u/e['l'];d=math.hypot(*(p-f));full=(len(e['use'])+1)*2.9>e['l']
                c=d+e['pen']+(60 if full else 0)
                if best is None or c<best[0]:best=(c,e,u,full)
            if best[3]: # upstairs: a sign above the shops of the street
                e=min(OPEN,key=lambda e:math.hypot(*(p-(e['A']+(e['B']-e['A'])*np.clip(((p-e['A'])@(e['B']-e['A']))/e['l']**2,0,1))))+e['pen']+(40 if e['l']<4 else 0));u=float(np.clip((p-e['A'])@(e['B']-e['A'])/e['l'],0,e['l']));e['up'].append((u,a));st['upstairs']+=1;continue
            best[1]['use'].append([best[2],a])
        nr=int(min(7,max(0,(bl[b]['h']-4.4)/3.5+.25)))
        for e in E:
            busy=[[] for _ in range(nr)];w=min(4.4,e['l']-.3);v=(e['B']-e['A'])/e['l']
            for u,a in e['up']:
                for r in range(nr):
                    c0=min(max(u,w/2+.1),e['l']-w/2-.1);c=None
                    for s_ in(0,1,-1,2,-2,3,-3,5,-5,7,-7,9,-9,12,-12):
                        q_=c0+s_
                        if w/2<=q_<=e['l']-w/2 and all(abs(q_-o)>w+.15 for o in busy[r]):c=q_;break
                    if c is not None:
                        busy[r].append(c);f=e['A']+v*c;R.append(dict(b=b,a=a,ty=1,row=r+1,x=float(f[0]),z=float(f[1]),nx=e['nx'],nz=e['nz'],w=w,d=math.hypot(f[0]-poi[a]['x'],f[1]-poi[a]['z'])));break
                else:inside[b].append(a);st['upstairs, no room for a sign']+=1
        for e in E:
            U=sorted(e['use'],key=lambda u:u[0]);n_=len(U)
            if not n_:continue
            wide={K.SUPER:11,K.CARS:12,K.FURN:9,K.GYM:8,K.BANK:7.5,K.ELEC:6.5,K.TOOLS:6.5,K.HOUSE:6,K.REST:6.5,K.GARAGE:6.5}
            sh=e['l']/n_;W=[max(2.7,min(sh-.1,4.6 if n_>1 and sh<7 else wide.get(poi[a]['k'],5.2))) for _,a in U];c=[u for u,_ in U]
            for _ in range(60): # push apart until nothing overlaps
                mv=0
                for i in range(n_-1):
                    o=c[i]+W[i]/2+.06-(c[i+1]-W[i+1]/2)
                    if o>1e-3:c[i]-=o/2;c[i+1]+=o/2;mv=1
                if c[0]<W[0]/2+.05:c[0]=W[0]/2+.05;mv=mv
                if c[-1]>e['l']-W[-1]/2-.05:c[-1]=e['l']-W[-1]/2-.05
                if not mv:break
            x=-1e9;ok=True
            for i in range(n_):
                lo=max(W[i]/2,x+W[i]/2+.02);c[i]=max(c[i],lo);x=c[i]+W[i]/2
            over=x-e['l']
            if over>.01:
                x=e['l']
                for i in range(n_-1,-1,-1):c[i]=min(c[i],x-W[i]/2);x=c[i]-W[i]/2-.02
            v=(e['B']-e['A'])/e['l']
            for (u,a),w,cc in zip(U,W,c):
                f=e['A']+v*cc;R.append(dict(blk=e['blk'],b=b,a=a,ty=0,row=0,x=float(f[0]),z=float(f[1]),nx=e['nx'],nz=e['nz'],w=w,d=math.hypot(f[0]-poi[a]['x'],f[1]-poi[a]['z'])))
    print('on a blocked wall',sum(1 for r in R if r.get('blk')),'types',collections.Counter((r['ty'],r['row']) for r in R));print('doors',len(R),'inside malls and arcades',sum(map(len,inside.values())),st,'moved from the map point: median %.1f m, 95%% %.1f m'%tuple(np.percentile([r['d'] for r in R],[50,95])),round(time.time()-t0,1))
    for r in R:
        o=bl[r['b']]
        if r['ty']==0 and o['t'] in(0,16):o['t']=4
        if r['ty']==0 and o['t']==7:
            if o['a']>=20:o['t']=4
            o['h']=max(o['h'],4.2)
        if r['ty']==0 and o['h']<3.9:o['h']=4.2
    return D,R,inside,big,more,free
if __name__=='__main__':
    bl=pickle.load(open('../data/bld3.pkl','rb'));poi=pickle.load(open('../data/poi.pkl','rb'));edges,_=pickle.load(open('../data/edges2.pkl','rb'))
    D,R,inside,big,more,free=fit(bl,poi,edges);pickle.dump((R,dict(inside),big,dict(more),free),open('../data/fit.pkl','wb'));pickle.dump(bl,open('../data/bld4.pkl','wb'));print('done',round(time.time()-t0,1))
