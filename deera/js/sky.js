// Time of day, weather haze, sky dome, sea and shadow maps.
import*as THREE from'../vendor/three.module.min.js';
import{mat,common as C}from'./shaders.js';
import{GROUND_PICK}from'./ground.js';

// colours by sun height in degrees: [height, sun rgb, zenith rgb, horizon rgb, bounce rgb, glow rgb, exposure]
const K=[
 [-20,[.0,.0,.0],[.006,.010,.030],[.040,.042,.070],[.020,.020,.030],[.0,.0,.0],1.5],
 [-10,[.0,.0,.0],[.016,.026,.075],[.110,.090,.130],[.040,.036,.048],[.06,.03,.02],1.4],
 [-4,[.0,.0,.0],[.060,.090,.210],[.420,.270,.260],[.110,.090,.095],[.45,.20,.08],1.12],
 [1,[1.15,.42,.14],[.120,.190,.390],[.860,.520,.330],[.210,.160,.130],[1.05,.48,.16],.92],
 [8,[2.35,1.30,.62],[.150,.270,.560],[.900,.700,.500],[.340,.270,.200],[1.00,.62,.30],.78],
 [20,[3.05,2.35,1.58],[.150,.320,.690],[.720,.750,.740],[.420,.350,.270],[.70,.55,.38],.66],
 [45,[3.35,2.95,2.40],[.130,.320,.740],[.640,.740,.800],[.480,.410,.330],[.40,.36,.30],.60],
 [90,[3.45,3.10,2.60],[.120,.310,.740],[.620,.730,.800],[.500,.430,.350],[.35,.32,.28],.58]];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function sunDir(h,o){const t=(h-6)/12*Math.PI;return o.set(Math.cos(t),Math.sin(t)*.87,Math.sin(t)*.49).normalize()}
const v=new THREE.Vector3();
export function setTime(h,haze=1){ // h in hours 0..24
  sunDir(h,v);const e=Math.asin(v.y)*57.3;let k=0;while(k<K.length-2&&e>K[k+1][0])k++;const a=K[k],b=K[k+1],t=Math.min(1,Math.max(0,(e-a[0])/(b[0]-a[0])));
  const sun=mix(a[1],b[1],t),night=Math.min(1,Math.max(0,(2.5-e)/7));
  if(e<-3.2){ // moonlight takes over
    const m=Math.min(1,(-3.2-e)/8);const q=((h+12)%24);sunDir(q,v);v.y=Math.max(v.y,.35);v.normalize();sun[0]=.095*m;sun[1]=.125*m;sun[2]=.20*m}
  C.uSunDir.value.copy(v);C.uSun.value.setRGB(...sun);C.uZen.value.setRGB(...mix(a[2],b[2],t));C.uHor.value.setRGB(...mix(a[3],b[3],t));C.uGnd.value.setRGB(...mix(a[4],b[4],t));C.uGlow.value.setRGB(...mix(a[5],b[5],t));
  C.uExp.value=a[6]+(b[6]-a[6])*t;C.uNight.value=night;C.uFog.value.set(.000085*haze,.0011);return{elev:e,night}}

