// People: a small rig (14 bones), clothes of the Gulf, painted faces, and procedural animation.
// Model axes: +x is the way they look, +y up, +z their right hand side. Heights in metres for a 1.75 m adult.
import*as THREE from'../vendor/three.module.min.js';
import{mat}from'./shaders.js';
import{person,faceAtlas}from'./body.js';
export const B={hip:0,chest:1,head:2,aL:3,fL:4,aR:5,fR:6,tL:7,sL:8,oL:9,tR:10,sR:11,oR:12,prop:13};
const PAR=[-1,0,1,1,3,1,5,0,7,8,0,10,11,6];
const PIV=[[0,.95,0],[0,1.10,0],[0,1.50,0],[0,1.42,-.185],[0,1.15,-.205],[0,1.42,.185],[0,1.15,.205],[0,.93,-.092],[0,.50,-.092],[0,.085,-.092],[0,.93,.092],[0,.50,.092],[0,.085,.092],[.02,.86,.215]];
const NB=14;

export const KINDS={
  thobe:{o:{robe:'thobe',head:'ghutra',cover:1},a:['#fbfaf6','#fbfaf6','#f4efe2','#e9e4d8'],b:['#ffffff'],f:[0,1,2,3]},
  shmagh:{o:{robe:'thobe',head:'shmagh',cover:1},a:['#fbfaf6','#efe8d8','#cfc6b2','#8f8778','#4b5560'],b:['#c0202a'],f:[0,1,2,3]},
  plain:{o:{robe:'thobe',head:'qahfiya'},a:['#fbfaf6','#e6e0d2','#d5dbe0'],b:['#ffffff'],f:[0,1,2,4]},
  casual:{o:{short:1,head:'hair',shoe:'#e9e9e6'},a:['#3a5474','#7f4642','#efeee9','#2f3336','#5b7763','#b08d55','#7b93a6'],b:['#28324a','#3c3a38','#8c7a5c','#1d2026'],f:[4,5,1,0]},
  worker:{o:{head:'cap',vest:'#c9713a',shoe:'#4a3a2a',cap:'#d6b53a',sleeve:2},a:['#3a5f8c','#48617a'],b:['#2f3f56','#3c3a38'],f:[5,6,4]},
  abaya:{o:{robe:'abaya',fem:1,head:'shayla',cover:1,sleeve:2,hem:.07,shoe:'#1c1a19'},a:['#131214','#17151a','#1d1a20'],b:['#121113','#1c1920','#2a2530'],f:[8,9,10]},
  abaya2:{o:{robe:'abaya',fem:1,head:'shayla',cover:1,trim:'#c9a24a',hem:.07,shoe:'#3a2a24'},a:['#2b2024','#3a3f55','#5a4a52','#4b5a50'],b:['#c9b7a4','#7d8aa5','#b98f97','#d9d2c4'],f:[8,9,10]},
  lady:{o:{fem:1,head:'long',shoe:'#efe9e0',sleeve:2},a:['#b0707a','#e9e2d2','#5a8488','#c2a267'],b:['#28324a','#e8e2d6','#54433a'],f:[8,9]},
  boy:{o:{robe:'thobe',head:'qahfiya'},a:['#fbfaf6'],b:['#ffffff'],f:[7]},
  girl:{o:{robe:'abaya',fem:1,head:'bukhnuq',cover:1,rc:'#ffffff',trim:'#e0b13c'},a:['#2f7d5a','#9c3f6c','#3f659e','#a83238'],b:['#141210'],f:[11]},
  cook:{o:{head:'cap',vest:'#fbfaf6',shoe:'#2a2a2e',cap:'#fbfaf6',sleeve:2},a:['#fbfaf6','#f1eee6'],b:['#3a3a40','#2a2a2e'],f:[5,6,4]},
  clerk:{o:{head:'hair',shoe:'#2a2420',sleeve:2},a:['#dfe6ec','#c9d6e0','#efe8da','#b9c9b6'],b:['#2a2d33','#3c3a38'],f:[5,4,6,1]},
  mech:{o:{head:'hair',shoe:'#2a2420',sleeve:2,belt:'#15161a'},a:['#2f4a6a','#c9713a'],b:['#2f4a6a','#26303c'],f:[5,6,4]},
  police:{o:{head:'pcap',cap:'#1a2747',shoe:'#0e0f12',belt:'#0e0f12',sleeve:2},a:['#8fb0d0'],b:['#1a2747'],f:[0,1]},
  medic:{o:{head:'hair',vest:'#b3202a',shoe:'#16181c',belt:'#15161a',sleeve:2},a:['#eef1f2'],b:['#1d3550'],f:[1,0,4]},
  fireman:{o:{head:'helmet',cap:'#e2b21c',vest:'#c9a81e',shoe:'#121315',belt:'#15161a',sleeve:2},a:['#232a36'],b:['#232a36'],f:[0,1,4]},
  bisht:{o:{robe:'thobe',head:'ghutra',cover:1,bisht:'#1c1712'},a:['#fbfaf6'],b:['#ffffff'],f:[3,2]},
  // at work outdoors, at school, at play
  builder:{o:{head:'helmet',cap:'#f2c21a',vest:'#cfd92a',shoe:'#4a3a2a',sleeve:2},a:['#3a5f8c','#48617a','#7b93a6'],b:['#2f3f56','#3c3a38'],f:[5,6,4]},
  sweeper:{o:{head:'cap',cap:'#e06a1c',vest:'#e06a1c',belt:'#c95a14',shoe:'#2a2a2e',sleeve:2},a:['#e06a1c'],b:['#e06a1c'],f:[5,6,4]},
  pupil:{o:{short:1,head:'hair',shoe:'#17181a',belt:'#17181a'},a:['#f4f6f7'],b:['#6a7078'],f:[7]},
  pupilg:{o:{robe:'abaya',fem:1,head:'shayla',cover:1,rc:'#ffffff',shoe:'#17181a'},a:['#2f4a78'],b:['#f4f5f6'],f:[11]},
  sport:{o:{short:1,shorts:1,head:'hair',shoe:'#eef0f0'},a:['#c8202c','#1f5fae','#eef0f0','#22242a','#2f9e6a','#e8971d'],b:['#1b1d22','#27406a','#2a2d33'],f:[4,5,1,0]},
  kid:{o:{short:1,shorts:1,head:'hair',shoe:'#2b5fae'},a:['#c8202c','#1f5fae','#e8b81d','#2f9e6a','#eef0f0','#7a2f8c'],b:['#1b1d22','#27406a','#8c7a5c'],f:[7]},
  diver:{o:{short:1,head:'hair',bare:1},a:['#fbfaf6'],b:['#fbfaf6'],f:[0]}};
export const SKIN=['#c49b7c','#b28566','#d0ab8e','#9f7455','#85604a','#64473a','#dbb89c','#ece6da'];

