'use strict';
// الكائنات وذكاؤها: قطعان، ضباع، تماسيح، فهود، وأسود الزمرة والخصوم
const D={ // بيانات الفصائل: صحة، سرعة، لحم، نصف قطر، خبرة، هجوم
 gazelle:{n:'غزال',hp:44,run:15.6,walk:1.2,meat:40,r:.45,xp:20,sight:1.05,small:1},zebra:{n:'حمار وحشي',hp:135,run:14.3,walk:1.3,meat:95,r:.75,xp:38,sight:1,kick:15},wilde:{n:'نو',hp:140,run:13.7,walk:1.2,meat:95,r:.75,xp:38,sight:.95,gore:10},
 warthog:{n:'خنزير بري',hp:72,run:12.8,walk:1,meat:50,r:.5,xp:24,sight:.85,gore:13,small:1},buffalo:{n:'جاموس',hp:330,run:12.2,walk:1,meat:175,r:1.05,xp:95,sight:.8,gore:25,brave:9},giraffe:{n:'زرافة',hp:370,run:13.3,walk:1.4,meat:190,r:1.1,xp:110,sight:1.35,kick:36},
 elephant:{n:'فيل',hp:1500,run:9.4,walk:1.3,meat:260,r:1.7,xp:260,sight:.7,gore:62,brave:13},rhino:{n:'وحيد قرن',hp:800,run:11.8,walk:1,meat:220,r:1.3,xp:190,sight:.5,gore:46,brave:11},hippo:{n:'فرس نهر',hp:700,run:8.5,walk:.9,meat:200,r:1.3,xp:170,sight:.6,bite:52,brave:9},
 croc:{n:'تمساح',hp:230,run:5.2,walk:.8,meat:70,r:.8,xp:90,bite:26},hyena:{n:'ضبع',hp:84,run:13.2,walk:1.8,meat:22,r:.5,xp:22,bite:7},jackal:{n:'ابن آوى',hp:26,run:12.9,walk:1.6,meat:9,r:.3,xp:8,bite:2,small:1},
 cheetah:{n:'فهد',hp:75,run:21,walk:1.7,meat:22,r:.45,xp:40,bite:8},leopard:{n:'نمر',hp:125,run:14.5,walk:1.5,meat:30,r:.5,xp:60,bite:13},ostrich:{n:'نعامة',hp:72,run:17.2,walk:1.4,meat:46,r:.55,xp:34,sight:1.3,kick:17},flamingo:{n:'فلامنجو',hp:10,run:4,walk:.5,meat:7,r:.25,xp:8,sight:.9,small:1},
 hare:{n:'أرنب بري',hp:6,run:12.4,walk:1,meat:9,r:.18,xp:7,sight:.6,small:1},lion:{n:'أسد',hp:170,run:14.6,walk:1.7,meat:30,r:.62,xp:140,bite:15},lioness:{n:'لبؤة',hp:135,run:15.2,walk:1.7,meat:26,r:.55,xp:70,bite:12},vulture:{n:'نسر',hp:12,run:3,walk:.6,meat:4,r:.3,xp:5,small:1}};
const MN=['ليث','غضنفر','ضرغام','أسامة','هزبر','حيدر','شهاب','صقر','بارق','سيف','عنتر','راكان','نايف','بتّار'],FN=['نجمة','سهام','ريم','غيمة','شمس','عاصفة','لولوة','مهرة','وردة','ندى','هيفاء','جوري','سحابة','فلوة'];
const RIV=[{n:'أبوك «مهيب»',hp:230,c:'brown',m:'black',a:9},{n:'رعد',hp:190,c:'tawny',m:'dark',a:7},{n:'ظل',hp:245,c:'dark',m:'black',a:7},{n:'لهيب',hp:300,c:'red',m:'red',a:7.5},{n:'أبو ندبة',hp:380,c:'dark',m:'black',a:8,scar:1}];
const COAT={gold:[1,1,1],pale:[1.22,1.2,1.18],tawny:[.86,.8,.74],dark:[.66,.60,.55],red:[1.05,.82,.64],white:[1.75,1.95,2.5]},MANE={brown:[1,1,1,0],gold:[1.55,1.38,1.0,1],dark:[.5,.44,.42,1],black:[.20,.18,.20,1],red:[1.35,.80,.48,1],white:[2.6,2.9,3.6,1]};
let nid=0,A=[],HD=[],P=null,G=null,PACK=null;const d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),dirTo=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const wind={a:rnd(TAU),s:.5,x:0,z:1};
class Ani{constructor(k,x,z,o={}){Object.assign(this,{id:++nid,k,x,z,y:hAt(x,z),vy:0,yaw:rnd(TAU),sp:0,tsp:0,tyaw:0,yr:0,turn:4,acc:14,hp:D[k].hp,max:D[k].hp,sc:rnd(.94,1.06),st:'idle',t:rnd(3),aw:0,b:null,dead:0,meat:0,cd:0,stun:0,slow:0,w:{},look:null,fr:rnd(8)|0,adt:0,s0:0,s1:0,air:0,swim:0,own:0,ch:0,face:0},o);this.tyaw=this.yaw;A.push(this)}
  get H(){return(SPEC[this.k]?.hip||.8)*this.sc}get R(){return D[this.k].r*this.sc}}
const POOL={},VIEW=()=>MOBILE?[150,175,210,240][QI]:[180,215,260,300][QI];
function take(a){const p=POOL[a.k]??=[];let b=p.pop();if(!b){b=new Body(a.k)}a.b=b;scene.add(b.g);b.setScale(a.sc,a.ch);b.act=null;b.v=b.vs=a.sp;b.air=0;b.pant=0;b.fly=0;b.glide=0;b.spread=0;b.tr=0;for(const k in b.w)b.w[k]=b.want[k]=a.w[k]||0;if(a.dead)b.w.dead=1;b.gy.fill(0);if(a.own)dressB(a);else if(b.u!==b.S.uni){const u=b.u;u.uBl.value=u.uWt.value=u.uFlash.value=0;u.uTi.value.set(1,1,1,0)}b.onStep=i=>step(a,i)}
function drop(a){if(!a.b)return;scene.remove(a.b.g);if(a.b.sh)a.b.shells(0);(POOL[a.k]??=[]).push(a.b);a.b=null}
function gone(a){drop(a);a.gone=1;const i=A.indexOf(a);if(i>=0)A.splice(i,1);if(a.herd){const j=a.herd.m.indexOf(a);if(j>=0)a.herd.m.splice(j,1)}}
const maneFor=q=>sstep(1.1,5,q),sizeFor=q=>lerp(.30,1,sstep(-.6,3.6,q)),childFor=q=>1-sstep(.1,2.4,q);
function dressB(a){const b=a.b,u=b.own();u.uTi.value.set(...(COAT[a.coat]||COAT.gold),0);u.uMc.value.set(...(MANE[a.mane]||MANE.brown));u.uMane.value=a.k=='lion'?maneFor(a.age??5):0}
function dress(a,q){a.age=q;a.own=1;a.sc=sizeFor(q)*(a.big||1);a.ch=childFor(q);if(a.b){a.b.setScale(a.sc,a.ch);dressB(a)}}
const spot=(cx,cz,r,far=0,wet=0)=>{for(let i=0;i<60;i++){const a=rnd(TAU),q=Math.sqrt(rnd())*r,x=cx+Math.cos(a)*q,z=cz+Math.sin(a)*q;if(Math.hypot(x,z)>EDGE-14||(!wet&&hRaw(x,z)<.35)||rockAt(x,z)>-90)continue;if(far&&P&&Math.hypot(x-P.x,z-P.z)<far)continue;return{x,z}}return{x:cx,z:cz}};

