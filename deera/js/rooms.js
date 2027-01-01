// Going inside: builds a room behind the door, lights it, lets people walk and look around in it, and shows the street through its windows.
import*as THREE from'../vendor/three.module.min.js';
import{common as C}from'./shaders.js';
import{Kit,material,mesh}from'./kit.js';
import{paint,signo}from'./pics.js';
import{clamp,wrap}from'./camera.js';
import{DS}from'./kinds.js';
const PI=Math.PI,v3=new THREE.Vector3(),m4=new THREE.Matrix4(),V=(x,y,z)=>new THREE.Vector3(x,y,z);
/** the standing room of one visit */
export class Room{
  constructor(g,def,door){this.g=g;this.def=def;this.door=door;this.name=door.pid>=0?g.world.P.name(door.pid):def.name;this.x=door.x;this.y=door.y;this.z=door.z;const th=door.th??Math.atan2(-door.nx,-door.nz);this.th=th;this.c=Math.cos(th);this.s=Math.sin(th);
    /** where the player is remembered to be, outside */
    this.sx=door.x+door.nx*1.5;this.sz=door.z+door.nz*1.5;this.hush=!!def.hush;this.data={}}
  /** local to world and back */
  W(x,z){return[this.x+x*this.c+z*this.s,this.z-x*this.s+z*this.c]}
  L(x,z){const a=x-this.x,b=z-this.z;return[a*this.c-b*this.s,a*this.s+b*this.c]}
  /** heading of somebody who faces direction a of the drawing (0 = +z, away from the door) */
  H(a){return wrap(PI/2-(this.th+a))}
  // ------------------------------------------------ what is solid
  touch(x,z,r,y0,y1,cb){const k=this.k,[lx,lz]=this.L(x,z),put=(a,b,d,top,it)=>cb(a*this.c+b*this.s,-a*this.s+b*this.c,d,10,top,it);let d;if((d=k.x0+r-lx)>0)put(1,0,d,99);if((d=lx-k.x1+r)>0)put(-1,0,d,99);if((d=r-lz)>0)put(0,1,d,99);if((d=lz-k.D+r)>0)put(0,-1,d,99);
    const f0=y0-this.y,f1=y1-this.y;for(const b of k.solid){if(b.y1<=f0||b.y0>=f1||b.off)continue;const ex=lx-b.cx,ez=lz-b.cz,ox=ex*b.c-ez*b.s,oz=ex*b.s+ez*b.c,qx=clamp(ox,-b.hx,b.hx),qz=clamp(oz,-b.hz,b.hz);let nx=ox-qx,nz=oz-qz,l=Math.hypot(nx,nz);if(l>=r)continue;if(l<1e-5){const px=b.hx-Math.abs(ox),pz=b.hz-Math.abs(oz);if(px<pz){nx=Math.sign(ox)||1;nz=0;l=-px}else{nx=0;nz=Math.sign(oz)||1;l=-pz}}else{nx/=l;nz/=l}put(nx*b.c+nz*b.s,-nx*b.s+nz*b.c,r-l,b.y1+this.y,b)}}
  ray(ax,ya,az,bx,yb,bz){const k=this.k,[x0,z0]=this.L(ax,az),[x1,z1]=this.L(bx,bz),y0=ya-this.y,y1=yb-this.y,dx=x1-x0,dy=y1-y0,dz=z1-z0;let t=1;const lim=(p,d,a,b)=>{if(d>1e-9)t=Math.min(t,(b-p)/d);else if(d<-1e-9)t=Math.min(t,(a-p)/d)};lim(x0,dx,k.x0+.06,k.x1-.06);lim(y0,dy,.02,k.H-.08);lim(z0,dz,-1.75,k.D-.06);t=Math.max(0,t);
    for(const b of k.solid){if(b.cam===false||b.off||b.y1<.9)continue;const ex=x0-b.cx,ez=z0-b.cz,ox=ex*b.c-ez*b.s,oz=ex*b.s+ez*b.c,rx=dx*b.c-dz*b.s,rz=dx*b.s+dz*b.c;let a=0,e=t;const sl=(p,d,l,h)=>{if(Math.abs(d)<1e-9){if(p<l||p>h)e=-1;return}let u=(l-p)/d,w=(h-p)/d;if(u>w)[u,w]=[w,u];if(u>a)a=u;if(w<e)e=w};sl(ox,rx,-b.hx-.05,b.hx+.05);if(e<=a)continue;sl(oz,rz,-b.hz-.05,b.hz+.05);if(e<=a)continue;sl(y0,dy,b.y0,b.y1+.05);if(e<=a||a<=0)continue;t=Math.min(t,a)}return t}
  ground(x,z,y,o){const[lx,lz]=this.L(x,z);let h=0;for(const p of this.k.pads)if(lx>p[0]&&lx<p[2]&&lz>p[1]&&lz<p[3]&&this.y+p[4]<=y+.25&&p[4]>h)h=p[4];o.h=this.y+h;o.kind=this.def.step??1;o.e=-1;o.u=0;o.wet=0;o.hump=0;return o}
  // ------------------------------------------------ what can be seen of the outside: a part of the picture, or null
  view(cam){const k=this.k;if(!k.holes.length)return null;const[lx,lz]=this.L(cam.position.x,cam.position.z);if(lz<.08)return[0,0,1,1];let X0=9,Y0=9,X1=-9,Y1=-9,f=0,n=0;m4.copy(cam.matrixWorldInverse);for(const h of k.holes)for(const[a,b]of[[h[0],h[2]],[h[1],h[2]],[h[1],h[3]],[h[0],h[3]]]){const[x,z]=this.W(a,0);v3.set(x,this.y+b,z).applyMatrix4(m4);n++;if(v3.z>-.06){f++;continue}v3.applyMatrix4(cam.projectionMatrix);X0=Math.min(X0,v3.x);X1=Math.max(X1,v3.x);Y0=Math.min(Y0,v3.y);Y1=Math.max(Y1,v3.y)}
    if(f===n)return null;if(f)return[0,0,1,1];X0=Math.max(-1,X0);X1=Math.min(1,X1);Y0=Math.max(-1,Y0);Y1=Math.min(1,Y1);return X1<=X0||Y1<=Y0?null:[X0*.5+.5,Y0*.5+.5,X1*.5+.5,Y1*.5+.5]}
}
// ==================================================================== parts of a building every room uses
/** floor, walls and ceiling. o: floor,fc, wall,wc, ceil,cc, dado:[height,material,colour], skirt colour, front:[x0,x1,y1] opening to the street */
export function shell(k,W,D,H,o={}){k.W=W;k.D=D;k.H=H;k.x0=-W/2;k.x1=W/2;const x0=-W/2,x1=W/2,F=o.front,wm=o.wall||'paint',wc=o.wc||'#f1ede4',da=o.dado;k.sub=o.sub||.55;
  k.mt(o.floor||'tile60',o.fc||'#e6e1d6').quad([x0,0,D],[x1,0,D],[x1,0,0],[x0,0,0],{n:[0,1,0],sub:1.6,p:o.fp,t:o.ft,turn:o.fturn});k.mt(o.ceil||'ceil',o.cc||'#f4f3ef').quad([x0,H,0],[x1,H,0],[x1,H,D],[x0,H,D],{n:[0,-1,0]});
  const side=(A,B,n)=>{const q=(y0,y1,m,c)=>k.mt(m,c).quad([A[0],y0,A[1]],[B[0],y0,B[1]],[B[0],y1,B[1]],[A[0],y1,A[1]],{n});if(da){q(0,da[0],da[1],da[2]);q(da[0],H,wm,wc)}else q(0,H,wm,wc)};
  side([x1,0],[x1,D],[-1,0,0]);side([x0,D],[x0,0],[1,0,0]);side([x1,D],[x0,D],[0,0,-1]);
  if(F){const[a,b,h]=F;if(a>x0+.01)side([x0,0],[a,0],[0,0,1]);if(b<x1-.01)side([b,0],[x1,0],[0,0,1]);if(h<H-.01)k.mt(wm,wc).quad([a,h,0],[b,h,0],[b,H,0],[a,H,0],{n:[0,0,1]});k.holes.push([a,b,0,h])}else side([x0,0],[x1,0],[0,0,1]);
  if(o.skirt!==null&&!da){k.mt(o.skm||'gloss',o.skirt||'#d9d3c6');const t=.014,h=.09;k.box(x0,0,D-t,x1,h,D,{skip:'kdrl',b:.004});k.box(x0,0,0,x0+t,h,D,{skip:'ldfk',b:.004});k.box(x1-t,0,0,x1,h,D,{skip:'rdfk',b:.004});if(F){if(F[0]>x0+.03)k.box(x0,0,0,F[0],h,t,{skip:'kdrl',b:.004});if(F[1]<x1-.03)k.box(F[1],0,0,x1,h,t,{skip:'kdrl',b:.004})}}
  if(o.crown){k.mt('paint',o.crown);const h=.10,t=.07;for(const[a,b,c,d,s]of[[x0,D-t,x1,D,'kurl'],[x0,0,x0+t,D,'lufk'],[x1-t,0,x1,D,'rufk'],...(F?[]:[[x0,0,x1,t,'fu']])])k.box(a,H-h,b,c,H,d,{b:.03,skip:s==='fu'?'kurl':s})}}
