// Hand-modelled landmarks of Bahrain, placed on their real footprints. Runs in the worker.
import{L,SIZE}from'./layers.js';
import{Buf,wall,flat,rect,prism,box,cyl,lathe,dome,inset,area,rev}from'./geom.js';
import earcut from'../vendor/earcut.js';
import{more}from'./landmarks2.js';
const SZ=[];for(const n in L)SZ[L[n]]=SIZE[n]||[4,4];

/** vertical flat panel with holes; pts in (metres along u, height) */
function panel(B,ox,oz,ux,uz,pts,holes,l,t,s=0,f=1,ao=1){const co=[],ho=[];for(const p of pts)co.push(...p);for(const h of holes||[]){ho.push(co.length/2);for(const p of h)co.push(...p)}const ix=earcut(co,ho.length?ho:null,2),q=SZ[l],i=B.n,nx=uz,nz=-ux;
  for(let k=0;k<co.length;k+=2)B.v(ox+ux*co[k],co[k+1],oz+uz*co[k],nx,0,nz,-co[k]/q[0],co[k+1]/q[1],l,t,s,f,ao);
  for(let k=0;k<ix.length;k+=3){const a=ix[k],b=ix[k+1],c=ix[k+2],w=(co[b*2]-co[a*2])*(co[c*2+1]-co[a*2+1])-(co[c*2]-co[a*2])*(co[b*2+1]-co[a*2+1]);if(w>0)B.tri(i+a,i+c,i+b);else B.tri(i+a,i+b,i+c)}}
const arch=(c,w,y0,h,n=12,pt=1.25)=>{const P=[[c-w/2,y0],[c-w/2,y0+h-w*.5*pt]];for(let k=1;k<n;k++){const a=Math.PI*(1-k/n);P.push([c+Math.cos(a)*w/2,y0+h-w*.5*pt+Math.pow(Math.sin(a),.85)*w*.5*pt])}P.push([c+w/2,y0+h-w*.5*pt],[c+w/2,y0]);return P};
/** stacked rings joined by faces; rings = [[y, Float32Array]] with equal point counts, positive orientation */
function loft(B,R,l,t,s=0,f=0,o={}){const n=R[0][1].length/2,q=SZ[l],U=[0];for(let k=0;k<n;k++){const p=R[0][1],m=(k+1)%n;U.push(U[k]+Math.hypot(p[m*2]-p[k*2],p[m*2+1]-p[k*2+1]))}const su=Math.max(1,Math.round(U[n]/q[0]))/U[n],y0=R[0][0];
  for(let j=0;j<R.length-1;j++){const[ya,a]=R[j],[yb,b]=R[j+1];for(let k=0;k<n;k++){const m=(k+1)%n,A=[a[k*2],ya,a[k*2+1]],C=[a[m*2],ya,a[m*2+1]],D=[b[m*2],yb,b[m*2+1]],E=[b[k*2],yb,b[k*2+1]];let e=[C[0]-A[0],0,C[2]-A[2]],g=[E[0]-A[0],yb-ya,E[2]-A[2]];if(Math.hypot(e[0],e[2])<.02)e=[D[0]-E[0],0,D[2]-E[2]];let N=[g[1]*e[2]-g[2]*e[1],g[2]*e[0]-g[0]*e[2],g[0]*e[1]-g[1]*e[0]];const w=Math.hypot(...N)||1;N=N.map(v=>v/w);
      const nn=o.smooth?P=>{const x=P[0]-o.smooth[0],z=P[2]-o.smooth[1],h=Math.hypot(x,z)||1;return[x/h*.999,N[1],z/h*.999]}:()=>N;const i=B.n,put=(P,u)=>B.v(...P,...nn(P),-u*su,(P[1]-y0)/q[1],l,t,s,f);put(C,U[k+1]);put(A,U[k]);put(E,U[k]);put(D,U[k+1]);B.quad(i,i+1,i+2,i+3)}}
  if(o.cap!==undefined){const[y,p]=R[R.length-1];flat(B,p,y,o.cap,t,s,1)}}
const strut=(B,a,b,r,l,t)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],q=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dz)||1e-3,sx=-dz/h,sz=dx/h,ux=-dx*dy/(h*q),uy=h/q,uz=-dz*dy/(h*q),n=6,i=B.n;for(let k=0;k<=n;k++){const c=Math.cos(k/n*6.283),s=Math.sin(k/n*6.283),x=sx*c+ux*s,y=uy*s,z=sz*c+uz*s;B.v(a[0]+x*r,a[1]+y*r,a[2]+z*r,x,y,z,k/n,0,l,t,0,1);B.v(b[0]+x*r,b[1]+y*r,b[2]+z*r,x,y,z,k/n,q/4,l,t,0,1)}for(let k=0;k<n;k++){const g=i+k*2;const P=B.P;B.quad(g,g+1,g+3,g+2)}};
const ell=(cx,cz,ux,uz,a,b,n,p=2)=>{const o=new Float32Array(n*2);for(let k=0;k<n;k++){const t=k/n*6.28318,c=Math.cos(t),s=Math.sin(t),e=2/p,x=Math.sign(c)*Math.pow(Math.abs(c),e)*a,z=Math.sign(s)*Math.pow(Math.abs(s),e)*b;o[k*2]=cx+ux*x-uz*z;o[k*2+1]=cz+uz*x+ux*z}return o};
const STONE=11,SANDY=6;
function merlons(B,ax,az,bx,bz,y,t,w=.9,h=.8,d=.35){const l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.floor(l/(w*2))),ux=(bx-ax)/l,uz=(bz-az)/l;for(let k=0;k<n;k++){const c=(k+.5)*l/n;box(B,ax+ux*c,az+uz*c,ux,uz,w/2,d/2,y,y+h,L.plain,t,3,1)}}
function fwall(B,ax,az,bx,bz,th,y0,y1,t,cren=true){const l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l;box(B,(ax+bx)/2,(az+bz)/2,ux,uz,l/2,th/2,y0,y1,L.plain,t,5,1,false,L.roof);if(cren)for(const g of[1,-1])merlons(B,ax-uz*g*(th/2-.2),az+ux*g*(th/2-.2),bx-uz*g*(th/2-.2),bz+ux*g*(th/2-.2),y1,t)}
function rtower(B,x,z,r,y0,y1,t){lathe(B,x,z,[[r*1.12,y0],[r,y0+(y1-y0)*.4],[r*.96,y1],[r*1.04,y1+.15],[r*1.04,y1+.5]],18,L.plain,t,7,1);const c=new Float32Array(36);for(let k=0;k<18;k++){c[k*2]=x+Math.cos(k/18*6.283)*r;c[k*2+1]=z+Math.sin(k/18*6.283)*r}flat(B,c,y1+.1,L.roof,t,3,1);for(let k=0;k<11;k++){const a=k/11*6.283;box(B,x+Math.cos(a)*r*.98,z+Math.sin(a)*r*.98,-Math.sin(a),Math.cos(a),.5,.2,y1+.5,y1+1.35,L.plain,t,3,1)}
  for(let k=0;k<7;k++){const a=k/7*6.283+.3;box(B,x+Math.cos(a)*r*1.0,z+Math.sin(a)*r*1.0,-Math.sin(a),Math.cos(a),.14,.06,y0+(y1-y0)*.62,y0+(y1-y0)*.62+.9,L.concrete,31,3,1)}}