/* ــ الحركة ــ */
function solid(a,x,z){// تصادم مع الأشجار
  const c0=Math.floor((x-2)/16),c1=Math.floor((x+2)/16),e0=Math.floor((z-2)/16),e1=Math.floor((z+2)/16);for(let i=c0;i<=c1;i++)for(let j=e0;j<=e1;j++){const L=COLT.get((i+500)*1000+j+500);if(L)for(const q of L){const dx=x-q[0],dz=z-q[1],m=q[2]+a.R*.8,d=Math.hypot(dx,dz);if(d<m&&d>1e-4){x=q[0]+dx/d*m;z=q[1]+dz/d*m;a.bump=.4}}}return[x,z]}
function moveA(a,dt){const dy=wrapA(a.tyaw-a.yaw),tr=a.turn/(1+Math.abs(a.sp)*.055),r=clamp(dy*6,-tr,tr);a.yr=damp(a.yr,r,14,dt);a.yaw=wrapA(a.yaw+a.yr*dt);
  let ts=a.stun>0?0:a.tsp*(a.slow>0?.55:1);if(a.stun>0)a.stun-=dt;if(a.slow>0)a.slow-=dt;if(a.swim)ts=Math.min(ts,a.k=='croc'?6.5:a.k=='hippo'?4:2.7);const ac=ts>a.sp?a.acc:a.acc*1.7;a.sp+=clamp(ts-a.sp,-ac*dt,ac*dt);
  const s=Math.sin(a.yaw+a.face),c=Math.cos(a.yaw+a.face);let nx=a.x+s*a.sp*dt+(a.kx||0)*dt,nz=a.z+c*a.sp*dt+(a.kz||0)*dt;if(a.kx||a.kz){const k=Math.exp(-6*dt);a.kx*=k;a.kz*=k;if(Math.abs(a.kx)+Math.abs(a.kz)<.05)a.kx=a.kz=0}
  [nx,nz]=solid(a,nx,nz);const R=Math.hypot(nx,nz);if(R>EDGE){nx*=EDGE/R;nz*=EDGE/R;a.bump=1}
  const g=hAt(nx,nz),up=g-a.y,dist=Math.hypot(nx-a.x,nz-a.z);if(up>Math.max(.34*a.H+.15,dist*1.5)&&a.vy<=0||up>1.1*a.H){// جدار صخري: انزلاق
    const g1=hAt(nx,a.z),g2=hAt(a.x,nz),L=Math.max(.34*a.H+.15,dist*1.5);if(g1-a.y<L)nz=a.z;else if(g2-a.y<L)nx=a.x;else{nx=a.x;nz=a.z;a.sp*=.5}a.bump=.5}
  a.x=nx;a.z=nz;const h=hAt(nx,nz),wd=Math.max(0,-h),flo=-(a.k=='croc'?.24:a.k=='hippo'?.75:.60)*a.H;a.swim=h<flo&&a.k!='flamingo'?1:0;const base=a.swim?flo:h;
  if(a.fly)return;if(a.y>base+.05||a.vy>0){a.vy-=21*dt;a.y+=a.vy*dt;a.gnd=0;if(a.y<=base){if(a.vy<-9&&a===P)land_(a);a.y=base;a.vy=0;a.gnd=1}else if(a.vy<=0&&a.y-base<.35&&a.air<=0){a.y=damp(a.y,base,20,dt);a.gnd=1;a.vy=0}}else{a.y=damp(a.y,base,26,dt);a.vy=0;a.gnd=1}if(a.air>0)a.air-=dt;a.depth=wd}
function steer(a,x,z,sp){a.tyaw=Math.atan2(x-a.x,z-a.z);a.tsp=sp;if(a.bump>0){a.bump-=.03;a.av=1.0;a.ad??=chance(.5)?1:-1}if(a.av>0){a.av-=.016;a.tyaw+=1.15*a.ad*Math.min(1,a.av*2)}else a.ad=undefined}
// تجنب الماء العميق للقطعان
function shy(a,sp){const L=3+sp*.7,x=a.x+Math.sin(a.tyaw)*L,z=a.z+Math.cos(a.tyaw)*L;if(hRaw(x,z)<-.45&&!a.swim){for(const q of[.6,-.6,1.2,-1.2,1.9,-1.9]){const b=a.tyaw+q;if(hRaw(a.x+Math.sin(b)*L,a.z+Math.cos(b)*L)>-.3){a.tyaw=b;return}}}if(Math.hypot(x,z)>EDGE-6)a.tyaw=Math.atan2(-a.x,-a.z)+rnd(-.5,.5)}
function step(a,i){const d=d2(a,P||a);if(d>40)return;const f=a.sp>5;if(a.sp>4||a.depth>0)dust(a.x+rnd(-.2,.2),a.y,a.z,f?2:1,.25+a.sc*.12,f?1:.5);if(a.depth>0&&d<30)ripple(a.x,a.z,.6);if(a===P||a.sp>6&&d<26)stepSound(a,d)}

/* ــ مزامنة الجسم ــ */
const _fw=new V3;function sync(a,dt){const cx=a.x-camera.position.x,cz=a.z-camera.position.z,d=Math.hypot(cx,cz,a.y-camera.position.y),V=VIEW();if(d>V+(a.b?14:0)){if(a.b)drop(a);return}if(!a.b)take(a);const b=a.b;
  b.g.position.set(a.x,a.y,a.z);b.g.rotation.y=a.yaw;b.v=a.sp*(Math.cos(a.face)<-.2?-1:1);b.turn=a.yr;b.lod(d);const front=cx*_fw.x+cz*_fw.z>-9*a.sc-4;b.g.visible=front||d<30;a.adt+=dt;if(!front&&d>30&&a!==P)return;const ev=d<45?1:d<95?2:4;if((a.fr++)%ev&&a!==P)return;
  const L=.42*a.H*1.6;if(d<130&&!a.fly){const s=Math.sin(a.yaw),c=Math.cos(a.yaw);if(a.swim||!a.gnd)a.s0=a.s1=0;else{a.s0=Math.atan2(hAt(a.x-s*L,a.z-c*L)-hAt(a.x+s*L,a.z+c*L),2*L);a.s1=Math.atan2(hAt(a.x+c*L*.5,a.z-s*L*.5)-hAt(a.x-c*L*.5,a.z+s*L*.5),L)}}
  b.slope[0]=damp(b.slope[0],clamp(a.s0,-.6,.6),8,a.adt);b.slope[1]=damp(b.slope[1],clamp(a.s1,-.4,.4),8,a.adt);
  for(const k in RATE)b.want[k]=a.w[k]||0;b.want.swim=a.swim&&!a.dead?1:0;b.want.dead=a.dead?1:0;if(a.look&&!a.dead){const q=wrapA(dirTo(a,a.look)-a.yaw);if(Math.abs(q)<2.1){b.lookY=q;b.lookP=-Math.atan2((a.look.y??a.y)-a.y,Math.max(1,d2(a,a.look)))*.6}else b.lookY=b.lookP=0}else{if(!(a.lt>0)){a.lt=rnd(1.5,5);a.ly=chance(.45)?0:rnd(-.8,.8)}a.lt-=a.adt;b.lookY=a.sp>3?0:a.ly;b.lookP=0}
  const u=b.u;if(u!==b.S.uni){if(a.fl>0)a.fl-=a.adt*4;u.uFlash.value=Math.max(0,a.fl||0);u.uBl.value=damp(u.uBl.value,a.bl||0,3,a.adt);a.wt=a.depth>.25*a.H?Math.min(1,(a.wt||0)+a.adt*.7):Math.max(U.uWet.value*.8,(a.wt||0)-a.adt*.025);u.uWt.value=a.wt}
  b.upd(Math.min(a.adt,.12),d<34*QP.lod&&!a.swim&&!a.fly&&a.gnd!==0?hAt:null);a.adt=0}
