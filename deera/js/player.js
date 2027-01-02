// The player on foot, in the water, in the air, over walls, and getting in and out of vehicles.
import{looks}from'./people.js';
import{wrap,clamp}from'./camera.js';
const RUN=6.6,JOG=4.1,WALK=1.75,gr={};
/** shared walking body: smooth velocity, wall sliding, ground following */
export class Body{
  constructor(x,z,h,look){this.x=x;this.z=z;this.y=0;this.h=h;this.vx=this.vz=this.vy=0;this.look=look;this.anim='idle';this.ph=0;this.k=0;this.w=1;this.from=null;this.on=true;this.gy=0;this.t=0;this.rad=.30}
  get speed(){return Math.hypot(this.vx,this.vz)}
  play(a,d=.18){if(a===this.anim)return;this.from=this.anim;this.anim=a;this.w=0;this.wd=d;this.t=0;if(a!=='gait'&&this.from!=='gait')this.ph=0}
  tick(dt){this.t+=dt;if(this.w<1)this.w=Math.min(1,this.w+dt/(this.wd||.2))}
  /** feet animation from the distance covered */
  gait(dt,s){const k=clamp((s-1.7)/3.6,0,1);this.k=this.k+(k-this.k)*Math.min(1,dt*8);this.ph+=s*dt/(.225+.19*this.k)}
  walls(P,step=.5){let c=null;for(let q=0;q<2;q++)P.touch(this.x,this.z,this.rad,this.y+step,this.y+1.6,(nx,nz,d,kind,top,it)=>{this.x+=nx*d;this.z+=nz*d;const v=this.vx*nx+this.vz*nz;if(v<0){this.vx-=nx*v;this.vz-=nz*v}c={nx,nz,kind,top,it}});return c}
}
export class Player extends Body{
  constructor(g,x,z,h){super(x,z,h,looks('thobe',.13,{a:'#fbfaf6',b:'#ffffff',skin:1,face:0,scale:1}));this.g=g;this.state='foot';this.car=null;this.hp=100;this.air=1;this.weapon=0;this.cool=0;this.stam=1;this.lock=0;this.peak=0;this.hide=false;this.combo=0;this.carry=null}
  get frozen(){return this.lock>0||this.state==='cut'}
  get eye(){return this.act&&this.act.eye||1.56}
  place(x,z,h,y){this.x=x;this.z=z;if(h!==undefined)this.h=h;this.vx=this.vz=this.vy=0;const o=this.g.phys.ground(x,z,y??this.g.world.T.h(x,z)+.6,gr);this.y=this.gy=o.h;this.state='foot';this.anim='idle';this.w=1;return this}
  update(dt){const g=this.g,P=g.phys,inp=g.input;this.cool=Math.max(0,this.cool-dt);this.lock=Math.max(0,this.lock-dt);this.hurtT=Math.max(0,(this.hurtT||0)-dt);
    if(this.hp<100&&this.hp>0&&g.time-(this.lastHurt||-9)>9)this.hp=Math.min(100,this.hp+dt*(g.police.stars?1:2.2));
    if(this.car){this.drive(dt);this.tick(dt);return}
    if(this.state==='enter'){this.entering(dt);this.tick(dt);return}
    if(this.state==='climb'){this.climbing(dt);this.tick(dt);return}
    if(this.state==='fall'){this.falling(dt);this.tick(dt);return}
    if(this.act){this.acting(dt);this.tick(dt);return}
    // wish direction relative to the camera
    let mx=inp.mx,my=inp.my;if(this.frozen||!inp.on)mx=my=0;const m=Math.min(1,Math.hypot(mx,my)),cy=Math.cos(g.cam.yaw),sy=Math.sin(g.cam.yaw);let wx=0,wz=0;if(m>.08){const l=Math.hypot(mx,my);wx=(cy*my-sy*mx)/l;wz=(sy*my+cy*mx)/l}
    const o=P.ground(this.x,this.z,this.y+.55,gr),deep=o.wet>1.05&&this.y<.2;
    if(this.state==='swim'||deep)this.swimming(dt,wx,wz,m,o);else this.walking(dt,wx,wz,m,o);
    this.tick(dt)}
  walking(dt,wx,wz,m,o){const g=this.g,P=g.phys,inp=g.input;this.state='foot';const aim=inp.is('aim')&&this.weapon>0,run=inp.is('run')&&this.stam>.02&&!this.carry&&m>.5,slow=(g.hush?.62:1)*(this.room?this.room.def.pace||.60:1);let s=m<.08?0:run?RUN:inp.kind==='keys'?JOG:m>.92?JOG+1.1:WALK+(JOG-WALK)*clamp((m-.35)/.55,0,1);if(this.carry)s=Math.min(s,2.7);if(aim)s=Math.min(s,1.7);s*=slow*(o.wet>.3?.55:1)*(o.kind===3?.88:1);
    if(this.anim==='punch'&&this.t<.34||this.anim==='kick'&&this.t<.42||this.anim==='toss'&&this.t<.5||this.anim==='offer')s*=.15;
    this.stam=clamp(this.stam+(run&&s>5?-dt*.055*(this.fitk||1):dt*.14),0,1);const a=1-Math.exp(-(this.on?11:2)*dt);this.vx+=(wx*s-this.vx)*a;this.vz+=(wz*s-this.vz)*a;
    this.x+=this.vx*dt;this.z+=this.vz*dt;const hit=this.walls(P);this.wall=hit;!this.room&&g.traffic&&g.traffic.block(this);
    // vertical
    const q=P.ground(this.x,this.z,this.y+.55,gr);this.gy=q.h;this.kind=q.kind;this.edge=q.e;
    if(this.on){if(inp.take('jump')&&!this.frozen&&inp.on){if(!this.tryClimb()){this.vy=4.3;this.on=false;this.peak=this.y;g.sfx('step',.5)}}
      else if(q.h<this.y-.42){this.on=false;this.vy=0;this.peak=this.y}else this.y+=clamp(q.h-this.y,-dt*9,dt*(q.h-this.y>.6?3.4:9))}
    if(!this.on){this.vy-=11.5*dt;this.y+=this.vy*dt;this.peak=Math.max(this.peak,this.y);if(inp.take('jump')&&this.tryClimb())return;if(this.y<=q.h&&this.vy<=0){const f=this.peak-q.h;this.y=q.h;this.on=true;const w=q.wet>1;if(!w&&f>4.2){this.hurt((f-4.2)*11,'fall');if(f>6)this.knock(this.vx,this.vz,1.2)}this.vy=0;g.sfx('step',.8)}}
    const v=this.speed;if(aim){this.h=g.cam.yaw}else if(v>.4&&m>.08){const d=wrap(Math.atan2(this.vz,this.vx)-this.h);this.h=wrap(this.h+d*Math.min(1,dt*(v>5?9:12)));this.lean=clamp(d*.6,-.2,.2)}
    if(this.anim==='flinch'&&this.t<.26||this.anim==='punch'&&this.t<.36||this.anim==='kick'&&this.t<.44||(this.anim==='cuffed'||this.anim==='handsup')&&this.lock>0||this.anim==='toss'&&this.t<.55||this.anim==='offer'&&this.t<1.4||this.anim==='wave'&&this.t<1.5&&v<.4){this.ph=this.anim==='punch'?this.t/.36:this.t/.55;if(this.anim==='kick')this.k=Math.min(1,this.t/.44)}
    else if(!this.on)this.play('air',.12);else if(this.carry){this.gait(dt,v);this.k=clamp(v/6,0,.4);this.play('carry')}else if(aim&&this.weapon===2)this.play('aim',.12);else if(v>.25){if(this.anim!=='gait')this.play('gait',.16);const p0=Math.floor(this.ph/Math.PI);this.gait(dt,v);if(Math.floor(this.ph/Math.PI)!==p0)g.sfx('step',v>5?.55:.3,this.kind)}else if(this.emote){this.play(this.emote)}else this.play('idle',.25)}
  /** sitting, eating, praying, lifting…: act={anim,x,z,y,h,end:text on the button,stop(),tick(dt),ph,k,eye} */
  acting(dt){const a=this.act;a.t=(a.t||0)+dt;this.vx=this.vz=0;const k=Math.min(1,dt*(a.quick||7));if(a.x!==undefined){this.x+=(a.x-this.x)*k;this.z+=(a.z-this.z)*k}const y=a.y??this.gy;this.y+=(y-this.y)*k;if(a.h!==undefined)this.h=wrap(this.h+wrap(a.h-this.h)*k);this.play(a.anim,a.fade||.35);if(a.ph!==undefined)this.ph=a.ph;if(a.k!==undefined)this.k=a.k;a.tick&&a.tick(dt,a);if(this.act&&a.free!==0&&a.stop&&a.t>.8&&Math.hypot(this.g.input.mx,this.g.input.my)>.55&&this.g.input.on)a.stop()}
  swimming(dt,wx,wz,m,o){const g=this.g,P=g.phys;if(this.state!=='swim'){this.state='swim';g.sfx('splash',clamp(-this.vy*.2+.3,.2,1));if(this.vy<-4)g.fx.splash(this.x,this.z,1.2)}this.on=true;const inp=g.input,run=inp.is('run')&&this.stam>.02,s=m<.08?0:run?2.9:1.9;this.stam=clamp(this.stam+(run&&s?-dt*.07:dt*.05),0,1);const a=1-Math.exp(-2.6*dt);this.vx+=(wx*s-this.vx)*a;this.vz+=(wz*s-this.vz)*a;this.x+=this.vx*dt;this.z+=this.vz*dt;this.walls(P,-.4);const q=P.ground(this.x,this.z,.8,gr);this.gy=q.h;
    // diving for pearls keeps its own depth
    if(this.dive!==undefined){this.diving(dt,q)}else{this.y+=(-.80+Math.sin(this.t*1.4)*.05-this.y)*Math.min(1,dt*5);if(m>.08)this.play('swim',.3);else this.play('tread',.35)}
    if(this.speed>.2)this.h=wrap(this.h+wrap(Math.atan2(this.vz,this.vx)-this.h)*Math.min(1,dt*5));this.ph+=dt*(1.6+this.speed*1.7);if(q.wet<.95&&this.dive===undefined){this.state='foot';this.vy=0;this.play('gait',.3)}}
  diving(dt,q){const inp=this.g.input,D=this.g.deep,floor=(D&&D.ok?D.bed(this.x,this.z):Math.max(q.h,-9))+.32;const down=inp.is('hit')||inp.is('run')||inp.vb.has('dive'),up=inp.is('jump');if(this.haul&&(this.y>-.95||down&&this.dv>1))this.haul=0;this.dv=(this.dv||0)+((this.haul?4.3:down?-2.1:up?2.2:.25)-(this.dv||0))*Math.min(1,dt*(this.haul?3.4:2.4));this.y=clamp(this.y+this.dv*dt,floor,-.80);const under=this.y<-1.5;this.under=under;this.air=clamp(this.air+(under?-dt/34:dt*.55),0,1);if(under)this.play('dive',.3);else this.play(this.speed>.3?'swim':'tread',.3);if(this.air<=0){this.dv=3;this.hurt(dt*14,'water')}}
  /** a low wall in front: hop over it */
  tryClimb(){const P=this.g.phys,c=Math.cos(this.h),s=Math.sin(this.h);let best=null;P.touch(this.x+c*.45,this.z+s*.45,.55,this.y+.45,this.y+2.5,(nx,nz,d,kind,top)=>{if(nx*c+nz*s<-.35&&top-this.y<2.55&&top-this.y>.4&&kind!==10&&kind!==11&&kind!==13&&(!best||top>best.top))best={nx,nz,top}});if(!best)return false;
    let bad=false;P.touch(this.x,this.z,.6,this.y+2.55,this.y+3.4,(nx,nz)=>{if(nx*c+nz*s<-.3)bad=true});if(bad)return false;const D=1.25;this.state='climb';this.cl={t:0,d:.42+.26*(best.top-this.y),x0:this.x,y0:this.y,z0:this.z,x1:this.x-best.nx*D,z1:this.z-best.nz*D,top:best.top};this.h=Math.atan2(-best.nz,-best.nx);this.play('climb',.1);this.g.sfx('cloth',.6);return true}
  climbing(dt){const c=this.cl;c.t+=dt;const k=Math.min(1,c.t/c.d),up=Math.min(1,k/.62),ov=Math.max(0,(k-.45)/.55);this.ph=k;this.y=c.y0+(c.top+.03-c.y0)*(1-(1-up)*(1-up));this.x=c.x0+(c.x1-c.x0)*ov;this.z=c.z0+(c.z1-c.z0)*ov;if(k>=1){this.state='foot';this.on=false;this.vy=0;this.peak=this.y;this.vx=Math.cos(this.h)*2;this.vz=Math.sin(this.h)*2;const q=this.g.phys.ground(this.x,this.z,this.y+.5,gr);if(Math.abs(q.h-this.y)<.4){this.y=q.h;this.on=true}}}
  /** thrown off the feet */
  knock(vx,vz,t=1.6){if(this.state==='climb')this.state='foot';this.state='fall';this.fl={t:0,d:t,up:0};this.vx=vx;this.vz=vz;this.vy=Math.min(5,Math.hypot(vx,vz)*.32);this.on=false;this.spin=0;this.play('tumble',.1);this.g.sfx('fall',.9);if(Math.random()<.6)setTimeout(()=>this.g.sfx('oof',.5),180)}
  falling(dt){const P=this.g.phys,f=this.fl;f.t+=dt;this.vy-=11.5*dt;this.y+=this.vy*dt;this.x+=this.vx*dt;this.z+=this.vz*dt;this.walls(P,.3);const q=P.ground(this.x,this.z,this.y+.5,gr);this.gy=q.h;if(this.y<=q.h){this.y=q.h;this.vy=0;const k=Math.exp(-3.4*dt);this.vx*=k;this.vz*=k;if(this.anim==='tumble'&&this.speed<3.2)this.play('fall',.25)}if(this.anim==='tumble')this.ph+=dt*Math.min(9,this.speed*1.1);if(q.wet>1.1){this.state='swim';return}if(f.t>f.d&&this.speed<1&&this.vy===0){if(this.hp<=0){this.g.faint();return}this.state='foot';this.on=true;this.play('idle',.55)}}
  hurt(d,why){if(this.god||this.hp<=0)return;const g=this.g;if(g.time-(this.lastHurt||-9)<.12&&why==='car')return;this.lastHurt=g.time;this.hp=Math.max(0,this.hp-d);this.hurtT=.5;g.ui.hurt(d);if(d>3)g.sfx('oof',.7);if(this.hp<=0){if(this.car||why==='water')g.faint();else if(this.state!=='fall')this.knock(this.vx,this.vz,1.4)}}
  // ------------------------------------------------ vehicles
  door(c){const s=c.t.sea?0:-1,z=(c.t.W/2+.42)*s,x=c.type==='quad'?-.2:c.t.big?c.t.L/2-1.5:.25,co=Math.cos(c.yaw),si=Math.sin(c.yaw);return[c.x+co*x-si*z,c.z+si*x+co*z]}
  enter(c){this.state='enter';this.en={c,t:0,x:this.x,z:this.z,y:this.y,h:this.h};this.play('gait',.1);c.taken=true}
  entering(dt){const e=this.en,c=e.c,[dx,dz]=this.door(c);e.t+=dt;const k=Math.min(1,e.t/.42),q=k*k*(3-2*k);this.x=e.x+(dx-e.x)*q;this.z=e.z+(dz-e.z)*q;const o=this.g.phys.ground(this.x,this.z,Math.max(this.y,c.y)+.6,gr);this.y=c.t.sea?c.y+.3:o.h;this.h=wrap(this.h+wrap(c.yaw+(c.t.sea?0:1.57)-this.h)*Math.min(1,dt*10));this.gait(dt,3);if(k>=1&&!e.d){e.d=1;this.g.sfx(c.t.open||c.t.sea?'cloth':'cardooro',.7)}if(e.t>.72){if(!c.t.open&&!c.t.sea)this.g.sfx('cardoor',.75);this.sit(c)}}
  sit(c){this.state='foot';this.car=c;c.driver=this;c.parked=false;c.ai=null;this.x=c.x;this.z=c.z;this.y=c.y;c.anchor=false;this.g.entered(c);this.play('drive',.1)}
  leave(force){const c=this.car;if(!c)return false;const P=this.g.phys;if(c.t.air&&c.y>c.gy+2.5&&!force)return false;let best=null;for(const s of[-1,1,-1,1])for(const f of[.25,-c.t.L*.25,c.t.L*.32]){const z=(c.t.W/2+.55)*s,co=Math.cos(c.yaw),si=Math.sin(c.yaw),x=c.x+co*f-si*z,q=c.z+si*f+co*z;let ok=true;P.touch(x,q,.3,c.y+.5,c.y+1.5,()=>{ok=false});if(ok){best=[x,q];break}if(best)break}
    const[x,z]=best||[c.x-Math.sin(c.yaw)*-(c.t.W/2+.6),c.z-Math.cos(c.yaw)*(c.t.W/2+.6)],sp=c.speed;this.car=null;c.driver=null;c.anchor=false;if(c.t.open||c.t.sea)this.g.sfx('cloth',.6);else{this.g.sfx('cardooro',.6);setTimeout(()=>this.g.sfx('cardoor',.7,0,c.x,c.z),520)}const o=P.ground(x,z,c.y+.8,gr);this.x=x;this.z=z;this.y=o.wet>1?-.7:o.h;this.h=c.yaw;this.vx=c.vx;this.vz=c.vz;this.on=true;this.state=o.wet>1.05?'swim':'foot';this.play('idle',.2);if(sp>7){this.hurt(sp*1.1,'jump');this.knock(c.vx*.8,c.vz*.8,1.3)}else{this.vx=this.vz=0}this.g.left(c);return true}
  drive(dt){const c=this.car;this.x=c.x;this.z=c.z;this.y=c.y;this.h=c.yaw;this.vx=c.vx;this.vz=c.vz;this.gy=c.gy;this.k=c.steer*2}
  /** what the crowd renderer needs, or null when the player is out of sight */
  pose(){if(this.hide)return null;const c=this.car;if(c){if(!c.t.open||this.g.cam.hood)return null;const s={quad:[-.32,.34],boat:[-.75,.26],dhow:[-5.42,1.74]}[c.type]||[0,0],co=Math.cos(c.yaw),si=Math.sin(c.yaw);return{look:this.look,x:c.x+co*s[0],y:c.y+(c.hv||0)+s[1],z:c.z+si*s[0],h:c.yaw,anim:c.type==='dhow'?'helm':'drive',k:this.k,w:1,mo:this.mo,shadow:0}}
    if(this.state==='enter'&&this.en.t>.6)return null;return{look:this.look,x:this.x,y:this.y,z:this.z,h:this.h,anim:this.anim,from:this.from,w:this.w,t:undefined,ph:this.ph,k:this.k,gy:this.gy,mo:this.mo,shadow:this.state==='swim'?0:1}}
}
