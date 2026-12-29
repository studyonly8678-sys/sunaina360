'use strict';
// الحيوانات: فك المجسمات، الفرو والأنماط، اللبدة، والهيكل المتحرك بأرجل تثبت على الأرض
const SPEC={},HAIRTEX=(()=>{const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d'),r=mkR(5);x.clearRect(0,0,256,256);
  for(let k=0;k<4;k++)for(let i=0;i<34;i++){const cx=k*64+32,a=cx+(r()-.5)*44,b=cx+(r()-.5)*30,e=70+r()*186,w=1.1+r()*2.4,g=150+r()*105|0;const gr=x.createLinearGradient(0,0,0,e);gr.addColorStop(0,`rgba(${g},${g},${g},1)`);gr.addColorStop(.72,`rgba(${g},${g},${g},.95)`);gr.addColorStop(1,`rgba(${g},${g},${g},0)`);x.fillStyle=gr;x.beginPath();x.moveTo(a-w,0);x.quadraticCurveTo(a-w+(r()-.5)*14,e*.5,b,e);x.quadraticCurveTo(a+w+(r()-.5)*14,e*.5,a+w,0);x.fill()}
  const t=new T.CanvasTexture(c);t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.flipY=false;return t})();
// أنماط الجلد: تُحسب على وضعية الراحة vP (متر)، c اللون
const PAT={
 lion:'float b=n31(vP*vec3(5.,5.,3.));c*=.90+.18*b;{vec3 q=vP;q.x=abs(q.x);float my=(q.y-uK.y),mz=q.z-uK.x;vec2 g=vec2((mz-.20)/.021,(my+.005)/.0135);if(q.x>.045*1.&&mz>.225&&mz<.33&&my<.012&&my>-.045&&vX.x>.05){vec2 f=fract(g+vec2(.5*mod(floor(g.y),2.),0.))-.5;c*=1.-.45*(1.-smoothstep(.10,.22,length(f*vec2(1.,.8))));}}c=mix(c,c*vec3(.30,.22,.17),uMane*smoothstep(uK.x+.04,uK.x-.06,vP.z)*smoothstep(.30,.46,vP.z)*smoothstep(.55,.72,vP.y));',
 cub:'float s=n31(vP*17.);c=mix(c,c*vec3(.62,.52,.42),smoothstep(.58,.72,s)*.55*smoothstep(.1,.5,vX.x));',
 zebra:'if(vX.x>.08){float hd=smoothstep(uK.x-.05,uK.x+.12,vP.z)*smoothstep(uK.y-.1,uK.y+.12,vP.y);float lg=1.-smoothstep(uK.z-.08,uK.z+.07,vP.y);vec3 q=vP;float w=n31(q*5.)*.9+n31(q*13.)*.25;float rump=smoothstep(-.16,-.42,q.z);float a=q.z*28.+w*1.8+sin(q.y*5.)*1.2;float br=(q.y*30.+q.z*17.)+w*1.8;float s=mix(sin(a),sin(br),rump);s=mix(s,sin(q.y*52.+w*2.2),lg);s=mix(s,sin((q.z*.55-q.y*.75)*62.+w*1.5),hd);float e=fwidth(s)*1.2+.12;float bel=smoothstep(-.75,-.25,vNr.y);float m=smoothstep(-e,e,s+.05-(1.-bel)*1.2*(1.-lg));c=mix(c,mix(vec3(.018,.015,.014),c,m),1.);}',
 giraffe:'if(vX.x>.08){vec3 q=vP*vec3(3.4,3.1,3.1)+n31(vP*4.)*.35;vec3 w=worl(q);float e=w.y-w.x;float lo=smoothstep(uK.x,uK.x+.5,vP.y);float g=smoothstep(.07,.13+fwidth(e),e)*lo*smoothstep(-.85,-.3,vNr.y);vec3 br=mix(vec3(.24,.105,.035),vec3(.36,.17,.06),w.z)*(1.-.25*smoothstep(.35,.0,w.x));c=mix(c,br,g*(1.-smoothstep(uK.y,uK.y+.25,vP.y)*.55));}',
 leopard:'if(vX.x>.08){float hd=smoothstep(uK.x-.02,uK.x+.1,vP.z);vec3 w=worl(vP*mix(15.5,30.,hd)+n31(vP*19.)*.5);float r=w.x;float ring=smoothstep(.17,.25,r)*(1.-smoothstep(.40,.47,r))*step(.22,fract(w.z*7.+atan(vP.y,vP.z)*.0)+.25*n31(vP*60.));float in_=(1.-smoothstep(.2,.42,r))*.35;float leg=max(1.-smoothstep(.18,.30,vP.y/uK.y),smoothstep(-.35,-.75,vNr.y));leg=max(leg,hd);float dot_=1.-smoothstep(.24,.32,r);float m=mix(ring,dot_,leg);c=mix(c,c*vec3(.62,.46,.3),in_*(1.-leg));c=mix(c,vec3(.022,.016,.012),m*.94);}',
 cheetah:'if(vX.x>.08){float hd=smoothstep(uK.x+.0,uK.x+.08,vP.z);vec3 w=worl(vP*mix(21.,40.,hd));float r=w.x;float m=1.-smoothstep(.24,.33,r);m*=smoothstep(-.8,-.35,vNr.y);c=mix(c,vec3(.03,.022,.016),m*.92);}',
 hyena:'if(vX.x>.08){float s=smoothstep(.60,.72,n31(vP*vec3(19.,23.,19.)))*smoothstep(uK.x+.12,uK.x-.05,vP.z)*smoothstep(uK.y*.38,uK.y*.55,vP.y);c=mix(c,c*vec3(.22,.18,.16),s*.85);}',
 wilde:'float s=sin(vP.z*36.+n31(vP*7.)*4.);float m=smoothstep(.2,.8,s)*smoothstep(uK.y*.62,uK.y*.8,vP.y)*smoothstep(-.1,.25,vP.z)*step(.08,vX.x);c*=1.-.42*m;',
 rough:'gGl*=.22;float b=n31(vP*vec3(7.))*.5+n31(vP*21.)*.35+n31(vP*63.)*.3;c*=.72+.5*b;float cr=abs(n31(vP*vec3(18.,30.,18.))-.5);c*=1.-.2*(1.-smoothstep(.0,.07,cr));',
 croc:'vec2 g=vec2(atan(vP.x,vP.y-uK.y*.6)*7.,vP.z*17.);g.x+=step(.5,fract(floor(g.y)*.5))*.5;vec2 f=abs(fract(g)-.5);float s=smoothstep(.5,.36,max(f.x,f.y));c*=mix(.5,1.12,s)*(.75+.45*n31(vP*11.));c=mix(c,c*.55,smoothstep(.55,.7,n31(vP*vec3(3.,3.,5.)))*smoothstep(-.2,.3,vNr.y));',
 feather:'float r=n31(vP*vec3(14.,26.,14.));c*=.68+.5*r;float q=fract(vP.y*22.+n31(vP*9.)*1.3);c*=.82+.25*q;',
 plain:'c*=.92+.16*n31(vP*8.);'};