const act=(a,k,d)=>a.b&&a.b.do(k,d);

/* ــ ضرر وموت ــ */
function kill(a,by){a.dead=1;a.hp=0;a.tsp=0;a.stun=0;a.w={};a.look=null;a.st='dead';a.meat=a.meat0=D[a.k].meat*(a.sc**2);a.dt0=0;a.fly=0;if(a.herd){const h=a.herd;h.m.splice(h.m.indexOf(a),1);a.herd=null;h.lost=(h.lost||0)+1;h.back=rnd(70,130)}if(a.role)onLionDeath(a,by);if(by===P)onKill(a)}
function hit(a,dm,by,o={}){if(a.dead)return;if(a===P)return hurt(dm,by,o);a.hp-=dm;a.fl=1;a.last=by;a.hurtT=6;if(a.b){a.b.own();a.b.fS=chance(.5)?1:-1;if(!o.soft&&a.st!='tele')act(a,'flinch')}const q=D[a.k];gore(a.x,a.y+a.H*.75,a.z,o.soft?3:7);a.slow=Math.max(a.slow,by===P?1.1:.5);if(a.herd&&by)spook(a.herd,by,1);if((a.role=='rival'||a.role=='nomad')&&a.hp<=a.max*.1&&(a.boss||0)<4&&by&&(by===P||isFam(by))){a.hp=Math.max(a.hp,a.max*.08);if(!a.yield){a.yield=1;a.ph=undefined;a.face=0;won(a)}return}if(a.hp<=0)kill(a,by);else if(by&&a.role=='rival'){a.mad=12;if(!a.foe)a.foe=by}else if(q.brave&&by){a.st='charge';a.t=rnd(4,7);a.foe=by}else if((q.kick||q.gore)&&by&&by===P&&chance(.4)&&d2(a,P)<a.R+2.2)counter(a,P)}
function counter(a,t){const q=D[a.k];if(a.cd>0)return;a.cd=1.6;act(a,q.kick?'kick':'gore');after(.22,()=>{if(!a.dead&&d2(a,t)<a.R+t.R+1.5)hit(t,(q.kick||q.gore)*rnd(.8,1.15),a,{push:7})})}
const TM=[];const after=(t,f)=>TM.push([t,f]);function timers(dt){for(let i=TM.length-1;i>=0;i--){TM[i][0]-=dt;if(TM[i][0]<=0){const f=TM[i][1];TM.splice(i,1);f()}}}
function spook(h,from,hard){h.aw=1;h.fl=hard?rnd(7,10):rnd(5,8);h.from=from;for(const m of h.m)if(m.st!='charge'&&m.st!='held'){m.st='flee';m.t=h.fl+rnd(-1,1.5);m.zz=rnd(1);m.w={}}}

/* ــ القطعان ــ */
const HERDS=[['gazelle',8,0],['zebra',7,0],['wilde',9,0],['gazelle',7,0],['warthog',3,0],['buffalo',6,0],['hare',4,1],['hare',4,1],['hare',3,2],['giraffe',4,0],['elephant',5,3],['zebra',6,0],['gazelle',8,0],['warthog',4,0],['wilde',10,4],['zebra',6,4],['ostrich',5,0],['rhino',2,0],['ostrich',3,0],['buffalo',7,5],['giraffe',3,0],['gazelle',6,4],['hippo',5,6],['flamingo',14,7],['hare',4,0],['wilde',7,0]];
function mkHerd(k,n,x,z,o={}){const h={k,x,z,tx:x,tz:z,t:rnd(10,40),aw:0,fl:0,m:[],n,back:0,...o};HD.push(h);for(let i=0;i<n;i++)addTo(h,i);return h}
function addTo(h,i,far){const wet=h.k=='hippo'||h.k=='flamingo',s=spot(h.x,h.z,h.k=='elephant'||h.k=='giraffe'?20:h.k=='hare'?36:h.k=='flamingo'?16:13,far,wet),a=new Ani(h.k,s.x,s.z,{herd:h,ox:rnd(-1,1),oz:rnd(-1,1)});if((h.k=='elephant'||h.k=='zebra'||h.k=='wilde'||h.k=='buffalo'||h.k=='giraffe'||h.k=='rhino')&&(i==1||i==5)){a.sc=.55;a.ch=.35;a.hp=a.max=D[h.k].hp*.35;a.calf=1}h.m.push(a);return a}
const PLACE=[()=>spot(0,0,EDGE-50,75),()=>spot(-10,20,190,20),()=>spot(-300,150,150,20),()=>spot(-210,-120,110),()=>spot(120,430,120),()=>spot(-330,430,100),()=>({x:180,z:-250}),()=>({x:545,z:-300})];
function populate(){for(const[k,n,p]of HERDS){const c=PLACE[p]();mkHerd(k,n,c.x,c.z,{pl:p})}
  const c=spot(0,0,430,170);PACK={x:c.x,z:c.z,t:0,m:[],mor:1,n:5};for(let i=0;i<5;i++)PACK.m.push(new Ani('hyena',c.x+rnd(-5,5),c.z+rnd(-5,5),{role:'hyena',i}));
  for(const[x,z]of[[395,-5],[372,18],[-470,-292],[-262,-165],[545,-50],[128,34],[-112,42]]){new Ani('croc',x+rnd(-8,8),z+rnd(-8,8),{role:'croc',hx:x,hz:z,sc:rnd(.8,1.12)})}
  for(let i=0;i<2;i++){const s=spot(0,0,EDGE-90,120);new Ani('jackal',s.x,s.z,{role:'jackal'});new Ani('jackal',s.x+3,s.z+2,{role:'jackal'})}
  let s=spot(120,400,200,90);new Ani('cheetah',s.x,s.z,{role:'cheetah',own:1});s=spot(-300,-250,160,90);new Ani('leopard',s.x,s.z,{role:'leopard',own:1});for(let i=0;i<4;i++)new Ani('vulture',rnd(-60,60),rnd(-60,60),{role:'vulture',fly:1,y:46+i*5,i,pa:rnd(TAU)})}