/** shop window with a door in the middle (or at dx) */
export function front(k,w,h,o={}){const c=o.col||'#3b4045',a=-w/2,b=w/2,dx=o.dx||0,dw=.5,t=.05,m=o.m||'steel';k.mt(m,c);k.box(a,0,-.03,a+t,h,.05);k.box(b-t,0,-.03,b,h,.05);k.box(a,h-t,-.03,b,h,.05);const L=dx-dw-t,Rr=dx+dw+t;k.box(L,0,-.03,L+t,h-t,.05);k.box(Rr-t,0,-.03,Rr,h-t,.05);k.box(L+t,2.16,-.03,Rr-t,2.21,.05);for(const[p,q]of[[a+t,L],[Rr,b-t]])if(q-p>.05){k.box(p,0,-.03,q,.10,.05,{skip:'d'});const n=Math.floor((q-p)/1.5);for(let i=1;i<=n;i++){const x=p+(q-p)*i/(n+1);k.box(x-.018,.1,-.02,x+.018,h-t,.04)}}
  // door leaf standing shut, with pull handles
  k.box(L+t+.004,.01,-.012,L+t+.07,2.15,.03);k.box(Rr-t-.07,.01,-.012,Rr-t-.004,2.15,.03);k.box(L+t+.07,.01,-.012,Rr-t-.07,.12,.03);k.box(L+t+.07,2.07,-.012,Rr-t-.07,2.15,.03);k.mt('chrome','#e2e4e6').tube([[Rr-t-.12,.82,.03],[Rr-t-.12,.84,.075],[Rr-t-.12,1.36,.075],[Rr-t-.12,1.38,.03]],.012,{n:7});
  k.glass(()=>{k.mt([.03,0,.035,0,255],'#dcecee');for(const[p,q,y0,y1]of[[a+t,L,.1,h-t],[Rr,b-t,.1,h-t],[L+t+.07,Rr-t-.07,.12,2.07],[L+t,Rr-t,2.21,h-t]])if(q-p>.05)k.quad([p,y0,.01],[q,y0,.01],[q,y1,.01],[p,y1,.01],{n:[0,0,1],sub:9})});
  k.mt('rubber','#3a3530').box(dx-.6,0,.12,dx+.6,.012,.92,{b:.004,skip:'d'});k.exit={x:dx}}
