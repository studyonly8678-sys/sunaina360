// The ground: a height-mapped mesh whose colours come from four nested top-down paintings
// (satellite photo, land use, roads, markings, soft contact shadows) that follow the camera.
import*as THREE from'../vendor/three.module.min.js';
import{mat,common,TERRAIN_GLSL}from'./shaders.js';
import{CELL}from'./codec.js';

export const LEVELS=[24,80,300,1400,8000];
const PV=`uniform vec3 uView;out vec2 P;vec4 place(vec2 w){P=w;return vec4((w-uView.xy)*uView.z,0.,1.);}\n`;
const NOISE=`uniform sampler2D uNoise;uniform float uPx;`;
const SAT=`uniform sampler2D uSatA,uSatN;vec3 sat(vec2 p){vec2 q=(p-vec2(-20480.,-22528.))/vec2(40960.,30720.);vec2 e=abs(q-.5);if(max(e.x,e.y)<.4995)return textureLod(uSatN,q,0.).rgb;return textureLod(uSatA,(p-vec2(-27000.,-23000.))/vec2(58000.,90000.),0.).rgb;}\n`;
export const ROADMARK=`
float band(float d,float w,float px){float h=max(w*.5,px*.55);return (1.-smoothstep(h-px*.5,h+px*.5,abs(d)))*min(1.,w*.5/h);}
float dash(float s,float on,float per,float px){float f=mod(s,per);return smoothstep(-px*.5,px*.5,f)*(1.-smoothstep(on-px*.5,on+px*.5,f));}
bool bit(float f,float b){return mod(floor(f/b+.001),2.)>.5;}
// lines painted on the asphalt: rgb + coverage. u across (right +), s along, all in metres
vec4 roadMark(float u,float s,float hw,float L,float tA,float tB,float cls,float fl,float px){
 if(bit(fl,1.)||cls>8.5||bit(fl,128.))return vec4(0.);
 bool one=bit(fl,8.),link=bit(fl,16.),zA=bit(fl,2.),zB=bit(fl,4.);float dA=s-tA,dB=L-s-tB;vec3 W=vec3(.93),Y=vec3(.93,.70,.16);vec4 o=vec4(0.);
 if(bit(fl,32.)){float a=L<300.?L*.5:L/3.,b=L<300.?L*.5:L*2./3.;float h=min(abs(s-a),abs(s-b));if(h<1.7&&abs(u)<hw){float k=fract((abs(u)+h)*.55);return vec4(mix(vec3(.12),Y,step(.5,k)),1.-smoothstep(1.55,1.7,h));}}
 if(min(dA,dB)<0.)return vec4(0.);
 float zone=99.;if(zB)zone=dB;if(zA&&dA<zone)zone=dA;
 if(zone<5.6&&abs(u)<hw){ // crossing and stop line
  if(zone<3.7&&zone>.7)return vec4(W,band(mod(u+.5,1.)-.5,.5,px)*smoothstep(.7,.8,zone)*(1.-smoothstep(3.6,3.7,zone)));
  float side=one?1.:(zB&&dB==zone?step(.12,u):step(u,-.12));return vec4(W,band(zone-4.9,.45,px)*side);}
 float n=max(1.,floor((one?2.*hw:hw)/3.5+.5)),w=(one?2.*hw:hw)/n;float a=0.;
 if(cls<4.5||n>1.){float k=(one?u+hw:abs(u))/w,i=floor(k+.5);if(i>.5&&i<n-.5)a=max(a,band((k-i)*w,.15,px)*(zone<26.?1.:dash(s,cls<1.5?4.:3.,cls<1.5?12.:9.,px)));}
 if(a>0.)o=vec4(W,a);
 if(!one&&cls<4.5&&hw>2.6){float solid=min(dA,dB)<18.?1.:dash(s,3.,9.,px);float c=hw>6.?max(band(u-.13,.12,px),band(u+.13,.12,px)):band(u,.14,px)*solid;if(c>o.a)o=vec4(hw>6.?Y:W,c);}
 if(cls<3.5&&!link||cls<1.5){float e=band(abs(u)-(hw-.4),.16,px);if(e>o.a)o=vec4(cls<1.5||one&&u<0.?Y:W,e);}
 if(zone>9.&&zone<14.&&one||zone>9.&&zone<14.&&!one&&(zB&&dB==zone?u>0.:u<0.)){float k=(one?u+hw:abs(u))/w,x=(fract(k)-.5)*w,y=zone-9.;float ar=y<1.9?step(abs(x),(y)*.28)*step(.0,y):step(abs(x),.09)*step(y,4.6);if(ar>o.a&&w>2.4)o=vec4(W,ar);}
 o.a*=.86;return o;}
`;
const ASPH=`
vec3 asphalt(vec2 p,float cls,float u,float hw,float s,float seed,bool one){vec4 n=texture(uNoise,p*.021),m=texture(uNoise,p*.0043);float base=cls<1.5?.262:cls<4.5?.285:cls<7.5?.335:.36;
 vec3 c=vec3(base)*vec3(1.,.992,.975)*(.88+.17*n.g+.12*m.b);
 // wheel tracks polished dark, oil down the middle of each lane
 float ln=max(1.,floor((one?2.*hw:hw)/3.5+.5)),w=(one?2.*hw:hw)/ln,x=(fract((one?u+hw:abs(u))/w)-.5)*w;float tr=exp(-pow((abs(x)-.78)*2.9,2.)),oil=exp(-x*x*9.);if(cls<7.5&&hw>2.4)c*=1.-.10*tr*(.6+.8*m.g)-.09*oil*smoothstep(.35,.7,texture(uNoise,vec2(s*.011,seed*3.1+floor(u/3.))).b);
 // cracks and sealed joints
 float ck=texture(uNoise,p*.047).a,old=smoothstep(.40,.62,texture(uNoise,p*.0031+seed).b)*step(3.5,cls);c*=1.-.30*(1.-smoothstep(.0,.05+uPx*.3,ck))*old;
 // square patches where the street was dug up
 if(cls>2.5&&cls<8.5){vec2 q=vec2(s/17.,(u+hw)/2.2),i=floor(q),f=fract(q);float h=fract(sin(dot(i,vec2(12.98,78.2))+seed*43.)*437.5);if(h>.90){vec2 e=min(f,1.-f)*vec2(17.,2.2);float k=smoothstep(.0,.06+uPx,min(e.x-3.2*fract(h*91.),e.y-.1));c=mix(c,vec3(base*.80)*(.94+.10*n.r),k);c*=1.-.28*k*(1.-smoothstep(.0,.07+uPx,min(e.x-3.2*fract(h*91.),e.y-.1)-.05));}
  // iron covers
  float sp=39.+13.*fract(seed*7.7),sc=mod(s+seed*31.,sp)-sp*.5,uc=u-(fract(seed*5.3)-.5)*hw;float r=length(vec2(sc,uc));if(r<.46&&uPx<.2){float ring=smoothstep(.40,.375,r);float bars=.75+.25*step(.5,fract(sc*9.))*step(.5,fract(uc*9.));c=mix(vec3(.17),vec3(.31,.30,.29)*bars,ring*step(.02,abs(r-.33)));}}
 float edge=smoothstep(hw-1.0,hw-.02,abs(u));c=mix(c,vec3(.60,.53,.43),edge*smoothstep(.25,.75,n.g+m.g*.4-.12)*.55);return c;}
`;