const VS=`uniform highp sampler2D uBones;uniform vec3 uOrg;in vec4 aC;in vec4 aB;in vec4 iP;in vec4 iR;in vec4 iC;in vec4 iD;out vec3 wp;out vec3 vn;out vec4 vc;out vec2 vu;out float vo;flat out vec4 vi;flat out vec4 vd;flat out float vs;
 mat4x3 bone(float b){int k=int(b+.5)*3,r=int(iR.z+.5);vec4 a=texelFetch(uBones,ivec2(k,r),0),c=texelFetch(uBones,ivec2(k+1,r),0),d=texelFetch(uBones,ivec2(k+2,r),0);return mat4x3(a.x,c.x,d.x,a.y,c.y,d.y,a.z,c.z,d.z,a.w,c.w,d.w);}
 void main(){int xk=int(aC.w+.5);if(xk>19&&mod(floor(floor(iR.w)/exp2(float(xk-20))),2.)<.5){wp=vn=vec3(0.);vc=vi=vd=vec4(0.);vu=vec2(0.);vo=vs=0.;gl_Position=vec4(0.,0.,2.,1.);return;}vec4 p=vec4(position,1.);float mo=fract(max(iD.w,0.))*1.1;if(mo>.03&&mo<1.03&&aC.w>3.5&&aC.w<4.5&&uv.y<.192&&uv.x<1.){float z=abs(uv.x-.5)*.18,f=smoothstep(.062,.022,z);f*=uv.y>.14?1.-.82*smoothstep(.009,.027,z):1.;p.y-=mo*.0115*f;p.x-=mo*.0035*f;}mat4x3 M=bone(aB.x);if(aB.z>.001)M=M*(1.-aB.z)+bone(aB.y)*aB.z;vec3 q=M*p;vec3 n=mat3(M)*normal;if(xk>19&&(xk<22||xk==24||xk==26)){/* hangs from the palm, upright */vec3 h=vec3(.010,.835,xk==21?-.215:.215);q=M*vec4(h,1.)+position-h;n=normal;}q*=iP.w;q=vec3(q.x*iR.x-q.z*iR.y,q.y,q.x*iR.y+q.z*iR.x);vn=vec3(n.x*iR.x-n.z*iR.y,n.y,n.x*iR.y+n.z*iR.x);wp=q+iP.xyz+uOrg;vc=aC;vu=uv;vo=aB.w;vi=iC;vd=iD;vs=fract(iR.w);gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(wp-cameraPosition,1.);}`;
const FS=`uniform sampler2D uFace;in vec3 wp;in vec3 vn;in vec4 vc;in vec2 vu;in float vo;flat in vec4 vi;flat in vec4 vd;flat in float vs;uniform vec3 uSkin[8];
 float fold(vec2 q){return texture(uNoise,q).b*.72+texture(uNoise,q*vec2(2.1,1.7)+.37).b*.28;}
 void main(){if(uDepth>.5){oC=vec4(1.);return;}vec3 n=normalize(vn),v=uCam-wp;float d=length(v);v/=d;float back=dot(n,v)<0.?1.:0.;if(back>.5)n=-n;vec3 gn=n;int k=int(vc.w+.5);vec3 a=lin(vc.rgb),sk=uSkin[int(vi.w+.5)];float ao=1.-vo,rough=.92,f0=.028,sheen=0.;
  if(k==0)sheen=.4;if(k==1||k==4){a=sk;rough=.52;f0=.030;}else if(k==2){a=lin(vi.rgb)*lin(vc.rgb)*.80;sheen=.5;}else if(k==3){a=lin(vd.rgb)*.82;sheen=.45;}
  else if(k==5){vec2 q=vu*vec2(46.,46.),w=fwidth(q),g=fract(q)-.5;float fl=smoothstep(.35,1.1,max(w.x,w.y));vec2 c=floor(q);float ch=mod(c.x+c.y,2.);float s=max(step(max(abs(g.x),abs(g.y)),.30)*ch,step(abs(abs(g.x)-abs(g.y)),.14)*(1.-ch));s=mix(s,.44,fl);a=mix(vec3(.74),lin(vd.rgb)*.85,s);sheen=.4;}
  else if(k==6){rough=.42;f0=.045;}else if(k==7){float h=texture(uNoise,vec2(vu.x*9.,vu.y*.8)).r;a*=.55+.9*h;n=normalize(n+cross(n,vec3(0.,1.,0.))*(h-.5)*.8);rough=.48;f0=.05;}
  else if(k>19){float h=fract(vs*57.3);if(k<22){a=h<.40?vec3(.72,.75,.76):h<.56?vec3(.10,.34,.14):h<.70?vec3(.07,.18,.45):h<.86?vec3(.50,.35,.19):vec3(.50,.04,.05);a*=.86+.28*texture(uNoise,wp.xy*3.+wp.z*2.).r;rough=.40;f0=.045;}
   else if(k==22){a=h<.3?vec3(.05,.10,.28):h<.5?vec3(.03):h<.7?vec3(.42,.04,.07):h<.85?vec3(.45,.13,.26):vec3(.07,.27,.22);rough=.75;}else if(k==23){a*=.72+.5*texture(uNoise,wp.xz*5.+wp.y).r;}
   else if(k==24){if(vc.r>.9)a=h<.5?vec3(.025,.027,.032):h<.7?vec3(.03,.07,.20):h<.85?vec3(.30,.03,.05):vec3(.05,.22,.20);sheen=.3;rough=.6;}else if(k==25){rough=.16;f0=.055;}}
  else if(k==8){vec2 g=fract(vu*vec2(70.,95.))-.5;float h=smoothstep(.12,.2,length(g))*(1.-smoothstep(12.,30.,d));a*=mix(1.,.80+.2*h,1.-smoothstep(8.,20.,d));}
  if(k==4&&vd.w>-.5&&vu.x>-.01&&vu.x<1.01){float i=floor(vd.w+.001),mo=fract(vd.w+.001)*1.1,shut=step(1.03,mo);mo*=1.-shut;vec4 f=texture(uFace,(vec2(mod(i,4.),floor(i/4.))+vec2(clamp(vu.x,.004,.996),1.-clamp(vu.y,.004,.996)))/vec2(4.,3.));float bl=max(shut,step(.972,fract(uTime*(.19+.07*fract(vs*5.3))+vs*7.7)));vec2 e=vec2((abs(vu.x-.5)-.1806)/.082,(vu.y-.4836)/.040);if(bl>.5&&d<16.){float m=1.-smoothstep(.75,1.05,dot(e,e));f.a*=1.-m;f.rgb*=1.-m;a*=1.-.22*m-.5*m*smoothstep(.10,.0,abs(e.y+.35-.25*e.x*e.x));}
   a=mix(a,lin(f.rgb/max(f.a,.01)),f.a);
   if(mo>.06&&d<16.){float t=(vu.y-.1855)/.0133,z=abs(vu.x-.5)*.18,w=.0235-.006*(1.-mo),o=smoothstep(.0,.14,t)*smoothstep(1.,.86,t)*smoothstep(w,w-.006,z)*smoothstep(.06,.22,mo);vec3 in_=mix(vec3(.030,.008,.007),vec3(.13,.035,.030),smoothstep(.45,.0,t));in_=mix(in_,vec3(.50,.47,.42),smoothstep(.62,.74,t)*smoothstep(.015,.011,z)*smoothstep(.25,.6,mo));a=mix(a,in_,o);rough=mix(rough,.35,o);ao*=1.-.35*o;}}
  if((k==2||k==3||k==5||k==0)&&d<34.){ // folds of the cloth
   bool sl=vu.x>5.;float amp=(1.-smoothstep(14.,34.,d));vec2 m=sl?vec2(.62,.85):vec2(.62,.10),o=vec2(vs*3.7,vs*1.9);vec2 q=vu*m+o;float e=.010,h=fold(q),hx=fold(q+vec2(e*m.x,0.))-h,hy=fold(q+vec2(0.,e*m.y))-h;float st=k==0?.5:k==3||k==5?.75:1.;
   vec3 T=normalize(cross(vec3(0.,1.,0.),n)+vec3(1e-4,0.,0.)),B=cross(n,T);n=normalize(n-(T*hx+B*hy)/e*(sl?.020:mix(.048,.024,smoothstep(.7,1.3,vu.y)))*st*amp);ao*=mix(1.,.88+.20*smoothstep(.30,.60,h),amp*st*(sl?.5:1.));
   if(d<7.){vec4 w=texture(uDet,vec3(vu*5.5,7.));n=normalize(n+(T*(w.r-.5)+B*(w.g-.5))*.14*(1.-d/7.));}}
  if(back>.5){ao*=.62;a*=.9;}
  float sh=shadowAt(wp,gn)*smoothstep(-.02,.14,dot(gn,uSunDir));vec3 c=lit(a,wp,n,ao*(.70+.30*smoothstep(0.,1.,n.y*.5+.5)),sh);
  if(uRoom<.5){float w=dot(n,uSunDir);if(k==1||k==4)c+=a*vec3(.24,.075,.035)*uSun*max(w*.5+.5,0.)*max(0.,1.-abs(w)*.8)*mix(.35,1.,sh)*ao;else if(k==2||k==3||k==5)c+=a*uSun*max(-w,0.)*.10*sh;}
  c+=gloss(vec3(f0),rough,wp,n,v,ao*ao*(k==1||k==4?.55:.35),sh)*(k==2||k==3||k==5||k==0?.35:1.);c+=a*sheen*pow(1.-max(dot(n,v),0.),3.)*(uRoom>.5?uRA:ambient(n))*ao;oC=vec4(finish(fogTo(c,wp)),1.);}`;

