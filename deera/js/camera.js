// Follow camera: over the shoulder on foot, a chase camera for vehicles, and fixed shots for conversations.
import*as THREE from'../vendor/three.module.min.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>{while(a>Math.PI)a-=6.283185;while(a<-Math.PI)a+=6.283185;return a},ease=(a,b,k)=>a+(b-a)*k;
export class Camera{
  constructor(){this.c=new THREE.PerspectiveCamera(60,1,.22,30000);this.yaw=0;this.pitch=-.16;this.d=4;this.mode=0;this.shake=0;this.px=this.py=this.pz=0;this.fov=60;this.free=0;this.shot=null;this.k=1;this.first=true;this.v=new THREE.Vector3();this.t=0;this.dz=0}
  snap(yaw){if(yaw!==undefined)this.yaw=yaw;this.first=true}
  /** cinematic shot {x,y,z,tx,ty,tz,fov,move:[dx,dy,dz]} or null */
  cut(s){this.shot=s;if(s)s.t=0;else this.first=true}
  resize(w,h){this.c.aspect=w/h;this.port=h>w;this.c.updateProjectionMatrix()}
  update(dt,g){const P=g.phys,inp=g.input,c=this.c,pl=g.player;this.t+=dt;this.list=pl.room?null:g.traffic.cars;this.own=pl.car;let fov,X,Y,Z;
    this.sub=null;if(this.shot){const s=this.shot;s.t+=dt;const m=s.move||[0,0,0];c.position.set(s.x+m[0]*s.t,s.y+m[1]*s.t,s.z+m[2]*s.t);c.lookAt(s.tx,s.ty,s.tz);this.setFov(s.fov||42);c.updateMatrixWorld();return}
    const v=pl.car;this.pitch=clamp(this.pitch-inp.dy,-1.25,.62);this.yaw=wrap(this.yaw+inp.dx);this.zoom=clamp((this.zoom??0)+inp.dz*.12,-.35,1.2);
    if(inp.idle<.05)this.free=v?1.6:.6;else this.free=Math.max(0,this.free-dt);
    if(v){const t=v.t,sp=v.speed,air=t.air;
      const vh=sp>3.5&&!air?Math.atan2(v.vz,v.vx):v.yaw,rev=v.fwd<-1.5;let want=rev&&sp<14?v.yaw:Math.abs(wrap(vh-v.yaw))<1.9?v.yaw+wrap(vh-v.yaw)*.55:v.yaw;if(inp.is('back'))want=v.yaw+Math.PI;
      if(this.free<=0||inp.is('back')){const rate=inp.is('back')?14:clamp(.6+sp*.16,.6,4.6);this.yaw=wrap(this.yaw+wrap(want-this.yaw)*Math.min(1,dt*rate));this.pitch=ease(this.pitch,air?-.18:-.155-(v.gp||0)*-.6,Math.min(1,dt*2))}
      fov=60+clamp((sp-8)*.36,0,19);const hood=this.mode===2&&!t.sea&&!air;
      if(hood){const cs=Math.cos(v.yaw),sn=Math.sin(v.yaw),fx=t.big?t.L/2-1.0:.32,h=t.H*.86-(t.big?.6:.10);this.v.set(fx,h,t.big?-.5:0).applyQuaternion(v.q);X=v.x+this.v.x;Y=v.y+(v.hv||0)+this.v.y;Z=v.z+this.v.z;c.position.set(X,Y,Z);const yaw=this.free>0||inp.is('back')?this.yaw:v.yaw,p=this.free>0?this.pitch:(v.gp||0)-.05;c.lookAt(X+Math.cos(yaw)*Math.cos(p),Y+Math.sin(p),Z+Math.sin(yaw)*Math.cos(p));this.hood=true;this.shakeIt(dt,sp,v);this.setFov(fov+4);c.updateMatrixWorld();return}
      this.hood=false;const size=t.L*1.02+t.H*.9+(this.mode===1?4.6:1.2)+(air?5:0),dist=(size+sp*.028)*(1+this.zoom)*(this.port?1.12:1),up=t.H*.92+.55;const tx=v.x-Math.cos(v.yaw)*.2,ty=v.y+up,tz=v.z-Math.sin(v.yaw)*.2;this.aim(dt,tx,ty,tz,dist,P,Math.min(22,10+sp*.4));this.shakeIt(dt,sp,v)}
    else if(this.lens){this.hood=false;this.sub=null;this.lens.place(c,this,pl);this.setFov(this.lens.f);c.updateMatrixWorld();this.first=true;return}
    else{this.hood=false;const run=pl.speed>5.2&&pl.state==='foot';fov=(pl.room?pl.room.def.fov||64:62)+(run?4:0);const tight=inp.is('aim'),in1=pl.room,dist=(tight?1.9:in1?in1.def.cam||2.75:3.5)*(1+this.zoom)*(this.port?1.18:1),so=in1?.30:tight?.62:.36,cy=Math.cos(this.yaw),sy=Math.sin(this.yaw);
      if(inp.kind!=='keys'&&this.free<=0&&pl.speed>1.6&&Math.abs(inp.mx)>.2){this.yaw=wrap(this.yaw+inp.mx*dt*1.15)}
      this.sub=pl.state==='swim'&&pl.dive!==undefined&&pl.y<-1.35?g.deep:null;this.aim(dt,pl.x-sy*so,pl.y+(this.sub?.75:pl.state==='swim'?1.25:pl.eye),pl.z+cy*so,this.sub?dist*1.12:dist,P,16);this.shakeIt(dt,0)}
    this.setFov(fov);c.updateMatrixWorld()}
  /** following the diver: between the bottom and the surface */
  below(dist,dt){const D=this.sub,cp=Math.cos(this.pitch),dx=-Math.cos(this.yaw)*cp,dy=-Math.sin(this.pitch),dz=-Math.sin(this.yaw)*cp,x=this.px,z=this.pz,y=Math.min(this.py,-.55),c=this.c;this.d=this.first?dist:ease(this.d,dist,Math.min(1,dt*4));let X=x+dx*this.d,Z=z+dz*this.d,Y=clamp(y+dy*this.d,D.bed(X,Z)+.38,-.42);c.position.set(X,Y,Z);c.lookAt(x,y,z);this.first=false}
  /** boats and buses stop the camera like walls do; gives the free length of the ray */
  hull(x,y,z,dx,dy,dz,L){let best=1e9;for(const c of this.list){const t=c.t;if(c===this.own||!(t.sea||t.big))continue;const X=x-c.x,Z=z-c.z,R=(c.rad||t.L*.6)+L;if(X*X+Z*Z>R*R)continue;const co=Math.cos(c.yaw),si=Math.sin(c.yaw),o=[X*co+Z*si,y-c.y,-X*si+Z*co],d=[dx*co+dz*si,dy,-dx*si+dz*co],h=[t.L/2+.1,0,t.W/2+.1],lo=-1,hi=t.sea?t.L>9?2.5:1.05:t.H;if(Math.abs(o[0])<h[0]&&Math.abs(o[2])<h[2]&&o[1]<hi+1.5)continue;let a=0,b=L;for(let k=0;k<3;k++){const m=k===1?lo:-h[k],M=k===1?hi:h[k];if(Math.abs(d[k])<1e-5){if(o[k]<m||o[k]>M){b=-1;break}continue}let p=(m-o[k])/d[k],q=(M-o[k])/d[k];if(p>q)[p,q]=[q,p];a=Math.max(a,p);b=Math.min(b,q)}if(a<b&&a<best)best=a}return best}
  aim(dt,tx,ty,tz,dist,P,rate){const k=this.first?1:1-Math.exp(-rate*dt);this.px=ease(this.px,tx,this.first?1:Math.min(1,dt*60)*.92+.08);this.pz=ease(this.pz,tz,this.first?1:Math.min(1,dt*60)*.92+.08);this.py=ease(this.py,ty,this.first?1:1-Math.exp(-9*dt));if(this.sub)return this.below(dist,dt);
    const cp=Math.cos(this.pitch),dx=-Math.cos(this.yaw)*cp,dy=-Math.sin(this.pitch),dz=-Math.sin(this.yaw)*cp,x=this.px,y=this.py,z=this.pz;let f=P.ray(x,y,z,x+dx*(dist+.35),y+dy*(dist+.35),z+dz*(dist+.35));let want=Math.max(.7,f<1?f*(dist+.35)-.35:dist);if(this.list){const q=this.hull(x,y,z,dx,dy,dz,dist+.3);if(q<want+.3)want=Math.max(.9,q-.3)}
    // stay above ground and water
    for(let q=0;q<4;q++){const h=P.ground(x+dx*want,z+dz*want,y+.6,this.g||(this.g={})).h,yy=y+dy*want,fl=this.g.low?h+.32:Math.max(h+.32,.35);if(yy>=fl)break;if(dy<0&&q<3){want=Math.max(.8,want*clamp((y-fl)/(y-yy),.2,.97))}}
    this.d=this.first?want:want<this.d?ease(this.d,want,Math.min(1,dt*22)):ease(this.d,want,Math.min(1,dt*4));const c=this.c;c.position.set(x+dx*this.d,y+dy*this.d,z+dz*this.d);const h=P.ground(c.position.x,c.position.z,y+.6,this.g).h;c.position.y=Math.max(c.position.y,h+.30,.32);c.lookAt(x,y,z);this.first=false}
  shakeIt(dt,sp,v){this.shake=Math.max(0,this.shake-dt*2.4);const s=this.shake*this.shake*.16+(v&&v.on&&(v.kind===3||v.kind===0||v.kind===4)&&sp>5?Math.min(.018,sp*.0009):0);if(s>0){const t=this.t;this.c.position.x+=Math.sin(t*61)*s;this.c.position.y+=Math.sin(t*47+1)*s;this.c.position.z+=Math.sin(t*53+2)*s;this.c.rotateZ(Math.sin(t*39)*s*.25)}}
  setFov(f){if(this.port)f=Math.min(88,f*1.2);this.fov=ease(this.fov,f,.12);if(Math.abs(this.c.fov-this.fov)>.05){this.c.fov=this.fov;this.c.updateProjectionMatrix()}}
}
export{wrap,clamp,ease};