// انتباه الفريسة: نظر + شم مع الريح
let VIS=1;function visib(){if(!P||P.dead)return 0;const v=P.sp/14,g=tallAt(P.x,P.z)>.4;P.inGrass=g;let q=P.crouch?.42:lerp(.72,1.35,clamp(v*1.2));if(g)q*=P.crouch?.32:.62;q*=lerp(1,.66,nightK)*lerp(.55,1,P.sc)*(1-.085*sk('ste'))*(P.sp<.25&&P.crouch?.7:1)*[.8,1,1.2][G.diff];if(P.cl)q=1.6;return q}
function senseHerd(h,dt){if(!P||P.dead){h.aw=Math.max(0,h.aw-dt*.2);return}let best=1e9,m0=null;for(const m of h.m){const d=d2(m,P);if(d<best){best=d;m0=m}}h.dP=best;h.nm=m0;if(!m0)return;const q=D[h.k],r=62*(q.sight||1)*VIS;let inc=0;if(best<r)inc+=(1-best/r)*1.5*VIS;const dx=(m0.x-P.x)/best,dz=(m0.z-P.z)/best,al=dx*wind.x+dz*wind.z;h.wd=al;if(al>.55&&best<58*wind.s*2)inc+=.20*(1-best/(116*wind.s))*(al);if(best<2.5&&!P.crouch)inc+=2;if(inc>0)h.aw=Math.min(1,h.aw+inc*dt);else h.aw=Math.max(0,h.aw-dt*.09);if(P.ch>.5)h.aw=Math.min(h.aw,.7)}
function herdStep(h,dt){h.t-=dt;senseHerd(h,dt);const q=D[h.k];
  if(h.m.length<h.n){h.back-=dt;if(h.back<0){h.back=rnd(50,100);addTo(h,0,130)}}
  if(!h.m.length){const s=spot(0,0,EDGE-60,160);h.x=s.x;h.z=s.z;return}
  if(h.fl>0){h.fl-=dt;let x=0,z=0;for(const m of h.m){x+=m.x;z+=m.z}h.x=h.tx=x/h.m.length;h.z=h.tz=z/h.m.length;if(h.fl<=0)h.aw=.25;return}
  if(h.t<0&&!h.mig){h.t=rnd(24,60);const dr=(G.tod>.27&&G.tod<.36||G.tod>.62&&G.tod<.72)&&chance(.55);if(h.pl==6||h.pl==7)return;if(dr){let L=LAKES[0],b=1e9;for(const l of LAKES){const d=Math.hypot(l.x-h.x,l.z-h.z)-l.r;if(d<b){b=d;L=l}}if(b<190){const a=Math.atan2(h.z-L.z,h.x-L.x);h.tx=L.x+Math.cos(a)*L.r*1.12;h.tz=L.z+Math.sin(a)*L.r*1.12;h.dr=1;return}}h.dr=0;const s=spot(h.x,h.z,70);h.tx=s.x;h.tz=s.z}
  const dx=h.tx-h.x,dz=h.tz-h.z,d=Math.hypot(dx,dz);if(d>1.5){const v=(h.mig?4.4:q.walk*.8)*dt;h.x+=dx/d*Math.min(v,d);h.z+=dz/d*Math.min(v,d)}}
function herdAI(a,dt){const h=a.herd,q=D[a.k],d=P?d2(a,P):1e9;a.t-=dt;a.cd-=dt;a.turn=a.st=='flee'?3.4:2.6;const run=q.run*(a.calf?.86:1)*(P&&P.sc<.8?lerp(a.k=='hare'?.50:.72,1,sstep(.35,.85,P.sc)):1);
  if(a.st=='held')return;
  // الشجعان يحذرون ثم يهاجمون
  if(q.brave&&P&&!P.dead&&a.st!='charge'&&!a.calf&&P.sc>.3){if(d<q.brave*(P.crouch?.7:1.0)+(h.calfNear?4:0)&&h.aw>.3){a.warn=(a.warn||0)+dt;a.look=P;a.tsp=0;a.tyaw=dirTo(a,P);a.w={growl:0};a.st='warn';if(a.k=='elephant'&&a.b){a.b.tr=damp(a.b.tr||0,1,4,dt);if(a.warn>.3&&!a.tk){a.tk=1;snd('eleph',near(a),.95)}}if(a.warn>(P.cl?0:1.5)||d<a.R+2.0){a.st='charge';a.t=rnd(3.5,6);a.foe=P;a.warn=0;hint('charge')}}else if(a.st=='warn'&&d>q.brave*1.5){a.st='idle';a.warn=0;a.tk=0;if(a.b)a.b.tr=0}}
  if(a.st=='charge'){const f=a.foe&&!a.foe.dead?a.foe:P;const e=d2(a,f);if(!f||f.dead||a.t<0||e>48){a.st='idle';a.t=2;a.tk=0;a.warn=0;if(a.b)a.b.tr=0;return}steer(a,f.x,f.z,a.k=='hippo'&&hRaw(a.x,a.z)>.5?q.run*.9:q.run*.94);a.turn=1.9;a.w={};if(e<a.R+f.R+.9&&a.cd<0&&Math.abs(wrapA(dirTo(a,f)-a.yaw))<.8){a.cd=1.7;act(a,q.bite?'snap':'gore');hit(f,(q.gore||q.bite)*rnd(.8,1.1)*(a.calf?.3:1),a,{push:a.k=='elephant'?13:9});a.t=Math.min(a.t,1.2)}return}
  if(a.st=='flee'){const f=h.from||P;if(a.t<0||!f){a.st='idle';a.t=rnd(1,3);a.w={};return}const e=d2(a,f);if(a.k=='flamingo'&&e<30&&!a.fly){a.fly=1;a.fv=0}if(a.k=='hippo'){const w=LAKES[2];steer(a,w.x+a.ox*14,w.z+a.oz*14,q.run*.7);return}let g=dirTo(f,a);const cx=h.x-a.x,cz=h.z-a.z,cl=Math.hypot(cx,cz);let X=Math.sin(g)+(cl>9?cx/cl*.35:0),Z=Math.cos(g)+(cl>9?cz/cl*.35:0);if((a.k=='gazelle'||a.k=='hare')&&e<20){a.zz-=dt;if(a.zz<0){a.zz=rnd(.45,1.1);a.zd=rnd(-.75,.75)}g=Math.atan2(X,Z)+a.zd}else g=Math.atan2(X,Z);a.tyaw=g;a.turn=a.k=='gazelle'||a.k=='hare'?4.6:3;const tire=a.slow>0?.8:1;a.tsp=run*tire*(e<55?1:.72);if(a.bump>0){a.bump=0;a.av=1;a.ad??=chance(.5)?1:-1}if(a.av>0){a.av-=dt;a.tyaw+=1.2*a.ad}else a.ad=undefined;shy(a,a.sp);a.look=null;
    if(q.kick&&e<a.R+2.2&&a.cd<0&&f===P&&Math.abs(wrapA(dirTo(a,P)-a.yaw))>2.2&&chance(.02)){a.cd=2.5;act(a,'kick');after(.2,()=>{if(d2(a,P)<a.R+P.R+1.4)hit(P,q.kick*.7,a,{push:5})})}return}
  if(a.fly){return}
  if(h.aw>.38&&d<75&&a.k!='hippo'&&a.k!='elephant'){a.look=P;a.w={};a.tsp=0;a.st='alert';if(d<30&&Math.abs(wrapA(dirTo(a,P)-a.yaw))>1.2)a.tyaw=dirTo(a,P)+rnd(-.4,.4);if(h.aw>=1){spook(h,P);if(near(a,60)>.2)alarm(a)}return}
  if(a.st=='alert'){a.st='idle';a.t=rnd(.5,2);a.look=null}
  const sp=h.k=='elephant'||h.k=='giraffe'?13:h.k=='hare'?26:h.k=='flamingo'?15:h.k=='gazelle'?10:9,tx=h.x+a.ox*sp,tz=h.z+a.oz*sp,e=Math.hypot(tx-a.x,tz-a.z);
  if(h.mig){a.w={};steer(a,tx,tz,e>14?q.run*.62:e>3?5:4.2);shy(a,3);return}
  if(a.st=='walk'){if(e<1.6||a.t<0){a.st='idle';a.t=rnd(2,9);a.g=chance(.72);a.tsp=0;if(h.dr&&Math.hypot(h.tx-h.x,h.tz-h.z)<3)a.g=2}else{a.w={};steer(a,tx,tz,e>18?q.walk*3.2:q.walk);if(a.k!='hippo'&&a.k!='flamingo')shy(a,2)}return}
  a.tsp=0;a.w=a.k=='hippo'||a.k=='flamingo'&&a.t>4?(a.k=='flamingo'?{eat:1}:{}):a.g==2?{drink:1}:a.g?{eat:1}:{lie:a.k!='hare'&&a.id%7==0&&nightK>.4?1:0};if(a.t<0){a.st='walk';a.t=rnd(5,12);if(chance(.4)){a.ox=clamp(a.ox+rnd(-.5,.5),-1,1);a.oz=clamp(a.oz+rnd(-.5,.5),-1,1)}if(e<2.5){a.st='idle';a.t=rnd(3,10);a.g=chance(.75)}}}
