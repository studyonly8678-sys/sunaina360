'use strict';
// المحرك: رياضيات، إضاءة وضباب مشترك، ظل بمستويين، معالجة صورة نهائية، وجودة تلقائية
const T=THREE,V3=T.Vector3,PI=Math.PI,TAU=PI*2;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)},damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),wrapA=a=>{a=(a+PI)%TAU;return a<0?a+PI:a-PI};
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],chance=p=>Math.random()<p;
const mkR=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const MOBILE=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent),CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* الجودة */
const PRESETS=[
 {n:'خفيفة',px:1,sh:1024,casc:1,msaa:0,bloom:0,shafts:0,grass:.30,gR:46,shell:0,hair:.38,lod:.62,tree:.7,refl:0,shR:26,soft:0},
 {n:'متوسطة',px:1.35,sh:1536,casc:1,msaa:4,bloom:1,shafts:0,grass:.55,gR:64,shell:5,hair:.6,lod:.85,tree:.9,refl:0,shR:32,soft:1},
 {n:'عالية',px:1.75,sh:2048,casc:2,msaa:4,bloom:1,shafts:1,grass:1,gR:86,shell:9,hair:1,lod:1.15,tree:1.15,refl:0,shR:38,soft:1},
 {n:'خرافية',px:2,sh:3072,casc:2,msaa:4,bloom:1,shafts:1,grass:1.55,gR:104,shell:13,hair:1,lod:1.6,tree:1.5,refl:1,shR:44,soft:1}];
let QI=MOBILE?1:2,QP=PRESETS[QI];

const canvas=$('#c'),renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.info.autoReset=false;
const HDR=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.12,2600);scene.fog=new T.Fog(0xcccccc,10,1000);
const sun=new T.DirectionalLight(0xffffff,3),sun2=new T.DirectionalLight(0xffffff,0),hemi=new T.HemisphereLight(0xbcd4ff,0x8a6a40,1);
for(const l of[sun,sun2]){l.castShadow=true;scene.add(l,l.target)}scene.add(hemi);
const FARR=170;
function setShadow(){for(const[l,r,s]of[[sun,QP.shR,QP.sh],[sun2,FARR,Math.min(2048,QP.sh)]]){const c=l.shadow.camera;c.left=c.bottom=-r;c.right=c.top=r;c.near=1;c.far=l==sun?170:900;c.updateProjectionMatrix();l.shadow.mapSize.set(s,s);l.shadow.radius=l==sun?1.6:1.3;l.shadow.bias=l==sun?-.00016:-.0012;l.shadow.normalBias=l==sun?.034:.35;if(l.shadow.map){l.shadow.map.dispose();l.shadow.map=null}}
  sun2.castShadow=QP.casc>1;sun2.shadow.autoUpdate=false;sun2.shadow.needsUpdate=true}

