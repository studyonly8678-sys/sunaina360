// Turns one 512 m map cell into geometry: ground paint, buildings, bridges, coast, plants, street furniture.
import{CELL,decodeCell}from'./codec.js';
import{L,SIZE,TV}from'./layers.js';
import{Buf,rng,hash,area,rev,wall,flat,rect,prism,box,cyl,lathe,dome,inset,inside,frame}from'./geom.js';
import{prepRoads,paintFlags,along,project,humps}from'./roads.js';
import{trench,overTrench,ROOF,RAIL,CAP}from'./cuts.js';
import earcut from'../vendor/earcut.js';
import{REPLACED}from'./landmarks.js';
import{edit,CLEAR,MANGROVE}from'./landmarks2.js';
import{AREAS,areaAt}from'./areas.js';
import{KINDS,BOARD,BIG,boardOf,PORCH,porch}from'./kinds.js';

let G,T,TXT,PL=null,TRK=[],TS=[],green=()=>0;const cache=new Map();
export function setup(o){G=o.G;T=o.T;TXT=o.cells;PL=o.places||null;prepRoads(G,TXT);if(o.green)green=o.green;TRK=(o.track||[]).flat();TS=[0];for(let k=0;k<TRK.length;k+=2){const m=(k+2)%TRK.length;TS.push(TS[k/2]+Math.hypot(TRK[m]-TRK[k],TRK[m+1]-TRK[k+1]))}}
const trackDist=(x,z)=>{let d=1e9;for(let k=0;k<TRK.length;k+=2){const m=(k+2)%TRK.length,ax=TRK[k],az=TRK[k+1],dx=TRK[m]-ax,dz=TRK[m+1]-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));d=Math.min(d,Math.hypot(ax+dx*t-x,az+dz*t-z))}return d};
const race=(ox,oz,m=60)=>{for(let k=0;k<TRK.length;k+=2)if(TRK[k]>ox-m&&TRK[k]<ox+CELL+m&&TRK[k+1]>oz-m&&TRK[k+1]<oz+CELL+m)return true;return false};
export function cell(i,j){const k=i+','+j;let c=cache.get(k);if(c===undefined){const s=TXT.get(k);c=s?tidy(places(decodeCell(s))):null;
  cache.set(k,c);if(cache.size>500)cache.delete(cache.keys().next().value)}return c}
/** give every building the real places that stand in it */
function places(c){const r=PL&&PL.cell.get(c.i+','+c.j);if(!r)return c;for(let m=r[0];m<r[1];m++){const b=c.bld[PL.b[m]];if(!b)continue;const t=PL.ty[m];if(t<2)(b.sh||(b.sh=[])).push(m);else if(t===2)b.in=(b.in||0)+1;else if(t===3&&b.big===undefined)b.big=m}c.bld.forEach((b,i)=>b.bi=i);return c}
/** the shops of one building, wall by wall: {wall:[{u:start from the left end as seen from the street,w,id,k,row}]} */
function doorsOf(b,ox,oz){const p=b.p,n=p.length,W={};for(const id of b.sh){const x=PL.x[id]-ox,z=PL.z[id]-oz;let q=null;for(let k=0;k<n;k+=2){const m=(k+2)%n,dx=p[m]-p[k],dz=p[m+1]-p[k+1],l=Math.hypot(dx,dz);if(l<2)continue;const t=Math.max(0,Math.min(1,((x-p[k])*dx+(z-p[k+1])*dz)/(l*l))),d=Math.hypot(p[k]+dx*t-x,p[k+1]+dz*t-z)+(t*l<1||t*l>l-1?.4:0);if(!q||d<q.d)q={d,k,l,u:l-t*l}}if(!q)continue;
    const w=Math.min(PL.w[id],q.l);(W[q.k]||(W[q.k]=[])).push({u:Math.max(0,Math.min(q.l-w,q.u-w/2)),w,id,k:PL.k[id],row:PL.ty[id]===1?PL.row[id]:0})}
  for(const k in W){W[k].sort((a,b)=>a.row-b.row||a.u-b.u);let e=0;for(const q of W[k])if(!q.row){if(q.u<e){const o=e-q.u;q.u=e;q.w=Math.max(1.6,q.w-o)}e=q.u+q.w}}return W}
function tidy(c){const ox=c.i*CELL,oz=c.j*CELL,R=REPLACED.filter(r=>r[0]>ox-r[2]&&r[0]<ox+CELL+r[2]&&r[1]>oz-r[2]&&r[1]<oz+CELL+r[2]);const near=TRK.length&&(race(ox,oz)||inside(TRK,ox+256,oz+256));c.bld=c.bld.filter(b=>b.t!==15&&!(near&&(b.t<8&&b.t!==6)&&(inside(TRK,ox+b.x,oz+b.z)||trackDist(ox+b.x,oz+b.z)<55))&&!(near&&trackDist(ox+b.x,oz+b.z)<14)&&!R.some(r=>Math.hypot(ox+b.x-r[0],oz+b.z-r[1])<r[2]));for(const b of c.bld){if(area(b.p)<0)b.p=rev(b.p);/* the covered main stand of the national stadium is mapped as a roof */if(b.t===12&&Math.hypot(ox+b.x+674,oz+b.z-223)<20){b.t=17;b.roofed=1;b.h=16}}
  edit(c,ox,oz);
  // out in the desert the small footprints are huts, stores and pump houses: one low floor, not a villa
  let n=0,A=0;for(const b of c.bld)if(b.t===0||b.t===7){n++;A+=Math.abs(area(b.p))}if(n&&n<130&&A/n<112)for(const b of c.bld)if(b.t===0){const a=Math.abs(area(b.p)),q=hash(Math.round((ox+b.x)*4),Math.round((oz+b.z)*4),5)&255;if(a<130){b.t=7;b.h=2.7+q/255*.9}else if(b.h>5)b.h=a<260?3.6:Math.min(b.h,7.4)}return c}
const inPoly=(rs,x,z)=>{if(!inside(rs[0].p,x,z))return false;for(let k=1;k<rs.length;k++)if(inside(rs[k].p,x,z))return false;return true};
export const isLand=(c,x,z)=>{if(!c)return false;if(c.all)return true;for(const l of c.land)if(inPoly(l,x,z))return true;return false};

// ------------------------------------------------------------------ ground paint
function tris(rs,V,X,put){const co=[],ho=[];rs.forEach((r,k)=>{if(k)ho.push(co.length/2);for(const v of r.p)co.push(v)});const ix=earcut(co,ho.length?ho:null,2),n=V.n;
  for(let k=0;k<co.length;k+=2){put(co[k],co[k+1]);V.n++}
  for(let k=0;k<ix.length;k+=3){const a=ix[k],b=ix[k+1],c=ix[k+2],w=(co[b*2]-co[a*2])*(co[c*2+1]-co[a*2+1])-(co[c*2]-co[a*2])*(co[b*2+1]-co[a*2+1]);if(w>0)X.push(n+a,n+b,n+c);else X.push(n+a,n+c,n+b)}}
export function paint(i,j){
  const c=cell(i,j),ox=i*CELL,oz=j*CELL,o={},tr=[];
  if(c){
    if(c.all){o.land=new Float32Array([0,0,CELL,0,CELL,CELL,0,CELL]);o.landX=new Uint16Array([0,1,2,0,2,3])}
    else if(c.land.length){const V=[],X=[];V.n=0;for(const l of c.land)tris(l,V,X,(x,z)=>V.push(x,z));o.land=new Float32Array(V);o.landX=new Uint32Array(X)}
    if(c.use.length){const V=[],X=[];V.n=0;for(const u of c.use){const f=frame(u.r[0].p),s=hash(f.cx*4,f.cz*4)%1000/1000;tris(u.r,V,X,(x,z)=>{const dx=x-f.cx,dz=z-f.cz;V.push(x,z,dx*f.ux+dz*f.uz,-dx*f.uz+dz*f.ux,f.hu,f.hv,u.t,s)})}
      o.use=new Float32Array(V);o.useX=new Uint32Array(X)}
  }
  const S=[];for(const e of G.near(ox+CELL/2,oz+CELL/2,CELL/2)){
    let s=0;const h0=G.hot[e],fl=paintFlags(G,e),kc=G.cls[e]*10+Math.round(G.side[e]*2)/2;
    for(let k=G.p0[e];k<G.p0[e+1]-1;k++){const ax=G.px[k],az=G.pz[k],dx=G.px[k+1]-ax,dz=G.pz[k+1]-az,l=Math.hypot(dx,dz),n=Math.ceil(l/90);
      if(!(h0>=0&&(G.ph[h0+k-G.p0[e]]>.35&&G.ph[h0+k+1-G.p0[e]]>.35||Math.min(G.ph[h0+k-G.p0[e]],G.ph[h0+k+1-G.p0[e]])<-.02)))for(let m=0;m<n;m++){const t0=m/n,t1=(m+1)/n,mx=ax+dx*(t0+t1)/2-ox,mz=az+dz*(t0+t1)/2-oz;
        if(mx>=0&&mx<CELL&&mz>=0&&mz<CELL)S.push(ax+dx*t0-ox,az+dz*t0-oz,ax+dx*t1-ox,az+dz*t1-oz,G.hw[e],G.med[e],s+l*t0,G.len[e],G.trimA[e],G.trimB[e],kc,fl)}
      s+=l}}
  if(race(ox,oz,40))for(let k=0;k<TRK.length;k+=2){const m=(k+2)%TRK.length,ax=TRK[k],az=TRK[k+1],bx=TRK[m],bz=TRK[m+1],mx=(ax+bx)/2-ox,mz=(az+bz)/2-oz;if(mx>=0&&mx<CELL&&mz>=0&&mz<CELL)S.push(ax-ox,az-oz,bx-ox,bz-oz,7,0,TS[k/2],TS[TRK.length/2],0,0,84.5,256+128)}
  if(S.length)o.road=new Float32Array(S);
  for(const k in o)tr.push(o[k].buffer);return[o,tr]}

// ------------------------------------------------------------------ helpers around a cell
function roadHash(i,j,pad=40){ // short road segments near a cell, for "what does this wall face"
  const ox=i*CELL,oz=j*CELL,H=new Map(),A=[];
  for(const e of G.near(ox+CELL/2,oz+CELL/2,CELL/2+pad)){if(G.cls[e]>=10)continue;for(let k=G.p0[e];k<G.p0[e+1]-1;k++){const ax=G.px[k]-ox,az=G.pz[k]-oz,bx=G.px[k+1]-ox,bz=G.pz[k+1]-oz;
    if(Math.max(ax,bx)<-pad||Math.min(ax,bx)>CELL+pad||Math.max(az,bz)<-pad||Math.min(az,bz)>CELL+pad)continue;
    const n=A.length/7;A.push(ax,az,bx,bz,G.hw[e],G.cls[e],e);const l=Math.hypot(bx-ax,bz-az),m=Math.ceil(l/16)+1;let last=-1;
    for(let q=0;q<=m;q++){const kx=Math.floor((ax+(bx-ax)*q/m+64)/32),kz=Math.floor((az+(bz-az)*q/m+64)/32),key=kx*64+kz;if(key===last)continue;last=key;let a=H.get(key);if(!a)H.set(key,a=[]);if(a[a.length-1]!==n)a.push(n)}}}
  return{A,near(x,z,r,cb){const x0=Math.floor((x-r+64)/32),x1=Math.floor((x+r+64)/32),z0=Math.floor((z-r+64)/32),z1=Math.floor((z+r+64)/32);for(let a=x0;a<=x1;a++)for(let b=z0;b<=z1;b++){const l=H.get(a*64+b);if(l)for(const n of l){const o=n*7,ax=A[o],az=A[o+1],dx=A[o+2]-ax,dz=A[o+3]-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),qx=ax+dx*t-x,qz=az+dz*t-z;cb(Math.hypot(qx,qz),qx,qz,A[o+4],A[o+5],A[o+6],dx,dz)}}}}}
const OW=268,OP=12;           // occupancy raster: 2 m squares with a 12 m margin; bits 1 building, 2 carriageway, 4 pavement
function occupancy(i,j,c){
  const O=new Uint8Array(OW*OW),ox=i*CELL,oz=j*CELL,at=v=>Math.floor((v+OP)/2);
  const fill=(p,bit)=>{let z0=1e9,z1=-1e9;for(let k=1;k<p.length;k+=2){z0=Math.min(z0,p[k]);z1=Math.max(z1,p[k])}
    for(let r=Math.max(0,at(z0));r<=Math.min(OW-1,at(z1));r++){const z=r*2-OP+1,xs=[];for(let a=0,n=p.length,b=n-2;a<n;b=a,a+=2)if((p[a+1]>z)!==(p[b+1]>z))xs.push((p[b]-p[a])*(z-p[a+1])/(p[b+1]-p[a+1])+p[a]);
      xs.sort((a,b)=>a-b);for(let q=0;q+1<xs.length;q+=2)for(let w=Math.max(0,at(xs[q]));w<=Math.min(OW-1,at(xs[q+1]));w++)O[r*OW+w]|=bit}};
  const line=(ax,az,bx,bz,r,bit)=>{const x0=Math.max(0,at(Math.min(ax,bx)-r)),x1=Math.min(OW-1,at(Math.max(ax,bx)+r)),z0=Math.max(0,at(Math.min(az,bz)-r)),z1=Math.min(OW-1,at(Math.max(az,bz)+r)),dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1;
    for(let b=z0;b<=z1;b++)for(let a=x0;a<=x1;a++){const x=a*2-OP+1,z=b*2-OP+1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2)),qx=ax+dx*t-x,qz=az+dz*t-z;if(qx*qx+qz*qz<r*r)O[b*OW+a]|=bit}};
  if(c)for(const b of c.bld){if(b.t===12)continue;fill(b.p,1);const p=b.p;for(let a=0;a<p.length;a+=2){const q=(a+2)%p.length;line(p[a],p[a+1],p[q],p[q+1],1.3,1)}}
  for(const e of G.near(ox+CELL/2,oz+CELL/2,CELL/2+OP)){if(G.hot[e]>=0&&G.ph[G.hot[e]]>2&&G.ph[G.hot[e]+1]>2)continue;for(let k=G.p0[e];k<G.p0[e+1]-1;k++){const a=[G.px[k]-ox,G.pz[k]-oz,G.px[k+1]-ox,G.pz[k+1]-oz];line(...a,G.hw[e]+G.side[e]+.7,4);line(...a,G.hw[e]+.7,2)}}
  return{O,get(x,z){const a=at(x),b=at(z);return a<0||b<0||a>=OW||b>=OW?0:O[b*OW+a]},mark(x,z,bit){const a=at(x),b=at(z);if(a>=0&&b>=0&&a<OW&&b<OW)O[b*OW+a]|=bit}}}

