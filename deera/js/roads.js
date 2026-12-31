// Rules derived from the road graph that the painter, the traffic and the worker must agree on.
import{hash}from'./geom.js';
export const CLS={motorway:0,trunk:1,primary:2,secondary:3,tertiary:4,residential:5,living:6,minor:7,service:8,foot:9,track:10};
const SIDE=[0,0,2.2,2.2,2,1.4,1.2,1.4,0,0,0];

/** unit direction leaving the node at one end of an edge (end 0 = a, 1 = b) */
export function leave(G,e,end){
  const k0=G.p0[e],k1=G.p0[e+1]-1,s=end?-1:1;let k=end?k1:k0;const x=G.px[k],z=G.pz[k];let dx=0,dz=0,l=0;
  while(l<6&&(end?k>k0:k<k1)){k+=s;dx=G.px[k]-x;dz=G.pz[k]-z;l=Math.hypot(dx,dz)}
  return l?[dx/l,dz/l]:[1,0]}

export function prepRoads(G,cellText){
  const E=G.count;G.trimA=new Float32Array(E);G.trimB=new Float32Array(E);G.sig=new Uint8Array(E);G.sigIdx=new Int16Array(E*2).fill(-1);G.side=new Float32Array(E);
  const D=new Float32Array(E*4);for(let e=0;e<E;e++){const a=leave(G,e,0),b=leave(G,e,1);D[e*4]=a[0];D[e*4+1]=a[1];D[e*4+2]=b[0];D[e*4+3]=b[1]}G.dir=D;
  for(let n=0;n<G.N;n++){const i0=G.adj0[n],i1=G.adj0[n+1];if(i1-i0<2)continue;
    for(let i=i0;i<i1;i++){const v=G.adj[i],e=v>>1,o=e*4+(v&1)*2;let t=0;
      for(let j=i0;j<i1;j++){if(j===i)continue;const w=G.adj[j],f=w>>1,q=f*4+(w&1)*2;if(G.cls[f]>G.cls[e]||G.cls[f]>=9)continue;
        const c=D[o]*D[q]+D[o+1]*D[q+1],s=Math.sqrt(Math.max(0,1-c*c));if(s<.4)continue;t=Math.max(t,Math.min(G.hw[f]/s,G.hw[f]*1.7)+.5)}
      if(v&1)G.trimB[e]=t;else G.trimA[e]=t}}
  // service roads inside the race circuit lie on the ground: their ramps would stand across the track
  for(let e=0;e<E;e++)if(G.hot[e]>=0&&G.cls[e]===8){const x=G.px[G.p0[e]],z=G.pz[G.p0[e]];if(x>-4120&&x<-3100&&z>13050&&z<14420)G.hot[e]=-1}
  // built-up cells get pavements
  const dense=new Set();for(const[k,s]of cellText){const p=s.split('|',3);if(p[2].length>330)dense.add(k)}
  for(let e=0;e<E;e++){const m=G.p0[e]+(G.p0[e+1]-G.p0[e]>>1),k=Math.floor(G.px[m]/512)+','+Math.floor(G.pz[m]/512);if(dense.has(k)&&!G.link[e]&&!(G.flags[e]&2))G.side[e]=SIDE[G.cls[e]]}
  // signals: bit0 stop line at the a end, bit1 at the b end, bit2 = inside the junction (no markings)
  G.signals.forEach((s,i)=>{for(const[e,end]of s[2]){G.sig[e]|=end?2:1;G.sigIdx[e*2+end]=i}
    for(const e of G.near(s[0],s[1],44)){if(G.len[e]>85||G.cls[e]>8)continue;const a=G.a[e],b=G.b[e];if(Math.hypot(G.nx[a]-s[0],G.nz[a]-s[1])<44&&Math.hypot(G.nx[b]-s[0],G.nz[b]-s[1])<44)G.sig[e]|=4}});
  return G}

/** distances along an edge where a speed hump («مطب») sits */
export function humps(G,e){const L=G.len[e];if(L<95||(G.cls[e]!==5&&G.cls[e]!==6)||G.hot[e]>=0||(G.flags[e]&2)||hash(G.a[e],G.b[e],5)%3===0)return[];return L<300?[L/2]:[L/3,L*2/3]}
export const lanesOf=(G,e)=>Math.max(1,Math.round(2*G.hw[e]/3.5/(G.oneway[e]?1:2)));   // lanes per direction
/** flag bits handed to the road painter */
export function paintFlags(G,e){const f=G.flags[e],s=G.sig[e];return(f&2?1:0)|(s&1?2:0)|(s&2?4:0)|(G.oneway[e]?8:0)|(G.link[e]?16:0)|(humps(G,e).length?32:0)|(f&32?64:0)|(s&4?128:0)}

/** point and heading at distance s along an edge */
export function along(G,e,s,out={}){
  const k1=G.p0[e+1]-1;let k=G.p0[e];s=Math.max(0,s);
  for(;;){const dx=G.px[k+1]-G.px[k],dz=G.pz[k+1]-G.pz[k],l=Math.hypot(dx,dz);if(s<=l||k+1>=k1){const t=l?Math.min(1,s/l):0;out.x=G.px[k]+dx*t;out.z=G.pz[k]+dz*t;out.dx=l?dx/l:1;out.dz=l?dz/l:0;
      const h=G.hot[e];if(h>=0){const q=h+k-G.p0[e];out.h=G.ph[q]+(G.ph[q+1]-G.ph[q])*t;out.open=G.pd[q]&G.pd[q+1]}else{out.h=0;out.open=0}
      out.k=k;return out}
    s-=l;k++}}
/** nearest point on an edge: distance d, along s, signed lateral u (positive = right of a→b) */
export function project(G,e,x,z,out={}){
  let best=1e18,acc=0;for(let k=G.p0[e];k<G.p0[e+1]-1;k++){const ax=G.px[k],az=G.pz[k],dx=G.px[k+1]-ax,dz=G.pz[k+1]-az,l2=dx*dx+dz*dz,l=Math.sqrt(l2),t=l2?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2)):0,qx=ax+dx*t-x,qz=az+dz*t-z,d=qx*qx+qz*qz;
    if(d<best){best=d;out.s=acc+l*t;out.u=l?((x-ax)*-dz+(z-az)*dx)/l:0;out.k=k;out.t=t;out.x=ax+dx*t;out.z=az+dz*t;out.dx=l?dx/l:1;out.dz=l?dz/l:0}acc+=l}
  out.d=Math.sqrt(best);const h=G.hot[e];if(h>=0){const q=h+out.k-G.p0[e];out.h=G.ph[q]+(G.ph[q+1]-G.ph[q])*out.t;out.open=G.pd[q]&G.pd[q+1]}else{out.h=0;out.open=0}
  return out}
