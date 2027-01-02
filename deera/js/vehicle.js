// Driving model: two-axle slip model with a friction circle, weight transfer, jumps, sand, and impulses for crashes.
import*as THREE from'../vendor/three.module.min.js';
import{TYPES,paintFor}from'./cars.js';
import{SURF}from'./physics.js';
const G=9.81,clamp=(v,a,b)=>v<a?a:v>b?b:v,E=new THREE.Euler(0,0,0,'YXZ'),gr=[{},{},{},{}];
// grip, rolling drag, softness for: dirt paved grass sand rock pond road deck roof track
const MU=[.80,1,.74,.60,.80,.55,1,1,.95,1.08],DRAG=[.28,.02,.6,1.5,.4,3,0,0,0,0];
/** the weather's share of the grip on paved ground */
export const env={grip:1};
let uid=1;
export class Car{
  constructor(type,x,z,yaw,o={}){this.id=uid++;this.type=type;this.t=TYPES[type];this.x=x;this.z=z;this.y=o.y??0;this.yaw=yaw;this.vx=this.vz=this.vy=this.r=0;this.pitch=this.roll=this.sp=this.sr=this.wp=this.wr=this.hv=this.wh=0;this.gp=this.gr=0;this.q=new THREE.Quaternion();this.steer=0;this.spin=0;this.sus=[0,0,0,0];this.state=0;this.dirt=o.dirt??Math.random()*.35;this.dmg=0;this.hp=100;this.seed=o.seed??Math.random();this.rgb=o.rgb||paintFor(type,this.seed*7.31%1);this.air=0;this.rpm=.2;this.gear=1;this.lamps=0;this.thr=0;this.brk=0;this.kind=6;this.gy=this.y;this.wet=0;this.hits=[];this.slip=0;this.L1=this.t.xf;this.L2=-this.t.xr||1;this.rad=Math.hypot(this.t.L,this.t.W)/2}
  get speed(){return Math.hypot(this.vx,this.vz)}
  get fwd(){return this.vx*Math.cos(this.yaw)+this.vz*Math.sin(this.yaw)}
  place(P){const o=P.ground(this.x,this.z,this.y+.5);if(this.t.sea&&o.wet>.4){this.y=this.t.big||this.type==='dhow'?0:-.05;this.gy=0;this.vy=0;this.pitch=.02;this.roll=0;E.set(0,-this.yaw,.02,'YXZ');this.q.setFromEuler(E);return this}this.y=this.gy=o.h;this.vy=0;this.pose(P,0);return this}
  /** one physics step; inp: {gas,brake,steer,hand} */
  step(dt,inp,P){
    const t=this.t,c=Math.cos(this.yaw),s=Math.sin(this.yaw),hw=t.tw;
    // four contact points
    let hf=0,hr=0,hl=0,hR=0,kinds=0,mu=0,drag=0,wet=0;for(let k=0;k<4;k++){const a=k<2?t.xf:t.xr,b=k&1?hw:-hw,o=P.ground(this.x+c*a-s*b,this.z+s*a+c*b,this.y+.35,gr[k]);if(k<2)hf+=o.h/2;else hr+=o.h/2;if(k&1)hR+=o.h/2;else hl+=o.h/2;const off=t.off;let m=MU[o.kind]*(o.kind===0||o.kind===2||o.kind===3?1:env.grip),d=DRAG[o.kind];if(o.kind===3||o.kind===0||o.kind===2||o.kind===4){m=m+(1-m)*off*.55;d*=1.25-off*.95}mu+=m/4;drag+=d/4;kinds=o.kind}
    this.kind=kinds;this.edge=gr[1].e;const gh=(hf+hr)/2,gp=Math.atan2(hf-hr,t.xf-t.xr),gl=Math.atan2(hR-hl,hw*2);
    let u=this.vx*c+this.vz*s,w=-this.vx*s+this.vz*c;const v=Math.hypot(u,w);
    // vertical
    const hvel=(gh-(this.pgh??gh))/dt;this.pgh=gh;this.vy-=G*dt;this.y+=this.vy*dt;let ground=false;
    if(this.y<=gh+.02){const imp=hvel-this.vy;if(this.air>.18&&imp>2.2){this.wh-=clamp(imp*.32,0,2.6);this.land=imp;if(imp>8)this.hurt((imp-8)*3.4)}this.y=gh;this.vy=clamp(hvel,-12,12);ground=true;if(hvel<-9)this.vy=-9;this.air=0}else{if(this.y<gh+.10&&v<9){this.y=gh;this.vy=clamp(hvel,-6,6);ground=true;this.air=0}else this.air+=dt}
    this.on=ground;
    if(ground){
      const sp=Math.abs(u),lim=.60/(1+Math.pow(sp/(15.5*t.s),1.55)*1.05)+.028,slipA=v>4?Math.atan2(w,sp):0;let target=inp.steer*lim*t.s;if(u>5)target+=clamp(slipA*.62,-.38,.38)*(1-Math.abs(inp.steer)*.35);
      this.steer+=clamp(target-this.steer,-dt*(3.6-Math.min(2,sp*.03)),dt*(3.6-Math.min(2,sp*.03)));const de=this.steer;
      const vm=t.v/3.6,hp=.55+.45*clamp(this.hp/60,0,1),Pw=t.p*hp*(this.boost||1),at=G*mu*.62;let ax=0,gas=this.dry?0:inp.gas,br=inp.brake;
      if(gas>0){if(u<-.6){br=Math.max(br,gas);gas=0}else ax+=gas*Math.min(at*(t.big?.52:1),Pw/Math.max(sp,3))}
      if(inp.brake>0&&u<.9){br=0;ax-=inp.brake*Math.min(at*.6,Pw*.45/Math.max(sp,3))*clamp(1-sp/11,0,1)}
      ax-=Math.sign(u)*Math.min(sp/dt,br*G*mu*.98+(inp.hand?G*mu*.42:0)+(gas||inp.brake?0:.55)+.10+drag*(1+sp*.06));ax-=u*sp*(Pw/(vm*vm*vm))*.93;
      ax-=G*Math.sin(gp);let ay=-G*Math.sin(gl);
      // tyres
      const N1=G*(this.L2/(this.L1+this.L2))-ax*.16,N2=G*(this.L1/(this.L1+this.L2))+ax*.16,g=t.g*mu,Bk=9,su=Math.sign(u)||1;
      if(sp>2.2){const a1=Math.atan2(w+this.r*this.L1,sp)-de*su,a2=Math.atan2(w-this.r*this.L2,sp);const use=clamp(Math.abs(gas*Math.min(at,Pw/Math.max(sp,3)))/(g*G*.95),0,.8),m2=g*N2*(inp.hand?.42:1.06)*Math.sqrt(1-use*use*.55),m1=g*N1*(br>.8?.86:1);
        const F1=-m1*Math.sin(1.38*Math.atan(Bk*a1)),F2=-m2*Math.sin(1.38*Math.atan(Bk*a2)),k=clamp((sp-2.2)/3,0,1),I=1.32*this.L1*this.L2+.25;
        const r1=this.r+dt*(this.L1*F1*Math.cos(de)-this.L2*F2)/I,w1=w+dt*(F1*Math.cos(de)+F2+ay),u1=u+dt*(ax-F1*Math.sin(de)*su*.35);const rk=u*Math.tan(de)/(this.L1+this.L2);
        this.r=rk+(r1-rk)*k;w=w1*k+w*(1-k)*Math.exp(-12*dt);u=u1;this.slip=Math.max(Math.abs(a2)-.10,Math.abs(a1)-.22,0)*Math.min(1,sp/8);this.lat=F1+F2}
      else{u+=ax*dt;if(gas===0&&inp.brake===0&&Math.abs(gp)<.12&&Math.abs(u)<.25)u=0;w*=Math.exp(-14*dt);if(Math.abs(gl)>.35)w+=ay*dt;const rk=u*Math.tan(de)/(this.L1+this.L2);this.r+=(rk-this.r)*Math.min(1,14*dt);this.slip=0;this.lat=0}
      const wheel=inp.hand&&sp>3?0:u;this.spin+=wheel/(t.wr||.3)*dt;if(gas>.8&&sp<5&&mu>.9&&t.p>110)this.slip=Math.max(this.slip,.25);
      this.ax=ax;this.thr=gas;this.brk=br;this.dirt=clamp(this.dirt+((kinds===3||kinds===0)&&sp>4?dt*.012:0),0,1);this.gp=gp;this.gl=gl;this.vx=u*c-w*s;this.vz=u*s+w*c}
    else{this.r*=Math.exp(-.25*dt);this.r+=inp.steer*dt*.9;this.slip=0;this.lat=0;this.ax=0;this.air+=0;this.gp+=((inp.gas-inp.brake)*.35-this.gp*.5+clamp(this.vy*.012,-.3,.1))*dt;this.gl*=Math.exp(-.6*dt);this.spin+=inp.gas*40*dt}
    this.yaw+=this.r*dt;this.x+=this.vx*dt;this.z+=this.vz*dt;
    // engine note
    const sp=Math.abs(u),R=[0,.16,.30,.46,.64,.84,1.1];let q=sp/(t.v/3.6);this.shift=Math.max(0,(this.shift||0)-dt);if(!this.shift){if(this.gear<6&&q>R[this.gear]*.96){this.gear++;this.shift=.35}else if(this.gear>1&&q<R[this.gear-1]*.72){this.gear--;this.shift=.2}}const tr=clamp(q/R[this.gear],0,1.05);this.rpm+=((ground?.18+.82*tr:.3+.7*inp.gas)-this.rpm+(inp.gas?.06:0))*Math.min(1,dt*(this.shift?5:10));
    this.solid(P);this.pose(P,dt)}
  /** crash against walls, trees and posts */
  solid(P){const t=this.t,R=t.W/2*.96,h=t.L/2-R,c=Math.cos(this.yaw),s=Math.sin(this.yaw),n=t.L>6?4:3;this.hits.length=0;
    for(let k=0;k<n;k++){const a=-h+2*h*k/(n-1),px=this.x+c*a,pz=this.z+s*a;P.touch(px,pz,R,this.y+.42,this.y+t.H*.85,(nx,nz,d,kind,top,it)=>{
        const ex=px-nx*(R-d)-this.x,ez=pz-nz*(R-d)-this.z,vn=(this.vx-this.r*ez)*nx+(this.vz+this.r*ex)*nz;
        if(kind===11&&-vn>5.5&&t.m>.6){P.fell&&P.fell(it,this);this.vx*=.90;this.vz*=.90;this.hurt(2.5);this.hits.push([-vn*.5,px,pz,kind]);return}
        this.x+=nx*d*.92;this.z+=nz*d*.92;if(vn<0){this.bump(ex,ez,nx,nz,vn,kind===3?.08:.18,.32,1e9);if(-vn>1.6)this.hits.push([-vn,px-nx*R,pz-nz*R,kind])}})}
    for(const q of this.hits)if(q[0]>4.5){this.dent(q[1],q[2],q[0]);this.hurt((q[0]-4.5)*(q[3]===11?.6:1.5))}}
  /** impulse at arm (ex,ez) along n; m2: the other mass */
  bump(ex,ez,nx,nz,vn,e,mu,m2,o){const m=this.t.m,I=m*(this.t.L*this.t.L+this.t.W*this.t.W)/12*1.15,a=ex*nz-ez*nx;let K=1/m+a*a/I;let b=0,I2=1;if(o){I2=m2*(o.t.L*o.t.L+o.t.W*o.t.W)/12*1.15;b=o.ex*nz-o.ez*nx;K+=1/m2+b*b/I2}
    const j=-(1+e)*vn/K,tx=-nz,tz=nx,vt=(this.vx-this.r*ez-(o?o.vx-o.r*o.ez:0))*tx+(this.vz+this.r*ex-(o?o.vz+o.r*o.ex:0))*tz,at=ex*tz-ez*tx,jt=clamp(-vt/(1/m+at*at/I+(o?1/m2:0)),-mu*j,mu*j),jx=nx*j+tx*jt,jz=nz*j+tz*jt;
    this.vx+=jx/m;this.vz+=jz/m;this.r=clamp(this.r+(ex*jz-ez*jx)/I,-6,6);this.wr+=clamp((-Math.sin(this.yaw)*jx+Math.cos(this.yaw)*jz)/m*.10,-1.2,1.2);this.wp+=clamp((Math.cos(this.yaw)*jx+Math.sin(this.yaw)*jz)/m*.05,-.8,.8);
    if(o){o.vx-=jx/m2;o.vz-=jz/m2;o.r=clamp(o.r-(o.ex*jz-o.ez*jx)/I2,-6,6);o.wr-=clamp((-Math.sin(o.yaw)*jx+Math.cos(o.yaw)*jz)/m2*.10,-1.2,1.2)}return j}
  /** remembers which side took the blow: front, back, left, right */
  dent(x,z,f){const t=this.t,d=clamp((f-2.6)*.056*(this.tough||1)/Math.sqrt(t.m/1.5),0,.6);if(d<=0)return;if(this.dmg<.02)this.dz=null;const Z=this.dz||(this.dz=[0,0,0,0]),[u,w]=this.local(x,z),a=u/(t.L/2),b=w/(t.W/2),add=(k,v)=>{Z[k]=Math.min(1,Z[k]+v)};if(Math.abs(a)>Math.abs(b)*.86){add(a>0?0:1,d);if(Math.abs(b)>.5)add(b<0?2:3,d*.3)}else{add(b<0?2:3,d);if(Math.abs(a)>.5)add(a>0?0:1,d*.35)}}
  hurt(d){if(this.t.god)return;this.hp=Math.max(0,this.hp-d*(this.tough||1));this.dmg=clamp(1-this.hp/100,0,1)}
  /** body attitude on its springs */
  pose(P,dt){if(dt){const k=this.t.big?34:58,d=this.t.big?5.5:7.4,tp=this.on?clamp((this.ax||0)*.0062,-.055,.055):0,tr=this.on?clamp((this.lat||0)*.0072,-.10,.10)*(this.t.H>1.8?1.5:1):0;
      this.wp+=((tp-this.sp)*k-this.wp*d)*dt;this.sp+=this.wp*dt;this.wr+=((tr-this.sr)*k-this.wr*d)*dt;this.sr+=this.wr*dt;this.sp=clamp(this.sp,-.22,.22);this.sr=clamp(this.sr,-.26,.26);this.wh+=(-this.hv*120-this.wh*13)*dt;this.hv=clamp(this.hv+this.wh*dt,-.16,.12);
      this.pitch+=(this.gp-this.pitch)*Math.min(1,dt*(this.on?16:6));this.roll+=((this.gl||0)-this.roll)*Math.min(1,dt*(this.on?16:6))}
    // yaw about -y because headings grow from +x to +z; nose up is +z rotation, right side down is +x rotation
    E.set(-this.roll-this.sr,-this.yaw,this.pitch+this.sp,'YXZ');this.q.setFromEuler(E);this.gy=this.on?this.y:Math.min(this.y,this.pgh??this.y);
    if(P&&this.t.wr)for(let k=0;k<4;k++){const lat=k&1?1:-1,lon=k<2?this.t.xf:this.t.xr;this.sus[k]=clamp(-(this.sp*lon)-this.sr*lat*this.t.tw-this.hv+(this.on?0:-.07),-.10,.11)}}
  /** box test in car space */
  local(x,z){const c=Math.cos(this.yaw),s=Math.sin(this.yaw),dx=x-this.x,dz=z-this.z;return[dx*c+dz*s,-dx*s+dz*c]}
}
/** crash between two cars; returns closing speed or 0 */
export function crash(a,b){const d2=(a.x-b.x)**2+(a.z-b.z)**2,R=a.rad+b.rad;if(d2>R*R||Math.abs(a.y-b.y)>2.2)return 0;let best=null;const C=o=>{const r=o.t.W/2*.98,h=o.t.L/2-r,n=o.t.L>6?5:3,c=Math.cos(o.yaw),s=Math.sin(o.yaw),l=[];for(let k=0;k<n;k++){const q=-h+2*h*k/(n-1);l.push([o.x+c*q,o.z+s*q,r])}return l},A=C(a),B=C(b);
  for(const p of A)for(const q of B){const dx=p[0]-q[0],dz=p[1]-q[1],d=Math.hypot(dx,dz),o=p[2]+q[2]-d;if(o>0&&(!best||o>best.o))best={o,nx:d>1e-3?dx/d:1,nz:d>1e-3?dz/d:0,p,q}}
  if(!best)return 0;const{o,nx,nz,p,q}=best,ma=a.t.m*(a.anchor?1e3:1),mb=b.t.m*(b.anchor?1e3:1),fa=mb/(ma+mb),cx=(p[0]-nx*p[2]+q[0]+nx*q[2])/2,cz=(p[1]-nz*p[2]+q[1]+nz*q[2])/2;a.x+=nx*o*fa;a.z+=nz*o*fa;b.x-=nx*o*(1-fa);b.z-=nz*o*(1-fa);
  const ex=cx-a.x,ez=cz-a.z;b.ex=cx-b.x;b.ez=cz-b.z;const vn=(a.vx-a.r*ez-b.vx+b.r*b.ez)*nx+(a.vz+a.r*ex-b.vz-b.r*b.ex)*nz;if(vn>=0)return 0;a.bump(ex,ez,nx,nz,vn,.16,.3,mb,b);const f=-vn;if(f>3){a.dent(cx,cz,f*Math.min(1.5,b.t.m/a.t.m+.35));b.dent(cx,cz,f*Math.min(1.5,a.t.m/b.t.m+.35));a.hurt((f-3)*1.5*Math.min(1.6,b.t.m/a.t.m+.3));b.hurt((f-3)*1.5*Math.min(1.6,a.t.m/b.t.m+.3))}a.hits.push([f,cx,cz,20]);return f}
export{SURF};