// ------------------------------------------------------------------ animation
const A=()=>new Float32Array(NB*3+4); // euler angles per bone, then root offset x,y,z and pitch
const S=Math.sin,Cs=Math.cos,PI=Math.PI;
const set=(o,b,z,x=0,y=0)=>{o[b*3]=x;o[b*3+1]=y;o[b*3+2]=z};
/** gait: phase in radians, k 0 walk .. 1 run */
function gait(o,p,k,robe){const a=.42+.46*k,s=S(p),c=Cs(p);set(o,7,s*a+.06*k);set(o,10,-s*a+.06*k);set(o,8,-(.12+.18*k+Math.max(0,-Cs(p))*0+(.62+.85*k)*Math.pow(Math.max(0,S(p+2.2)),1.5)));set(o,11,-(.12+.18*k+(.62+.85*k)*Math.pow(Math.max(0,S(p+PI+2.2)),1.5)));set(o,9,.12*S(p+.8));set(o,12,.12*S(p+PI+.8));
  const m=.42+.42*k;set(o,3,-s*m,.10+.06*k);set(o,5,s*m,-.10-.06*k);set(o,4,.22+1.15*k+.16*Math.max(0,-s));set(o,6,.22+1.15*k+.16*Math.max(0,s));set(o,0,-.04-.12*k,0,s*.09);set(o,1,-.02-.06*k,c*.015,-s*.16);set(o,2,.05+.12*k,0,s*.07);o[43]=-.012-.03*k+Math.abs(c)*(.022+.05*k);if(robe){o[8*3+2]*=.75;o[11*3+2]*=.75}}