function flyAI(a,dt){const b=a.b;if(a.k=='flamingo'){const h=a.herd;a.fv=(a.fv||0)+dt;const land=a.fv>16;const L=LAKES[4],r=46+a.ox*12,q=(a.pa??=Math.atan2(a.z-L.z,a.x-L.x))+dt*.14;a.pa=q;const tx=land?h.x+a.ox*15:L.x+Math.cos(q)*r,tz=land?h.z+a.oz*15:L.z+Math.sin(q)*r,ty=land?Math.max(0,hRaw(a.x,a.z)):11+a.oz*3+Math.sin(a.fv*.4+a.ox)*1.5;a.tyaw=Math.atan2(tx-a.x,tz-a.z);a.yaw=wrapA(a.yaw+clamp(wrapA(a.tyaw-a.yaw),-1.8*dt,1.8*dt));a.sp=damp(a.sp,land&&Math.hypot(tx-a.x,tz-a.z)<12?3:9,1.5,dt);a.x+=Math.sin(a.yaw)*a.sp*dt;a.z+=Math.cos(a.yaw)*a.sp*dt;a.y=damp(a.y,ty,land?.9:.7,dt);if(b){b.fly=1;b.flap=2.7}if(land&&a.y<.4&&Math.hypot(tx-a.x,tz-a.z)<14){a.fly=0;a.sp=0;a.st='idle';a.t=3;if(b)b.fly=0}return}
  // نسور تحوم فوق الجيف
  const c=G.carc;const cx=c?c.x:LAKES[0].x+Math.sin(U.uT.value*.01)*120,cz=c?c.z:LAKES[0].z;const dn=c&&c.dead&&c.meat>4&&c.meat<c.meat0*.93&&!A.some(q=>!q.dead&&q!==a&&q.role!='vulture'&&q.k!='jackal'&&d2(q,c)<13);a.pa+=dt*(.22+a.i*.02);const r=17+a.i*5,tx=dn?c.x+Math.cos(a.i*1.6)*1.7:cx+Math.cos(a.pa)*r,tz=dn?c.z+Math.sin(a.i*1.6)*1.7:cz+Math.sin(a.pa)*r,gy=hAt(a.x,a.z),e=Math.hypot(tx-a.x,tz-a.z),ty=dn?gy+Math.min(30,e*.5):gy+(c?26:44)+a.i*4;
  if(a.land){if(!dn){a.land=0;a.vy=0}else{a.sp=0;a.y=damp(a.y,gy,6,dt);a.yaw=dirTo(a,c);a.w={eat:1};if(b){b.fly=0;b.spread=.0}return}}a.w={};a.yaw=wrapA(a.yaw+clamp(wrapA(Math.atan2(tx-a.x,tz-a.z)-a.yaw),-1.3*dt,1.3*dt));a.sp=damp(a.sp,dn&&e<10?3.5:9,1.2,dt);a.x+=Math.sin(a.yaw)*a.sp*dt;a.z+=Math.cos(a.yaw)*a.sp*dt;a.y=damp(a.y,ty,.6,dt);if(b){b.fly=1;b.glide=!(dn&&e<14);b.flap=1.9}if(dn&&e<2&&a.y-gy<1.5)a.land=1}

/* ــ مفترسات ــ */
const carc=(a,r)=>{let b=null,m=r;for(const c of A)if(c.dead&&c.meat>1&&c!==P){const d=d2(a,c);if(d<m){m=d;b=c}}return b};
const biteA=(a,t,rg=1)=>{if(a.cd>0||t.dead)return false;const e=d2(a,t);if(e<a.R+t.R+.75*rg&&Math.abs(wrapA(dirTo(a,t)-a.yaw))<.9){a.cd=rnd(1.0,1.6);act(a,'bite');hit(t,D[a.k].bite*rnd(.8,1.2)*(t===P?[.7,1,1.3][G.diff]:1),a);return true}return false};
function packStep(dt){const p=PACK;if(!p)return;p.t-=dt;p.m=p.m.filter(m=>!m.gone&&!m.dead);if(p.sc>0)p.sc-=dt;if(!p.m.length){p.re=(p.re??110)-dt;if(p.re<0){p.re=undefined;const s=spot(0,0,430,190);p.x=s.x;p.z=s.z;p.mor=1;p.n=Math.min(7,4+(G.lvl/4|0));for(let i=0;i<p.n;i++)p.m.push(new Ani('hyena',s.x+rnd(-5,5),s.z+rnd(-5,5),{role:'hyena',i}))}return}
  let x=0,z=0;for(const m of p.m){x+=m.x;z+=m.z}p.cx=x/p.m.length;p.cz=z/p.m.length;if(p.t<0){p.t=rnd(3,6);const c=carc({x:p.cx,z:p.cz},150);p.c=c;const dp=P?Math.hypot(P.x-p.cx,P.z-p.cz):1e9;const weak=P&&!P.dead&&(P.sc<.62||G.hp<38)&&dp<(P.inGrass&&P.crouch?14:70);p.goal=p.sc>0?'run':weak&&chance(.8)?'hunt':c?'carc':'roam';if(p.goal=='roam'&&chance(.3)){for(let i=0;i<5;i++){const s=spot(p.cx,p.cz,110);p.x=s.x;p.z=s.z;if(!G.mk.some(m=>Math.hypot(m[0]-s.x,m[1]-s.z)<55))break}}if(p.goal!='roam'&&p.goal!='run'&&chance(.4)&&near({x:p.cx,z:p.cz},90)>.1)snd('hyena',.55*near({x:p.cx,z:p.cz},90))}}
