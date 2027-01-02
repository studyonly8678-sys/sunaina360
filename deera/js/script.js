// The story runner: people speak in turn, goals and markers, companions, chases, failing and trying again from the last point.
import{Car}from'./vehicle.js';
import{stepBoat}from'./craft.js';
import{route,onRoute,speedOf}from'./nav.js';
import{wrap,clamp}from'./camera.js';
import{lanesOf}from'./roads.js';
const R=Math.random,gr={},GOLD='#f7c948';
export class Halt extends Error{constructor(kind,why=''){super(kind);this.kind=kind;this.why=why}}
/** how far a line gets before a car stands in its way, 0..1 */
export function carRay(g,x0,y0,z0,x1,y1,z1){let b=1;const l=Math.hypot(x1-x0,z1-z0);for(const c of g.traffic.cars){if(c.t.air)continue;const r=c.rad+l;if((c.x-x0)**2+(c.z-z0)**2>r*r)continue;const[u0,w0]=c.local(x0,z0),[u1,w1]=c.local(x1,z1);let lo=0,hi=1;for(const[a,d,h]of[[u0,u1-u0,c.t.L/2+.1],[w0,w1-w0,c.t.W/2+.1],[y0-c.y-c.t.H/2,y1-y0,c.t.H/2+.06]]){if(Math.abs(d)<1e-6){if(Math.abs(a)>h){lo=2;break}continue}const p=(-h-a)/d,q=(h-a)/d;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))}if(lo<hi&&lo<b)b=lo}return b}
/** one step of somebody walking towards a point: walls, ground and feet included. Gives the distance that is left */
export function walk(g,q,tx,tz,s,dt,stop=.4){const P=g.phys,dx=tx-q.x,dz=tz-q.z,d=Math.hypot(dx,dz),v=d>stop?s:0,a=1-Math.exp(-7*dt);q.vx+=(dx/(d||1)*v-q.vx)*a;q.vz+=(dz/(d||1)*v-q.vz)*a;q.x+=q.vx*dt;q.z+=q.vz*dt;const w=q.walls(P);if(w&&v){q.x+=-w.nz*dt*2.2*(q.wd0||1);q.z+=w.nx*dt*2.2*(q.wd0||1);q.st0=(q.st0||0)+dt;if(q.st0>1.6){q.st0=0;q.wd0=-(q.wd0||1)}}if(!q.room&&g.traffic&&!P.room)g.traffic.block(q,false);
  const o=P.ground(q.x,q.z,q.y+.6,gr);q.y+=clamp(o.h-q.y,-dt*7,dt*6);if(Math.abs(o.h-q.y)>2)q.y=o.h;q.gy=o.h;const k=q.speed;if(k>.3){q.h=wrap(q.h+wrap(Math.atan2(q.vz,q.vx)-q.h)*Math.min(1,dt*8));if(q.anim!=='gait')q.play('gait',.18);q.gait(dt,k)}return d}
const turn=(q,x,z,dt,k=7)=>{q.h=wrap(q.h+wrap(Math.atan2(z-q.z,x-q.x)-q.h)*Math.min(1,dt*k))};
/** the next point of the way from (x,z) to (tx,tz) round a standing car */
export function round(c,x,z,tx,tz){const co=Math.cos(c.yaw),si=Math.sin(c.yaw),A=c.t.L/2+.34,B=c.t.W/2+.34,L=(a,b)=>[(a-c.x)*co+(b-c.z)*si,-(a-c.x)*si+(b-c.z)*co],p=L(x,z),t=L(tx,tz),cut=(u,v,e=0)=>{let a=0,b=1;for(const[i,m]of[[0,A-e],[1,B-e]]){const d=v[i]-u[i];if(Math.abs(d)<1e-6){if(Math.abs(u[i])>=m)return false;continue}let k=(-m-u[i])/d,l=(m-u[i])/d;if(k>l)[k,l]=[l,k];a=Math.max(a,k);b=Math.min(b,l);if(a>=b)return false}return b-a>.02};
  if(!cut(p,t,.14))return[tx,tz];const d=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1]),K=[[1,1],[1,-1],[-1,-1],[-1,1]].map(q=>[q[0]*(A+.16),q[1]*(B+.16)]);let b=null,bd=1e9;for(const u of K){if(cut(p,u,.14))continue;const s=d(p,u);if(!cut(u,t)){if(s+d(u,t)<bd){bd=s+d(u,t);b=u}}else for(const v of K)if(v!==u&&!cut(u,v)&&!cut(v,t)){const l=s+d(u,v)+d(v,t);if(l<bd){bd=l;b=u}}}
  return b?[c.x+b[0]*co-b[1]*si,c.z+b[0]*si+b[1]*co]:[tx,tz]}