/* متغيرات مشتركة لكل المواد */
const U={uT:{value:0},uNr:{value:new T.Vector2},uPc:{value:new T.Vector4(0,0,-1,.1)},uWind:{value:new T.Vector4(1,0,.5,0)},uSunD:{value:new V3(0,1,0)},uSunC:{value:new V3(1,1,1)},uFogA:{value:new V3(.7,.8,.9)},uFogB:{value:new V3(1,.9,.7)},uFogP:{value:new T.Vector4(.0011,.012,0,.94)},uAmbS:{value:new V3(.5,.6,.8)},uAmbG:{value:new V3(.3,.25,.2)},uWet:{value:0},uDry:{value:0},uNight:{value:0},uPl:{value:new V3},uShM:{value:null},uShX:{value:new T.Matrix4},uFl:{value:0},uPo:{value:new T.Vector4(0,0,-1,0)}};
const NOISE=`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float n21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float n31(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb2(vec2 p){return n21(p)*.5+n21(p*2.03+7.1)*.27+n21(p*4.1+3.7)*.15+n21(p*8.3)*.08;}
vec3 worl(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z),q=i+g;float h=h31(q);vec3 o=vec3(h,fract(h*57.31),fract(h*113.7))*.8+.1;vec3 r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
`;
/* ضباب بلون السماء حسب اتجاه الشمس + ظل بمستويين */
const FOGF=`
uniform vec3 uSunD,uFogA,uFogB;uniform vec4 uFogP;
vec3 fogCol(vec3 d){float s=max(dot(normalize(vec3(d.x,d.y*.6,d.z)),uSunD),0.);return mix(uFogA,uFogB,clamp(pow(s,5.)*.55+pow(s,40.)*.45,0.,1.));}
float fogAmt(vec3 v,float camY){float l=length(v),k=uFogP.y*v.y;float t=abs(k)>1e-3?(1.-exp(-k))/k:1.;return min(1.-exp(-uFogP.x*l*t*exp(-uFogP.y*max(camY,0.))),uFogP.w);}
`;
{const C=T.ShaderChunk;
 C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif';C.fog_vertex='#ifdef USE_FOG\nvFogV=mvPosition.xyz*mat3(viewMatrix);\n#endif';
 C.fog_pars_fragment='#ifdef USE_FOG\nvarying vec3 vFogV;'+FOGF+'\n#endif';C.fog_fragment='#ifdef USE_FOG\n{vec3 fd=normalize(vFogV);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogCol(fd),fogAmt(vFogV,cameraPosition.y));}\n#endif';
 const a=C.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),b=C.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
 C.lights_fragment_begin=C.lights_fragment_begin.slice(0,a)+`#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
 DirectionalLight directionalLight=directionalLights[0];float shK=1.;
 getDirectionalLightInfo(directionalLight,directLight);
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
 if(receiveShadow){vec3 sc=vDirectionalShadowCoord[0].xyz;vec2 e=abs(sc.xy-.5);float w=smoothstep(.40,.49,max(e.x,e.y));
  if(w<1.)shK=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
  #if NUM_DIR_LIGHT_SHADOWS > 1
  float s2=1.;if(w>0.){vec2 e2=abs(vDirectionalShadowCoord[1].xy-.5);s2=mix(getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]),1.,smoothstep(.42,.49,max(e2.x,e2.y)));}shK=mix(shK,s2,w);
  #else
  shK=mix(shK,1.,w);
  #endif
  }
 #endif
 directLight.color*=shK;
 RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#endif
`+C.lights_fragment_begin.slice(b)}
// تعديل مادة جاهزة: rep = [[نص, بديل, 'v'|'f'],...]
function patch(m,key,uni,vs,fs,vh='',fh=''){m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,uni);s.vertexShader=vh+'\n'+s.vertexShader;s.fragmentShader=fh+'\n'+s.fragmentShader;
  for(const[a,b]of vs){if(!s.vertexShader.includes(a))console.warn('vs?',key,a);s.vertexShader=s.vertexShader.replace(a,()=>b)}for(const[a,b]of fs){if(!s.fragmentShader.includes(a))console.warn('fs?',key,a);s.fragmentShader=s.fragmentShader.replace(a,()=>b)}m.userData.sh=s};return m}

/* المعالجة النهائية */
const TONE=`
vec3 agx(vec3 v){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
 v=m*max(v,1e-6);v=clamp((log2(v)+12.47393)/16.5,0.,1.);vec3 a=v*v,b=a*a;v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;
 v=pow(max(v,0.),vec3(1.36));float l=dot(v,vec3(.2126,.7152,.0722));v=l+(v-l)*uGr.x;
 const mat3 n=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return max(n*v,0.);}
`;
const FSQ={g:(()=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));return g})(),cam:new T.OrthographicCamera(-1,1,1,-1,0,1),s:new T.Scene};
FSQ.m=new T.Mesh(FSQ.g,null);FSQ.m.frustumCulled=false;FSQ.s.add(FSQ.m);
const pass=(fs,uni)=>new T.ShaderMaterial({uniforms:uni,vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vUv;\n'+fs,depthTest:false,depthWrite:false,toneMapped:false});
const blit=(m,rt)=>{FSQ.m.material=m;renderer.setRenderTarget(rt);renderer.render(FSQ.s,FSQ.cam)};
const PP={rt:null,b:[],down:pass('uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(t,vUv+px*vec2(-1,-1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px*vec2(1,1)).rgb;c=min(c*.25,vec3(30.));float l=max(c.r,max(c.g,c.b));if(th>0.)c*=smoothstep(th*.55,th*1.7,l);gl_FragColor=vec4(c,1.);}',{t:{value:null},px:{value:new T.Vector2},th:{value:0}}),
 up:pass('uniform sampler2D t,t2;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,vUv).rgb*4.;c+=(texture2D(t,vUv+px*vec2(1,0)).rgb+texture2D(t,vUv-px*vec2(1,0)).rgb+texture2D(t,vUv+px*vec2(0,1)).rgb+texture2D(t,vUv-px*vec2(0,1)).rgb)*2.;c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb;gl_FragColor=vec4(c/16.*k+texture2D(t2,vUv).rgb,1.);}',{t:{value:null},t2:{value:null},px:{value:new T.Vector2},k:{value:1}}),
 ray:pass('uniform sampler2D t;uniform vec3 s;void main(){vec2 d=(s.xy-vUv)*.92/22.;vec2 p=vUv+d*fract(sin(dot(vUv,vec2(12.9898,78.233)))*43758.5453);vec3 c=vec3(0.);float w=1.;for(int i=0;i<22;i++){c+=min(texture2D(t,p).rgb,vec3(4.))*w;w*=.945;p+=d;}gl_FragColor=vec4(c/22.*s.z,1.);}',{t:{value:null},s:{value:new V3}}),
 fin:pass('uniform sampler2D t,tb,tr;uniform vec4 uGr,uFx;uniform vec3 uTint;uniform float uTm,uEx;'+TONE+`
 void main(){vec2 q=vUv-.5;vec3 c=texture2D(t,vUv).rgb;
  if(uFx.y>0.){vec2 o=q*uFx.y*dot(q,q);c.r=texture2D(t,vUv+o).r;c.b=texture2D(t,vUv-o).b;}
  c+=texture2D(tb,vUv).rgb*uFx.x+texture2D(tr,vUv).rgb*uFx.z;c*=uEx*uTint;
  c=agx(c);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l)*vec3(.92,.98,1.1),c,uGr.y);
  c*=1.-uGr.z*smoothstep(.12,.62,dot(q,q)*1.35);c=mix(c,c*vec3(1.06,.5,.42),uFx.w*smoothstep(.08,.5,dot(q,q)));
  c=pow(c,vec3(1.));c+=(fract(sin(dot(vUv*917.+uTm,vec2(12.9898,78.233)))*43758.5453)-.5)/190.;gl_FragColor=vec4(c,1.);}`,{t:{value:null},tb:{value:null},tr:{value:null},uGr:{value:new T.Vector4(1.30,1,.24,0)},uFx:{value:new T.Vector4(.0,0,0,0)},uTint:{value:new V3(1,1,1)},uTm:{value:0},uEx:{value:1}})};
const BLACK=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);BLACK.needsUpdate=true;
let VW=1,VH=1,PXR=1,dynR=1,FOVK=1;
function size(){VW=innerWidth;VH=innerHeight;PXR=Math.min(devicePixelRatio||1,QP.px)*dynR;renderer.setPixelRatio(PXR);renderer.setSize(VW,VH,false);camera.aspect=VW/VH;camera.updateProjectionMatrix();
  const w=Math.max(2,VW*PXR|0),h=Math.max(2,VH*PXR|0);PP.rt?.dispose();PP.b.forEach(r=>r.dispose());PP.b=[];PP.r?.dispose();PP.r=null;PP.rt=null;if(!HDR)return;
  const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false};PP.rt=new T.WebGLRenderTarget(w,h,{...o,samples:QP.msaa});
  if(QP.bloom){let a=w,b=h;for(let i=0;i<(MOBILE?4:5);i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);PP.b.push(new T.WebGLRenderTarget(a,b,{...o,depthBuffer:false}))}PP.b.u=PP.b.slice(0,-1).map(r=>new T.WebGLRenderTarget(r.width,r.height,{...o,depthBuffer:false}));PP.b.u.forEach(r=>PP.b.push(r))}
  if(QP.shafts)PP.r=new T.WebGLRenderTarget(w>>2,h>>2,{...o,depthBuffer:false})}
