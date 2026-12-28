// العالم: التضاريس، العشب، الأشجار، الصخور، الماء، السماء
const SIZE = 1280, N = 320, CELL = SIZE / N, G1 = N + 1, EDGE = 430;
const LAKES = [{x:70,z:60,r:34},{x:-210,z:-120,r:46},{x:180,z:-250,r:38},{x:-120,z:260,r:40}];
const ROCKS = [{x:-45,z:-30},{x:250,z:120}]; // صخرة الزمرة الأولى والثانية
const COLL = []; // دوائر تصادم
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
let seed=7; const srnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function vn(x,y){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
const fbm=(x,y)=>vn(x,y)*.55+vn(x*2.1+5,y*2.1)*.3+vn(x*4.3,y*4.3+9)*.15;

const HG=new Float32Array(G1*G1), TG=new Float32Array(G1*G1);
for(let j=0;j<G1;j++)for(let i=0;i<G1;i++){
  const x=i*CELL-SIZE/2,z=j*CELL-SIZE/2;let h=2.5+fbm(x*.007+20,z*.007)*11+fbm(x*.03,z*.03)*1.3,wet=0;
  for(const l of LAKES){const d=Math.hypot(x-l.x,z-l.z)*(1+.22*(vn(x*.04,z*.04)-.5)),t=sstep(l.r*2,l.r*.55,d);h=lerp(h,-2.4,t);wet=Math.max(wet,t)}
  const m=sstep(440,630,Math.hypot(x,z));h+=m*m*78*(.35+fbm(x*.012,z*.012));
  HG[j*G1+i]=h;TG[j*G1+i]=sstep(.5,.6,fbm(x*.022+100,z*.022))*(1-sstep(.45,.75,wet))*(1-m)*Math.min(...ROCKS.map(r=>sstep(20,36,Math.hypot(x-r.x-4,z-r.z-10))));
}
function samp(A,x,z){let u=clamp((x+SIZE/2)/CELL,0,N-.001),v=clamp((z+SIZE/2)/CELL,0,N-.001);const i=u|0,j=v|0;u-=i;v-=j;const k=j*G1+i;
  return (A[k]*(1-u)+A[k+1]*u)*(1-v)+(A[k+G1]*(1-u)+A[k+G1+1]*u)*v}
const hAt=(x,z)=>samp(HG,x,z), tallAt=(x,z)=>samp(TG,x,z);

const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(58,1,.12,1500);
const MOBILE=matchMedia('(pointer:coarse)').matches;
const renderer=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
scene.fog=new T.Fog(0xe8c890,60,520);
const sun=new T.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(MOBILE?1024:2048,MOBILE?1024:2048);
Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:260});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;
const hemi=new T.HemisphereLight(0xffffff,0x8a6a3c,1);scene.add(sun,sun.target,hemi);

const U={time:{value:0},sunDir:{value:new T.Vector3(0,1,0)},top:{value:new T.Vector3()},hor:{value:new T.Vector3()},sunC:{value:new T.Vector3()},
  night:{value:0},cloud:{value:.4},pc:{value:new T.Vector2()},pl:{value:new T.Vector3()},hmap:{value:null},fogN:{value:60},fogF:{value:520}};
{const d=new Uint16Array(G1*G1*4);for(let i=0;i<G1*G1;i++){d[i*4]=T.DataUtils.toHalfFloat(HG[i]);d[i*4+1]=T.DataUtils.toHalfFloat(TG[i])}
 const t=new T.DataTexture(d,G1,G1,T.RGBAFormat,T.HalfFloatType);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;U.hmap.value=t}
const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.03+3.1)*.27+ns(p*4.1+7.)*.15+ns(p*8.3)*.08;}
`;

// الأرض
{const g=new T.BufferGeometry(),p=new Float32Array(G1*G1*3),c=new Float32Array(G1*G1*3),ix=[];
 const dry=new T.Color('#b3925c'),olive=new T.Color('#9a8a50'),mud=new T.Color('#5e4a2e'),green=new T.Color('#66743a'),rock=new T.Color('#8b7a68'),q=new T.Color();
 for(let j=0;j<G1;j++)for(let i=0;i<G1;i++){const k=j*G1+i,h=HG[k],x=i*CELL-SIZE/2,z=j*CELL-SIZE/2;p.set([x,h,z],k*3);
  q.copy(dry).lerp(olive,sstep(.35,.7,fbm(x*.015,z*.015+50))).lerp(green,sstep(4,1.2,h)*.8).lerp(mud,sstep(1.1,.1,h)).lerp(rock,sstep(22,50,h));c.set([q.r,q.g,q.b],k*3);
  if(i<N&&j<N)ix.push(k,k+G1,k+1,k+1,k+G1,k+G1+1)}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
 const m=new T.MeshLambertMaterial({vertexColors:true});m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
  s.fragmentShader='varying vec3 vW;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float a=fb(vW.xz*.35),b=fb(vW.xz*3.),e=ns(vW.xz*22.);diffuseColor.rgb*=.62+.45*a+.3*b+.16*e;`)};
 const o=new T.Mesh(g,m);o.receiveShadow=true;scene.add(o)}