function hyAI(a,dt){const p=PACK,d=P?d2(a,P):1e9;a.cd-=dt;a.t-=dt;a.turn=4.2;a.w={};if(!p)return;const live=P&&!P.dead;
  if(a.scare>0||p.sc>0){a.scare-=dt;a.tyaw=live?dirTo(P,a)+Math.sin(a.id)*.5:a.yaw;a.tsp=12.6;shy(a,8);a.look=null;return}
  const c=p.c&&p.c.meat>1&&p.c.dead?p.c:null;const danger=live&&P.sc>.7&&G.hp>30;
  if(a.last===P&&a.hurtT>0)a.hurtT-=dt;const angry=live&&d<26&&(a.hurtT>0||p.goal=='hunt'||(p.goal=='carc'&&c&&d2(P,c)<9&&p.m.length>=3));
  if(angry){// دوران ثم انقضاض بالتناوب
    a.look=P;const mine=(U.uT.value*.55+a.i*.7)%p.m.length<1.15;if(mine||d>13){steer(a,P.x,P.z,d>5?11.5:7);if(biteA(a,P)){a.back=.9}}else{const g=dirTo(P,a)+.7*(a.i%2?1:-1);steer(a,P.x+Math.sin(g)*6.5,P.z+Math.cos(g)*6.5,6.5)}if(a.back>0){a.back-=dt;a.tyaw=dirTo(P,a);a.tsp=8}if(a.hp<a.max*.32){a.scare=rnd(4,7);p.mor-=.25;if(p.mor<.35){p.sc=16;p.mor=1;hint('packrun')}}return}
  const prey=A.find(q=>q.cub&&!q.dead&&d2(a,q)<34&&!(live&&d2(P,q)<9&&danger));if(prey&&p.goal!='run'){steer(a,prey.x,prey.z,11);biteA(a,prey);if(!prey.wn){prey.wn=1;hint('cubdanger',prey)}return}
  if(c&&p.goal=='carc'){const e=d2(a,c);if(e<a.R+c.R+.7){a.tsp=0;a.tyaw=dirTo(a,c);a.w={eat:1};c.meat-=dt*1.5;if(danger&&d<7.5){a.scare=2.4;if(chance(.3))snd('hyena',.5*near(a))}}else if(danger&&d2(P,c)<8&&p.m.length<3)steer(a,p.x,p.z,5);else steer(a,c.x+Math.sin(a.i*1.3)*1.1,c.z+Math.cos(a.i*1.3)*1.1,e>12?9:3.4);return}
  const tx=p.x+Math.sin(a.i*2.1+U.uT.value*.05)*7,tz=p.z+Math.cos(a.i*2.1+U.uT.value*.05)*7,e=Math.hypot(tx-a.x,tz-a.z);if(e>2.5){steer(a,tx,tz,e>22?7:1.9);shy(a,2)}else{a.tsp=0;a.w={lie:a.i%2&&nightK<.4?1:0}}}
function crocAI(a,dt){const d=P?d2(a,P):1e9;a.cd-=dt;a.t-=dt;a.turn=2.6;a.w={};const wet=P&&P.depth>.22&&!P.dead;if(a.hold){const t=a.hold;a.tsp=0;return}
  if(a.rest>0){a.rest-=dt;steer(a,a.hx,a.hz,2.4);if(Math.hypot(a.hx-a.x,a.hz-a.z)<3)a.tsp=0;return}
  if(wet&&d<17&&hRaw(a.x,a.z)<.3){steer(a,P.x,P.z,d<5.5?7.2:3.1);a.look=P;if(d<a.R+P.R+1.5&&a.cd<0&&Math.abs(wrapA(dirTo(a,P)-a.yaw))<.8){a.cd=4;act(a,'snap');snd('croc',.9);grabbed(a)}return}
  if(a.hurtT>0){a.hurtT-=dt;if(d<5&&a.cd<0){steer(a,P.x,P.z,3);if(biteA(a,P,1.8))snd('croc',.8);return}}
  const e=Math.hypot(a.hx-a.x,a.hz-a.z);if(a.t<0){a.t=rnd(8,20);a.ox=rnd(-7,7);a.oz=rnd(-7,7)}const tx=a.hx+(a.ox||0),tz=a.hz+(a.oz||0);if(Math.hypot(tx-a.x,tz-a.z)>2.5)steer(a,tx,tz,e>25?2.4:.7);else a.tsp=0}
function catAI(a,dt){// فهد ونمر
  const d=P?d2(a,P):1e9,live=P&&!P.dead,q=D[a.k];a.cd-=dt;a.t-=dt;a.turn=4.4;a.w={};const big=live&&P.sc>.62;
  if(live&&big&&(d<(P.crouch?13:24)||a.last===P&&a.hurtT>0)){if(a.hurtT>0)a.hurtT-=dt;if(a.k=='leopard'&&d<4&&a.cd<0&&a.hp>45){a.tyaw=dirTo(a,P);if(biteA(a,P))return}a.tyaw=dirTo(P,a);a.tsp=q.run*.8;shy(a,8);a.pr=null;if(a.kl){a.kl=null;hint('steal')}return}
  if(a.k=='leopard'&&live&&!big&&d<30&&nightK>.3){steer(a,P.x,P.z,d<9?q.run*.8:1.6);a.w={crouch:d>9?1:0};a.look=P;biteA(a,P);return}
  if(a.kl){const c=a.kl;if(!c.dead||c.meat<2||c.gone){a.kl=null;return}const e=d2(a,c);if(e>c.R+1)steer(a,c.x,c.z,3);else{a.tsp=0;a.w={eat:1};a.tyaw=dirTo(a,c);c.meat-=dt*.35}return}
  if(a.pr){const t=a.pr;const e=d2(a,t);if(t.dead||t.gone||a.t<0){a.pr=null;a.t=rnd(20,45);return}if(e>26){steer(a,t.x,t.z,2.2);a.w={crouch:1}}else{steer(a,t.x,t.z,q.run);if(t.herd&&t.st!='flee')spook(t.herd,a);if(e<1.7){act(a,'pounce');kill(t,a);a.kl=t;a.pr=null}}return}
  if(a.t<0){a.t=rnd(16,40);const t=A.find(m=>(m.k=='gazelle'||m.k=='hare')&&!m.dead&&d2(m,a)<95&&(!P||d2(m,P)>12));if(t&&chance(.6))a.pr=t;else{const s=spot(a.x,a.z,70);a.gx=s.x;a.gz=s.z}}
  if(a.gx!==undefined){const e=Math.hypot(a.gx-a.x,a.gz-a.z);if(e>2){steer(a,a.gx,a.gz,1.7);shy(a,2)}else{a.gx=undefined}}else{a.tsp=0;a.w={lie:1}}}
function jackAI(a,dt){const d=P?d2(a,P):1e9;a.t-=dt;a.turn=5;a.w={};if(P&&!P.dead&&d<(P.crouch?6:13)){a.tyaw=dirTo(P,a);a.tsp=12;shy(a,6);return}const c=carc(a,120);if(c&&(!P||d2(P,c)>9)&&!A.some(q=>q.k=='hyena'&&!q.dead&&d2(q,c)<8)){const e=d2(a,c);if(e<c.R+.8){a.tsp=0;a.w={eat:1};a.tyaw=dirTo(a,c);c.meat-=dt*.5}else steer(a,c.x+Math.sin(a.id)*.8,c.z+Math.cos(a.id)*.8,e>10?7:2);return}if(a.t<0){a.t=rnd(6,14);const s=spot(a.x,a.z,50);a.gx=s.x;a.gz=s.z}if(a.gx!==undefined&&Math.hypot(a.gx-a.x,a.gz-a.z)>2){steer(a,a.gx,a.gz,1.8);shy(a,2)}else a.tsp=0}

/* ــ الأسود ــ */
const rockPos=(i,s=0)=>{const R=ROCKS[i],g=R.a+PI+rnd(-1.5,1.5),q=rnd(17,25);return{x:R.x+Math.sin(g)*q,z:R.z+Math.cos(g)*q}};
function mkLion(k,rock,role,q,o={}){const s=o.x!==undefined?o:rockPos(rock),a=new Ani(k,s.x,s.z,{role,rock,...o,x:s.x,z:s.z});dress(a,q);if(role=='cub')a.cub=1;a.y=hAt(a.x,a.z);if(!o.hp)a.hp=a.max=D[k].hp*lerp(.25,1,sstep(0,4,q));return a}
const isFam=a=>['mother','father','sib','brother','pride','cub','kin'].includes(a.role),foeOf=a=>{// من يهاجم؟
  if(a.role=='rival'||a.role=='nomad')return P;return null};