const _sv=new V3;
function draw(){renderer.info.reset();U.uShX.value.copy(sun.shadow.matrix);
  if(!PP.rt){renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=PP.fin.uniforms.uEx.value*.8;renderer.setRenderTarget(null);renderer.render(scene,camera);U.uShM.value=sun.shadow.map?.texture;return}
  const ac=renderer.autoClear;renderer.setRenderTarget(PP.rt);renderer.render(scene,camera);U.uShM.value=sun.shadow.map?.texture;const f=PP.fin.uniforms;f.t.value=PP.rt.texture;f.tb.value=f.tr.value=BLACK;f.uFx.value.x=0;f.uFx.value.z=0;f.uTm.value=U.uT.value%7;
  if(QP.bloom){const n=(PP.b.length+1)/2;let src=PP.rt;for(let i=0;i<n;i++){const d=PP.down.uniforms;d.t.value=src.texture;d.px.value.set(.5/src.width,.5/src.height).multiplyScalar(i?1.6:1);d.th.value=i==0?1.5:0;blit(PP.down,PP.b[i]);src=PP.b[i]}
    for(let i=n-2;i>=0;i--){const u=PP.up.uniforms;u.t.value=src.texture;u.t2.value=PP.b[i].texture;u.px.value.set(1/src.width,1/src.height);u.k.value=.9;blit(PP.up,PP.b[n+i]);src=PP.b[n+i]}
    f.tb.value=src.texture;f.uFx.value.x=.085;
    if(PP.r){_sv.copy(U.uSunD.value).multiplyScalar(1000).add(camera.position).project(camera);const e=Math.max(Math.abs(_sv.x),Math.abs(_sv.y)),k=_sv.z<1?sstep(1.7,.7,e)*sstep(.75,.15,U.uSunD.value.y)*sstep(-.02,.05,U.uSunD.value.y):0;if(k>.01){PP.ray.uniforms.t.value=PP.b[1].texture;PP.ray.uniforms.s.value.set(_sv.x*.5+.5,_sv.y*.5+.5,k);blit(PP.ray,PP.r);f.tr.value=PP.r.texture;f.uFx.value.z=.55}}}
  blit(PP.fin,null)}
function setQuality(i){QI=clamp(i,0,3);QP=PRESETS[QI];setShadow();size();for(const f of onQ)f()}const onQ=[];