/** stays beside the player, gets into the car with him and out of it again */
export function follow(g,o={}){return(q,dt)=>{const p=g.player,c=p.car,gap=o.d||1.55;
  if(q.inCar){if(c===q.inCar){q.x=c.x;q.z=c.z;q.y=c.y;q.vx=q.vz=0;q.hide=true;return}const k=q.inCar,s=(k.t.W/2+.6),x=k.x-Math.sin(k.yaw)*s,z=k.z+Math.cos(k.yaw)*s;q.inCar=null;q.hide=false;q.x=x;q.z=z;q.y=g.phys.ground(x,z,k.y+.8,gr).h;q.h=k.yaw;return}
  if(c&&!c.t.sea&&!c.t.air){const s=c.t.W/2+.5,co=Math.cos(c.yaw),si=Math.sin(c.yaw),x=c.x+co*.2-si*s,z=c.z+si*.2+co*s,d=Math.hypot(q.x-x,q.z-z);q.wt=(q.wt||0)+dt;if(c.speed<2.5&&(d<1.1||d<5.5&&q.wt>3.2)||d>30&&!g.seen(q.x,q.z)){q.inCar=c;q.wt=0;q.hide=true;g.sfx('cardoor',.6,0,c.x,c.z);return}{const[a,b]=round(c,q.x,q.z,x,z);walk(g,q,a,b,d>5?5.6:3.4,dt,.2)}return}
  const d=Math.hypot(p.x-q.x,p.z-q.z);if(d>26&&!g.seen(q.x,q.z)){const a=p.h+Math.PI+(R()-.5);q.x=p.x+Math.cos(a)*6;q.z=p.z+Math.sin(a)*6;q.y=p.y}
  const a=p.h+(o.side||1)*1.9,tx=p.x+Math.cos(a)*gap*.75,tz=p.z+Math.sin(a)*gap*.75,e=Math.hypot(tx-q.x,tz-q.z);if(d<gap&&p.speed<.6||e<.35&&p.speed<.3){q.vx*=.7;q.vz*=.7;turn(q,p.x,p.z,dt,3);q.play(o.idle||'idle',.25);const h=g.phys.ground(q.x,q.z,q.y+.6,gr).h;q.y+=clamp(h-q.y,-dt*7,dt*6);q.gy=q.y;return}walk(g,q,tx,tz,d>7?6.2:Math.max(1.5,Math.min(6,p.speed*1.06+e*.8)),dt,.25)}}
