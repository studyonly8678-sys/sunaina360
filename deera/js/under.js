// Underpasses as the page sees them: the hole in the ground, the light under the roof, the look of walls and lamps.
import*as THREE from'../vendor/three.module.min.js';
import{mat,common as C}from'./shaders.js';
import{CELL}from'./codec.js';
import{sites}from'./cuts.js';

const FS=`in vec3 wp;in vec3 vn;in vec4 R;in float A;
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
void main(){if(uDepth>.5){oC=vec4(1.);return;}float k=floor(R.z+.5);
 if(k==3.){float e=smoothstep(1.,.55,abs(R.y))*smoothstep(0.,.03,R.x)*smoothstep(1.,.97,R.x);oC=vec4(finish(vec3(1.,.95,.84)*mix(.9,7.,e)),1.);return;}
 vec3 n=normalize(vn),v=uCam-wp;float d=length(v);v/=d;bool cov=R.w>99.;float H=cov?R.w-100.:R.w,px=clamp(max(length(vec2(dFdx(R.x),dFdy(R.x))),length(vec2(dFdx(R.y),dFdy(R.y)))),.002,3.);
 vec4 q=texture(uNoise,vec2(R.x*.047,R.y*.06)),m=texture(uNoise,vec2(R.x,R.y)*.29);vec3 c;float ao=A,rough=.86;
 if(k<.5){ // wall: a barrier at the foot, cream panels above, the row of triangles of the old gypsum work under the rim
  float y=H-R.y,b=smoothstep(.92-px*.5,.92+px*.5,R.y),x=mod(R.x,4.8),j=1.-smoothstep(.02,.02+px,min(x,4.8-x));
  c=vec3(.76,.69,.57)*(.91+.13*q.g+.07*m.r);
  if(cov){float t=smoothstep(1.02-px*.5,1.02+px*.5,R.y)*(1.-smoothstep(3.72-px*.5,3.72+px*.5,R.y));vec2 g=min(fract(vec2(R.x/1.2,(R.y-1.02)/.9)),1.-fract(vec2(R.x/1.2,(R.y-1.02)/.9)))*vec2(1.2,.9);c=mix(c*.86,vec3(.84,.84,.81)*(.95+.07*q.g)*(1.-.30*(1.-smoothstep(.008,.008+px,min(g.x,g.y)))),t);rough=mix(rough,.34,t);}
  else{float f=step(.98,y)*step(y,1.66),w=fract(R.x/.62)-.5,t=smoothstep(-px,px,(1.-abs(w)*2.)*.68-(y-.98));c*=1.-.24*f*t*(1.-smoothstep(.15,.5,px));float l=band2(y-.90,.05,px)+band2(y-1.74,.05,px);c*=1.-.28*min(l,1.);
   c*=1.-.24*smoothstep(.52,.80,texture(uNoise,vec2(R.x*.31,R.y*.018)).g)*smoothstep(3.2,.9,y)*step(.9,y);}
  c=mix(vec3(.52,.505,.475)*(.85+.16*q.b+.14*m.g),c,b);c*=1.-.42*j*(.4+.6*b);c*=mix(vec3(.60,.56,.51),vec3(1.),smoothstep(-.1,1.5,R.y+q.r*.5));
  float br=smoothstep(.20,.24,R.y)*(1.-smoothstep(.30,.34,R.y));if(!cov&&H>1.6)c=mix(c,vec3(.80,.62,.10)*(.8+.3*m.g),br*.0);}
 else if(k<1.5){c=vec3(.66,.63,.57)*(.86+.16*q.g+.10*m.g);float x=mod(R.x,4.8);c*=1.-.35*(1.-smoothstep(.02,.02+px,min(x,4.8-x)));}
 else if(k<2.5){float x=mod(R.x,3.);c=vec3(.50,.49,.465)*(.86+.2*m.g)*(1.-.45*(1.-smoothstep(.05,.05+px,min(x,3.-x))));}
 else if(k<4.5){c=vec3(.70,.66,.58)*(.88+.14*q.g+.08*m.r);if(R.y<.44){float s=fract((R.x+R.y)/.96);c=mix(vec3(.06),vec3(.94,.70,.06),smoothstep(.0,px,s)*(1.-smoothstep(.5,.5+px,s)))*(.8+.25*m.g);}c*=1.-.3*smoothstep(.55,.85,q.g)*smoothstep(.3,1.,R.y);}
 else{vec2 p=R.xy;float r=length(p);if(r>1.)discard;c=r>.80?vec3(.78,.05,.05):r>.96?vec3(.9):vec3(.94);p*=1.06;float g=9.; // "5.0" and a small m
  vec2 a=p-vec2(-.33,.08);g=min(g,min(seg(a,vec2(.15,.27),vec2(-.13,.27)),seg(a,vec2(-.13,.27),vec2(-.15,.04))));{vec2 e=a-vec2(-.01,-.10);float l=abs(length(e)-.17);if(e.x<-.03&&e.y<.06&&e.y>-.12)l=9.;g=min(g,l);}g=min(g,length(p-vec2(-.03,-.17))-.02);
  vec2 o=(p-vec2(.27,.0))*vec2(1.25,.85);g=min(g,abs(length(o)-.23));a=p-vec2(.0,-.52);g=min(g,min(min(seg(a,vec2(-.12,-.09),vec2(-.12,.09)),seg(a,vec2(0.,-.09),vec2(0.,.09))),min(seg(a,vec2(.12,-.09),vec2(.12,.09)),seg(a,vec2(-.12,.09),vec2(.12,.09))))+.02);
  c=mix(c,vec3(.04),1.-smoothstep(.052,.052+px*1.2,g));rough=.5;}
 float sh=shadowAt(wp,n);c=lin(c);if(d<60.&&k<4.5){vec2 t=abs(n.y)>.5?wp.xz:vec2(dot(wp.xz,vec2(-n.z,n.x)),wp.y);vec4 e=texture(uDet,vec3(t/2.2,4.));float f=1.-smoothstep(20.,60.,d);c*=1.+(e.z-.5)*.8*f;}
 oC=vec4(finish(fogTo(lit(c,wp,n,ao,sh)+gloss(vec3(.04),rough,wp,n,v,ao*.8,sh),wp)),1.);}`;