// ordinary buildings whose centre falls in these circles give way to the models below: [x, z, radius]
export const REPLACED=[[2615,-8669,20],[3195,-9292,80],[2464,-9119,45],[2333,-9053,40],[3234,-10124,62],[2759,-10083,36],[4881,-7000,75],[4881,-9437,88],[4927,-9612,62],[968,-8252,96],[-124,-5826,26],[-3869,13297,30],[1307,4208,36],[-2925,-8613,112],[7573,-10887,30],[-21859,-3312,24],[3264,17901,40]];
export function landmarks(T){
  const out=[],solid=[];
  const mk=(name,x,z,range,fn,near)=>{const B=new Buf(1024),y=T.h(x,z),S=(P,y0,y1)=>solid.push({p:Array.from(P,(v,k)=>v+(k&1?z:x)),y0:y+y0,y1:y+y1});const an=fn(B,0,S,y)||{};const g=B.out();out.push({name,x,z,y,range,g,near:!!near,...an})};
  const D=a=>[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)];

  mk('bab',2615,-8669,2600,(B,y,S)=>{const[u,w]=D(152);const P=(a,b)=>[u*a-w*b,w*a+u*b]; // b>0 looks at the old customs square
    const t=4,W=29.5,d=7,h=8.4;
    for(const g of[-1,1]){const c=P(g*(W+7.5)/2,0),hw=(W-7.5)/2;const R=rect(c[0],c[1],u,w,hw,d);S(R,-1,h);
      for(let k=0;k<8;k+=2){const m=(k+2)%8,len=Math.hypot(R[m]-R[k],R[m+1]-R[k+1]);wall(B,R[k],R[k+1],R[m],R[m+1],y-.4,y+4.6,0,Math.round(len/6),0,1,L.msqG,t,9,0,.6,1);wall(B,R[k],R[k+1],R[m],R[m+1],y+4.6,y+h,0,Math.round(len/8*2)/2,.02,.47,L.vU1,t,9)}
      const Q=inset(R,-.35);prism(B,Q,y+h,y+h+.5,L.plain,L.roof,1,2,1,true);for(let k=0;k<8;k+=2){const m=(k+2)%8;merlons(B,Q[k],Q[k+1],Q[m],Q[m+1],y+h+.5,1,1,.75,.3)}
      const e=P(g*W,0);box(B,e[0],e[1],u,w,1.7,d+.7,y-.4,y+h+2.2,L.plain,1,2,1);dome(B,e[0],e[1],y+h+2.2,1.55,12,5,L.crown,30,0,1,.3);S(rect(e[0],e[1],u,w,1.7,d+.7),-1,h+2)}
    const H=13.2,gw=7.6;for(const g of[1,-1]){const o=P(gw*g,(d+1)*g);panel(B,o[0],o[1],-u*g,-w*g,[[0,y-.4],[gw*2,y-.4],[gw*2,y+H],[0,y+H]],[arch(gw,6.6,y-.39,8.9).reverse()],L.plain,1,4);
      const r0=arch(gw,7.7,y-.4,9.7),r1=arch(gw,6.6,y-.4,8.9);const q=P(gw*g,(d+1.25)*g);panel(B,q[0],q[1],-u*g,-w*g,[...r0,...r1.slice().reverse()],null,L.crown,27,4);
      for(const c of[-5.7,5.7]){const a=P(c*g,(d+1.05)*g);box(B,a[0],a[1],u,w,.55,.12,y+3.2,y+6.8,L.msq,0,2,1)}
      const n=P(0,(d+1.12)*g);box(B,n[0],n[1],u,w,3.6,.1,y+10,y+11.3,L.crown,28,3,1)}
    // passage through the arch
    const A=arch(0,6.6,y-.4,8.9);for(let k=0;k<A.length-1;k++){const a=A[k],b=A[k+1],p=P(a[0],-d-1),q=P(b[0],-d-1),r=P(b[0],d+1),s=P(a[0],d+1),i=B.n,nx=-(b[1]-a[1]),ny=(b[0]-a[0]),l=Math.hypot(nx,ny)||1,X=-nx/l,Y=-ny/l;for(const[v,yy,c]of[[p,a[1],0],[q,b[1],1],[r,b[1],1],[s,a[1],0]])B.v(v[0],yy,v[1],u*X,Y,w*X,c,(v===r||v===s)?4:0,L.plain,1,4,1,.75);B.quad(i,i+1,i+2,i+3)}
    for(const g of[-1,1]){const c=P(g*5.6,0),R=rect(c[0],c[1],u,w,2.1,d+1);S(R,-1,H);const e=P(g*gw,0);wall(B,...(g>0?[...P(gw,-d-1),...P(gw,d+1)]:[...P(-gw,d+1),...P(-gw,-d-1)]),y+h,y+H,0,2,0,1,L.plain,1,4,1)}
    const R=rect(0,0,u,w,gw+.35,d+1.35);prism(B,R,y+H,y+H+.6,L.plain,L.roof,1,3,1,true);for(let k=0;k<8;k+=2){const m=(k+2)%8;merlons(B,R[k],R[k+1],R[m],R[m+1],y+H+.6,1,1.1,.9,.35)}
    return{flag:[[0,H+.6,0,9]]}});

  mk('bwtc',3195,-9292,40000,(B,y,S)=>{const[u,w]=D(149),P=(a,b)=>[u*a-w*b,w*a+u*b];
    const pod=rect(0,0,u,w,69,24);prism(B,pod,y-1,y+11,L.mall,L.roof,12,5,0);S(pod,-1,11);const pod2=rect(0,0,u,w,50,17);prism(B,pod2,y+11,y+17,L.gA,L.roof,0,5,0);
    for(const g of[-1,1]){const R=[];for(let j=0;j<=22;j++){const t=j/22,y1=y+t*240,out=17+31*Math.pow(1-Math.pow(t,1.75),.92),inn=16.5+1.5*t,dd=(21*Math.pow(1-t,.62)+1.4);const pts=[];const add=(a,b)=>{const q=P(a*g,b);pts.push(q[0],q[1])};add(inn,-dd*.62);add(inn,dd);for(let k=1;k<=6;k++){const a=k/7;add(inn+(out-inn)*Math.sin(a*1.5708),dd*Math.cos(a*2.2)*.98-(a*dd*.05))}let q=new Float32Array(pts);if(area(q)<0)q=rev(q);R.push([y1,q])}
      // outer curved glass, white inner spine
      loft(B,R,L.gA,0,7+g,0,{cap:L.crown});const s=P(g*30,0);S(rect(s[0],s[1],u,w,15,17),0,240);
      for(let j=0;j<22;j++){const t=j/22,t2=(j+1)/22,f=q=>17+31*Math.pow(1-Math.pow(q,1.75),.92),a=P(g*(f(t)*.98+.3),0),b=P(g*(f(t2)*.98+.3),0);strut(B,[a[0],y+t*240,a[1]],[b[0],y+t2*240,b[1]],.8,L.crown,0)}}
    const turb=[];for(const h of[60,97,134]){const a=P(-17.5,0),b=P(17.5,0);strut(B,[a[0],y+h,a[1]],[b[0],y+h,b[1]],1.7,L.crown,0);turb.push([...P(0,3.2).flatMap((v,k)=>k?[h,v]:[v])])}
    return{turb,dir:149,beacons:[[...P(-18,0),241],[...P(18,0),241]]}});

  for(const[n,x,z,hu,hv,g]of[['bfhE',2464,-9119,37,17,1],['bfhW',2333,-9053,35,13.5,-1]])mk(n,x,z,40000,(B,y,S)=>{const[u,w]=D(62),R=[],hs=[0,.55,.8,1];const ring=(k,sl)=>{const a=hu*k,b=hv*k,o=[];for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]])o.push(u*a*p-w*b*q,w*a*p+u*b*q);return new Float32Array(o)};
    const base=rect(0,0,u,w,hu+8,hv+9);prism(B,base,y-1,y+14,L.lob,L.roof,4,3,0);S(base,-1,14);S(ring(1),0,250);
    const A=ring(1),C=ring(.93);loft(B,[[y+14,A],[y+205,C]],L.gA,0,9,0);
    // raked crown
    const H=[205,205,205,205].map((v,k)=>y+v+((k===1||k===2)===(g>0)?55:18));for(let k=0;k<4;k++){const m=(k+1)%4,ax=C[k*2],az=C[k*2+1],bx=C[m*2],bz=C[m*2+1],l=Math.hypot(bx-ax,bz-az),nx=(bz-az)/l,nz=-(bx-ax)/l,i=B.n;B.v(bx,y+205,bz,nx,0,nz,0,0,L.gA,0,9);B.v(ax,y+205,az,nx,0,nz,l/6,0,L.gA,0,9);B.v(ax,H[k],az,nx,0,nz,l/6,(H[k]-y-205)/7.6,L.gA,0,9);B.v(bx,H[m],bz,nx,0,nz,0,(H[m]-y-205)/7.6,L.gA,0,9);B.quad(i,i+1,i+2,i+3)}
    const i=B.n;for(let k=0;k<4;k++)B.v(C[k*2],H[k],C[k*2+1],0,.85,0,k&1?6:0,k>1?6:0,L.crown,0,2,1);B.quad(i,i+3,i+2,i+1);
    for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[0,1]]){const a=[u*hu*p-w*hv*q,w*hu*p+u*hv*q],b=a.map(v=>v*.93),k=p===0?36:(p>0)===(g>0)?55:18;strut(B,[a[0],y+14,a[1]],[b[0],y+205+k,b[1]],1.1,L.crown,0)}
    return{beacons:[[0,0,250]]}});

  mk('four',3234,-10124,40000,(B,y,S)=>{const[u,w]=D(37),P=(a,b)=>[u*a-w*b,w*a+u*b];const pod=rect(0,0,u,w,27,32);prism(B,pod,y-1,y+13,L.lob,L.roof,4,3,0);S(pod,-1,13);S(rect(0,0,u,w,21,20),0,236);
    for(const g of[-1,1]){const c=P(g*14.5,0),R=rect(c[0],c[1],u,w,6.5,20);loft(B,[[y+13,R],[y+212,R]],L.gC,4,5+g,0,{cap:L.roof});for(const q of[-1,1]){const a=P(g*21,q*20);box(B,a[0],a[1],u,w,.9,.9,y+13,y+236,L.crown,0,2,1)}}
    const core=P(0,0);box(B,core[0],core[1],u,w,8.2,9,y+13,y+212,L.gB,0,4,0,false,L.roof);
    const top=rect(0,0,u,w,22,20.5);prism(B,top,y+206,y+212,L.crown,-1,0,2,1,true);loft(B,[[y+212,top],[y+230,inset(top,-1)]],L.gA,0,3,0);prism(B,inset(top,-1),y+230,y+236,L.crown,L.roof,0,2,1);
    for(const q of[-1,1])for(let k=0;k<3;k++){const y0=y+20+k*62,y1=y0+62,a=P(-8,q*20.4),b=P(8,q*20.4);strut(B,[a[0],y0,a[1]],[b[0],y1,b[1]],.8,L.crown,0);strut(B,[b[0],y0,b[1]],[a[0],y1,a[1]],.8,L.crown,0)}
    cyl(B,0,0,y+236,y+268,.9,.2,6,L.crown,0,2,1,false);return{beacons:[[0,0,268]]}});

  mk('united',2759,-10083,40000,(B,y,S)=>{const pod=rect(-3,-5,...D(79),36,31);prism(B,pod,y-1,y+15,L.lob,L.roof,4,3,0);S(pod,-1,15);S(rect(0,0,...D(79),15,15),0,189);const R=[];for(let j=0;j<=42;j++){const t=j/42,[u,w]=D(79+t*165),k=1-.10*t;R.push([y+15+t*170,ell(0,0,u,w,21*k,21*k,12,5)])}loft(B,R,L.gA,0,4,0,{cap:L.roof});
    for(let c=0;c<4;c++)for(let j=0;j<42;j++){const f=t=>{const a=(79+t*165+45+c*90)*Math.PI/180,r=(1-.10*t)*21*1.235;return[Math.cos(a)*r,y+15+t*170,Math.sin(a)*r]};strut(B,f(j/42),f((j+1)/42),.55,L.crown,0)}
    cyl(B,0,0,y+185,y+197,.5,.1,5,L.crown,0,2,1,false);return{beacons:[[0,0,197]]}});

  mk('fateh',4881,-7000,40000,(B,y,S)=>{const[u,w]=D(66),P=(a,b)=>[u*a-w*b,w*a+u*b],t=2; // b>0 towards the qibla
    const hall=rect(...P(0,18),u,w,29,29);S(hall,-1,14);const arc=(R,y0,y1)=>{for(let k=0;k<R.length;k+=2){const m=(k+2)%R.length,l=Math.hypot(R[m]-R[k],R[m+1]-R[k+1]);wall(B,R[k],R[k+1],R[m],R[m+1],y0,y1,0,Math.max(1,Math.round(l/6)),0,1,L.msqG,t,6,0,.6,1)}};
    arc(hall,y-.5,y+6.5);for(let k=0;k<8;k+=2){const m=(k+2)%8;wall(B,hall[k],hall[k+1],hall[m],hall[m+1],y+6.5,y+13,0,10,0,1,L.msq,t,6)}const Q=inset(hall,-.4);prism(B,Q,y+13,y+13.9,L.plain,L.roof,1,2,1,true);for(let k=0;k<8;k+=2){const m=(k+2)%8;merlons(B,Q[k],Q[k+1],Q[m],Q[m+1],y+13.9,1,1.1,1,.4)}
    const c=P(0,18);prism(B,rect(c[0],c[1],u,w,16.5,16.5),y+13.9,y+18,L.msq,L.roof,t,2,0);cyl(B,c[0],c[1],y+18,y+23.5,13,13,28,L.msq,t,2,0,false);dome(B,c[0],c[1],y+23.5,12.7,32,12,L.crown,2,1,1,.12);cyl(B,c[0],c[1],y+36.6,y+41,.35,.08,6,L.crown,27,2,1,false);
    for(const a of[-1,1])for(const b of[-1,1]){const q=P(a*22,18+b*22);cyl(B,q[0],q[1],y+13.9,y+15.6,3.5,3.5,14,L.msq,t,2,1,false);dome(B,q[0],q[1],y+15.6,3.4,14,6,L.crown,2,1,1,.2)}
    // courtyard arcade
    for(const[a,b,hu,hv]of[[-27,-28,2.6,18],[27,-28,2.6,18],[0,-45,29.6,2.6]]){const q=P(a,b),R=rect(q[0],q[1],u,w,hu,hv);arc(R,y-.4,y+6);prism(B,inset(R,-.2),y+6,y+6.7,L.plain,L.roof,1,2,1,true);S(R,-1,6.5)}
    for(const a of[-1,1]){const q=P(a*29,-45);prism(B,rect(q[0],q[1],u,w,3,3),y-.5,y+24,L.msq,L.plain,t,2,1);S(rect(q[0],q[1],u,w,3,3),-1,60);cyl(B,q[0],q[1],y+24,y+48,2.3,2.1,14,L.msq,t,2,1,false);lathe(B,q[0],q[1],[[2.1,y+47],[3.5,y+49],[3.5,y+50.2]],14,L.crown,1,2,2);cyl(B,q[0],q[1],y+49,y+60,1.6,1.4,12,L.msq,t,2,1,false);lathe(B,q[0],q[1],[[1.4,y+59.6],[2.1,y+61],[1.7,y+63],[.7,y+66],[.1,y+68.5],[.05,y+71]],12,L.crown,27,2,1)}
    return{}});

  mk('museum',4881,-9437,3500,(B,y,S)=>{const[u,w]=D(69),P=(a,b)=>[u*a-w*b,w*a+u*b];const bx=(a,b,hu,hv,h,l=L.crown,t=0)=>{const q=P(a,b),R=rect(q[0],q[1],u,w,hu,hv);prism(B,R,y-.6,y+h,l,L.roof,t,3,1);S(R,-1,h)};
    bx(-32,-8,34,30,9);bx(28,-14,24,26,11.5);bx(62,10,17,20,8);bx(-4,24,22,14,7.5);bx(-60,20,14,18,6.5);bx(28,24,10,10,13);const q=P(-4,38.2);box(B,q[0],q[1],u,w,14,.3,y-.3,y+6,L.lob,0,2,0);for(let k=-3;k<=3;k++){const c=P(-4+k*5.4,43);box(B,c[0],c[1],u,w,.45,.45,y-.5,y+7,L.crown,0,2,1,false,-1)}const c=P(-4,41);box(B,c[0],c[1],u,w,20,4,y+7,y+7.9,L.crown,0,2,1,true);return{flag:[[...P(44,48),0,14]].map(([a,b,,h])=>[a,0,b,h])}});

  mk('theatre',4927,-9612,3500,(B,y,S)=>{const[u,w]=D(69),P=(a,b)=>[u*a-w*b,w*a+u*b];const roof=rect(0,0,u,w,64.5,38);prism(B,roof,y+14,y+15.6,L.crown,L.crown,25,2,1,true);const g=rect(0,0,u,w,44,25);prism(B,g,y-1,y+14,L.gC,-1,0,3,0);S(g,-1,14);const c=rect(-6,0,u,w,21,17);prism(B,c,y+14,y+24,L.wood,L.crown,25,2,1);
    for(let k=-5;k<=5;k++)for(const s of[-1,1]){const q=P(k*12,s*35);cyl(B,q[0],q[1],y-2,y+14,.28,.28,7,L.crown,0,2,1,false)}for(const s of[-1,1])for(let k=-2;k<=2;k++){const q=P(s*61,k*14);cyl(B,q[0],q[1],y-2,y+14,.28,.28,7,L.crown,0,2,1,false)}return{}});

  for(const[n,x,z,a,hu,hv,h,t]of[['luluG',925,-8201,33,14.5,24,200,27],['luluS',928,-8293,61,24.5,13.5,200,0],['luluB',1003,-8245,2,20.5,12.5,160,31]])mk(n,x,z,40000,(B,y,S)=>{const[u,w]=D(a);const pod=rect(0,0,u,w,hu+5,hv+5);prism(B,pod,y-1,y+9,L.lob,L.roof,4,3,0);S(pod,-1,9);S(rect(0,0,u,w,hu,hv),0,h);const R=[];for(let j=0;j<=12;j++){const k=j/12;R.push([y+9+k*(h-24),ell(0,0,u,w,hu,hv,20,3.4)])}for(let j=1;j<=6;j++){const k=j/6;R.push([y+h-15+k*15,ell(0,0,u,w,hu*Math.sqrt(1-k*k*.82),hv*Math.sqrt(1-k*k*.82),20,3.4)])}
    loft(B,R,L.rU0,0,t,0,{cap:L.crown,smooth:[0,0]});for(const g of[-1,1]){const q=Math.max(hu,hv)===hu?[u*0-w*(hv+.2)*g,w*0+u*(hv+.2)*g]:[u*(hu+.2)*g,w*(hu+.2)*g];box(B,q[0],q[1],u,w,Math.max(hu,hv)===hu?2.6:.6,Math.max(hu,hv)===hu?.6:2.6,y+9,y+h-4,L.crown,t,2,1)}return{beacons:[[0,0,h+1]]}});

  mk('khamis',-122,-5828,2500,(B,y,S)=>{const[u,w]=D(77),P=(a,b)=>[u*a-w*b,w*a+u*b],t=11;const R=rect(0,0,u,w,17,12);for(let k=0;k<8;k+=2){const m=(k+2)%8,l=Math.hypot(R[m]-R[k],R[m+1]-R[k+1]),dx=(R[m]-R[k])/l,dz=(R[m+1]-R[k+1])/l,n=Math.floor(l/4.6),H=[];for(let q=0;q<n;q++)if((q+k)%5!==2)H.push(arch((q+.5)*l/n,2.5,y-.39,3.1,8).reverse());const top=[[0,y-.4],[l,y-.4],[l,y+4.4]];for(let q=6;q>0;q--)top.push([l*q/7,y+4.1+((q*37+k*11)%10)/10*.9-(q===3?1.2:0)]);top.push([0,y+4.4]);panel(B,R[k],R[k+1],dx,dz,top,H,L.plain,t,5);const ox=-dz*.7,oz=dx*.7;panel(B,R[m]+ox,R[m+1]+oz,-dx,-dz,top.map(([a,b])=>[l-a,b]).reverse(),H.map(h=>h.map(([a,b])=>[l-a,b]).reverse()),L.plain,t,5);S(rect((R[k]+R[m])/2+ox/2,(R[k+1]+R[m+1])/2+oz/2,dx,dz,l/2,.35),-1,3.4)}
    for(let a=-2;a<=2;a++)for(let b=-1;b<=1;b++){const q=P(a*6,b*6);cyl(B,q[0],q[1],y-.3,y+2.2+((a*7+b*3+20)%5)*.35,.42,.38,9,L.plain,t,3,1)}
    for(const g of[-1,1]){const q=P(g*14.6,-g*9.4);prism(B,rect(q[0],q[1],u,w,1.9,1.9),y-.4,y+5,L.plain,L.roof,t,3,1);S(rect(q[0],q[1],u,w,1.9,1.9),-1,24);lathe(B,q[0],q[1],[[1.65,y+5],[1.35,y+16],[1.9,y+16.6],[1.95,y+17.7]],14,L.plain,t,3,1);lathe(B,q[0],q[1],[[1.05,y+16.6],[.95,y+21.4],[1.2,y+21.7],[.8,y+23.2],[.05,y+24.4]],12,L.plain,t,3,1);for(let k=0;k<6;k++){const a=k/6*6.28;box(B,q[0]+Math.cos(a)*1.02,q[1]+Math.sin(a)*1.02,-Math.sin(a),Math.cos(a),.22,.05,y+18.4,y+20.4,L.concrete,31,3,1)}}
    return{}});

  mk('sakhir',-3869,13297,9000,(B,y,S)=>{S(ell(0,0,1,0,18,18,12),-1,46);cyl(B,0,0,y-.5,y+6,18,18,28,L.lob,4,3,0);cyl(B,0,0,y+6,y+36,10.5,10.5,24,L.gA,0,3,0,false);for(let k=0;k<8;k++){const r=15.5-.6*Math.abs(k-3.5);lathe(B,0,0,[[r,y+8+k*3.7],[r+.2,y+8.4+k*3.7],[r,y+8.9+k*3.7],[10,y+9+k*3.7]],28,L.crown,1,3,1);lathe(B,0,0,[[10,y+8+k*3.7],[r,y+8+k*3.7]],28,L.crown,14,3,1)}
    lathe(B,0,0,[[19,y+38],[14,y+39.5],[8,y+43],[3,y+49],[.4,y+56]],16,L.plain,0,3,1);lathe(B,0,0,[[.4,y+55],[3,y+48],[8,y+42],[14,y+38.7],[19,y+37.6]].reverse().map(([r,h])=>[r,h]),16,L.plain,14,3,1);for(let k=0;k<8;k++){const a=k/8*6.283;strut(B,[Math.cos(a)*13,y+30,Math.sin(a)*13],[Math.cos(a)*17.5,y+38,Math.sin(a)*17.5],.25,L.crown,0)}return{flag:[[0,56,0,8]]}});

  mk('riffa',1307,4208,5000,(B,y,S,Y)=>{const[u,w]=D(58),P=(a,b)=>[u*a-w*b,w*a+u*b],t=6,H=7.2,Q=[[-22,-22],[22,-22],[22,22],[-22,22]].map(p=>P(...p));for(let k=0;k<4;k++){const a=Q[k],b=Q[(k+1)%4],dx=(b[0]-a[0])/44,dz=(b[1]-a[1])/44;if(k===0){const m1=[a[0]+dx*19.6,a[1]+dz*19.6],m2=[a[0]+dx*24.4,a[1]+dz*24.4];fwall(B,...a,...m1,1.4,y-1.5,y+H,t);fwall(B,...m2,...b,1.4,y-1.5,y+H,t);S(rect((a[0]+m1[0])/2,(a[1]+m1[1])/2,dx,dz,9.8,.7),-2,H);S(rect((b[0]+m2[0])/2,(b[1]+m2[1])/2,dx,dz,9.8,.7),-2,H);const c=[(m1[0]+m2[0])/2,(m1[1]+m2[1])/2];box(B,c[0],c[1],dx,dz,2.4,.8,y+4.6,y+H+1.4,L.plain,t,3,1,true)}else{fwall(B,...a,...b,1.4,y-1.5,y+H,t);S(rect((a[0]+b[0])/2,(a[1]+b[1])/2,dx,dz,22,.7),-2,H)}}
    Q.forEach((q,k)=>{if(k===2){prism(B,rect(q[0],q[1],u,w,3.6,3.6),y-1.5,y+10.5,L.plain,L.roof,t,3,1);const R=rect(q[0],q[1],u,w,3.7,3.7);for(let m=0;m<8;m+=2)merlons(B,R[m],R[m+1],R[(m+2)%8],R[(m+3)%8],y+10.5,t);S(R,-2,11)}else{rtower(B,q[0],q[1],3.7,y-1.5,y+9.4,t);S(ell(q[0],q[1],1,0,3.8,3.8,8),-2,10)}});
    for(const[a,b,hu,hv]of[[0,16.6,14,4],[-16.6,0,4,10],[16.6,-3,4,9]]){const c=P(a,b),R=rect(c[0],c[1],u,w,hu,hv);for(let k=0;k<8;k+=2){const m=(k+2)%8,l=Math.hypot(R[m]-R[k],R[m+1]-R[k+1]);wall(B,R[k],R[k+1],R[m],R[m+1],y-.4,y+4,0,Math.round(l/6),0,1,L.oG0,t,3,1,.6,1)}flat(B,R,y+4,L.roof,t,3,1);S(R,-1,4)}
    return{flag:[[...P(22,22),10.5,9]].map(([a,b,h,l])=>[a,h,b,l])}});

  mk('qalat',-2925,-8613,6000,(B,y,S)=>{const[u,w]=D(3),P=(a,b)=>[u*a-w*b,w*a+u*b],t=6,H=11;
    const O=[[-78,-46],[-92,-60],[-70,-56],[-14,-52],[-4,-62],[8,-52],[66,-54],[90,-62],[80,-42],[76,0],[92,10],[78,20],[74,44],[88,62],[62,54],[4,52],[-8,60],[-18,50],[-66,52],[-92,62],[-82,42],[-86,4],[-78,-6]].map(p=>P(...p)).flat();let R=new Float32Array(O);if(area(R)<0)R=rev(R);const I=inset(R,4.5);
    for(let k=0;k<R.length;k+=2){const m=(k+2)%R.length,l=Math.hypot(R[m]-R[k],R[m+1]-R[k+1]);wall(B,R[k],R[k+1],R[m],R[m+1],y-2,y+H,0,l/4,0,(H+2)/4,L.plain,t,3,1,.6,1);wall(B,I[m],I[m+1],I[k],I[k+1],y-.5,y+H-1.2,0,l/4,0,H/4,L.plain,t,3,1,.6,1);const i=B.n;for(const[q,v]of[[R,k],[R,m],[I,m],[I,k]])B.v(q[v],y+H-1.2+(q===R?0:0),q[v+1],0,1,0,q[v]/8,q[v+1]/8,L.roof,t,3,1);B.quad(i,i+3,i+2,i+1);merlons(B,R[k],R[k+1],R[m],R[m+1],y+H,t,1.6,1.1,.7);const nx=(R[m+1]-R[k+1])/l,nz=-(R[m]-R[k])/l;if(!(k===22||k===24))S(rect((R[k]+R[m])/2-nx*2.2,(R[k+1]+R[m+1])/2-nz*2.2,(R[m]-R[k])/l,(R[m+1]-R[k+1])/l,l/2,2.2),-2,H-1.2)}
    // keep, towers and excavated rooms inside
    for(const[a,b,hu,hv,h]of[[-30,-8,26,20,8],[34,14,18,14,6.5]]){const c=P(a,b),Q=rect(c[0],c[1],u,w,hu,hv);for(let k=0;k<8;k+=2){const m=(k+2)%8;fwall(B,Q[k],Q[k+1],Q[m],Q[m+1],1.6,y-.5,y+h,t);const l=Math.hypot(Q[m]-Q[k],Q[m+1]-Q[k+1]);S(rect((Q[k]+Q[m])/2,(Q[k+1]+Q[m+1])/2,(Q[m]-Q[k])/l,(Q[m+1]-Q[k+1])/l,l/2,.8),-1,h);rtower(B,Q[k],Q[k+1],3.6,y-.5,y+h+2.2,t);S(ell(Q[k],Q[k+1],1,0,3.6,3.6,8),-1,h+2)}}
    for(let k=0;k<9;k++){const c=P(-62+k*15.5,34-((k*7)%3)*3);box(B,c[0],c[1],u,w,5.4,4.2,y-.3,y+1.1+(k%3)*.5,L.plain,t,3,1);}
    return{flag:[[...P(-56,-28),10.4,12]].map(([a,b,h,l])=>[a,h,b,l])}});

  mk('arad',7573,-10887,4000,(B,y,S)=>{const t=6,H=8,[u,w]=D(8),P=(a,b)=>[u*a-w*b,w*a+u*b];const Q=[[-17,-17],[17,-17],[17,17],[-17,17]].map(p=>P(...p));for(let k=0;k<4;k++){const a=Q[k],b=Q[(k+1)%4],dx=(b[0]-a[0])/34,dz=(b[1]-a[1])/34;if(k===2){const p=[a[0]+dx*15,a[1]+dz*15],q=[a[0]+dx*19,a[1]+dz*19];fwall(B,...a,...p,1.3,y-1,y+H,t);fwall(B,...q,...b,1.3,y-1,y+H,t);S(rect((a[0]+p[0])/2,(a[1]+p[1])/2,dx,dz,7.5,.7),-2,H);S(rect((b[0]+q[0])/2,(b[1]+q[1])/2,dx,dz,7.5,.7),-2,H);box(B,(p[0]+q[0])/2,(p[1]+q[1])/2,dx,dz,2,.75,y+4,y+H+1,L.plain,t,3,1,true)}else{fwall(B,...a,...b,1.3,y-1,y+H,t);S(rect((a[0]+b[0])/2,(a[1]+b[1])/2,dx,dz,17,.7),-2,H)}rtower(B,a[0],a[1],4.6,y-1,y+10.4,t);S(ell(a[0],a[1],1,0,4.7,4.7,10),-2,11)}
    const R=rect(0,0,u,w,25,25);for(let k=0;k<8;k+=2){const m=(k+2)%8,l=50,dx=(R[m]-R[k])/l,dz=(R[m+1]-R[k+1])/l;for(const[s,e]of k===4?[[0,22.5],[27.5,50]]:[[0,50]]){fwall(B,R[k]+dx*s,R[k+1]+dz*s,R[k]+dx*e,R[k+1]+dz*e,.8,y-1,y+2.6,t,false);S(rect(R[k]+dx*(s+e)/2,R[k+1]+dz*(s+e)/2,dx,dz,(e-s)/2,.4),-2,2.6)}}
    const c=P(-8,-9),q=rect(c[0],c[1],u,w,6,4.5);prism(B,q,y-.4,y+3.8,L.plain,L.roof,t,3,1);S(q,-1,3.8);return{flag:[[...P(-17,-17),10.4,8]].map(([a,b,h,l])=>[a,h,b,l])}});

  // wind towers (بادگير) over two old Muharraq houses
  for(const[n,x,z,a,h]of[['isa',6350,-10838,80,11],['siyadi',6337,-10931,64,11]])mk(n,x,z,1800,(B,y)=>{const[u,w]=D(a),t=2;box(B,0,0,u,w,2.3,2.3,y+h-1,y+h+7.4,L.plain,t,3,1);for(const[p,q]of[[1,0],[-1,0],[0,1],[0,-1]])for(let k=-1;k<=1;k++){const X=u*p*2.34-w*q*2.34+(-w*p+-u*q)*k*1.35,Z=w*p*2.34+u*q*2.34+(u*p-w*q)*k*1.35;box(B,X,Z,-w*p-u*q,u*p-w*q,.42,.05,y+h+2.2,y+h+6.4,L.concrete,31,3,1)}box(B,0,0,u,w,2.6,2.6,y+h+7.4,y+h+7.8,L.plain,1,3,1,true);return{}},true);

  mk('causeway',-21859,-3312,30000,(B,y,S)=>{S(ell(0,0,1,0,8,8,10),-1,60);lathe(B,0,0,[[8,y-.5],[6,y+7],[4.2,y+16],[3.6,y+44]],20,L.concrete,0,3,1);lathe(B,0,0,[[3.6,y+43],[12.5,y+49]],24,L.crown,0,3,1);cyl(B,0,0,y+49,y+53,12.6,12.9,24,L.gA,0,3,0,false);lathe(B,0,0,[[12.9,y+53],[13.4,y+53.6],[13,y+54.4],[6,y+56.5],[2,y+58]],24,L.crown,0,3,1);cyl(B,0,0,y+57.5,y+70,.6,.1,6,L.crown,0,3,1,false);return{beacons:[[0,0,70]]}});

  // refinery: distillation columns, chimneys and the flare
  mk('bapco',5821,4907,30000,(B,y,S)=>{const r=(a,b)=>((Math.sin(a*12.9+b*78.2)*43758.5)%1+1)%1;const smoke=[],flare=[];for(let k=0;k<16;k++){const x=(r(k,1)-.5)*420,z=(r(k,2)-.5)*340,h=22+r(k,3)*34,q=1.3+r(k,4)*1.6;cyl(B,x,z,y-1,y+h,q,q,12,L.tank,20,k,1,true);for(let j=1;j<5;j++)lathe(B,x,z,[[q+.1,y+h*j/5],[q+1,y+h*j/5+.05],[q+1,y+h*j/5+.25]],10,L.concrete,20,3,1);box(B,x+q+1.1,z,1,0,.3,.6,y-1,y+h*.96,L.mesh,0,3,1);S(ell(x,z,1,0,q+.6,q+.6,8),-2,h)}
    for(let k=0;k<3;k++){const x=-150+k*120,z=-190,h=58+k*9;cyl(B,x,z,y-1,y+h,3.2,2,14,L.concrete,0,3,1,false);lathe(B,x,z,[[2.1,y+h-10],[2.25,y+h-7],[2.1,y+h-4]],14,L.crown,29,3,1);S(ell(x,z,1,0,3.4,3.4,8),-2,h);smoke.push([x,h,z])}
    for(let k=0;k<14;k++){const a=[(r(k,5)-.5)*420,y+4+r(k,6)*4,(r(k,7)-.5)*330];strut(B,a,[a[0]+(k&1?90:0),a[1],a[2]+(k&1?0:90)],.45,L.tank,15)}
    const fx=250,fz=-60;cyl(B,fx,fz,y-1,y+64,.7,.5,8,L.crown,20,3,1,false);for(let k=0;k<3;k++){const a=k*2.094;strut(B,[fx+Math.cos(a)*7,y-1,fz+Math.sin(a)*7],[fx+Math.cos(a)*.6,y+60,fz+Math.sin(a)*.6],.16,L.crown,29)}flare.push([fx,65,fz]);return{smoke,flare}});
  mk('alba',5293,7489,30000,(B,y,S)=>{const smoke=[];for(let k=0;k<4;k++){const x=-240+k*150,z=k%2*160-60,h=70+k*8;cyl(B,x,z,y-1,y+h,3.6,2.4,14,L.concrete,0,3,1,false);for(let j=0;j<3;j++)lathe(B,x,z,[[2.5+.1*j,y+h-5-j*9],[2.66+.1*j,y+h-3-j*9],[2.5+.1*j,y+h-1-j*9]],14,L.crown,29,3,1);S(ell(x,z,1,0,3.8,3.8,8),-2,h);smoke.push([x,h,z])}return{smoke}});

  // bronze-age burial mounds of A'ali and Hamad Town
  for(const[n,x,z,c,q]of[['aali',-3355,-525,15,150],['hamad',-5054,3786,34,210]])mk(n,x,z,3000,(B,y,S,Y)=>{const r=(a,b)=>((Math.sin(a*91.7+b*47.3)*43758.5)%1+1)%1;for(let k=0;k<c;k++){const a=k*2.39996,d=q*Math.sqrt((k+.6)/c),X=Math.cos(a)*d,Z=Math.sin(a)*d,R=c<20?9+r(k,1)*8:5+r(k,1)*4,H=R*(.42+r(k,2)*.12),g=T.h(x+X,z+Z)-Y;const P=[[R*1.25,g-.5],[R*1.02,g+H*.22],[R*.78,g+H*.58],[R*.45,g+H*.9],[R*.14,g+H],[.02,g+H+.02]];lathe(B,X,Z,P,14,L.sand,11,k,1)}return{mounds:1}},true);

  mk('tree',3264,17901,1500,(B,y,S)=>{for(let k=0;k<44;k++){if(k%11===0)continue;const a=k/44*6.283;box(B,Math.cos(a)*25,Math.sin(a)*25,-Math.sin(a),Math.cos(a),1.72,.26,y-2.2,y-.30,L.plain,11,3,1);S(rect(Math.cos(a)*25,Math.sin(a)*25,-Math.sin(a),Math.cos(a),1.72,.26),-2.2,-.30)}return{lifeTree:[0,-.12,0]}},true);
  more(mk,T);
  return{list:out,solid};

}
export{panel,arch,loft,strut,ell};