export const ANIM={
  idle(o,t,q){const b=S(t*1.6+q*9);set(o,0,0,S(t*.5+q*5)*.012);set(o,1,.01+b*.012);set(o,2,S(t*.7+q)*.04,0,S(t*.33+q*7)*.32);set(o,3,.05+b*.01,.10);set(o,5,.05+b*.01,-.10);set(o,4,.20);set(o,6,.20);set(o,7,.03);set(o,10,-.03);set(o,8,-.04);set(o,11,-.02)},
  walk(o,t,q,p){gait(o,p,0,1)},run(o,t,q,p){gait(o,p,1,1)},gait(o,t,q,p,k){gait(o,p,k,1)},
  talk(o,t,q){ANIM.idle(o,t,q);const g=.5+.5*S(t*2.1+q*7);set(o,5,.35+.25*g,-.12-.15*g,.2);set(o,6,1.25+.45*S(t*3.3+q));set(o,2,S(t*2.7)*.06,0,S(t*.9+q)*.2);if(S(t*.6+q*3)>.2){set(o,3,.3+.2*S(t*2.6),.15);set(o,4,1.1+.3*S(t*3.1))}},
  phone(o,t,q){ANIM.idle(o,t,q);set(o,5,.75,-.35,.3);set(o,6,2.35);set(o,2,0,-.12,S(t*.4)*.2)},
  /** reading the telephone held in front */
  text(o,t,q){ANIM.idle(o,t,q);set(o,5,.50,.02,.10);set(o,6,1.62+S(t*7+q*9)*.015);set(o,2,-.30,0,-.10+S(t*.3+q*7)*.08);if(S(t*.37+q*11)>-.3){set(o,3,.46,-.02,-.14);set(o,4,1.60)}},
  /** sweeping the pavement with a long broom */
  sweep(o,t,q,p){const s=S(t*2.5+q*6),c=Cs(t*2.5+q*6);set(o,0,-.12,0,s*.16);set(o,1,-.14,s*.03,s*.20);set(o,2,-.14,0,-s*.12);set(o,5,.34+.06*c,-.06,.10+s*.20);set(o,6,.44);set(o,3,.62+.06*c,.10,-.42+s*.20);set(o,4,1.16);set(o,7,.16);set(o,8,-.14);set(o,10,-.14);set(o,11,-.10);o[43]=-.02},
  /** k: 0…1 through the kick of a ball with the right foot */
  kick(o,t,q,p,k){const a=k<.35?-k/.35:k<.6?-1+(k-.35)/.25*2.1:1.1*(1-(k-.6)/.4);set(o,0,-.05,0,a*.15);set(o,1,.04,0,-a*.2);set(o,7,.06);set(o,8,-.14);set(o,10,a*.95);set(o,11,k<.5?-.9*(1-k*2)-.1:-.1);set(o,12,-.3);set(o,3,a*.7,.35);set(o,5,-a*.5,-.35);set(o,4,.5);set(o,6,.5);set(o,2,-.12)},
  phoneSit(o,t,q){ANIM.sit(o,t,q);set(o,5,.62,-.12,.16);set(o,6,1.75);set(o,3,.50,.06,-.14);set(o,4,1.15);set(o,2,-.20,0,S(t*.4+q*5)*.1)},
  wave(o,t,q){ANIM.idle(o,t,q);set(o,5,.3,-2.45+S(t*9)*.22);set(o,6,.55+S(t*9)*.25)},
  cheer(o,t,q){ANIM.idle(o,t,q);const b=Math.abs(S(t*5+q*6));set(o,3,2.45+b*.3,-.42+.10*S(t*2.3+q*5));set(o,5,2.45+b*.3,.42+.10*S(t*2.1+q*3));set(o,4,.45-.25*b);set(o,6,.45-.25*b);set(o,2,.10,0,S(t*1.3+q*4)*.15);o[43]=b*.10},
  clap(o,t,q){ANIM.idle(o,t,q);const b=S(t*11+q*4)*.18;set(o,3,.95,-.25+b,-.25);set(o,5,.95,.25-b,.25);set(o,4,1.05);set(o,6,1.05)},
  /** the men's dance: the right hand lifts the sword on the beat, the left holds the next man's */
  ardha(o,t,q){ANIM.idle(o,t,q);const b=S(t*3.2+q*.2),u=.5+.5*b;set(o,0,.02+.05*b,0,.10*b);set(o,5,1.0+.85*u,-.10);set(o,6,1.30-.80*u);set(o,3,.12+.10*b,.28);set(o,4,.32);set(o,2,.05*b,0,.12*b);set(o,7,.12*Math.max(0,b));set(o,8,-.3*Math.max(0,b));set(o,10,.12*Math.max(0,-b));set(o,11,-.3*Math.max(0,-b));o[43]=.03*Math.abs(b);set(o,13,1.2)},
  sit(o,t,q){set(o,0,.12);set(o,1,-.02+S(t*1.4)*.01);set(o,2,0,0,S(t*.4+q)*.2);set(o,7,1.42,.10);set(o,10,1.42,-.10);set(o,8,-1.30);set(o,11,-1.30);set(o,3,.38,.05,-.10);set(o,5,.38,-.05,.10);set(o,4,.74);set(o,6,.74);o[43]=-.42},
  drive(o,t,q,p,k){ANIM.sit(o,0,0);set(o,3,1.12+k*.25,-.05);set(o,5,1.12-k*.25,.05);set(o,4,.55);set(o,6,.55);set(o,2,0,0,k*.35)},
  floor(o,t,q){set(o,0,.10);set(o,1,.12);set(o,2,-.05+S(t*.8+q)*.05,0,S(t*.35+q*4)*.3);set(o,7,1.45,-.62);set(o,10,1.45,.62);set(o,8,-2.1);set(o,11,-2.1);set(o,3,.45,.2);set(o,5,.45,-.2);set(o,4,.8);set(o,6,.8+.3*Math.max(0,S(t*.7+q*5)));o[43]=-.80},
  swim(o,t,q,p){const s=S(p),c=Cs(p);o[45]=1.25;o[43]=-.55+.05*c;set(o,2,.75);set(o,3,1.9+s*1.25,.3);set(o,5,1.9-s*1.25,-.3);set(o,4,.35);set(o,6,.35);set(o,7,S(p*2)*.32);set(o,10,-S(p*2)*.32);set(o,8,-.2);set(o,11,-.2);set(o,0,0,s*.18)},
  tread(o,t,q){const s=S(t*2.2);o[43]=-.62+.04*S(t*1.5);o[45]=.18;set(o,3,.9,.8+.3*s);set(o,5,.9,-.8-.3*s);set(o,4,.7);set(o,6,.7);set(o,7,.45+.3*s);set(o,10,.45-.3*s);set(o,8,-.8-.3*s);set(o,11,-.8+.3*s)},
  dive(o,t,q,p){const s=S(t*3);o[45]=1.55;o[43]=-.5;set(o,2,.35);set(o,3,2.7,.2+.15*s);set(o,5,2.7,-.2-.15*s);set(o,7,s*.3);set(o,10,-s*.3);set(o,8,-.25);set(o,11,-.25)},
  punch(o,t,q,p){ANIM.idle(o,0,q);const k=S(Math.min(1,p)*PI),L=q>.5;set(o,0,-.10*k,0,(L?-1:1)*.35*k);set(o,1,-.06,0,(L?-1:1)*.55*k);set(o,L?3:5,.6+1.0*k,(L?.12:-.12)*(1-k));set(o,L?4:6,2.1-1.95*k);set(o,L?5:3,.7,L?-.1:.1);set(o,L?6:4,2.1);set(o,7,.32);set(o,8,-.25);set(o,10,-.28);set(o,11,-.2)},
  /** he gives up: both hands beside the head, the knees soft */
  handsup(o,t,q){const b=S(t*9+q*7)*.012;ANIM.idle(o,0,q);set(o,0,.03);set(o,1,.06+b);set(o,2,-.06,0,S(t*1.9+q)*.16);set(o,3,1.02,.92+b,.35);set(o,5,1.02,-.92-b,-.35);set(o,4,1.72);set(o,6,1.72);set(o,7,.22);set(o,8,-.36);set(o,10,.10);set(o,11,-.34);o[43]=-.03},
  /** an officer swings the short stick: back over the shoulder, then down. p: 0…1 */
  baton(o,t,q,p){ANIM.guard(o,t,q);const w=p<.5?S(p/.5*PI/2):1-(p-.5)/.5,f=p<.5?0:Math.min(1,(p-.5)/.22);set(o,0,-.04-.12*f,0,.16*w*(1-f));set(o,1,.05*w-.16*f,0,.42*w*(1-f)-.50*f);set(o,5,.75+1.75*w*(1-f)+.55*f,-.42*w*(1-f));set(o,6,1.9-.25*w-1.55*f);set(o,3,.95,-.02,-.1);set(o,4,1.55);set(o,7,.36+.14*f);set(o,8,-.34)},
  /** the stunner held out with both hands */
  stun(o,t,q){ANIM.idle(o,0,q);set(o,0,-.05);set(o,1,-.05);set(o,2,-.04);set(o,3,1.46,-.20,-.10);set(o,5,1.46,.20,.10);set(o,4,.12);set(o,6,.12);set(o,7,.30);set(o,8,-.24);set(o,10,-.24);set(o,11,-.16)},
  /** arms held behind the back */
  cuffed(o,t,q){const b=S(t*1.7+q)*.01;ANIM.idle(o,0,q);set(o,0,-.10);set(o,1,-.12+b);set(o,2,-.30,0,S(t*.6)*.10);set(o,3,-.62,-.08,-.25);set(o,5,-.62,.08,.25);set(o,4,.62,0,.55);set(o,6,.62,0,-.55);set(o,7,.10);set(o,8,-.16);set(o,10,-.02);set(o,11,-.10)},
  /** struck: the head goes back, one hand up to the face */
  flinch(o,t,q){ANIM.idle(o,0,q);set(o,0,.10,0,.12);set(o,1,.20,0,.30);set(o,2,.26,0,.50);set(o,3,1.05,.05,-.45);set(o,4,2.05);set(o,5,.35,-.55,.2);set(o,6,.95);set(o,7,-.22);set(o,8,-.30);set(o,10,.34);set(o,11,-.42)},
  /** fists up, ready */
  guard(o,t,q){const b=S(t*6+q*9);ANIM.idle(o,0,q);set(o,0,-.06,0,.18);set(o,1,-.08+b*.02,0,.14);set(o,2,-.04,0,-.25);set(o,3,.85+b*.05,-.06,-.1);set(o,4,1.95);set(o,5,.62-b*.05,.08,.1);set(o,6,2.15);set(o,7,.34);set(o,8,-.30);set(o,10,-.26);set(o,11,-.24);o[43]=-.02+Math.abs(b)*.012},
  /** sits on the ground after an accident and holds his leg */
  hurt(o,t,q){const b=S(t*1.5+q*5);set(o,0,.20+.03*b);set(o,1,-.16);set(o,2,-.20+.05*b,0,S(t*.7+q)*.28);set(o,7,1.30,-.12);set(o,8,-.28);set(o,10,1.52,.20);set(o,11,-1.35);set(o,5,.92+.03*b,.02,.25);set(o,6,.52);set(o,3,-.62,.34);set(o,4,.14);o[43]=-.80},
  toss(o,t,q,p){ANIM.idle(o,0,q);const k=Math.min(1,p),w=k<.4?k/.4:1-(k-.4)/.6,f=k<.4?0:Math.min(1,(k-.4)/.22);set(o,1,.12*w-.22*f,0,.5*w-.35*f);set(o,5,-.7*w*(1-f)+2.2*Math.max(0,.9-f*.9)*w+1.3*f,-.4);set(o,6,1.9*(1-f)+.2);set(o,3,.8*w,.3);set(o,4,.6);set(o,7,.3);set(o,10,-.3);set(o,11,-.3)},
  aim(o,t,q){ANIM.idle(o,0,q);set(o,3,1.5,-.10);set(o,4,.05);set(o,5,1.35,-.5,.5);set(o,6,1.9);set(o,1,0,0,.45);set(o,2,0,0,-.4);set(o,7,.2);set(o,10,-.25)},
  fall(o,t,q){ // lying on the back
    o[45]=-1.50;o[43]=-.83;set(o,0,0);set(o,1,0);set(o,2,.12+S(t*2)*.05,0,S(t*1.3)*.3);set(o,3,.2,1.1);set(o,5,.2,-1.1);set(o,4,.5);set(o,6,.5);set(o,7,.25,.15);set(o,10,.5,-.15);set(o,8,-.5);set(o,11,-1.0)},
  tumble(o,t,q,p){o[45]=-p;o[43]=-.35;set(o,3,2,1);set(o,5,1,-1.2);set(o,7,.9);set(o,8,-1.1);set(o,10,.2);set(o,11,-.7);set(o,4,.6);set(o,6,.8)},
  air(o,t,q){set(o,0,-.05);set(o,2,.1);set(o,3,.5,.75);set(o,5,.5,-.75);set(o,4,.5);set(o,6,.5);set(o,7,.55);set(o,8,-.85);set(o,10,-.05);set(o,11,-.55)},
  climb(o,t,q,p){const s=S(p*PI);set(o,3,2.6-p*1.6,.05);set(o,5,2.6-p*1.6,-.05);set(o,4,.5+s);set(o,6,.5+s);set(o,7,.4+s*1.0);set(o,8,-.6-s*1.1);set(o,10,.1);set(o,11,-.4);set(o,0,-.15*s)},
  carry(o,t,q,p,k){if(k>.02)gait(o,p,Math.min(.4,k),1);else ANIM.idle(o,t,q);set(o,3,.95,-.02);set(o,5,.95,.02);set(o,4,.75);set(o,6,.75)},
  cradle(o,t,q){ANIM.idle(o,t,q);set(o,1,.03,0,S(t*.9)*.08);set(o,2,-.30,0,-.22+S(t*.5)*.08);set(o,3,.47,0,-.97);set(o,4,.62,0,.30);set(o,5,.31,-.28,.99);set(o,6,.92,0,.25)},
  rest(o,t,q){ANIM.lie(o,t,q);set(o,2,.22,0,.18);set(o,3,-.02,.10,-.30);set(o,4,1.02,0,-.55);set(o,5,.06,-.06,.14);set(o,6,.86,0,.80)},
  /** at the wheel of a dhow */
  helm(o,t,q,p,k){ANIM.idle(o,t,q);k=k||0;set(o,1,-.04,0,-k*.12);set(o,2,-.02,0,S(t*.4+q)*.25+k*.2);set(o,3,.86+k*.30,-.04);set(o,5,.86-k*.30,.04);set(o,4,.78);set(o,6,.78);set(o,7,.10,.06);set(o,10,-.06,-.06)},
  /** hand over hand on a rope that comes up from below */
  haul(o,t,q){const s=S(t*3.4+q*6),a=.5+.5*s,b=.5-.5*s;set(o,0,-.26+.05*s);set(o,1,-.10,0,.12*s);set(o,2,-.18);set(o,3,.72+.62*a,-.16,-.1);set(o,5,.72+.62*b,.16,.1);set(o,4,.35+1.15*b);set(o,6,.35+1.15*a);set(o,7,.42,.05);set(o,8,-.32);set(o,10,-.12,-.05);set(o,11,-.18)},
  /** the singer: one hand behind the ear, the other keeps the beat */
  sing(o,t,q){ANIM.idle(o,t,q);const b=Math.abs(S(t*2.05));set(o,1,.05+.03*S(t*1.02));set(o,2,.16+.05*S(t*.8),.05,S(t*.5+q)*.25);set(o,5,1.05,-.62,.30);set(o,6,2.32);set(o,3,.55+.25*b,.10);set(o,4,1.05+.30*b)},
  /** both hands against something heavy, the feet dig in */
  push(o,t,q){const s=S(t*2.7+q*6);set(o,0,-.50+.03*s);set(o,1,-.10);set(o,2,.30,.10*S(t*.7));set(o,3,1.52,-.12,-.05);set(o,5,1.52,.12,.05);set(o,4,.34+.10*s);set(o,6,.34+.10*s);set(o,7,.86+.20*s,.04);set(o,8,-.70-.16*s);set(o,10,-.26-.18*s,-.04);set(o,11,-.24+.10*s)},
  behold(o,t,q){ANIM.idle(o,t,q);const b=S(t*1.1)*.015;set(o,5,.45+b,-.10,-.70);set(o,6,1.38-b,0,-.88);set(o,2,-.34,0,-.10)},beholdfloor(o,t,q){ANIM.floor(o,t,q);const b=S(t*1.1)*.015;set(o,5,.62+b,-.10,-.70);set(o,6,1.22-b,0,-.88);set(o,2,-.34,0,-.10)},
  /** something long lies on both open hands in front of the chest */
  hold(o,t,q){ANIM.idle(o,t,q);const b=S(t*1.1)*.012;set(o,5,.15+b,.10,-.10);set(o,6,1.05-b,1.20,-.10);set(o,3,.15+b,-.10,.10);set(o,4,1.05-b,-1.20,.10);set(o,2,-.10,0,0);set(o,1,-.05)},
  offer(o,t,q){ANIM.idle(o,t,q);set(o,5,1.05,-.02);set(o,6,.55);set(o,1,-.12);set(o,2,-.05)},
  // ---- prayer: standing, raised hands, bowing, on the ground, kneeling
  qiyam(o,t,q){set(o,1,.01+S(t*1.3+q*9)*.008);set(o,2,-.30);set(o,3,.42,-.02,-.30);set(o,5,.46,.02,.30);set(o,4,1.62,.35,-.55);set(o,6,1.52,-.35,.55);set(o,7,.02);set(o,10,-.02);set(o,8,-.03);set(o,11,-.02)},
  stand(o,t,q){ANIM.qiyam(o,t,q);set(o,3,.06,.06);set(o,5,.06,-.06);set(o,4,.12);set(o,6,.12)},
  takbir(o,t,q){ANIM.qiyam(o,t,q);set(o,2,-.05);set(o,3,1.0,.62,.35);set(o,5,1.0,-.62,-.35);set(o,4,2.15);set(o,6,2.15)},
  // ---- helpers of the emergency services
  /** one knee on the ground beside somebody, both hands at work */
  kneel(o,t,q){const s=S(t*2.3+q*5),b=S(t*1.1+q*3);o[43]=-.43;o[42]=-.02;set(o,0,-.34+.02*b);set(o,1,-.34+.03*b);set(o,2,-.10+.05*S(t*.6),0,.14*S(t*.45+q));set(o,10,.36,-.06);set(o,11,-1.66);set(o,12,-.72);set(o,7,1.78,.16);set(o,8,-1.50);set(o,9,.06);set(o,3,1.02+.10*s,.06,-.12);set(o,5,1.02-.10*s,-.06,.12);set(o,4,.52+.16*b);set(o,6,.52-.16*b)},
  /** too much sun: sits there, one hand on the forehead */
  dizzy(o,t,q){ANIM.floor(o,0,q);const b=S(t*.9+q*4);set(o,0,-.04+.03*b,0,.02*b);set(o,1,-.10+.03*b);set(o,2,-.34+.05*b,0,.10*S(t*.5));set(o,5,1.42,-.30,.16);set(o,6,2.02);set(o,3,.30,.34);set(o,4,.34)},
  /** walks behind something on wheels, both hands low on the bar */
  trolley(o,t,q,p,k){if(k>.02)gait(o,p,Math.min(.4,k),1);else ANIM.idle(o,t,q);set(o,1,-.10);set(o,3,.52,-.02);set(o,5,.52,.02);set(o,4,.46);set(o,6,.46)},
  /** feet apart, the nozzle in both hands at the hip, leaning into the push of the water */
  hose(o,t,q){const s=S(t*9+q)*.012;o[43]=-.05;set(o,0,-.12);set(o,1,-.08+s);set(o,2,.04);set(o,5,.66+s,-.12,-.16);set(o,6,1.02);set(o,3,.92+s,.02,.26);set(o,4,.60);set(o,7,.52,.05);set(o,8,-.42);set(o,9,.02);set(o,10,-.22,-.06);set(o,11,-.20);set(o,12,.28)},
  ruku(o,t,q){const b=S(t*1.2+q*5)*.008;o[42]=-.13;set(o,0,-1.36+b);set(o,1,-.10);set(o,2,.16);set(o,7,1.38-b);set(o,10,1.38-b);set(o,8,-.04);set(o,11,-.04);set(o,3,.82,.05);set(o,5,.82,-.05);set(o,4,.12);set(o,6,.12)},
  sujud(o,t,q){const b=S(t*1.2+q*5)*.006;o[43]=-.462;set(o,0,-2.02+b);set(o,1,-.06);set(o,2,.02);set(o,7,2.06-b);set(o,10,2.06-b);set(o,8,-1.60);set(o,11,-1.60);set(o,9,-1.15);set(o,12,-1.15);set(o,3,1.20,.30);set(o,5,1.20,-.30);set(o,4,2.30);set(o,6,2.30)},
  julus(o,t,q){o[43]=-.640;set(o,0,-.07);set(o,1,.03+S(t*1.2+q*5)*.008);set(o,2,-.22);set(o,7,1.06,.10);set(o,10,1.06,-.10);set(o,8,-2.56);set(o,11,-2.56);set(o,9,-1.2);set(o,12,-1.2);set(o,3,.42,.06);set(o,5,.42,-.06);set(o,4,.30);set(o,6,.30)},
  dua(o,t,q){ANIM.julus(o,t,q);set(o,2,-.05);set(o,3,.62,.02,-.12);set(o,5,.62,-.02,.12);set(o,4,1.62);set(o,6,1.62)},
  wudu(o,t,q){const s=S(t*6+q),f=S(t*.55)>.1;set(o,0,-.38);set(o,1,-.20);set(o,2,-.12);set(o,7,.42);set(o,10,.42);set(o,8,-.10);set(o,11,-.10);if(f){set(o,3,1.35,-.10,-.2);set(o,5,1.35,.10,.2);set(o,4,1.75+.12*s);set(o,6,1.75-.12*s)}else{set(o,3,.95+.10*s,-.12,-.35);set(o,5,.95-.10*s,.12,.35);set(o,4,.55);set(o,6,.55)}},
  // ---- everyday life
  eat(o,t,q){ANIM.sit(o,t,q);const c=(t*.42+q)%1,k=c<.5?S(c*2*PI):0;set(o,5,.72+.42*k,-.10+.06*k,.12);set(o,6,1.05+1.22*k);set(o,2,-.10+.06*k);set(o,3,.72,.08,-.1);set(o,4,1.0)},
  eatfloor(o,t,q){ANIM.floor(o,t,q);const c=(t*.42+q)%1,k=c<.5?S(c*2*PI):0;set(o,5,.75+.45*k,-.10,.12);set(o,6,.70+1.55*k);set(o,2,-.12+.06*k)},
  drink(o,t,q){ANIM.idle(o,t,q);const c=(t*.36+q)%1,k=c<.55?S(c/.55*PI):0;set(o,5,.55+.62*k,-.06,.14);set(o,6,1.25+.95*k);set(o,2,.10*k)},
  sip(o,t,q){ANIM.sit(o,t,q);const c=(t*.22+q)%1,k=c<.4?S(c/.4*PI):0;set(o,5,.66+.50*k,-.08,.14);set(o,6,1.20+1.02*k);set(o,2,.06*k,0,S(t*.4+q)*.25)},
  sipfloor(o,t,q){ANIM.floor(o,t,q);const c=(t*.22+q)%1,k=c<.4?S(c/.4*PI):0;set(o,5,.62+.55*k,-.10,.14);set(o,6,1.10+1.12*k)},
  lie(o,t,q){o[45]=-1.52;o[43]=-.80;set(o,1,.02+S(t*1.1)*.012);set(o,2,.12);set(o,3,.16,.20);set(o,5,.16,-.20);set(o,4,.62,0,-.62);set(o,6,.62,0,.62);set(o,7,.02,.05);set(o,10,.02,-.05);set(o,8,-.05);set(o,11,-.05)},
  bench(o,t,q,p,k){o[45]=-1.57;o[43]=-.42;set(o,2,.05);const e=1-(k||0);set(o,3,1.52,.42*e+.12);set(o,5,1.52,-.42*e-.12);set(o,4,1.35*e,0,0);set(o,6,1.35*e,0,0);set(o,7,.55,.14);set(o,10,.55,-.14);set(o,8,-1.72);set(o,11,-1.72)},
  situp(o,t,q,p,k){const u=k||0;o[45]=-1.50+u*.95;o[43]=-.80+.05*u;set(o,0,.10*u);set(o,1,.16*u);set(o,2,.12);set(o,7,.95+u*.95,.08);set(o,10,.95+u*.95,-.08);set(o,8,-1.75);set(o,11,-1.75);set(o,3,2.35,.55);set(o,5,2.35,-.55);set(o,4,2.0);set(o,6,2.0)},
  curl(o,t,q,p,k){ANIM.idle(o,0,q);const a=S(p)>0?S(p):0,b=S(p)<0?-S(p):0;set(o,2,0);set(o,3,.12+.25*a,.12);set(o,5,.12+.25*b,-.12);set(o,4,.22+2.0*a);set(o,6,.22+2.0*b)},
  squat(o,t,q,p,k){const d=1-(k??1);o[43]=-.40*d;o[42]=-.12*d;set(o,0,-.50*d);set(o,1,-.08);set(o,2,.25*d);set(o,7,1.52*d+.02,.14);set(o,10,1.52*d+.02,-.14);set(o,8,-1.95*d-.03);set(o,11,-1.95*d-.03);set(o,9,.88*d);set(o,12,.88*d);set(o,3,-.55,.85,.3);set(o,5,-.55,-.85,-.3);set(o,4,2.05);set(o,6,2.05)},
  fish(o,t,q,p,k){ANIM.idle(o,0,q);const j=(k||0)*S(t*13)*.07;set(o,0,.03+.05*(k||0));set(o,1,.02+.08*(k||0));set(o,3,.80+j,-.16,-.22);set(o,4,1.12);set(o,5,.68+j,.02,.18);set(o,6,1.02);set(o,2,-.10,0,S(t*.5)*.10);set(o,7,.16);set(o,10,-.20);set(o,11,-.08)},
  cast(o,t,q,p){ANIM.idle(o,0,q);const k=Math.min(1,p),a=k<.45?k/.45:1-(k-.45)/.55*.9,f=k<.45?0:Math.min(1,(k-.45)/.2);set(o,5,.68+1.75*a*(1-f*.55),-.10);set(o,6,1.0+.7*a*(1-f));set(o,3,.80+1.45*a*(1-f*.55),-.1);set(o,4,1.12+.6*a*(1-f));set(o,1,.10*a-.16*f)},
  serve(o,t,q){ANIM.idle(o,t,q);const s=S(t*1.7+q*6),u=Math.max(0,S(t*.8+q*3));set(o,1,-.08);set(o,2,-.18);set(o,3,.55+.20*s*u,.02,-.12);set(o,5,.60-.20*s*u,-.02,.12);set(o,4,.95+.15*s);set(o,6,.95-.15*s)},
  type(o,t,q){ANIM.sit(o,t,q);const s=S(t*7+q*4)*.05;set(o,3,.60+s,-.05);set(o,5,.60-s,.05);set(o,4,1.12);set(o,6,1.12);set(o,2,-.12)},
  barber(o,t,q){ANIM.idle(o,t,q);const s=S(t*4+q);set(o,1,-.10);set(o,2,-.22);set(o,3,1.15,.10,-.15);set(o,4,.85+.08*s);set(o,5,1.20+.06*s,-.10,.15);set(o,6,.80+.16*S(t*9))},
  pour(o,t,q){ANIM.idle(o,t,q);const k=.5+.5*S(t*1.3+q);set(o,3,.95+.25*k,.10);set(o,4,.95);set(o,5,.70,-.08);set(o,6,1.05);set(o,2,-.18)},
  pray0(o,t,q){ANIM.qiyam(o,t,q)},
  hands(o,t,q){ANIM.idle(o,t,q);const b=S(t*1.3+q*5)*.04;set(o,3,.42,2.22+b);set(o,5,.42,-2.22-b);set(o,4,.85);set(o,6,.85)},
  work(o,t,q){ANIM.idle(o,t,q);const s=S(t*3.4+q*6);set(o,0,-.22);set(o,1,-.18+.06*s);set(o,3,.75+.25*s,.05,-.2);set(o,5,.65+.25*s,-.15,.2);set(o,4,.7);set(o,6,.9);set(o,2,-.1)},
  scold(o,t,q){ANIM.idle(o,t,q);const s=S(t*8);set(o,5,1.35+.18*s,-.18);set(o,6,.85+.3*s);set(o,3,.2,.55);set(o,4,1.7);set(o,1,-.08);set(o,2,-.05+.05*s)}
};
const M=new Float32Array(NB*12),tmp=new Float32Array(12);
/** turns angles into 3x4 bone matrices, written at row r of the bone texture */
function solve(o,out,off){for(let b=0;b<NB;b++){const x=o[b*3],y=o[b*3+1],z=o[b*3+2],cx=Cs(x),sx=S(x),cy=Cs(y),sy=S(y),cz=Cs(z),sz=S(z);
    // R = Ry * Rx * Rz
    const r00=cy*cz+sy*sx*sz,r01=-cy*sz+sy*sx*cz,r02=sy*cx,r10=cx*sz,r11=cx*cz,r12=-sx,r20=-sy*cz+cy*sx*sz,r21=sy*sz+cy*sx*cz,r22=cy*cx,[px,py,pz]=PIV[b];const tx=px-(r00*px+r01*py+r02*pz),ty=py-(r10*px+r11*py+r12*pz),tz=pz-(r20*px+r21*py+r22*pz),k=b*12;
    if(PAR[b]<0){ // root: extra pitch about the hip and an offset
      const a=o[45],c=Cs(-a),s=S(-a),Y=.95;const Rx=[c,-s,0,s*Y],Ry=[s,c,0,Y-c*Y];const L=[[r00,r01,r02,tx],[r10,r11,r12,ty],[r20,r21,r22,tz]];for(let i=0;i<4;i++){M[k+i]=Rx[0]*L[0][i]+Rx[1]*L[1][i]+(i===3?Rx[3]+o[42]:0);M[k+4+i]=Ry[0]*L[0][i]+Ry[1]*L[1][i]+(i===3?Ry[3]+o[43]:0);M[k+8+i]=L[2][i]+(i===3?o[44]:0)}}
    else{const p=PAR[b]*12;for(let i=0;i<3;i++){const a=M[p+i*4],q=M[p+i*4+1],c=M[p+i*4+2],d=M[p+i*4+3];M[k+i*4]=a*r00+q*r10+c*r20;M[k+i*4+1]=a*r01+q*r11+c*r21;M[k+i*4+2]=a*r02+q*r12+c*r22;M[k+i*4+3]=a*tx+q*ty+c*tz+d}}}
  out.set(M,off)}

