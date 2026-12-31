// Small geometry kit used by the worker: packed vertex buffers, walls, boxes, cylinders, domes.
import earcut from'../vendor/earcut.js';
import{SIZE,LAYERS}from'./layers.js';
export const UNIT=32;   // position steps per metre (Int16)
export const UVS=256;   // texture coordinate steps
const SZ=LAYERS.map(n=>SIZE[n]||[4,4]);
export const rng=s=>{s=s>>>0||1;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export const hash=(a,b,c=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1442695040)|0;h=Math.imul(h^h>>>13,1274126177);return(h^h>>>16)>>>0};

export class Buf{
  constructor(n=4096){this.cap=n;this.P=new Int16Array(n*4);this.N=new Int8Array(n*4);this.U=new Int16Array(n*2);this.I=new Uint8Array(n*4);this.n=0;this.xc=n*2;this.X=new Uint32Array(this.xc);this.m=0;this.y0=1e9;this.y1=-1e9}
  v(x,y,z,nx,ny,nz,u,v,l,t=0,s=0,f=0,ao=1){
    if(this.n===this.cap){this.cap*=2;for(const k of['P','N','U','I']){const o=this[k],q=new o.constructor(o.length*2);q.set(o);this[k]=q}}
    const i=this.n++,a=i*4,b=i*2;
    this.P[a]=Math.round(x*UNIT);this.P[a+1]=Math.round(y*UNIT);this.P[a+2]=Math.round(z*UNIT);
    this.N[a]=nx*127;this.N[a+1]=ny*127;this.N[a+2]=nz*127;this.N[a+3]=ao*127;
    this.U[b]=Math.round(u*UVS);this.U[b+1]=Math.round(v*UVS);
    this.I[a]=l;this.I[a+1]=t;this.I[a+2]=s;this.I[a+3]=f;
    if(y<this.y0)this.y0=y;if(y>this.y1)this.y1=y;return i}
  tri(a,b,c){if(this.m+3>this.xc){this.xc*=2;const q=new Uint32Array(this.xc);q.set(this.X);this.X=q}const X=this.X;X[this.m++]=a;X[this.m++]=b;X[this.m++]=c}
  quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}
  out(){if(!this.m)return null;return{P:this.P.slice(0,this.n*4),N:this.N.slice(0,this.n*4),U:this.U.slice(0,this.n*2),I:this.I.slice(0,this.n*4),X:this.n<65536?Uint16Array.from(this.X.subarray(0,this.m)):this.X.slice(0,this.m),y0:this.y0,y1:this.y1}}
}
export const buffersOf=o=>o?[o.P.buffer,o.N.buffer,o.U.buffer,o.I.buffer,o.X.buffer]:[];
export function area(p){let a=0;const m=p.length;for(let k=0;k<m;k+=2){const q=(k+2)%m;a+=p[k]*p[q+1]-p[q]*p[k+1]}return a/2}
export function rev(p){const n=p.length,o=new Float32Array(n);for(let k=0;k<n;k+=2){o[k]=p[n-2-k];o[k+1]=p[n-1-k]}return o}
/** wall from a to b; its outside is on the side (dz,-dx). u grows from the viewer's left to right */
export function wall(B,ax,az,bx,bz,y0,y1,u0,u1,v0,v1,l,t,s=0,f=0,ao0=1,ao1=1){
  const dx=bx-ax,dz=bz-az,q=Math.hypot(dx,dz)||1,nx=dz/q,nz=-dx/q;
  const i=B.v(bx,y0,bz,nx,0,nz,u0,v0,l,t,s,f,ao0);B.v(ax,y0,az,nx,0,nz,u1,v0,l,t,s,f,ao0);B.v(ax,y1,az,nx,0,nz,u1,v1,l,t,s,f,ao1);B.v(bx,y1,bz,nx,0,nz,u0,v1,l,t,s,f,ao1);
  B.quad(i,i+1,i+2,i+3)}