// =================================================================================================
/** drives a car along the streets: friends, thieves, convoys and racers */
export class Driver{
  /** o: v top speed (m/s), free: any direction of a street, calm: waits behind others, rub: [near,far] keeps the distance to the player */
  constructor(g,c,o={}){this.g=g;this.c=c;this.o=o;this.inp={gas:0,brake:0,steer:0,hand:1};this.i=0;this.st=0;this.t=R()*.05;this.R=null;this.done=false;this.k=1;c.pilot=this;c.ai=null;c.keep=true;c.asleep=false;c.parked=false;c.locked=true;c.anchor=false;c.ghosty=0}
  to(x,z){const c=this.c;this.R=route(this.g.phys,c.x,c.z,x,z,{free:this.o.free!==false,r:300});this.i=0;this.end=[x,z];this.done=!this.R;return this}
  path(pts,loop){let l=0;for(let i=1;i<pts.length;i++)l+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);this.R={pts,len:l};this.loop=loop;this.i=0;this.done=false;return this}
  stop(){this.R=null;return this}
  /** nobody can see the car: out of the picture or behind a wall */
  hid(){const g=this.g,c=this.c,p=g.cam.c.position;return!g.seen(c.x,c.z)||g.phys.ray(p.x,p.y,p.z,c.x,c.y+1.5,c.z)<.96}
  /** the path lies on the middle line: stay on the right half of a two-way street, and stop at its edge */
  keep(A,q,L,dt){const c=this.c,G=this.g.world.G,e=c.edge;let u=0;if(e>=0){const n=lanesOf(G,e),r=G.hw[e]-c.t.W/2-.35;u=!this.loop&&q.left<(this.o.near||7)+26?r:G.oneway[e]?0:Math.min(r,this.g.traffic.laneU(e,this.o.legal?n-1:0))*(c.t.big&&n<2?.3:1)}const w=this.u??u;this.u=w+clamp(u-w,-dt*2.4,dt*2.4);const B=this.at(q,L+2.5),dx=B[0]-A[0],dz=B[1]-A[1],l=Math.hypot(dx,dz);if(l>.5){A[0]-=dz/l*this.u;A[1]+=dx/l*this.u}}
  /** a point L metres further along the path */
  at(o,L){const p=this.R.pts;let k=o.i+1,x=o.x,z=o.z,n=0;for(;;){if(k>=p.length){if(this.loop&&n++<2)k=0;else return[x,z,0]}const q=p[k],l=Math.hypot(q[0]-x,q[1]-z);if(l>=L)return[x+(q[0]-x)/l*L,z+(q[1]-z)/l*L,1];L-=l;x=q[0];z=q[1];k++}}
  think(dt){const g=this.g,c=this.c,I=this.inp,o=this.o,sp=c.fwd??c.speed;if(!this.R||this.hold){I.gas=0;I.steer=0;I.brake=c.speed>1?.8:0;I.hand=c.speed<1.5?1:0;return}
    // a long vehicle follows the way with its front axle, or it would cut the corners
    const fr=o.side?c.t.xf||1.4:0,fx=c.x+Math.cos(c.yaw)*fr,fz=c.z+Math.sin(c.yaw)*fr;let q=onRoute(this.R,fx,fz,this.i);if(this.loop&&q.i>=this.R.pts.length-2&&q.left<6){this.i=0;this.lap=(this.lap||0)+1;q=onRoute(this.R,c.x,c.z,0)}this.i=q.i;this.left=q.left;if(!this.loop&&q.left<(o.near||7)){this.done=true;this.R=null;return}
    const LA=o.side?5.2+Math.max(0,sp)*.40:5.5+Math.max(0,sp)*.46,A=this.at(q,LA);if(o.side)this.keep(A,q,LA,dt);const a=wrap(Math.atan2(A[1]-fz,A[0]-fx)-c.yaw);
    // how sharp the road bends ahead decides the speed
    let v=o.v||22;if(o.side&&!this.loop)v=Math.min(v,Math.sqrt(2*2.9*Math.max(0,q.left-(o.near||7)))+1.2);const e=c.edge,G=g.world.G;if(o.legal&&e>=0)v=Math.min(v,speedOf(G,e));let P0=[q.x,q.z],h0=c.yaw,far=0;for(const L of[7,15,25,37,52,72]){const B=this.at(q,L),h=Math.atan2(B[1]-P0[1],B[0]-P0[0]),d=Math.abs(wrap(h-h0)),s=L-far;if(d>.09){const r=s/d,m=Math.sqrt((o.grip||5.4)*r);v=Math.min(v,Math.sqrt(m*m+2*4.4*Math.max(0,far-2)))}if(!B[2]&&!this.loop){v=Math.min(v,Math.sqrt(2*3*Math.max(.5,L-far+far))+2);break}h0=h;P0=B;far=L}
    if(o.rub){const d=g.dist(c.x,c.z),[n,f]=o.rub;v*=d>f?clamp(1-(d-f)/f*.9,.16,1):d<n?1.22:1}v*=this.k;
    // others on the road
    let av=0,bl=99;const co=Math.cos(c.yaw),si=Math.sin(c.yaw),look=7+sp*(o.calm?1.5:1.05);for(const b of g.traffic.cars){if(b===c||o.mad&&b===g.player.car)continue;const dx=b.x-c.x,dz=b.z-c.z;if(dx*dx+dz*dz>look*look*1.3)continue;const f=dx*co+dz*si,w=-dx*si+dz*co,W=(b.t.W+c.t.W)/2+.35;if(f<0||f>look+b.t.L/2||Math.abs(w)>W+.5)continue;const rel=sp-(b.vx*co+b.vz*si);if(rel<.4&&!o.calm)continue;if(o.calm){bl=Math.min(bl,f-(b.t.L+c.t.L)/2)}else{const s=w>0?-1:1;av+=s*clamp(1.5-f/look,.2,1)*.7;if(f<look*.55)v=Math.min(v,Math.max(5,b.speed+5))}}
    if(o.calm&&bl<40)v=Math.min(v,Math.max(0,(bl-2.4)*.75));const pl=g.player;if(o.calm&&!pl.car){const dx=pl.x-c.x,dz=pl.z-c.z,f=dx*co+dz*si,w=-dx*si+dz*co;if(f>0&&f<look&&Math.abs(w)<c.t.W/2+.7)v=Math.min(v,Math.max(0,(f-c.t.L/2-2)*.8))}
    // stuck: back out; far away and unseen: put back on the road
    if(v>2&&c.speed<1.7)this.st+=dt;else this.st=Math.max(0,this.st-dt*2);if(this.st>1.7){this.st=0;this.rev=c.t.big?2.3:1.25;this.tries=(this.tries||0)+1}if(this.rev>0){this.rev-=dt;I.gas=0;I.brake=1;I.hand=0;I.steer=-Math.sign(a)*.9;if(this.tries>(o.side?1:2)&&g.dist(c.x,c.z)>40&&(o.side?this.hid():!g.seen(c.x,c.z)))this.jump(q,12);return}if(c.speed>7)this.tries=0;
    if(q.d>26&&!g.seen(c.x,c.z)&&g.dist(c.x,c.z)>60)this.jump(q,4);
    I.steer=clamp(a*2.0+av,-1,1);const t=Math.abs(a);if(t>1.2)v=Math.min(v,6);I.gas=sp<v?clamp((v-sp)*.6,.25,1):0;I.brake=sp>v+1.2?clamp((sp-v)*.25,.2,1):0;I.hand=t>1.3&&sp>8?1:0;
    if(sp>5&&(this.pt=(this.pt||0)-dt)<=0){this.pt=.12;const f=(b,L)=>g.phys.ray(c.x,c.y+.8,c.z,c.x+Math.cos(c.yaw+b)*L,c.y+.8,c.z+Math.sin(c.yaw+b)*L)*L,L=5+sp*.6,m=f(0,L);this.av=0;if(m<L*.9){const l=f(-.38,L),r=f(.38,L);this.av=(o.side&&t>.22?Math.sign(a):r>l?1:-1)*clamp(1.3-m/L,.2,.9);if(m<sp*.4)I.brake=1}}else if(sp<4)this.av=0;if(this.av)I.steer=clamp(I.steer+this.av,-1,1)}
  jump(q,L){const c=this.c,A=this.at(q,L),B=this.at(q,L+4);c.x=A[0];c.z=A[1];c.yaw=Math.atan2(B[1]-A[1],B[0]-A[0]);c.vx=Math.cos(c.yaw)*8;c.vz=Math.sin(c.yaw)*8;c.y=this.g.world.T.h(c.x,c.z)+.5;c.place(this.g.phys);c.r=0;this.tries=0;this.rev=0}
  step(h){const c=this.c;if(c.hp<=0&&!this.o.tough){this.inp.gas=0;this.dead=1}c.asleep=false;if(c.t.sea)stepBoat(c,h,this.inp,this.g.phys,this.g.time);else c.step(h,this.inp,this.g.phys);for(const q of c.hits)if(q[0]>4)this.g.sfx('crash',clamp(q[0]/16,.1,.7),q[0],q[1],q[2]);c.hits.length=0}
}
// =================================================================================================
export class Scene{
  constructor(g,M){this.g=g;this.M=M;this.d={};this.W=[];this.P=[];this.C=[];this.T=[];this.D=[];this.E=new Set();this.A=new Set();this.mk=[];this.bl=[];this.dead=null;this.cin=false;this.i=0}
  get S(){return this.g.S}
  get p(){return this.g.player}
  ok(){if(this.dead)throw this.dead}
  // ------------------------------------------------------------------ time
  /** wait for something. o: time (seconds to do it), fail (what is said when the time is over), max (go on after so long), label */
  until(fn,o={}){this.ok();return new Promise((yes,no)=>this.W.push({fn,yes,no,o,el:0}))}
  wait(t){return this.until(()=>false,{max:t})}
  /** called every frame until the function that is given back is called, or the step is over */
  each(f){this.E.add(f);return()=>this.E.delete(f)}
  /** the same for the whole chapter: smoke, a load on a car, a rope */
  always(f){this.A.add(f);return()=>this.A.delete(f)}
  tick(dt){for(const d of this.D)if((d.t-=dt)<=0){d.think(.04);d.t=.04}for(const L of[this.A,this.E])for(const f of[...L]){try{f(dt)}catch(e){if(e instanceof Halt)return;console.error(e);L.delete(f)}}let tl=null;
    for(let i=0;i<this.W.length;i++){const w=this.W[i];w.el+=dt;let r=false;try{r=w.fn(dt)}catch(e){this.W.splice(i--,1);w.no(e);continue}if(r){this.W.splice(i--,1);w.yes(r);continue}if(w.o.max!==undefined&&w.el>=w.o.max){this.W.splice(i--,1);w.yes(false);continue}if(w.o.time!==undefined){if(!w.o.quiet)tl=[w.o.time-w.el,w.o.label];if(w.el>=w.o.time){this.W.splice(i--,1);if(w.o.fail){this.g.story.halt('fail',w.o.fail);return}w.yes(false)}}}
    if(tl){this.g.ui.timer(tl[0],tl[1]);this.tl=1}else if(this.tl){this.g.ui.timer(null);this.tl=0}}
  fail(why){this.g.story.halt('fail',why);throw this.dead}
  // ------------------------------------------------------------------ speech
  name(w){return typeof w==='string'?w:w===this.p?'جاسم':w.tname||w.name||''}
  /** somebody says a line; the player may go on with a button */
  async say(who,text,o={}){this.ok();const g=this.g,p=g.player,me=who===p||who==='جاسم',q=typeof who==='string'?(me?p:null):who,n=this.name(who);let back=null;if(q&&q!==p&&q.st==='idle'&&!q.ctl&&(q.act==='idle'||!q.act)){back=q.act;q.act=o.act||'talk'}if(q===p&&!p.car&&p.state==='foot'&&!p.act&&!p.emote){p.emote=o.act||'talk'}
    const V=g.voice,h=V&&V.say(q||n,text,{scene:1});if(!h&&!(V&&V.n)&&o.v!==-1)g.sfx('voice',.55,o.v??(q&&q!==p&&(q.grp==='F'||q.grp==='K')?2:me?1:0));g.ui.sub(n,text,me?'#8fd3ff':o.c||'#f0b84a',this.cin);g.input.now.clear();const T=o.t||clamp(1.15+text.length*.064,1.8,7.5),i=g.input;let w=0,e=0;try{await this.until(dt=>{if(i.take('skip')||(this.cin&&(i.take('use')||i.take('jump')||i.take('talk'))))return true;w+=dt;/* as long as the voice speaks, and a breath after it */if(h&&h.s){e+=dt;return e>=Math.max(h.sec+.28,Math.min(o.t||0,h.sec+1.3))}return w>=T+(h&&!h.dead?1.2:0)})}finally{h&&h.stop()}g.ui.sub();if(back!==null&&!q.dead)q.act=back;if(q===p&&p.emote===(o.act||'talk'))p.emote=null}
  /** a conversation with cuts between the speakers: [[who, line, options], …] */
  async talk(L,o={}){const W=[...new Set(L.map(l=>l[0]).filter(w=>typeof w!=='string'))];const p=this.p;if(!W.includes(p)&&W.length<2)W.push(p);await this.cine(true);for(const w of W)if(w!==p&&w.st&&w.st!=='seat'&&!w.car)this.face(w,W.find(v=>v!==w)||p);if(!p.car&&!p.act){const t=W.find(w=>w!==p);if(t)p.h=Math.atan2(t.z-p.z,t.x-p.x)}
    for(const[who,text,q={}]of L){const w=typeof who==='string'?null:who;if(q.do)q.do(this);if(q.cam)g_cut(this.g,q.cam);else if(w)this.shot(w,q.to||W.find(v=>v!==w)||p,q);await this.say(who,text,q)}if(!o.stay)await this.cine(false)}
  async cine(on){const g=this.g;if(on===this.cin)return;this.cin=on;g.cut=on;g.input.on=!on&&!g.paused;g.ui.cine(on);if(on){g.player.vx=g.player.vz=0}else{g.cam.cut(null);g.cam.snap(g.player.car?g.player.car.yaw:g.player.h)}this.ok()}
  /** the camera looks at a from beside b */
  shot(a,b,o={}){const P=this.g.phys,ha=/floor|julus|dua/.test(a.anim)?.92:a.anim==='sit'||a.anim==='sip'?1.18:1.5*(a.look?.scale||1),ay=a.y+(a.car?1.25:ha),dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;if(a===b||d>9){const h=a.h+(o.side||.5);return this.cam({x:a.x+Math.cos(h)*2.3,y:ay+.12,z:a.z+Math.sin(h)*2.3,tx:a.x,ty:ay-.05,tz:a.z,fov:o.fov||38,move:[.03,0,.03]})}
    const L=clamp(d+.45,1.5,2.7),A=this.p===a?-1:1;let best=null;for(const s of[A,-A])for(const l of[L,L*.75,1.25])for(const w of[.62,.95,.35]){const x=a.x+ux*l-uz*s*w,z=a.z+uz*l+ux*s*w;let f=P.ray(a.x,ay,a.z,x,ay+.1,z);if(!a.car&&!a.room&&f>.3)f=Math.min(f,carRay(this.g,a.x,ay,a.z,x,ay+.1,z));for(const o of this.P)if(o!==a&&o!==b&&!o.hide&&f>.3){const ex=x-a.x,ez=z-a.z,m=ex*ex+ez*ez||1,t=((o.x-a.x)*ex+(o.z-a.z)*ez)/m;if(t>.1&&t<1.15&&Math.hypot(a.x+ex*t-o.x,a.z+ez*t-o.z)<.34)f*=.55}if(b!==a&&Math.hypot(x-b.x,z-b.z)<.42)f*=.6;if(!best||f>best.f+.02)best={f,x,z};if(f>=.999)break}this.cam({x:best.x,y:ay+.10,z:best.z,tx:a.x-uz*A*.10,ty:ay-.06,tz:a.z+ux*A*.10,fov:o.fov||40,move:[-uz*.02,0,ux*.02]})}
  cam(s){g_cut(this.g,s)}
  async fade(k,s=.45){await this.g.ui.fade(k,s);this.ok()}
  /** dark, change something, light again */
  async dark(f,o={}){const g=this.g,c=g.cut;g.cut=true;g.input.on=false;await g.ui.fade(1,o.a||.45);this.ok();g.ui.e.over.querySelectorAll('.card,.shot').forEach(x=>x.remove());await f();if(!o.stay){g.cut=c;g.input.on=!c&&!g.paused}await g.ui.fade(0,o.b||.6);this.ok()}
  async choice(title,items,o={}){this.ok();const i=await this.g.ui.menu({title,sub:o.sub||'',lock:1,items:items.map(q=>typeof q==='string'?{t:q,i:'chat'}:q)});this.ok();return i}
  goal(t,s){this.g.ui.goal(t,s)}
  hint(t,s){this.g.ui.hint(t,s)}
  // ------------------------------------------------------------------ people and cars
  /** o: name, look, act, st, and anything else a person carries */
  npc(kind,x,z,h,o={}){const{name,act,...e}=o,q=this.g.peds.make(kind,x,z,h,{keep:true,st:'idle',tm:1e9,...e});q.act=act||'idle';q.tname=name;q.tx=x;q.tz=z;q.fixed=e.fixed??'safe';q.play(q.act);this.P.push(q);return q}
  car(type,x,z,yaw,o={}){const g=this.g,{y,...e}=o,c=new Car(type,x,z,yaw,{dirt:.05,...e,y:(y??g.world.T.h(x,z))+.4});c.place(g.phys);Object.assign(c,{keep:true,fuel:1,free:o.free??true,nick:o.nick,locked:!!o.locked});g.traffic.cars.push(c);this.C.push(c);return c}
  thing(fn,x,y,z,yaw,o){const q=this.g.things.put(fn,x,y,z,yaw,{room:null,...o});this.T.push(q);return q}
  face(a,b){a.h=Math.atan2(b.z-a.z,b.x-a.x)}
  /** he comes along */
  pal(q,o){q.ctl=follow(this.g,o);q.st='idle';return q}
  stay(q,act='idle'){q.ctl=null;q.act=act;q.st='idle';q.tx=q.x;q.tz=q.z;q.vx=q.vz=0;if(q.inCar){q.inCar=null;q.hide=false}return q}
  /** walks to a point; the promise is kept on arrival */
  walk(q,x,z,o={}){q.ctl=(b,dt)=>{b.left=walk(this.g,b,x,z,o.v||1.5,dt,.3);if(b.left<=.35){b.ctl=null;b.act=o.act||'idle';if(o.h!==undefined)b.h=o.h;b.play(b.act,.3)}};return this.until(()=>q.dead||!q.ctl,{max:o.max||30}).then(r=>{if(!r&&!q.dead){q.ctl=null;q.x=x;q.z=z}return r})}
  drive(c,o){const d=new Driver(this.g,c,o);this.D=this.D.filter(q=>q.c!==c);this.D.push(d);return d}
  park(c){this.D=this.D.filter(q=>q.c!==c);c.pilot=null;c.locked=false;c.vx=c.vz=0}
  remove(q){const g=this.g;if(q.look){g.peds.remove(q);this.P=this.P.filter(o=>o!==q)}else if(q.kill){q.kill();this.T=this.T.filter(o=>o!==q)}else{g.traffic.remove(q);this.C=this.C.filter(o=>o!==q);this.D=this.D.filter(o=>o.c!==q)}}
  // ------------------------------------------------------------------ places
  mark(x,z,o={}){const m={x,y:o.y??this.g.world.T.h(x,z),z,r:o.r||1.5,h:o.h||1.6,c:o.c||GOLD,arrow:o.arrow??1,ah:o.ah,o:o.on};this.mk.push(m);this.g.fx.markers.push(m);return m}
  unmark(m){for(const L of[this.mk,this.g.fx.markers]){const i=L.indexOf(m);if(i>=0)L.splice(i,1)}}
  blip(b){this.bl.push(b);return b}
  unblip(b){this.bl=this.bl.filter(q=>q!==b)}
  /** go to a place. o: t goal text, s small text, r, car (true or a car) needed, foot, stop, with:[people], time, fail, h */
  async go(x,z,o={}){const g=this.g,p=g.player;this.ok();const r=o.r||(o.car?4.2:1.7),m=this.mark(x,z,{r:Math.max(1.1,r*(o.car?.72:.8)),y:o.y,h:o.mh,c:o.c});let lost=null;const show=()=>{g.ui.goal(o.t||'روح للعلامة',o.s);g.gps.set(x,z,o.label||'')};show();
    try{return await this.until(()=>{if(g.gps.t&&(g.gps.t.own||g.gps.t.x!==x)&&!lost)g.gps.set(x,z,o.label||'');const c=p.car,w=o.car===true?this.C.find(q=>!q.pilot&&q.hp>0)||g.last:o.car,need=o.car&&!(c&&(o.car===true||c===o.car));if(need!==!!lost){if(need&&w){lost=this.mark(w.x,w.z,{r:.9,y:w.y+w.t.H*.4,on:w});g.ui.goal('ارجع السيارة',o.t);g.gps.set(w.x,w.z)}else if(lost){this.unmark(lost);lost=null;show()}}if(lost){lost.x=w.x;lost.z=w.z;return false}
        if(o.foot&&c||p.room&&!o.room)return false;if(Math.hypot(p.x-x,p.z-z)>r+(c?1:.35))return false;if(o.y!==undefined&&Math.abs(p.y-o.y)>3)return false;if(o.stop!==false&&c&&c.speed>1.4&&(o.car||o.stop)){return false}if(o.with&&o.with.some(q=>!q.dead&&!q.inCar&&Math.hypot(q.x-p.x,q.z-p.z)>10))return false;if(o.if&&!o.if())return false;return true},o)}
    finally{this.unmark(m);lost&&this.unmark(lost);if(g.gps.t&&!g.gps.t.own)g.gps.clear();if(!o.keep)g.ui.goal('')}}
  /** get into a certain car */
  async ride(c,t='اركب السيارة',o={}){const g=this.g,p=g.player;if(p.car===c)return;const m=this.mark(c.x,c.z,{r:.9,y:c.y+c.t.H*.4});g.ui.goal(t,o.s);if(!o.quiet)g.gps.set(c.x,c.z);try{await this.until(()=>{m.x=c.x;m.z=c.z;return p.car===c},o)}finally{this.unmark(m);if(g.gps.t&&!g.gps.t.own)g.gps.clear();g.ui.goal('')}}
  /** walk up to somebody and speak */
  async meet(q,t,o={}){const g=this.g,p=g.player,m=this.mark(q.x,q.z,{r:.7,h:.4,y:q.y,arrow:1,ah:2.35});g.ui.goal(t,o.s);if(o.gps!==false)g.gps.set(q.x,q.z);let hit=0;const old=q.talk;q.talk=()=>{hit=1};try{await this.until(()=>{m.x=q.x;m.z=q.z;m.y=q.y;if(q.dead)return true;return!p.car&&(hit||o.auto!==false&&g.dist(q.x,q.z)<(o.r||1.9)&&p.state==='foot'&&!p.room===!q.room)},o)}finally{q.talk=old;this.unmark(m);if(g.gps.t&&!g.gps.t.own)g.gps.clear();g.ui.goal('')}}
  async place(x,z,h){await this.g.tele(x,z,h);this.ok()}
  // ------------------------------------------------------------------ the point to start again from
  snap(){const g=this.g,p=g.player,S=g.S,c=p.car,r=p.room;this.sv={x:r?r.sx:p.x,z:r?r.sz:p.z,h:p.h,car:c,room:p.room?p.room.def:null,hour:S.hour,money:S.money,bag:{...S.bag},d:{...this.d},P:this.P.map(o=>({o,v:{x:o.x,y:o.y,z:o.z,h:o.h,st:o.st,act:o.act,hide:o.hide,ctl:o.ctl,talk:o.talk,enemy:o.enemy,hp:o.hp,inCar:o.inCar,tm:o.tm,fixed:o.fixed},on:g.peds.l.includes(o)})),C:this.C.map(o=>({o,v:{x:o.x,y:o.y,z:o.z,yaw:o.yaw,hp:o.hp,dmg:o.dmg,locked:o.locked,free:o.free,nick:o.nick},on:g.traffic.cars.includes(o)})),T:[...this.T],A:new Set(this.A),kv:this.kv&&{...this.kv}}}
  /** everything back as it stood at the start of the step */
  async back(){const g=this.g,p=g.player,s=this.sv,S=g.S;await g.ui.fade(1,.45);this.rest();g.leaveAll();if(p.car)p.leave(true);p.state='foot';p.hp=100;p.air=1;p.dive=undefined;p.lock=0;p.hide=false;p.carry=null;p.weapon=0;g.police.clear();g.slow=1;S.hour=s.hour;S.money=s.money;S.bag={...s.bag};this.d={...s.d};this.A=new Set(s.A);
    for(const o of[...this.P])if(!s.P.some(q=>q.o===o))this.remove(o);for(const o of[...this.C])if(!s.C.some(q=>q.o===o))this.remove(o);for(const o of[...this.T])if(!s.T.includes(o))this.remove(o);await g.tele(s.x,s.z,s.h);
    for(const{o,v,on}of s.P){Object.assign(o,v);o.vx=o.vz=0;o.dead=!on;const i=g.peds.l.indexOf(o);if(on&&i<0)g.peds.l.push(o);if(!on&&i>=0)g.peds.l.splice(i,1);if(!this.P.includes(o))this.P.push(o);o.play(o.act||'idle')}for(const{o,v,on}of s.C){Object.assign(o,v);o.vx=o.vz=o.r=0;o.sunk=0;o.fuel=1;o.dry=0;o.pilot=null;o.driver=null;o.taken=false;const i=g.traffic.cars.indexOf(o);if(on&&i<0)g.traffic.cars.push(o);if(!on&&i>=0)g.traffic.cars.splice(i,1);if(!this.C.includes(o))this.C.push(o);o.y+=.3;o.place(g.phys)}
    if(s.car&&g.traffic.cars.includes(s.car)){if(s.car.hp<=0)s.car.hp=100;p.sit(s.car)}g.lastH=undefined;g.input.on=!g.paused;await g.ui.fade(0,.6)}
  /** end of a step or a failure: marks, texts and the camera go away */
  rest(){const g=this.g;for(const m of[...this.mk])this.unmark(m);this.bl.length=0;this.E.clear();this.W.length=0;for(const d of this.D){d.c.pilot=null}this.D=[];g.ui.sub();g.ui.goal('');g.ui.timer(null);g.ui.bar(null);g.gps.clear();g.games.stop();if(this.cin||g.cut){this.cin=false;g.cut=false;g.ui.cine(false);g.cam.cut(null)}g.player.emote=null;if(g.player.act&&g.player.act.free===0)g.player.act=null;g.noExit=null;g.police.quiet=false;for(const q of this.P)g.ui.tag(q)}
  close(){const g=this.g;this.rest();this.A.clear();for(const q of this.P){if(q.dead||q.stays)continue;q.ctl=null;q.hide&&!q.inCar&&(q.dead=true);if(q.inCar){g.peds.remove(q);continue}q.keep=false;q.fixed=null;q.enemy=null;q.talk=null;q.act='idle';q.st='idle';q.tm=2+R()*3;q.way=null;const n=g.phys.nearest(q.x,q.z,90,e=>g.world.G.cls[e]>=2&&g.world.G.cls[e]<=8);if(n&&!q.dead)q.way={e:n.e,dir:1,side:n.u>0?1:-1,s:n.s};if(q.dead)g.peds.remove(q)}for(const c of this.C){if(!c.owned){c.keep=false;c.mine=c===g.player.car||c.mine}c.pilot=null;c.locked=false}for(const t of this.T)t.kill();g.input.on=!g.paused;g.slow=1;g.audio.score(0);g.ui.fade(0,.3)}
}
const g_cut=(g,s)=>g.cam.cut(s&&{...s});
// =================================================================================================
export class Story{
  constructor(g){this.g=g;g.story=this;this.now=null;this.s=null;this.last=0}
  get busy(){return!!this.now}
  /** plays M={id,name,sub,steps:[async s=>…],tidy(s,r),end(s,r)}; gives 'done' or 'quit' */
  async start(M,data){const g=this.g;if(this.now)return'busy';if(g.save)g.save();this.now=M;const s=this.s=new Scene(g,M);if(data)Object.assign(s.d,data);let i=0,r='done';g.gps.clear();if(M.name&&!M.quiet)g.ui.banner(M.name,M.sub||'','gold',3);
    for(;;){s.dead=null;try{for(;i<M.steps.length;i++){s.i=i;s.snap();await M.steps[i](s);s.ok();for(const m of[...s.mk])s.unmark(m);s.E.clear();g.ui.goal('');g.ui.bar(null)}break}catch(e){if(!(e instanceof Halt)){console.error(e);r='error';break}if(e.kind==='quit'){r='quit';break}s.rest();g.audio.score(0);g.slow=1;if(e.kind==='fail'){g.input.on=false;g.audio.jingle(false);await g.ui.banner(M.failT||'ما ضبطت',e.why||'','dark',2.3);const k=await g.ui.menu({title:M.name||'نعيد؟',sub:e.why||'',lock:1,items:[{t:'حاول مرّة ثانية',s:'من آخر نقطة',i:'redo'},{t:'اتركها الحين',i:'x'}]});if(k!==0){r='quit';break}}try{await s.back()}catch(q){console.error(q);r='error';break}}}
    s.close();if(M.tidy)try{M.tidy(s,r)}catch(e){console.error(e)}if(M.end)try{await M.end(s,r)}catch(e){console.error(e)}this.now=null;this.s=null;this.last=g.time;if(g.save)g.save();return r}
  halt(kind,why){const s=this.s;if(!s||s.dead)return;s.dead=new Halt(kind,why);for(const w of s.W.splice(0))w.no(s.dead)}
  retry(){this.halt('retry')}
  quit(){this.halt('quit')}
  /** the game says that the player fainted or was caught; true when the story takes care of it */
  fail(why){const M=this.now;if(!M||!this.s)return false;if(M.job){this.halt('quit');return false}if(M.soft)return false;this.halt('fail',why==='faint'?M.faint||'طحت من التعب…':why==='busted'?M.busted||'مسكتك الشرطة':why);return true}
  // ------------------------------------------------------------------ hooks of the game
  update(dt){const s=this.s;if(s&&!s.dead)s.tick(dt)}
  step(h){const s=this.s;if(s)for(const d of s.D)d.step(h)}
  blips(){return this.s?this.s.bl:[]}
  prompt(){return this.s&&this.s.pr?this.s.pr():null}
  use(){return!!(this.s&&this.s.onUse&&this.s.onUse())}
  horn(){this.s&&this.s.onHorn&&this.s.onHorn()}
  punched(q){this.s&&this.s.onPunch&&this.s.onPunch(q)}
  struck(q,k){this.s&&this.s.onHit&&this.s.onHit(q,k)}
  slapped(q){this.s&&this.s.onSlap&&this.s.onSlap(q)}
  bumped(c,f){this.s&&this.s.onBump&&this.s.onBump(c,f)}
  photo(s){this.s&&this.s.onPhoto&&this.s.onPhoto(s)}
  mayRide(c){return this.s&&this.s.mayRide?this.s.mayRide(c):undefined}
}