const pickN=(a,r)=>a[Math.floor(r*a.length)%a.length],cl=new THREE.Color(),rgb=h=>{cl.setStyle(h,THREE.LinearSRGBColorSpace);return[cl.r,cl.g,cl.b]};
/** what one person looks like, from a random number 0..1 */
export function looks(kind,r,o={}){const K=KINDS[kind],q=(r*7.13)%1,w=(r*3.71)%1,s=(r*11.9)%1;const wk=kind==='worker'||kind==='cook'||kind==='mech'||kind==='clerk'||kind==='builder'||kind==='sweeper';return{kind,seed:r,a:rgb(o.a||pickN(K.a,r)),b:rgb(o.b||pickN(K.b,q)),skin:o.skin??(wk?3+Math.floor(s*3):Math.floor(s*4)),face:o.face??pickN(K.f,w),scale:o.scale??(kind==='boy'||kind==='pupil'||kind==='kid'?.68+q*.12:kind==='girl'||kind==='pupilg'?.62+q*.12:kind.startsWith('abaya')||kind==='lady'?.93+q*.05:.97+q*.07)}}

export class Crowd{
  constructor(scene,cap=80,fleet,o={}){this.cap=cap;this.hiN=o.hi??10;this.hiR=o.hiR??13;this.fleet=fleet;this.org={value:new THREE.Vector3()};this.data=new Float32Array(NB*3*4*cap);this.tex=new THREE.DataTexture(this.data,NB*3,cap,THREE.RGBAFormat,THREE.FloatType);this.tex.needsUpdate=true;const face=faceAtlas(o.face||512);
    this.m=mat({vs:VS,fs:FS,side:THREE.DoubleSide,uniforms:{uBones:{value:this.tex},uFace:{value:face},uOrg:this.org,uSkin:{value:SKIN.map(c=>{const q=rgb(c);return new THREE.Color(...q.map(v=>v*v*(v*.305+.695)))})}}});this.P={};this.scene=scene;this.pose=A();this.pose2=A();this.n=0}
  pool(k,hi){const id=k+(hi?'+':'');let p=this.P[id];if(p)return p;const g=person(KINDS[k].o,hi),b=new THREE.InstancedInterleavedBuffer(new Float32Array((hi?this.hiN+2:this.cap)*16),16);b.setUsage(THREE.DynamicDrawUsage);['iP','iR','iC','iD'].forEach((n,i)=>g.setAttribute(n,new THREE.InterleavedBufferAttribute(b,4,i*4)));g.instanceCount=0;const q=new THREE.Mesh(g,this.m);q.frustumCulled=false;q.renderOrder=10;q.layers.enable(1);q.layers.enable(3);this.scene.add(q);return this.P[id]={g,b,q,n:0}}
  begin(x,z,cx=x,cz=z){this.cx=cx;this.cz=cz;this.hn=0;this.org.value.set(Math.round(x/64)*64,0,Math.round(z/64)*64);this.n=0;for(const k in this.P)this.P[k].n=0}
  /** p: {look,x,y,z,h, anim,t,ph,k, blend:{anim,...}, w}; returns the row used */
  add(p,time){if(this.n>=this.cap)return-1;const L=p.look,hi=this.hn<this.hiN&&(p.hero||Math.hypot(p.x-this.cx,p.z-this.cz)<this.hiR),P=this.pool(L.kind,hi),r=this.n++,o=this.pose;if(hi)this.hn++;o.fill(0);(ANIM[p.anim]||ANIM.idle)(o,p.t??time,L.seed,p.ph||0,p.k||0);
    if(p.from&&p.w<1){const q=this.pose2;q.fill(0);(ANIM[p.from]||ANIM.idle)(q,p.t??time,L.seed,p.ph||0,p.k||0);const w=p.w*p.w*(3-2*p.w);for(let i=0;i<46;i++)o[i]=q[i]+(o[i]-q[i])*w}
 const ex=p.ex|0;if(ex){const a=p.anim,w=a==='gait'||a==='idle'||a==='walk'||a==='greet';
      if(ex&2&&a!=='carry'){set(o,3,w?o[3*3+2]*.30:.03,.09);set(o,4,.07)}if(ex&1&&w){set(o,5,o[5*3+2]*.30,-.09);set(o,6,.07)}if(ex&8&&a!=='carry'){set(o,3,.26,-.02,-.10);set(o,4,1.42)}if(ex&16&&a!=='wave'){set(o,5,.46,-.02,-.05);set(o,6,1.62)}}
    if(p.look2!==undefined){o[2*3+1]+=p.look2}solve(o,this.data,r*NB*12);
    if(L.scale<.84){const f=1+(.84-L.scale)*1.15,D=this.data,k=(r*NB+B.head)*12;for(let i=k;i<k+12;i+=4){const a=D[i],b=D[i+1],c=D[i+2];D[i+3]+=(1-f)*(b*1.47+a*.01);D[i]=a*f;D[i+1]=b*f;D[i+2]=c*f}}
    const g=this.org.value,i=P.n++*16,D=P.b.array;D[i]=p.x-g.x;D[i+1]=p.y;D[i+2]=p.z-g.z;D[i+3]=L.scale;D[i+4]=Cs(p.h);D[i+5]=S(p.h);D[i+6]=r;D[i+7]=L.seed%1+ex;D[i+8]=L.a[0];D[i+9]=L.a[1];D[i+10]=L.a[2];D[i+11]=L.skin;D[i+12]=L.b[0];D[i+13]=L.b[1];D[i+14]=L.b[2];D[i+15]=L.face<0?L.face:L.face+(p.shut?.97:p.mo>0?Math.min(1,p.mo)*.9:0);
    if(this.fleet&&p.shadow!==0)this.fleet.shadow(p.x,p.gy??p.y,p.z,.34,.30,p.h,.42);return r}
  /** world position of a palm: side 0 left, 1 right */
  palm(r,p,side,out,lift=0){const b=side?6:4,k=(r*NB+b)*12,D=this.data,q=side?.215-lift:lift-.215,f=p.look.scale,v=i=>(D[k+i]*.03+D[k+i+1]*.83+D[k+i+2]*q+D[k+i+3])*f,x=v(0),y=v(4),z=v(8),c=Cs(p.h),s=S(p.h);out.set(p.x+x*c-z*s,p.y+y,p.z+x*s+z*c);return out}
  /** a place in front of the chest, where something hangs from the neck */
  chest(r,p,out){const k=(r*NB+B.chest)*12,D=this.data,f=p.look.scale,v=i=>(D[k+i]*.155+D[k+i+1]*1.08+D[k+i+3])*f,x=v(0),y=v(4),z=v(8),c=Cs(p.h),s=S(p.h);out.set(p.x+x*c-z*s,p.y+y,p.z+x*s+z*c);return out}
  /** the bridge of the nose, and where the face is turned (out.w) */
  brow(r,p,out){const k=(r*NB+B.head)*12,D=this.data,f=p.look.scale,v=(i,X,Y)=>D[k+i]*X+D[k+i+1]*Y,X=.118,Y=1.632,x=(v(0,X,Y)+D[k+3])*f,y=(v(4,X,Y)+D[k+7])*f,z=(v(8,X,Y)+D[k+11])*f,c=Cs(p.h),s=S(p.h);out.set(p.x+x*c-z*s,p.y+y,p.z+x*s+z*c);out.w=p.h+Math.atan2(D[k+8],D[k]);return out}
  /** world position and direction of the right hand of the row returned by add */
  hand(r,p,out){const k=r*NB*12+13*12,D=this.data,x=(D[k]*.02+D[k+1]*.80+D[k+2]*.215+D[k+3])*p.look.scale,y=(D[k+4]*.02+D[k+5]*.80+D[k+6]*.215+D[k+7])*p.look.scale,z=(D[k+8]*.02+D[k+9]*.80+D[k+10]*.215+D[k+11])*p.look.scale,c=Cs(p.h),s=S(p.h);out.set(p.x+x*c-z*s,p.y+y,p.z+x*s+z*c);return out}
  end(){for(const k in this.P){const p=this.P[k];p.g.instanceCount=p.n;p.q.visible=p.n>0;if(p.n){p.b.clearUpdateRanges();p.b.addUpdateRange(0,p.n*16);p.b.needsUpdate=true}}this.tex.needsUpdate=true}
}