/** horizontal polygon */
export function flat(B,p,y,l,t=0,s=0,f=0,up=true,ao=1,holes=null){
  const n=p.length/2,q=SZ[l],i=B.n,ny=up?1:-1;let ix,co=p;
  if(holes){co=[...p];const h=[];for(const g of holes){h.push(co.length/2);for(const v of g)co.push(v)}ix=earcut(co,h,2)}
  else ix=n===4?[0,1,2,0,2,3]:n===3?[0,1,2]:earcut(p,null,2);
  for(let k=0;k<co.length;k+=2)B.v(co[k],y,co[k+1],0,ny,0,co[k]/q[0],co[k+1]/q[1],l,t,s,f,ao);
  for(let k=0;k<ix.length;k+=3){const a=ix[k],b=ix[k+1],c=ix[k+2],w=(co[b*2]-co[a*2])*(co[c*2+1]-co[a*2+1])-(co[c*2]-co[a*2])*(co[b*2+1]-co[a*2+1]);
    if((w>0)===up)B.tri(i+a,i+c,i+b);else B.tri(i+a,i+b,i+c)}}
export const rect=(cx,cz,ux,uz,hw,hd)=>{const vx=-uz*hd,vz=ux*hd;ux*=hw;uz*=hw;return new Float32Array([cx-ux-vx,cz-uz-vz,cx+ux-vx,cz+uz-vz,cx+ux+vx,cz+uz+vz,cx-ux+vx,cz-uz+vz])};
/** upright prism over any ring (positive orientation) with plainly tiled textures */
export function prism(B,p,y0,y1,l,top,t=0,s=0,f=0,bottom=false,ao0=1){
  const n=p.length,q=SZ[l];for(let k=0;k<n;k+=2){const m=(k+2)%n,d=Math.hypot(p[m]-p[k],p[m+1]-p[k+1]);if(d>.05)wall(B,p[k],p[k+1],p[m],p[m+1],y0,y1,0,d/q[0],0,(y1-y0)/q[1],l,t,s,f,ao0,1)}
  if(top>=0)flat(B,p,y1,top,t,s,f);if(bottom)flat(B,p,y0,l,t,s,f,false,.55)}
export function box(B,cx,cz,ux,uz,hw,hd,y0,y1,l,t=0,s=0,f=0,bottom=false,top=l){prism(B,rect(cx,cz,ux,uz,hw,hd),y0,y1,l,top,t,s,f,bottom)}
export function cyl(B,cx,cz,y0,y1,r0,r1,n,l,t=0,s=0,f=0,cap=true,ao0=1){
  const q=SZ[l],i=B.n,U=Math.max(1,Math.round(6.283*r0/q[0]));
  for(let k=0;k<=n;k++){const a=k/n*6.28318,c=Math.cos(a),d=Math.sin(a);B.v(cx+c*r0,y0,cz+d*r0,c,0,d,-k/n*U,0,l,t,s,f,ao0);B.v(cx+c*r1,y1,cz+d*r1,c,0,d,-k/n*U,(y1-y0)/q[1],l,t,s,f,1)}
  for(let k=0;k<n;k++){const a=i+k*2;B.quad(a,a+1,a+3,a+2)}
  if(cap&&r1>.05){const c=B.v(cx,y1,cz,0,1,0,0,0,l,t,s,f);for(let k=0;k<=n;k++){const a=k/n*6.28318;B.v(cx+Math.cos(a)*r1,y1,cz+Math.sin(a)*r1,0,1,0,Math.cos(a)*r1/q[0],Math.sin(a)*r1/q[1],l,t,s,f)}for(let k=0;k<n;k++)B.tri(c,c+k+2,c+k+1)}}
