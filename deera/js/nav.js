// Finding the way: shortest-time route over the road graph, for the phone's map and for the police.
import{along,project}from'./roads.js';
const V=[29,24,19,15,12.5,7.5,5,9,5.5,1.2,4];
export const speedOf=(G,e)=>G.speed[e]?G.speed[e]/3.6:V[G.cls[e]];
class Heap{constructor(){this.k=[];this.v=[]}get n(){return this.k.length}
  push(k,v){const K=this.k,A=this.v;let i=K.length;K.push(k);A.push(v);while(i){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];A[i]=A[p];i=p}K[i]=k;A[i]=v}
  pop(){const K=this.k,A=this.v,r=A[0],k=K.pop(),v=A.pop(),n=K.length;if(n){let i=0;for(;;){let c=i*2+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];A[i]=A[c];i=c}K[i]=k;A[i]=v}return r}}
/** returns {pts:[[x,z],…], len, edges:[[edge,dir],…]} or null; free ignores one-way signs */
export function route(P,x0,z0,x1,z1,o={}){const G=P.G,ok=e=>G.cls[e]<=8&&(!o.main||G.cls[e]<8),A=P.nearest(x0,z0,o.r||420,ok),B=P.nearest(x1,z1,o.r||700,ok);if(!A||!B)return null;const N=G.N,best=o.buf||(route.g??=new Float32Array(N)),from=route.f??=new Int32Array(N),mark=route.m??=new Uint32Array(N),run=route.r=(route.r||0)+1,H=new Heap(),free=o.free;const bx=G.nx[G.a[B.e]],bz=G.nz[G.a[B.e]],est=n=>Math.hypot(G.nx[n]-x1,G.nz[n]-z1)/31;
  const put=(n,c,f)=>{if(mark[n]===run&&best[n]<=c)return;mark[n]=run;best[n]=c;from[n]=f;H.push(c+est(n),n)};const va=speedOf(G,A.e),La=G.len[A.e];if(A.e===B.e&&(!G.oneway[A.e]||free||B.s>=A.s)){return{pts:cut(G,A.e,A.s,B.s),len:Math.abs(A.s-B.s),edges:[[A.e,B.s>=A.s?1:-1]],x:x1,z:z1}}
  put(G.b[A.e],(La-A.s)/va,A.e*2+1);if(!G.oneway[A.e]||free)put(G.a[A.e],A.s/va,A.e*2);const vb=speedOf(G,B.e),Lb=G.len[B.e],done=new Set();let goal=-1,gc=1e18,it=0;
  while(H.n&&it++<160000){const n=H.pop();if(done.has(n))continue;done.add(n);const c=best[n];if(c+est(n)>=gc)break;
    if(n===G.a[B.e]){const t=c+B.s/vb;if(t<gc){gc=t;goal=n;route.end=1}}if(n===G.b[B.e]&&(!G.oneway[B.e]||free)){const t=c+(Lb-B.s)/vb;if(t<gc){gc=t;goal=n;route.end=-1}}
    for(let i=G.adj0[n];i<G.adj0[n+1];i++){const w=G.adj[i],e=w>>1,end=w&1;if(!ok(e)||(end&&G.oneway[e]&&!free))continue;const m=end?G.a[e]:G.b[e];if(done.has(m))continue;put(m,c+G.len[e]/speedOf(G,e)*(G.cls[e]===8?1.5:1)+.8,e*2+(end?0:1))}}
  if(goal<0)return null;const end=route.end,E=[];let n=goal;for(let k=0;k<5000;k++){const f=from[n],e=f>>1,d=f&1?1:-1;E.push([e,d]);if(e===A.e&&(d>0?G.b[e]:G.a[e])===n&&E.length&&k>=0&&(from[n]>>1)===A.e){break}n=d>0?G.a[e]:G.b[e];if(mark[n]!==run)break}
  E.reverse();const pts=[];let len=0;const add=l=>{for(const p of l){const q=pts[pts.length-1];if(q){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<.5)continue;len+=d}pts.push(p)}};E.forEach(([e,d],k)=>add(k===0?cut(G,e,A.s,d>0?G.len[e]:0):cut(G,e,d>0?0:G.len[e],d>0?G.len[e]:0)));add(cut(G,B.e,end>0?0:Lb,B.s));E.push([B.e,end]);return{pts,len,edges:E,x:x1,z:z1}}
function cut(G,e,s0,s1){const r=s1<s0,a=Math.min(s0,s1),b=Math.max(s0,s1),o=along(G,e,a),l=[[o.x,o.z]];let acc=0;for(let k=G.p0[e];k<G.p0[e+1]-1;k++){acc+=Math.hypot(G.px[k+1]-G.px[k],G.pz[k+1]-G.pz[k]);if(acc>a&&acc<b)l.push([G.px[k+1],G.pz[k+1]])}const q=along(G,e,b);l.push([q.x,q.z]);return r?l.reverse():l}
/** how far along a polyline the nearest point to (x,z) is: {i,d,left,x,z} */
export function onRoute(R,x,z,from=0){const p=R.pts;let b=1e18,o={i:0,d:0,left:0,x:0,z:0};for(let k=Math.max(0,from-3);k<Math.min(p.length-1,from+60);k++){const[ax,az]=p[k],dx=p[k+1][0]-ax,dz=p[k+1][1]-az,l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)):0,qx=ax+dx*t,qz=az+dz*t,d=(qx-x)**2+(qz-z)**2;if(d<b){b=d;o.i=k;o.x=qx;o.z=qz}}o.d=Math.sqrt(b);let l=Math.hypot(p[o.i+1][0]-o.x,p[o.i+1][1]-o.z);for(let k=o.i+1;k<p.length-1;k++)l+=Math.hypot(p[k+1][0]-p[k][0],p[k+1][1]-p[k][1]);o.left=l;return o}
/** the next turn on a route: {dist, ang, name} */
export function nextTurn(R,o){const p=R.pts;let d=Math.hypot(p[o.i+1][0]-o.x,p[o.i+1][1]-o.z);for(let k=o.i+1;k<p.length-1&&d<900;k++){let j=k,L=0;const h0=Math.atan2(p[k][1]-p[k-1][1],p[k][0]-p[k-1][0]);while(j<p.length-1&&L<14){L+=Math.hypot(p[j+1][0]-p[j][0],p[j+1][1]-p[j][1]);j++}const h1=Math.atan2(p[j][1]-p[j-1][1],p[j][0]-p[j-1][0]);let a=h1-h0;while(a>Math.PI)a-=6.28318;while(a<-Math.PI)a+=6.28318;if(Math.abs(a)>.62)return{dist:d,ang:a,x:p[k][0],z:p[k][1]};d+=Math.hypot(p[k+1][0]-p[k][0],p[k+1][1]-p[k][1])}return{dist:d,ang:0}}
export{project};
