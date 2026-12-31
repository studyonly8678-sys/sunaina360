// Date palms, washingtonias, leafy trees, shrubs and desert acacias, drawn as instances at three levels of detail.
import*as THREE from'../vendor/three.module.min.js';
import{mat}from'./shaders.js';
import{rng}from'./geom.js';

let ATLAS=null;export const leafTexture=()=>ATLAS||(ATLAS=leafAtlas());
function leafAtlas(){ // 2x2 tiles: frond, leaf clump, whole palm, whole tree
  const S=512,c=document.createElement('canvas');c.width=c.height=S*2;const g=c.getContext('2d'),r=rng(5);
  const col=(h,s,l)=>`hsl(${h},${s}%,${l}%)`;
  // frond, root at the bottom
  g.save();g.lineCap='round';for(let k=0;k<74;k++){const t=k/74,y=S-6-t*(S-14),w=(Math.sin(Math.min(1,t*1.5+.12)*Math.PI*.62)*.94+.03)*S*.46*(1-Math.pow(t,6)*.75);for(const s of[-1,1]){g.strokeStyle=col(68+r()*20,17+r()*13,26+r()*15);g.lineWidth=6.5-3*t;g.beginPath();g.moveTo(S/2,y);g.quadraticCurveTo(S/2+s*w*.55,y-20-t*26,S/2+s*w,y-52-34*t+r()*10);g.stroke()}}g.strokeStyle='#8a8a5a';g.lineWidth=9;g.beginPath();g.moveTo(S/2,S);g.lineTo(S/2,14);g.stroke();g.restore();
  // leaf clump
  for(let k=0;k<620;k++){const a=r()*6.28,q=Math.pow(r(),.55)*S*.44,x=S*1.5+Math.cos(a)*q,y=S*.5+Math.sin(a)*q*.92,l=22+r()*24-(q/S)*10;g.fillStyle=col(74+r()*24,22+r()*14,l*.92);g.save();g.translate(x,y);g.rotate(r()*6.28);g.beginPath();g.ellipse(0,0,15+r()*10,6+r()*4,0,0,7);g.fill();g.restore()}
  // whole palm, foot at the bottom centre of its tile
  const px=S*.5,py=S*2-2;let q=g.createLinearGradient(px-14,0,px+14,0);q.addColorStop(0,'#6b5640');q.addColorStop(.5,'#8d7353');q.addColorStop(1,'#4f3f2e');g.fillStyle=q;g.beginPath();g.moveTo(px-15,py);g.lineTo(px-10,py-300);g.lineTo(px+10,py-300);g.lineTo(px+15,py);g.fill();
  for(let k=0;k<30;k++){const a=-Math.PI*(.02+.96*k/29)+(r()-.5)*.12,L=190+r()*30,ex=px+Math.cos(a)*L*1.05,ey=py-300+Math.sin(a)*L*.72+(1-Math.abs(Math.sin(a)))*95,mx=px+Math.cos(a)*L*.55,my=py-300+Math.sin(a)*L*.95-14;for(let t=.08;t<1;t+=.028){const x=(1-t)*(1-t)*px+2*t*(1-t)*mx+t*t*ex,y=(1-t)*(1-t)*(py-300)+2*t*(1-t)*my+t*t*ey,w=30*Math.sin(Math.min(1,t*1.25+.15)*Math.PI*.8)+5;g.strokeStyle=col(68+r()*20,17+r()*12,20+r()*15+(Math.sin(a)<-.6?6:0));g.lineWidth=3.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*w*1.3,y+w*.95);g.stroke()}}
  // whole tree
  const tx=S*1.5;g.fillStyle='#5d4a38';g.fillRect(tx-13,py-200,26,200);for(let k=0;k<1500;k++){const a=r()*6.28,b=Math.pow(r(),.5),x=tx+Math.cos(a)*b*185,y=py-290+Math.sin(a)*b*165,l=16+r()*16+(py-290-y)*.055;g.fillStyle=col(74+r()*24,21+r()*13,l);g.save();g.translate(x,y);g.rotate(r()*6.28);g.beginPath();g.ellipse(0,0,14,6,0,0,7);g.fill();g.restore()}
  const im=g.getImageData(0,0,S*2,S*2),d=im.data;for(let k=0;k<d.length;k+=4)if(d[k+3]<8){d[k]=62;d[k+1]=72;d[k+2]=34}
  const t=new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)),S*2,S*2);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
// tile rectangles in texture space, v = 0 at the TOP row of the canvas
const TILE={frond:[0,0],clump:[.5,0],palm:[0,.5],tree:[.5,.5]};