const FURV=[['#include <begin_vertex>',`vP=position;vC=aC;vX=aX;vNr=normal;
#ifdef SHELL
 float sh=(float(gl_InstanceID)+1.)/uSh.x;vS=sh;float ln=uSh.y*max(aX.x,0.);vec3 nn=normalize(objectNormal);
#endif
#include <begin_vertex>`],['#include <skinning_vertex>',`#include <skinning_vertex>
#ifdef SHELL
 {vec3 cb=normalize(vec3(0.,-.45,-1.)-nn*dot(vec3(0.,-.45,-1.),nn));transformed+=(nn*(sh-.18*sh*sh)+cb*sh*sh*.75)*ln;}
#endif`]];
const LITF=[['#include <lights_lambert_pars_fragment>',`
varying vec3 vViewPosition;
struct LambertMaterial{vec3 diffuseColor;float specularStrength;};
float gFur,gGl,gAo;vec3 gT;
void RE_Direct_Lambert(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cc,const in LambertMaterial m,inout ReflectedLight r){
 float nl=dot(N,L.direction),w=clamp((nl+.32)/1.32,0.,1.);float d=mix(clamp(nl,0.,1.),w*w,gFur);
 r.directDiffuse+=d*L.color*mix(1.,gAo,.5)*RECIPROCAL_PI*m.diffuseColor;
 vec3 H=normalize(L.direction+V);float nv=clamp(dot(N,V),0.,1.),th=dot(gT,H),s=pow(max(1.-th*th,0.),34.)*.10*gFur*w;
 float rim=pow(1.-nv,3.2)*smoothstep(-.35,.6,nl+.25)*(.25+.75*clamp(-dot(L.direction,V)*.5+.5,0.,1.));
 r.directSpecular+=L.color*(s*(.4+m.diffuseColor*1.2)+rim*gFur*.20*(.35+m.diffuseColor*1.3))*gAo;
 float nh=max(dot(N,H),0.);r.directSpecular+=L.color*gGl*clamp(nl,0.,1.)*(gGl>1.?pow(nh,420.)*3.:pow(nh,60.)*.55+pow(nh,12.)*.05);}
void RE_IndirectDiffuse_Lambert(const in vec3 irradiance,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cc,const in LambertMaterial m,inout ReflectedLight r){r.indirectDiffuse+=irradiance*RECIPROCAL_PI*m.diffuseColor*gAo;float f=pow(1.-clamp(dot(N,V),0.,1.),3.);r.indirectSpecular+=irradiance*(gFur*.055*f+min(gGl,.8)*.09*(.25+f))*gAo;}
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert`],
 ['vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;','vec3 outgoingLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+reflectedLight.directSpecular+reflectedLight.indirectSpecular+totalEmissiveRadiance;']];