function fight(a,t,dt){// قتال الخصم: يلف، يهدد، يضرب، يتراجع
  const d=d2(a,t);a.look=t;a.turn=5;a.ph??='in';a.pt=(a.pt||0)-dt;const rg=a.R+t.R+1.05,ag=(a.boss?1+a.boss*.12:1)*[.75,1,1.25][G.diff];
  if(a.ph=='tele'){a.tsp=0;a.tyaw=dirTo(a,t);if(a.pt<0){a.ph='hit';a.pt=.42;a.st='x';const s=a.nx;act(a,s);after(.17,()=>{if(a.dead||a.stun>0)return;if(d2(a,t)<rg+.55&&Math.abs(wrapA(dirTo(a,t)-a.yaw))<1.1)hit(t,D[a.k].bite*(s=='bite'?1.35:1)*ag*rnd(.85,1.15),a,{push:4});});a.kx=Math.sin(a.yaw)*5;a.kz=Math.cos(a.yaw)*5}return}
  if(a.ph=='hit'){a.tsp=0;if(a.pt<0){if(a.cmb>0){a.cmb--;a.ph='tele';a.pt=.26;a.nx=a.nx=='swL'?'swR':'swL';a.st='tele'}else{a.ph='out';a.pt=rnd(.7,1.5)/ag}}return}
  if(a.ph=='out'){const g=dirTo(t,a)+.8*(a.id%2?1:-1);a.tyaw=dirTo(a,t);const tx=t.x+Math.sin(g)*4.2,tz=t.z+Math.cos(g)*4.2,q=Math.atan2(tx-a.x,tz-a.z);a.face=wrapA(q-a.yaw);a.tsp=3.4;if(a.pt<0){a.face=0;a.ph='in'}return}
  a.face=0;if(d>rg){steer(a,t.x,t.z,d>9?12:6.2)}else{a.ph='tele';a.st='tele';a.nx=chance(.3)?'bite':chance(.5)?'swL':'swR';a.pt=lerp(.58,.36,clamp((a.boss||0)/4));a.cmb=chance(.25+(a.boss||0)*.12)?1:0;if(t===P)snd('growl',.6,rnd(.95,1.1))}}