export class Mesher{constructor(){this.p=[];this.n=[];this.u=[];this.k=[];this.x=[];this.c=0}
  v(x,y,z,nx,ny,nz,u,v,bark,sway){this.p.push(x,y,z);const q=Math.hypot(nx,ny,nz)||1;this.n.push(nx/q,ny/q,nz/q);this.u.push(u,v);this.k.push(bark,sway);return this.c++}
  trunk(h,r0,r1,n,m,bend=0,bark=1){const b=this.c;for(let j=0;j<=m;j++){const t=j/m,y=h*t,r=r0+(r1-r0)*t+(j===0?r0*.25:0),ox=bend*t*t;for(let i=0;i<=n;i++){const a=i/n*6.2832,c=Math.cos(a),s=Math.sin(a);this.v(ox+c*r,y,s*r,c,.1,s,i/n,y,bark,t*t*.25)}}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=b+j*(n+1)+i,c=a+n+1;this.x.push(a,c,a+1,a+1,c,c+1)}}
  limb(P,r0,r1,n=6){const b=this.c,m=P.length;for(let j=0;j<m;j++){const a=P[Math.max(0,j-1)],c=P[Math.min(m-1,j+1)],d=new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]).normalize(),e=Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),s=new THREE.Vector3().crossVectors(e,d).normalize(),t=new THREE.Vector3().crossVectors(d,s),R=r0+(r1-r0)*j/(m-1);for(let i=0;i<=n;i++){const q=i/n*6.2832,x=s.x*Math.cos(q)+t.x*Math.sin(q),y=s.y*Math.cos(q)+t.y*Math.sin(q),z=s.z*Math.cos(q)+t.z*Math.sin(q);this.v(P[j][0]+x*R,P[j][1]+y*R,P[j][2]+z*R,x,y,z,i/n,j*.8,1,0)}}for(let j=0;j<m-1;j++)for(let i=0;i<n;i++){const a=b+j*(n+1)+i,c=a+n+1;this.x.push(a,a+1,c,a+1,c+1,c)}}
  frond(ox,oy,ang,up,len,w,seg,droop,tile='frond',fold=.35){ // arched leaf made of two folded halves
    const[tu,tv]=TILE[tile],c=Math.cos(ang),s=Math.sin(ang),b=this.c;for(let j=0;j<=seg;j++){const t=j/seg,d=len*t*(1-.12*t*droop),y=oy+up*len*t-droop*len*t*t,vv=tv+.5*(1-t);const wid=w*.5;for(const q of[-1,0,1]){const lx=-s*q*wid,lz=c*q*wid;this.v(ox+c*d+lx,y+Math.abs(q)*-wid*fold,s*d+lz,-c*(up-2*droop*t)*.8+lx*.3,1.1,-s*(up-2*droop*t)*.8+lz*.3,tu+.25+q*.24,vv,0,.25+t)}}
    for(let j=0;j<seg;j++)for(let q=0;q<2;q++){const a=b+j*3+q;this.x.push(a,a+1,a+3,a+1,a+4,a+3)}}
  card(cx,cy,cz,ux,uy,uz,vx,vy,vz,nx,ny,nz,tile,sway){const[tu,tv]=TILE[tile],b=this.c;for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]])this.v(cx+ux*a+vx*c,cy+uy*a+vy*c,cz+uz*a+vz*c,nx,ny,nz,tu+.25+a*.245,tv+.25-c*.245,0,sway);this.x.push(b,b+1,b+2,b,b+2,b+3)}
  geo(){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('k',new THREE.Float32BufferAttribute(this.k,2));g.setIndex(this.x);return g}}
function palm(n,seg,h,crown,r,dates,slim){const m=new Mesher(),q=rng(n*7+seg);m.trunk(h,r,r*.72,seg>2?8:4,seg>2?5:1,.35);for(let k=0;k<n;k++){const t=k/n,a=k*2.39996+q()*.3,up=.95-1.25*Math.pow(t,.9)+q()*.12;m.frond(.35,h-.05+(1-t)*.25,a,up,crown*(.86+q()*.24),crown*(slim?.62:.46),seg,.42+q()*.2+t*.15)}
  if(dates)for(let k=0;k<4;k++){const a=k*1.7+.5,x=.35+Math.cos(a)*.55,z=Math.sin(a)*.55,b=m.c;for(let j=0;j<4;j++)for(let i=0;i<5;i++){const e=i/5*6.28,y=[.1,-.25,-.6,-.85][j],w=[.05,.2,.17,.02][j];m.v(x+Math.cos(e)*w,h-.3+y,z+Math.sin(e)*w,Math.cos(e),.2,Math.sin(e),0,0,2,.3)}for(let j=0;j<3;j++)for(let i=0;i<5;i++){const a0=b+j*5+i,a1=b+j*5+(i+1)%5;m.x.push(a0,a1,a0+5,a1,a1+5,a0+5)}}return m.geo()}