// العشب: يلتف حول اللاعب
{const COUNT=MOBILE?17000:52000,R=MOBILE?70:96,g=new T.InstancedBufferGeometry(),v=[],ix=[];
 for(let b=0;b<5;b++){const a=b*2.4,r=.05+b*.035,w=.022,x=Math.cos(a)*r,z=Math.sin(a)*r,px=-Math.sin(a*1.7)*w,pz=Math.cos(a*1.7)*w,l=.22+.1*(b%3),n=v.length/3,hh=.7+.3*((b*7)%5)/4;
  v.push(x-px,0,z-pz,x+px,0,z+pz,x*1.5-px*.8,hh*.55,z*1.5-pz*.8,x*1.5+px*.8,hh*.55,z*1.5+pz*.8,x+Math.cos(a)*l,hh,z+Math.sin(a)*l);ix.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4)}
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(v.map((_,i)=>i%3==1?1:0),3));g.setIndex(ix);
 const o=new Float32Array(COUNT*3);for(let i=0;i<COUNT;i++)o.set([srnd()*R,srnd()*R,srnd()],i*3);g.setAttribute('off',new T.InstancedBufferAttribute(o,3));g.instanceCount=COUNT;
 const m=new T.MeshLambertMaterial({side:T.DoubleSide});m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uT:U.time,uC:U.pc,uP:U.pl,uH:U.hmap});
  s.vertexShader='attribute vec3 off;uniform float uT;uniform vec2 uC;uniform vec3 uP;uniform sampler2D uH;varying vec3 vG;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   vec2 q=uC+mod(off.xy-uC+${R/2}.,${R}.)-${R/2}.;vec4 t=texture2D(uH,((q+${SIZE/2}.)/${CELL}.+.5)/${G1}.);
   float D=distance(q,uC),sz=mix(.27,1.05,t.g)*(.6+.8*off.z)*smoothstep(${R/2}.,${R*.36},D)*smoothstep(.35,.8,t.r);
   sz*=mix(.3,1.,smoothstep(.3,1.2,distance(q,uP.xz)))*mix(.12,1.,smoothstep(.6,3.2,distance(q,cameraPosition.xz)));
   vec2 sg=uP.xz-cameraPosition.xz;float sk=clamp(dot(q-cameraPosition.xz,sg)/max(dot(sg,sg),.01),0.,1.);sz*=mix(.4,1.,smoothstep(.3,1.5,distance(q,cameraPosition.xz+sg*sk)));
   float an=off.z*40.;mat2 r=mat2(cos(an),sin(an),-sin(an),cos(an));
   vec3 transformed=vec3(r*position.xz*(.42+sz*.75),0.).xzy;transformed.y=position.y*sz;
   float w=sin(uT*1.6+q.x*.25+q.y*.18)+.5*sin(uT*3.7+q.x*.9);transformed.xz+=vec2(.8,.5)*w*.09*position.y*position.y*sz;
   transformed+=vec3(q.x,t.r-.02,q.y);
   vec3 dry=vec3(.60,.40,.13),gr=vec3(.27,.27,.075);
   vG=mix(dry,gr,clamp(smoothstep(3.6,1.2,t.r)*.9+(off.z-.5)*.5,0.,1.))*mix(.45,1.25,position.y);`);
  s.fragmentShader='varying vec3 vG;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
 const o2=new T.Mesh(g,m);o2.frustumCulled=false;o2.receiveShadow=true;scene.add(o2)}

function mergeG(parts){let n=0;for(const p of parts)n+=p.p.length;const P=new Float32Array(n),Nn=new Float32Array(n),C=new Float32Array(n);let o=0;
 for(const p of parts){P.set(p.p,o);Nn.set(p.n,o);C.set(p.c,o);o+=p.p.length}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Nn,3));g.setAttribute('color',new T.BufferAttribute(C,3));return g}
function part(geo,color,vary=.2){const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position.array,c=new Float32Array(p.length),q=new T.Color(color);
 for(let i=0;i<p.length;i+=3){const v=1-vary/2+vary*srnd();c[i]=q.r*v;c[i+1]=q.g*v;c[i+2]=q.b*v}return{p,n:g.attributes.normal.array,c}}
function limb(a,b,r1,r2,col){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),g=new T.CylinderGeometry(r2,r1,d.length(),7,1);
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));const m=A.add(B).multiplyScalar(.5);g.translate(m.x,m.y,m.z);return part(g,col,.12)}
function leaves(cx,cy,cz,rx,ry,n,col,s){const p=[],nn=[],c=[],q=new T.Color(col);
 for(let i=0;i<n;i++){const a=srnd()*6.283,r=Math.sqrt(srnd()),u=srnd()*2-1,x=cx+Math.cos(a)*r*rx,z=cz+Math.sin(a)*r*rx,y=cy+u*ry*Math.sqrt(1-r*r*.85),sh=.5+.5*(u*.5+.5)+.25*srnd();
  for(let k=0;k<3;k++){const b=a+k*2.1+srnd();p.push(x+Math.cos(b)*s*(.6+srnd()),y+(srnd()-.5)*s*.8,z+Math.sin(b)*s*(.6+srnd()));const N3=new T.Vector3((x-cx)/rx*.7,.8+u*.5,(z-cz)/rx*.7).normalize();nn.push(N3.x,N3.y,N3.z);c.push(q.r*sh,q.g*sh,q.b*sh)}}
 return{p,n:nn,c}}
function inst(geo,mat,list,shadow=true){const m=new T.InstancedMesh(geo,mat,list.length),o=new T.Object3D();list.forEach((l,i)=>{o.position.set(l.x,l.y,l.z);o.rotation.set(l.rx||0,l.ry||0,l.rz||0);const s=l.s||1;o.scale.set(l.sx||s,l.sy||s,l.sz||s);o.updateMatrix();m.setMatrixAt(i,o.matrix)});
 m.castShadow=shadow;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m}
const free=(x,z,pad=0)=>hAt(x,z)>1.6&&Math.hypot(x,z)<EDGE+pad&&ROCKS.every(r=>Math.hypot(x-r.x,z-r.z)>24);
const TREES=[];
{const vc=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),bark='#6d5640',n=MOBILE?320:620;
 const mk=v=>{const P=[],h=4.3+v*.7,k=5+v;P.push(limb([0,-.6,0],[.25,h*.45,.1],.34,.24,bark));
  for(let i=0;i<k;i++){const a=i/k*6.283+v,r=2+srnd()*1.6,e=[Math.cos(a)*r,h+srnd()*.7,Math.sin(a)*r],m=[Math.cos(a)*r*.45+.2,h*.74,Math.sin(a)*r*.45+.1];
   P.push(limb([.25,h*.43,.1],m,.17,.1,bark),limb(m,e,.1,.04,bark),leaves(e[0],e[1]+.3,e[2],2.1,.42,n/2|0,v?'#6f7a35':'#5f7032',.2))}
  P.push(leaves(.1,h+.95,0,3.4,.5,n*1.5|0,'#67772f',.21));return mergeG(P)};
 for(let v=0;v<2;v++){const L=[];while(L.length<62){const x=(srnd()-.5)*2*EDGE,z=(srnd()-.5)*2*EDGE;if(!free(x,z,30)||fbm(x*.01+9,z*.01)<.4)continue;const s=.8+srnd()*.65;L.push({x,z,y:hAt(x,z),ry:srnd()*6.28,s});COLL.push({x,z,r:.42*s});TREES.push({x,z})}inst(mk(v),vc,L)}
 // شجيرات
 const B=[];while(B.length<230){const x=(srnd()-.5)*880,z=(srnd()-.5)*880;if(free(x,z,20))B.push({x,z,y:hAt(x,z)-.1,ry:srnd()*6,s:.5+srnd()*.8})}
 inst(mergeG([leaves(0,.55,0,.95,.6,MOBILE?160:300,'#75773a',.15),limb([0,-.2,0],[.2,.7,.1],.05,.02,bark),limb([0,-.2,0],[-.3,.6,-.1],.04,.02,bark)]),vc,B);
 // صخور
 const rg=new T.IcosahedronGeometry(1,7);{const p=rg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.72+.4*fbm(x*1.7+4+z,y*1.7+z*1.3)+.12*vn(x*7+z*5,y*7);p.setXYZ(i,x*k,y*k,z*k)}{rg.computeVertexNormals();const M={},n=rg.attributes.normal,K=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();for(let i=0;i<p.count;i++){const a=M[K(i)]??=[0,0,0];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i)}for(let i=0;i<p.count;i++){const a=M[K(i)],l=Math.hypot(...a);n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l)}}}
 const rm=new T.MeshLambertMaterial({color:'#a58d72'});rm.onBeforeCompile=s=>{s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(instanceMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 vW;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=.45+.55*fb(vW.xz*.9+vW.y*.7)+.4*fb(vec2(vW.y*5.,vW.x+vW.z));')};
 const L=[];for(let i=0;i<150;){const x=(srnd()-.5)*900,z=(srnd()-.5)*900;if(!free(x,z,40))continue;const s=.25+srnd()**3*2.2;L.push({x,z,y:hAt(x,z)+s*.1,ry:srnd()*6,rx:srnd(),s});if(s>.6)COLL.push({x,z,r:s*.85});i++}
 for(const r of ROCKS){const y=hAt(r.x,r.z),add=(x,dy,z,sx,sy,sz,rx=0,ry=0,c)=>{L.push({x:r.x+x,z:r.z+z,y:y+dy,sx,sy,sz,rx,ry});if(c)COLL.push({x:r.x+x,z:r.z+z,r:c})};
  add(0,2.6,-3,7,6,6,0,.3,6);add(5,1.6,-7,5,4.5,5,0,1,4.8);add(-6,1.2,-5,5,4,4.5,.2,2,4.5);add(1,7.3,2.5,3.4,1.1,8,-.24,.1);add(-2.5,.8,4,3,2.4,2.6,0,.6,2.6);add(8,.4,1,2.2,1.8,2,0,2,2);add(-10,.4,1,2,1.4,2.4,0,1,2)}
 inst(rg,rm,L)}

// الماء
const FOGV=`uniform vec3 hor;uniform float fogN,fogF;`;
{const m=new T.ShaderMaterial({transparent:true,uniforms:{...U},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
 fragmentShader:`varying vec3 w;uniform float time,night;uniform vec3 sunDir,top,sunC;uniform sampler2D hmap;${FOGV}${NOISE}
 void main(){float dep=-texture2D(hmap,((w.xz+${SIZE/2}.)/${CELL}.+.5)/${G1}.).r;if(dep<-.15)discard;vec3 V=normalize(cameraPosition-w);float d=distance(cameraPosition,w);
 vec2 p=w.xz*1.1;float t=time*.5,e=.12;float a=fb(p+t),b=fb(p+vec2(e,0)+t)-a,c=fb(p+vec2(0,e)+t)-a;float a2=fb(p*3.-t*1.3),b2=fb(p*3.+vec2(e,0)-t*1.3)-a2;
 vec3 n=normalize(vec3(-(b+b2*.5)*1.1,1.,-(c+b2*.4)*1.1));float f=.08+.92*pow(1.-max(dot(n,V),0.),4.);vec3 R=reflect(-V,n);
 vec3 sky=mix(hor,top,smoothstep(0.,.6,R.y));vec3 deep=mix(vec3(.30,.25,.15),vec3(.07,.15,.15),smoothstep(0.,1.6,dep))*mix(1.,.2,night);
 vec3 col=mix(deep,sky,f)+sunC*pow(max(dot(R,sunDir),0.),220.)*1.4;col+=.12*(1.-night)*smoothstep(.16,.0,abs(dep-.08-.05*sin(time+a*9.)));
 col=mix(col,hor,smoothstep(fogN,fogF,d));gl_FragColor=vec4(col,clamp(.35+dep*1.6+f*.4,0.,.96));}`});
 for(const l of LAKES){const o=new T.Mesh(new T.PlaneGeometry(l.r*4,l.r*4).rotateX(-Math.PI/2),m);o.position.set(l.x,0,l.z);scene.add(o)}}

// السماء
const sky=new T.Mesh(new T.SphereGeometry(1200,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{...U},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 top,sunDir,sunC;uniform float night,cloud,time;${FOGV}${NOISE}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.62));float s=max(dot(v,sunDir),0.);
 c+=sunC*(pow(s,6.)*.18+pow(s,60.)*.3)*(1.-night*.8);c=mix(c,mix(vec3(1.,.96,.84),vec3(.93,.95,1.),night),smoothstep(.99935,.9996,s));
 if(night>.05&&v.y>0.){vec2 g=v.xz/(v.y+.35)*70.;vec2 i=floor(g);float h=h21(i);float st=step(.93,h)*smoothstep(.28,.0,length(fract(g)-.5-.3*(vec2(h21(i+3.),h21(i+9.))-.5)));c+=st*night*y*(.6+.5*sin(time*2.+h*90.));c+=night*.06*fb(v.xz*5.+v.y*3.)*smoothstep(.5,.0,abs(v.x*.6+v.z*.5));}
 if(v.y>.02){vec2 p=v.xz/(v.y+.12)*1.1+time*.006;float k=smoothstep(1.-cloud-.18,1.-cloud+.25,fb(p*1.3)+.12)*smoothstep(.02,.22,v.y);vec3 cc=mix(mix(hor,vec3(1.),.45)*mix(1.,.86,fb(p*4.)),top*1.4,night*.85);c=mix(c,cc+sunC*pow(s,8.)*.25,k*.8);}
 gl_FragColor=vec4(c,1.);}`}));sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);

