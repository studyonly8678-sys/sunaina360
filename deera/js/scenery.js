// Landmarks on screen, and the things that move around them: flags, turbine blades, chimney smoke, the refinery flare, warning lights.
import*as THREE from'../vendor/three.module.min.js';
import{mat,common as C}from'./shaders.js';
import{Shape,objMaterial}from'./objects.js';
import{leafTexture,lifeTree,ghafLeaves}from'./plants.js';
import{floods}from'./facade.js';

export const FLAG=`vec3 flagCol(vec2 u){float t=1.-abs(fract(u.y*5.)*2.-1.);float w=max(fwidth(u.x),.002);return mix(vec3(.80,.80,.78),vec3(.43,.007,.018),smoothstep(-w,w,u.x-.25-.155*t));}`;
/** flags of Bahrain: a list of [x, y, z, pole height, cloth length] */
export class Flags{
  constructor(scene){const P=[],K=[],X=[];const nx=18,ny=6;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){P.push(i/nx,j/ny,0);K.push(0)}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;X.push(a,a+1,b,a+1,b+1,b)}
    const b=P.length/3,n=6;for(let i=0;i<=n;i++)for(let j=0;j<2;j++){P.push(Math.cos(i/n*6.2832),j,Math.sin(i/n*6.2832));K.push(1)}for(let i=0;i<n;i++){const a=b+i*2;X.push(a,a+1,a+3,a,a+3,a+2)}
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('k',new THREE.Float32BufferAttribute(K,1));g.setIndex(X);this.a=new THREE.InstancedBufferAttribute(new Float32Array(400*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(400*2),2);g.setAttribute('iP',this.a);g.setAttribute('iS',this.b);g.instanceCount=0;this.g=g;
    const m=mat({side:THREE.DoubleSide,vs:`in float k;in vec4 iP;in vec2 iS;uniform float uTime;out vec3 wp;out vec3 vn;out vec2 u;out float vk;void main(){vec3 p=position;vk=k;u=p.xy;float l=iS.x,h=iP.w;
      if(k>.5){float r=.025+h*.0045;p=vec3(p.x*r*(1.-.4*p.y),p.y*h,p.z*r*(1.-.4*p.y));vn=vec3(position.x,0.,position.z);p+=iP.xyz;}
      else{float a=.62+.12*sin(uTime*.31+iS.y),c=cos(a),s=sin(a);float t=uTime*(3.4+.5*sin(iS.y))+iS.y*9.;float f=p.x*7.5-t+p.y*1.3,am=l*.075*smoothstep(0.,.35,p.x);float z=sin(f)*am+sin(f*.5+1.)*am*.6;float dz=(cos(f)*7.5*am+cos(f*.5+1.)*3.75*am*.6)/l;
       float y=h-l*.6*(1.-p.y)-p.x*p.x*l*.10;float x=p.x*l*.96;vn=normalize(vec3(-dz*c-s,.0,-dz*s+c));p=vec3(x*c-z*s,y,x*s+z*c)+iP.xyz;}
      wp=p;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(wp-cameraPosition,1.);}`,
      fs:FLAG+`in vec3 wp;in vec3 vn;in vec2 u;in float vk;void main(){if(uDepth>.5){oC=vec4(1.);return;}vec3 v=normalize(uCam-wp),n=normalize(vn);if(dot(n,v)<0.)n=-n;vec3 a=vk>.5?vec3(.62):flagCol(u);float sh=shadowAt(wp,n);vec3 c=lit(a,wp,n,.95,sh);if(vk<.5){c+=a*uSun*max(dot(-n,uSunDir),0.)*.45*sh;c+=a*uNight*.35;}oC=vec4(finish(fogTo(c,wp)),1.);}`});
    this.m=new THREE.Mesh(g,m);this.m.frustumCulled=false;this.m.renderOrder=13;this.m.layers.enable(1);scene.add(this.m);this.n=0}
  set(list){let n=0;for(const f of list){if(n>=400)break;this.a.array.set([f[0],f[1],f[2],f[3]],n*4);this.b.array.set([f[4],f[0]*.13+f[2]*.07],n*2);n++}this.a.needsUpdate=this.b.needsUpdate=true;this.g.instanceCount=n;this.m.visible=n>0}
}
function turbine(){const s=new Shape();s.at().col('#e9ecee',5).sphere(0,0,0,1,1,1.5,10,6);for(let b=0;b<3;b++){const a=b*2.0944,c=Math.cos(a),q=Math.sin(a),P=(r,w,z)=>[c*r-q*w,q*r+c*w,z];const R=[[.6,.9,.35],[4,1.5,.25],[9,1.0,.15],[14.4,.35,.05]];for(let k=0;k<3;k++){const[r0,w0,t0]=R[k],[r1,w1,t1]=R[k+1];s.face([P(r0,-w0*.35,t0),P(r1,-w1*.35,t1),P(r1,w1*.65,0),P(r0,w0*.65,0)]);s.face([P(r0,w0*.65,0),P(r1,w1*.65,0),P(r1,-w1*.35,-t1),P(r0,-w0*.35,-t0)])}}return s.geo()}
const PUFF=`in vec2 q;in vec4 iP;in vec4 iK;uniform float uTime;out vec2 u;out float life;out float kind;out vec3 wp;void main(){u=q;kind=iK.w;float t=fract(uTime*iK.y+iK.x);life=t;vec3 p=iP.xyz;float s;if(iK.w<.5){p+=vec3(t*t*46.+t*10.,t*30.,t*12.+t*t*18.)*iP.w+vec3(sin(iK.x*40.+t*5.),0.,cos(iK.x*31.+t*4.))*t*4.;s=(2.4+t*15.)*iP.w;}else{p+=vec3(t*2.4+sin(uTime*9.+iK.x*20.)*.4*t,t*9.,0.);s=mix(2.2,.5,t)+.5*sin(t*3.14);}
 vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),v=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);wp=p+(r*q.x+v*q.y)*s;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(wp-cameraPosition,1.);}`;