// ------------------------------------------------------------------ buildings
const pick=(a,r)=>a[Math.floor(r()*a.length)];
const STY={0:{U:['vU0','vU1','vU2'],G:['vG0','vG1'],S:'vS',fh:3.4,hg:3.7,par:.9,tint:'villa'},1:{U:['aU0','aU1','aU2'],G:['aG'],S:'aS',fh:3.3,hg:4.1,par:1,tint:'apt'},2:{U:['rU0','rU1'],G:['lob'],S:'lob',fh:3.3,hg:5,par:1.2,tint:'tower'},
 3:{U:['gA','gB','gC'],G:['lob'],S:'lob',fh:3.8,hg:5,par:1.6,tint:'tower'},4:{U:['aU0','aU2','vU1'],G:['s0'],S:'aS',fh:3.4,hg:4.2,par:.9,tint:'shop'},5:{U:['oU0','oU1'],G:['oG0'],S:'oG0',fh:3.4,hg:3.6,par:.8,tint:'old'},
 6:{U:['ind'],G:['indG'],S:'ind',fh:6,hg:5,par:.5,tint:'ind',roof:'roofm'},7:{U:['plain'],G:['plain'],S:'plain',fh:3,hg:9,par:0,tint:'ind',roof:'roofm'},8:{U:['msq'],G:['msqG'],S:'msqG',fh:6,hg:5,par:1,tint:'pub'},9:{U:['sch'],G:['sch'],S:'sch',fh:3.5,hg:7,par:.9,tint:'pub'},
 10:{U:['hos'],G:['hos'],S:'hos',fh:3.5,hg:7,par:1,tint:'pub'},11:{U:['mall'],G:['lob'],S:'mall',fh:8,hg:5,par:1.2,tint:'pub'},14:{U:['hot'],G:['lob'],S:'lob',fh:3.3,hg:5,par:1.2,tint:'tower'},16:{U:['mesh'],G:['mesh'],S:'mesh',fh:4,hg:9,par:0,tint:'ind',roof:'mesh'},17:{U:['seat'],G:['seat'],S:'plain',fh:4,hg:4,par:0,tint:'pub',roof:'seat'}};
// where the wall painter hangs air conditioners: texture position in metres
const ACS={[L.vU0]:[[3.55,4.4]],[L.vS]:[[6.75,2.6]],[L.aU0]:[[2.45,.55],[6.45,.55],[2.45,3.85],[6.45,3.85]],[L.aS]:[[4.6,2.7]]};
function acs(B,ax,az,bx,bz,len,y0,y1,u0,u1,v1,l,s,top){const A=ACS[l],q=SIZE_[l];if(!A||len<3)return;const nx=(bz-az)/len,nz=-(bx-ax)/len,ex=nz,ez=-nx,ku=len/(u1-u0)/q[0],kv=(y1-y0)/v1/q[1];let c=0;
  for(const[tx,ty]of A)for(let i=Math.floor(u0);i<u1;i++)for(let j=0;j<v1;j++){const u=(tx+i*q[0]-u0*q[0])*ku,y=y0+(ty+j*q[1])*kv,w=.86*ku,h=.58*kv;if(u<.1||u+w>len-.1||y+h>y1-.1||y>top||c++>26)continue;
    const P=(a,o)=>[bx+ex*a+nx*o,bz+ez*a+nz*o],a=P(u,.34),b=P(u+w,.34),a0=P(u,.02),b0=P(u+w,.02);
    wall(B,...b,...a,y,y+h,0,1,0,1,L.acf,0,s,1);wall(B,...a,...a0,y,y+h,0,.3,0,.2,L.crown,30,s,1,.8);wall(B,...b0,...b,y,y+h,0,.3,0,.2,L.crown,30,s,1,.8);
    const i4=B.v(...lift(a0,y+h),0,1,0,0,0,L.crown,30,s,1);B.v(...lift(b0,y+h),0,1,0,.3,0,L.crown,30,s,1);B.v(...lift(b,y+h),0,1,0,.3,.1,L.crown,30,s,1);B.v(...lift(a,y+h),0,1,0,0,.1,L.crown,30,s,1);B.quad(i4,i4+3,i4+2,i4+1);
    const i5=B.v(...lift(a0,y),0,-1,0,0,0,L.crown,31,s,1,.5);B.v(...lift(b0,y),0,-1,0,.3,0,L.crown,31,s,1,.5);B.v(...lift(b,y),0,-1,0,.3,.1,L.crown,31,s,1,.6);B.v(...lift(a,y),0,-1,0,0,.1,L.crown,31,s,1,.6);B.quad(i5,i5+1,i5+2,i5+3)}}
const lift=(p,y)=>[p[0],y,p[1]];
/** how wide one bay of a shop is against its picture of 4 m, packed beside the number of the interior or into the height of the picture (facade.js) */
const bayK=m=>Math.max(1,Math.min(17,Math.round((m/4-.5)*10)));
/** a shop front on the street: pillars, deep glass, frames, an empty board (signs.js writes the real name on it) and sometimes an awning. (lx,lz) is its left end as seen from the street.
 *  o: {ins: picture behind the glass, or shut: a bay of the shutter pictures; col: colour of the board, undefined for none; veil: a film on the glass} */
function shopfront(B,lx,lz,ex,ez,nx,nz,w,ymin,yb,hg,o,s,tint){
  const col=o.col,yo=yb+Math.min(2.86,hg-(col===undefined?.4:1.06)),top=yb+hg,g=w<3?.1:.15,D=-.24,P=(u,o)=>[lx+ex*u+nx*o,lz+ez*u+nz*o],F=(u0,u1,o,y0,y1,l,t,f,U0,U1,V0,V1,a0=1,a1=1)=>wall(B,...P(u1,o),...P(u0,o),y0,y1,U0,U1,V0,V1,l,t,s,f,a0,a1);
  const side=(u,o0,o1,y0,y1,right,l,t,ao=.7)=>right?wall(B,...P(u,o0),...P(u,o1),y0,y1,0,.1,0,(y1-y0)/4,l,t,s,1,ao,ao):wall(B,...P(u,o1),...P(u,o0),y0,y1,0,.1,0,(y1-y0)/4,l,t,s,1,ao,ao);
  const lid=(u0,u1,o0,o1,y,up,l,t,ao=1,y2=y)=>{const a=P(u0,o0),b=P(u1,o0),c=P(u1,o1),d=P(u0,o1),k=up?1:-1,q=Math.hypot(o1-o0,y2-y)||1,ny=(o1-o0)/q*k,h=(y-y2)/q*k,W=(u1-u0)/2,V=(o1-o0)/2,i=B.v(a[0],y,a[1],nx*h,ny,nz*h,0,0,l,t,s,1,ao);B.v(b[0],y,b[1],nx*h,ny,nz*h,W,0,l,t,s,1,ao);B.v(c[0],y2,c[1],nx*h,ny,nz*h,W,V,l,t,s,1,ao);B.v(d[0],y2,d[1],nx*h,ny,nz*h,0,V,l,t,s,1,ao);if(up)B.quad(i,i+3,i+2,i+1);else B.quad(i,i+1,i+2,i+3)};
  F(0,g,0,ymin,top,L.plain,tint,1,0,g/4,0,hg/4,.6);F(w-g,w,0,ymin,top,L.plain,tint,1,0,g/4,0,hg/4,.6);F(g,w-g,0,yo,top,L.plain,tint,1,0,w/4,0,(top-yo)/4);F(g,w-g,0,ymin,yb+.12,L.concrete,31,1,0,w/4,0,.06,.5);
  side(g,D,0,yb+.12,yo,true,L.plain,tint);side(w-g,D,0,yb+.12,yo,false,L.plain,tint);lid(g,w-g,D,0,yb+.12,true,L.concrete,31,.8);lid(g,w-g,D,0,yo,false,L.plain,tint,.45);
  if(o.shut!==undefined){const l=L.s5+Math.floor(o.shut/3),m=o.shut%3*4;F(g,w-g,D,yb+.12,yo,l,tint,1,(m+.13)/12,(m+3.87)/12,.12/4.2,2.86/4.2,.8)}
  else{const nr=Math.max(1,Math.round(w/4.6)),np=Math.max(3,Math.round(w/1.55)|1);F(g,w-g,D,yb+.12,yo,L.plain,o.ins+14*bayK(w/nr),5,nr*4-g/w*4,g/w*4,.12,yo-yb,.8);
    const m=s%3===0?31:s%3===1?17:29,b=.055,z0=D+.01,z1=D+.075,X=[g];for(let k=1;k<np;k++)X.push(g+(w-2*g-b)*(k+(np>3?0:k===1?.04:-.04))/np);X.push(w-g-b);for(const u of X){F(u,u+b,z1,yb+.12,yo,L.crown,m,1,0,.05,0,.7);side(u,z0,z1,yb+.12,yo,false,L.crown,m);side(u+b,z0,z1,yb+.12,yo,true,L.crown,m)}
    F(g,w-g,z1-.01,yb+.12,yb+.24,L.crown,m,1,0,w/4,0,.03);F(g,w-g,z1-.01,yo-.09,yo,L.crown,m,1,0,w/4,0,.03,.6,.6);for(const u of[w*.5-.13,w*.5+.09])F(u,u+.04,z1+.03,yb+1,yb+1.5,L.crown,30,1,0,.02,0,.1);F(w*.5-.02,w*.5+.02,z1,yb+.24,yo,L.crown,m,1,0,.02,0,.7);
    if(o.veil!==undefined)F(g,w-g,D+.02,yb+.3,yb+Math.min(2.2,yo-yb-.3),L.crown,o.veil,1,0,w/4,0,.45)}
  if(col===undefined)return null;
  const sy=yo+.1,st=Math.min(sy+1.02,top-.03);board(B,lx,lz,ex,ez,nx,nz,w,sy,st,col,s);
  const i=B.v(...lift(P(.3,.04),sy-.005),nx*.3,-.95,nz*.3,0,0,L.crown,0,s,7);B.v(...lift(P(w-.3,.04),sy-.005),nx*.3,-.95,nz*.3,1,0,L.crown,0,s,7);B.v(...lift(P(w-.3,.11),sy-.005),nx*.3,-.95,nz*.3,1,1,L.crown,0,s,7);B.v(...lift(P(.3,.11),sy-.005),nx*.3,-.95,nz*.3,0,1,L.crown,0,s,7);B.quad(i,i+1,i+2,i+3);
  if(hash(s,o.ins|0,5)%5<2&&hg>3.8&&w<7.5){const c=[32,33,34,38,39,36][hash(s,o.ins|0,6)%6],y0=yo+.06,y1=yo-.42;lid(.08,w-.08,.02,1.3,y0,true,L.awn,c,1,y1);lid(.08,w-.08,.02,1.3,y0-.03,false,L.awn,c,.6,y1-.03);F(.08,w-.08,1.3,y1-.24,y1,L.awn,c,1,0,(w-.16)/2,0,.12);wall(B,...P(.08,1.29),...P(w-.08,1.29),y1-.24,y1,0,(w-.16)/2,0,.12,L.awn,c,s,1,.7,.7)}
  return[sy,st]}
/** the box of a sign: an empty coloured board in front of a wall */
function board(B,lx,lz,ex,ez,nx,nz,w,y0,y1,col,s,o=.15){const P=(u,o)=>[lx+ex*u+nx*o,lz+ez*u+nz*o],e=Math.min(.05,w*.02);wall(B,...P(w-e,o),...P(e,o),y0,y1,0,1,0,1,L.crown,col,s,6);wall(B,...P(e,o),...P(e,0),y0,y1,0,.1,0,.25,L.crown,31,s,1,.9);wall(B,...P(w-e,0),...P(w-e,o),y0,y1,0,.1,0,.25,L.crown,31,s,1,.9);
  for(const up of[1,-1]){const y=up>0?y1:y0,a=P(e,0),b=P(w-e,0),c=P(w-e,o),d=P(e,o),i=B.v(a[0],y,a[1],0,up,0,0,0,L.crown,31,s,1,up>0?1:.6);B.v(b[0],y,b[1],0,up,0,w/4,0,L.crown,31,s,1,up>0?1:.6);B.v(c[0],y,c[1],0,up,0,w/4,.04,L.crown,31,s,1,up>0?1:.6);B.v(d[0],y,d[1],0,up,0,0,.04,L.crown,31,s,1,up>0?1:.6);if(up>0)B.quad(i,i+3,i+2,i+1);else B.quad(i,i+1,i+2,i+3)}}
/** the same on a slow device: one picture and the board */
function shopflat(B,lx,lz,ex,ez,nx,nz,w,ymin,yb,hg,o,s,tint){const P=(u,o)=>[lx+ex*u+nx*o,lz+ez*u+nz*o],q=o.shut!==undefined?[L.s5+Math.floor(o.shut/3),o.shut%3]:[L.s0+Math.floor(o.ins/3),o.ins%3],n=o.shut===undefined?Math.max(1,Math.round(w/4.6)):1,K=o.shut===undefined?bayK(w/n):0;
  for(let k=0;k<n;k++)wall(B,...P(w*(k+1)/n,0),...P(w*k/n,0),ymin,yb+hg,q[1]/3,(q[1]+1)/3,K,K+1,q[0],tint,s,0,.6,1);if(o.col===undefined)return null;const k=hg/4.2,sy=yb+2.96*k,st=yb+Math.min(3.98*k,hg-.03);board(B,lx,lz,ex,ez,nx,nz,w,sy,st,o.col,s,.1);return[sy,st]}
/** the ground floor of a wall on the street: the real shops where the map knows them, shutters without a name or plain wall between them */
function groundFloor(B,ax,az,bx,bz,len,nx,nz,ymin,yb,hg,tint,s,s0,k,list,bays,gl,ctx,bi){const at=u=>[bx+nz*u,bz-nx*u],deep=ctx.hi&&hg>3.3,put=deep?shopfront:shopflat;let u=0,c=0;
  const gap=(u0,u1)=>{const g=u1-u0;if(g<.05)return;if(bays&&g>2.2){const n=Math.max(1,Math.round(g/4)),w=g/n;for(let q=0;q<n;q++){const e=hash(s0,k,++c)%12,[x,z]=at(u0+q*w);put(B,x,z,nz,-nx,nx,nz,w,ymin,yb,hg,{shut:e<7?e%3:e<10?3+e%3:e===10?6:8},hash(s0,k,c+40)&255,tint)}return}
    const a=at(u1),b=at(u0),q=SIZE_[gl]||[4,4];if(g>3.6){const n=Math.max(1,Math.round(g/q[0]*2))/2;wall(B,...a,...b,ymin,yb+hg,0,n,0,1,gl,tint,s,0,.55,1)}else wall(B,...a,...b,ymin,yb+hg,0,g/4,0,hg/4,L.plain,tint,s,0,.55,1)};
  for(const q of list){if(q.row)continue;gap(u,q.u);const[x,z]=at(q.u),K=KINDS[q.k],sd=hash(s0,q.id,3)&255,bo=boardOf(q.k,sd),lad=q.k===34,y=put(B,x,z,nz,-nx,nx,nz,q.w,ymin,yb,hg,{ins:K.ins,col:BOARD[bo][0],veil:lad?[43,40,42][sd%3]:undefined},sd,tint);
    ctx.shops.push(x+nz*q.w/2,z-nx*q.w/2,nx,nz,q.k,sd,q.w,yb,q.id,bi);if(y)ctx.signs.push(x+nz*q.w/2+nx*(deep?.15:.1),z-nx*q.w/2+nz*(deep?.15:.1),nx,nz,q.w-.1,y[0],y[1],q.id,bo,sd);u=q.u+q.w}
  gap(u,len)}
