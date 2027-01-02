// Lighting model shared by every material: sun, sky light, haze, cascaded shadows, street lamps, headlights.
import*as THREE from'../vendor/three.module.min.js';
import{TERRAIN_GLSL}from'./terrain.js';
const U=v=>({value:v});
export const common={
  uSunDir:U(new THREE.Vector3(.4,.6,.3)),uSun:U(new THREE.Color(1,1,1)),uZen:U(new THREE.Color(.2,.4,.8)),uHor:U(new THREE.Color(.7,.8,.9)),uGnd:U(new THREE.Color(.4,.35,.3)),
  uGlow:U(new THREE.Color(1,.7,.4)),uFlash:U(new THREE.Color(0,0,0)),uFog:U(new THREE.Vector2(.00012,.0009)),uNight:U(0),uTime:U(0),uCam:U(new THREE.Vector3()),uExp:U(1),
  uSM0:U(new THREE.Matrix4()),uSM1:U(new THREE.Matrix4()),uSM2:U(new THREE.Matrix4()),uSh0:U(null),uSh1:U(null),uSh2:U(null),uShR:U(new THREE.Vector3(.0015,.0010,.0009)),uShOn:U(1),
  uWx:U(new THREE.Vector4()),uHdr:U(0),uEnv:U(null),uEnvK:U(0),uDet:U(null),uRoom:U(0),uRA:U(new THREE.Color(.3,.3,.3)),uRL:U(Array.from({length:6},()=>new THREE.Vector4(0,-999,0,1))),uRC:U(Array.from({length:6},()=>new THREE.Color(0,0,0))),
  uLamp:U(null),uLampR:U(new THREE.Vector4(0,0,512,0)),
  uHL:U([new THREE.Vector4(),new THREE.Vector4()]),uHLd:U([new THREE.Vector4(),new THREE.Vector4()]),
  uNoise:U(null),uDepth:U(0),uTA:U([new THREE.Vector4(),new THREE.Vector4()]),uTB:U([new THREE.Vector4(),new THREE.Vector4()]),uCO:U(new THREE.Vector4()),uCQ:U(Array.from({length:80},()=>new THREE.Vector4())),
  uRes:U(new THREE.Vector2(1,1)),uSea:U(new THREE.Vector4(0,1,0,0)),
};
export const LIGHT=`
uniform vec3 uSunDir,uSun,uZen,uHor,uGnd,uGlow,uFlash,uCam;uniform vec2 uFog;uniform float uNight,uTime,uExp,uShOn;
uniform mat4 uSM0,uSM1,uSM2;uniform highp sampler2DShadow uSh0,uSh1,uSh2;uniform vec3 uShR;uniform sampler2D uLamp;uniform vec4 uLampR;uniform vec4 uHL[2],uHLd[2];uniform sampler2D uNoise;uniform float uDepth;
uniform vec4 uSea,uWx;uniform vec2 uRes;uniform float uHdr,uEnvK,uRoom;uniform samplerCube uEnv;uniform highp sampler2DArray uDet;uniform vec3 uRA,uRC[6];uniform vec4 uRL[6];uniform vec4 uTA[2],uTB[2];
/** how deep inside a road tunnel a point is: metres from the nearest mouth, 0 outside */
float tun(vec3 p){if(uTB[0].w<.5)return 0.;for(int i=0;i<2;i++){vec4 b=uTB[i];if(p.y>b.z)continue;vec2 q=p.xz-uTA[i].xy;if(abs(q.x*uTA[i].w-q.y*uTA[i].z)<b.y){float s=b.x-abs(dot(q,uTA[i].zw));if(s>0.)return s;}}return 0.;}
float hash1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float hash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 skyBase(vec3 d){float h=max(d.y,0.);float k=pow(1.-h,4.2);vec3 c=mix(uZen,uHor,k);float s=max(dot(d,uSunDir),0.);
 c+=uGlow*(pow(s,6.)*.32*k+pow(s,64.)*.35);return c;}
/** colour of endless water in direction r, and what is left of a colour on its way through the water */
vec3 veil(vec3 r){float u=clamp(r.y*.5+.5,0.,1.);vec3 L=uSun*max(uSunDir.y,0.)*.42+mix(uHor,uZen,.4)*.55+vec3(.004,.010,.014);return L*(mix(vec3(.004,.075,.115),vec3(.050,.36,.42),u*u)+vec3(.10,.26,.24)*pow(max(dot(r,uSunDir),0.),5.));}
vec3 seaTo(vec3 c,vec3 wp){vec3 v=wp-uCam;float d=length(v);vec3 k=vec3(.26,.070,.058);return c*exp(-k*(d+max(-wp.y,0.)*.7))+veil(v/max(d,1e-3))*(1.-exp(-(k*.5+.042)*d));}
float caus(vec3 wp){vec2 p=wp.xz-uSunDir.xz/max(uSunDir.y,.35)*wp.y*.7;float l=clamp(log2(length(wp-uCam)*.55+.01),0.,6.),a=textureLod(uDet,vec3(p*.155+uTime*vec2(.019,.011),12.),l).b,b=textureLod(uDet,vec3(p*.119-uTime*vec2(.014,.021)+.37,12.),l).b;float m=min(a,b)*4.;return .42+m*m*.95;}
vec3 fogTo(vec3 c,vec3 wp){if(uRoom>.5)return c;if(uSea.x>.5)return seaTo(c,wp);vec3 v=wp-uCam;float d=length(v);vec3 r=v/max(d,1e-3);
 float hf=uFog.y,a=uFog.x*exp(-max(uCam.y,0.)*hf);float y=v.y*hf;float o=a*d*(abs(y)>1e-3?(1.-exp(-y))/y:1.);
 float f=1.-exp(-o);vec3 q=normalize(vec3(r.x,max(r.y,0.)*.6+.012,r.z));return mix(c,skyBase(q),f);}
const vec2 PD[8]=vec2[8](vec2(-.33,-.94),vec2(.94,-.21),vec2(-.89,.27),vec2(.36,.72),vec2(-.12,-.31),vec2(.35,-.62),vec2(-.42,.80),vec2(.48,.10));
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
mat2 turnM(){float a=ign(gl_FragCoord.xy)*6.2832;float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float shadowAt(vec3 wp,vec3 n){if(uShOn<.5||uRoom>.5||uSunDir.y<.02)return 1.;
 float nl=clamp(dot(n,uSunDir),0.,1.),g=1.-nl;mat2 m=turnM();
 vec4 p=uSM0*vec4(wp+n*(.012+.05*g),1.);vec3 q=p.xyz*.5+.5;vec2 e=abs(q.xy-.5);float b=max(e.x,e.y),s=0.;
 if(b<.485&&q.z<1.){q.z-=.00025;for(int i=0;i<SN;i++)s+=texture(uSh0,vec3(q.xy+m*PD[i]*uShR.x,q.z));return s/float(SN);}
 p=uSM1*vec4(wp+n*(.05+.18*g),1.);q=p.xyz*.5+.5;e=abs(q.xy-.5);b=max(e.x,e.y);
 if(b<.485&&q.z<1.){q.z-=.0005;for(int i=0;i<SN;i++)s+=texture(uSh1,vec3(q.xy+m*PD[i]*uShR.y,q.z));return s/float(SN);}
 p=uSM2*vec4(wp+n*(.2+.7*g),1.);q=p.xyz*.5+.5;e=abs(q.xy-.5);b=max(e.x,e.y);
 if(b<.495&&q.z<1.){q.z-=.0009;for(int i=0;i<4;i++)s+=texture(uSh2,vec3(q.xy+m*PD[i*2]*uShR.z,q.z));return mix(s*.25,1.,smoothstep(.42,.495,b));}
 return 1.;}
vec3 lampLight(vec3 wp,vec3 n){if(uNight<.02)return vec3(0.);vec2 q=(wp.xz+n.xz*2.5-uLampR.xy)/uLampR.z;vec3 L=vec3(0.);
 if(abs(q.x-.5)<.5&&abs(q.y-.5)<.5){vec4 t=texture(uLamp,q);float edge=1.-smoothstep(.42,.5,max(abs(q.x-.5),abs(q.y-.5)));float up=mix(.60,1.,smoothstep(.10,.80,n.y));vec3 e=mix(t.rgb*t.rgb,vec3(dot(t.rgb*t.rgb,vec3(.34))),.35)*2.6;L=e/(1.+e*1.7)*up*exp(-max(wp.y-uLampR.w-1.,0.)*.11)*edge;}
 for(int i=0;i<2;i++){if(uHL[i].w<=0.)continue;vec3 v=wp-uHL[i].xyz;float d=length(v);v/=max(d,.01);float c=dot(v,uHLd[i].xyz);float s=smoothstep(uHLd[i].w,mix(uHLd[i].w,1.,.75),c);L+=vec3(1.,.93,.78)*uHL[i].w*s*(.35+.65*max(dot(n,-v),0.))/(1.+d*d*.0065);}
 return L*uNight;}
vec3 ambient(vec3 n){float h=n.y*.5+.5;vec3 a=mix(uGnd,mix(uHor,uZen,.45),h);return a+uGlow*max(dot(n.xz,uSunDir.xz),0.)*.09+uFlash*(.25+.75*h);}
vec3 roomLight(vec3 wp,vec3 n){vec3 L=uRA*(.80+.20*n.y);for(int i=0;i<6;i++){vec3 v=uRL[i].xyz-wp;float d=dot(v,v);if(uRL[i].y<-900.)continue;L+=uRC[i]*max(dot(n,v)/sqrt(d+.01)*.78+.22,0.)/(1.+d*uRL[i].w);}return L;}
vec3 lit(vec3 alb,vec3 wp,vec3 n,float ao,float sh){if(uRoom>.5)return alb*roomLight(wp,n)*(.35+.65*ao);vec3 S=uSun,D=uSunDir;if(uSea.x>.5&&wp.y<0.){sh*=caus(wp);D=vec3(D.x*.75,sqrt(max(1.-(1.-D.y*D.y)*.565,0.)),D.z*.75);S=mix(S,vec3(dot(S,vec3(.36,.44,.20)))*vec3(.92,1.,1.10),.72);}vec3 A=ambient(n)*ao,P=lampLight(wp,n);S*=max(dot(n,D),0.)*sh;float tu=tun(wp);if(tu>0.){float k=1.-exp(-tu*.13);A*=1.-.94*k;S*=1.-smoothstep(0.,6.,tu);P=mix(P,vec3(1.,.93,.80)*(.46+.38*max(n.y,0.)+.13*abs(n.y-1.))*ao,k);}return alb*(S+A+P);}
/** what a mirror would see in direction r */
vec3 envAt(vec3 r,float rough){if(uEnvK>.5)return textureLod(uEnv,r,rough*5.5).rgb/max(uExp,.01);if(uRoom>.5)return uRA*(1.+r.y*.7);vec3 s=skyBase(normalize(vec3(r.x,abs(r.y)+.03,r.z)));return r.y<0.?mix(s*.5,uGnd*.8,min(1.,-r.y*4.)):s;}
/** light that bounces off the surface itself: sun highlight, lamps and mirror image */
vec3 gloss(vec3 f0,float rough,vec3 wp,vec3 n,vec3 v,float ao,float sh){float tu=tun(wp);if(tu>0.){sh*=1.-smoothstep(0.,6.,tu);ao*=uEnvK>.5?1.:.25+.75*exp(-tu*.13);}float nv=max(dot(n,v),.02);vec3 o=vec3(0.);float a=max(rough*rough,.0025),a2=a*a;
 if(uRoom<.5){vec3 h=normalize(v+uSunDir);float nl=max(dot(n,uSunDir),0.),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),d=nh*nh*(a2-1.)+1.,k=(rough+1.)*(rough+1.)*.125,g=1./((nl*(1.-k)+k)*(nv*(1.-k)+k));vec3 F=f0+(1.-f0)*pow(1.-vh,5.);o+=uSun*min(a2/(d*d)*g*.25*nl,24.)*F*sh;}
 else for(int i=0;i<4;i++){if(uRL[i].y<-900.)continue;vec3 l=uRL[i].xyz-wp;float q=dot(l,l);l/=sqrt(q);vec3 h=normalize(v+l);float nh=max(dot(n,h),0.),d=nh*nh*(a2-1.)+1.;o+=uRC[i]/(1.+q*uRL[i].w)*min(a2/(d*d)*.25,9.)*max(dot(n,l),0.)*f0;}
 vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04),r=rough*c0+c1;float a4=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;vec2 AB=vec2(-1.04,1.04)*a4+r.zw;o+=envAt(reflect(-v,n),rough)*(f0*AB.x+AB.y)*ao;return o;}
vec4 det(int l,vec2 p,vec2 dx,vec2 dy){return textureGrad(uDet,vec3(p,float(l)),dx,dy);}
vec3 finish(vec3 c){c*=uExp;if(uHdr>.5)return min(max(c,vec3(0.)),vec3(60.));c=max(mix(vec3(dot(c,vec3(.25,.6,.15))),c,1.14),0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
/** colour of a sign or marker that should look the same at any hour */
vec3 shown(vec3 c){return uHdr>.5?pow(max(c,vec3(0.)),vec3(2.2))*.85:c;}
vec3 lin(vec3 c){return c*c*(c*.305+.695);}
`;
export{TERRAIN_GLSL};
export const opt={sn:8,defs:''};
export function mat(o){ // ShaderMaterial wired to the shared uniforms
  const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...common,...(o.uniforms||{})},vertexShader:o.vs,fragmentShader:'precision highp float;precision highp sampler2DShadow;precision highp sampler2DArray;precision highp samplerCube;out vec4 oC;\n#define SN '+opt.sn+'\n'+opt.defs+LIGHT+o.fs,
    side:o.side??THREE.FrontSide,transparent:!!o.transparent,depthWrite:o.depthWrite??true,depthTest:o.depthTest??true,defines:o.defines||{},polygonOffset:!!o.offset,polygonOffsetFactor:o.offset||0,polygonOffsetUnits:o.offset||0,blending:o.blending??THREE.NormalBlending,alphaToCoverage:!!o.a2c});
  m.uniformsNeedUpdate=true;return m}