const FURH=NOISE+'varying vec4 vC,vX;varying vec3 vP,vNr;varying float vS;uniform vec4 uK,uTi;uniform vec3 uEy,uEyC,uSh;uniform float uBl,uWt,uFlash,uMane;uniform vec2 uNr;uniform vec4 uPc;';
function furMat(sp,pat,shell){const S=SPEC[sp],key='fur'+sp+pat+(shell?'S':''),m=new T.MeshLambertMaterial({color:0xffffff});m.defines={...(shell?{SHELL:1}:{})};
  const uni=S.uni;patch(m,key,uni,FURV,[['#include <map_fragment>',`
 if(uNr.x>0.){vec3 nv=-vViewPosition;float nl=length(nv),nf=smoothstep(uNr.x,uNr.x*.62,nl)*.9;if(nl<uNr.y){float nt=dot(nv,uPc.xyz);nf=max(nf,smoothstep(uPc.w*1.35,uPc.w*.75,length(nv-uPc.xyz*nt)/max(nt,.01))*smoothstep(uNr.y,uNr.y-.25,nl)*.8);}if(nf>0.&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<nf)discard;}
 vec3 c=vC.rgb;c*=c;float fur=max(vX.x,0.);gAo=vC.a;gFur=smoothstep(.04,.3,fur);gGl=(1.-smoothstep(.02,.12,fur))*.5;gT=normalize((viewMatrix*vec4(uTi.w>.5?vec3(0,1,0):vec3(0,.25,1),0.)).xyz);
 if(vX.x<-.5){vec3 e=normalize(vNr),dr=normalize(vec3(uEy.x*sign(vP.x),uEy.yz));float a=dot(e,dr);float ir=smoothstep(.66,.70,a),pu=smoothstep(.925,.94,a);float ang=atan(e.y-dr.y,(e.x-dr.x)*sign(vP.x));
  c=mix(vec3(.018,.012,.01),uEyC*(.55+.75*smoothstep(.95,.70,a))*(.8+.35*n21(vec2(ang*9.,a*14.))),ir);c=mix(c,vec3(.004),pu);c*=1.-.6*smoothstep(.76,.70,a)*ir;gGl=1.6;gFur=0.;gAo=1.;}
 else{${PAT[pat]||PAT.plain}
  float st=0.;if(gFur>.01){vec3 an=abs(vNr);vec3 q=vP*uK.w;st=an.x>max(an.y,an.z)?n21(vec2(q.y*190.+q.z*40.,q.z*38.-q.y*14.)):an.y>an.z?n21(vec2(q.x*190.,q.z*38.)):n21(vec2(q.x*190.,q.y*42.));float fd=clamp(1.-length(vViewPosition)/14.,0.,1.);c*=1.+(st-.5)*.30*gFur*fd;}
  c=mix(c,c*uTi.rgb,gFur);
  c=mix(c,c*vec3(.34,.30,.27),uWt*gFur);gGl+=uWt*.35*gFur;
  if(uBl>0.){float b=smoothstep(uK.x-.02,uK.x+.10,vP.z)*smoothstep(.30,.62,n31(vP*26.)*.6+n31(vP*9.)*.6)*uBl;c=mix(c,vec3(.17,.012,.008),b*.8);gGl+=b*.25;}}
#ifdef SHELL
 if(vX.x<.05)discard;{vec3 an=abs(vNr);vec3 q=vP*uK.w;float f=175.;vec2 u=an.x>max(an.y,an.z)?q.zy:an.y>an.z?q.xz:q.xy;u+=vec2(vS*.004,vS*.006);vec2 i=floor(u*f),g=fract(u*f)-.5-(h22(i)-.5)*.5;float h=h21(i+3.1);float r=length(g)*2.;float al=(1.-smoothstep(0.,1.,r*(.55+vS*.75)))-vS*vS*.55-(1.-h)*vS*.55;if(al<.12)discard;c*=.62+.58*vS+(h-.5)*.16;gAo*=.72+.28*vS;}
#endif
 c+=uFlash*vec3(.5,.06,.03);diffuseColor.rgb=c;`],...LITF],'attribute vec4 aC,aX;varying vec4 vC,vX;varying vec3 vP,vNr;varying float vS;uniform vec3 uSh;',FURH);return m}
