// Roads that dive under a junction. One description of the trench for everybody: the worker builds walls, roof and solids from it, the page cuts the ground open and dims the light.
import{project}from'./roads.js';
export const ROOF=1,RAIL=.92,SHO=.5,CAP=.3;   // roof thickness, height of the parapet, shoulder, thickness of a wall
const q={};
/** the other direction of the same road, when both go down side by side: {f, side} */
function twin(G,e){const h=G.hot[e],k0=G.p0[e],n=G.p0[e+1]-k0;let a=-1,b=-1;for(let k=0;k<n;k++)if(G.pd[h+k]){if(a<0)a=k;b=k}if(a<0)return null;const x=(G.px[k0+a]+G.px[k0+b])/2,z=(G.pz[k0+a]+G.pz[k0+b])/2;
  for(const f of G.cuts){if(f===e)continue;project(G,f,x,z,q);if(q.d<G.hw[e]+G.hw[f]+3.6){const X=q.x,Z=q.z;project(G,e,X,Z,q);return{f,side:q.u<0?-1:1}}}return null}
/** stations along a sunken road: x,z, distance s, depth h, terrain ty, floor y, normal to the right rx,rz, roofed on to the next one, and for both sides the distance of the wall w, its thickness c and whether it is shared o */
export function trench(G,T,e){const C=G.trenches||(G.trenches=new Map());if(C.has(e))return C.get(e);const k0=G.p0[e],k1=G.p0[e+1],h0=G.hot[e],hw=G.hw[e],tw=twin(G,e),P=[];let s=0,last=false;
  const put=(x,z,h,s,cov)=>P.push({x,z,h,s,cov});
  for(let k=k0;k<k1-1;k++){const ax=G.px[k],az=G.pz[k],dx=G.px[k+1]-ax,dz=G.pz[k+1]-az,l=Math.hypot(dx,dz),ha=G.ph[h0+k-k0],hb=G.ph[h0+k-k0+1];
    if(Math.min(ha,hb)<-.02){const n=Math.max(1,Math.ceil(l/9)),cov=G.pd[h0+k-k0]&G.pd[h0+k-k0+1];for(let m=0;m<n;m++)put(ax+dx*m/n,az+dz*m/n,ha+(hb-ha)*m/n,s+l*m/n,cov);last=true}
    else if(last){put(ax,az,ha,s,0);last=false}s+=l}
  if(last)put(G.px[k1-1],G.pz[k1-1],G.ph[h0+k1-1-k0],s,0);
  P.forEach((p,k)=>{const a=P[Math.max(0,k-1)],b=P[Math.min(P.length-1,k+1)];let dx=b.x-a.x,dz=b.z-a.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;p.dx=dx;p.dz=dz;p.rx=-dz;p.rz=dx;p.ty=T.h(p.x,p.z);p.y=p.ty+p.h;p.rail=RAIL*Math.min(1,Math.max(0,-p.h-.05)/.55);p.w=[hw+SHO,hw+SHO];p.c=[CAP,CAP];p.o=[0,0];
    if(tw){project(G,tw.f,p.x,p.z,q);const gap=q.d-hw-G.hw[tw.f],i=tw.side<0?0:1;if(gap<3.4&&q.h<-.05&&q.s>1&&q.s<G.len[tw.f]-1){const w=Math.max(.12,Math.min(SHO,gap/2-.15));p.w[i]=hw+w;p.c[i]=Math.max(.1,gap-2*w);p.o[i]=e<tw.f?1:2}}});
  P.twin=tw;C.set(e,P);return P}
/** does this spot lie over the floor or the walls of an open or roofed trench (m metres of margin) */
export function overTrench(G,x,z,m=.5){for(const e of G.cuts){const a=G.p0[e],b=G.p0[e+1]-1;if(Math.min(Math.hypot(G.px[a]-x,G.pz[a]-z),Math.hypot(G.px[b]-x,G.pz[b]-z))>G.len[e])continue;project(G,e,x,z,q);if(q.d<G.hw[e]+SHO+CAP+m&&q.h<-.05)return true}return false}
/** the places where roads go below ground: boxes of the roofed parts and the outline of the open ramps as quads [left a, right a, right b, left b] */
export function sites(G,T){const S=[];for(const e of G.cuts){const P=trench(G,T,e),c=P.findIndex(p=>p.cov);let d=c;while(P[d].cov)d++;const A=P[c],B=P[d],l=Math.hypot(B.x-A.x,B.z-A.z),box={x:(A.x+B.x)/2,z:(A.z+B.z)/2,dx:(B.x-A.x)/l,dz:(B.z-A.z)/l,hl:l/2,hw:Math.max(A.w[0],A.w[1])+.2,y:Math.max(A.ty,B.ty)-ROOF+.3,e};
    const Q=[],at=(p,i)=>{const w=p.w[i]+Math.min(.07,p.c[i]/2),g=i?1:-1;return[p.x+p.rx*w*g,p.z+p.rz*w*g]};
    for(const[a,b]of[[0,c],[d,P.length-1]]){let i=a;while(i<b){let j=i+1;const ok=m=>{const p=P[i],r=P[m];for(let k=i+1;k<m;k++){const t=(P[k].s-p.s)/(r.s-p.s);for(const s of[0,1]){const u=at(p,s),v=at(r,s),w=at(P[k],s);if(Math.hypot(u[0]+(v[0]-u[0])*t-w[0],u[1]+(v[1]-u[1])*t-w[1])>.06)return false}}return true};while(j<b&&ok(j+1))j++;
        // the cut reaches a hand's breadth under the edge of the roof
        const p=P[i],r=P[j],x0=i===d?-.07:0,x1=j===c?.07:0,m=(v,p,x)=>[v[0]+p.dx*x,v[1]+p.dz*x];Q.push([...m(at(p,0),p,x0),...m(at(p,1),p,x0),...m(at(r,1),r,x1),...m(at(r,0),r,x1)]);i=j}}
    let s=S.find(s=>Math.hypot(s.x-box.x,s.z-box.z)<70);if(!s)S.push(s={x:box.x,z:box.z,box:[],quads:[],E:[]});s.box.push(box);s.quads.push(...Q);s.E.push(e)}
  for(const s of S){let r=0;for(const k of s.quads)for(let i=0;i<8;i+=2)r=Math.max(r,Math.abs(k[i]-s.x),Math.abs(k[i+1]-s.z));s.r=r+1}return S}