// a 512² tile of soft noises: r fine grain, g medium, b large blotches, a cracks/ripples
export function noiseTexture(){
  const N=512,d=new Uint8Array(N*N*4),grid=(f,seed)=>{const X=new Float32Array(f*f),Y=new Float32Array(f*f);let s=seed*7919+13;for(let i=0;i<X.length;i++){s=Math.imul(s^s>>>15,2246822519)+i*374761393|0;const a=((s^s>>>13)>>>0)/4294967295*6.28318;X[i]=Math.cos(a);Y[i]=Math.sin(a)}
    return(x,y)=>{x=x/N*f;y=y/N*f;const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10),q=(a,b)=>{const k=(b%f)*f+a%f;return X[k]*(x-a)+Y[k]*(y-b)};const a=q(i,j),b=q(i+1,j),c=q(i,j+1),e=q(i+1,j+1);return(a+(b-a)*u)*(1-v)+(c+(e-c)*u)*v}};
  const L=[4,8,16,32,64,128,256].map((f,i)=>grid(f,i+1)),W=[[0,0,0,.15,.3,.55,.7],[0,0,.55,.5,.38,.28,.2],[.62,.5,.34,.2,.12,.07,.04]],K=[1.05,.95,.95];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=(y*N+x)*4,v=L.map(f=>f(x,y));for(let c=0;c<3;c++){let s=0;for(let i=0;i<7;i++)s+=W[c][i]*v[i];d[k+c]=Math.max(0,Math.min(255,(.5+s*K[c])*255))}const r=Math.abs(v[3])*1.5+Math.abs(v[4])*1.1+Math.abs(v[5])*.4;d[k+3]=255*Math.min(1,r*1.6)}
  const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
