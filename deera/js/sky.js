// Time of day, weather haze, sky dome, sea and shadow maps.
import*as THREE from'../vendor/three.module.min.js';
import{mat,common as C}from'./shaders.js';
import{GROUND_PICK}from'./ground.js';

// colours by sun height in degrees: [height, sun rgb, zenith rgb, horizon rgb, bounce rgb, glow rgb, exposure]
const K=[
 [-20,[.0,.0,.0],[.006,.010,.030],[.040,.042,.070],[.020,.020,.030],[.0,.0,.0],1.55],
 [-10,[.0,.0,.0],[.016,.026,.075],[.110,.090,.130],[.040,.036,.048],[.06,.03,.02],1.45],
 [-4,[.0,.0,.0],[.060,.090,.210],[.420,.270,.260],[.110,.090,.095],[.45,.20,.08],1.25],
 [1,[1.15,.42,.14],[.120,.190,.390],[.860,.520,.330],[.210,.160,.130],[1.05,.48,.16],1.08],
 [8,[2.35,1.30,.62],[.150,.270,.560],[.900,.700,.500],[.340,.270,.200],[1.00,.62,.30],1.0],
 [20,[3.05,2.35,1.58],[.150,.320,.690],[.720,.750,.740],[.420,.350,.270],[.70,.55,.38],.94],
 [45,[3.35,2.95,2.40],[.130,.320,.740],[.640,.740,.800],[.480,.410,.330],[.40,.36,.30],.88],
 [90,[3.45,3.10,2.60],[.120,.310,.740],[.620,.730,.800],[.500,.430,.350],[.35,.32,.28],.86]];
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
     if(uNight>.05&&d.y>0.){vec2 s=vec2(atan(d.z,d.x)*60.,asin(d.y)*60.);vec2 i=floor(s);float h=hash1(i);vec2 f=fract(s)-.5+(vec2(hash1(i+7.),hash1(i+13.))-.5)*.6;float st=step(.93,h)*smoothstep(.16*h,.0,length(f*vec2(cos(asin(d.y)),1.)))*(.6+.4*sin(uTime*2.+h*90.));c+=st*uNight*uNight*vec3(.55,.6,.7)*smoothstep(.03,.35,d.y);}
     float a=dot(d,uSunReal);c+=vec3(1.,.86,.62)*smoothstep(.99985,.99994,a)*14.*smoothstep(-.03,.02,uSunReal.y)*(1.-uNight*.2);
     float mo=dot(d,uMoon);if(uNight>.05&&mo>.9985){vec3 u=normalize(cross(uMoon,vec3(0.,1.,0.))),w=cross(u,uMoon);vec2 l=vec2(dot(d,u),dot(d,w))/.0125;float r=length(l);float disc=smoothstep(1.,.93,r);float lit=smoothstep(-.15,.25,l.x*.8+sqrt(max(0.,1.-r*r))*.55);c+=vec3(.85,.88,.92)*disc*lit*uNight*(.75+.3*texture(uNoise,l*.12).g);}
     if(d.y>.015){vec2 p=d.xz/(d.y+.09);float n=cl(p);float k=smoothstep(.53,.78,n)*smoothstep(.015,.16,d.y)*.62;float n2=cl(p+uSunDir.xz*.09);vec3 cc=mix(uHor*1.05,uSun*.30+uHor*.75,clamp(.55+(n-n2)*4.,0.,1.));c=mix(c,cc,k*mix(1.,.35,uNight));}
     oC=vec4(finish(c),1.);}`});
  const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=60;q.onBeforeRender=()=>{};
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
    void main(){vec2 p=wp.xz;vec3 v=uCam-wp;float d=length(v);v/=d;float t=uTime;
     float k=1./(1.+d*.004);vec2 a=texture(uWave,p*.045+vec2(t*.018,t*.011)).rg-.5,b=texture(uWave,p.yx*.0131-vec2(t*.006,-t*.009)).rg-.5,c2=texture(uWave,p*.17+vec2(-t*.05,t*.038)).rg-.5;
     vec2 w=(a*.9+b*1.1+c2*.55*(1.-smoothstep(20.,90.,d)))*(.10+.34*k);vec3 n=normalize(vec3(w.x,1.,w.y));
     // closeness to land from the blurred mask of the painted ground
     vec2 q1=(p-uR1.xy)/uR1.z,q2=(p-uR2.xy)/uR2.z;float l=0.;float ls=log2(float(textureSize(uL1,0).x)/512.);if(ed(q1)<.48)l=textureLod(uL1,q1,3.4+ls).a;else if(ed(q2)<.48)l=textureLod(uL2,q2,1.6+ls).a;
     float shal=smoothstep(.02,.42,l);
     vec3 r=reflect(-v,n);r.y=abs(r.y)+.01;float f=.022+.978*pow(1.-max(dot(n,v),0.),5.);f*=mix(1.,.72,smoothstep(200.,3000.,d));
     float sh=d<300.?shadowAt(wp,vec3(0.,1.,0.)):1.;vec3 body=lin(seaCol(p));body=mix(body,vec3(.24,.52,.47),shal*.5);vec3 o=body*(uSun*max(uSunDir.y,0.)*.62*(.4+.6*sh)+mix(uHor,uZen,.4)*.55+.004);
     o=mix(o,skyBase(r),f);float g=pow(max(dot(r,uSunDir),0.),mix(520.,130.,smoothstep(50.,1500.,d)));o+=uSun*g*3.2*sh;o+=lampLight(wp,vec3(0.,1.,0.))*(.05+f*.9)*(.6+2.*w.x);
     float wv=texture(uWave,p*.09+vec2(t*.02,-t*.016)).b;float fo=smoothstep(.20,.36,l+wv*.13-.07+.03*sin(t*.9+p.x*.05+p.y*.04))*smoothstep(.40,.62,wv+.12);o=mix(o,(uSun*max(uSunDir.y,.0)*.55+ambient(vec3(0.,1.,0.)))*.8,fo*.75);
     oC=vec4(finish(fogTo(o,wp)),mix(1.,.62,shal*(1.-f)));}`});
  const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=70;return q}