// لبدة/شعر: بطاقات منحنية
const HAIRV='attribute vec3 aRt;attribute vec4 aH,aC;varying vec4 vC;varying vec2 vU;varying float vHt;uniform float uMane,uSwy;uniform vec3 uMv;';
function hairMat(S,dep){const m=dep?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}):new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide});if(!dep)m.alphaToCoverage=true;
  const vs=[['#include <begin_vertex>',`float gr=clamp((uMane*1.35-aH.w*.35),0.,1.);gr=aH.z>.5?1.:gr*gr*(3.-2.*gr)*step(aH.w,uMane*1.6+.05);vec3 transformed=aRt+(position-aRt)*gr;vHt=aH.y;vU=vec2(aH.x,aH.y);${dep?'':'vC=aC;'}
 float ph=aRt.x*9.+aRt.y*7.+aRt.z*5.;transformed+=(vec3(sin(uT*2.1+ph),sin(uT*1.7+ph*1.3)*.4,cos(uT*1.9+ph))*.012*uSwy+uMv)*aH.y*aH.y*gr;`]];
  const fs=dep?[['#include <map_fragment>','if(texture2D(uHt,vU).a<.42)discard;']]:[['#include <map_fragment>',`vec4 h=texture2D(uHt,vU);float al=clamp((h.a-.40)/max(fwidth(h.a),.02)+.5,0.,1.);if(al<.05)discard;if(uNr.x>0.){vec3 nv=-vViewPosition;float nl=length(nv),nf=smoothstep(uNr.x,uNr.x*.62,nl)*.9;if(nl<uNr.y){float nt=dot(nv,uPc.xyz);nf=max(nf,smoothstep(uPc.w*1.35,uPc.w*.75,length(nv-uPc.xyz*nt)/max(nt,.01))*smoothstep(uNr.y,uNr.y-.25,nl)*.8);}if(nf>0.&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<nf)discard;}
  vec3 c=vC.rgb*vC.rgb;c=mix(c,c*uMc.rgb,uMc.a);c*=(.42+.85*vHt)*(.55+.62*h.r);c=mix(c,c*vec3(.34,.30,.27),uWt);gAo=vC.a*(.45+.55*vHt);gFur=1.;gGl=uWt*.3;gT=normalize((viewMatrix*vec4(0.,-1.,-.35,0.)).xyz);c+=uFlash*vec3(.5,.06,.03);diffuseColor.rgb=c;`],
   ['#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'],...LITF,['#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=al;']];
  return patch(m,'hair'+(dep?'D':''),{...S.uni,uHt:{value:HAIRTEX}},vs,fs,HAIRV+'uniform float uT;',(dep?'':'')+'varying vec4 vC;varying vec2 vU;varying float vHt;uniform sampler2D uHt;uniform vec4 uMc,uPc;uniform vec2 uNr;uniform float uWt,uFlash;')}