/** x, z, radius (negative: whiter light), ring of lamps on the ground, how many */
const FLOOD=[[7573,-10887,38,29,12],[-2925,-8613,120,0,0],[1307,4208,42,30,12],[6401,-9466,34,22,9],[2615,-8669,-26,0,0],[-124,-5826,-32,20,8],[4881,-7000,-90,0,0],[6342,-10853,-16,0,0]];
export class Scenery{
  constructor(W,list){this.W=W;const S=W.scene;this.items=[];const fl=[],glow=[],puff=[];this.flagsList=fl;const blade=turbine(),bm=objMaterial(false,{},THREE.DoubleSide);this.rot=[];
    for(const o of list){const m=W.wallMesh(o.g,o.x/512,o.z/512,6,o.near?1:3);m.position.y=o.y;m.updateMatrix();this.items.push({o,m});o.g=null;const X=o.x,Z=o.z,Y=o.y;
      for(const f of o.flag||[])fl.push([X+f[0],Y+f[1],Z+f[2],f[3],f[3]*.42]);for(const b of o.beacons||[])glow.push(X+b[0],Y+(b.length>2?b[2]:0),Z+b[1]);
      for(const t of o.turb||[]){const g=new THREE.Group();g.position.set(X+t[0],Y+t[1],Z+t[2]);g.rotation.y=-(o.dir*Math.PI/180);const q=new THREE.Mesh(blade,bm);q.renderOrder=12;q.layers.enable(2);g.add(q);S.add(g);this.rot.push(q)}
      for(const s of o.smoke||[])for(let k=0;k<12;k++)puff.push([X+s[0],Y+s[1],Z+s[2],1,k/12+Math.random()*.03,.045,Math.random(),0]);
      for(const s of o.flare||[]){for(let k=0;k<14;k++)puff.push([X+s[0],Y+s[1],Z+s[2],1,k/14,1.25,Math.random(),1]);this.flare=[X+s[0],Y+s[1]+3,Z+s[2]]}
      if(o.lifeTree){const lt=new THREE.InstancedBufferGeometry().copy(lifeTree());const ib=(a,n)=>new THREE.InstancedBufferAttribute(new Float32Array(a),n);lt.setAttribute('iP',ib([X,Y+o.lifeTree[1],Z,1.06],4));lt.setAttribute('iR',ib([1,0,.62,0],4));lt.instanceCount=1;const mt=W.plants.material({value:new THREE.Vector3()},ghafLeaves());const q=new THREE.Mesh(lt,mt);q.frustumCulled=false;q.renderOrder=30;q.layers.enable(1);q.layers.enable(2);S.add(q);this.items.push({o,m:q})}}
    // blinking red lights on the tall towers
    const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(glow,3));this.beacon=new THREE.Points(bg,mat({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vs:`uniform vec2 uRes;uniform float uTime;out float b;void main(){vec3 w=position-cameraPosition;b=.25+.75*pow(.5+.5*sin(uTime*2.4+position.x),6.);vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(w,1.);gl_Position=p;gl_PointSize=clamp(5.*uRes.y/p.w,3.,26.);}`,fs:`in float b;void main(){float d=length(gl_PointCoord*2.-1.);if(d>1.)discard;oC=vec4(vec3(1.,.08,.04)*pow(1.-d,2.)*b*(.12+uNight*1.6),1.);}`}));this.beacon.frustumCulled=false;this.beacon.renderOrder=91;S.add(this.beacon);
    const pg=new THREE.InstancedBufferGeometry();pg.setAttribute('q',new THREE.Float32BufferAttribute([-1,-1,1,-1,1,1,-1,1],2));pg.setIndex([0,1,2,0,2,3]);const A=new Float32Array(puff.length*4),B=new Float32Array(puff.length*4);puff.forEach((p,k)=>{A.set(p.slice(0,4),k*4);B.set(p.slice(4),k*4)});pg.setAttribute('iP',new THREE.InstancedBufferAttribute(A,4));pg.setAttribute('iK',new THREE.InstancedBufferAttribute(B,4));pg.instanceCount=puff.length;
    this.puffs=new THREE.Mesh(pg,mat({transparent:true,depthWrite:false,vs:PUFF,fs:`in vec2 u;in float life;in float kind;in vec3 wp;void main(){float d=length(u);if(d>1.)discard;float n=texture(uNoise,u*.13+vec2(life*.3,kind)).g;if(kind<.5){float a=(1.-smoothstep(.2,1.,d+n*.45-.2))*smoothstep(0.,.08,life)*(1.-life)*.34;vec3 c=vec3(.62,.62,.64)*(uSun*.35*max(uSunDir.y,.1)+ambient(vec3(0.,1.,0.)));oC=vec4(finish(fogTo(c,wp)),a);}else{float a=(1.-smoothstep(.1,1.,d+n*.6-.2))*(1.-life*.7);vec3 c=mix(vec3(3.2,1.9,.6),vec3(2.4,.5,.06),life);oC=vec4(finish(c),a);}}`}));this.puffs.frustumCulled=false;this.puffs.renderOrder=85;S.add(this.puffs);
    this.flags=new Flags(S);this.flags.set(fl)}
  /** forts, the old gate and the great mosque in their evening light */
  flood(p){const W=this.W,L=FLOOD.map(f=>[Math.hypot(f[0]-p.x,f[1]-p.z)-Math.abs(f[2]),f]).filter(q=>q[0]<1500).sort((a,b)=>a[0]-b[0]);floods.value.forEach((v,i)=>{const f=L[i]&&L[i][1];if(f)v.set(f[0],f[1],f[2],W.T.h(f[0],f[1]));else v.set(0,0,0,0)});
    const n=L[0]&&L[0][0]<260?L[0][1]:null;if(n===this.fl||!W.props)return;this.fl=n;for(const q of this.fo||[])q();this.fo=[];if(n&&n[3])for(let k=0;k<n[4];k++){const a=k/n[4]*6.2832+.2;this.fo.push(W.props.shine(n[0]+Math.cos(a)*n[3],n[1]+Math.sin(a)*n[3],9,.34,n[2]>0?[1,.6,.28]:[1,.88,.66]))}}
  addFlags(l){this.flagsList.push(...l);this.flags.set(this.flagsList)}
  update(cam,t){const p=cam.position;if(C.uNight.value>.02&&((this.ft=(this.ft||0)-1)<0||Math.hypot(p.x-this.fx,p.z-this.fz)>120)){this.ft=30;this.fx=p.x;this.fz=p.z;this.flood(p)}for(const{o,m}of this.items)m.visible=Math.hypot(p.x-o.x,p.z-o.z)<o.range;this.rot.forEach((r,k)=>{r.rotation.z=t*(1.1+k*.13)+k});this.puffs.visible=Math.hypot(p.x-5600,p.z-6200)<16000}
}