/** surface of revolution: prof = [[radius,y],...] from bottom to top */
export function lathe(B,cx,cz,prof,n,l,t=0,s=0,f=0){
  const q=SZ[l],i=B.n,m=prof.length;let w=0;
  for(let j=0;j<m;j++){const a=prof[Math.max(0,j-1)],b=prof[Math.min(m-1,j+1)],dr=b[0]-a[0],dy=b[1]-a[1],g=Math.hypot(dr,dy)||1,ny=-dr/g,nr=dy/g;if(j)w+=Math.hypot(prof[j][0]-prof[j-1][0],prof[j][1]-prof[j-1][1]);
    for(let k=0;k<=n;k++){const h=k/n*6.28318,c=Math.cos(h),d=Math.sin(h);B.v(cx+c*prof[j][0],prof[j][1],cz+d*prof[j][0],c*nr,ny,d*nr,-k/n*Math.max(1,Math.round(prof[0][0]*6.28/q[0])),w/q[1],l,t,s,f)}}
  for(let j=0;j<m-1;j++)for(let k=0;k<n;k++){const a=i+j*(n+1)+k,b=a+n+1;B.quad(a,b,b+1,a+1)}}
export function dome(B,cx,cz,y,r,n,rings,l,t,s=0,f=0,onion=0){const P=[];for(let j=0;j<=rings;j++){const a=j/rings*Math.PI/2,c=Math.cos(a);P.push([r*c*(1+onion*Math.sin(a*2)*.35),y+r*(Math.sin(a)*(1+onion*.25)+onion*.35*Math.pow(j/rings,6))])}lathe(B,cx,cz,P,n,l,t,s,f)}
/** move every edge of a ring inwards by d */
export function inset(p,d){const n=p.length/2,o=new Float32Array(p.length);
  for(let k=0;k<n;k++){const a=(k+n-1)%n,b=(k+1)%n;let ex=p[k*2]-p[a*2],ez=p[k*2+1]-p[a*2+1],fx=p[b*2]-p[k*2],fz=p[b*2+1]-p[k*2+1];const q=Math.hypot(ex,ez)||1,w=Math.hypot(fx,fz)||1;ex/=q;ez/=q;fx/=w;fz/=w;
    let mx=-(ez+fz),mz=ex+fx;const g=Math.hypot(mx,mz)||1;mx/=g;mz/=g;const c=Math.max(.35,-mx*ez+mz*ex);o[k*2]=p[k*2]+mx*d/c;o[k*2+1]=p[k*2+1]+mz*d/c}
  return o}
export function inside(p,x,z){let c=false;for(let i=0,n=p.length,j=n-2;i<n;j=i,i+=2){const a=p[i+1],b=p[j+1];if((a>z)!==(b>z)&&x<(p[j]-p[i])*(z-a)/(b-a)+p[i])c=!c}return c}
/** best-fitting direction of a polygon, its centre and half sizes along that direction */
export function frame(p){const H=new Map();const n=p.length;let bx=1,bz=0,best=0;
  for(let k=0;k<n;k+=2){const q=(k+2)%n,dx=p[q]-p[k],dz=p[q+1]-p[k+1],l=Math.hypot(dx,dz);if(l<.5)continue;let a=Math.atan2(dz,dx);a=((a%1.570796)+1.570796)%1.570796;const h=Math.round(a/1.570796*36)%36,o=H.get(h)||[0,0];o[0]+=l;if(l>o[1]){o[1]=l;o[2]=a}H.set(h,o)}
  for(const o of H.values())if(o[0]>best){best=o[0];bx=Math.cos(o[2]);bz=Math.sin(o[2])}
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(let k=0;k<n;k+=2){const u=p[k]*bx+p[k+1]*bz,v=-p[k]*bz+p[k+1]*bx;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
  let hu=(u1-u0)/2,hv=(v1-v0)/2;const cu=(u0+u1)/2,cv=(v0+v1)/2,cx=cu*bx-cv*bz,cz=cu*bz+cv*bx;
  if(hv>hu){[hu,hv]=[hv,hu];[bx,bz]=[-bz,bx]}
  return{cx,cz,ux:bx,uz:bz,hu,hv}}