/** satellite dish on a pole, looking south-west like every dish in Bahrain */
function dish(B,x,z,y,r,s){const f=[-.70,.62,.36],q=Math.hypot(...f);f[0]/=q;f[1]/=q;f[2]/=q;const h=Math.hypot(f[0],f[2]),a=[-f[2]/h,0,f[0]/h],b=[f[1]*a[2]-f[2]*a[1],f[2]*a[0]-f[0]*a[2],f[0]*a[1]-f[1]*a[0]],cy=y+r+.35,n=10;cyl(B,x,z,y,cy,.045,.045,5,L.crown,31,s,1,false);
  for(const g of[1,-1]){const c=B.v(x-f[0]*.16,cy-f[1]*.16,z-f[2]*.16,f[0]*g,f[1]*g,f[2]*g,.5,.5,L.crown,30,s,1);for(let k=0;k<=n;k++){const t=k/n*6.2832,p=Math.cos(t)*r,w=Math.sin(t)*r;B.v(x+a[0]*p+b[0]*w,cy+a[1]*p+b[1]*w,z+a[2]*p+b[2]*w,f[0]*g*.8+a[0]*-p/r*g*.5,f[1]*g*.8+(a[1]*-p-b[1]*w)/r*g*.5,f[2]*g*.8+(a[2]*-p-b[2]*w)/r*g*.5,p*.25,w*.25,L.crown,30,s,1)}for(let k=0;k<n;k++)if(g>0)B.tri(c,c+k+1,c+k+2);else B.tri(c,c+k+2,c+k+1)}
  box(B,x+f[0]*r*.75,z+f[2]*r*.75,1,0,.05,.05,cy+f[1]*r*.75-.05,cy+f[1]*r*.75+.05,L.crown,31,s,1)}

function upper(B,ax,az,bx,bz,len,y0,y1,l,fh,t,s,ao=1,ac=0){ // window grid from y0 to y1 with whole bays and floors
  const q=SIZE_[l],fm=Math.max(1,Math.round(q[1]/fh)),nf=Math.max(1,Math.round((y1-y0)/fh)),half=q[0]>=8?2:1,n=Math.max(1,Math.round(len/q[0]*half))/half,u0=(s%4)/half;
  if(len<1.6)wall(B,ax,az,bx,bz,y0,y1,0,len/4,0,(y1-y0)/4,L.plain,t,s,0,ao,1);else{wall(B,ax,az,bx,bz,y0,y1,u0,u0+n,0,nf/fm,l,t,s,0,ao,1);if(ac)acs(B,ax,az,bx,bz,len,y0,y1,u0,u0+n,nf/fm,l,s,ac)}}
const SIZE_=[];for(const n in L)SIZE_[L[n]]=SIZE[n]||[4,4];const DOORX=[];DOORX[L.vG0]=2.15;DOORX[L.vG1]=6.37;DOORX[L.oG0]=3;DOORX[L.aG]=4;

function tank(B,x,z,y,r,s){cyl(B,x,z,y+.5,y+1.7,.62,.62,7,L.tank,0,s,1);box(B,x,z,1,0,.55,.55,y,y+.5,L.concrete,20,s,1)}
function balcony(B,x,z,ux,uz,nx,nz,y,w,d,t,s){ // parapet balcony hanging on a wall
  const p=[x-ux*w,z-uz*w,x-ux*w+nx*d,z-uz*w+nz*d,x+ux*w+nx*d,z+uz*w+nz*d,x+ux*w,z+uz*w],P=area(p)>0?p:rev(p),n=8,k0=area(p)>0?0:1;
  for(let k=0;k<n;k+=2){const m=(k+2)%n,a=[P[k],P[k+1]],b=[P[m],P[m+1]];const mx=(a[0]+b[0])/2-x,mz=(a[1]+b[1])/2-z;if(mx*nx+mz*nz<.05)continue;const l=Math.hypot(b[0]-a[0],b[1]-a[1]);wall(B,...a,...b,y-.18,y+1,0,l/4,0,.3,L.rail,t,s,1);wall(B,...b,...a,y,y+1,0,l/4,0,.3,L.rail,t,s,1,.6)}
  flat(B,P,y,L.plain,t,s,1,true,.7);flat(B,P,y-.18,L.plain,t,s,1,false,.6)}

export function building(B,b,ox,oz,lod,ctx){ // lod 0 near, 1 far
  const t=b.t;if(t===15)return;
  const p=b.p,n=p.length,s0=hash(Math.round((ox+b.x)*4),Math.round((oz+b.z)*4),9),r=rng(s0),s=s0&255,yb=T.h(ox+b.x,oz+b.z);let ymin=yb;
  for(let k=0;k<n;k+=2)ymin=Math.min(ymin,T.h(ox+p[k],oz+p[k+1]));ymin-=.25;
  const A=area(p),h=Math.max(2.4,b.h),near=lod===0;
  if(t===12){ // open canopy on posts
    const y=yb+h;prism(B,p,y-.45,y,L.crown,L.roofm,s%3?0:9,s,1,near);if(near){const q=inset(p,.7);for(let k=0;k<n;k+=2)if(n<=12||k%4===0)box(B,q[k],q[k+1],1,0,.16,.16,yb-.3,y-.45,L.concrete,0,s,1,false,-1)}return}
  if(t===13){const R=Math.sqrt(A/Math.PI);cyl(B,b.x,b.z,ymin,yb+h,R,R,near?20:10,L.tank,0,s,1,false);lathe(B,b.x,b.z,[[R,yb+h],[R*.6,yb+h+R*.09],[.05,yb+h+R*.13]],near?20:10,L.tank,0,s,1);return}
  if(t===17&&TRK.length&&trackDist(ox+b.x,oz+b.z)<190&&stands(B,p,ox,oz,yb,ymin,Math.max(5.5,Math.min(h,15)),lod===0,s,A))return;
  if(t===17&&bowl(B,p,ox,oz,yb,ymin,lod===0,s,A,b.roofed))return;
  const st=STY[t]||STY[0],lk=t<2?lookOf(ox+b.x,oz+b.z):null,rb=lk&&lk.u&&r()<lk.u?rng(hash(Math.floor((ox+b.x)/270)*7+lk.i,Math.floor((oz+b.z)/270),21)):r,tint=pick(lk&&lk.t&&(t===0||lk.a)?lk.t:TV[st.tint],rb),U=L[pick(st.U,rb)],top=yb+h,roof=L[st.roof||'roof'],rt=s%3===0?14:s%3===1?9:0;
  const hg=h<st.hg+2.2?h:st.hg,low=h<11,hk=b.look||(t===11&&A>900?(b.in||b.sh||b.big!==undefined&&PL&&SELLS.has(PL.k[b.big])?'mall':'hall'):null);
  if(near){
    const SH=b.sh&&ctx&&ctx.shops?doorsOf(b,ox,oz):null;let entr=false,dr=null,hd=0;const door=(st,x,z,nx,nz,len)=>{const v=st-Math.min(len,30)*.12;if(!dr||v<dr[0])dr=[v,x,z,nx,nz,len]};
    for(let k=0;k<n;k+=2){const m=(k+2)%n,ax=p[k],az=p[k+1],bx=p[m],bz=p[m+1],len=Math.hypot(bx-ax,bz-az);if(len<.08)continue;const nx=(bz-az)/len,nz=-(bx-ax)/len,mx=(ax+bx)/2,mz=(az+bz)/2;
      let street=99;if(len>3&&ctx){ctx.R.near(mx+nx*7,mz+nz*7,13,(d,qx,qz,hw)=>{const e=(mx+nx*7+qx-mx)*nx+(mz+nz*7+qz-mz)*nz;if(e>0)street=Math.min(street,d-hw)})}
      const face=street<8;
      if(len<1.6)wall(B,ax,az,bx,bz,ymin,yb+hg,0,len/4,0,hg/4,L.plain,tint,s,0,.55,1);
      else if(ctx&&(SH&&SH[k]&&SH[k].some(q=>!q.row)||t===4&&face))groundFloor(B,ax,az,bx,bz,len,nx,nz,ymin,yb,hg,tint,s,s0,k,SH&&SH[k]||[],t===4&&face,L[st.S],ctx,b.bi);
      else if(hk){hallWall(B,ax,az,bx,bz,len,ymin,yb,top,s,hk,true);if(len>4)door(street,mx,mz,nx,nz,len)}
      else if(st.G[0]===st.U[0]||t===7||t===16){upper(B,ax,az,bx,bz,len,ymin,yb+hg,L[st.U[0]],st.fh,tint,s,.55);if(len>5)door(street,mx,mz,nx,nz,len)}
      else{let l=L[st.S];if(t===1&&face)l=L.aG;if((t===0||t===5||t===6||t===8)&&face&&!entr&&len>5){entr=true;l=L[pick(st.G,rb)]}
        const q=SIZE_[l],nn=Math.max(1,Math.round(len/q[0]*2))/2,ac=ctx&&ctx.hi&&face&&b.big===undefined?yb+hg:0;if(len>4)door(street,mx,mz,nx,nz,len);
        // where the front door of a home is: people come out of it and go back
        if(ctx&&ctx.homes&&DOORX[l]&&!hd&&b.big===undefined&&(t===0||t===1||t===5)){const w=len/nn,r=DOORX[l]/q[0];/* the pictures run from the left end as seen from the street, and that is b */let u=t!==1&&len>12?q[0]-DOORX[l]:nn<1&&r>nn-.05?-1:len-(r+(t===1?Math.floor(nn/2):0))*w;if(u>.5&&u<len-.5){hd=1;ctx.homes.push(ax+(bx-ax)*u/len,az+(bz-az)*u/len,nx,nz,yb,t)}}
        if(entr&&l!==L[st.S]&&len>12&&t!==8){const f=q[0]/len;wall(B,ax,az,ax+(bx-ax)*f,az+(bz-az)*f,ymin,yb+hg,0,1,0,1,l,tint,s,0,.55,1);const n2=Math.max(1,Math.round((len-q[0])/q[0]*2))/2;wall(B,ax+(bx-ax)*f,az+(bz-az)*f,bx,bz,ymin,yb+hg,0,n2,0,1,L[st.S],tint,s,0,.55,1);if(ac)acs(B,ax+(bx-ax)*f,az+(bz-az)*f,bx,bz,len*(1-f),ymin,yb+hg,0,n2,1,L[st.S],s,ac);
          if(t===0){const px=ax+(bx-ax)*f*.27,pz=az+(bz-az)*f*.27,ux=(bx-ax)/len,uz=(bz-az)/len;box(B,px+nx*.9,pz+nz*.9,ux,uz,1.7,.95,yb+2.95,yb+3.25,L.plain,tint,s,1,true);for(const g of[-1.4,1.4])box(B,px+nx*1.6+ux*g,pz+nz*1.6+uz*g,ux,uz,.15,.15,yb-.2,yb+2.95,L.plain,tint,s,1,false,-1)}}
        else{wall(B,ax,az,bx,bz,ymin,yb+hg,0,nn,0,1,l,tint,s,0,.55,1);if(ac)acs(B,ax,az,bx,bz,len,ymin,yb+hg,0,nn,1,l,s,ac)}}
      if(hk){if(hg<h&&len>=1.6&&ctx&&SH&&SH[k]&&SH[k].some(q=>!q.row))hallWall(B,ax,az,bx,bz,len,yb+hg,yb+hg,top,s,hk,true,false);else if(hg<h&&len<1.6)wall(B,ax,az,bx,bz,yb+hg,top,0,len/4,0,(h-hg)/4,L.plain,tint,s,1)}
      else if(hg<h)upper(B,ax,az,bx,bz,len,yb+hg,top,U,st.fh,tint,s,1,ctx&&ctx.hi&&street<14?yb+17:0);
      if(SH&&SH[k])for(const q of SH[k])if(q.row){const y=yb+hg+(q.row-1)*st.fh+.3,x=bx+nz*q.u,z=bz-nx*q.u,sd=hash(s0,q.id,3)&255,bo=boardOf(q.k,sd);if(y+.95>top)continue;board(B,x,z,nz,-nx,nx,nz,q.w,y,y+.9,BOARD[bo][0],sd);ctx.signs.push(x+nz*q.w/2+nx*.15,z-nx*q.w/2+nz*.15,nx,nz,q.w-.1,y,y+.9,q.id,bo,sd)}
      if(t===1&&U===L.aU1&&face&&len>6&&ctx.hi){const nb=Math.max(1,Math.round(len/8*2))/2,nf=Math.round((h-hg)/st.fh),ux=(bx-ax)/len,uz=(bz-az)/len;for(let f=0;f<Math.min(nf,9);f++)for(let q=.5;q<nb;q++){const g=q/nb;balcony(B,ax+(bx-ax)*g,az+(bz-az)*g,ux,uz,nx,nz,yb+hg+f*(h-hg)/nf+.12,1.7,1.15,tint,s)}}
    }
    const big=b.big!==undefined&&PL?PL.k[b.big]:0,kd=big||(t>=8&&t<=11||t===14||t===17?100+t:0);if(dr&&ctx&&ctx.shops&&kd)ctx.shops.push(dr[1],dr[2],dr[3],dr[4],kd,s,PORCH[kd]?dr[5]:A,yb,big?b.big:-1,b.bi);const po=dr&&big&&ctx&&ctx.signs&&porch(kd,dr[5]);if(po)ctx.signs.push(dr[1]+dr[3]*.195,dr[2]+dr[4]*.195,dr[3],dr[4],po[0],yb+po[2]-po[1]/2,yb+po[2]+po[1]/2,b.big,boardOf(big,0),s);
    if(dr&&big&&ctx&&ctx.signs&&(!PORCH[big]||big===111&&h>9)){const bo=boardOf(big,0),mq=big===108||big===120,ml=big===111&&h>9,w=mq?2.5:ml?Math.min(20,dr[5]*.5):Math.min(8.5,Math.max(2.6,dr[5]*.42)),hh=mq?.72:ml?2.3:1.15,y=mq?yb+Math.min(hg-.9,3.05):ml?top-3.3:yb+Math.min(hg-1.25,3.5),x=dr[1]-dr[4]*w/2,z=dr[2]+dr[3]*w/2;if(w<dr[5]&&y>yb+1.9){board(B,x,z,dr[4],-dr[3],dr[3],dr[4],w,y,y+hh,BOARD[bo][0],s,.12);ctx.signs.push(dr[1]+dr[3]*.12,dr[2]+dr[4]*.12,dr[3],dr[4],w-.1,y,y+hh,b.big,bo,s)}}
    if(hk&&dr&&(hk==='mall'||hk==='ave'))portal(B,dr[1],dr[2],dr[3],dr[4],dr[5],yb,top,s);if(hk==='mall'&&A>2500)skylights(B,p,top,s);
    if(st.par>0){const q=inset(p,.22),y=top+st.par;for(let k=0;k<n;k+=2){const m=(k+2)%n,len=Math.hypot(p[m]-p[k],p[m+1]-p[k+1]);if(len<.08)continue;const l4=len/4;
        wall(B,p[k],p[k+1],p[m],p[m+1],top,y,0,l4,0,st.par/4,hk||t===3||t===2?L.crown:L.plain,hk?0:tint,s,1);wall(B,q[m],q[m+1],q[k],q[k+1],top,y,0,l4,0,st.par/4,L.plain,tint,s,1,.6);
        const c=B.v(p[k],y,p[k+1],0,1,0,0,0,L.plain,tint,s,1);B.v(p[m],y,p[m+1],0,1,0,l4,0,L.plain,tint,s,1);B.v(q[m],y,q[m+1],0,1,0,l4,.05,L.plain,tint,s,1);B.v(q[k],y,q[k+1],0,1,0,0,.05,L.plain,tint,s,1);B.quad(c,c+3,c+2,c+1)}}
    flat(B,p,top,roof,rt,s,1,true,.92);
    if(A>45&&t!==7&&t!==16&&t!==6&&t!==8&&t!==17){ // roof clutter
      const f=b.rect?{cx:b.x,cz:b.z,ux:Math.cos(b.rect[2]),uz:Math.sin(b.rect[2]),hu:b.rect[0]/2,hv:b.rect[1]/2}:frame(p),put=(u,v)=>[f.cx+f.ux*u-f.uz*v,f.cz+f.uz*u+f.ux*v],ok=(u,v,m)=>{for(const[a,c]of[[-m,-m],[m,-m],[m,m],[-m,m]]){const q=put(u+a,v+c);if(!inside(p,q[0],q[1]))return false}return true};
      if(h>5&&h<50&&f.hu>4&&f.hv>3.4){const u=(r()<.5?-1:1)*(f.hu-2.6),v=(r()<.5?-1:1)*(f.hv-2.6);if(ok(u,v,1.9)){const q=put(u,v);box(B,q[0],q[1],f.ux,f.uz,1.9,1.7,top,top+2.6,L.plain,tint,s,1,false,L.roof)}}
      const nt=low?1+(r()<.45?1:0):2;for(let k=0;k<nt;k++){const u=(r()*2-1)*Math.max(0,f.hu-1.4),v=(r()<.5?-1:1)*Math.max(0,f.hv-1.4);if(ok(u,v,.8)){const q=put(u,v);tank(B,q[0],q[1],top,.6,s)}}
      const na=Math.min(ctx&&ctx.hi?8:3,Math.floor(A/110));for(let k=0;k<na;k++){const u=(r()*2-1)*(f.hu-1),v=(r()*2-1)*(f.hv-1);if(ok(u,v,.7)){const q=put(u,v);box(B,q[0],q[1],f.ux,f.uz,.55,.42,top+.1,top+.95,L.crown,0,s,1)}}
      if(ctx&&ctx.hi&&h<24&&(t<2||t===4||t===5)){const nd=t===1||t===4?1+s%3:s%2;for(let k=0;k<nd;k++){const u=(r()*2-1)*(f.hu-1),v=(r()<.5?-1:1)*Math.max(0,f.hv-.8);if(ok(u,v,.5)){const q=put(u,v);dish(B,q[0],q[1],top,.42+r()*.3,s)}}}}
  }else{
    const y=top+st.par*.8;for(let k=0;k<n;k+=2){const m=(k+2)%n,ax=p[k],az=p[k+1],bx=p[m],bz=p[m+1],len=Math.hypot(bx-ax,bz-az);if(len<.3)continue;
      if(hk)hallWall(B,ax,az,bx,bz,len,ymin,yb,y,s,hk,false);
      else if(low||t===6)upper(B,ax,az,bx,bz,len,ymin,y,U,st.fh,tint,s,.7);
      else{const l=b.sh&&len>3?L.s0+(s+k)%5:t===4?L.s5+(s+k)%3:L[st.S],q=SIZE_[l];wall(B,ax,az,bx,bz,ymin,yb+hg,0,Math.max(1,Math.round(len/q[0]*2))/2,0,1,l,tint,s,0,.6,1);upper(B,ax,az,bx,bz,len,yb+hg,y,U,st.fh,tint,s)}}
    flat(B,p,y,roof,rt,s,1);if(hk==='mall'&&A>2500)skylights(B,p,y,s)}
  if(t===8)mosque(B,b,p,A,yb,top,tint,s,r,near);
  if((t===2||t===3||t===14)&&h>32)crown(B,b,p,A,top,h,U,tint,s,r,near);
}
// kinds of shops whose building is a shopping place
const SELLS=new Set([111,24,25,26,22,23,30,33,132]);
// malls, halls, terminals: c cladding, t its paint, g share of glazed bays, b lit windows at the ground, f upright ribs, w width of a bay, m stone beside the glass
const HALL={mall:{c:'crown',t:[3,1,4,16,2,6,10,9],g:.27,b:1,f:1,w:11},hall:{c:'crown',t:[16,14,4,17,10],g:.07,b:0,f:0,w:13},ave:{c:'plain',t:[2],g:.58,b:1,f:1,w:9.5},expo:{c:'crown',t:[0],g:0,b:0,f:2,w:6.5},glass:{c:'crown',t:[0],g:1,b:0,f:1,w:10,m:.22},stone:{c:'plain',t:[2],g:.55,b:0,f:0,w:6.4,m:2.3},market:{c:'roofm',t:[0],g:0,b:2,f:0,w:8},rust:{c:'roofm',t:[29],g:0,b:0,f:2,w:3.2,r:29},deck:{}};
function hallWall(B,ax,az,bx,bz,len,ymin,yb,top,s,k,near,base=true){
  const K=HALL[k],ux=(bx-ax)/len,uz=(bz-az)/len,nx=uz,nz=-ux,H=top-yb;
  const seg=(u0,u1,y0,y1,l,t,f=0,o=0,v1=null,ao=1)=>{if(u1-u0<.05||y1-y0<.05)return;const q=SIZE_[l];wall(B,ax+ux*u0+nx*o,az+uz*u0+nz*o,ax+ux*u1+nx*o,az+uz*u1+nz*o,y0,y1,0,(u1-u0)/q[0],0,v1===null?(y1-y0)/q[1]:v1,l,t,s,f,ao,1)};
  const bar=(u,y0,y1,w,d,l,t)=>box(B,ax+ux*u+nx*d*.5,az+uz*u+nz*d*.5,ux,uz,w/2,d/2+.02,y0,y1,l,t,s,1,false,l);
  if(k==='deck'){const n=Math.max(1,Math.round(H/3.1)),h=H/n;for(let i=0;i<n;i++){const y=yb+i*h;seg(0,len,i?y-.25:ymin,y+1.05,L.concrete,16,1);seg(0,len,y+1.05,y+h-.25,L.plain,31,1,-.9,null,.55)}seg(0,len,top-.25,top,L.concrete,16,1);if(near)for(let u=0;u<=len;u+=8)bar(Math.min(u,len-.3),yb,top,.5,.06,L.concrete,14);return}
  const t=K.t[s%K.t.length],cl=L[K.c];if(len<2.6){seg(0,len,ymin,top,cl,t,1,0,null,.75);return}
  const n=Math.max(1,Math.round(len/K.w)),w=len/n,gd=base&&K.b?Math.min(5.2,H):0,gl=L[K.b===2?'indG':'lob'];
  for(let i=0;i<n;i++){const u=i*w,r=(hash(s*131+i,Math.round(ax+bz*3),7)%997)/997;
    if(r<K.g&&w>3.5){const m=K.m||.9,c=K.m===.22?.9:1.7;seg(u,u+m,ymin,top,cl,t,1);seg(u+w-m,u+w,ymin,top,cl,t,1);seg(u+m,u+w-m,top-c,top,cl,t,1);if(gd)seg(u+m,u+w-m,ymin,yb+gd,gl,t,0,-.14,1);seg(u+m,u+w-m,gd?yb+gd:ymin,top-c,L.gA,t,0,-.14)}
    else if(gd&&(K.b===2||r<.84)){seg(u,u+w,ymin,yb+gd,gl,t,0,0,1);seg(u,u+w,yb+gd,top,cl,t,1)}
    else seg(u,u+w,ymin,top,cl,t,1,0,null,.85);
    if(near&&K.f&&i)bar(u,K.f===2?ymin:yb+gd,top+.2,K.f===2?.9:.45,K.f===2?.8:.35,L.crown,K.r||(K.f===2?25:s%3?0:t))}
  if(near&&len>3)bar(len/2,top-.9,top+.35,len,.4,L.crown,0)}