function paintMats(sat){
  const un={uView:{value:new THREE.Vector3()},uPx:{value:.1},uNoise:common.uNoise,uSatA:sat.uSatA,uSatN:sat.uSatN};
  const mk=(vs,fs,o={})=>{const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:un,vertexShader:PV+vs,fragmentShader:'precision highp float;out vec4 oC;in vec2 P;\n'+NOISE+fs,side:THREE.DoubleSide,depthTest:false,depthWrite:false,blending:THREE.NoBlending});
    if(o.code!==undefined){m.blending=THREE.CustomBlending;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ConstantAlphaFactor;m.blendDstAlpha=THREE.OneMinusSrcAlphaFactor;m.blendAlpha=o.code}
    if(o.mul){m.blending=THREE.CustomBlending;m.blendSrc=THREE.ZeroFactor;m.blendDst=THREE.SrcColorFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneFactor}m.transparent=true;return m};
  const seg=`in vec4 aA;in vec4 aB;in vec4 aC;in vec2 aQ;out vec4 V;flat out vec4 F;flat out vec4 K;
   void seg(float l,float r,float ext){vec2 o=(modelMatrix*vec4(0.,0.,0.,1.)).xz,a=aA.xy+o,b=aA.zw+o,d=b-a;float len=max(length(d),1e-3);d/=len;vec2 rt=vec2(-d.y,d.x);
    float s=mix(-ext,len+ext,aQ.x),u=mix(-l,r,aQ.y);V=vec4(u,s,aB.z+s,len);F=vec4(aB.x,aB.y,aB.w,aC.w);K=aC;gl_Position=place(a+d*s+rt*u);}\n`;
  const M={un,
    base:mk(`in vec2 aQ;void main(){gl_Position=place(uView.xy+(aQ*2.-1.)/uView.z);}`,SAT+`void main(){oC=vec4(sat(P),0.);}`),
    land:mk(`in vec2 aXZ;void main(){gl_Position=place((modelMatrix*vec4(aXZ.x,0.,aXZ.y,1.)).xz);}`,SAT+`void main(){vec3 c=sat(P);float bl=smoothstep(-.03,.05,c.b-c.r);vec4 n=texture(uNoise,P*.009),m=texture(uNoise,P*.071);
      c=mix(c,vec3(.80,.73,.62),bl);float g=smoothstep(.03,.12,2.*c.g-c.r-c.b);c=mix(c,vec3(.77,.70,.59),mix(.38,.12,g)*step(uPx,2.));c*=.90+.12*n.g+.10*m.g*step(uPx,1.);c=mix(c,c*vec3(1.06,1.,.92),n.b*.4);oC=vec4(c,mix(.7,.84,g));}`),
    use:mk(`in vec2 aXZ;in vec4 aL;in vec2 aT;out vec4 L;flat out vec2 T;void main(){L=aL;T=aT;gl_Position=place((modelMatrix*vec4(aXZ.x,0.,aXZ.y,1.)).xz);}`,SAT+`in vec4 L;flat in vec2 T;
      float ln(float d,float w){float h=max(w*.5,uPx*.5);return (1.-smoothstep(h-uPx*.5,h+uPx*.5,abs(d)))*min(1.,w*.5/h);}
      void main(){int t=int(T.x+.5);vec2 q=L.xy,H=L.zw;vec4 n=texture(uNoise,P*.013),m=texture(uNoise,P*.09);vec3 s=sat(P),c=s;float a=.7;s=mix(s,vec3(.77,.70,.59),smoothstep(-.03,.05,s.b-s.r));
       if(t==1||t==11){c=mix(vec3(.37,.42,.24),vec3(.45,.48,.30),n.g)*(.84+.3*m.g);if(t==11)c=mix(c,vec3(.36,.47,.24),.5);c=mix(c,s,.18);a=1.;}
       else if(t==2){float st=step(.5,fract(q.x/12.));c=mix(vec3(.30,.47,.20),vec3(.36,.53,.24),st)*(.92+.16*m.g);vec2 h=min(H-1.5,vec2(52.,34.));if(h.x>12.&&h.y>7.){float r=min(9.15,h.y*.3);float e=max(ln(max(abs(q.x)-h.x,abs(q.y)-h.y),.14),max(ln(q.x,.14)*step(abs(q.y),h.y),ln(length(q)-r,.14)));
          vec2 b=vec2(h.x-min(16.5,h.x*.32),min(20.,h.y*.6));e=max(e,ln(abs(q.x)-b.x,.14)*step(abs(q.y),b.y));e=max(e,ln(abs(q.y)-b.y,.14)*step(b.x,abs(q.x))*step(abs(q.x),h.x));c=mix(c,vec3(.92),e*.8);}a=1.;}
       else if(t==3){float r=.5+.5*sin(q.y*1.05);c=mix(vec3(.50,.42,.30),vec3(.34,.42,.20),.35+.4*n.g+.18*r*step(uPx,1.));c=mix(c,s,.42);a=.86;}
       else if(t==4){c=vec3(.385,.385,.39)*(.88+.18*n.g+.1*m.g);float v=mod(q.y+5.,16.5);float in2=step(v,10.);float e=ln(mod(q.x+1.3,2.6)-1.3,.11)*in2;e=max(e,ln(v-5.,.11));c=mix(c,vec3(.90),e*.75*step(uPx,.6));a=.3;}
       else if(t==5){c=mix(s,vec3(.66,.62,.56),.45)*(.88+.2*n.g);a=.6;}
       else if(t==6){c=mix(vec3(.87,.80,.66),s,.25)*(.93+.1*n.g);}
       else if(t==7){c=vec3(.60,.56,.50)*(.75+.5*m.g);a=.6;}
       else if(t==8){vec2 g=abs(fract(P/1.2)-.5);float e=step(.475,max(g.x,g.y))*step(uPx,.3);float k=mod(floor(P.x/6.)+floor(P.y/6.),2.);c=mix(vec3(.76,.71,.64),vec3(.68,.62,.55),k*.6)*(1.-.14*e)*(.94+.1*n.g);a=.5;}
       else if(t==9){c=vec3(.80,.73,.62)*(.92+.12*n.g);vec2 g=fract(P/vec2(2.6,1.7))-.5;float e=smoothstep(.36,.22,length(g*vec2(1.,1.5)));c=mix(c,vec3(.70,.63,.53),e*.55*step(uPx,.5));}
       else if(t==10){c=mix(vec3(.10,.36,.42),vec3(.16,.47,.50),n.g);a=.15;}
       else if(t==12){c=mix(vec3(.80,.71,.57),s,.35)*(.86+.24*n.g);}
       else if(t==13||t==16){vec2 g=abs(fract(P/7.5)-.5);c=vec3(.63,.625,.61)*(1.-.10*step(.49,max(g.x,g.y))*step(uPx,.4))*(.92+.12*n.g);if(t==16){c=vec3(.42,.42,.42)*(.9+.16*n.g);if(H.y<40.)c=mix(c,vec3(.93,.72,.16),ln(q.y,.3)*.85);}a=.35;}
       else if(t==14){c=vec3(.30,.30,.305)*(.86+.2*n.g+.1*m.g);float e=ln(q.y,.9)*step(mod(q.x,60.),36.);e=max(e,ln(abs(q.y)-(H.y-2.5),.9));float d=H.x-abs(q.x);e=max(e,step(d,42.)*step(8.,d)*step(fract(q.y/3.6),.5)*step(abs(q.y),H.y-4.));c=mix(c,vec3(.93),e*.85);a=.3;}
       else if(t==15||t==18){vec2 g=abs(fract(P/vec2(.8,.4))-.5);c=mix(s,vec3(.72,.68,.62),.6)*(1.-.08*step(.46,max(g.x,g.y))*step(uPx,.15))*(.92+.13*n.g);a=.5;}
       else if(t==17){c=mix(vec3(.45,.43,.32),vec3(.36,.42,.26),n.g);a=.86;}
       else if(t==19){c=vec3(.60,.27,.20)*(.92+.14*n.g);a=.5;}
       else if(t==20){c=mix(s,vec3(.58,.56,.38),.45*n.g+.15)*(.92+.12*m.g);a=.8;}
       oC=vec4(c,a);}`),
    side:mk(seg+`void main(){float w=floor(aC.z/10.),sd=aC.z-w*10.;bool un=mod(aC.w,2.)>.5;float r=aB.x+(un?0.:sd),l=aB.x+max(un?0.:sd,min(aB.y,6.));if(sd<.05&&aB.y<.1){gl_Position=vec4(9.,9.,9.,1.);return;}seg(l,r,r);}`,
      `in vec4 V;flat in vec4 F;flat in vec4 K;void main(){float s=V.y,len=V.w,u=V.x,hw=F.x,med=F.y,cls=floor(K.z/10.),sd=K.z-cls*10.;float dx=max(max(-s,s-len),0.);float d=dx>0.?length(vec2(dx,u)):abs(u);
       bool onMed=u<0.&&med>.1&&dx<=0.;float lim=onMed?hw+med:hw+sd;if(d>lim+uPx)discard;if(!onMed&&sd<.05)discard;float a=1.-smoothstep(lim-uPx,lim+uPx*.3,d);
       vec4 n=texture(uNoise,P*.03);float sd1=fract(F.z*.731),sd2=fract(F.z*3.17),y=d-hw,al=V.z;vec3 grey=vec3(.60,.585,.56),red=vec3(.56,.35,.29),sandy=vec3(.72,.63,.48);
       vec3 c;if(sd1<.4){float bnd=step(sd-.45,y)+step(y,.42);c=mix(mix(grey,vec3(.68,.66,.62),step(.5,fract(floor(al/.8)*.5+floor(y/.8)*.5))*.5),red,min(1.,bnd));}else if(sd1<.72){vec2 k=vec2(al,y)/1.6;vec2 f2=abs(fract(k)-.5);c=mix(sandy,red,step(f2.x+f2.y,.30)*.85);c=mix(c,grey,step(.485,max(f2.x,f2.y)));}else c=mix(red*1.08,grey,step(.62,fract(al/3.2)));
       c*=.86+.26*n.g;c=mix(c,vec3(.66,.58,.46),smoothstep(.55,.82,n.b+n.g*.3-.08)*.5);
       if(onMed){float h=fract(sin(F.z*7.3)*91.);if(med>1.2){vec3 soil=mix(vec3(.60,.50,.37),vec3(.36,.45,.21),smoothstep(.25,.6,n.g+h*.5));c=d>hw+.45?soil*(.85+.3*texture(uNoise,P*.2).g):c;}if(med>=6.)a*=1.-smoothstep(hw+.3,hw+.34,d);}
       float kb=smoothstep(hw+.19+uPx*.5,hw+.17-uPx*.5,d);vec3 k=vec3(.80,.79,.76);if(cls<4.5&&cls>.5)k=mix(vec3(.16),vec3(.93),step(.5,fract(V.z*.5)));if(K.w>255.){float kw=smoothstep(hw+1.25,hw+1.2,d);c=mix(vec3(.45,.44,.43)*(.9+.15*n.g),mix(vec3(.72,.06,.06),vec3(.93),step(.5,fract(V.z*.25))),kw);}else c=mix(c,k*(.9+.15*n.r),kb);
       oC=vec4(c,a);}`,{code:.5}),
    road:mk(seg+`void main(){float r=aB.x+(mod(aC.w,2.)>.5?.6:.08);seg(r,r,r);}`,
      `bool bitf(float f,float b){return mod(floor(f/b+.001),2.)>.5;}`+ASPH+`in vec4 V;flat in vec4 F;flat in vec4 K;void main(){float s=V.y,len=V.w,u=V.x,hw=F.x,cls=floor(K.z/10.);float dx=max(max(-s,s-len),0.);float d=dx>0.?length(vec2(dx,u)):abs(u);
       if(mod(K.w,2.)>.5||cls>9.5){float n=texture(uNoise,P*.05).g,r=1.-smoothstep(hw*.55,hw+.5,d+n*.8);if(r<=0.)discard;float rut=smoothstep(.75,.35,abs(abs(u)-.85));oC=vec4(mix(vec3(.74,.65,.52),vec3(.68,.59,.47),rut)*(.9+.2*n),r*(cls>9.5?.62:.85));return;}
       if(d>hw+uPx)discard;float a=1.-smoothstep(hw-uPx*.6,hw+uPx*.4,d);
       if(cls>8.5){vec2 g=abs(fract(P/vec2(.6,.6))-.5);oC=vec4(vec3(.72,.66,.59)*(1.-.12*step(.46,max(g.x,g.y))*step(uPx,.12))*(.92+.12*texture(uNoise,P*.03).g),a);return;}
       vec3 as=asphalt(P,cls,u,hw,V.z,fract(F.z*.731),bitf(K.w,8.));if(K.w>255.){float n=texture(uNoise,P*.02).g;as=vec3(.255)*(.9+.2*n);as*=1.-.22*smoothstep(3.2,.8,abs(u+sin(V.z*.006)*3.5));float e=1.-smoothstep(.12,.12+uPx,abs(abs(u)-(hw-.35)));as=mix(as,vec3(.92),e);}oC=vec4(as,a);}`,{code:.3}),
    mark:mk(seg+`void main(){float c=floor(aC.z/10.);if(c>8.5||(c>4.5&&aB.x<5.&&mod(floor(aC.w/2.),4.)<.5&&mod(floor(aC.w/32.),2.)<.5)){gl_Position=vec4(9.,9.,9.,1.);return;}seg(aB.x,aB.x,.12);}`,
      ROADMARK+`in vec4 V;flat in vec4 F;flat in vec4 K;void main(){vec4 m=roadMark(V.x,V.z,F.x,F.z,K.x,K.y,floor(K.z/10.),K.w,uPx);if(m.a<.004)discard;m.a*=.72+.4*texture(uNoise,P*.15).g;oC=m;}`,{code:.42}),
    ao:mk(`in vec4 aA;in vec2 aQ;out vec4 V;void main(){vec2 o=(modelMatrix*vec4(0.,0.,0.,1.)).xz,a=aA.xy+o,b=aA.zw+o,d=b-a;float len=max(length(d),1e-3);d/=len;float s=mix(-2.,len+2.,aQ.x),u=mix(-2.,2.,aQ.y);V=vec4(u,s,len,0.);gl_Position=place(a+d*s+vec2(-d.y,d.x)*u);}`,
      `in vec4 V;void main(){float dx=max(max(-V.y,V.y-V.z),0.),d=length(vec2(dx,V.x));if(d>2.)discard;float k=1.-d/2.;oC=vec4(vec3(1.-.46*k*k),1.);}`,{mul:true})};
  return M}

