// Fireworks: rockets that climb, open and come down as glowing threads. The graphics card works out every thread from the moment of its birth;
// the light of each one falls on the people below, and the bang arrives as late as it should.
import*as THREE from'../vendor/three.module.min.js';
import{mat,common as C}from'./shaders.js';
const N=6000,SEG=8,R=Math.random,PI=Math.PI,TAU=PI*2,cos=Math.cos,sin=Math.sin,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const FIRE={red:[1,.07,.05],white:[1,.90,.74],gold:[1,.58,.16],green:[.12,1,.26],blue:[.18,.36,1],violet:[.66,.18,1],aqua:[.10,.90,.86],pink:[1,.26,.50],orange:[1,.34,.05]};
export class Rockets{
  constructor(g){this.g=g;this.i=0;this.ev=[];this.fl=[];this.end=0;this.org=new THREE.Vector3();const q=[],X=[];for(let i=0;i<=SEG;i++)q.push(i/SEG,-1,i/SEG,1);for(let i=0;i<SEG;i++){const a=i*2;X.push(a,a+1,a+3,a,a+3,a+2)}
    const G=new THREE.InstancedBufferGeometry();G.setAttribute('q',new THREE.Float32BufferAttribute(q,2));G.setIndex(X);this.b=new THREE.InstancedInterleavedBuffer(new Float32Array(N*16).fill(-1e3),16);this.b.setUsage(THREE.DynamicDrawUsage);['iA','iB','iC','iD'].forEach((n,i)=>G.setAttribute(n,new THREE.InterleavedBufferAttribute(this.b,4,i*4)));G.instanceCount=N;
    this.u={uT:{value:0},uOrg:{value:this.org}};
    const vs=`in vec2 q;in vec4 iA,iB,iC,iD;uniform float uT;uniform vec3 uOrg;uniform vec2 uRes;out vec3 c;out vec2 v;
vec3 P(float t){float e=(1.-exp(-iD.x*t))/iD.x;return iA.xyz+iB.xyz*e-vec3(0.,iD.y*(t-e)/iD.x,0.);}
void main(){float t=uT-iA.w,L=iB.w;gl_Position=vec4(2.,2.,2.,1.);c=vec3(0.);v=vec2(0.);if(t<0.||t>=L)return;
 float kind=iC.w,tl=iD.z*min(1.,(L-t)/L*2.6),tt=max(0.,t-(1.-q.x)*tl);vec3 o=uOrg-cameraPosition;mat3 V=mat3(viewMatrix);vec4 p=projectionMatrix*vec4(V*(P(tt)+o),1.),p2=projectionMatrix*vec4(V*(P(tt+.03)+o),1.);if(p.w<.5||p2.w<.5)return;
 vec2 d=(p2.xy/p2.w-p.xy/p.w)*uRes;float l=length(d);d=l>1e-3?d/l:vec2(0.,1.);float w=max(iD.w*uRes.y*projectionMatrix[1][1]/p.w*.5,1.15)*mix(.45,1.,q.x);
 p.xy+=(vec2(-d.y,d.x)*q.y*w+d*(q.x>.99?w*.9:0.))*2./uRes*p.w;gl_Position=p;v=q;
 float s=t/L,k=pow(1.-s,1.25)*(1.+2.2*exp(-t*7.));if(kind>1.5&&kind<2.5){float h=fract(sin(float(gl_InstanceID)*12.9898+floor(uT*24.)*4.137)*43758.5453);k*=mix(1.,step(.62,h)*3.,smoothstep(.34,.55,s));}
 if(kind>2.5)k=1.1*(.75+.5*fract(sin(floor(uT*30.)*7.1)*913.));
 vec3 hot=mix(iC.rgb,vec3(1.,.95,.86),exp(-t*5.)*.75),em=kind>.5&&kind<1.5?vec3(1.,.27,.05):iC.rgb;c=mix(em*.32,hot,pow(q.x,1.7))*k*(kind>.5&&kind<1.5?6.5:9.);}`;
    const fs=`in vec3 c;in vec2 v;void main(){float e=1.-v.y*v.y,a=e*e*mix(.10,1.,v.x*v.x);if(a<.003)discard;oC=vec4(finish(c*a),1.);}`;
    this.m=new THREE.Mesh(G,mat({vs,fs,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:this.u}));this.m.frustumCulled=false;this.m.renderOrder=86.5;this.m.visible=false;g.world.scene.add(this.m)}
  get now(){return this.g.time}
  /** one thread. o: at (seconds from now), life, drag, grav, tail (seconds), w (m), c colour, k 0 plain 1 embers 2 glitter 3 the climbing rocket */
  star(x,y,z,vx,vy,vz,o){const i=this.i=(this.i+1)%N,D=this.b.array,g=this.org,t=this.now+(o.at||0);D.set([x-g.x,y,z-g.z,t,vx,vy,vz,o.life,...o.c,o.k||0,o.drag||1.2,o.grav??5,o.tail||.16,o.w||.26],i*16);this.b.needsUpdate=true;this.end=Math.max(this.end,t+o.life)}
  /** it opens. type: peony chrys willow palm ring glitter flag; k size */
  open(x,y,z,o={}){const at=o.at||0,k=(o.k||1)*1.6,c=FIRE[o.c]||o.c||FIRE.gold,c2=FIRE[o.c2]||o.c2||null,ty=o.type||'peony',S=(n,f)=>{const r=R()*TAU;for(let i=0;i<n;i++){const u=1-2*(i+.5)/n,a=i*2.39996+r,q=Math.sqrt(1-u*u);f(cos(a)*q,u,sin(a)*q,i)}},put=(a,b,d,v,e)=>this.star(x,y,z,a*v,b*v,d*v,{at,...e,life:e.life*(.86+R()*.28)});
    if(ty==='peony'){S(190,(a,b,d)=>put(a,b,d,34*k*(.94+R()*.1),{life:2.1,drag:1.35,grav:5.5,tail:.17,w:.34,c}));if(c2)S(60,(a,b,d)=>put(a,b,d,17*k,{life:1.8,drag:1.35,grav:5,tail:.14,w:.32,c:c2}))}
    else if(ty==='chrys'){S(170,(a,b,d)=>put(a,b,d,35*k*(.95+R()*.08),{life:2.7,drag:1.2,grav:5,tail:.55,w:.30,c}));if(c2)S(46,(a,b,d)=>put(a,b,d,15*k,{life:2.2,drag:1.3,grav:5,tail:.2,w:.36,c:c2,k:2}))}
    else if(ty==='willow')S(150,(a,b,d)=>put(a,b*.9+.12,d,27*k*(.7+R()*.35),{life:4.8,drag:1.0,grav:5.2,tail:1.5,w:.26,c:FIRE.gold,k:1}));
    else if(ty==='palm'){const r=R()*TAU;for(let i=0;i<15;i++){const a=r+i/15*TAU,u=.25+R()*.55;put(cos(a)*Math.sqrt(1-u*u),u,sin(a)*Math.sqrt(1-u*u),34*k,{life:2.9,drag:1.0,grav:9,tail:1.05,w:.62,c,k:1})}S(40,(a,b,d)=>put(a,b,d,13*k,{life:1.7,drag:1.3,grav:4,tail:.14,w:.3,c:c2||FIRE.white,k:2}))}
    else if(ty==='ring'){const t1=R()*TAU,t2=.4+R()*.7,X=[cos(t1),0,sin(t1)],Y=[-sin(t1)*sin(t2),cos(t2),cos(t1)*sin(t2)];for(let i=0;i<64;i++){const a=i/64*TAU;put(X[0]*cos(a)+Y[0]*sin(a),Y[1]*sin(a),X[2]*cos(a)+Y[2]*sin(a),33*k,{life:2.1,drag:1.3,grav:5,tail:.2,w:.36,c})}S(56,(a,b,d)=>put(a,b,d,13*k,{life:1.9,drag:1.3,grav:4.6,tail:.15,w:.32,c:c2||FIRE.white}))}
    else if(ty==='glitter')S(190,(a,b,d)=>put(a,b,d,26*k*(.35+R()*.7),{life:3.3,drag:1.25,grav:3.6,tail:.12,w:.28,c,k:2}));
    // white on the side of the pole, red on the other, as the flag flies
    else if(ty==='flag'){const e=this.g.cam.c.position,h=Math.atan2(z-e.z,x-e.x),rx=-sin(h),rz=cos(h);S(260,(a,b,d,i)=>{const s=a*rx+d*rz,zig=.16*(1-Math.abs(((b*2.5+10)%1)*2-1));put(a,b,d,34*k*(.95+R()*.07),{life:2.6,drag:1.3,grav:4.6,tail:.18,w:.38,c:s<-.18+zig?FIRE.white:FIRE.red})})}
    this.ev.push({t:this.now+at,f:()=>this.bang(x,y,z,c,k,ty)});return this}
  bang(x,y,z,c,k,ty){const g=this.g,e=g.cam.c.position,d=Math.hypot(x-e.x,y-e.y,z-e.z),v=clamp(95/d,.10,.95);this.fl.push({c,k:clamp(70/d,.12,1.1)*k*(ty==='willow'?.7:1),t:0,s:ty==='willow'?1.1:2.6});g.fx.add(x,y,z,0,0,0,.26,13*k,20,...c.map(q=>.25+q*.75),.09,2);for(let i=0;i<5;i++)g.fx.add(x+(R()-.5)*15*k,y+(R()-.5)*12*k,z+(R()-.5)*15*k,1.2+R(),-.3,.5,3.4+R()*1.8,8*k,3.4,.30+c[0]*.25,.28+c[1]*.22,.28+c[2]*.22,.055,0);
    this.ev.push({t:this.now+d/340,f:()=>{g.sfx('boom',v,(R()*3)|0);if(ty==='glitter'||ty==='chrys')this.ev.push({t:this.now+.9,f:()=>g.sfx('pop',v*.8)})}})}
  /** a rocket from the ground at x, z: h how high it opens, the rest as for open(). at: seconds from now */
  launch(x,z,o={}){const g=this.g,at=o.at||0,H=o.h||95,T=1.15+H/105,dr=.42,gr=8.6,e=(1-Math.exp(-dr*T))/dr,y0=o.y??g.world.T.h(x,z),vy=(H+gr*(T-e)/dr)/e,vx=(R()-.5)*9,vz=(R()-.5)*9;if(this.now>this.end)this.org.set(x,0,z);
    this.star(x,y0+1,z,vx,vy,vz,{at,life:T,drag:dr,grav:gr,tail:.42,w:.30,c:[1,.66,.30],k:3});for(let i=1;i<22;i++){const t=i/22*T*.94,q=(1-Math.exp(-dr*t))/dr;this.star(x+vx*q,y0+1+vy*q-gr*(t-q)/dr,z+vz*q,(R()-.5)*3,-1-R()*3,(R()-.5)*3,{at:at+t,life:.35+R()*.45,drag:1.6,grav:6,tail:.10,w:.13,c:[1,.55,.2],k:1})}
    this.ev.push({t:this.now+at,f:()=>{const c=g.cam.c.position,d=Math.hypot(x-c.x,z-c.z);g.sfx('whoosh',clamp(40/d,.08,.6))}});this.open(x+vx*e,y0+1+H,z+vz*e,{...o,at:at+T});return T}
  /** a whole display around a point for some seconds; it grows towards the end */
  show(x,z,sec=20,o={}){const L=o.list||['peony','chrys','ring','palm','glitter','willow','flag'],K=['red','white','gold','green','blue','violet','aqua','pink','orange'],w=o.w||60,t0=this.now+(o.at||0),go=(t,f)=>this.ev.push({t:t0+t,f});let t=0,n=0;while(t<sec){const f=t/sec,ty=n===0?'flag':L[(R()*L.length)|0],q={h:72+R()*52,type:ty,c:K[(R()*K.length)|0],c2:K[(R()*K.length)|0],k:(.85+R()*.35)*(o.k||1),y:o.y},X=x+(R()-.5)*w,Z=z+(R()-.5)*w*.5;go(t,()=>this.launch(X,Z,q));n++;t+=((f>.78?.30:.85)+R()*(f>.78?.35:.8))*(o.rate||1)}
    for(let i=0;i<5;i++)go(sec+.2+i*.12,()=>this.launch(x+(i-2)*w*.34,z,{h:92+(i%2)*16,type:i===2?'flag':'willow',c:'gold',k:(i===2?1.35:1.1)*(o.k||1),y:o.y}));return sec+7}
  stop(){this.ev.length=0;this.fl.length=0;this.end=0;this.b.array.fill(-1e3);this.b.needsUpdate=true;C.uFlash.value.setRGB(0,0,0);this.m.visible=false}
  update(dt){const t=this.now;if(!this.m.visible&&!this.ev.length&&t>this.end)return;this.u.uT.value=t;this.m.visible=t<this.end;for(let i=0;i<this.ev.length;i++)if(this.ev[i].t<=t){const e=this.ev.splice(i--,1)[0];e.f()}
    let r=0,g=0,b=0;for(let i=this.fl.length-1;i>=0;i--){const f=this.fl[i];f.t+=dt;const k=f.k*Math.exp(-f.t*f.s)*.34;if(f.t>4){this.fl.splice(i,1);continue}r+=(f.c[0]*.75+.25)*k;g+=(f.c[1]*.75+.25)*k;b+=(f.c[2]*.75+.25)*k}C.uFlash.value.setRGB(r,g,b)}
}