/** the tall glazed entrance of a mall */
function portal(B,x,z,nx,nz,len,yb,top,s){const w=Math.min(10.6,len*.36),ux=nz,uz=-nx,h=top-yb+1.9;if(w<5||top-yb<7)return;
  for(const g of[-1,1])box(B,x+nx*.8+ux*g*(w+.6),z+nz*.8+uz*g*(w+.6),ux,uz,.6,1.1,yb-.3,yb+h,L.crown,0,s,1);box(B,x+nx*.8,z+nz*.8,ux,uz,w+.02,1.1,yb+h-1.5,yb+h,L.crown,0,s,1,true);
  const P=u=>[x+nx*.1-nz*u,z+nz*.1+nx*u],a=P(-w),b=P(w);wall(B,a[0],a[1],b[0],b[1],yb+5.5,yb+h-1.5,0,w*2/SIZE_[L.gA][0],0,(h-7)/SIZE_[L.gA][1],L.gA,0,s,0)}
/** long glass ridges on the roof of a mall */
function skylights(B,p,y,s){const f=frame(p),n=f.hv>26?2:1,W=2.6;for(let k=0;k<n;k++){const v=n===1?0:(k*2-1)*f.hv*.42,N=Math.max(1,Math.round(f.hu*1.7/16)),l=f.hu*1.7/N;for(let i=0;i<N;i++){const u=-f.hu*.85+(i+.5)*l,P=(a,b)=>[f.cx+f.ux*a-f.uz*b,f.cz+f.uz*a+f.ux*b],h=l/2-1.1;let ok=true;for(const[a,b]of[[-l/2,-5],[l/2,-5],[l/2,5],[-l/2,5]]){const q=P(u+a,v+b);if(!inside(p,q[0],q[1]))ok=false}if(!ok)continue;
      const A=P(u-h,v-W),C=P(u+h,v-W),D=P(u+h,v+W),E=P(u-h,v+W),M=P(u-h,v),O=P(u+h,v),nv=g=>[-f.uz*g*.55,.83,f.ux*g*.55],uv=[[0,0],[l/12,0],[l/12,.4],[0,.4]],t=y+.3,r=y+2.1;
      up(B,[[A[0],t,A[1]],[C[0],t,C[1]],[O[0],r,O[1]],[M[0],r,M[1]]],uv,L.gA,0,s,nv(-1),1);up(B,[[E[0],t,E[1]],[D[0],t,D[1]],[O[0],r,O[1]],[M[0],r,M[1]]],uv,L.gA,0,s,nv(1),1);
      for(const[a,b,c,g]of[[A,E,M,-1],[D,C,O,1]]){const j=B.n;for(const q of[[a[0],t,a[1]],[b[0],t,b[1]],[c[0],r,c[1]]])B.v(...q,f.ux*g,0,f.uz*g,0,0,L.crown,0,s,1);B.tri(j,j+1,j+2);B.tri(j,j+2,j+1)}}}}
// what the houses of an area have in common: u = share of houses built alike (public housing of one block), t = paint, hip = low pitched roofs
const LOOKS=[[['مدينة عيسى'],{u:.72,t:[1,2,9,4,12]}],[['مدينة حمد'],{u:.82,t:[2,3,9,1,10]}],[['مدينة زايد','مدينة سلمان','مدينة خليفة','شرق سترة','شرق الحد','اللوزي'],{u:.97,t:[4,12,9,16]}],
  [['الرفاع الغربي','الرفاع الشرقي','الرفاع','الحنينية','البحير','وادي السيل','بوكوارة','الحجيات'],{t:[3,6,8,11,2,5,9]}],[['سار','الجنبية','جنوسان','مقابة','الهملة','الجسرة','بني جمرة','البديع','المرخ','القرية','باربار','الدراز'],{t:[4,12,0,9,1,7]}],
  [['جزر أمواج','ديار المحرق','دلمونيا','جزيرة الريف','خليج البحرين'],{t:[0,4,12,16,14],a:1}],[['درة البحرين'],{t:[3,6,11,8],a:1}],[['العدلية'],{t:[4,0,13,7,9]}],[['عوالي'],{u:.6,t:[0,4,12,9],hip:.75}]];