function bushy(cards,h,rx,ry,sz,trunk){const m=new Mesher(),q=rng(cards*31+h*7|0);if(trunk)m.trunk(h-ry*.4,.2,.11,5,2,.1);for(let k=0;k<cards;k++){const y=1-2*(k+.5)/cards,r=Math.sqrt(1-y*y),a=k*2.39996,nx=Math.cos(a)*r,nz=Math.sin(a)*r,j=.62+q()*.3,cx=nx*rx*j,cy=h+y*ry*j,cz=nz*rx*j;const b=q()*3.14,ux=Math.cos(b),uz=Math.sin(b),t=(q()-.5)*.9;const s=sz*(.8+q()*.4);m.card(cx,cy,cz,ux*s,t*s*.3,uz*s,-uz*t*s,s*.95,ux*t*s,nx,y*.8+.45,nz,'clump',.35+.3*j)}return m.geo()}
function billboard(tile,w,h){const m=new Mesher();for(const a of[0,1.5708]){const c=Math.cos(a),s=Math.sin(a);m.card(0,h/2,0,c*w/2,0,s*w/2,0,h/2,0,0,1,0,tile,.12)}return m.geo()}

const VS=`in vec2 k;in vec4 iP;in vec4 iR;out vec3 wp;out vec3 vn;out vec2 vu;out vec2 vk;out float vs;uniform vec3 uOrg;uniform float uTime2;
 void main(){vec3 p=position*iP.w;p=vec3(p.x*iR.x-p.z*iR.y,p.y,p.x*iR.y+p.z*iR.x);vec3 w=p+iP.xyz;float g=k.y*k.y;float t=uTime2;vec2 sw=vec2(sin(t*1.1+iR.z*6.+w.x*.05),cos(t*.9+iR.z*9.+w.z*.06))*(.10+.05*sin(t*3.1+iR.z*20.+position.x));w.xz+=sw*g*iP.w;w.y-=abs(sw.x)*g*.3;
 vn=normalize(vec3(normal.x*iR.x-normal.z*iR.y,normal.y,normal.x*iR.y+normal.z*iR.x));wp=w+uOrg;vu=uv;vk=k;vs=iR.z;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(wp-cameraPosition,1.);}`;
const FS=`uniform sampler2D uLeaf;in vec3 wp;in vec3 vn;in vec2 vu;in vec2 vk;in float vs;
 void main(){vec3 a;float leaf=step(vk.x,.5);if(vk.x>1.5)a=vec3(.42,.17,.03);else if(vk.x>.5){float y=vu.y*5.5;a=mix(vec3(.17,.115,.07),vec3(.30,.22,.14),smoothstep(.2,.8,abs(fract(y+.5*step(.5,fract(vu.x*4.)))-.5)*2.))*(.7+.5*texture(uNoise,vec2(vu.x*.5,vu.y*.2)).g);}
  else{vec4 t=texture(uLeaf,vu);float l=length(fwidth(vu))*1024.;t.a*=1.+clamp(l-1.,0.,5.)*.28;if(t.a<.45)discard;a=lin(t.rgb)*mix(vec3(1.0,1.02,.9),vec3(1.22,1.12,.82),fract(vs*7.));}
  if(uDepth>.5){oC=vec4(1.);return;}vec3 n=normalize(vn);float sh=shadowAt(wp,n);vec3 v=normalize(uCam-wp);vec3 c=lit(a,wp,n,.85,sh);if(leaf>.5){float back=max(dot(-n,uSunDir),0.)*.5+.18*pow(max(dot(-v,uSunDir),0.),4.);c+=a*vec3(1.05,1.1,.55)*uSun*back*sh*.42;}
  oC=vec4(finish(fogTo(c,wp)),1.);}`;

/** the four-century-old mesquite standing alone in the desert: heavy limbs lying low, a wide drooping crown */
export function lifeTree(){const m=new Mesher(),q=rng(77),tips=[];for(let k=0;k<7;k++){const a=k*.9+q()*.4,L=6.4+q()*3.4,h=k%3===0?5.2:2.5+q()*2.2,P=[];for(let j=0;j<=6;j++){const t=j/6,w=Math.sin(t*5+k)*.35;P.push([Math.cos(a)*L*t+Math.sin(a)*w,.2+h*Math.sin(Math.min(1,t*1.12)*1.5708)-(k%3?t*t*.8:0),Math.sin(a)*L*t-Math.cos(a)*w])}m.limb(P,.46-.02*k,.12,7);
   for(let b=0;b<4;b++){const p=P[2+b],c=a+(b%2?1:-1)*(.6+q()*.7),l=2+q()*2,e=[p[0]+Math.cos(c)*l,p[1]+.9+q()*1.6,p[2]+Math.sin(c)*l];m.limb([p,[(p[0]+e[0])/2,(p[1]+e[1])/2+.3,(p[2]+e[2])/2],e],.13,.04,5);tips.push(e)}tips.push(P[6],P[5])}
  for(const t of tips)for(let k=0;k<10;k++){const a=q()*6.28,d=.4+q()*2.3,x=t[0]+Math.cos(a)*d,z=t[2]+Math.sin(a)*d,y=t[1]+.55-d*.42+q()*.8,b=q()*3.14,c=Math.cos(b),s=Math.sin(b),w=1.0+q()*.75;m.card(x,y,z,c*w,(q()-.5)*.5,s*w,-s*w*.35,w*.55,c*w*.35,Math.cos(a)*.6,.8,Math.sin(a)*.6,'clump',.5)}return m.geo()}

