// Lighting model shared by every material: sun, sky light, haze, cascaded shadows, street lamps, headlights.
import*as THREE from'../vendor/three.module.min.js';
import{TERRAIN_GLSL}from'./terrain.js';
const U=v=>({value:v});
export const common={
  uSunDir:U(new THREE.Vector3(.4,.6,.3)),uSun:U(new THREE.Color(1,1,1)),uZen:U(new THREE.Color(.2,.4,.8)),uHor:U(new THREE.Color(.7,.8,.9)),uGnd:U(new THREE.Color(.4,.35,.3)),
  uGlow:U(new THREE.Color(1,.7,.4)),uFog:U(new THREE.Vector2(.00012,.0009)),uNight:U(0),uTime:U(0),uCam:U(new THREE.Vector3()),uExp:U(1),
  uSM0:U(new THREE.Matrix4()),uSM1:U(new THREE.Matrix4()),uSh0:U(null),uSh1:U(null),uShOn:U(1),
  uLamp:U(null),uLampR:U(new THREE.Vector4(0,0,512,0)),
  uHL:U([new THREE.Vector4(),new THREE.Vector4()]),uHLd:U([new THREE.Vector4(),new THREE.Vector4()]),
  uNoise:U(null),uDepth:U(0),uRes:U(new THREE.Vector2(1,1)),
};
export const LIGHT=`
uniform vec3 uSunDir,uSun,uZen,uHor,uGnd,uGlow,uCam;uniform vec2 uFog;uniform float uNight,uTime,uExp,uShOn;
uniform mat4 uSM0,uSM1;uniform highp sampler2DShadow uSh0,uSh1;uniform sampler2D uLamp;uniform vec4 uLampR;uniform vec4 uHL[2],uHLd[2];uniform sampler2D uNoise;uniform float uDepth;
float hash1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float hash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 skyBase(vec3 d){float h=max(d.y,0.);float k=pow(1.-h,4.2);vec3 c=mix(uZen,uHor,k);float s=max(dot(d,uSunDir),0.);
 c+=uGlow*(pow(s,6.)*.32*k+pow(s,64.)*.35);return c;}
vec3 fogTo(vec3 c,vec3 wp){vec3 v=wp-uCam;float d=length(v);vec3 r=v/max(d,1e-3);
 float hf=uFog.y,a=uFog.x*exp(-max(uCam.y,0.)*hf);float y=v.y*hf;float o=a*d*(abs(y)>1e-3?(1.-exp(-y))/y:1.);
 float f=1.-exp(-o);vec3 q=normalize(vec3(r.x,max(r.y,0.)*.6+.012,r.z));return mix(c,skyBase(q),f);}
float tap(highp sampler2DShadow s,vec3 p){return texture(s,p);}
float shadowAt(vec3 wp,vec3 n){if(uShOn<.5||uSunDir.y<.02)return uSunDir.y<.02?1.:1.;
 float nl=clamp(dot(n,uSunDir),0.,1.);vec3 o=n*(.03+.10*(1.-nl));
 vec4 p=uSM0*vec4(wp+o,1.);vec3 q=p.xyz*.5+.5;vec2 e=abs(q.xy-.5);
 if(max(e.x,e.y)<.485&&q.z<1.){vec2 t=1./vec2(textureSize(uSh0,0));float s=0.;q.z-=.0006;
  s=tap(uSh0,q)*.28+(tap(uSh0,q+vec3(t.x*1.2,t.y*.4,0.))+tap(uSh0,q+vec3(-t.x*1.2,-t.y*.4,0.))+tap(uSh0,q+vec3(-t.x*.4,t.y*1.2,0.))+tap(uSh0,q+vec3(t.x*.4,-t.y*1.2,0.)))*.18;return s;}
 p=uSM1*vec4(wp+o*5.,1.);q=p.xyz*.5+.5;e=abs(q.xy-.5);float m=max(e.x,e.y);
 if(m<.495&&q.z<1.){vec2 t=1./vec2(textureSize(uSh1,0));q.z-=.0009;float s=(tap(uSh1,q+vec3(t.x*.7,t.y*.3,0.))+tap(uSh1,q+vec3(-t.x*.7,-t.y*.3,0.))+tap(uSh1,q+vec3(-t.x*.3,t.y*.7,0.))+tap(uSh1,q+vec3(t.x*.3,-t.y*.7,0.)))*.25;return mix(s,1.,smoothstep(.42,.495,m));}
 return 1.;}
vec3 lampLight(vec3 wp,vec3 n){if(uNight<.02)return vec3(0.);vec2 q=(wp.xz+n.xz*2.5-uLampR.xy)/uLampR.z;vec3 L=vec3(0.);
 if(abs(q.x-.5)<.5&&abs(q.y-.5)<.5){vec4 t=texture(uLamp,q);float edge=1.-smoothstep(.42,.5,max(abs(q.x-.5),abs(q.y-.5)));float up=n.y>.5?1.:.62;L=t.rgb*t.rgb*2.4*up*exp(-max(wp.y-uLampR.w-1.,0.)*.11)*edge;}
 for(int i=0;i<2;i++){if(uHL[i].w<=0.)continue;vec3 v=wp-uHL[i].xyz;float d=length(v);v/=max(d,.01);float c=dot(v,uHLd[i].xyz);float s=smoothstep(uHLd[i].w,mix(uHLd[i].w,1.,.75),c);L+=vec3(1.,.93,.78)*uHL[i].w*s*(.35+.65*max(dot(n,-v),0.))/(1.+d*d*.0065);}
 return L*uNight;}
vec3 ambient(vec3 n){float h=n.y*.5+.5;return mix(uGnd,mix(uHor,uZen,.45),h);}
vec3 lit(vec3 alb,vec3 wp,vec3 n,float ao,float sh){float nl=max(dot(n,uSunDir),0.);return alb*(uSun*nl*sh+ambient(n)*ao+lampLight(wp,n));}
vec3 finish(vec3 c){c*=uExp;c=max(mix(vec3(dot(c,vec3(.25,.6,.15))),c,1.14),0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 lin(vec3 c){return c*c*(c*.305+.695);}
`;
export{TERRAIN_GLSL};
export function mat(o){ // ShaderMaterial wired to the shared uniforms
  const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...common,...(o.uniforms||{})},vertexShader:o.vs,fragmentShader:'precision highp float;precision highp sampler2DShadow;precision highp sampler2DArray;out vec4 oC;\n'+LIGHT+o.fs,
    side:o.side??THREE.FrontSide,transparent:!!o.transparent,depthWrite:o.depthWrite??true,depthTest:o.depthTest??true,defines:o.defines||{},polygonOffset:!!o.offset,polygonOffsetFactor:o.offset||0,polygonOffsetUnits:o.offset||0,blending:o.blending??THREE.NormalBlending,alphaToCoverage:!!o.a2c});
  m.uniformsNeedUpdate=true;return m}
// a 256² tile of soft noises: r fine grain, g medium, b large blotches, a cracks/ripples
export function noiseTexture(){
  const N=256,d=new Uint8Array(N*N*4),grid=(f,seed)=>{const g=new Float32Array(f*f);let s=seed;for(let i=0;i<g.length;i++){s=Math.imul(s^s>>>15,2246822519)+i*374761393|0;g[i]=((s^s>>>13)>>>0)/4294967295}
    return(x,y)=>{x=x/N*f;y=y/N*f;const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const q=(a,b)=>g[(b%f)*f+a%f];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v}};
  const a=grid(128,1),b=grid(64,2),c=grid(32,3),e=grid(16,4),f=grid(8,5),g=grid(4,6),h=grid(256,7);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=(y*N+x)*4;d[k]=255*(h(x,y)*.55+a(x,y)*.45);d[k+1]=255*(b(x,y)*.45+c(x,y)*.35+e(x,y)*.2);d[k+2]=255*(e(x,y)*.25+f(x,y)*.4+g(x,y)*.35);const r=Math.abs(c(x,y)-.5)*2*.6+Math.abs(b(x,y)-.5)*2*.4;d[k+3]=255*Math.min(1,r*1.5)}
  const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