const LK=new Map();for(const[n,l]of LOOKS)for(const a of n){const A=AREAS.find(q=>q.ar===a);if(A)LK.set(A.i,{...l,i:A.i})}
const lookOf=(x,z)=>{const a=areaAt(x,z);return a?LK.get(a.i)||null:null};
/** the sports pitch a stand looks at, in cell coordinates */
function pitchBy(ox,oz,x,z){let q=null,bd=190;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const c=cell(Math.round(ox/CELL)+a,Math.round(oz/CELL)+b);if(!c)continue;for(const u of c.use){if(u.t!==2)continue;const f=frame(u.r[0].p);if(f.hu*f.hv*4<2500)continue;const X=f.cx+a*CELL,Z=f.cz+b*CELL,d=Math.hypot(X-x,Z-z);if(d<bd){bd=d;q={x:X,z:Z,f}}}}return q}
/** a stand beside a pitch, straight or bent: seats rise from the edge that looks at the pitch to the edge behind */
function bowl(B,p,ox,oz,yb,ymin,near,s,A,roofed){const n=p.length/2;let cx=0,cz=0;for(let k=0;k<n;k++){cx+=p[k*2]/n;cz+=p[k*2+1]/n}const P=pitchBy(ox,oz,cx,cz);if(!P||n<4)return false;
  const K=[];for(let k=0;k<n;k++){const m=(k+1)%n,ax=p[k*2],az=p[k*2+1],ex=p[m*2]-ax,ez=p[m*2+1]-az,l=Math.hypot(ex,ez)||1e-6,tx=P.x-ax-ex/2,tz=P.z-az-ez/2,d=Math.hypot(tx,tz)||1;K.push([(ez*tx-ex*tz)/(l*d),l])}
  // the longest chain of edges that look at the pitch, and the longest that look away
  const run=f=>{let b=null;for(let i=0;i<n;i++){if(!f(K[i][0])||f(K[(i+n-1)%n][0]))continue;let j=i,l=0;while(f(K[j%n][0])&&j-i<n){l+=K[j%n][1];j++}if(!b||l>b.l){const q=[];for(let k=i;k<=j;k++)q.push([p[(k%n)*2],p[(k%n)*2+1]]);b={l,q}}}return b};
  const F=run(c=>c>.38),K2=run(c=>c<-.38);if(!F||!K2||F.l<5||K2.l<5)return false;
  const at=(L,t)=>{let s=L.l*Math.max(0,Math.min(1,t));for(let k=0;k<L.q.length-1;k++){const[a,b]=[L.q[k],L.q[k+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(s<=l||k===L.q.length-2){const u=Math.min(1,s/(l||1));return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}s-=l}};
  const N=Math.max(1,Math.round(Math.max(F.l,K2.l)/(near?7:18))),C=[];let D=0;for(let i=0;i<=N;i++){const a=at(F,i/N),b=at(K2,1-i/N);C.push([a,b]);D+=Math.hypot(b[0]-a[0],b[1]-a[1])/(N+1)}if(D<2)return false;
  const H=Math.max(2.6,Math.min(15,D*.46)),R=near?Math.max(4,Math.min(26,Math.round(D/.95))):1,y0=yb+1.5,WH=30,top=y0+H,pt=(i,v,y)=>{const[a,b]=C[i];return[a[0]+(b[0]-a[0])*v,y,a[1]+(b[1]-a[1])*v]};
  const q=(a,b,c,d,uv,l,t,nn,ao)=>up(B,[a,b,c,d],uv,l,t,s,nn,ao);
  for(let i=0;i<N;i++){const a=C[i][0],b=C[i+1][0],w=Math.hypot(b[0]-a[0],b[1]-a[1])||.1,fx=(C[i][1][0]-a[0])/D,fz=(C[i][1][1]-a[1])/D,f=[-fx,0,-fz],bk=[fx,0,fz],u0=i*w/4,u1=(i+1)*w/4,gap=near&&i%3===1;
    for(let r=0;r<R;r++){const v0=r/R,v1=(r+1)/R,ya=y0+H*r/R,yc=y0+H*(r+1)/R,m=(r%5)*.2;
      if(near){q(pt(i,v0,ya),pt(i+1,v0,ya),pt(i+1,v0,yc),pt(i,v0,yc),[[u0,m+.02],[u1,m+.02],[u1,m+.19],[u0,m+.19]],gap?L.plain:L.seat,gap?WH:0,f,.95);q(pt(i,v0,yc),pt(i+1,v0,yc),pt(i+1,v1,yc),pt(i,v1,yc),[[u0,0],[u1,0],[u1,.25],[u0,.25]],L.concrete,0,[0,1,0],.8)}
      else q(pt(i,v0,ya),pt(i+1,v0,ya),pt(i+1,v1,yc),pt(i,v1,yc),[[u0,0],[u1,0],[u1,H/3],[u0,H/3]],L.seat,0,[f[0]*.6,.8,f[2]*.6],.9);
      for(const[e,g]of[[0,-1],[N,1]])if(i===(e?N-1:0)){const d=[(b[0]-a[0])/w*g,0,(b[1]-a[1])/w*g];q(pt(e,v0,ymin),pt(e,v1,ymin),pt(e,v1,yc),pt(e,v0,near?yc:ya),[[v0*D/4,0],[v1*D/4,0],[v1*D/4,(yc-ymin)/4],[v0*D/4,(yc-ymin)/4]],L.plain,WH,d,.85)}}
    // the wall in front with its rail, the wall behind
    q(pt(i,-.006,ymin),pt(i+1,-.006,ymin),pt(i+1,-.006,y0+.9),pt(i,-.006,y0+.9),[[u0,0],[u1,0],[u1,.6],[u0,.6]],L.plain,WH,f,.9);q(pt(i,-.008,y0+.45),pt(i+1,-.008,y0+.45),pt(i+1,-.008,y0+.82),pt(i,-.008,y0+.82),[[u0,0],[u1,0],[u1,.1],[u0,.1]],L.crown,32,f,1);
    q(pt(i,1.004,ymin),pt(i+1,1.004,ymin),pt(i+1,1.004,top+1.2),pt(i,1.004,top+1.2),[[u0,0],[u1,0],[u1,(top-ymin)/4],[u0,(top-ymin)/4]],L.plain,WH,bk,.85);q(pt(i,1,top),pt(i+1,1,top),pt(i+1,1,top+1.2),pt(i,1,top+1.2),[[u0,0],[u1,0],[u1,.3],[u0,.3]],L.plain,WH,f,.9);
    if(near&&i%2===0){const a0=pt(i,1,0);box(B,a0[0]+bk[0]*.5,a0[2]+bk[2]*.5,bk[0],bk[2],.6,.28,ymin,top+.6,L.concrete,20,s,1,false,-1)}
    if(roofed){const r0=1.06,r1=.12,ya=top+4.2,yc=top+6.6;for(const[g,e]of[[1,0],[-1,-.3]])q(pt(i,r0,ya+e),pt(i+1,r0,ya+e),pt(i+1,r1,yc+e),pt(i,r1,yc+e),[[u0,0],[u1,0],[u1,D/4],[u0,D/4]],L.crown,WH,[0,g,0],g>0?1:.6);q(pt(i,r1,yc-.34),pt(i+1,r1,yc-.34),pt(i+1,r1,yc),pt(i,r1,yc),[[u0,0],[u1,0],[u1,.1],[u0,.1]],L.crown,32,f,1);q(pt(i,r0,ya-.34),pt(i+1,r0,ya-.34),pt(i+1,r0,ya),pt(i,r0,ya),[[u0,0],[u1,0],[u1,.1],[u0,.1]],L.crown,WH,bk,1);
      if(near&&i%2===0){const c=pt(i,1.01,0);box(B,c[0],c[2],bk[0],bk[2],.3,.22,top,ya-.2,L.crown,31,s,1,false,-1)}}}
  // light masts behind the ends of a big stand
  if(A>1500)for(const i of[0,N]){const c=pt(i,1.25,0),d=Math.hypot(P.x-c[0],P.z-c[2])||1,ux=-(P.z-c[2])/d,uz=(P.x-c[0])/d,M=34;cyl(B,c[0],c[2],ymin,yb+M,.55,.28,near?10:5,L.crown,14,s,1,false);box(B,c[0]+(P.x-c[0])/d*.5,c[2]+(P.z-c[2])/d*.5,ux,uz,3.2,.22,yb+M-3.4,yb+M+1.2,L.crown,31,s,1);if(near)for(let a=-2;a<=2;a++)for(let b=0;b<3;b++)box(B,c[0]+(P.x-c[0])/d*.78+ux*a*1.15,c[2]+(P.z-c[2])/d*.78+uz*a*1.15,ux,uz,.42,.10,yb+M-2.9+b*1.35,yb+M-2.0+b*1.35,L.crown,30,s,1)}
  return true}
/** a grandstand at the race track: rows of seats that rise away from it, stairs between the blocks, a back wall and a light roof on posts */
function stands(B,p,ox,oz,yb,ymin,H,near,s,A){let{cx,cz,ux,uz,hu,hv}=frame(p);if(hv>hu){[ux,uz]=[-uz,ux];[hu,hv]=[hv,hu]}if(A<hu*hv*4*.62||hv<2.5)return false;
  let qx=0,qz=0,bd=1e18;for(let k=0;k<TRK.length;k+=2){const d=(TRK[k]-ox-cx)**2+(TRK[k+1]-oz-cz)**2;if(d<bd){bd=d;qx=TRK[k]-ox-cx;qz=TRK[k+1]-oz-cz}}
  let vx=-uz,vz=ux;if(qx*vx+qz*vz<0){vx=-vx;vz=-vz}const P=(u,v,y)=>[cx+ux*u+vx*v,y,cz+uz*u+vz*v],F=1.25,W=2*hu,N=near?Math.max(7,Math.min(22,Math.round((H-F)/.46))):1,e=(H-F)/N,d=(2*hv-1.2)/N,V=i=>hv-.6-i*d,Y=i=>yb+F+e*i,f=[vx,0,vz],bk=[-vx,0,-vz],WH=30;
  const q=(a,b,c,g,uv,l,t,n,ao)=>up(B,[a,b,c,g],uv,l,t,s,n,ao),bl=near?Math.max(1,Math.round(W/15)):1,bw=W/bl,ai=near&&bl>1?.62:0;
  for(let i=0;i<N;i++){const y0=Y(i),y1=Y(i+1),v0=V(i),v1=V(i+1);
    if(near){for(let k=0;k<bl;k++){const a=-hu+k*bw+ai,b=-hu+(k+1)*bw-ai,r=(i%5)*.2;q(P(a,v0,y0),P(b,v0,y0),P(b,v0,y1),P(a,v0,y1),[[a/4,r+.02],[b/4,r+.02],[b/4,r+.19],[a/4,r+.19]],L.seat,0,f,.95);if(ai&&k<bl-1)q(P(b,v0,y0),P(b+ai*2,v0,y0),P(b+ai*2,v0,y1),P(b,v0,y1),[[0,0],[.3,0],[.3,.1],[0,.1]],L.plain,WH,f,.9)}
      q(P(-hu,v0,y1),P(hu,v0,y1),P(hu,v1,y1),P(-hu,v1,y1),[[0,0],[W/4,0],[W/4,d/4],[0,d/4]],L.concrete,0,[0,1,0],.8)}
    else q(P(-hu,v0,y0),P(hu,v0,y0),P(hu,v1,y1),P(-hu,v1,y1),[[0,0],[W/4,0],[W/4,H/3],[0,H/3]],L.seat,0,[vx*.7,.7,vz*.7],.9);
    for(const g of[-1,1])q(P(g*hu,v0,ymin),P(g*hu,v1,ymin),P(g*hu,v1,y1),P(g*hu,v0,near?y1:y0),[[0,0],[d/4,0],[d/4,(y1-ymin)/4],[0,(y1-ymin)/4]],L.plain,WH,[ux*g,0,uz*g],.85)}
  // front wall with a red band, back wall, roof
  q(P(-hu,hv,ymin),P(hu,hv,ymin),P(hu,hv,yb+F+.75),P(-hu,hv,yb+F+.75),[[0,0],[W/4,0],[W/4,.6],[0,.6]],L.plain,WH,f,.9);q(P(-hu,hv+.03,yb+F+.15),P(hu,hv+.03,yb+F+.15),P(hu,hv+.03,yb+F+.62),P(-hu,hv+.03,yb+F+.62),[[0,0],[W/4,0],[W/4,.1],[0,.1]],L.crown,32,f,1);q(P(-hu,hv,yb+F+.75),P(hu,hv,yb+F+.75),P(hu,hv-.6,yb+F+.75),P(-hu,hv-.6,yb+F+.75),[[0,0],[W/4,0],[W/4,.1],[0,.1]],L.plain,WH,[0,1,0],1);
  const T1=yb+H+1.15,v9=V(N);q(P(-hu,-hv,ymin),P(hu,-hv,ymin),P(hu,-hv,T1),P(-hu,-hv,T1),[[0,0],[W/4,0],[W/4,(T1-ymin)/4],[0,(T1-ymin)/4]],L.plain,WH,bk,.85);q(P(-hu,v9,yb+H),P(hu,v9,yb+H),P(hu,v9,T1),P(-hu,v9,T1),[[0,0],[W/4,0],[W/4,.3],[0,.3]],L.plain,WH,f,.9);q(P(-hu,v9,T1),P(hu,v9,T1),P(hu,-hv,T1),P(-hu,-hv,T1),[[0,0],[W/4,0],[W/4,.2],[0,.2]],L.plain,WH,[0,1,0],1);
  const r0=-hv-.8,r1=hv*.62,ya=yb+H+4.0,yc=yb+H+5.9,uv=[[0,0],[W/4,0],[W/4,(r1-r0)/4],[0,(r1-r0)/4]];q(P(-hu-.5,r0,ya),P(hu+.5,r0,ya),P(hu+.5,r1,yc),P(-hu-.5,r1,yc),uv,L.crown,WH,[0,1,0],1);q(P(-hu-.5,r0,ya-.22),P(hu+.5,r0,ya-.22),P(hu+.5,r1,yc-.22),P(-hu-.5,r1,yc-.22),uv,L.crown,WH,[0,-1,0],.6);
  for(const[v,y,n]of[[r1,yc,f],[r0,ya,bk]])q(P(-hu-.5,v,y-.24),P(hu+.5,v,y-.24),P(hu+.5,v,y),P(-hu-.5,v,y),[[0,0],[W/4,0],[W/4,.06],[0,.06]],L.crown,32,n,1);for(const g of[-1,1])q(P(g*(hu+.5),r0,ya-.24),P(g*(hu+.5),r1,yc-.24),P(g*(hu+.5),r1,yc),P(g*(hu+.5),r0,ya),[[0,0],[1,0],[1,.06],[0,.06]],L.crown,32,[ux*g,0,uz*g],1);
  if(near){const n=Math.max(2,Math.round(W/9));for(let i=0;i<=n;i++){const u=-hu+.3+(W-.6)*i/n,a=P(u,-hv+.35,0),yt=ya+(yc-ya)*(.35+.8)/(r1-r0)-.2;box(B,a[0],a[2],ux,uz,.15,.15,yb+H,yt,L.crown,31,s,1);const m=P(u,hv*.05,0),k=(hv*.05-r0)/(r1-r0);void m;const A0=P(u,-hv+.4,yb+H+1.6),A1=P(u,hv*.05,ya+(yc-ya)*k-.24);for(const g of[-1,1]){const o=g*.07;q([A0[0]+ux*o,A0[1],A0[2]+uz*o],[A1[0]+ux*o,A1[1]-.10,A1[2]+uz*o],[A1[0]+ux*o,A1[1]+.06,A1[2]+uz*o],[A0[0]+ux*o,A0[1]+.2,A0[2]+uz*o],[[0,0],[1,0],[1,.05],[0,.05]],L.crown,31,[ux*g,0,uz*g],1)}}}
  return true}
function mosque(B,b,p,A,yb,top,tint,s,r,near){
  const f=frame(p),m=Math.min(f.hu,f.hv),R=Math.max(1.6,Math.min(8,m*.5)),dt=pick(TV.dome,r),n=near?16:8;
  cyl(B,f.cx,f.cz,top,top+R*.45,R*1.02,R*1.02,n,L.msq,tint,s,0,false);dome(B,f.cx,f.cz,top+R*.45,R,n,near?7:3,L.crown,dt,s,1,.35);
  if(near){cyl(B,f.cx,f.cz,top+R*1.55,top+R*1.55+1.6,.07,.03,4,L.crown,27,s,1,false);if(m>9)for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const u=a*(f.hu-R*.6),v=c*(f.hv-R*.6),x=f.cx+f.ux*u-f.uz*v,z=f.cz+f.uz*u+f.ux*v;if(inside(p,x,z))dome(B,x,z,top,R*.42,10,4,L.crown,dt,s,1,.35)}}
  const N=A>1100?2:1;for(let k=0;k<N;k++){const u=(k?1:-1)*(f.hu-1.5),v=f.hv-1.5,x=f.cx+f.ux*u-f.uz*v,z=f.cz+f.uz*u+f.ux*v,H=Math.max(17,Math.min(42,(top-yb)*2.2+8+(s%10))),g=near?10:6,w=1.25+H*.012,y=yb-.3;
    box(B,x,z,f.ux,f.uz,w*1.15,w*1.15,y,yb+H*.3,L.msq,tint,s,1);cyl(B,x,z,yb+H*.3,yb+H*.62,w,w*.92,g,L.msq,tint,s,1,false);
    lathe(B,x,z,[[w*.92,yb+H*.6],[w*1.55,yb+H*.635],[w*1.55,yb+H*.635+1]],g,L.crown,tint,s,2);if(near)cyl(B,x,z,yb+H*.635+.98,yb+H*.635+1,w*1.55,w*1.5,g,L.plain,tint,s,1);
    cyl(B,x,z,yb+H*.62,yb+H*.86,w*.7,w*.62,g,L.msq,tint,s,1,false);lathe(B,x,z,[[w*.62,yb+H*.85],[w*.95,yb+H*.87],[w*.85,yb+H*.9],[w*.75,yb+H*.93],[w*.35,yb+H*.985],[.06,yb+H],[.03,yb+H+1.6]],g,L.crown,dt,s,1)}
}
function crown(B,b,p,A,top,h,U,tint,s,r,near){
  const f=frame(p),k=s%5,q=f.hu*.62,w=f.hv*.62;if(q<3||w<3)return;const y=top+1;
  if(k===0){box(B,f.cx,f.cz,f.ux,f.uz,q,w,top,top+5.5,L.crown,tint,s,1)}
  else if(k===1){const P=rect(f.cx,f.cz,f.ux,f.uz,q,w);for(let i=0;i<8;i+=2){const m=(i+2)%8;upper(B,P[i],P[i+1],P[m],P[m+1],Math.hypot(P[m]-P[i],P[m+1]-P[i+1]),top,top+h*.12+4,U,3.6,tint,s)}flat(B,P,top+h*.12+4,L.roof,0,s,1);cyl(B,f.cx,f.cz,top+h*.12+4,top+h*.12+16,.35,.1,5,L.crown,0,s,1,false)}
  else if(k===2){ // sloping sail-like top
    const P=rect(f.cx,f.cz,f.ux,f.uz,f.hu*.96,f.hv*.96),H=Math.min(18,h*.16),a=[top+H,top+1.2,top+1.2,top+H];for(let i=0;i<4;i++){const m=(i+1)%4,ax=P[i*2],az=P[i*2+1],bx=P[m*2],bz=P[m*2+1],l=Math.hypot(bx-ax,bz-az)||1,nx=(bz-az)/l,nz=-(bx-ax)/l;const v=B.v(bx,top,bz,nx,0,nz,0,0,U,tint,s);B.v(ax,top,az,nx,0,nz,l/8,0,U,tint,s);B.v(ax,a[i],az,nx,0,nz,l/8,(a[i]-top)/7,U,tint,s);B.v(bx,a[m],bz,nx,0,nz,0,(a[m]-top)/7,U,tint,s);B.quad(v,v+1,v+2,v+3)}
    const ny=Math.cos(Math.atan2(H,f.hu*2)),c=B.v(P[0],a[0],P[1],0,ny,0,0,0,L.crown,tint,s,1);for(let i=1;i<4;i++)B.v(P[i*2],a[i],P[i*2+1],0,ny,0,i&1?4:0,i>1?4:0,L.crown,tint,s,1);B.quad(c,c+3,c+2,c+1)}
  else if(k===3){for(const g of[-1,1])box(B,f.cx+f.ux*g*q*.8,f.cz+f.uz*g*q*.8,f.ux,f.uz,q*.3,w*1.2,top,top+7+s%5,L.crown,tint,s,1)}
  else{cyl(B,f.cx,f.cz,top,top+4,Math.min(q,w),Math.min(q,w),near?18:9,U,tint,s,0);cyl(B,f.cx,f.cz,top+4,top+4+h*.14,.5,.12,5,L.crown,0,s,1,false)}
  if(h>60)box(B,f.cx,f.cz,1,0,.35,.35,top+(k===1?h*.12+16:k===4?4+h*.14:k===2?1:8),top+(k===1?h*.12+16:k===4?4+h*.14:k===2?1:8)+.7,L.crown,0,s,4);
}

// ------------------------------------------------------------------ coast, bridges
function up(B,p,uv,l,t,s,nrm,ao){ // quad given as four [x,y,z]; flips itself to face nrm
  const e=[p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]],g=[p[2][0]-p[0][0],p[2][1]-p[0][1],p[2][2]-p[0][2]],c=[e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0]],d=c[0]*nrm[0]+c[1]*nrm[1]+c[2]*nrm[2],q=Math.hypot(...c)||1,f=d<0?-1:1;
  const i=B.n;for(let k=0;k<4;k++)B.v(p[k][0],p[k][1],p[k][2],c[0]/q*f,c[1]/q*f,c[2]/q*f,uv[k][0],uv[k][1],l,t,s,1,ao);if(f>0)B.quad(i,i+1,i+2,i+3);else B.quad(i,i+3,i+2,i+1)}