export function skyMesh(){
  const g=new THREE.SphereGeometry(1,32,20);
  const m=mat({side:THREE.BackSide,depthWrite:false,vs:`out vec3 D;void main(){D=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=vec4(p.xy,p.w*.999999,p.w);}`,
    uniforms:{uSunReal:{value:new THREE.Vector3()},uMoon:{value:new THREE.Vector3()}},
    fs:`in vec3 D;uniform vec3 uSunReal,uMoon;
    float cl(vec2 p){float t=uTime*.0016;return texture(uNoise,p*.12+t).b*.52+texture(uNoise,p*.31-t*.6).g*.30+texture(uNoise,p*.83).g*.18;}
    void main(){vec3 d=normalize(D);vec3 q=vec3(d.x,max(d.y,0.),d.z);vec3 c=skyBase(normalize(vec3(q.x,q.y+.012,q.z)));
     if(uNight>.05&&d.y>0.){vec2 s=vec2(atan(d.z,d.x)*60.,asin(d.y)*60.);vec2 i=floor(s);float h=hash1(i);vec2 f=fract(s)-.5+(vec2(hash1(i+7.),hash1(i+13.))-.5)*.6;float st=step(.93,h)*smoothstep(.16*h,.0,length(f*vec2(cos(asin(d.y)),1.)))*(.6+.4*sin(uTime*2.+h*90.));c+=st*uNight*uNight*(1.-smoothstep(.3,.9,uWx.z))*vec3(.55,.6,.7)*smoothstep(.03,.35,d.y);}
     float a=dot(d,uSunReal);c+=vec3(1.,.86,.62)*smoothstep(.99985,.99994,a)*14.*smoothstep(-.03,.02,uSunReal.y)*(1.-uNight*.2)*(1.-smoothstep(.35,.8,uWx.z));
     float mo=dot(d,uMoon);if(uNight>.05&&mo>.9985){vec3 u=normalize(cross(uMoon,vec3(0.,1.,0.))),w=cross(u,uMoon);vec2 l=vec2(dot(d,u),dot(d,w))/.0125;float r=length(l);float disc=smoothstep(1.,.93,r);float lit=smoothstep(-.15,.25,l.x*.8+sqrt(max(0.,1.-r*r))*.55);c+=vec3(.85,.88,.92)*disc*lit*uNight*(.75+.3*texture(uNoise,l*.12).g);}
     if(d.y>.015){vec2 p=d.xz/(d.y+.09);float n=cl(p);float oc=smoothstep(.15,.95,uWx.z);float k=smoothstep(mix(.53,.08,oc),mix(.78,.46,oc),n)*smoothstep(.015,mix(.16,.05,oc),d.y)*mix(.62,.9,oc);float n2=cl(p+uSunDir.xz*.09);vec3 cc=mix(mix(uHor*1.05,uSun*.30+uHor*.75,clamp(.55+(n-n2)*4.,0.,1.)),mix(uHor,uZen*.72,smoothstep(.3,.75,n))*(1.-.25*uWx.y),oc);c=mix(c,cc,k*mix(1.,.35,uNight));}
     oC=vec4(finish(c),1.);}`});
  const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=60;q.layers.enable(5);q.onBeforeRender=()=>{};
  q.setHour=h=>{sunDir(h,m.uniforms.uSunReal.value);sunDir((h+12)%24,m.uniforms.uMoon.value);const y=m.uniforms.uMoon.value;y.y=Math.max(y.y,.35);y.normalize()};
  return q}

function waveTexture(){const N=128,H=new Float32Array(N*N),W=[];let s=7;const r=()=>(s=Math.imul(s,1103515245)+12345&0x7fffffff)/0x7fffffff;
  for(let k=0;k<26;k++){const a=(r()-.5)*2.2+.6,f=2+Math.floor(r()*11);W.push([Math.round(Math.cos(a)*f),Math.round(Math.sin(a)*f),r()*6.28,1/Math.pow(f,1.05)])}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=0;for(const w of W)h+=w[3]*(1-Math.abs(Math.sin((x*w[0]+y*w[1])/N*3.14159*1+w[2]))*1.3);H[y*N+x]=h}
  const d=new Uint8Array(N*N*4);let mn=1e9,mx=-1e9;for(const h of H){mn=Math.min(mn,h);mx=Math.max(mx,h)}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=y*N+x,a=H[k],b=H[y*N+(x+1)%N],c=H[((y+1)%N)*N+x];d[k*4]=Math.max(0,Math.min(255,128+(a-b)*150));d[k*4+1]=Math.max(0,Math.min(255,128+(a-c)*150));d[k*4+2]=(a-mn)/(mx-mn)*255;d[k*4+3]=255}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}

