// Racing on the circuit: how far everybody is round the lap, the quick line, and a race against others.
import{clamp}from'./camera.js';
const hy=Math.hypot;
export class Lap{
  constructor(pts){this.p=pts;const n=this.n=pts.length;this.S=[0];for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];this.S.push(this.S[i]+hy(b[0]-a[0],b[1]-a[1]))}this.L=this.S[n]}
  seg(s){const S=this.S;let a=0,b=this.n;while(b-a>1){const m=(a+b)>>1;if(S[m]<=s)a=m;else b=m}return a}
  /** the place s metres after the start line, u metres to the right of the middle */
  at(s,u=0){const L=this.L;s=((s%L)+L)%L;const a=this.seg(s),p=this.p[a],q=this.p[(a+1)%this.n],l=this.S[a+1]-this.S[a]||1,t=(s-this.S[a])/l,dx=(q[0]-p[0])/l,dz=(q[1]-p[1])/l;return{x:p[0]+(q[0]-p[0])*t-dz*u,z:p[1]+(q[1]-p[1])*t+dx*u,h:Math.atan2(dz,dx)}}
  /** follows a runner {t: metres since the start line, d: metres beside the middle}. Only the road close to the last place counts, so nobody can cut across */
  find(o,x,z,ahead=130,back=45){const L=this.L,b=o.t-back,n=Math.floor(b/L);let a=this.seg(b-n*L),base=n*L,bd=1e9,bt=o.t,bu=0;for(let k=0;k<60;k++){if(a>=this.n){a=0;base+=L}const s0=base+this.S[a];if(s0>o.t+ahead)break;const p=this.p[a],q=this.p[(a+1)%this.n],dx=q[0]-p[0],dz=q[1]-p[1],l=dx*dx+dz*dz||1,t=clamp(((x-p[0])*dx+(z-p[1])*dz)/l,0,1),ex=x-p[0]-dx*t,ez=z-p[1]-dz*t,d=hy(ex,ez);if(d<bd){bd=d;bt=s0+t*Math.sqrt(l);bu=(dx*ez-dz*ex)/Math.sqrt(l)}a++}o.d=bd;o.u=bu;if(bd<34)o.t=bt;return o}
  /** the quick way round: sideways places u(s) that make the bends as wide as the road allows */
  line(w=5.4){if(this.ln)return this.ln;const M=Math.round(this.L/12),C=[],u=new Float32Array(M);for(let i=0;i<M;i++){const q=this.at(i/M*this.L);C.push([q.x,q.z,-Math.sin(q.h),Math.cos(q.h)])}const P=(i,k)=>C[i][k]+C[i][2+k]*u[i];for(let r=0;r<420;r++)for(let i=0;i<M;i++){const a=(i+M-1)%M,b=(i+1)%M,mx=(P(a,0)+P(b,0))/2-P(i,0),mz=(P(a,1)+P(b,1))/2-P(i,1);u[i]=clamp(u[i]+(mx*C[i][2]+mz*C[i][3])*.85,-w,w)}
    return this.ln=s=>{const f=((s/this.L%1)+1)%1*M,i=Math.floor(f)%M,t=f-Math.floor(f);return u[i]*(1-t)+u[(i+1)%M]*t}}
  /** points to drive along from s0 to s1, starting at u0 beside the middle. k: how well the line is kept */
  path(s0,s1,u0=0,k=1,off=0){const l=this.line(),P=[];for(let s=s0;s<=s1;s+=9){const e=clamp((s-s0)/130,0,1),q=this.at(s,u0*(1-e)+(l(s)*k+off)*e);P.push([q.x,q.z])}return P}
}
/** one race. o: lap, me (the player's car, on its place), L [{c,name,v,grip,k,off,boss}], laps, soft (0.. how much easier), say(place,name). Gives {place,time} or fails */
export async function race(s,o){const g=s.g,p=g.player,{lap,me}=o,END=(o.laps||1)*lap.L,ar=g.arNum,ME={c:me,t:0,me:1},all=[ME];
  const start=c=>{const r={t:-60,d:0};lap.find(r,c.x,c.z,90,120);return r.t};ME.t=start(me);for(const r of o.L){const t=start(r.c),D=s.drive(r.c,{v:r.v,grip:r.grip,tough:1});D.path(lap.path(t,END+260,r.u||0,r.k??1,r.off||0));D.hold=true;all.push({...r,D,t})}
  const place=()=>1+all.filter(r=>!r.me&&r.t>ME.t).length;let P=place(),el=0,hud=0,off=0,done=null,gate=1;const G=20,step=END/G,at=k=>lap.at(k*step),mk=s.mark(at(1).x,at(1).z,{r:6.4,h:1.2,ah:5.2});
  const tell=()=>{const l=Math.max(0,END-ME.t);if(ME.d>34)s.goal('ارجع الحلبة!','العلامة تدلّك');else s.goal(o.head||`المركز ${ar(P)} من ${ar(all.length)}`,'باقي '+(l>950?ar((l/1000).toFixed(1).replace('.','٫'))+' كم':ar(Math.round(l/50)*50)+' م'))};
  const back=()=>{const q=lap.at(ME.t+2,lap.line()(ME.t+2)*.5);me.x=q.x;me.z=q.z;me.yaw=q.h;me.vx=Math.cos(q.h)*9;me.vz=Math.sin(q.h)*9;me.r=0;me.y=g.phys.ground(q.x,q.z,60,{}).h+.4;me.place(g.phys);off=0;g.cam.snap(q.h);g.sfx('whoosh',.6)};
  s.pr=()=>off>2.4?[['use','رجّع السيارة للحلبة','redo']]:null;s.onUse=()=>{if(off>2.4)back();return true};
  return{go(){for(const r of all)if(r.D){r.D.hold=false}return s.until(dt=>{el+=dt;for(const r of all){lap.find(r,r.c.x,r.c.z);if(r.me)continue;const gap=r.t-ME.t,e=clamp((ME.t-END*.8)/(END*.2),0,1),hi=r.boss?1.12-.05*e:1.0,lo=(r.boss?.80:.70)-(o.soft||0)*.05-.05*e;r.D.k=clamp(1-(gap+(r.boss?-10:25))/(gap>0?620:420),lo,hi)*(1-(o.soft||0)*.035);if(!r.fin&&r.t>=END){r.fin=el;if(r.boss){done={place:0,boss:1};return true}}}
        off=ME.d>9&&me.speed<5||ME.d>26||Math.abs(me.fwd)<1.2&&el>4?off+dt:Math.max(0,off-dt*3);const q=place();if(q!==P){const up=q<P;P=q;hud=0;g.sfx(up?'coin':'click',.5);if(o.say)o.say(P,up)}while(gate<=G&&ME.t>=gate*step-7){gate++;if(gate<=G){const m=at(gate);mk.x=m.x;mk.z=m.z;mk.y=g.world.T.h(m.x,m.z)}g.sfx('tick',.5)}if(gate>G)mk.r=.01;
        if((hud-=dt)<=0){hud=.25;tell()}g.ui.timer(el,'الزمن');if(ME.t>=END){done={place:P,time:el};return true}return false}).finally(()=>{s.unmark(mk);s.pr=s.onUse=null;g.ui.timer(null)}).then(()=>done)},all,ME}}