function coast(B,c,ox,oz){
  if(!c||c.all)return;const edge=(a,b)=>(a[0]<.05&&b[0]<.05)||(a[1]<.05&&b[1]<.05)||(a[0]>CELL-.05&&b[0]>CELL-.05)||(a[1]>CELL-.05&&b[1]>CELL-.05);
  for(const l of c.land)l.forEach((R,ri)=>{const p=R.p,n=p.length/2,g=(ri?-1:1)*(area(p)>0?1:-1),P=k=>[p[(k+n)%n*2],p[(k+n)%n*2+1]],N=[];
    for(let k=0;k<n;k++){const a=P(k),b=P(k+1),q=Math.hypot(b[0]-a[0],b[1]-a[1])||1;N.push(edge(a,b)?null:[(b[1]-a[1])/q*g,-(b[0]-a[0])/q*g])}
    const V=k=>{k=(k+n)%n;const a=N[(k+n-1)%n],b=N[k];if(!a)return b;if(!b)return a;let x=a[0]+b[0],z=a[1]+b[1];const q=Math.hypot(x,z);if(q<.35)return b;x/=q;z/=q;const m=Math.min(1.7,1/Math.max(.3,x*b[0]+z*b[1]));return[x*m,z*m]};
    const dk=c.piers.filter(q=>q.t!=='b'&&q.p.length>=6),under=(a,v)=>{for(const q of dk)if(inside(q.p,a[0]+v[0]*.5,a[1]+v[1]*.5)||inside(q.p,a[0]+v[0]*1.3,a[1]+v[1]*1.3))return-.42;return 0};
    let w=0;for(let k=0;k<n;k++){const nn=N[k],a=P(k),b=P(k+1),len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!nn||len<.05)continue;const va=V(k),vb=V(k+1)||nn,ya=T.h(ox+a[0],oz+a[1]),yb=T.h(ox+b[0],oz+b[1]),beach=R.f[k];
      const prof=beach?[[-.5,0,1],[5,.42,0],[12,-.4,0],[24,-1.6,0]]:[[-.15,0,1],[.5,.12,1],[1.6,-.75,1],[3.6,-1.5,0]],lay=beach?L.sand:L.rock;
      const ua=dk.length?under(a,va):0,ub=dk.length?under(b,vb):0,pa=prof.map(([d,y,r],q)=>{const j=beach||!q||q>2||ua?0:(hash(a[0]*8+ox,a[1]*8+oz,q)%100/100-.5)*.5;return[a[0]+va[0]*(d+j),(r?ya+y+(q===1?ua:q?0:ua*.4):y)+j*.5,a[1]+va[1]*(d+j)]}),pb=prof.map(([d,y,r],q)=>{const j=beach||!q||q>2||ub?0:(hash(b[0]*8+ox,b[1]*8+oz,q)%100/100-.5)*.5;return[b[0]+vb[0]*(d+j),(r?yb+y+(q===1?ub:q?0:ub*.4):y)+j*.5,b[1]+vb[1]*(d+j)]});
      for(let q=0;q<3;q++){const s0=prof[q][0]/4,s1=prof[q+1][0]/4;up(B,[pa[q],pb[q],pb[q+1],pa[q+1]],[[w/4,s0],[(w+len)/4,s0],[(w+len)/4,s1],[w/4,s1]],lay,0,hash(k,n)&255,[nn[0],beach?3:.8,nn[1]],beach?1:q===0?1:.8)}
      w+=len}})}
function piers(B,c,ox,oz){if(!c)return;for(const q of c.piers){let p=q.p;if(p.length<6)continue;if(area(p)<0)p=rev(p);const y=T.h(ox+p[0],oz+p[1]);if(q.t==='b')prism(B,p,-1.6,y,L.rock,L.rock,0,7,1);else prism(B,p,-1.2,y+.02,L.concrete,L.wood,0,7,1)}}

/** centre line of a raised edge, subdivided, with deck height, distance and sideways normal (to the right) */
export function deckLine(e){
  const P=[],k0=G.p0[e],k1=G.p0[e+1],h0=G.hot[e];let s=0;
  for(let k=k0;k<k1-1;k++){const ax=G.px[k],az=G.pz[k],bx=G.px[k+1],bz=G.pz[k+1],l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(l/14)),ha=G.ph[h0+k-k0],hb=G.ph[h0+k-k0+1],op=G.pd[h0+k-k0]&G.pd[h0+k-k0+1];
    for(let m=0;m<n;m++){const t=m/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,h=ha+(hb-ha)*t;P.push({x,z,h,y:T.h(x,z)+h,s:s+l*t,op})}s+=l}
  const x=G.px[k1-1],z=G.pz[k1-1],h=G.ph[h0+k1-1-k0];P.push({x,z,h,y:T.h(x,z)+h,s,op:0});
  P.forEach((p,k)=>{const a=P[Math.max(0,k-1)],b=P[Math.min(P.length-1,k+1)];let dx=b.x-a.x,dz=b.z-a.z;const q=Math.hypot(dx,dz)||1;p.rx=-dz/q;p.rz=dx/q});
  return P}
const pr={};
function overlaps(e,x,z,y,list){for(const f of list){if(f===e)continue;project(G,f,x,z,pr);if(pr.d<G.hw[f]-.25&&Math.abs(T.h(x,z)+pr.h-y)<1.3)return true}return false}
function decks(B,D,i,j,W){
  const ox=i*CELL,oz=j*CELL,near=G.near(ox+CELL/2,oz+CELL/2,CELL/2+30).filter(e=>G.hot[e]>=0&&!G.cut[e]);if(!near.length)return;
  const ground=[];for(const e of near){const P=deckLine(e),hw=G.hw[e],fl=paintFlags(G,e),kc=G.cls[e]*10;let nextPier=16;
    for(let k=0;k<P.length-1;k++){const a=P[k],b=P[k+1],mx=(a.x+b.x)/2-ox,mz=(a.z+b.z)/2-oz;const own=mx>=0&&mx<CELL&&mz>=0&&mz<CELL,open=a.op;
      if(own&&Math.max(a.h,b.h)>.05){
        const lift=.03,A=[a.x-ox,a.y+lift,a.z-oz],C=[b.x-ox,b.y+lift,b.z-oz],off=(p,q,d,y=0)=>[q[0]+p.rx*d,q[1]+y,q[2]+p.rz*d];
        // carriageway
        const v=D.n;for(const[p,q,u]of[[a,A,-1],[a,A,1],[b,C,1],[b,C,-1]]){const g=off(p,q,u*(hw+.35));D.v.push(g[0],g[1],g[2],u*(hw+.35),p.s,hw,G.len[e],G.trimA[e],G.trimB[e],kc,fl,1);D.n++}D.x.push(v,v+2,v+3,v,v+1,v+2);
        for(const g of[-1,1]){ // sides: parapet outside, inside and top
          const o=g*(hw+.65),q=g*(hw+.32),pa=off(a,A,o),pb=off(b,C,o),ia=off(a,A,q),ib=off(b,C,q),dep=open?1.35:0,l=b.s-a.s;
          const bar=Math.min(a.h,b.h)>.3&&!overlaps(e,(ia[0]+ib[0])/2+ox,(ia[2]+ib[2])/2+oz,(a.y+b.y)/2,near),t=bar?.92:0,ya=open?pa[1]-dep:T.h(pa[0]+ox,pa[2]+oz)-.6,yb=open?pb[1]-dep:T.h(pb[0]+ox,pb[2]+oz)-.6,rn=[a.rx*g,0,a.rz*g];
          up(B,[[pa[0],ya,pa[2]],[pb[0],yb,pb[2]],[pb[0],pb[1]+t,pb[2]],[pa[0],pa[1]+t,pa[2]]],[[a.s/4,0],[b.s/4,0],[b.s/4,(pb[1]+t-yb)/4],[a.s/4,(pa[1]+t-ya)/4]],L.concrete,0,3,rn,.85);
          if(bar){up(B,[ia,ib,[ib[0],ib[1]+t,ib[2]],[ia[0],ia[1]+t,ia[2]]],[[a.s/4,0],[b.s/4,0],[b.s/4,.22],[a.s/4,.22]],L.concrete,0,3,[-rn[0],0,-rn[2]],.9);
            up(B,[[ia[0],ia[1]+t,ia[2]],[ib[0],ib[1]+t,ib[2]],[pb[0],pb[1]+t,pb[2]],[pa[0],pa[1]+t,pa[2]]],[[a.s/4,0],[b.s/4,0],[b.s/4,.1],[a.s/4,.1]],L.concrete,0,3,[0,1,0],1);
            if(W)W.push(ia[0],ia[2],ib[0],ib[2],open?Math.min(a.y,b.y)-1:Math.min(ya,yb),Math.max(a.y,b.y)+1.1)}}
        if(open){const l0=off(a,A,-(hw+.65),-1.35),r0=off(a,A,hw+.65,-1.35),r1=off(b,C,hw+.65,-1.35),l1=off(b,C,-(hw+.65),-1.35);up(B,[l0,r0,r1,l1],[[0,a.s/4],[hw/2,a.s/4],[hw/2,b.s/4],[0,b.s/4]],L.concrete,0,3,[0,-1,0],.5)}
      }
      while(nextPier<b.s){if(own&&open&&nextPier>=a.s){const t=(nextPier-a.s)/((b.s-a.s)||1),x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t-1.35;if(a.h>2.6){
            let ok=true;for(const f of G.near(x,z,14)){if(G.hot[f]>=0&&G.ph[G.hot[f]]>1)continue;project(G,f,x,z,pr);if(pr.d<G.hw[f]+hw*.55+1){ok=false;break}}
            if(ok){const gy=T.h(x,z)-5;box(B,x-ox,z-oz,a.rx,a.rz,hw*.92,.85,y-1.1,y,L.concrete,0,3,1,true);for(const u of hw>5?[-hw*.5,hw*.5]:[0])cyl(B,x-ox+a.rx*u,z-oz+a.rz*u,gy,y-1.1,.85,.85,9,L.concrete,0,3,1,false,.6)}}}
        nextPier+=32}
    }}}