/** wooden or metal door in a closed front wall; people leave through it */
export function closed(k,o={}){k.exit={x:o.dx||0};k.at(o.dx||0,0,.005,0,()=>o.draw?o.draw(k):null)}
/** ceiling panels on a grid */
export function panels(k,nx,nz,o={}){const W=k.W,D=k.D;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)o.f(k,-W/2+W*(i+.5)/nx,D*(j+.5)/nz,o)}
// ==================================================================== the system
export class Rooms{
  constructor(g){this.g=g;this.cur=null;this.stack=[];this.outL=null;this.busy=false;this.doors=[];this.near=null;this.t=0;this.cc=null;this.spot=null;g.rooms=this;this.vc=new THREE.PerspectiveCamera();this.vc.layers.set(3);this.inView=null;this.push=0;this.defs=[];this.keepT=0}
  get on(){return!!this.cur}
  /** the picture sheet costs a moment, so it is painted when first needed or while the title is showing */
  ready(){if(this.M)return this.M;const Q=this.g.Q,t=paint(Q.hi?1024:512,Q.aniso);t.onUpdate=()=>{t.image={data:null,width:t.image.width,height:t.image.height,depth:t.image.depth};t.sheet=null;t.onUpdate=null};return this.M=material(t)}
  // ------------------------------------------------ building
  build(def,door){const g=this.g,r=new Room(g,def,door),k=r.k=new Kit(),M=this.ready();k.hour=g.S.hour%12;k.seed=door.seed||1;k.sign=door.seed|0;k.P=g.world.P;k.pid=door.pid??-1;k.kind=door.id;k.food=g.plates?g.plates(door):null;const day=this.daylight(door);r.o={w:door.w||5,seed:door.seed||1,...def.o};def.make(k,r);k.bake({day,lux:def.lux||1.0,rho:def.rho,fine:g.Q.hi?17000:7000});
    const n=g.world.scene,G=new THREE.Group();G.position.set(r.x,r.y,r.z);G.rotation.y=r.th;G.updateMatrixWorld(true);r.solid=mesh(k.O,M.solid,5);G.add(r.solid);if(k.G.n){r.glass=mesh(k.G,M.glass,80);G.add(r.glass)}n.add(G);G.updateMatrixWorld(true);r.G=G;r.tris=(k.O.m+k.G.m)/3;r.verts=k.O.n;
    const f=k.fl,t=new THREE.DataTexture(f.d,f.nx,f.nz,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;r.fl=t;
    // lamps that light people and cars; a crowd of small ones is merged
    let L=k.lights.map(l=>{const A=l.pt?1:l.w*l.d;return{x:l.x,y:l.y,z:l.z,a:l.i*A,A,c:l.c}});if(L.length>30){const q=new Map(),s=Math.sqrt(k.W*k.D/24);for(const l of L){const i=Math.floor(l.x/s)+','+Math.floor(l.z/s),e=q.get(i);if(!e)q.set(i,{...l,n:1});else{e.x=(e.x*e.n+l.x)/(e.n+1);e.y=(e.y*e.n+l.y)/(e.n+1);e.z=(e.z*e.n+l.z)/(e.n+1);e.n++;e.a+=l.a;e.A=Math.max(e.A,l.A)*1.1}}L=[...q.values()]}
    for(const h of k.holes)L.push({x:(h[0]+h[1])/2,y:Math.min(h[3],2),z:.1,a:(h[1]-h[0])*(h[3]-h[2])*.8,A:4,c:day});r.lp=L.map(l=>{const[x,z]=r.W(l.x,l.z);return{x,y:l.y+r.y,z,w:1/(.32*l.A+.05),c:l.c.map(v=>v*l.a*k.K/(.32*l.A+.05))}});
    r.names=(k.names||[]).map(n=>{const[x,z]=r.W(n.p[0],n.p[2]),h=r.H(n.a);return{inn:1,id:n.id,kd:n.kd,x,z,y0:r.y+n.p[1]-n.h/2,y1:r.y+n.p[1]+n.h/2,nx:Math.cos(h),nz:Math.sin(h),w:n.w,bo:n.bo,sd:n.sd}});r.pr=[0,Math.min(1.6,k.H*.5),k.D*.5];if(k.probe)r.pr=k.probe;this.cube(r);k.O=k.G=null;return r}
  /** light of the sky that comes in through the window */
  daylight(door){const s=C.uSunDir.value,k=clamp(s.y*2.2+.12,0,1),h=C.uHor.value,z=C.uZen.value,o=door.out===false?0:1;const c=[(h.r*.6+z.r*.4)*1.1+k*.20,(h.g*.6+z.g*.4)*1.1+k*.18,(h.b*.6+z.b*.4)*1.05+k*.15],m=c[0]*.3+c[1]*.55+c[2]*.15;return c.map((v,i)=>(v*.42+m*.58*[1.03,1,.94][i])*o+.012)}
  /** reflections: one picture in every direction from the middle of the room */
  cube(r){const g=this.g,R=g.R,s=g.Q.name==='high'?256:128;r.rt=new THREE.WebGLCubeRenderTarget(s,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});const c=new THREE.CubeCamera(.08,140,r.rt);c.coordinateSystem=R.coordinateSystem;c.updateCoordinateSystem();for(const q of c.children)q.layers.set(3);const[x,z]=r.W(r.pr[0],r.pr[2]);c.position.set(x,r.y+r.pr[1],z);c.updateMatrixWorld(true);
    const hide=g.world.scene.children.filter(q=>q!==r.G&&q.visible&&q.layers.mask&8);for(const q of hide)q.visible=false;const hd=C.uHdr.value,ex=C.uExp.value;C.uHdr.value=1;C.uExp.value=1;C.uRoom.value=1;this.wear(r);this.M.un.uMK.value.set(0,0,0,0);C.uEnvK.value=0;const ev=C.uEnv.value;C.uEnv.value=g.world.probe.none;C.uRA.value.setRGB(...r.k.am);this.M.un.uEye.value.set(...r.pr);C.uCam.value.set(x,r.y+r.pr[1],z);const day=this.daylight(r.door),bg=new THREE.Color(...day.map(v=>v*.9)),ac=R.autoClear,cc=R.getClearColor(new THREE.Color()),ca=R.getClearAlpha();R.setClearColor(bg,1);R.autoClear=true;for(let f=0;f<6;f++){r.rt.texture.generateMipmaps=f===5;R.setRenderTarget(r.rt,f);R.render(g.world.scene,c.children[f])}R.setRenderTarget(null);R.autoClear=ac;R.setClearColor(cc,ca);C.uEnv.value=ev;C.uHdr.value=hd;C.uExp.value=ex;C.uRoom.value=0;for(const q of hide)q.visible=true}
  /** give the shared material this room's own values */
  /** the painter writes the names of this room, and of the one it opens into */
  letters(){const r=this.cur,s=this.g.world.signs;if(!s)return;s.inside(r?[...r.names,...(r.out?r.out.names:[])]:[])}
  wear(r){const u=this.M.un,k=r.k,f=k.fl;u.uFl.value=r.fl;u.uFR.value.set(k.x0,0,1/k.W,1/k.D);u.uB0.value.set(k.x0,0,0);u.uB1.value.set(k.x1,k.H,k.D);u.uPr.value.set(...r.pr);u.uYaw.value.set(r.c,r.s)}
  drop(r){const n=this.g.world.scene;n.remove(r.G);r.solid.geometry.dispose();r.glass&&r.glass.geometry.dispose();r.fl.dispose();r.rt.dispose();r.mrt&&r.mrt.dispose()}
  // ------------------------------------------------ in and out
  /** def: {name,make(kit,room),…}; door: {x,y,z,nx,nz,w,seed,th?} */
  async enter(def,door,o={}){const g=this.g,p=g.player;if(this.busy)return null;this.busy=true;const cut=g.cut;g.cut=true;g.input.on=false;if(!o.quick){g.sfx('dooro',.5);await g.ui.fade(1,.26)}
    if(this.cur){this.stack.push(this.cur);this.cur.L0=g.peds.l;this.cur.at=[p.x,p.z,p.h];this.cur.G.visible=false}else{this.outL=g.peds.l;g.gps&&(this.gps=null)}
    const r=this.build(def,door);r.out=this.stack[this.stack.length-1]||null;this.cur=r;g.phys.room=r;p.room=r;p.act=null;g.peds.l=[];p.vx=p.vz=0;const k=r.k,q=o.at||k.start||[k.exit?.x||0,1.25,0];const[x,z]=r.W(q[0],q[1]);p.place(x,z,r.H(q[2]||0),r.y+.3);if(r.out&&r.out.k)r.sx=this.stack[0].sx,r.sz=this.stack[0].sz;
    for(const n of k.npcs){const[a,b]=r.W(n.x,n.z);this.person(r,n,a,b)}def.enter&&def.enter(r,g);g.cam.snap(p.h+(k.look||0));g.cam.pitch=-.14;g.cam.zoom=Math.min(g.cam.zoom||0,0);g.hush=r.hush;g.world.post.first=true;g.audio.indoor&&g.audio.indoor(true);this.letters();if(!o.quick)g.sfx('door',.5);if(def.bell!==false)setTimeout(()=>g.sfx('bell',.35),250);g.cut=cut;g.input.on=!g.paused&&!cut;this.busy=false;this.wait=.6;this.last=performance.now();for(const m of g.mods)m.inside&&m.inside(r);if(!o.quick)g.ui.fade(0,.35);return r}
  person(r,n,a,b){const g=this.g,p=g.peds.make(n.kind,a,b,r.H(n.a),{y:r.y+(n.y||0),seed:n.seed??Math.random(),look:n.look,keep:true,fixed:'safe'});p.y=p.gy=r.y+(n.y||0);p.st=n.st||'seat';p.act=n.anim||'idle';p.home=[p.x,p.z,p.h];p.tname=n.name;p.role=n.role||'room';p.say=n.say;if(n.talk)p.talk=n.talk;p.ph=n.ph||0;p.k=n.k||0;p.face=n.face??(n.anim===undefined||n.anim==='idle'||n.anim==='talk');p.play(p.act);if(n.ctl){p.st='idle';p.ctl=n.ctl;p.data=n.data}n.p=p;if(n.id)r.data[n.id]=p;return p}
  /** walk out, back to where the door is */
  async leave(o={}){const g=this.g,p=g.player,r=this.cur;if(!r||this.busy)return;for(const m of g.mods)if(m.leaving&&m.leaving(r)===false)return;if(r.def.leave&&r.def.leave(r,g)===false)return;this.busy=true;const cut=g.cut;g.cut=true;g.input.on=false;if(!o.quick){g.sfx('dooro',.45);await g.ui.fade(1,.24)}this.pop();if(!o.quick)setTimeout(()=>g.sfx('door',.4),200);g.cut=cut;g.input.on=!g.paused&&!cut;this.busy=false;this.wait=.8;if(!o.quick)g.ui.fade(0,.35)}
  pop(o={}){const g=this.g,p=g.player,r=this.cur;p.act=null;p.carry=null;p.emote=null;g.things.outside(r);for(const q of g.peds.l)q.dead=true;const up=this.stack.pop()||null;this.cur=up;this.drop(r);if(up){up.G.visible=true;g.peds.l=up.L0;g.phys.room=up;p.room=up;const d=r.door;p.place(d.x+d.nx*1.0,d.z+d.nz*1.0,Math.atan2(d.nz,d.nx),up.y+.3);g.hush=up.hush}else{g.peds.l=this.outL||[];this.outL=null;g.phys.room=null;p.room=null;const d=r.door;p.place(r.sx,r.sz,Math.atan2(d.nz,d.nx),r.y+.6);g.hush=false;g.world.snap=2;g.world.shadows.dirty=true;g.audio.indoor&&g.audio.indoor(false)}this.letters();g.world.post.first=true;g.cam.snap(p.h);for(const m of g.mods)m.outside&&m.outside(r,up)}
  /** everybody out at once: hospital, arrest, new game */
  clear(){while(this.cur)this.pop();this.near=null;this.busy=false}
  // ------------------------------------------------ every frame
  update(dt){const g=this.g,p=g.player,r=this.cur;this.wait=Math.max(0,(this.wait||0)-dt);
    if(!r){if((this.t-=dt)<=0){this.t=.16;this.near=p.car||p.state!=='foot'||p.frozen?null:this.find(p.x,p.z,p.y)}return}
    r.def.update&&r.def.update(r,dt,g);
    // the closest thing that can be used
    const[lx,lz]=r.L(p.x,p.z);let b=null,bd=9;if(!p.act&&!p.frozen)for(const s of r.k.spots){if(s.off&&s.off(r))continue;const d=Math.hypot(s.x-lx,s.z-lz);if(d<s.r&&d<bd){bd=d;b=s}}this.spot=b;
    // walking against the door opens it
    const e=r.k.exit;this.atDoor=e&&lz<1.05&&Math.abs(lx-e.x)<.85;if(e&&!p.act&&lz<.46&&Math.abs(lx-e.x)<.62){const f=r.H(PI),q=Math.cos(wrap(p.h-f));const w=g.input.mx*g.input.mx+g.input.my*g.input.my>.1;this.push=w&&q>.55?this.push+dt:0;if(this.push>.16&&!this.wait){this.push=0;this.leave()}}else this.push=0;
    for(const q of g.peds.l){if(q.st==='seat'&&q.face){const d=Math.hypot(p.x-q.x,p.z-q.z),w=d<3.4?clamp(wrap(-Math.atan2(p.z-q.z,p.x-q.x)+q.h),-1.15,1.15):0;q.look2=(q.look2||0)+(w-(q.look2||0))*Math.min(1,dt*4)}}}
  find(x,z,y){let b=null,bd=2.1;for(const d of this.doors){const dx=x-d.x,dz=z-d.z,f=dx*d.nx+dz*d.nz,s=Math.abs(-dx*d.nz+dz*d.nx);if(f<-.4||f>2.3||s>(d.hw||1.1)||Math.abs(y-d.y)>1.6)continue;const q=f+s*.8;if(q<bd){bd=q;b=d}}if(b)return b;const W=this.g.world,i0=Math.floor(x/512),j0=Math.floor(z/512);for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){const c=W.cells.get(i+','+j),S=c&&c.near&&c.near!==1&&c.near.o.shops;if(!S)continue;const lx=x-i*512,lz=z-j*512;if(lx<-4||lx>516||lz<-4||lz>516)continue;for(let k=0;k<S.length;k+=DS){const dx=lx-S[k],dz=lz-S[k+1];if(dx*dx+dz*dz>30)continue;const f=dx*S[k+2]+dz*S[k+3],s=Math.abs(-dx*S[k+3]+dz*S[k+2]),big=S[k+4]>99;if(f<-.4||f>(big?3.2:2.2)||s>(big?2.2:Math.max(1,S[k+6]*.5)))continue;const q=f+s*.7;if(q<bd){bd=q;b={x:i*512+S[k],z:j*512+S[k+1],nx:S[k+2],nz:S[k+3],id:S[k+4],seed:S[k+5],w:S[k+6],y:S[k+7],pid:S[k+8],bi:S[k+9]}}}}return b}
  /** the street goes on behind the window */
  outside(dt){const g=this.g,P=g.phys,T=g.traffic,r=this.cur;if(!this.inView||r.out||!this.outL)return;const l=g.peds.l;P.room=null;g.peds.l=this.outL;g.player.away=true;const n=Math.min(6,Math.max(1,Math.round(dt*120)));for(let i=0;i<n;i++)T.physics(dt/n);T.update(dt);g.peds.update(dt);this.outL=g.peds.l;g.peds.l=l;P.room=r;g.player.away=false}
  // ------------------------------------------------ the picture
  draw(dt){const g=this.g,W=g.world,R=g.R,P=W.post,r=this.cur,cam=g.cam.c,p=g.player,F=g.fleet,K=g.crowd,cx=cam.position.x,cz=cam.position.z;W.stream(p.x,p.z,1);const rect=this.inView=r.view(cam),ex=C.uExp.value;
    if(rect&&!r.out){F.begin(cx,cz);K.begin(cx,cz);const l=g.peds.l;g.peds.l=this.outL||[];g.peds.draw(K);g.peds.l=l;g.traffic.draw(F);K.end();F.end();const f=r.W(0,-7);W.prep(cam,{x:f[0],y:r.y,z:f[1]},null)}
    else if(W.signs&&W.signs.In.length){const e=cam.matrixWorld.elements,l=Math.hypot(e[8],e[10])||1;W.signs.update(W,cx,cz,-e[8]/l,-e[10]/l)}
    // mirror pictures are drawn before the main one is opened, with the people already in place
    let street=null;if(rect&&!r.out){P.open();P.clip(rect);P.draw(W.scene,cam);P.clip(null);street=1}
    F.begin(cx,cz);K.begin(cx,cz);const me=p.pose();if(me){me.hero=1;g.row=K.add(me,g.time)}else g.row=-1;g.peds.draw(K);g.things.hands(K);for(const c of r.cars||[])F.add(c);r.def.draw&&r.def.draw(r,K,F,g);K.end();F.end();
    const hid=g.things.l.filter(q=>q.G&&q.room!==r&&q.G.visible);for(const q of hid)q.G.visible=false;C.uRoom.value=1;const ev=C.uEnv.value,ek=C.uEnvK.value;const inner=(q,c)=>{this.wear(q);this.lamps(q,p.x,p.z);C.uExp.value=1;C.uEnv.value=q.rt.texture;C.uEnvK.value=1;const[lx,lz]=q.L(c.position.x,c.position.z);this.M.un.uEye.value.set(lx,c.position.y-q.y,lz);C.uCam.value.copy(c.position)};
    const mir=this.mirror(r,cam,inner);if(!street)P.open();else if(mir)R.setRenderTarget(P.on?P.main:null);cam.layers.set(3);
    if(rect&&r.out){r.out.G.visible=true;r.G.visible=false;inner(r.out,cam);this.M.un.uMK.value.set(0,0,0,0);P.clip(rect);P.draw(W.scene,cam);P.clip(null);r.out.G.visible=false;r.G.visible=true;street=1}
    if(street)P.over();inner(r,cam);this.M.un.uMK.value.set(mir?r.k.mirror.wall?2:1:0,0,0,0);if(mir)this.M.un.uMir.value=r.mrt.texture;P.noRays=true;P.draw(W.scene,cam);cam.layers.set(0);C.uRoom.value=0;C.uExp.value=ex;C.uEnv.value=ev;C.uEnvK.value=ek;const ao=P.out?P.out.uniforms.uAO:{value:1},ao0=ao.value;ao.value=ao0*.55;P.close(cam,dt);ao.value=ao0;P.noRays=false;for(const q of hid)if(q.G)q.G.visible=true;this.M.un.uMK.value.set(0,0,0,0)}
  /** six lamps nearest to the player light people and cars, the rest count as general light */
  lamps(r,x,z){const L=r.lp;for(const l of L)l.d=(l.x-x)**2+(l.z-z)**2;L.sort((a,b)=>a.d-b.d);const q=C.uRL.value,c=C.uRC.value;let a=r.k.am.map(v=>v*1.05);for(let i=0;i<6;i++){const l=L[i];if(l){q[i].set(l.x,l.y,l.z,l.w);c[i].setRGB(...l.c)}else q[i].set(0,-999,0,1)}for(let i=6;i<L.length;i++){const l=L[i],k=.42/(1+(l.d+4)*l.w);a=a.map((v,j)=>v+l.c[j]*k)}
    // a white shirt must not burn out under strong lamps
    const Y=c=>c[0]*.25+c[1]*.6+c[2]*.15;let E=Y(a)*.8;for(let i=0;i<Math.min(6,L.length);i++){const l=L[i];E+=Y(l.c)*.74/(1+(l.d+Math.max(0,l.y-r.y-1.3)**2)*l.w)}r.E=E;const Ea=Y(a)*.8;if(E>.86){const A=Math.max(.52,Ea*.86/E),s=A/Ea,q0=Math.max(0,(.86-A)/Math.max(.01,E-Ea));for(let i=0;i<6;i++)c[i].multiplyScalar(q0);a=a.map(v=>v*s)}C.uRA.value.setRGB(...a)}
  /** polished floors and big mirrors: the room seen from the other side of the glass */
  mirror(r,cam,inner){const g=this.g,m=r.k.mirror,Q=g.Q;if(!m||!Q.post||Q.name==='low')return false;const R=g.R,th=r.th;let N,O;if(m.wall){const n=m.n;N=V(n[0]*r.c+n[2]*r.s,n[1],-n[0]*r.s+n[2]*r.c);const[x,z]=r.W(m.p[0],m.p[2]);O=V(x,r.y+m.p[1],z)}else{N=V(0,1,0);O=V(r.x,r.y,r.z)}
    const cp=cam.position,view=O.clone().sub(cp);if(view.dot(N)>0)return false;view.reflect(N).negate().add(O);const rot=new THREE.Matrix4().extractRotation(cam.matrixWorld),look=V(0,0,-1).applyMatrix4(rot).add(cp),tg=O.clone().sub(look).reflect(N).negate().add(O),c=this.vc;c.position.copy(view);c.up.set(0,1,0).applyMatrix4(rot).reflect(N);c.lookAt(tg);c.updateMatrixWorld();c.projectionMatrix.copy(cam.projectionMatrix);
    const P=g.world.post,k=(m.wall?.8:.6)*(Q.post>1?1:.8),w=Math.max(64,Math.round(P.W*k)),h=Math.max(64,Math.round(P.H*k));if(!r.mrt)r.mrt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,generateMipmaps:!m.wall,minFilter:m.wall?THREE.LinearFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,samples:m.wall&&Q.post>1?2:0});else if(r.mrt.width!==w||r.mrt.height!==h)r.mrt.setSize(w,h);
    const M=this.M.un.uMM.value;M.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse).multiply(r.G.matrixWorld);
    const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(N,O).applyMatrix4(c.matrixWorldInverse),cl=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=c.projectionMatrix.elements,q=new THREE.Vector4((Math.sign(cl.x)+e[8])/e[0],(Math.sign(cl.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cl.multiplyScalar(2/cl.dot(q));e[2]=cl.x;e[6]=cl.y;e[10]=cl.z+1-.003;e[14]=cl.w;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    inner(r,c);this.M.un.uMK.value.set(0,0,0,0);this.M.un.uMir.value=this.M.one;const ac=R.autoClear;R.autoClear=true;R.setRenderTarget(r.mrt);R.clear();R.render(g.world.scene,c);R.autoClear=ac;return true}
  // ------------------------------------------------ buttons
  prompt(){const r=this.cur;if(!r){const d=this.near;if(!d||this.busy)return null;const n=this.nameOf(d);return n?[['use',(this.defOf(d).out?'':'ادخل — ')+n,this.defOf(d).out?'info':'enter']]:null}
    if(this.g.player.act){const a=this.g.player.act;return a.end?[['use',a.end,a.icon||'check']]:[]}const s=this.spot;if(s)return[['use',typeof s.label==='function'?s.label(r):s.label,s.icon]];if(this.atDoor)return[['use','اطلع','exit']];return[]}
  use(){const r=this.cur,p=this.g.player;if(this.busy)return true;if(!r){const d=this.near;if(!d||p.car||p.state!=='foot')return false;const def=this.defOf(d);if(!def)return false;if(def.shut){const w=def.shut(this.g,d);if(w){this.g.ui.toast(w,'lock');this.g.sfx('locked',.6);return true}}this.enter(def,def.door||d);return true}
    if(p.act){p.act.end&&p.act.stop&&p.act.stop();return true}if(this.spot){this.spot.act(r,this.spot);return true}if(this.atDoor){this.leave();return true}return true}
  /** the real name from the map where there is one */
  nameOf(d){const f=this.defOf(d);return f?d.pid>=0?this.g.world.P.name(d.pid):f.name:null}
  defOf(d){if(d.def)return d.def;for(const f of this.defs){const q=f(d);if(q)return q}return null}
}