const material=()=>mat({vs:`in vec3 aP;in vec3 aN;in vec4 aR;in float aO;out vec3 wp;out vec3 vn;out vec4 R;out float A;void main(){vec4 w=modelMatrix*vec4(aP,1.);wp=w.xyz;vn=aN;R=aR;A=aO;gl_Position=projectionMatrix*modelViewMatrix*vec4(aP,1.);}`,
  fs:`float band2(float d,float w,float px){return 1.-smoothstep(w*.5-px*.5,w*.5+px*.5,abs(d));}\n`+FS});

export class Under{
  constructor(W){this.W=W;this.S=W.G.cuts.length?sites(W.G,W.T):[];this.m=material();this.cur=null;this.tx=1e9;this.tz=1e9}
  mesh(q,i,j){const g=new THREE.BufferGeometry(),b=new THREE.InterleavedBuffer(q.v,11);for(const[n,s,o]of[['aP',3,0],['aN',3,3],['aR',4,6],['aO',1,10]])g.setAttribute(n,new THREE.InterleavedBufferAttribute(b,s,o));g.setIndex(new THREE.BufferAttribute(q.x,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(256,2,256),380);
    const m=new THREE.Mesh(g,this.m);m.position.set(i*CELL,0,j*CELL);m.matrixAutoUpdate=false;m.updateMatrix();m.renderOrder=8;m.layers.enable(5);m.layers.enable(1);m.layers.enable(2);this.W.scene.add(m);return m}
  /** opens the ground at the nearest underpass and tells the light where its roof is */
  update(x,z){if(Math.hypot(x-this.tx,z-this.tz)<12)return;this.tx=x;this.tz=z;let b=null,bd=1900;for(const s of this.S){const d=Math.hypot(s.x-x,s.z-z);if(d<bd){bd=d;b=s}}if(b===this.cur)return;this.cur=b;C.uCO.value.set(b?b.x:0,b?b.z:0,b?b.r:0,b?Math.min(40,b.quads.length):0);
    if(!b){C.uTB.value[0].w=0;return}if(b.quads.length>40)console.warn('underpass with',b.quads.length,'pieces');
    b.quads.slice(0,40).forEach((q,k)=>{C.uCQ.value[k*2].set(q[0]-b.x,q[1]-b.z,q[2]-b.x,q[3]-b.z);C.uCQ.value[k*2+1].set(q[4]-b.x,q[5]-b.z,q[6]-b.x,q[7]-b.z)});
    for(let i=0;i<2;i++){const k=b.box[i]||b.box[0];C.uTA.value[i].set(k.x,k.z,k.dx,k.dz);C.uTB.value[i].set(k.hl,k.hw,k.y,1)}}
  /** is this point above the floor of an underpass: 0 no, 1 open ramp, 2 under the roof */
  at(x,z){const b=this.cur;if(!b||Math.abs(x-b.x)>b.r+5||Math.abs(z-b.z)>b.r+5)return 0;for(const k of b.box){const u=(x-k.x)*k.dz-(z-k.z)*k.dx;if(Math.abs(u)<k.hw&&Math.abs((x-k.x)*k.dx+(z-k.z)*k.dz)<k.hl)return 2}
    for(const q of b.quads){let i=true;for(let m=0;m<8&&i;m+=2){const n=(m+2)%8,ex=q[n]-q[m],ez=q[n+1]-q[m+1];if(ex*(z-q[m+1])>ez*(x-q[m]))i=false}if(i)return 1}return 0}
  /** metres inside the roofed part for something at height y, 0 outside */
  depth(x,y,z){const b=this.cur;if(!b)return 0;for(const k of b.box){if(y>k.y)continue;const u=(x-k.x)*k.dz-(z-k.z)*k.dx,s=k.hl-Math.abs((x-k.x)*k.dx+(z-k.z)*k.dz);if(Math.abs(u)<k.hw&&s>0)return s}return 0}
}