// ------------------------------------------------------------------ roads below ground
/** trench, walls, roof and lamps of the underpasses. Kinds: 0 wall, 1 parapet, 2 roof, 3 lamp, 4 beam over the mouth, 5 height limit */
function sunken(D,U,i,j,W){
  const ox=i*CELL,oz=j*CELL,inn=(x,z)=>x>=ox&&x<ox+CELL&&z>=oz&&z<oz+CELL,at=(p,u,y)=>[p.x+p.rx*u,y,p.z+p.rz*u];
  const quad=(P,n,R,k,H,A)=>{const e=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],g=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]],d=(e[1]*g[2]-e[2]*g[1])*n[0]+(e[2]*g[0]-e[0]*g[2])*n[1]+(e[0]*g[1]-e[1]*g[0])*n[2],v=U.n;
    for(let m=0;m<4;m++){U.v.push(P[m][0]-ox,P[m][1],P[m][2]-oz,n[0],n[1],n[2],R[m][0],R[m][1],k,H[m]??H,A[m]??A);U.n++}if(d>0)U.x.push(v,v+1,v+2,v,v+2,v+3);else U.x.push(v,v+2,v+1,v,v+3,v+2)};
  for(const e of G.cuts){const P=trench(G,T,e);if(!P.some(p=>inn(p.x,p.z)))continue;const hw=G.hw[e],fl=paintFlags(G,e),kc=G.cls[e]*10;
    const mouth=(p,f)=>{ // f -1: looking back along the road, 1: looking forward
      const a=-(p.w[0]+(p.o[0]?p.c[0]/2:p.c[0])),b=p.w[1]+(p.o[1]?p.c[1]/2:p.c[1]),y0=p.ty-ROOF,y1=p.ty+RAIL,n=[p.dx*f,0,p.dz*f],q={...p,x:p.x-p.dx*f*CAP,z:p.z-p.dz*f*CAP};
      quad([at(p,a,y0),at(p,b,y0),at(p,b,y1),at(p,a,y1)],n,[[a,0],[b,0],[b,y1-y0],[a,y1-y0]],4,y1-y0,1);quad([at(p,a,y1),at(p,b,y1),at(q,b,y1),at(q,a,y1)],[0,1,0],[[a,0],[b,0],[b,.3],[a,.3]],1,1,1);
      quad([at(q,a,p.ty-.3),at(q,b,p.ty-.3),at(q,b,y1),at(q,a,y1)],[-n[0],0,-n[2]],[[a,-.3],[b,-.3],[b,RAIL],[a,RAIL]],1,1,1);for(const[u,g]of[[a,-1],[b,1]])quad([at(p,u,p.ty-.3),at(q,u,p.ty-.3),at(q,u,y1),at(p,u,y1)],[p.rx*g,0,p.rz*g],[[0,-.3],[.3,-.3],[.3,RAIL],[0,RAIL]],1,1,1);
      if(f<0){const s=.52,y=p.ty-.02,o={...p,x:p.x-p.dx*.04,z:p.z-p.dz*.04};quad([at(o,-s,y-s),at(o,s,y-s),at(o,s,y+s),at(o,-s,y+s)],n,[[-1,-1],[1,-1],[1,1],[-1,1]],5,1,1)}
      const A=at(p,a,0),B=at(p,b,0);W.push(A[0]-ox,A[2]-oz,B[0]-ox,B[2]-oz,y0,y1+.15)};
    for(let k=0;k<P.length-1;k++){const a=P[k],b=P[k+1];if(!inn((a.x+b.x)/2,(a.z+b.z)/2))continue;const cov=a.cov,deep=p=>Math.min(1,-p.h/6),w=D.n;
      for(const[p,u]of[[a,-a.w[0]],[a,a.w[1]],[b,b.w[1]],[b,-b.w[0]]]){const g=at(p,u,p.y);D.v.push(g[0]-ox,g[1],g[2]-oz,u,p.s,hw,G.len[e],G.trimA[e],G.trimB[e],kc,fl,cov?.7:.999-.28*deep(p));D.n++}D.x.push(w,w+2,w+3,w,w+1,w+2);
      const ta=cov?a.ty-ROOF:a.ty+a.rail,tb=cov?b.ty-ROOF:b.ty+b.rail,ha=ta-a.y,hb=tb-b.y,c=cov?100:0;
      for(const g of[-1,1]){const i=g<0?0:1,ua=g*a.w[i],ub=g*b.w[i],va=g*(a.w[i]+a.c[i]),vb=g*(b.w[i]+b.c[i]),n=[-g*a.rx,0,-g*a.rz],A=at(a,ua,0),B=at(b,ub,0);
        quad([at(a,ua,a.y-.15),at(b,ub,b.y-.15),at(b,ub,tb),at(a,ua,ta)],n,[[a.s,-.15],[b.s,-.15],[b.s,hb],[a.s,ha]],0,[ha+c,hb+c,hb+c,ha+c],cov?.72:[1-.5*deep(a),1-.5*deep(b),1,1]);
        if(Math.min(a.h,b.h)<-.25)W.push(A[0]-ox,A[2]-oz,B[0]-ox,B[2]-oz,Math.min(a.y,b.y)-1,cov?Math.min(ta,tb)-.1:Math.max(ta,tb)+.15);
        if(!cov&&a.o[i]!==2&&b.o[i]!==2){quad([at(a,ua,ta),at(b,ub,tb),at(b,vb,tb),at(a,va,ta)],[0,1,0],[[a.s,0],[b.s,0],[b.s,.3],[a.s,.3]],1,1,1);
          if(!a.o[i])quad([at(a,va,a.y-.15),at(b,vb,b.y-.15),at(b,vb,tb),at(a,va,ta)],[g*a.rx,0,g*a.rz],[[a.s,a.y-.15-a.ty],[b.s,b.y-.15-b.ty],[b.s,tb-b.ty],[a.s,ta-a.ty]],1,1,1)}}
      if(cov){const l=p=>-p.w[0],r=p=>p.w[1],L=Math.min(a.w[0],a.w[1])-.95;quad([at(a,l(a),a.ty-ROOF),at(a,r(a),a.ty-ROOF),at(b,r(b),b.ty-ROOF),at(b,l(b),b.ty-ROOF)],[0,-1,0],[[a.s,l(a)],[a.s,r(a)],[b.s,r(b)],[b.s,l(b)]],2,1,.6);
        quad([at(a,l(a)-CAP,a.ty-.45),at(a,r(a)+CAP,a.ty-.45),at(b,r(b)+CAP,b.ty-.45),at(b,l(b)-CAP,b.ty-.45)],[0,1,0],[[a.s,0],[a.s,0],[b.s,0],[b.s,0]],2,1,1);
        for(let m=Math.ceil(a.s/6)*6;m<b.s;m+=6)for(const g of[-1,1]){const t=(m-a.s)/(b.s-a.s),p={...a,x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},q={...p,x:p.x+a.dx*1.7,z:p.z+a.dz*1.7},y=a.ty+(b.ty-a.ty)*t-ROOF-.05;quad([at(p,g*L-.14,y),at(p,g*L+.14,y),at(q,g*L+.14,y),at(q,g*L-.14,y)],[0,-1,0],[[0,-1],[0,1],[1,1],[1,-1]],3,1,1)}
        if(!k||!P[k-1].cov)mouth(a,-1);if(!b.cov)mouth(b,1)}}}}

// ------------------------------------------------------------------ plants and street furniture
function furnish(i,j,c,O){ // returns {trees:[x,y,z,scale,type], props:[x,y,z,heading,type]} in cell coordinates
  const ox=i*CELL,oz=j*CELL,TR=[],PR=[],r=rng(hash(i,j,3)),y=(x,z)=>T.h(ox+x,oz+z),tk=TRK.length>0&&race(ox,oz,30),cu=G.cuts.length>0&&G.near(ox+CELL/2,oz+CELL/2,CELL/2+20).some(e=>G.cut[e]),low=(x,z)=>cu&&overTrench(G,ox+x,oz+z),ponds=c?c.use.filter(u=>MADE[u.t]===5):[],pool=(x,z)=>{for(const u of ponds)if(inPoly(u.r,x,z))return true;return false},close=l=>l.filter(q=>Math.abs(q[0]-ox-CELL/2)<CELL/2+q[2]&&Math.abs(q[1]-oz-CELL/2)<CELL/2+q[2]),clr=close(CLEAR),mgr=close(MANGROVE),hit=(l,x,z)=>l.some(q=>Math.hypot(ox+x-q[0],oz+z-q[1])<q[2]),tree=(x,z,s,t)=>{if(clr.length&&hit(clr,x,z))return;if(tk&&trackDist(ox+x,oz+z)<14||ponds.length&&pool(x,z)||low(x,z))return;TR.push(x,y(x,z),z,s,t)},inn=(x,z)=>x>=0&&z>=0&&x<CELL&&z<CELL;
  if(c&&c.trees)for(let k=0;k<c.trees.length;k+=2){const x=c.trees[k],z=c.trees[k+1];if(!(O.get(x,z)&3))tree(x,z,.8+r()*.45,r()<.72?0:2)}
  const pits=c?c.use.filter(u=>u.t===2):[],field=pits.map(u=>frame(u.r[0].p)).filter(f=>f.hu*f.hv*4>6000),onField=(x,z)=>{for(const f of field)if(Math.abs((x-f.cx)*f.ux+(z-f.cz)*f.uz)<f.hu+34&&Math.abs((z-f.cz)*f.ux-(x-f.cx)*f.uz)<f.hv+34)return true;return false},farms=c?c.use.filter(u=>u.t===3):[],parks=c?c.use.filter(u=>u.t===1||u.t===11):[],at=(l,x,z)=>{for(const u of l)if(inPoly(u.r,x,z))return true;return false};
  if(c)for(let a=0;a<51;a++)for(let b=0;b<51;b++){const x=a*10+2+r()*8,z=b*10+2+r()*8,g=green(ox+x,oz+z);if(g<.1)continue;if(r()>g*2.1)continue;if(mgr.length&&hit(mgr,x,z)&&!(O.get(x,z)&3)){for(let k=0;k<4;k++)tree(x+r()*6-3,z+r()*6-3,1.25+r()*.9,3);continue}if(O.get(x,z)&7||!isLand(c,x,z)||pits.length&&(at(pits,x,z)||onField(x,z)))continue;
      const f=at(farms,x,z),q=r();if(f){tree(x,z,.75+r()*.5,q<.85?0:2);if(g>.3&&r()<.6)tree(x+3+r()*3,z+3+r()*3,.7+r()*.4,q<.5?0:3)}else if(at(parks,x,z)){if(q<.45)tree(x,z,.8+r()*.4,q<.2?0:q<.32?1:2)}else tree(x,z,.65+r()*.5,q<.42?0:q<.8?2:3)}
  // rows along the roads
  const p={};for(const e of G.near(ox+CELL/2,oz+CELL/2,CELL/2)){const cl=G.cls[e],len=G.len[e];if(cl>6||len<25)continue;const raised=G.hot[e]>=0&&!G.cut[e],urban=G.side[e]>0,dirOK=!G.oneway[e]||(G.dir[e*4]>0||(G.dir[e*4]===0&&G.dir[e*4+1]>0)),med=G.med[e]>=.9&&cl<=4;
    const put=(s,u,t,h=0)=>{along(G,e,s,p);if(p.h<-.05)return;const x=p.x-p.dz*u-ox,z=p.z+p.dx*u-oz;if(!inn(x,z)||p.h<.3&&low(x,z))return;if(t<0){if(p.h<.3&&!(O.get(x,z)&3))tree(x,z,.85+r()*.3,-1-t)}else PR.push(x,y(x,z)+p.h,z,Math.atan2(p.dz,p.dx)+h,t)};
    const s0=G.trimA[e]+9,s1=len-G.trimB[e]-9;
    if(med&&dirOK){for(let s=s0+hash(e,1)%11;s<s1;s+=40)put(s,-(G.hw[e]+G.med[e]),11);if(G.med[e]>=1.4&&!raised&&hash(G.name[e]+5,2)%4)for(let s=s0+6;s<s1;s+=13)put(s,-(G.hw[e]+G.med[e]),hash(G.name[e],1)%3===0?-2:-1)}
    else if(!med&&(urban||cl<=3||raised)&&cl<=6&&(!G.link[e]||raised))for(let s=s0+hash(e,1)%15;s<s1;s+=cl<=4?34:42)put(s,G.hw[e]+(raised?.45:.8),10);
    if(urban&&cl===5&&hash(e,4)%5===0&&len>60)put(len*.5+7,G.hw[e]+.9,0);
    if(urban&&cl>=2&&cl<=4&&hash(e,6)%4===0&&len>80)put(len*.4,G.hw[e]+1.5,2);
    if((cl===2||cl===3||cl===1)&&hash(e,8)%5===0&&len>70)put(len*.62,G.hw[e]+G.side[e]+3.2,3);
  }
  return{TR,PR}}

// parked cars: x, y, z, heading, seed
function parked(i,j,c,O){const ox=i*CELL,oz=j*CELL,K=[],r=rng(hash(i,j,11)),p={};
  const put=(x,z,h)=>{if(x<0||z<0||x>=CELL||z>=CELL)return;K.push(x,T.h(ox+x,oz+z),z,h,r());const c=Math.cos(h),s=Math.sin(h);for(const g of[-2,0,2])O.mark(x+c*g,z+s*g,8)};
  if(c)for(const u of c.use){if(u.t!==4)continue;const f=frame(u.r[0].p);if(f.hv<4)continue;const big=f.hu*f.hv>250;
    for(let a=Math.ceil(-f.hu/2.6);a*2.6<f.hu;a++)for(let b=Math.floor((-f.hv-5)/16.5);b*16.5<f.hv+5;b++)for(const[q,d]of[[2.5,1],[7.5,-1]]){const lu=a*2.6+1.3,lv=b*16.5-5+q;if(Math.abs(lv)>f.hv-2||r()>(big?.42:.6))continue;const x=f.cx+f.ux*lu-f.uz*lv,z=f.cz+f.uz*lu+f.ux*lv;let ok=true;for(const g of[-2.2,0,2.2]){const X=x-f.uz*g,Z=z+f.ux*g;if(O.get(X,Z)&11||!inPoly(u.r,X,Z)){ok=false;break}}if(ok)put(x,z,Math.atan2(f.ux*d,-f.uz*d))}}
  for(const e of G.near(ox+CELL/2,oz+CELL/2,CELL/2)){const cl=G.cls[e];if(cl<5||cl>8||G.hot[e]>=0||G.len[e]<22||G.hw[e]<2.4||(G.flags[e]&34)||G.side[e]===0&&cl!==8)continue;
    const s1=G.len[e]-G.trimB[e]-6;for(let s=G.trimA[e]+6+r()*4;s<s1;s+=6.3){for(const g of[-1,1]){if(r()>.27)continue;along(G,e,s,p);const u=g*(G.hw[e]+.15),x=p.x-p.dz*u-ox,z=p.z+p.dx*u-oz,X=p.x-p.dz*g*(G.hw[e]+9)-ox,Z=p.z+p.dx*g*(G.hw[e]+9)-oz;if(O.get(x,z)&9||!(O.get(X,Z)&1))continue;put(x,z,Math.atan2(p.dz,p.dx)+(g<0?Math.PI:0))}}}
  return new Float32Array(K)}