const QUAD=new THREE.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2),QX=new THREE.BufferAttribute(new Uint16Array([0,1,2,0,2,3]),1);
const noCull=m=>{m.frustumCulled=false;m.matrixAutoUpdate=false;m.updateMatrix();m.updateMatrixWorld(true);return m};

export class Ground{
  constructor(R,sat,o){
    this.R=R;this.o=o;this.sat=sat;this.M=paintMats(sat);this.scene=new THREE.Scene();this.scene.matrixWorldAutoUpdate=false;this.cam=new THREE.Camera();this.cells=new Map();
    const bg=new THREE.BufferGeometry();bg.setAttribute('aQ',QUAD);bg.setIndex(QX);const b=noCull(new THREE.Mesh(bg,this.M.base));b.renderOrder=0;this.scene.add(b);
    this.lv=LEVELS.map((size,k)=>{const n=k===4?Math.min(o.tex,1536):o.tex;const rt=new THREE.WebGLRenderTarget(n,n,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:o.aniso,colorSpace:THREE.NoColorSpace});return{size,n,rt,x:1e9,z:1e9,dirty:true,rect:{value:new THREE.Vector3(1e9,1e9,1)},step:size/8}});
    this.un={uDem:{value:o.dem},uDemR:{value:o.demR},uSatA:sat.uSatA,uSatN:sat.uSatN,uLand:sat.uLand};this.lv.forEach((l,k)=>{this.un['uL'+k]={value:l.rt.texture};this.un['uR'+k]=l.rect});
    this.mesh=this.build();
  }
  build(){
    const g=new THREE.Group(),N=64;
    const mk=()=>{const P=[],X=[],W=N+3;for(let j=-1;j<=N+1;j++)for(let i=-1;i<=N+1;i++){const a=Math.min(N,Math.max(0,i)),b=Math.min(N,Math.max(0,j));P.push(a-N/2,b-N/2,i<0||j<0||i>N||j>N?1:0)}
      for(let j=0;j<W-1;j++)for(let i=0;i<W-1;i++){const a=j*W+i;X.push(a,a+W,a+1,a+1,a+W,a+W+1)}const q=new THREE.BufferGeometry();q.setAttribute('aG',new THREE.BufferAttribute(new Float32Array(P),3));q.setIndex(X);return q};
    const geo=mk();this.rings=[];
    const vs=TERRAIN_GLSL+`in vec3 aG;uniform vec3 uRing;out vec3 wp;out vec3 vn;void main(){vec2 p=uRing.xy+aG.xy*uRing.z;float h=terrainH(p),e=max(uRing.z,6.25);vn=normalize(vec3(terrainH(p-vec2(e,0.))-terrainH(p+vec2(e,0.)),2.*e,terrainH(p-vec2(0.,e))-terrainH(p+vec2(0.,e))));
      wp=vec3(p.x,h-aG.z*(1.+uRing.z*.12),p.y);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
    const fs=GROUND_PICK+`in vec3 wp;in vec3 vn;uniform vec3 uHole;
     void main(){vec2 p=wp.xz;vec2 h=abs(p-uHole.xy);if(max(h.x,h.y)<uHole.z-.01||gap(p))discard;vec2 dx=dFdx(p),dy=dFdy(p);vec4 g=groundTex(p);if(g.a<.075)discard;if(uDepth>.5){oC=vec4(1.);return;}
      vec3 n=normalize(vn);vec3 v=uCam-wp;float d=length(v);v/=d;vec3 c=lin(g.rgb);float a=g.a,sh=shadowAt(wp,n);
      if(a<.225){ // pools and canals
        vec2 w=texture(uNoise,p*.06+uTime*.012).gb-.5+texture(uNoise,p*.13-uTime*.017).bg-.5;n=normalize(vec3(w.x*.16,1.,w.y*.16));vec3 r=reflect(-v,n);r.y=abs(r.y);float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);c=mix(lit(c*.7,wp,vec3(0.,1.,0.),1.,sh),envAt(r,.05),f)+uSun*pow(max(dot(r,uSunDir),0.),220.)*2.*sh;oC=vec4(finish(fogTo(c,wp)),1.);return;}
      float wA=1.-smoothstep(.43,.47,a),wM=smoothstep(.34,.41,a)*wA,wP=smoothstep(.43,.47,a)*(1.-smoothstep(.54,.58,a)),wD=smoothstep(.54,.58,a)*(1.-smoothstep(.64,.68,a)),wS=smoothstep(.64,.68,a)*(1.-smoothstep(.76,.84,a)),wG=smoothstep(.76,.84,a),lawn=smoothstep(.90,.99,a);
      float near=1.-smoothstep(45.,130.,d),hgt=.5;vec2 sl=vec2(0.);float al=0.;
      if(near>.003){vec4 q;
       if(wA>.01){q=det(0,p/1.5,dx/1.5,dy/1.5);vec4 o=det(4,p/7.3,dx/7.3,dy/7.3);sl+=wA*((q.xy-.5)*(1.-.6*wM)+(o.xy-.5)*.35);al+=wA*((q.z-.36)*1.25*(1.-.75*wM)+(o.z-.5)*.7);}
       if(wP>.01){q=det(1,p/2.4,dx/2.4,dy/2.4);sl+=wP*(q.xy-.5);al+=wP*(q.z-.42)*1.35;}
       if(wD>.01){q=det(5,p/2.2,dx/2.2,dy/2.2);sl+=wD*(q.xy-.5);al+=wD*(q.z-.48)*1.2;}
       if(wS>.01){q=det(2,p/2.3,dx/2.3,dy/2.3);vec2 r=vec2(p.x*.83-p.y*.56,p.x*.56+p.y*.83)/9.1;vec4 o=det(5,r,dx/9.1,dy/9.1);sl+=wS*((q.xy-.5)*.8+(o.xy-.5)*.18);al+=wS*((q.z-.5)*.75+(o.z-.5)*.22);}
       if(wG>.01){q=mix(det(5,p/2.2,dx/2.2,dy/2.2)-vec4(0.,0.,.02,0.),det(3,p/1.3,dx/1.3,dy/1.3)+vec4(0.,0.,.06,0.),lawn);sl+=wG*(q.xy-.5);al+=wG*(q.z-.47)*1.5;hgt=mix(.5,q.w,lawn*wG);}
       c*=max(.3,1.+al*1.55*near);n=normalize(n+vec3(sl.x,0.,sl.y)*1.7*near);}
      if(lawn>.01){float t=texture(uNoise,p*.19).g;c=mix(c,c*vec3(.80,1.06,.62)*(.62+.8*t),lawn*.8);}
      if(wS>.01&&d<220.){vec2 e=vec2(.35,0.);float k=(1.-smoothstep(60.,220.,d))*wS;float s0=texture(uNoise,p*.045).g;vec2 b=vec2(texture(uNoise,(p+e.xy)*.045).g-s0,texture(uNoise,(p+e.yx)*.045).g-s0);n=normalize(n+vec3(-b.x,0.,-b.y)*.9*k);}
      float hard=wA+wP,wet=uWx.x,pd=0.;if(wet>.004){wet*=1.-.55*wG;if(d<260.){float q=texture(uNoise,p*.0173).g*.62+texture(uNoise,p*.083+.3).b*.38;pd=smoothstep(.60-.13*wet,.66-.11*wet,q)*wet*(hard+.55*wD+.25*wS)*(1.-smoothstep(160.,260.,d));}c*=mix(vec3(1.),mix(vec3(.60),vec3(.66,.60,.54),wD+wS),wet);n=normalize(mix(n,vec3(0.,1.,0.),max(pd*.97,wet*.45*hard)));
       if(uWx.y>.02&&d<26.){vec2 s=vec2(0.);for(int i=0;i<2;i++){vec2 g=p*(2.3+float(i)*1.3)+float(i)*3.7,ci=floor(g),f=fract(g)-.5;float h=hash1(ci+float(i)*17.),t=fract(uTime*1.5+h*9.);f-=(vec2(hash1(ci+3.1),hash1(ci+7.7))-.5)*.5;float r=length(f);s+=f/max(r,.02)*smoothstep(.05,0.,abs(r-t*.34))*(1.-t)*step(fract(h*13.7+floor(uTime*1.5+h*9.)*.37),uWx.y);}n=normalize(n+vec3(s.x,0.,s.y)*(.16+.34*pd)*(1.-smoothstep(12.,26.,d)));}hard=max(hard,wet*(wD*.5+wS*.2)+pd);}
      vec3 o=lit(c,wp,n,.97*mix(1.,.55+.9*hgt,lawn*near),sh);if(hard>.02&&d<900.)o+=gloss(mix(vec3(.035),vec3(.024),pd),mix(mix(mix(.80,.58,wM)-.12*wP,.34,wet*.85),.06,pd),wp,n,v,mix(.55,.95,max(pd,wet*.6)),sh)*hard;if(wet>.02&&uNight>.02){vec3 r=reflect(-v,n);r.y=max(r.y,.06);float l=min(6./r.y,38.);o+=lampLight(wp+vec3(r.x,0.,r.z)*l,vec3(0.,1.,0.))*(.05+.16*pd)*wet*hard*pow(1.-max(dot(n,v),0.),2.);}
      if(wG>.3){float b=pow(max(dot(-v,uSunDir),0.),3.);o+=c*uSun*sh*b*.35*lawn;}
      oC=vec4(finish(fogTo(o,wp)),1.);}`;
    let cell=6.25;for(let k=0;k<5;k++,cell*=4){const ring={value:new THREE.Vector3(0,0,cell)},hole={value:new THREE.Vector3(1e9,1e9,0)};const m=mat({vs,fs,uniforms:{...this.un,uRing:ring,uHole:hole}});const q=noCull(new THREE.Mesh(geo,m));q.renderOrder=20+k;q.layers.enable(5);this.rings.push({ring,hole,cell,half:N/2*cell});g.add(q)}
    return g}
  follow(x,z){ // re-centre the mesh rings under the camera; each ring snaps to the next ring's grid
    let px=0,pz=0,ph=0;this.rings.forEach((r,k)=>{const s=r.cell*4,cx=Math.round(x/s)*s,cz=Math.round(z/s)*s;r.ring.value.set(cx,cz,r.cell);if(k)r.hole.value.set(px,pz,ph);px=cx;pz=cz;ph=r.half})}
  addCell(i,j,o){const k=i+','+j;if(this.cells.has(k))return;const g=[],ox=i*CELL,oz=j*CELL;
    const mk=(geo,m,ord)=>{const q=new THREE.Mesh(geo,m);q.position.set(ox,0,oz);noCull(q);q.renderOrder=ord;q.visible=false;g.push(q);this.scene.add(q);return q};
    if(o.land){const b=new THREE.BufferGeometry();b.setAttribute('aXZ',new THREE.BufferAttribute(o.land,2));b.setIndex(new THREE.BufferAttribute(o.landX,1));mk(b,this.M.land,1)}
    if(o.use){const b=new THREE.BufferGeometry(),ib=new THREE.InterleavedBuffer(o.use,8);b.setAttribute('aXZ',new THREE.InterleavedBufferAttribute(ib,2,0));b.setAttribute('aL',new THREE.InterleavedBufferAttribute(ib,4,2));b.setAttribute('aT',new THREE.InterleavedBufferAttribute(ib,2,6));b.setIndex(new THREE.BufferAttribute(o.useX,1));mk(b,this.M.use,2)}
    if(o.road){const b=new THREE.InstancedBufferGeometry(),ib=new THREE.InstancedInterleavedBuffer(o.road,12);b.setAttribute('aQ',QUAD);b.setIndex(QX);b.setAttribute('aA',new THREE.InterleavedBufferAttribute(ib,4,0));b.setAttribute('aB',new THREE.InterleavedBufferAttribute(ib,4,4));b.setAttribute('aC',new THREE.InterleavedBufferAttribute(ib,4,8));b.instanceCount=o.road.length/12;
      mk(b,this.M.side,3).kind='side';mk(b,this.M.road,4);mk(b,this.M.mark,5).kind='mark'}
    this.cells.set(k,{i,j,g,ox,oz});this.touch(ox,oz)}
  addAO(i,j,a){const k=i+','+j,c=this.cells.get(k);if(!c||c.ao||!a)return;const b=new THREE.InstancedBufferGeometry();b.setAttribute('aQ',QUAD);b.setIndex(QX);b.setAttribute('aA',new THREE.InstancedBufferAttribute(a,4));b.instanceCount=a.length/4;const q=new THREE.Mesh(b,this.M.ao);q.position.set(c.ox,0,c.oz);noCull(q);q.renderOrder=6;q.kind='ao';q.visible=false;this.scene.add(q);c.ao=q;c.g.push(q);this.touch(c.ox,c.oz,2)}
  dropAO(i,j){const c=this.cells.get(i+','+j);if(c&&c.ao){this.scene.remove(c.ao);c.ao.geometry.dispose();c.g.splice(c.g.indexOf(c.ao),1);c.ao=null}}
  dropCell(k){const c=this.cells.get(k);if(!c)return;for(const q of c.g){this.scene.remove(q);q.geometry.dispose()}this.cells.delete(k)}
  touch(ox,oz,max=4){for(let k=0;k<=max;k++){const l=this.lv[k],h=l.size/2;if(ox<l.x+h&&ox+CELL>l.x-h&&oz<l.z+h&&oz+CELL>l.z-h)l.dirty=true}}
  paint(k,cx,cz){const l=this.lv[k],h=l.size/2;l.x=cx;l.z=cz;l.dirty=false;l.rect.value.set(cx-h,cz-h,l.size);this.M.un.uView.value.set(cx,cz,2/l.size);this.M.un.uPx.value=l.size/l.n;
    for(const c of this.cells.values()){const v=c.ox<cx+h+20&&c.ox+CELL>cx-h-20&&c.oz<cz+h+20&&c.oz+CELL>cz-h-20;for(const q of c.g)q.visible=v&&(q.kind==='mark'?k<3:q.kind==='ao'?k<3:q.kind==='side'?k<4:true)}
    const R=this.R,a=R.autoClear;R.autoClear=false;R.setRenderTarget(l.rt);R.render(this.scene,this.cam);R.setRenderTarget(null);R.autoClear=a}
  /** repaint what the camera has outrun; at most one level per call unless all is set. (dx,dz) is where the camera looks */
  update(x,z,vx=0,vz=0,all=false,dx=0,dz=0){this.follow(x,z);let n=0;const sp=Math.hypot(vx,vz);
    for(let k=0;k<5;k++){const l=this.lv[k],s=l.step,lead=k<2?l.size*.30:0,ax=k<2?x+dx*lead+vx*Math.min(.5,l.size*.004):x,az=k<2?z+dz*lead+vz*Math.min(.5,l.size*.004):z,cx=Math.round(ax/s)*s,cz=Math.round(az/s)*s,far=Math.max(Math.abs(ax-l.x),Math.abs(az-l.z));
      if(k===0&&sp>19){if(l.x<1e8){l.x=l.z=1e9;l.rect.value.set(1e9,1e9,1)}continue}
      l.wait=(l.wait||0)+1;if(far>s*.8||(l.dirty&&(all||l.wait>(k===4?50:k?12:5)))){this.paint(k,cx,cz);l.wait=0;if(++n&&!all)break}}
    return n}
}
export const GROUND_PICK=`
uniform sampler2D uL0,uL1,uL2,uL3,uL4,uSatA,uSatN,uLand;uniform vec3 uR0,uR1,uR2,uR3,uR4;
float ed(vec2 q){q=abs(q-.5);return max(q.x,q.y);}
uniform vec4 uCO,uCQ[80];
/** the ground is open here because a road goes down */
bool gap(vec2 p){p-=uCO.xy;if(uCO.w<.5||max(abs(p.x),abs(p.y))>uCO.z)return false;int n=int(uCO.w+.5);
 for(int i=0;i<n;i++){vec4 a=uCQ[i*2],b=uCQ[i*2+1];vec2 e=a.zw-a.xy,q=p-a.xy;if(e.x*q.y>e.y*q.x)continue;e=b.xy-a.zw;q=p-a.zw;if(e.x*q.y>e.y*q.x)continue;e=b.zw-b.xy;q=p-b.xy;if(e.x*q.y>e.y*q.x)continue;e=a.xy-b.zw;q=p-b.zw;if(e.x*q.y>e.y*q.x)continue;return true;}
 return false;}