export class Shadows{ // two cascades around the player; the wide one is refreshed only when needed
  constructor(R,o){this.R=R;this.on=o.shadow>0;
    const dd=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);dd.compareFunction=THREE.LessEqualCompare;const dr=new THREE.WebGLRenderTarget(4,4,{depthTexture:dd});R.setRenderTarget(dr);R.clear();R.setRenderTarget(null);this.none=dd;C.uSh0.value=C.uSh1.value=dd; // stand-in while the real maps are being drawn
    this.sizes=[o.shadow,o.shadow];this.half=[o.shNear||34,o.shFar||230];this.t=[];if(!this.on){C.uShOn.value=0;return}
    for(let k=0;k<2;k++){const n=this.sizes[k],d=new THREE.DepthTexture(n,n,THREE.UnsignedIntType);d.compareFunction=THREE.LessEqualCompare;d.minFilter=d.magFilter=THREE.LinearFilter;const rt=new THREE.WebGLRenderTarget(n,n,{depthTexture:d,generateMipmaps:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});const c=new THREE.OrthographicCamera(-1,1,1,-1,1,1200);c.layers.set(k?2:1);this.t.push({rt,c,x:1e9,z:1e9,dir:new THREE.Vector3(),n})}
    C.uSh0.value=this.t[0].rt.depthTexture;C.uSh1.value=this.t[1].rt.depthTexture;this.M=new THREE.Matrix4();this.frame=0}
  place(k,x,y,z){const t=this.t[k],h=this.half[k],c=t.c,s=C.uSunDir.value;c.left=-h;c.right=h;c.top=h;c.bottom=-h;c.near=1;c.far=k?1100:420;c.up.set(0,1,0);if(Math.abs(s.y)>.98)c.up.set(0,0,1);
    c.position.set(0,0,0);c.lookAt(-s.x,-s.y,-s.z);c.updateMatrixWorld(true);const g=2*h/t.n;v.set(x,y,z).applyMatrix4(this.M.copy(c.matrixWorld).invert());v.x=Math.round(v.x/g)*g;v.y=Math.round(v.y/g)*g;v.applyMatrix4(c.matrixWorld);
    c.position.copy(v).addScaledVector(s,k?600:200);c.updateMatrixWorld(true);c.updateProjectionMatrix();(k?C.uSM1:C.uSM0).value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);t.x=x;t.z=z;t.dir.copy(s)}
  render(scene,x,y,z,force){if(!this.on||C.uSunDir.value.y<.02)return;this.frame++;const R=this.R;
    for(let k=0;k<2;k++){const t=this.t[k];if(k&&!force&&!this.dirty){const m=Math.hypot(x-t.x,z-t.z)>26||t.dir.distanceTo(C.uSunDir.value)>.004;if(!m)continue}if(k)this.dirty=false;
      this.place(k,x,y,z);C.uDepth.value=1;const q=[C.uSh0.value,C.uSh1.value];C.uSh0.value=C.uSh1.value=this.none;R.setRenderTarget(t.rt);R.clear(true,true,false);R.render(scene,t.c);R.setRenderTarget(null);C.uSh0.value=q[0];C.uSh1.value=q[1];C.uDepth.value=0}}
}