// villa yard walls: low walls set two metres off the house wherever that strip is free
function yards(B,c,O,ox,oz,R,W){for(const b of c.bld){if(b.t!==0||!b.rect||b.h>13)continue;const[w,d,a]=b.rect;if(w*d<90||w*d>700)continue;const s=hash(b.x*4,b.z*4,1);if(s%7===0)continue;const ux=Math.cos(a),uz=Math.sin(a),g=2.6,p=rect(b.x,b.z,ux,uz,w/2+g,d/2+g),yb=T.h(ox+b.x,oz+b.z),h=yb+1.75+(s%5)*.12,t=TV.villa[s%TV.villa.length];
    const free=(x,z)=>x>1&&z>1&&x<CELL-1&&z<CELL-1&&!(O.get(x,z)&7);
    for(let k=0;k<8;k+=2){const m=(k+2)%8,ax=p[k],az=p[k+1],bx=p[m],bz=p[m+1],l=Math.hypot(bx-ax,bz-az),ex=(bx-ax)/l,ez=(bz-az)/l,nx=ez,nz=-ex;let ok=true;for(let q=.5;q<l;q+=1.9)if(!free(ax+ex*q,az+ez*q)){ok=false;break}if(!ok)continue;
      let st=99;R.near((ax+bx)/2+nx*6,(az+bz)/2+nz*6,12,(D,qx,qz,hw)=>{st=Math.min(st,D-hw)});const parts=st<7&&l>8?[[0,l*.5-1.9],[l*.5+1.9,l]]:[[0,l]];
      for(const[u,v]of parts){const cx=ax+ex*(u+v)/2,cz=az+ez*(u+v)/2;box(B,cx,cz,ex,ez,(v-u)/2+.1,.11,yb-.3,h,L.plain,t,s&255,1);W.push(ax+ex*u,az+ez*u,ax+ex*v,az+ez*v,yb-1,h)}
      if(parts.length>1)for(const u of[l*.5-1.9,l*.5+1.9])box(B,ax+ex*u,az+ez*u,ex,ez,.26,.26,yb-.3,h+.35,L.plain,t,s&255,1)}}}

// signed distance to the shore in quarter metres, 2 m grid, + on land
function shore(c){if(!c)return null;if(c.all)return null;const N=256,I=1e6,m=new Uint8Array(N*N);
  const fill=p=>{for(let r=0;r<N;r++){const z=r*2+1,xs=[];for(let a=0,n=p.length,b=n-2;a<n;b=a,a+=2)if((p[a+1]>z)!==(p[b+1]>z))xs.push((p[b]-p[a])*(z-p[a+1])/(p[b+1]-p[a+1])+p[a]);xs.sort((a,b)=>a-b);for(let q=0;q+1<xs.length;q+=2)for(let w=Math.max(0,Math.ceil((xs[q]-1)/2));w<N&&w*2+1<xs[q+1];w++)m[r*N+w]^=1}};
  for(const l of c.land)for(const r of l)fill(r.p);for(const q of c.piers){const k=m.slice();m.fill(0);fill(q.p);for(let a=0;a<m.length;a++)m[a]|=k[a]}
  const D=v=>{const f=new Float64Array(N*N);for(let k=0;k<f.length;k++)f[k]=m[k]===v?0:I;const g=new Float64Array(N),d=new Float64Array(N),V=new Int32Array(N),Z=new Float64Array(N+1);
    const run=()=>{let k=0;V[0]=0;Z[0]=-I;Z[1]=I;for(let q=1;q<N;q++){let s;do{const w=V[k];s=(g[q]+q*q-g[w]-w*w)/(2*q-2*w)}while(s<=Z[k]&&--k>-1);k++;V[k]=q;Z[k]=s;Z[k+1]=I}k=0;for(let q=0;q<N;q++){while(Z[k+1]<q)k++;const w=q-V[k];d[q]=w*w+g[V[k]]}};
    for(let x=0;x<N;x++){for(let z=0;z<N;z++)g[z]=f[z*N+x];run();for(let z=0;z<N;z++)f[z*N+x]=d[z]}
    for(let z=0;z<N;z++){for(let x=0;x<N;x++)g[x]=f[z*N+x];run();for(let x=0;x<N;x++)f[z*N+x]=d[x]}return f};
  const a=D(0),b=D(1),o=new Uint8Array(N*N);for(let k=0;k<o.length;k++){const v=m[k]?Math.sqrt(a[k])*2-1:-(Math.sqrt(b[k])*2-1);o[k]=Math.max(0,Math.min(255,Math.round(v*4)+128))}return o}

// what the ground is made of, 4 m grid: 0 dirt, 1 paved, 2 grass, 3 soft sand, 4 rock, 5 pond
const MADE=[0,2,2,2,1,0,3,4,1,0,5,2,0,1,1,1,1,3,1,1,3];
function surface(c){const N=128,m=new Uint8Array(N*N).fill(c.bld.length<12?3:0),t=new Uint8Array(N*N);
  for(const u of c.use){t.fill(0);for(const ring of u.r){const p=ring.p;for(let r=0;r<N;r++){const z=r*4+2,xs=[];for(let a=0,n=p.length,b=n-2;a<n;b=a,a+=2)if((p[a+1]>z)!==(p[b+1]>z))xs.push((p[b]-p[a])*(z-p[a+1])/(p[b+1]-p[a+1])+p[a]);xs.sort((a,b)=>a-b);for(let q=0;q+1<xs.length;q+=2)for(let w=Math.max(0,Math.ceil((xs[q]-2)/4));w<N&&w*4+2<xs[q+1];w++)t[r*N+w]^=1}}
    const k=MADE[u.t]??0;for(let a=0;a<t.length;a++)if(t[a])m[a]=k}
  for(const l of c.land)for(const R of l){const p=R.p,n=p.length/2;for(let k=0;k<n;k++){if(!R.f[k])continue;const x=p[k*2],z=p[k*2+1],m1=(k+1)%n,X=p[m1*2],Z=p[m1*2+1],L=Math.hypot(X-x,Z-z);for(let s=0;s<=L;s+=4){const cx=(x+(X-x)*s/(L||1))/4,cz=(z+(Z-z)*s/(L||1))/4;for(let b=Math.max(0,Math.floor(cz-9));b<Math.min(N,cz+9);b++)for(let a=Math.max(0,Math.floor(cx-9));a<Math.min(N,cx+9);a++)m[b*N+a]=6}}}
  return m}

// raised kerb stones along the carriageways, broken where another road crosses
function kerbs(Q,i,j,R){const ox=i*CELL,oz=j*CELL;for(const e of G.near(ox+CELL/2,oz+CELL/2,CELL/2)){const cl=G.cls[e],sd=G.side[e],md=G.med[e],hw=G.hw[e];if(cl>8||G.flags[e]&34||(sd<.05&&md<.1))continue;const h0=G.hot[e],k0=G.p0[e],k1=G.p0[e+1]-1,bw=cl>0&&cl<5;
    const N=[];for(let k=k0;k<=k1;k++){const a=Math.max(k0,k-1),b=Math.min(k1,k+1);let dx=G.px[b]-G.px[a],dz=G.pz[b]-G.pz[a];const q=Math.hypot(dx,dz)||1;N.push([-dz/q,dx/q])}
    for(const g of[-1,1]){if(g>0?sd<.05:Math.max(md>.1?1:0,sd)<.05)continue;let al=0;
      for(let k=k0;k<k1;k++){const ax=G.px[k]-ox,az=G.pz[k]-oz,bx=G.px[k+1]-ox,bz=G.pz[k+1]-oz,l=Math.hypot(bx-ax,bz-az);if(l<.05)continue;const mx=(ax+bx)/2,mz=(az+bz)/2,hiR=h0>=0&&(Math.max(G.ph[h0+k-k0],G.ph[h0+k+1-k0])>.05||Math.min(G.ph[h0+k-k0],G.ph[h0+k+1-k0])<-.02);
        if(mx>=0&&mz>=0&&mx<CELL&&mz<CELL&&!hiR){const n=Math.max(1,Math.round(l/1.4)),na=N[k-k0],nb=N[k+1-k0],P=(t,o)=>{const x=na[0]+(nb[0]-na[0])*t,z=na[1]+(nb[1]-na[1])*t;return[ax+(bx-ax)*t+x*g*o,az+(bz-az)*t+z*g*o]};let from=-1;const fr=[];for(let m=0;m<=n;m++){const c=P(m/n,hw+.1);let q=true;R.near(c[0],c[1],9,(d,qx,qz,w,c2,f)=>{if(f!==e&&c2<9&&d<w+.12)q=false});fr.push(q)}
          for(let m=0;m<=n;m++){const ok=m<n&&fr[m]&&fr[m+1];
            if(ok&&from<0)from=m;if(from>=0&&(!ok||m-from>=12)){const t0=from/n,t1=m/n,B=Q[(mx>CELL/2?1:0)+(mz>CELL/2?2:0)],a=P(t0,hw+.01),b=P(t1,hw+.01),c=P(t1,hw+.17),d=P(t0,hw+.17),ya=T.h(a[0]+ox,a[1]+oz),yb=T.h(b[0]+ox,b[1]+oz),u0=(al+l*t0)/4,u1=(al+l*t1)/4,ly=bw?L.kerb:L.concrete,tn=bw?0:30,H=.125,nx=na[0]*g,nz=na[1]*g;
              up4(B,a,b,ya-.12,yb-.12,ya+H,yb+H,u0,u1,0,.45,ly,tn,-nx,-nz);up4(B,d,c,ya-.12,yb-.12,ya+H,yb+H,u0,u1,0,.45,ly,tn,nx,nz);up(B,[[a[0],ya+H,a[1]],[b[0],yb+H,b[1]],[c[0],yb+H,c[1]],[d[0],ya+H,d[1]]],[[u0,.5],[u1,.5],[u1,.95],[u0,.95]],ly,tn,3,[0,1,0],1);from=ok?m:-1}}}
        al+=l}}}}
const up4=(B,a,b,ya,yb,Ya,Yb,u0,u1,v0,v1,l,t,nx,nz)=>up(B,[[a[0],ya,a[1]],[b[0],yb,b[1]],[b[0],Yb,b[1]],[a[0],Ya,a[1]]],[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],l,t,3,[nx,0,nz],.85);
// ------------------------------------------------------------------ products
/** everything that is visible from far away */
export function base(i,j){
  const c=cell(i,j),ox=i*CELL,oz=j*CELL,far=new Buf(4096),st=new Buf(1024),D={v:[],x:[],n:0},U={v:[],x:[],n:0},o={},tr=[];
  if(c)for(const b of c.bld){const A=b.rect?b.rect[0]*b.rect[1]:Math.abs(area(b.p));if(A<26||(b.t===7&&A<60))continue;building(far,b,ox,oz,1,null)}
  coast(st,c,ox,oz);piers(st,c,ox,oz);const W=[];decks(st,D,i,j,W);sunken(D,U,i,j,W);
  const O=occupancy(i,j,c),f=furnish(i,j,c,O);
  const put=(k,b)=>{const q=b.out();if(q){o[k]=q;tr.push(q.P.buffer,q.N.buffer,q.U.buffer,q.I.buffer,q.X.buffer)}};put('far',far);put('st',st);
  if(D.n){o.deck={v:new Float32Array(D.v),x:new Uint32Array(D.x)};tr.push(o.deck.v.buffer,o.deck.x.buffer)}
  if(U.n){o.cut={v:new Float32Array(U.v),x:new Uint32Array(U.x)};tr.push(o.cut.v.buffer,o.cut.x.buffer)}
  for(const[k,a]of[['trees',f.TR],['props',f.PR],['rails',W]])if(a.length){o[k]=new Float32Array(a);tr.push(o[k].buffer)}
  return[o,tr]}
/** full detail, collision shapes and everything a player on foot can touch */
export function near(i,j,hi){
  const c=cell(i,j),ox=i*CELL,oz=j*CELL,o={},tr=[],O=occupancy(i,j,c),q=[new Buf(8192),new Buf(8192),new Buf(8192),new Buf(8192)],R=roadHash(i,j),ctx={R,hi,shops:[],signs:[],homes:[]},W=[],ao=[];
  if(c){for(const b of c.bld)building(q[(b.x>CELL/2?1:0)+(b.z>CELL/2?2:0)],b,ox,oz,0,ctx);
    yards(q[0],c,O,ox,oz,R,W);
    const ring=[],off=[0],info=[];for(const b of c.bld){if(b.t===12||b.t===13&&false)continue;const y=T.h(ox+b.x,oz+b.z);let rr=0;for(let k=0;k<b.p.length;k+=2){ring.push(b.p[k],b.p[k+1]);rr=Math.max(rr,Math.hypot(b.p[k]-b.x,b.p[k+1]-b.z))}off.push(ring.length/2);info.push(b.x,b.z,rr,y,y+Math.max(2.4,b.h),b.t);
      if(b.h>2)for(let k=0;k<b.p.length;k+=2){const m=(k+2)%b.p.length;ao.push(b.p[k],b.p[k+1],b.p[m],b.p[m+1])}}
    if(info.length){o.ring=new Float32Array(ring);o.off=new Uint32Array(off);o.info=new Float32Array(info);tr.push(o.ring.buffer,o.off.buffer,o.info.buffer)}
    const s=shore(c);if(s){o.shore=s;tr.push(s.buffer)}o.surf=surface(c);tr.push(o.surf.buffer)}
  kerbs(q,i,j,R);if(ctx.shops.length){o.shops=new Float32Array(ctx.shops);tr.push(o.shops.buffer)}if(ctx.homes.length){o.homes=new Float32Array(ctx.homes);tr.push(o.homes.buffer)}if(ctx.signs.length){o.signs=new Float32Array(ctx.signs);tr.push(o.signs.buffer)}
  q.forEach((b,k)=>{const g=b.out();if(g){o['b'+k]=g;tr.push(g.P.buffer,g.N.buffer,g.U.buffer,g.I.buffer,g.X.buffer)}});
  o.cars=parked(i,j,c,O);tr.push(o.cars.buffer);
  if(ao.length){o.ao=new Float32Array(ao);tr.push(o.ao.buffer)}if(W.length){o.walls=new Float32Array(W);tr.push(o.walls.buffer)}
  return[o,tr]}
/** tall buildings only, for the skyline */
export function skyline(minH=30){const R=[];for(const[k]of TXT){const[i,j]=k.split(',').map(Number),s=TXT.get(k).split('|',3)[2];if(!s)continue;const c=tidy(places(decodeCell(TXT.get(k)))),B=new Buf(256);for(const b of c.bld){if(b.h>=minH||(b.t===8&&area(b.p)>250))building(B,b,i*CELL,j*CELL,1,null)}const q=B.out();if(q)R.push({i,j,g:q})}return R}