export class Plants{
  constructor(scene,Q){this.Q=Q;const leaf=leafTexture();this.org={value:new THREE.Vector3()};this.t2={value:0};
    this.material=org=>mat({vs:VS,fs:FS,side:THREE.DoubleSide,uniforms:{uLeaf:{value:leaf},uOrg:org,uTime2:this.t2}});const m=this.material(this.org);
    const hi=Q.hi;// [near geometry, mid, far] per kind; heights in metres at scale 1
    this.kinds=[[palm(hi?26:16,hi?5:3,5.2,3.7,.24,true),palm(11,2,5.2,3.7,.24,false),billboard('palm',7.4,8.2)],[palm(hi?24:14,hi?4:3,9.5,2.3,.2,false,true),palm(10,2,9.5,2.3,.2,false,true),billboard('palm',5.4,11.6)],
      [bushy(hi?44:26,3.6,2.3,1.9,1.15,true),bushy(12,3.6,2.1,1.7,1.7,true),billboard('tree',5.2,6)],[bushy(hi?16:10,.75,.95,.6,.75,false),bushy(6,.75,.8,.5,1,false),null],[bushy(hi?30:18,3.5,3,.75,1.1,true),bushy(10,3.5,2.7,.6,1.7,true),billboard('tree',6,5)]];
    this.sets=this.kinds.map(k=>k.map((g,l)=>{if(!g)return null;const cap=[90,1200,5200][l],b=new THREE.InstancedInterleavedBuffer(new Float32Array(cap*8),8);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iP',new THREE.InterleavedBufferAttribute(b,4,0));g.setAttribute('iR',new THREE.InterleavedBufferAttribute(b,4,4));g.instanceCount=0;const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=30+l;if(l<2)q.layers.enable(1);q.layers.enable(l<2?2:0);scene.add(q);return{g,b,cap,q}}));this.x=1e9;this.z=1e9}
  /** refill the instance buffers around the camera */
  refresh(world,x,z,fwd){const Q=this.Q,near=Q.hi?55:38,mid=Q.hi?260:150,far=Q.hi?1700:1000,cnt=this.sets.map(()=>[0,0,0]);this.x=x;this.z=z;const ox=Math.round(x/64)*64,oz=Math.round(z/64)*64;this.org.value.set(ox,0,oz);
    for(const c of world.cells.values()){const b=c.base;if(!b||b===1||!b.o.trees||c.d>far)continue;const A=b.o.trees,cx=c.i*512,cz=c.j*512;
      for(let k=0;k<A.length;k+=5){const X=cx+A[k],Z=cz+A[k+2],dx=X-x,dz=Z-z,d=Math.hypot(dx,dz);if(d>far)continue;const t=A[k+4];let l=d<near?0:d<mid?1:2;const s=this.sets[t];if(t===3&&l===2)continue;let S=s[l];if(!S)continue;if(l<2&&cnt[t][l]>=S.cap){S=s[++l];if(!S)continue}const n=cnt[t][l];if(n>=S.cap)continue;cnt[t][l]++;
        const o=n*8,F=S.b.array,h=(X*12.9898+Z*78.233)%6.2832;F[o]=X-ox;F[o+1]=A[k+1]-.05;F[o+2]=Z-oz;F[o+3]=A[k+3];F[o+4]=Math.cos(h);F[o+5]=Math.sin(h);F[o+6]=Math.abs((X*.7+Z*1.3)%1);F[o+7]=0}}
    this.sets.forEach((s,t)=>s.forEach((S,l)=>{if(!S)return;const n=cnt[t][l];S.g.instanceCount=n;S.q.visible=n>0;if(n){S.b.clearUpdateRanges();S.b.addUpdateRange(0,n*8);S.b.needsUpdate=true}}));this.count=cnt}
  update(world,x,z,time){this.t2.value=time;if(world.propsDirty||Math.hypot(x-this.x,z-this.z)>14)this.refresh(world,x,z)}
}
