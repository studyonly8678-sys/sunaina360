// Close-up surfaces, computed on the graphics card at start: asphalt, pavers, sand, grass, concrete, gravel, plaster, cloth, wood, marble.
// Each layer of the array stores the slope of the surface (rg), how light it is (b, half = neutral) and its height (a).
import*as THREE from'../vendor/three.module.min.js';
import{causticTile}from'./deep.js';
export const DET={asphalt:0,paver:1,sand:2,grass:3,concrete:4,gravel:5,plaster:6,cloth:7,wood:8,marble:9,carpet:10,leather:11};
const FS=`precision highp float;in vec2 q;out vec4 oC;uniform int uL;uniform float uN;uniform sampler2D uSrc;
float h1(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec2 h2(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
float G(vec2 i,vec2 f,vec2 o,float n){float a=h1(mod(i+o,n)+n*1.7)*6.2832;return dot(vec2(cos(a),sin(a)),f-o);}
float gn(vec2 p,float n){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(G(i,f,vec2(0,0),n),G(i,f,vec2(1,0),n),u.x),mix(G(i,f,vec2(0,1),n),G(i,f,vec2(1,1),n),u.x),u.y);}
float fb(vec2 p,float n,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*gn(p*n,n);n*=2.;a*=.5;}return s;}
vec4 vr(vec2 p,float n){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),c=mod(i+o,n);vec2 d=o+h2(c+n*.7)*.9+.05-f;float l=dot(d,d);if(l<a){b=a;a=l;id=c;}else if(l<b)b=l;}return vec4(sqrt(a),sqrt(b),id);}
// height, lightness
vec2 S(vec2 p){p=fract(p);
 if(uL==0){vec4 v=vr(p*92.,92.),w=vr(p*41.,41.);float r=h1(v.zw),e=smoothstep(.02,.32,v.y-v.x),e2=smoothstep(.0,.25,w.y-w.x);float big=step(.62,h1(w.zw+3.));float h=mix(e*(.35+.65*r),e2*(.6+.4*h1(w.zw)),big*.7);float n=fb(p,5.,5);return vec2(h*.9+n*.5,.33+h*.16*(.4+r)+(big*e2)*.10*h1(w.zw+9.)+n*.18+.10*step(.93,r)*e);}
 if(uL==1){vec2 b=vec2(12.,24.),c=p*b;float row=floor(c.y);c.x+=.5*mod(row,2.);vec2 id=vec2(mod(floor(c.x),12.),row),f=fract(c);vec2 m=vec2(.2,.1)*min(f,1.-f);float d=min(m.x,m.y);float j=smoothstep(.0012,.0048,d),bev=smoothstep(.002,.011,d);float r=h1(id);float n=fb(p,18.,5);float ch=smoothstep(.55,.75,gn(p*30.,30.)+.5+r*.12)*(1.-smoothstep(.004,.016,d));return vec2((bev*.8+j*.6)*(.93+.1*r)+n*.16-ch*.5,mix(.24,.44+.13*(r-.5)+n*.26,j)-ch*.08);}
 if(uL==2){float w=gn(p*3.,3.)*.6;float rp=sin((p.y*22.+w+gn(p*8.,8.)*.35)*6.2832);float rh=.5+.5*rp;rh=rh*rh*(3.-2.*rh);float am=smoothstep(-.25,.35,gn(p*2.+.5,2.));float g=h1(floor(p*uN));vec4 v=vr(p*26.,26.);float pb=step(.93,h1(v.zw))*smoothstep(.34,.12,v.x);float n=fb(p,9.,6);return vec2(rh*.34*am+n*.55+g*.10+pb*1.1,.47+rh*.045*am+n*.24+(g-.5)*.15-pb*.16);}
 if(uL==3){float h=0.,c=.3;for(int k=0;k<3;k++){float n=34.+float(k)*13.;vec2 u=p*n;vec2 i=floor(u);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=i+vec2(float(x),float(y)),m=mod(o,n);vec2 r=h2(m+float(k)*7.1);float a=h1(m+11.)*6.2832;vec2 d=u-o-r;vec2 t=vec2(cos(a),sin(a));float l=dot(d,t),s=abs(dot(d,vec2(-t.y,t.x)));float b=smoothstep(.13*(1.-l*.55),.02,s)*step(0.,l)*step(l,1.35);float z=b*(l*.55+.25+r.x*.35);if(z>h){h=z;c=.30+l*.17+r.y*.16;}}}return vec2(h*1.6,c+fb(p,4.,4)*.2);}
 if(uL==4){float n=fb(p,4.,7);vec4 v=vr(p*60.,60.);float po=step(.86,h1(v.zw))*smoothstep(.20,.05,v.x);float cr=abs(gn(p*3.+vec2(fb(p,6.,4)*.8),3.));float ck=smoothstep(.012,.0,cr)*smoothstep(-.1,.2,gn(p*2.,2.));return vec2(n*.7-po*.6-ck*1.1+h1(floor(p*uN))*.08,.49+n*.26-po*.12-ck*.20);}
 if(uL==5){float h=0.,c=.42;for(int k=0;k<3;k++){float n=14.+float(k)*17.;vec4 v=vr(p*n+float(k)*.37*n,n);float on=step(.45,h1(v.zw+float(k)));float s=on*smoothstep(.46,.10,v.x)*(1.-float(k)*.25);if(s>h){h=s;c=.36+.34*h1(v.zw+5.);}}float n=fb(p,8.,6);return vec2(h*1.2+n*.5,mix(.46+n*.3,c,smoothstep(.1,.3,h)));}
 if(uL==6){float n=fb(p,22.,5),m=fb(p,5.,4);vec4 v=vr(p*46.,46.);float bump=smoothstep(.5,.1,v.x)*(.3+.7*h1(v.zw));return vec2(bump*.45+n*.75+m*.3,.5+n*.10+m*.16+bump*.02);}
 if(uL==7){vec2 u=p*64.;float a=abs(sin(u.x*3.14159)),b=abs(sin(u.y*3.14159));float o=step(.5,fract((floor(u.x)+floor(u.y))*.5));float h=mix(a*.55+b*.25,b*.55+a*.25,o);float n=fb(p,8.,5);return vec2(h+n*.25,.44+h*.10+n*.10);}
 if(uL==8){float g=fb(vec2(p.x,p.y*.12+.0),1.,1);float x=p.x*9.;float r=gn(vec2(p.x*24.,p.y*3.),24.)*.9+gn(vec2(p.x*96.,p.y*6.),96.)*.6;float k=sin((p.x*14.+gn(p*vec2(6.,2.),6.)*1.6)*6.2832);float pore=smoothstep(.22,.4,gn(vec2(p.x*160.,p.y*8.),160.));return vec2(r*.5+k*.10-pore*.5,.50+k*.05+r*.14-pore*.10+g*0.);}
 if(uL==9){vec2 w=vec2(fb(p,3.,6),fb(p+.37,3.,6));float v=abs(gn(p*2.+w*2.2,2.)),v2=abs(gn(p*4.+w.yx*2.8,4.));float a=smoothstep(.09,.0,v)*.55+smoothstep(.05,.0,v2)*.35;return vec2(.5,.60+fb(p,2.,6)*.16-a*.22);}
 if(uL==10){vec4 v=vr(p*110.,110.);float r=h1(v.zw);float n=fb(p,6.,5);return vec2(smoothstep(.6,.05,v.x)*(.4+.6*r)+n*.3,.42+.12*r*smoothstep(.6,.1,v.x)+n*.16);}
 if(uL==12)return vec2(.5,texture(uSrc,p).r);
 vec4 v=vr(p*38.,38.);float n=fb(p,10.,4);return vec2(smoothstep(.0,.22,v.y-v.x)*.7+n*.4,.46+.05*smoothstep(.0,.2,v.y-v.x)+n*.10);}
uniform float uK;
void main(){float e=1./uN;vec2 c=S(q);float hx=S(q+vec2(e,0.)).x-S(q-vec2(e,0.)).x,hy=S(q+vec2(0.,e)).x-S(q-vec2(0.,e)).x;vec2 n=-vec2(hx,hy)*uK;n/=sqrt(1.+dot(n,n));oC=vec4(n*.5+.5,clamp(c.y,0.,1.),clamp(c.x*.5+.25,0.,1.));}`;
// how steep one step of height is at 1024 texels
const STEEP=[1.5,1.6,1.1,1.3,1.1,1.6,1.0,1.2,.8,.0,1.3,1.1,0];
export function buildDetail(R,size=1024,aniso=4){
  const n=STEEP.length,rt=new THREE.WebGLArrayRenderTarget(size,size,n,{depthBuffer:false}),t=rt.texture; // the class ignores texture options
  t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=aniso;t.generateMipmaps=true;
  const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:'out vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS,uniforms:{uL:{value:0},uN:{value:size},uK:{value:1},uSrc:{value:causticTile(256)}},depthTest:false,depthWrite:false,blending:THREE.NoBlending}),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const q=new THREE.Mesh(g,m);q.frustumCulled=false;const s=new THREE.Scene();s.add(q);const c=new THREE.Camera();
  const ac=R.autoClear;R.autoClear=false;for(let l=0;l<n;l++){m.uniforms.uL.value=l;m.uniforms.uK.value=STEEP[l]*size/1024*1.0;R.setRenderTarget(rt,l);R.render(s,c)}R.setRenderTarget(null);R.autoClear=ac;m.uniforms.uSrc.value.dispose();m.dispose();g.dispose();return rt.texture}