function lionAI(a,dt){const live=P&&!P.dead,d=live?d2(a,P):1e9,r=ROCKS[a.rock]||ROCKS[0];a.t-=dt;a.cd-=dt;a.turn=4;a.w={};a.face=a.face&&a.ph=='out'?a.face:0;a.look=null;if(a.hurtT>0)a.hurtT-=dt;
  if(a.scare>0){a.scare-=dt;a.tyaw=live?dirTo(P,a):a.yaw;a.tsp=12;shy(a,8);if(a.leave&&d>70)gone(a);return}
  if(a.role=='rival'||a.role=='nomad'){const own=G.lands.includes(a.rock)&&a.role!='nomad';if(a.yield){a.scare=9;a.leave=1;return}
    const terr=a.role=='nomad'?1:Math.hypot(P.x-r.x,P.z-r.z)<46;if(live&&!G.sleep&&P.sc>.8&&(a.mad>0||(d<30&&terr&&(a.role=='nomad'||P.sc>.93)))){if(!a.intro){a.intro=1;act(a,'shake');snd('roar',.9*near(a,80));bossOn(a);a.w={roar:1};a.pt=1.4}if(a.pt>0&&!a.ph){a.pt-=dt;a.w={roar:1};a.tsp=0;a.tyaw=dirTo(a,P);return}a.mad=Math.max((a.mad||0)-dt,terr?1:0);if(d>75){a.mad=0;a.intro=0;a.ph=undefined;bossOff(a)}else return fight(a,P,dt)}
    if(live&&P.sc<=.8&&d<13&&a.role=='rival'&&a.rock!=G.home){a.w={growl:1};a.look=P;a.tyaw=dirTo(a,P);a.tsp=0;if(a.cd<0){a.cd=6;snd('growl',.7*near(a,30))}return}
    if(a.role=='nomad'&&live){const e=d2(a,P);steer(a,P.x,P.z,e>30?6:2.5);return}a.ph=undefined;a.hp=Math.min(a.max,a.hp+dt*1.5)}
  if(a.role=='rlion'){const boss=A.find(q=>q.role=='rival'&&q.rock==a.rock&&!q.dead);if(!boss){a.role='pride';return}if(live&&d<8&&P.sc>.8){a.w={growl:1};a.tyaw=dirTo(a,P);a.look=P;a.tsp=0;return}}
  if(a.role=='father'&&G.exiled&&live&&d<26&&!G.lands.includes(a.rock)){a.look=P;a.w={growl:1};if(d<14){steer(a,P.x,P.z,8);if(biteA(a,P))a.cd=2}else a.tsp=0;if(!a.gw){a.gw=1;snd('roar',.8);toast('أبوك ما يبيك هنا. ابعد عن الصخرة!')}return}
  // أشبال اللاعب والإخوة
  if(a.role=='cub'||a.role=='sib'){const c=a.ref,m=A.find(q=>(q.role=='mother'||q.role=='pride')&&!q.dead&&d2(q,a)<70)||null,th=A.find(q=>(q.role=='hyena'||q.k=='leopard')&&!q.dead&&!(q.scare>0)&&d2(q,a)<16);if(th){a.tyaw=dirTo(th,a);a.tsp=10*lerp(.6,1,a.sc);if(live&&d<40)a.tyaw=dirTo(a,P);return}
    const f=carc(a,34);if(f&&(c?c.food<88:a.t<0||a.et>0)&&(!live||f!==P.eat||1)){const e=d2(a,f);if(e<f.R+a.R+.5){a.tsp=0;a.w={eat:1};a.tyaw=dirTo(a,f);f.meat-=dt*.5;if(c){c.food=Math.min(100,c.food+dt*7);if(c.food>85&&!c.fd){c.fd=1;cnt('feed');xp(12)}}}else steer(a,f.x+Math.sin(a.id)*.9,f.z+Math.cos(a.id)*.9,e>8?7:3);return}
    if(a.playT>0){a.playT-=dt;const t=a.pw&&!a.pw.dead?a.pw:null;if(t){const e=d2(a,t);if(e>1.3)steer(a,t.x,t.z,e>4?7:4);else{a.tsp=0;if(a.cd<0){a.cd=rnd(.9,1.6);act(a,pick(['swL','swR','pounce','bite']))}}}return}
    const ld=live&&d<60&&(a.role=='cub'&&!G.stay)&&P.sp>1?P:null;const h=ld||m;if(h){const e=d2(a,h);if(e>(ld?5:9))steer(a,h.x+Math.sin(a.id*2)*3,h.z+Math.cos(a.id*2)*3,Math.min(13*lerp(.55,1,a.sc),e>16?11:e>7?5:2));else{a.tsp=0;if(a.t<0){a.t=rnd(5,12);const o=A.find(q=>q!==a&&(q.role==a.role)&&!q.dead&&d2(q,a)<14);if(o&&chance(.55)){a.playT=o.playT=rnd(4,8);a.pw=o;o.pw=a}else a.li=chance(.5)}a.w={lie:a.li?1:0,sleep:a.li&&nightK>.6?1:0}}}else a.tsp=0;return}
  // المرافقون: أخ، لبؤات الزمرة، الأم
  const mine=a.role=='brother'||a.role=='pride';const cmd=mine?G.cmd:'home';
  const e0=live&&(P.cl?.a||(P.foe&&P.foeT>0?P.foe:null));let tg=null;if(mine&&live&&d<65){const hs=A.find(q=>!q.dead&&(q.role=='hyena'&&q.a!==0||q.role=='nomad'||q.role=='rival'&&q.intro)&&!(q.scare>0)&&d2(q,P)<18);tg=hs||(e0&&!e0.dead&&e0!==P&&!isFam(e0)?e0:null);if(cmd=='hunt'&&!tg){let b=null,m=70;for(const q of A)if(q.herd&&!q.dead&&['gazelle','zebra','wilde','warthog'].includes(q.k)){const x=d2(q,a);if(x<m){m=x;b=q}}tg=b}}
  if(!tg&&(a.role=='mother'||a.role=='kin'||mine)){const h=A.find(q=>q.role=='hyena'&&!q.dead&&!(q.scare>0)&&d2(q,a)<20);if(h)tg=h;else if(a.ht&&!a.ht.dead&&!a.ht.gone)tg=a.ht}
  if(tg){const e=d2(a,tg);a.look=tg;const st=tg.herd&&tg.st!='flee';if(st&&e>20){steer(a,tg.x,tg.z,e>45?6:1.7);a.w={crouch:e<45?1:0}}else{steer(a,tg.x,tg.z,D[a.k].run*(a.role=='mother'?1.12:1.02));if(tg.herd&&tg.st!='flee'&&tg.st!='held')spook(tg.herd,a);if(e<a.R+tg.R+1&&a.cd<0){a.cd=rnd(.8,1.3);act(a,pick(['swL','swR','bite']));hit(tg,D[a.k].bite*(1+sk('pre')*.12)*(a.role=='mother'?1.7:1)*rnd(.8,1.2),a,{soft:1});tg.slow=1.6;if(tg.dead&&a.ht===tg){a.ht=null;if(a.role=='mother'&&d<90)hint('mumkill',tg)}}}if(e>120)a.ht=null;return}
  // الأم والقريبات يصدن وحدهن
  if((a.role=='mother'||a.role=='pride'&&cmd=='home'||a.role=='kin')&&a.t<0){a.t=rnd(26,48);const c=carc(a,60);if(!c&&chance(a.role=='mother'?.9:.45)){let b=null,m=120;for(const q of A)if(q.herd&&!q.dead&&(q.k=='gazelle'||q.k=='zebra'||q.k=='warthog'||q.k=='wilde')){const x=d2(q,a);if(x<m){m=x;b=q}}if(b)a.ht=b}}
  const f=carc(a,mine?46:70);if(f&&(a.full||0)<50){const e=d2(a,f);if(e<f.R+a.R+.55){a.tsp=0;a.tyaw=dirTo(a,f);a.w={eat:1,lie:0};f.meat-=dt*.8;a.full=(a.full||0)+dt*4}else steer(a,f.x+Math.sin(a.id*1.7)*1.2,f.z+Math.cos(a.id*1.7)*1.2,e>12?6.5:2.2);return}a.full=Math.max(0,(a.full||0)-dt*.35);
  if(mine&&live&&cmd=='follow'&&d<260){if(d>6.5){const s=a.id*2.4,k=2.6+(a.id%3);steer(a,P.x+Math.sin(s)*k,P.z+Math.cos(s)*k,d>26?14:Math.max(2.4,Math.min(13,P.sp*1.05+(d>10?2.5:.4))));if(P.crouch&&d<30)a.w={crouch:1}}else{a.tsp=0;a.w={crouch:P.crouch?1:0,lie:!P.crouch&&P.idle>7?1:0};a.tyaw=P.crouch?P.yaw:a.tyaw}return}
  if(a.role=='mother'&&live&&P.sc<.75&&G.age<2.2){// الأم تتابع شبلها
    const lead=G.lead;if(lead){const e=Math.hypot(lead.x-a.x,lead.z-a.z);if(d>16){a.tsp=0;a.tyaw=dirTo(a,P);a.look=P}else if(e>4)steer(a,lead.x,lead.z,3.1);else a.tsp=0;return}if(d>22){steer(a,P.x,P.z,d>40?8:3);return}}
  const hx=r.x-r.sx*(r.L*.62)+Math.sin(a.id*1.9)*8,hz=r.z-r.sz*(r.L*.62)+Math.cos(a.id*1.9)*8,e=Math.hypot(hx-a.x,hz-a.z);if(e>3.5&&!(a.rs>0)){steer(a,hx,hz,e>40?7:e>14?3.2:1.6)}else{a.tsp=0;a.rs=e>9?0:1;a.w={lie:a.id%4?1:0,sleep:(nightK<.5&&a.id%3==0)?1:0}}}
/* تحديث الكل */
function stepAll(dt){VIS=visib();for(const h of HD)herdStep(h,dt);packStep(dt);G.carc=null;let bc=170;for(const c of A)if(c.dead&&c.meat>2&&c!==P){const d=P?d2(c,P):0;if(d<bc){bc=d;G.carc=c}}
  for(let i=A.length-1;i>=0;i--){const a=A[i];if(!a||a.gone)continue;if(a===P)continue;const d=P?d2(a,P):0;let s=dt;if(d>150){a.acu=(a.acu||0)+dt;if((a.fr+i)%6){a.fr++;continue}s=Math.min(a.acu,.4);a.acu=0;a.fr++}
    if(a.dead){a.dt0+=s;if(a.meat<=1&&!a.rot){a.rot=1;a.dt0=0}if((a.rot&&a.dt0>22||a.dt0>240)&&d>14||a.rot&&a.dt0>60){if(a.role=='hyena'){}gone(a);continue}const g=Math.max(hAt(a.x,a.z),-.45);a.y=damp(a.y,g,8,s);a.sp=0;sync(a,s);continue}
    if(a.fly)flyAI(a,s);else if(a.st!='held'){a.herd?herdAI(a,s):a.role=='hyena'?hyAI(a,s):a.role=='croc'?crocAI(a,s):a.k=='cheetah'||a.k=='leopard'?catAI(a,s):a.role=='jackal'?jackAI(a,s):lionAI(a,s);if(!a.gone)moveA(a,s)}if(!a.gone)sync(a,s)}
  // تباعد
  const N=[];for(const a of A)if(a.b&&!a.dead&&!a.fly&&a.st!='held'&&(!P||d2(a,P)<70))N.push(a);for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const a=N[i],b=N[j],dx=b.x-a.x,dz=b.z-a.z,m=(a.R+b.R)*.92;if(Math.abs(dx)>m||Math.abs(dz)>m)continue;const d=Math.hypot(dx,dz);if(d>=m||d<1e-3)continue;if(P&&(P.cl||P.lunge>0)&&(a===P||b===P))continue;const q=(m-d)/d,wa=b.R/(a.R+b.R);const mv=(o,x,z)=>{const nx=o.x+x,nz=o.z+z;if(hAt(nx,nz)-o.y<.5){o.x=nx;o.z=nz}};mv(a,-dx*q*wa,-dz*q*wa);mv(b,dx*q*(1-wa),dz*q*(1-wa))}}