vec4 farTex(vec2 p){vec2 q=(p-vec2(-27000.,-23000.))/vec2(58000.,90000.);vec2 n=(p-vec2(-20480.,-22528.))/vec2(40960.,30720.);float l=texture(uLand,q).r;vec3 c=ed(n)<.499?texture(uSatN,n).rgb:texture(uSatA,q).rgb;return vec4(c,l>.42?.7:0.);}
#define GP(A,R,B,S) {vec2 q=(p-R.xy)/R.z;float e=ed(q);if(e<.495){vec4 a=textureGrad(A,q,dx/R.z,dy/R.z);if(e>.42)a=mix(a,textureGrad(B,(p-S.xy)/S.z,dx/S.z,dy/S.z),smoothstep(.42,.495,e));return a;}}
vec4 groundTex(vec2 p){vec2 dx=dFdx(p),dy=dFdy(p);GP(uL0,uR0,uL1,uR1) GP(uL1,uR1,uL2,uR2) GP(uL2,uR2,uL3,uR3) GP(uL3,uR3,uL4,uR4)
 vec2 q=(p-uR4.xy)/uR4.z;float e=ed(q);if(e<.495){vec4 a=textureGrad(uL4,q,dx/uR4.z,dy/uR4.z);if(e>.42)a=mix(a,farTex(p),smoothstep(.42,.495,e));return a;}
 return farTex(p);}