// تنعيم تظليل الزوايا (باطن الفخذ والإبط) بين النقاط المتجاورة
function soft(c,ix,nv){const s=new Float32Array(nv),n=new Uint16Array(nv);for(let q=0;q<3;q++){s.fill(0);n.fill(0);for(let i=0;i<ix.length;i+=3)for(let e=0;e<3;e++){const a=ix[i+e],b=ix[i+(e+1)%3];s[a]+=c[b*4+3];s[b]+=c[a*4+3];n[a]++;n[b]++}for(let i=0;i<nv;i++)if(n[i])c[i*4+3]=c[i*4+3]*.4+s[i]/n[i]*.6}}
function decode(sp){if(SPEC[sp])return SPEC[sp];const M=MODELS[sp],h=M.h,s=atob(M.d),n=s.length,B=new Uint8Array(n);for(let i=0;i<n;i++)B[i]=s.charCodeAt(i);const dv=new DataView(B.buffer),S=SPEC[sp]={sp,h,bones:h.b,info:h.i,lod:[]},[ox,oy,oz,sc]=h.q,i8=(o)=>B[o]<<24>>24;
  const TL=h.b.map(b=>/^t[2-4]/.test(b[0])?1:/^H[LR]/.test(b[0])?2:0),split=(si,sw,o)=>{let a=0,b=0;for(let k=0;k<4;k++){const g=TL[si[o+k]];if(g==1)a+=sw[o+k];else if(g==2)b+=sw[o+k]}if(!a||!b)return;const d=a>=b?2:1;let s=0,m=0;for(let k=0;k<4;k++){if(TL[si[o+k]]==d)sw[o+k]=0;s+=sw[o+k];if(sw[o+k]>sw[o+m])m=k}let t=0;for(let k=0;k<4;k++)t+=sw[o+k]=Math.floor(sw[o+k]*255/s);sw[o+m]+=255-t};
  const lo=new V3(1e9,1e9,1e9),hi=new V3(-1e9,-1e9,-1e9);
  for(const[nv,off,ni,io]of h.l){const p=new Float32Array(nv*3),no=new Int8Array(nv*4),x=new Int8Array(nv*4),c=new Uint8Array(nv*4),si=new Uint8Array(nv*4),sw=new Uint8Array(nv*4);
    for(let i=0;i<nv;i++){const o=off+i*24;p[i*3]=dv.getUint16(o,true)/65535*sc+ox;p[i*3+1]=dv.getUint16(o+2,true)/65535*sc+oy;p[i*3+2]=dv.getUint16(o+4,true)/65535*sc+oz;for(let k=0;k<3;k++)no[i*4+k]=i8(o+8+k);x[i*4]=i8(o+11);for(let k=0;k<4;k++){c[i*4+k]=B[o+12+k];si[i*4+k]=B[o+16+k];sw[i*4+k]=B[o+20+k]}split(si,sw,i*4)}
    for(let i=0;i<nv*3;i+=3){lo.x=Math.min(lo.x,p[i]);hi.x=Math.max(hi.x,p[i]);lo.y=Math.min(lo.y,p[i+1]);hi.y=Math.max(hi.y,p[i+1]);lo.z=Math.min(lo.z,p[i+2]);hi.z=Math.max(hi.z,p[i+2])}
    const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(no,4,true));g.setAttribute('aX',new T.BufferAttribute(x,4,true));g.setAttribute('aC',new T.BufferAttribute(c,4,true));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4,true));const ix=new Uint16Array(B.buffer.slice(io,io+ni*2));soft(c,ix,nv);g.setIndex(new T.BufferAttribute(ix,1));S.lod.push(g)}
  S.lo=lo;S.hi=hi;S.ctr=lo.clone().add(hi).multiplyScalar(.5);S.rad=hi.distanceTo(lo)*.62;
  // بطاقات الشعر
  const[nh,ho]=h.s;if(nh){const R=3,V=(R+1)*2,p=new Float32Array(nh*V*3),rt=new Float32Array(nh*V*3),no=new Int8Array(nh*V*4),c=new Uint8Array(nh*V*4),H=new Uint8Array(nh*V*4),si=new Uint8Array(nh*V*4),sw=new Uint8Array(nh*V*4),ix=new Uint32Array(nh*R*6),r=mkR(9),a=new V3,d=new V3,nn=new V3,s=new V3,q=new V3,g=new V3,fl=new V3;
    const dom=k=>{const o=ho+k*28;let m=0;for(let z=1;z<4;z++)if(B[o+24+z]>B[o+24+m])m=z;return TL[B[o+20+m]]},tuft=[];for(let k=0;k<nh;k++)if(dom(k)==1)tuft.push(k);
    for(let k=0;k<nh;k++){const mv=dom(k)==2;if(mv&&!tuft.length)continue;const o=ho+(mv?tuft[r()*tuft.length|0]:k)*28;a.set(dv.getUint16(o,true)/65535*sc+ox,dv.getUint16(o+2,true)/65535*sc+oy,dv.getUint16(o+4,true)/65535*sc+oz);const len=dv.getUint16(o+6,true)/20000,gr=B[o+11]/255,wd=B[o+15]/8/255;d.set(i8(o+8),i8(o+9),i8(o+10)).normalize();nn.set(i8(o+12),i8(o+13),i8(o+14)).normalize();s.crossVectors(d,nn);if(s.lengthSq()<.01)s.set(1,0,0);s.normalize().applyAxisAngle(d,(r()-.5)*1.5);
      const tile=(r()*4|0)/4,flip=r()<.5,id=k/nh,tail=S.info.tailZ!==undefined?a.z<S.info.tailZ:0;q.copy(a).addScaledVector(nn,-.006);g.copy(q);
      for(let j=0;j<=R;j++){const t=j/R,w=wd*(1-.35*t)*(.75+.5*Math.sin(t*2.2));fl.copy(d);fl.y-=gr*2.2*t;fl.normalize();if(j)q.addScaledVector(fl,len/R);for(let e=0;e<2;e++){const v=(k*V+j*2+e);p[v*3]=q.x+s.x*w*(e-.5);p[v*3+1]=q.y+s.y*w*(e-.5);p[v*3+2]=q.z+s.z*w*(e-.5);rt[v*3]=g.x;rt[v*3+1]=g.y;rt[v*3+2]=g.z;const m=.62-.25*t;no[v*4]=clamp(nn.x*m+fl.x*.35+s.x*(e-.5)*.7,-1,1)*127;no[v*4+1]=clamp(nn.y*m+fl.y*.12+.18+s.y*(e-.5)*.7,-1,1)*127;no[v*4+2]=clamp(nn.z*m+fl.z*.3+s.z*(e-.5)*.7,-1,1)*127;
          for(let z=0;z<4;z++){c[v*4+z]=B[o+16+z];si[v*4+z]=B[o+20+z];sw[v*4+z]=B[o+24+z]}H[v*4]=(tile+(e^flip?.245:.005))*255;H[v*4+1]=(.02+t*.96)*255;H[v*4+2]=(B[o+16]<70&&S.info.kind=='cat'&&a.y<S.info.H0[1]*.42)||S.info.kind!='cat'?255:0;H[v*4+3]=((r(),(k*.6180339)%1))*255;split(si,sw,v*4)}
        if(j<R){const v=k*V+j*2,i=k*R*6+j*6;ix[i]=v;ix[i+1]=v+1;ix[i+2]=v+2;ix[i+3]=v+2;ix[i+4]=v+1;ix[i+5]=v+3}}}
    const G=new T.BufferGeometry,A=(n,b,k,z)=>G.setAttribute(n,new T.BufferAttribute(b,k,z));A('position',p,3);A('aRt',rt,3);A('normal',no,4,true);A('aC',c,4,true);A('aH',H,4,true);A('skinIndex',si,4);A('skinWeight',sw,4,true);G.setIndex(new T.BufferAttribute(ix,1));S.hair=G;S.hairN=nh*R*6}
  const e=h.e[0]||[0,0,0,0,1,0,0];S.eye=[e[4],e[5],e[6]];
  // مقاسات الأرجل
  S.bi=Object.fromEntries(h.b.map((b,i)=>[b[0],i]));const P=n=>h.b[S.bi[n]]?.slice(2);S.P=P;S.legs=[];for(const n of['HL','HR','FL','FR'])if(S.bi[n+'u']!==undefined){const j=['u','l','f','p'].map(q=>P(n+q)),an=(a,b)=>Math.atan2(b[2]-a[2],a[1]-b[1]),ln=(a,b)=>Math.hypot(b[2]-a[2],b[1]-a[1]);S.legs.push({n,hind:n[0]=='H',side:n[1]=='L'?1:-1,j,l1:ln(j[0],j[1]),l2:ln(j[1],j[2]),l3:ln(j[2],j[3]),a1:an(j[0],j[1]),a2:an(j[1],j[2]),a3:an(j[2],j[3]),dx:j[3][0]-j[0][0],par:h.b[S.bi[n+'u']][1]})}
  S.hip=S.legs.length?S.legs[0].j[0][1]:1;S.shd=S.legs.length>2?S.legs[2].j[0][1]:S.hip;
  return S}