export function waterMesh(ground){
  const P=[],X=[],R=[0,30,90,250,700,2000,6000,16000,42000],S=40;for(let k=0;k<R.length;k++)for(let i=0;i<=S;i++){const a=i/S*6.28318;P.push(Math.cos(a)*R[k],0,Math.sin(a)*R[k])}
  for(let k=0;k<R.length-1;k++)for(let i=0;i<S;i++){const a=k*(S+1)+i,b=a+S+1;X.push(a,a+1,b,a+1,b+1,b)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(X);
  const m=mat({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...ground.un,uWave:{value:waveTexture()}},vs:`out vec3 wp;void main(){wp=position+vec3(cameraPosition.x,0.,cameraPosition.z);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fs:GROUND_PICK+`in vec3 wp;uniform sampler2D uWave;
    vec3 seaCol(vec2 p){vec2 q=(p-vec2(-27000.,-23000.))/vec2(58000.,90000.);vec2 n=(p-vec2(-20480.,-22528.))/vec2(40960.,30720.);vec3 c=ed(n)<.499?textureLod(uSatN,n,1.).rgb:textureLod(uSatA,q,0.).rgb;float land=smoothstep(-.02,.06,c.r-c.b);c=mix(c,vec3(.10,.36,.42),land);float o=max(ed(q)-.5,0.)*30.;return mix(c,vec3(.035,.15,.225),clamp(o,0.,1.));}
    void main(){vec2 p=wp.xz;if(gap(p)||tun(vec3(p.x,-99.,p.y))>0.)discard;vec3 v=uCam-wp;float d=length(v);v/=d;float t=uTime;
     if(uSea.x>.5){vec2 e=(texture(uWave,p*.045+vec2(t*.018,t*.011)).rg-.5)*.9+(texture(uWave,p.yx*.0131-vec2(t*.006,-t*.009)).rg-.5)*1.1+(texture(uWave,p*.17+vec2(-t*.05,t*.038)).rg-.5)*.7;vec3 n=normalize(vec3(e.x*.62,-1.,e.y*.62)),r=refract(-v,n,1.333),o;if(dot(r,r)<.01){vec3 q=reflect(-v,n);o=veil(q)*1.25;}else{float s=max(dot(r,uSunDir),0.);o=skyBase(vec3(r.x,abs(r.y),r.z))*.8+uSun*(pow(s,420.)*9.+pow(s,24.)*.5);}oC=vec4(finish(seaTo(o,wp)),1.);return;}
     float k=1./(1.+d*.004);vec2 a=texture(uWave,p*.045+vec2(t*.018,t*.011)).rg-.5,b=texture(uWave,p.yx*.0131-vec2(t*.006,-t*.009)).rg-.5,c2=texture(uWave,p*.17+vec2(-t*.05,t*.038)).rg-.5;
     vec2 w=(a*.9+b*1.1+c2*.55*(1.-smoothstep(20.,90.,d)))*(.10+.34*k);vec3 n=normalize(vec3(w.x,1.,w.y));
     // closeness to land from the blurred mask of the painted ground
     vec2 q1=(p-uR2.xy)/uR2.z,q2=(p-uR3.xy)/uR3.z;float l=0.,e1=ed(q1),e2=ed(q2),ls=log2(float(textureSize(uL2,0).x)/512.);if(e2<.49)l=textureLod(uL3,q2,1.7+ls).a*(1.-smoothstep(.40,.49,e2));if(e1<.48)l=mix(textureLod(uL2,q1,3.9+ls).a,l,smoothstep(.36,.47,e1));
     float shal=smoothstep(.02,.42,l);
     vec3 r=reflect(-v,n);r.y=abs(r.y)+.01;float f=.022+.978*pow(1.-max(dot(n,v),0.),5.);f*=mix(1.,.72,smoothstep(200.,3000.,d));
     float sh=d<300.?shadowAt(wp,vec3(0.,1.,0.)):1.;vec3 body=lin(seaCol(p));body=mix(body,vec3(.24,.52,.47),shal*.5);vec3 o=body*(uSun*max(uSunDir.y,0.)*.62*(.4+.6*sh)+mix(uHor,uZen,.4)*.55+.004);
     o=mix(o,envAt(normalize(vec3(r.x,r.y+.015,r.z)),.08+.25*smoothstep(60.,900.,d)),f);float g=pow(max(dot(r,uSunDir),0.),mix(520.,130.,smoothstep(50.,1500.,d)));float sk=texture(uWave,p*.83+vec2(t*.09,-t*.07)).b*texture(uWave,p.yx*.57-vec2(t*.06,t*.05)).b;o+=uSun*g*3.2*sh*mix(.05,1.,smoothstep(.02,.34,f))*mix(1.,smoothstep(.16,.42,sk)*2.2,1.-smoothstep(40.,260.,d));o+=lampLight(wp,vec3(0.,1.,0.))*(.05+f*.9)*(.6+2.*w.x);
     float wv=texture(uWave,p*.09+vec2(t*.02,-t*.016)).b;float fo=smoothstep(.20,.36,l+wv*.13-.07+.03*sin(t*.9+p.x*.05+p.y*.04))*smoothstep(.40,.62,wv+.12);o=mix(o,(uSun*max(uSunDir.y,.0)*.55+ambient(vec3(0.,1.,0.)))*.8,fo*.75);
     oC=vec4(finish(fogTo(o,wp)),mix(1.,.62,shal*(1.-f)));}`});
  const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=70;q.layers.enable(5);return q}

export class Shadows{ // three cascades: around the feet, down the street, and the whole neighbourhood (refreshed only when needed)
  constructor(R,o){this.R=R;this.on=o.shadow>0;
    const dd=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);dd.compareFunction=THREE.LessEqualCompare;const dr=new THREE.WebGLRenderTarget(4,4,{depthTexture:dd});R.setRenderTarget(dr);R.clear();R.setRenderTarget(null);this.none=dd;C.uSh0.value=C.uSh1.value=C.uSh2.value=dd; // stand-in while the real maps are being drawn
    this.half=o.shHalf||[17,68,290];this.t=[];if(!this.on){C.uShOn.value=0;return}
    for(let k=0;k<3;k++){const n=o.shadow,d=new THREE.DepthTexture(n,n,THREE.UnsignedIntType);d.compareFunction=THREE.LessEqualCompare;d.minFilter=d.magFilter=THREE.LinearFilter;const rt=new THREE.WebGLRenderTarget(n,n,{depthTexture:d,generateMipmaps:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});const c=new THREE.OrthographicCamera(-1,1,1,-1,1,1200);c.layers.set(k===2?2:1);this.t.push({rt,c,x:1e9,z:1e9,dir:new THREE.Vector3(),n})}
    C.uShR.value.set(.034/2/this.half[0]+.6/o.shadow,.10/2/this.half[1]+.5/o.shadow,.34/2/this.half[2]+.5/o.shadow);this.M=new THREE.Matrix4();this.frame=0}
  place(k,x,y,z){const t=this.t[k],h=this.half[k],c=t.c,s=C.uSunDir.value,back=k===2?700:450;c.left=-h;c.right=h;c.top=h;c.bottom=-h;c.near=1;c.far=back+(k===2?500:220);c.up.set(0,1,0);if(Math.abs(s.y)>.98)c.up.set(0,0,1);
    c.position.set(0,0,0);c.lookAt(-s.x,-s.y,-s.z);c.updateMatrixWorld(true);const g=2*h/t.n;v.set(x,y,z).applyMatrix4(this.M.copy(c.matrixWorld).invert());v.x=Math.round(v.x/g)*g;v.y=Math.round(v.y/g)*g;v.applyMatrix4(c.matrixWorld);
    c.position.copy(v).addScaledVector(s,back);c.updateMatrixWorld(true);c.updateProjectionMatrix();[C.uSM0,C.uSM1,C.uSM2][k].value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);t.x=x;t.z=z;t.dir.copy(s)}
  /** (x,y,z) is the player, (cx,cz) the camera and (dx,dz) where it looks */
  render(scene,x,y,z,cx,cz,dx,dz,force){if(!this.on||C.uSunDir.value.y<.02)return;this.frame++;const R=this.R,U=[C.uSh0,C.uSh1,C.uSh2];
    for(let k=0;k<3;k++){const t=this.t[k];if(k===2&&!force&&!this.dirty){const m=Math.hypot(x-t.x,z-t.z)>30||t.dir.distanceTo(C.uSunDir.value)>.004;if(!m)continue}if(k===1&&!force&&this.frame%2&&Math.hypot(cx-this.lx1,cz-this.lz1)<20)continue;if(k===2)this.dirty=false;
      const f=k===2?0:this.half[k]*.72;if(k===1){this.lx1=cx;this.lz1=cz}this.place(k,k===2?x:cx+dx*f,y,k===2?z:cz+dz*f);C.uDepth.value=1;const q=U.map(u=>u.value);for(const u of U)u.value=this.none;R.setRenderTarget(t.rt);R.clear(true,true,false);R.render(scene,t.c);R.setRenderTarget(null);U.forEach((u,i)=>u.value=q[i]);U[k].value=t.rt.depthTexture;C.uDepth.value=0}}
}
/** a small picture of the surroundings in all directions, one side per frame, for glass, car paint and water */
export class Probe{
  constructor(R,size){this.R=R;this.on=size>0;this.f=0;const d=new THREE.WebGLCubeRenderTarget(2,{type:THREE.HalfFloatType});for(let k=0;k<6;k++){R.setRenderTarget(d,k);R.clear()}R.setRenderTarget(null);this.none=d.texture;C.uEnv.value=this.none;if(!this.on)return;
    this.rt=new THREE.WebGLCubeRenderTarget(size,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});this.cc=new THREE.CubeCamera(.4,12000,this.rt);this.cc.coordinateSystem=R.coordinateSystem;this.cc.updateCoordinateSystem();for(const c of this.cc.children)c.layers.set(5)}
  update(scene,x,y,z,n=1){if(!this.on)return;const R=this.R;this.cc.position.set(x,y,z);this.cc.updateMatrixWorld(true);C.uEnv.value=this.none;C.uEnvK.value=0;const s=C.uShOn.value;for(let k=0;k<n;k++){R.setRenderTarget(this.rt,this.f);R.clear();R.render(scene,this.cc.children[this.f]);this.f=(this.f+1)%6}R.setRenderTarget(null);C.uShOn.value=s;C.uEnv.value=this.rt.texture;C.uEnvK.value=1}
}