`;
/** elevated carriageway, drawn with the same asphalt and markings */
export function deckMaterial(){return mat({vs:`in vec3 aP;in vec4 aR;in vec4 aQ;in float aM;out vec3 wp;out vec4 R;out float M;flat out vec4 Q;void main(){vec4 w=modelMatrix*vec4(aP,1.);wp=w.xyz;R=aR;Q=aQ;M=aM;gl_Position=projectionMatrix*modelViewMatrix*vec4(aP,1.);}`,
  fs:`#define uPx 0.\n`+ROADMARK+ASPH+`in vec3 wp;in vec4 R;in float M;flat in vec4 Q;void main(){if(uDepth>.5){oC=vec4(1.);return;}float ao=M<.9995?M*mix(.62,1.,smoothstep(0.,1.3,R.z+.5-abs(R.x))):1.;float px=max(length(vec2(dFdx(R.x),dFdy(R.x))),length(vec2(dFdx(R.y),dFdy(R.y)))*.5);px=clamp(px,.004,3.);float cls=floor(Q.z/10.);
   vec3 c=asphalt(wp.xz,cls,R.x,R.z+.35,R.y,fract(R.w*.731),false);vec4 m=roadMark(R.x,R.y,R.z,R.w,Q.x,Q.y,cls,Q.w,px);c=mix(c,m.rgb,m.a*(1.-smoothstep(.5,2.,px)));vec3 n=vec3(0.,1.,0.);float sh=shadowAt(wp,n);c=lin(c);vec3 v=uCam-wp;float d=length(v);v/=d;if(d<120.){float k=(1.-smoothstep(45.,120.,d));vec4 q=texture(uDet,vec3(wp.xz/1.5,0.));c*=1.+(q.z-.36)*2.1*k*(1.-m.a*.7);n=normalize(n+vec3(q.x-.5,0.,q.y-.5)*1.7*k);}c*=1.-.4*uWx.x;n=normalize(mix(n,vec3(0.,1.,0.),.5*uWx.x));oC=vec4(finish(fogTo(lit(c,wp,n,ao,sh)+gloss(vec3(.035),mix(.78,.30,uWx.x),wp,n,v,mix(.55,.9,uWx.x)*ao,sh),wp)),1.);}`})}
