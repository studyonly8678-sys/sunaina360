// What people do all day. Every house near the player has its own family (always the same one) with a timetable: work, school, bread, the mosque,
// shopping, the café, sport, visits. When the hour comes they step out of their door, walk there along the pavement, go in, and come home later.
import{along}from'./roads.js';
import{Rides}from'./rides.js';
import{round}from'./script.js';
import{TYPES}from'./cars.js';
let PK;
const CELL=512,HS=6,DS=10,PR=[4.75,11.75,15.1,18,19.5],p1={},hy=Math.hypot;
const hash=(a,b,c=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)|0;h=Math.imul(h^h>>>13,1103515245);return(h^h>>>16)>>>0};
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=(L,r)=>{let n=0;for(const a of L)n+=a[1];r*=n;for(const a of L)if((r-=a[1])<=0)return a[0];return L[0][0]};
/** kinds of places (kinds.js) that serve an errand */
export const TO={bread:[3],cold:[0,24],cafe:[19,1,35],food:[12,23],shops:[22,14,11,26,25,17,33,30,16],pharm:[5,31],barber:[4],wash:[8],mosque:[108],gym:[18],mall:[111],school:[109,131],fish:[13,32,132],sweet:[6,29],tailor:[2],tools:[27,15],matam:[120],office:[21,20,122,37],hosp:[110]};
/** who comes to a shop from elsewhere: M man, F woman, A family, W workman, Y young men */
export const CROWD={0:'MWKM',1:'YYMW',2:'MFM',3:'MKWM',4:'MYM',5:'MFM',6:'AFM',7:'YMY',8:'MWM',9:'MKF',10:'FMF',11:'FAF',12:'AYMW',13:'MMF',14:'FF',15:'MWM',16:'AF',17:'AA',18:'YY',19:'YYF',20:'MFM',21:'MM',22:'AFY',23:'YAK',24:'AFMW',25:'AA',26:'MYA',27:'WWM',28:'MF',29:'FM',30:'YM',31:'AMF',32:'MM',33:'FAF',34:'FF',35:'YAF',36:'MM',37:'MM',108:'MMOW',110:'AFM',111:'AAYF',114:'MF',122:'MMF',132:'MFAW'};
const MAN=[['thobe',40],['plain',18],['shmagh',12],['casual',30]],HE=[['casual',52],['clerk',20],['thobe',16],['plain',12]],SHE=[['abaya',60],['abaya2',32],['lady',8]],SH2=[['lady',46],['abaya',30],['abaya2',24]];
export class Daily{
  constructor(g){this.g=g;this.G=g.world.G;this.homes=[];this.shops=[];this.by={};this.all=new Map();this.sx=this.sz=1e9;this.ts=0;this.R=100;this.tp=0;this.made=0;g.daily=this;new Rides(g,this)}
  // ---------------------------------------------------------------- the doors round the player
  scan(){const g=this.g,x=g.fx0,z=g.fz0,R=this.R=g.peds.R+24,W=g.world;this.sx=x;this.sz=z;this.homes.length=this.shops.length=0;this.by={};if(this.all.size>6000)this.all.clear();
    const take=(id,make,L)=>{let p=this.all.get(id);if(!p){p=make();p.id=id;this.link(p);this.all.set(id,p)}if(!p.bad)L.push(p);return p};
    for(let i=Math.floor((x-R)/CELL);i<=Math.floor((x+R)/CELL);i++)for(let j=Math.floor((z-R)/CELL);j<=Math.floor((z+R)/CELL);j++){const c=W.cells.get(i+','+j),o=c&&c.near&&c.near!==1&&c.near.o;if(!o)continue;const H=o.homes,S=o.shops;
      if(H)for(let k=0;k<H.length;k+=HS){const X=i*CELL+H[k],Z=j*CELL+H[k+1];if(Math.abs(X-x)<R&&Math.abs(Z-z)<R)take('h'+i+','+j+','+k,()=>({x:X,z:Z,nx:H[k+2],nz:H[k+3],y:H[k+4],t:H[k+5],k:-1,hs:hash(X*4,Z*4)}),this.homes)}
      if(S)for(let k=0;k<S.length;k+=DS){const X=i*CELL+S[k],Z=j*CELL+S[k+1];if(Math.abs(X-x)<R&&Math.abs(Z-z)<R){const p=take('s'+i+','+j+','+k,()=>({x:X,z:Z,nx:S[k+2],nz:S[k+3],y:S[k+7],k:S[k+4],w:S[k+6],pid:S[k+8],hs:hash(X*4,Z*4,2)}),this.shops);if(!p.bad)(this.by[p.k]??=[]).push(p)}}}}
  /** ties a door to the pavement: the step before it, the road, and the side of the road; bad if walls stand between */
  link(p){const P=this.g.phys,G=this.G,pd=this.g.peds;p.fx=p.x+p.nx*1.2;p.fz=p.z+p.nz*1.2;const n=P.nearest(p.fx+p.nx*2,p.fz+p.nz*2,40,e=>this.walk(e));if(!n){p.bad=1;return}p.e=n.e;p.s=n.s;p.side=n.u>0?1:-1;const q=this.at(p.e,p.s,p.side);p.sx=q.x;p.sz=q.z;const d=hy(p.sx-p.fx,p.sz-p.fz);if(d>1.2&&P.ray(p.fx,p.y+1,p.fz,p.sx,p.y+1,p.sz)<.97)p.bad=1}
  walk(e){const G=this.G;return G.cls[e]>=2&&G.cls[e]<=9&&!G.cut[e]&&!G.link[e]&&!(G.hot[e]>=0)}
  /** a point of the pavement, pulled in where a house stands closer */
  at(e,s,side){const G=this.G,P=this.g.phys;along(G,e,s,p1);let u=this.g.peds.lateral(e,side);const x=p1.x-p1.dz*u,z=p1.z+p1.dx*u;{const y=this.g.world.T.h(p1.x,p1.z)+p1.h+1,f=P.ray(p1.x,y,p1.z,x-p1.dz*side*.45,y,z+p1.dx*side*.45);if(f<.995){const w=Math.max(.35,f*(Math.abs(u)+.45)-.5)*side;return{x:p1.x-p1.dz*w,z:p1.z+p1.dx*w,u:Math.abs(w)}}}return{x,z,u:99}}
  off(e,s,u){along(this.G,e,s,p1);return{x:p1.x-p1.dz*u,z:p1.z+p1.dx*u}}
  // ---------------------------------------------------------------- finding the way on foot
  /** every corner within `max` metres of a place: Map node -> [metres, edge it was reached by, from node] */
  flood(a,max=230){const G=this.G,D=new Map(),Q=[],put=(n,d,e,f)=>{const o=D.get(n);if(d>max||o&&o[0]<=d)return;D.set(n,[d,e,f]);Q.push([d,n])};put(G.a[a.e],a.s,a.e,-1);put(G.b[a.e],G.len[a.e]-a.s,a.e,-1);let it=0;
    while(Q.length&&it++<420){let k=0;for(let i=1;i<Q.length;i++)if(Q[i][0]<Q[k][0])k=i;const[d,n]=Q[k];Q[k]=Q[Q.length-1];Q.pop();if(D.get(n)[0]<d)continue;for(let i=G.adj0[n];i<G.adj0[n+1];i++){const w=G.adj[i],e=w>>1;if(!this.walk(e))continue;put(w&1?G.a[e]:G.b[e],d+G.len[e]*(G.cls[e]===9?.9:G.cls[e]<4?1.25:1),e,n)}}return D}
  /** metres on foot from the start of a flood to a place, or Infinity */
  far(D,a,b){const G=this.G;if(a.e===b.e)return Math.abs(a.s-b.s);const p=D.get(G.a[b.e]),q=D.get(G.b[b.e]);return Math.min(p?p[0]+b.s:1/0,q?q[0]+G.len[b.e]-b.s:1/0)}
  /** the pavement from a to b (b = place, or a corner {n}) as points; c marks where a road is crossed */
  way(D,a,b){const G=this.G,E=[];if(b.e===a.e)E.push([a.e,a.s,b.s]);else{let n=b.n;if(n===undefined){const p=D.get(G.a[b.e]),q=D.get(G.b[b.e]),f=(p?p[0]+b.s:1/0)<=(q?q[0]+G.len[b.e]-b.s:1/0);if(!p&&!q)return null;n=f?G.a[b.e]:G.b[b.e];E.push([b.e,f?0:G.len[b.e],b.s])}for(let i=0;i<90;i++){const o=D.get(n);if(!o)return null;const e=o[1];if(o[2]<0){E.unshift([e,a.s,G.b[e]===n?G.len[e]:0]);break}E.unshift(G.b[e]===n?[e,0,G.len[e]]:[e,G.len[e],0]);n=o[2]}}
    const L=[];let x=a.sx,z=a.sz,side=a.side;E.forEach(([e,s0,s1],k)=>{const M=G.len[e],d=s1>=s0?1:-1,end=k===E.length-1&&b.e!==undefined,ta=Math.min(M*.4,G.trimA[e]+1.3),tb=Math.min(M*.4,G.trimB[e]+1.3),cl=(s,first)=>first&&k===0||!first&&end?s:Math.max(ta,Math.min(M-tb,s));let u0=cl(s0,1),u1=cl(s1,0);if(d*(u1-u0)<0)u1=u0;let sd=side;
      if(k){let bd=1e9;for(const q of[1,-1]){const o=this.at(e,u0,q),l=hy(o.x-x,o.z-z)+(end&&q!==b.side?G.cls[e]<5?30:3:0);if(l<bd){bd=l;sd=q}}}
      const n=Math.max(1,Math.ceil(Math.abs(u1-u0)/10));for(let i=k?0:1;i<=n;i++){let o=this.at(e,u0+(u1-u0)*i/n,sd);if(o.u<G.hw[e]*.62&&i<n){/* a house reaches into the lane: pass it on the other side */const q=this.at(e,u0+(u1-u0)*i/n,-sd);if(q.u>o.u+.5)o=q}const l=hy(o.x-x,o.z-z);if(l<1.1&&i<n)continue;o.c=i===0&&l>4.2?1:0;
        if(!this.view(x,z,o.x,o.z)){/* a house in the way: nearer to the middle of the lane, or round the corner over the middle of the crossing */const s=u0+(u1-u0)*i/n,w=G.hw[e],U=[w-.3,w*.4,0,-w*.4,.3-w],f=(X,Z)=>{for(const v of U){const q=this.off(e,s,v*sd);if(this.view(X,Z,q.x,q.z))return q}return null};let q=f(x,z);if(!q&&!i&&k){const m=s0?G.b[e]:G.a[e],X=G.nx[m],Z=G.nz[m];L.push({x:X,z:Z});q=this.view(X,Z,o.x,o.z)?null:f(X,Z)}if(q){o=q;o.c=0}}
        L.push(o);x=o.x;z=o.z}side=sd;
      if(end&&sd!==b.side){const o={x:b.sx,z:b.sz,c:1};L.push(o);x=o.x;z=o.z}});return L}
  free(x,z){const y=this.g.world.T.h(x,z);let ok=true;this.g.phys.touch(x,z,.22,y+.4,y+1.5,()=>{ok=false});return ok}
  view(x,z,a,b){const y=this.g.world.T.h((x+a)/2,(z+b)/2)+1;return this.g.phys.ray(x,y,z,a,y,b)>.98}
  /** the next step round a car that stands in the way */
  avoid(p,tx,tz){const T=this.g.traffic,l=hy(tx-p.x,tz-p.z)||1,ux=(tx-p.x)/l,uz=(tz-p.z)/l,go=(c,r)=>{const dx=c.x-p.x,dz=c.z-p.z,d=dx*dx+dz*dz;if(d>(r+2.6)**2||dx*ux+dz*uz<-r)return null;const q=round(c,p.x,p.z,tx,tz);if(q[0]===tx&&q[1]===tz){/* the next point lies under this car: on to the one after it */const co=Math.cos(c.yaw),si=Math.sin(c.yaw),a=tx-c.x,b=tz-c.z;if(Math.abs(a*co+b*si)<c.t.L/2+.3&&Math.abs(-a*si+b*co)<c.t.W/2+.3){const L=p.plan&&p.plan.pts,n=L&&L[p.plan.i+1];if(n&&!L[p.plan.i].car){p.plan.i++;p.ghost=n.g?1:0;p.tx=n.x;p.tz=n.z}else if(!L)p.stuck=17}return null}if(this.free(q[0],q[1]))return q;/* a wall on that side: try the other */const co=Math.cos(c.yaw),si=Math.sin(c.yaw),w=-(q[0]-c.x)*si+(q[1]-c.z)*co,m=[q[0]+2*w*si,q[1]-2*w*co];return this.free(m[0],m[1])?m:q};for(const c of T.cars){if(c.speed>.8||c.t.air||Math.abs(c.y-p.y)>2)continue;const q=go(c,c.rad);if(q)return q}
    for(const[k,L]of T.parks){const[i,j]=k.split(',');if(Math.abs(p.x-(+i+.5)*CELL)>CELL/2+4||Math.abs(p.z-(+j+.5)*CELL)>CELL/2+4)continue;for(const c of L){if(Math.abs(c.x-p.x)>5.5||Math.abs(c.z-p.z)>5.5||T.awake.has(c.id)||T.parkGone.has(c.id))continue;const q=go(PK={x:c.x,z:c.z,yaw:c.h,t:TYPES[c.type]},2.5);if(q)return q}}return null}
  // ---------------------------------------------------------------- families and their timetable
  family(h){if(h.fam)return h.fam;const r=rng(h.hs),F=[],flat=h.t===1,add=(kind,role,o={})=>{const m={kind,role,seed:r(),home:h,...o};F.push(m);return m},shared=r()<(flat?.30:h.t===5?(this.g.zone&&this.g.zone.old?.34:.18):.03);
    if(shared){const n=2+Math.floor(r()*3);for(let i=0;i<n;i++)add(r()<.62?'worker':'casual','hand')}
    else{const old=r()<.2;add(pick(flat?HE:MAN,r()),'dad',old?{look:{face:3},old:1}:{});if(r()<.93)add(pick(flat?SH2:SHE,r()),'mum',old?{look:{face:10},old:1}:{});const n=Math.floor(r()*r()*6);for(let i=0;i<n;i++){const a=r();if(old||a<.28)add(a<.14||old&&a<.5?'casual':'abaya2',a<.14||old&&a<.5?'son':'girl2');else add(a<.66?'boy':'girl','kid')}if(!old&&r()<.16)add('shmagh','old',{look:{face:3},old:1});if(!old&&r()<.10)add('abaya','nan',{look:{face:10},old:1})}
    return h.fam=F}
  /** the outings of a house on this day: {m people, t hour they leave, k errand, stay hours, x what they carry home} */
  plan(h){const S=this.g.S;if(h.day===S.day)return h.trips;h.day=S.day;const r=rng(h.hs^hash(S.day,77)),F=this.family(h),T=h.trips=[],dow=S.day%7,off=dow<2,fri=dow===0,go=(m,t,k,stay=.5,x=0,o)=>T.push({m:Array.isArray(m)?m:[m],t,k,stay,x,d:0,...o}),of=q=>F.filter(m=>m.role===q),kids=of('kid'),dad=of('dad')[0],mum=of('mum')[0],U=(a,b)=>a+r()*(b-a);
    for(const m of F){const man=m.role==='dad'||m.role==='old'||m.role==='son'||m.role==='hand',work=!off&&!m.old&&(m.role==='dad'&&r()<.85||m.role==='mum'&&r()<.42||m.role==='hand');m.work=work;
      // prayer: old men never miss it, others when they are at home
      if(man)for(let i=0;i<5;i++){if(work&&i===1||m.role==='hand'&&work&&i<3)continue;const J=fri&&i===1;if(r()<(J?.9:m.old?.93:m.role==='dad'?[.34,.35,.45,.62,.52][i]:[.10,.2,.22,.34,.26][i])){const w=[m];if(J||i===3)for(const k of kids)if(k.kind==='boy'&&r()<(J?.8:.4)&&m.role==='dad')w.push(k);go(w,PR[i],'mosque',J?.62:i===1?.34:.28,0,{pray:i})}}
      if(work)go(m,m.role==='hand'?U(5.3,6.4):U(6.3,7.5),m.role==='hand'?r()<.5?'bus':'away':r()<.8?'car':'bus',m.role==='hand'?11.6:m.role==='mum'?U(7,7.6):U(7.3,8.4));
      if(m.role==='kid'&&!off)go({...m,base:m,kind:m.kind==='boy'?'pupil':'pupilg',ex:4},U(6.35,7.0),'school',6.6+r()*.5,0,{school:1});
      if(m.role==='son'&&r()<(off?.8:.62))go(m,U(19.6,22),r()<.5?'cafe':r()<.5?'food':'hang',U(1,2),0,{pals:1+Math.floor(r()*2)});
      if(m.role==='son'&&r()<.25)go({...m,base:m,kind:'sport'},U(16.2,21),r()<.5?'gym':'run',1.1);
      if(m.role==='hand'){if(r()<.7)go(m,U(18.4,21.5),r()<.5?'cold':r()<.5?'food':'hang',.5,2,{pals:r()<.5?1:0});if(off)go(m,U(8,11),pick([['barber',2],['cold',3],['wash',2],['shops',1]],r()),.7,2)}
      if(m.role==='old'||m.old&&m.role==='dad'){go(m,U(7.2,9.5),pick([['cafe',3],['fish',2],['bread',2],['cold',1]],r()),.8,2);if(r()<.7)go(m,U(16,17.2),r()<.6?'cafe':'hang',1,0,{pals:1})}
      if(m.role==='mum'&&!work&&r()<.5)go(m,U(8.8,11.2),pick([['cold',4],['pharm',1],['shops',2],['sweet',1],['tailor',1]],r()),.6,3);
      if((m.role==='mum'||m.role==='girl2'||m.role==='nan')&&r()<.26)go(m,U(16.3,18.6),'visit',1.6);
      if(m.role==='dad'&&!m.old&&r()<.09)go({...m,base:m,kind:'sport'},r()<.5?U(5.2,6.1):U(16.6,19),'run',.6)}
    const boy=kids.find(k=>k.kind==='boy');if(r()<.42&&(boy||dad))go(boy&&r()<.6?boy:dad,U(5.5,6.5),'bread',.15,8);if(r()<.5&&(boy||dad))go(boy&&r()<.6?boy:dad,U(17.9,19.3),'bread',.15,8);
    if(kids.length&&r()<.75){const w=kids.slice(0,3);go(w,U(15.8,17.2),r()<.6?'play':'cold',r()<.5?1.2:.3,r()<.4?2:0)}
    if(dad&&mum&&r()<(dow===6||off?.72:.42))go([dad,mum,...kids.slice(0,2)],U(17.2,21),pick([['food',3],['mall',2],['shops',3],['cold',2],['sweet',1]],r()),U(.8,1.8),2);
    if(mum&&kids.length&&r()<.3)go([mum,...kids.slice(0,2)],U(16.4,19),pick([['cold',3],['shops',2],['pharm',1],['play',1]],r()),.5,2);
    if(dad&&r()<.2)go(dad,off?U(9,12):U(16.5,21),pick([['barber',3],['wash',2],['tools',2],['pharm',1],['fish',2],['tailor',1]],r()),.5,2);
    return T}
  open(p){const d=this.g.shopDefs&&this.g.shopDefs[p.k],h=this.g.S.hour;if(d&&d.shut)return!d.shut();return p.k===111?h>9.8&&h<22.5:p.k===108||p.k===110||p.k===114?true:p.k===109?h>6&&h<14.5:p.k===120?h>15||h<1:h>7&&h<22}
  // ---------------------------------------------------------------- somebody sets out
  /** chooses somebody who is on the way at this hour and puts them on the street; init: also in plain sight and half way */
  spawn(init){const g=this.g,x=g.fx0,z=g.fz0,H=g.world.hour,nh=this.homes.length,ns=this.shops.length;if(nh+ns<3)return false;
    for(let q=0;q<7;q++){let a,T,leg=0;if(!ns||nh&&Math.random()<nh/(nh+ns*1.7)){a=this.homes[Math.floor(Math.random()*nh)];const L=[];for(const t of this.plan(a)){for(const l of[0,1]){if(t.d>>l&1||l&&t.k==='hang')continue;const at=l?t.t+t.stay:t.pray!==undefined?t.t-.30:t.t,w=H-at;if(w>-(t.pray!==undefined?l?.02:.35:.7)&&w<(t.pray!==undefined?l?.5:.28:.9))L.push([[t,l],(l&&!(t.d&1)&&!init?.5:1/(.2+Math.abs(w)))/Math.sqrt(t.m.length+(t.pals||0))])}}if(!L.length)continue;[T,leg]=pick(L,Math.random());if(T.m.some(m=>{const o=m.base||m;return o.live&&!o.live.dead}))continue}
      else{a=this.shops[Math.floor(Math.random()*ns)];if(!this.open(a)&&Math.random()<.9||!CROWD[a.k])continue;T=this.guest(a,H);leg=1}
      if(this.set(a,T,leg,init)){T.d|=1<<leg;return true}}
    return false}
  /** shoppers who live elsewhere: they come out of a shop and go to the next one, to their car, or away */
  guest(a,H){const w=CROWD[a.k],c=w[Math.floor(Math.random()*w.length)],R=Math.random,m=(kind,o={})=>({kind,seed:R(),...o}),late=H<6||H>22.6;let M;if(c==='A'&&!late){M=[m(pick(MAN,R())),m(pick(SHE,R()))];if(R()<.65)M.push(m(R()<.5?'boy':'girl'));if(R()<.25)M.push(m(R()<.5?'boy':'girl'))}else if(c==='F'){M=[m(pick(R()<.7?SHE:SH2,R()))];if(R()<.4)M.push(m(pick(SHE,R())));else if(R()<.3&&!late)M.push(m(R()<.5?'boy':'girl'))}else if(c==='W')M=R()<.35?[m('worker'),m('worker')]:[m(R()<.75?'worker':'casual')];else if(c==='Y')M=Array.from({length:1+Math.floor(R()*2.4)},()=>m(R()<.72?'casual':'plain'));else if(c==='K'&&!late)M=[m('boy'),...(R()<.5?[m('boy')]:[])];else if(c==='O')M=[m('shmagh',{look:{face:3},old:1})];else M=[m(pick(MAN,R()))];
    const k=a.k===108||a.k===110||R()<.42?'away':R()<.5?'car':'next';return{m:M,t:H,k,stay:0,x:[108,110,4,12,23,19,1,20,21,122].includes(a.k)?0:a.k===3?8:R()<.7?2:0,d:0,guest:1}}
  /** a: where they start (leg 0) or where they live (leg 1: on the way home) */
  set(a,T,leg,init){const g=this.g,G=this.G,x=g.fx0,z=g.fz0,D=this.flood(a,T.pray!==undefined?330:250);let b=null,k=T.k,spot=null;const near=(L,o=this.by)=>{const C=[];for(const q of L)for(const p of o[q]||[]){if(p===a||!T.guest&&!this.open(p)&&T.pray===undefined)continue;const d=this.far(D,a,p);if(d<1/0&&d>3)C.push([p,d])}C.sort((p,q)=>p[1]-q[1]);return C.length?C[Math.random()<.75?0:Math.min(C.length-1,1+Math.floor(Math.random()*2))][0]:null};
    if(k==='next')b=near([this.shops[Math.floor(Math.random()*this.shops.length)].k]);else if(k==='visit'){const C=this.homes.filter(h=>h!==a&&this.far(D,a,h)<160);b=C.length?C[hash(a.hs,g.S.day)%C.length]:null}
    else if(k==='hang'){const s=near(TO.cold.concat(TO.cafe));if(s){const o=this.corner(s);if(o){b=s;spot=o}}}else if(k==='car'&&(!leg||T.guest)&&g.rides){b=g.rides.near(a,T.guest?75:48);if(b&&this.far(D,a,b)===1/0)b=null}else if(TO[k])b=near(TO[k]);
    if(!b){if(T.pray!==undefined||k==='visit'||k==='hang')return false;/* nothing of the kind near by: they walk off along the street */const L=[];for(const[n,o]of D)if(o[0]>95)L.push(n);if(!L.length)return false;b={n:L[Math.floor(Math.random()*L.length)]}}
    const back=leg&&!T.guest;let W,far=0;if(back&&b.n!==undefined){/* home from somewhere further away */W=this.way(D,a,b);if(!W||W.length<4)return false;W=W.map((o,i)=>({x:o.x,z:o.z,c:i+1<W.length?W[i+1].c:0})).reverse();far=1;b=a}else if(back){const E=this.flood(b,330);if(this.far(E,b,a)===1/0)return false;W=this.way(E,b,a);[a,b]=[b,a]}else W=this.way(D,a,b);if(!W)return false;
    const pts=far?[W[0],...W,{x:a.sx,z:a.sz}]:[{x:a.fx,z:a.fz,g:1},{x:a.sx,z:a.sz},...W];this.last(pts,b,spot);if(!this.clear(pts))return false;
    // most of them come past the player: ways far off are taken less often
    {const v=Math.min(1,hy(g.player.vx,g.player.vz)*.5),qx=x+Math.cos(g.cam.yaw)*(8+v*14),qz=z+Math.sin(g.cam.yaw)*(8+v*14);let m=1e9,see=0;for(const o of pts){const d=hy(o.x-qx,o.z-qz);m=Math.min(m,d);if(!see&&d<52&&!o.g&&this.view(g.player.x,g.player.z,o.x,o.z))see=1}if(Math.random()>(see?1.3-m/60:Math.max(.04,.42-m/90)))return false}
    // where along the way they are first seen
    let i=0,X=a.x-a.nx*.7,Z=a.z-a.nz*.7;if(init||far||Math.random()<.45){const n=pts.length-3;if(n>3){i=far&&!init?1:2+Math.floor(Math.random()*(n-2));X=pts[i-1].x;Z=pts[i-1].z}else if(far)return false}const d=hy(X-x,Z-z);if(d>g.peds.R||d<(init?8:i?24:7)||i&&!init&&d<g.peds.R*.75&&g.seen(X,Z))return false;
    this.launch(a,b,pts,T,leg,i,X,Z,i?g.world.T.h(X,Z):a.y,back,spot);if(!i&&d<24)g.sfx('dooro',.22,0,a.x,a.z);if(b.park)b.park.want=g.time+120;return true}
  /** no wall stands across the way */
  clear(L){for(let j=1;j<L.length;j++){const p=L[j-1],q=L[j];if(!p.g&&!q.g&&!this.view(p.x,p.z,q.x,q.z))return false}return true}
  /** the end of a way: through a door, to a place where friends stand, or to the door of a car */
  last(pts,b,spot){if(spot)pts.push(spot);else if(b.k==='car')pts.push(...b.round,{x:b.x,z:b.z,car:1});else if(b.n===undefined)pts.push({x:b.fx,z:b.fz},{x:b.x-b.nx*.75,z:b.z-b.nz*.75,g:1,end:1})}
  /** out of a car that has just parked, and to a door */
  come(a,b,T){const D=this.flood(a,200);if(this.far(D,a,b)===1/0)return false;const W=this.way(D,a,b);if(!W)return false;const pts=[...[...a.round].reverse(),{x:a.sx,z:a.sz},...W];this.last(pts,b,null);if(!this.clear(pts))return false;this.launch(a,b,pts,T,1,0,a.x,a.z,a.y,!T.guest,null,1);return true}
  launch(a,b,pts,T,leg,i,X,Z,y,back,spot,car){const g=this.g,o=pts[i],h=Math.atan2(o.z-Z,o.x-X),run=T.k==='run',P={pts,i,to:b,spot,T,leg},all=[...T.m];let first=null;
    if(T.pals&&!leg)for(let n=0;n<T.pals;n++)all.push({kind:T.m[0].kind==='worker'?'worker':T.m[0].old?'thobe':'casual',seed:(T.m[0].seed*7.7+n*.31)%1,look:T.m[0].old?{face:3}:undefined});
    all.forEach((m,n)=>{const q=g.peds.make(m.kind,X-Math.cos(h)*.5*n,Z-Math.sin(h)*.5*n,h,{seed:m.seed,look:m.look,y});q.y=q.gy=y;if(m.old)q.old=true;q.member=m.base||m;q.member.live=q;q.daily=1;q.way={e:a.e,dir:1,side:a.side,s:a.s};q.st='walk';q.stuck=0;q.ghost=i||car?0:1;q.ex=m.ex||0;if(T.m.length>1||T.pals)q.v0=Math.min(q.v0,1.22+T.m[0].seed*.15);if(run)q.v0=2.5+m.seed*.5;if(m.old)q.v0=Math.min(q.v0,.95);
      if((back||T.guest)&&!car&&T.x&&n===(T.x===8?0:Math.min(1,all.length-1)))q.ex|=T.x;if(!first){first=q;q.plan=P;q.tx=o.x;q.tz=o.z}else{q.lead=first;q.slot=[[-.15,.95],[-.95,.35],[-1.0,-.6],[-1.7,.2]][n-1]||[-1.9,0];q.tx=q.x;q.tz=q.z;q.v0=first.v0}});
    first.team=g.peds.l.slice(-all.length);this.made++}
  /** what they were going to is gone: they walk on along the street */
  lost(p){p.plan=null;p.daily=0;p.way=null;this.g.peds.step(p)}
  /** a free place beside the front of a shop, where friends stand together */
  corner(s){const P=this.g.phys;for(const u of[s.w/2+.9,-s.w/2-.9,s.w*.3,-s.w*.3]){const x=s.x+s.nx*1.7-s.nz*u,z=s.z+s.nz*1.7+s.nx*u;let ok=1;P.touch(x,z,.9,s.y+.3,s.y+1.6,()=>{ok=0});if(ok&&!this.g.peds.l.some(q=>hy(q.x-x,q.z-z)<1.6))return{x,z,stand:1}}return null}
  // ---------------------------------------------------------------- on the way
  /** the next point of somebody's way; called when they have reached the last one */
  step(p){const g=this.g,q=p.plan;let o=q.pts[q.i];
    if(hy(p.x-o.x,p.z-o.z)>9){/* driven off their way: take it up again where it is nearest */let b=1e9;for(let k=0;k<q.pts.length;k++){if(q.pts[k].g)continue;const d=hy(p.x-q.pts[k].x,p.z-q.pts[k].z);if(d<b){b=d;q.i=k}}o=q.pts[q.i];p.tx=o.x;p.tz=o.z;p.stuck=0;return}
    if(o.end){this.enter(p);return}if(o.stand){this.gather(p);return}if(o.car){this.g.rides.board(p);return}
    const n=q.pts[q.i+1];if(!n){p.gone=g.seen(p.x,p.z)?0:1;if(!p.gone){p.plan=null;p.daily=0;g.peds.step(p)}return}
    if(n.c&&p.seed*31%1>.13&&!this.safe(p,n)&&(p.waited=(p.waited||0)+.3)<14){p.hold=g.time+.3;p.stuck=0;return}p.waited=0;
    q.i++;p.ghost=n.g?1:0;p.tx=n.x+(n.g?0:(Math.random()-.5)*.35);p.tz=n.z+(n.g?0:(Math.random()-.5)*.35);p.stuck=0;if(!n.g&&!n.c&&!p.team?.[1]&&Math.random()<.018){p.st='idle';p.tm=3+Math.random()*7;p.act=Math.random()<.6?'text':'phone'}}
  /** no car comes while somebody crosses to (o.x, o.z) */
  safe(p,o){const dx=o.x-p.x,dz=o.z-p.z,l=hy(dx,dz),T=l/p.v0+.7,mx=p.x+dx/2,mz=p.z+dz/2;for(const c of this.g.traffic.cars){const v=c.speed;if(v<1.3||c.asleep||c.t.air||c.t.sea)continue;const ex=mx-c.x,ez=mz-c.z,f=(ex*c.vx+ez*c.vz)/v,w=Math.abs(-ex*c.vz+ez*c.vx)/v;if(f<-2||f>52||w>l/2+2.2)continue;if(f/v<T)return false}return true}
  /** through the door: the whole party, one after the other */
  enter(p){const g=this.g,b=p.plan.to;p.gone=1;if(hy(p.x-g.fx0,p.z-g.fz0)<24)g.sfx('door',.22,0,b.x,b.z);for(const q of p.team||[])if(q!==p&&!q.dead&&q.lead===p){q.lead=null;q.plan={...p.plan,i:p.plan.pts.length-2};const o=q.plan.pts[q.plan.i];q.tx=o.x;q.tz=o.z;q.team=null}if(p.member){p.member.live=null}}
  /** friends stand together for a while, then part */
  gather(p){const T=(p.team||[p]).filter(q=>!q.dead),n=T.length,a0=p.seed*6.28,x=p.x,z=p.z,t=22+Math.random()*50;T.forEach((q,i)=>{const a=a0+i/n*6.283;q.lead=null;q.tx=x+Math.cos(a)*.62*(n>1?1:0);q.tz=z+Math.sin(a)*.62*(n>1?1:0);q.st='meet';q.tm=t;q.cx=x;q.cz=z;q.act=n>1?'talk':'text';q.plan=null});if(n>1){p.pal=T[1];T[1].pal=p}}
  /** standing in a circle; afterwards everybody goes their own way */
  meet(p,dt){const l=hy(p.tx-p.x,p.tz-p.z);if(p.tm<=0){p.st='walk';p.pal=null;p.way=null;p.daily=0;this.g.peds.step(p);return 0}if(l>.22&&p.tm>2)return Math.min(1.1,l*2);const a=Math.atan2(p.cz-p.z,p.cx-p.x);if(hy(p.cz-p.z,p.cx-p.x)>.2){let d=a-p.h;d=Math.atan2(Math.sin(d),Math.cos(d));p.h+=d*Math.min(1,dt*5)}return 0}
  /** companions keep their place beside the one who leads; gives [x,z,speed] */
  follow(p){const q=p.lead;if(q.dead||q.st==='fall'||q.st==='flee'){p.lead=null;if(q.dead&&q.plan){p.plan={...q.plan};p.team=[p]}else p.way=null;return null}const c=Math.cos(q.h),s=Math.sin(q.h),[f,r]=p.slot,still=q.speed<.15,x=q.x+c*f-s*r,z=q.z+s*f+c*r,l=hy(x-p.x,z-p.z);p.ghost=q.ghost&&l<3?1:0;if(still&&l<.9)return[p.x,p.z,0];return[x,z,Math.min(q.v0*1.75,Math.max(.2,q.speed+(l-.15)*1.5))]}
  // ---------------------------------------------------------------- neighbours greet each other in passing
  nod(){const L=this.g.peds.l,t=this.g.time;for(let i=0;i<L.length;i++){const a=L[i];if(a.st!=='walk'||a.lead||a.d>70||a.ghost||t<(a.nodT||0)||a.grp==='W'||a.v0>2)continue;for(let j=i+1;j<L.length;j++){const b=L[j];if(b.st!=='walk'||b.lead||b.ghost||t<(b.nodT||0)||b.grp!==a.grp||b.v0>2)continue;const dx=b.x-a.x,dz=b.z-a.z,d=hy(dx,dz);if(d>2.3||Math.cos(a.h-b.h)>-.2)continue;a.nodT=b.nodT=t+40;const k=(a.seed*17+b.seed*13)%1;if(k<.45){/* a hand raised while walking on */for(const q of[a,b])for(const m of q.team||[q])m.nodT=t+40;const q=k<.22?a:b;q.st='idle';q.tm=.9;q.act='wave';if(q.d<14)this.g.peds.speak(q,'salam',1.8)}
      else if(k<.72&&!(a.plan&&a.plan.pts[a.plan.i].c)&&!(b.plan&&b.plan.pts[b.plan.i].c)){const tm=6+Math.random()*12,h=Math.atan2(dz,dx);a.st=b.st='idle';a.tm=b.tm=tm;a.act=b.act='talk';a.h=h;b.h=h+Math.PI;a.pal=b;b.pal=a}break}}}
  update(dt){const g=this.g;if(g.phys.room)return;if((this.ts-=dt)<0||hy(g.fx0-this.sx,g.fz0-this.sz)>26){this.ts=2.2;this.scan()}if((this.tp-=dt)<0){this.tp=.45;this.nod()}}
}