// دورة اليوم: 0 منتصف الليل، .25 شروق، .5 ظهر، .75 غروب
const KEY=[[0,'#0a1230','#1c2a4a','#9db8ff',1.1,.75],[.2,'#141d44','#4a4260','#8fa0e0',.7,.75],[.26,'#5d82b8','#f0a56c','#ffb070',1.5,.8],[.34,'#4f90cf','#ecd3a2','#ffe0b0',2.9,1.1],[.5,'#3d86cf','#dfe0cf','#fff3dc',3.5,1.3],[.66,'#4a86c4','#eccf98','#ffdca0',3,1.1],[.745,'#4c5a94','#f28a4a','#ff9048',1.8,.75],[.8,'#1e2450','#7a4a5c','#a090d0',.7,.75],[1,'#0a1230','#1c2a4a','#9db8ff',1.1,.75]]
 .map(k=>({t:k[0],top:srgb(k[1]),hor:srgb(k[2]),sun:srgb(k[3]),i:k[4],h:k[5]}));
function srgb(h){const n=parseInt(h.slice(1),16);return new T.Vector3((n>>16)/255,(n>>8&255)/255,(n&255)/255)}
let nightK=0;
function setSky(tod,rain,px,py,pz){let i=0;while(KEY[i+1].t<tod)i++;const a=KEY[i],b=KEY[i+1],t=(tod-a.t)/(b.t-a.t),gray=new T.Vector3(.5,.52,.54);
 nightK=1-sstep(.2,.27,tod)*(1-sstep(.74,.81,tod));gray.multiplyScalar(1-.75*nightK);
 U.top.value.lerpVectors(a.top,b.top,t).lerp(gray,rain*.7);U.hor.value.lerpVectors(a.hor,b.hor,t).lerp(gray,rain*.6);U.sunC.value.lerpVectors(a.sun,b.sun,t).multiplyScalar(1-rain*.7);
 const day=tod>.23&&tod<.78,an=day?(tod-.23)/.55*Math.PI:((tod<.5?tod+1:tod)-.78)/.45*Math.PI;
 U.sunDir.value.set(Math.cos(an),Math.max(.06,Math.sin(an)),.42).normalize();U.night.value=nightK;U.cloud.value=.38+rain*.5;
 const s=lerp(1,.35,rain);sun.intensity=lerp(a.i,b.i,t)*s;hemi.intensity=lerp(a.h,b.h,t)*2.1;const S=U.sunC.value,H=U.hor.value,Tp=U.top.value;
 sun.color.setRGB(S.x,S.y,S.z,T.SRGBColorSpace);hemi.color.setRGB(lerp(Tp.x,1,.45),lerp(Tp.y,1,.45),lerp(Tp.z,1,.45),T.SRGBColorSpace);hemi.groundColor.setRGB(.5*H.x,.42*H.y,.3*H.z,T.SRGBColorSpace);
 scene.fog.color.setRGB(H.x,H.y,H.z,T.SRGBColorSpace);scene.fog.far=U.fogF.value=lerp(640,260,rain);scene.fog.near=U.fogN.value=lerp(50,20,rain);
 const c=2;px=Math.round(px/c)*c;pz=Math.round(pz/c)*c;sun.target.position.set(px,py,pz);sun.position.copy(U.sunDir.value).multiplyScalar(120).add(sun.target.position);sky.position.copy(camera.position)}

// المطر
const rainM=(()=>{const n=1400,p=new Float32Array(n*6);for(let i=0;i<n;i++){const x=rnd(-14,14),y=rnd(0,14),z=rnd(-14,14);p.set([x,y,z,x+.03,y+.45,z],i*6)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
 const m=new T.LineSegments(g,new T.LineBasicMaterial({color:'#cfdcea',transparent:true,opacity:.35}));m.frustumCulled=false;m.visible=false;scene.add(m);return m})();
