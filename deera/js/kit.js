// Everything a room is made of: solid shapes, pictures, soft light worked out once per visit, and the material that draws it.
import*as THREE from'../vendor/three.module.min.js';
import{mat,common as C}from'./shaders.js';
import{PL}from'./pics.js';
const PI=Math.PI,TAU=PI*2;
/** roughness, metal, light of its own, pattern code, close-up layer (255 = none) */
export const MT={paint:[.93,0,0,0,6],matte:[.82,0,0,0,255],plastic:[.34,0,0,0,255],gloss:[.10,0,0,0,255],paper:[.62,0,0,0,255],steel:[.30,1,0,0,255],chrome:[.08,1,0,0,255],brass:[.22,1,0,0,255],iron:[.46,.55,0,0,255],wood:[.40,0,0,0,8],raw:[.80,0,0,0,8],marble:[.09,0,0,0,9],stone:[.75,0,0,0,4],cloth:[.96,0,0,0,7],leather:[.44,0,0,0,11],carpet:[1,0,0,0,10],rubber:[.86,0,0,0,4],
  tile60:[.15,0,0,1,255],tile30:[.22,0,0,2,255],planks:[.36,0,0,3,8],slab:[.07,0,0,4,9],weave:[1,0,0,5,10],mirror:[.02,1,0,6,255],ceil:[.95,0,0,7,6],glaze:[.12,0,0,8,255],brick:[.9,0,0,9,4],metro:[.10,0,0,10,255],panel:[.52,0,0,12,8],fire:[1,0,1,11,255],lamp:[1,0,1,0,255],glow:[.6,0,.45,0,255],screen:[.12,0,.62,0,255],lit:[.5,0,.30,0,255]};
class Sink{constructor(c=6000){this.cap=c;this.f=new Float32Array(c*6);this.b=new Uint8Array(c*16);this.own=new Int16Array(c);this.dim=new Float32Array(c);this.n=0;this.x=new Uint32Array(c*3);this.m=0}
  grow(){const c=this.cap*2,g=(T,a,k)=>{const q=new T(c*k);q.set(a);return q};this.f=g(Float32Array,this.f,6);this.b=g(Uint8Array,this.b,16);this.own=g(Int16Array,this.own,1);this.dim=g(Float32Array,this.dim,1);this.cap=c}
  tri(a,b,c){if(this.m+3>this.x.length){const q=new Uint32Array(this.x.length*2);q.set(this.x);this.x=q}this.x[this.m++]=a;this.x[this.m++]=b;this.x[this.m++]=c}}
const hexc=new Map(),rgb8=h=>{let c=hexc.get(h);if(!c){const n=parseInt(h.slice(1),16);c=h.length===4?[(n>>8&15)*17,(n>>4&15)*17,(n&15)*17]:[n>>16,n>>8&255,n&255];hexc.set(h,c)}return c};
export class Kit{
  constructor(){this.O=new Sink(12000);this.G=new Sink(1500);this.s=this.O;this.M=[1,0,0,0, 0,1,0,0, 0,0,1,0];this.st=[];this.solid=[];this.occ=[];this.lights=[];this.spots=[];this.npcs=[];this.pads=[];this.own=-1;this.ng=0;this.dep=0;this.gd=-1;this.dim=1;this.sub=.55;this.b=.006;this.c=[255,255,255];this.mm=MT.matte;this.tex=null;this.W=6;this.D=8;this.H=3;this.x0=-3;this.x1=3;this.holes=[]}
  // ---------------------------------------------------------------- state
  /** move the pencil: everything drawn inside fn is placed at (x,y,z) and turned by ry; objects are drawn with their front towards +z */
  at(x,y,z,ry=0,fn,rx=0,rz=0,s=1){const A=this.M,cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx),cz=Math.cos(rz),sz=Math.sin(rz);
    // Ry·Rx·Rz
    const R=[cy*cz+sy*sx*sz,-cy*sz+sy*sx*cz,sy*cx, cx*sz,cx*cz,-sx, -sy*cz+cy*sx*sz,sy*sz+cy*sx*cz,cy*cx].map(v=>v*s),t=[x,y,z],N=new Array(12);for(let r=0;r<3;r++){for(let c=0;c<3;c++)N[r*4+c]=A[r*4]*R[c]+A[r*4+1]*R[3+c]+A[r*4+2]*R[6+c];N[r*4+3]=A[r*4]*t[0]+A[r*4+1]*t[1]+A[r*4+2]*t[2]+A[r*4+3]}
    const ow=this.own,gd=this.gd;this.M=N;this.dep++;fn(this);this.dep--;this.M=A;this.own=ow;this.gd=gd;return this}
  mt(m,c){this.mm=typeof m==='string'?MT[m]:m;if(c)this.c=rgb8(c);return this}
  col(c){this.c=rgb8(c);return this}
  /** a window into whatever wall stands there. This thing is drawn before the wall (order 4), then the opening closes the depth so that the wall stays away */
  hole(P){this.cut=this.cut||[];for(let i=1;i<P.length-1;i++)for(const q of[P[0],P[i],P[i+1]])this.cut.push(...this.w(...q));return this}
  /** where a local point ends up in the room */
  w(x,y,z){const m=this.M;return[m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]]}
  get yaw(){return Math.atan2(this.M[2],this.M[10])}
  glass(fn){this.s=this.G;fn(this);this.s=this.O;return this}
  /** things standing inside furniture get a little less light */
  within(i,dim,fn){const b=this.dim;this.dim=dim;fn(this);this.dim=b;return this}
  // ---------------------------------------------------------------- vertices and faces
  v(x,y,z,a,b,c,u=0,w=0,l=-1){const s=this.s;if(s.n>=s.cap)s.grow();const i=s.n++,m=this.M,F=s.f,B=s.b,k=i*6,q=i*16;F[k]=m[0]*x+m[1]*y+m[2]*z+m[3];F[k+1]=m[4]*x+m[5]*y+m[6]*z+m[7];F[k+2]=m[8]*x+m[9]*y+m[10]*z+m[11];F[k+3]=u;F[k+4]=w;F[k+5]=l;
    const X=m[0]*a+m[1]*b+m[2]*c,Y=m[4]*a+m[5]*b+m[6]*c,Z=m[8]*a+m[9]*b+m[10]*c,h=127.5/(Math.hypot(X,Y,Z)||1);B[q]=X*h+127.5;B[q+1]=Y*h+127.5;B[q+2]=Z*h+127.5;const o=this.c,t=this.mm;B[q+4]=o[0];B[q+5]=o[1];B[q+6]=o[2];B[q+7]=t[4];B[q+8]=t[0]*255;B[q+9]=t[1]*255;B[q+10]=t[2]*255;B[q+11]=t[3];B[q+12]=B[q+13]=B[q+14]=127;B[q+15]=255;s.own[i]=this.own;s.dim[i]=this.dim;return i}
  /** flat four-cornered face: bottom left, bottom right, top right, top left as seen from outside. p: picture [layer,[u0,v0,u1,v1]], t: size of a repeating picture */
  quad(A,B,D,E,o={}){const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=E[0]-A[0],vy=E[1]-A[1],vz=E[2]-A[2];let n=o.n||[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];const w=Math.hypot(ux,uy,uz),h=Math.hypot(vx,vy,vz),S=o.sub||this.sub,nu=Math.max(1,Math.min(60,Math.ceil(w/S-.01))),nv=Math.max(1,Math.min(60,Math.ceil(h/S-.01))),s=this.s,p=o.p,base=s.n,T=o.t,sw=o.turn!==undefined?o.turn:w>h;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=i/nu,b=j/nv,x=(A[0]*(1-a)+B[0]*a)*(1-b)+(E[0]*(1-a)+D[0]*a)*b,y=(A[1]*(1-a)+B[1]*a)*(1-b)+(E[1]*(1-a)+D[1]*a)*b,z=(A[2]*(1-a)+B[2]*a)*(1-b)+(E[2]*(1-a)+D[2]*a)*b;let u,q,l=-1;if(p){const r=p[1];l=p[0];if(T){u=a*w/T;q=(1-b)*h/T;l=p[0]*4+p[2]}else{u=r[0]+(r[2]-r[0])*a;q=r[3]+(r[1]-r[3])*b}}else if(sw){u=b*h;q=a*w}else{u=a*w;q=b*h}this.v(x,y,z,n[0],n[1],n[2],u,q,l)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=base+j*(nu+1)+i,b=a+nu+1;s.tri(a,a+1,b+1);s.tri(a,b+1,b)}return this}
  /** box between two corners. o.b bevel, o.skip faces left out (r l u d f k), o.p pictures by face */
  box(x0,y0,z0,x1,y1,z1,o={}){const P=o.p||0,sk=o.skip||'',b=Math.min(o.b??this.b,(x1-x0)*.3,(y1-y0)*.3,(z1-z0)*.3),X0=x0+b,X1=x1-b,Y0=y0+b,Y1=y1-b,Z0=z0+b,Z1=z1-b,s=this.s,big=Math.max(x1-x0,y1-y0,z1-z0)>this.sub*1.05,q=o.q||0;
    const F=[['f',[X0,Y0,z1],[X1,Y0,z1],[X1,Y1,z1],[X0,Y1,z1],[0,0,1]],['k',[X1,Y0,z0],[X0,Y0,z0],[X0,Y1,z0],[X1,Y1,z0],[0,0,-1]],['r',[x1,Y0,Z1],[x1,Y0,Z0],[x1,Y1,Z0],[x1,Y1,Z1],[1,0,0]],['l',[x0,Y0,Z0],[x0,Y0,Z1],[x0,Y1,Z1],[x0,Y1,Z0],[-1,0,0]],['u',[X0,y1,Z1],[X1,y1,Z1],[X1,y1,Z0],[X0,y1,Z0],[0,1,0]],['d',[X0,y0,Z0],[X1,y0,Z0],[X1,y0,Z1],[X0,y0,Z1],[0,-1,0]]];
    for(const[k,a,c,d,e,n]of F)if(!sk.includes(k))this.quad(a,c,d,e,{n,p:P&&(P[k]||P.all),t:o.t,sub:big?undefined:9,turn:o.turn});
    if(b>.0004&&!o.flat){const e=(a,c,n,m)=>{// strip between two faces: a, c run along the same edge
        const i=this.v(...a[0],...n),j=this.v(...a[1],...n),k=this.v(...c[1],...m),l=this.v(...c[0],...m);s.tri(i,j,k);s.tri(i,k,l)};
      const U=!sk.includes('u'),D=!sk.includes('d'),R=!sk.includes('r'),L=!sk.includes('l'),f=!sk.includes('f'),K=!sk.includes('k');
      if(U&&f)e([[X0,Y1,z1],[X1,Y1,z1]],[[X0,y1,Z1],[X1,y1,Z1]],[0,0,1],[0,1,0]);if(U&&K)e([[X1,Y1,z0],[X0,Y1,z0]],[[X1,y1,Z0],[X0,y1,Z0]],[0,0,-1],[0,1,0]);if(U&&R)e([[x1,Y1,Z1],[x1,Y1,Z0]],[[X1,y1,Z1],[X1,y1,Z0]],[1,0,0],[0,1,0]);if(U&&L)e([[x0,Y1,Z0],[x0,Y1,Z1]],[[X0,y1,Z0],[X0,y1,Z1]],[-1,0,0],[0,1,0]);
      if(f&&R)e([[x1,Y0,Z1],[x1,Y1,Z1]],[[X1,Y0,z1],[X1,Y1,z1]],[1,0,0],[0,0,1]);if(f&&L)e([[X0,Y0,z1],[X0,Y1,z1]],[[x0,Y0,Z1],[x0,Y1,Z1]],[0,0,1],[-1,0,0]);if(K&&R)e([[X1,Y0,z0],[X1,Y1,z0]],[[x1,Y0,Z0],[x1,Y1,Z0]],[0,0,-1],[1,0,0]);if(K&&L)e([[x0,Y0,Z0],[x0,Y1,Z0]],[[X0,Y0,z0],[X0,Y1,z0]],[-1,0,0],[0,0,-1]);
      if(D&&f)e([[X0,y0,Z1],[X1,y0,Z1]],[[X0,Y0,z1],[X1,Y0,z1]],[0,-1,0],[0,0,1])}return this}
  /** upright round thing; p wraps a label round it */
  cyl(x,y,z,h,r0,r1=r0,o={}){const n=o.n||12,s=this.s,i=s.n,p=o.p,sl=(r0-r1)/h;for(let k=0;k<=n;k++){const a=k/n*TAU,c=Math.cos(a),q=Math.sin(a);let u=k/n*TAU*Math.max(r0,r1),v0=0,v1=h,l=-1;if(p){const r=p[1],f=k/n*2,g=f>1?f-1:f;u=r[0]+(r[2]-r[0])*(k===n?1:g);v0=r[3];v1=r[1];l=p[0]}this.v(x+c*r0,y,z-q*r0,c,sl,-q,u,v0,l);this.v(x+c*r1,y+h,z-q*r1,c,sl,-q,u,v1,l)}
    for(let k=0;k<n;k++){const a=i+k*2;s.tri(a,a+2,a+3);s.tri(a,a+3,a+1)}if(o.top!==0&&r1>.001)this.disc(x,y+h,z,r1,{n,p:o.tp});if(o.bot)this.disc(x,y,z,r0,{n,down:1});return this}
  disc(x,y,z,r,o={}){const n=o.n||12,s=this.s,d=o.down?-1:1,p=o.p,q=p&&p[1],U=(a,b)=>p?[q[0]+(q[2]-q[0])*(a*.5+.5),q[1]+(q[3]-q[1])*(b*.5+.5),p[0]]:[a*r,b*r,-1],c=this.v(x,y,z,0,d,0,...U(0,0));for(let k=0;k<=n;k++){const a=k/n*TAU,e=Math.cos(a),f=-Math.sin(a);this.v(x+e*r,y,z+f*r*(o.oval||1),0,d,0,...U(e,f))}for(let k=0;k<n;k++)d>0?s.tri(c,c+k+1,c+k+2):s.tri(c,c+k+2,c+k+1);return this}
  /** turned on a lathe: points [radius,height] from the bottom up; two equal points make a sharp edge */
  lathe(x,y,z,P,o={}){const n=o.n||12,s=this.s,i=s.n,m=P.length;for(let j=0;j<m;j++){const a=P[Math.max(0,j-1)],b=P[Math.min(m-1,j+1)],q=P[j],same=(e,f)=>e[0]===f[0]&&e[1]===f[1],lo=j>0&&!same(P[j-1],q)?P[j-1]:q,hi=j<m-1&&!same(P[j+1],q)?P[j+1]:q;let dr=hi[0]-lo[0],dy=hi[1]-lo[1];if(!dr&&!dy){dr=b[0]-a[0];dy=b[1]-a[1]}const l=Math.hypot(dr,dy)||1,nr=dy/l,ny=-dr/l;for(let k=0;k<=n;k++){const t=k/n*TAU,c=Math.cos(t),w=-Math.sin(t);this.v(x+c*q[0],y+q[1],z+w*q[0],c*nr,ny,w*nr,k/n*.3,q[1])}}
    for(let j=0;j<m-1;j++){if(P[j][0]===P[j+1][0]&&P[j][1]===P[j+1][1])continue;for(let k=0;k<n;k++){const a=i+j*(n+1)+k,b=a+n+1;s.tri(a,a+1,b+1);s.tri(a,b+1,b)}}return this}
  tube(P,r,o={}){const n=o.n||7,s=this.s,i=s.n,m=P.length;let sx=0,sy=0,sz=0;for(let j=0;j<m;j++){const a=P[Math.max(0,j-1)],b=P[Math.min(m-1,j+1)];let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l;if(!j){const e=Math.abs(dy)>.9?[1,0,0]:[0,1,0];sx=e[1]*dz-e[2]*dy;sy=e[2]*dx-e[0]*dz;sz=e[0]*dy-e[1]*dx}else{const d=sx*dx+sy*dy+sz*dz;sx-=d*dx;sy-=d*dy;sz-=d*dz}l=Math.hypot(sx,sy,sz)||1;sx/=l;sy/=l;sz/=l;const tx=dy*sz-dz*sy,ty=dz*sx-dx*sz,tz=dx*sy-dy*sx,R=Array.isArray(r)?r[j]:r;for(let k=0;k<=n;k++){const q=k/n*TAU,c=Math.cos(q),w=Math.sin(q),X=sx*c+tx*w,Y=sy*c+ty*w,Z=sz*c+tz*w;this.v(P[j][0]+X*R,P[j][1]+Y*R,P[j][2]+Z*R,X,Y,Z,k/n*.2,j*.1)}}
    for(let j=0;j<m-1;j++)for(let k=0;k<n;k++){const a=i+j*(n+1)+k,b=a+n+1;s.tri(a,a+1,b+1);s.tri(a,b+1,b)}return this}
  ball(x,y,z,rx,ry=rx,rz=rx,o={}){const n=o.n||10,m=o.m||7,y0=o.y0??-1,y1=o.y1??1,s=this.s,i=s.n;for(let j=0;j<=m;j++){const e=Math.asin(Math.max(-1,Math.min(1,y0+(y1-y0)*j/m))),r=Math.cos(e),h=Math.sin(e);for(let k=0;k<=n;k++){const a=k/n*TAU,c=Math.cos(a)*r,w=-Math.sin(a)*r;this.v(x+c*rx,y+h*ry,z+w*rz,c/rx,h/ry,w/rz,k/n*rx*4,j/m*ry*2)}}for(let j=0;j<m;j++)for(let k=0;k<n;k++){const a=i+j*(n+1)+k,b=a+n+1;s.tri(a,a+1,b+1);s.tri(a,b+1,b)}return this}
  /** cushion: a box with round edges (r) that swells in the middle (puff) */
  soft(x0,y0,z0,x1,y1,z1,r=.05,o={}){const N=o.n||5,pf=o.puff||0,s=this.s,cx=(x0+x1)/2,cy=(y0+y1)/2,cz=(z0+z1)/2,hx=(x1-x0)/2,hy=(y1-y0)/2,hz=(z1-z0)/2,R=Math.min(r,hx*.98,hy*.98,hz*.98),ax=[[2,0,1,1],[2,0,1,-1],[0,2,1,1],[0,2,1,-1],[1,0,2,1],[1,0,2,-1]],H=[hx,hy,hz],K=[];const g=[-1];for(let k=1;k<N;k++)g.push(-1+2*k/N);g.push(1);
    for(const[w,u,v,sg]of ax){const i=s.n,m=[];for(let j=0;j<=N;j++)for(let q=0;q<=N;q++){// parameters crowd near the edges
        const f=(t,h)=>{const e=1-Math.min(.9,R/h);const a=Math.abs(t)*(1+0);return a};const P=[0,0,0];const pu=g[q],pv=g[j],mu=(t,h)=>{const k=Math.abs(t),e=1-R/h;const inn=1-2/N;const val=k<=inn+1e-6?k/inn*e:e+(k-inn)/(1-inn)*(1-e);return Math.sign(t)*val*h};P[u]=mu(pu,H[u]);P[v]=mu(pv,H[v]);P[w]=sg*H[w];const I=P.map((t,a)=>Math.max(-(H[a]-R),Math.min(H[a]-R,t)));let d=[P[0]-I[0],P[1]-I[1],P[2]-I[2]];const l=Math.hypot(...d)||1;d=d.map(t=>t/l);const bu=pf*(1-(P[u]/H[u])**2)*(1-(P[v]/H[v])**2);const Q=I.map((t,a)=>t+d[a]*R);Q[w]+=sg*bu;const nn=[...d];nn[u]+=2*pf*P[u]/H[u]/H[u]*(1-(P[v]/H[v])**2);nn[v]+=2*pf*P[v]/H[v]/H[v]*(1-(P[u]/H[u])**2);this.v(cx+Q[0],cy+Q[1],cz+Q[2],nn[0],nn[1],nn[2],P[u],P[v])}
      const flip=((u===0&&v===1&&w===2)||(u===2&&v===1&&w===0)||(u===0&&v===2&&w===1))?(w===2?sg>0:sg<0):sg>0;for(let j=0;j<N;j++)for(let q=0;q<N;q++){const a=i+j*(N+1)+q,b=a+N+1;if(flip){s.tri(a,a+1,b+1);s.tri(a,b+1,b)}else{s.tri(a,b+1,a+1);s.tri(a,b,b+1)}}}return this}
  /** hanging cloth with folds, from (x0,z0) to (x1,z1); shows both sides when o.two */
  drape(x0,z0,x1,z1,y0,y1,o={}){const L=Math.hypot(x1-x0,z1-z0),dx=(x1-x0)/L,dz=(z1-z0)/L,f=o.f||7,a=o.a||.035,n=Math.max(4,Math.ceil(L*f*6)),s=this.s,nx=dz,nz=-dx;for(const sd of o.two?[1,-1]:[1]){const i=s.n;for(let k=0;k<=n;k++){const t=k/n*L,w=t*f*TAU+(o.ph||0),e=Math.sin(w)*a+Math.sin(w*.43+1)*a*.5,g=(Math.cos(w)*a*f*TAU+Math.cos(w*.43+1)*a*.5*.43*f*TAU);for(const[y,q]of[[y0,1.15],[y1,.7]]){const x=x0+dx*t+nx*e*q,z=z0+dz*t+nz*e*q;this.v(x,y,z,(nx-dx*g*q)*sd,.02,(nz-dz*g*q)*sd,t,y)}}for(let k=0;k<n;k++){const b=i+k*2;if(sd<0){s.tri(b,b+2,b+3);s.tri(b,b+3,b+1)}else{s.tri(b,b+3,b+2);s.tri(b,b+1,b+3)}}}return this}
  // ---------------------------------------------------------------- the room itself
  /** solid box in local coordinates: blocks people, the camera and (unless o.soft) light. Returns its number */
  block(x0,z0,x1,z1,h,o={}){const[cx,,cz]=this.w((x0+x1)/2,0,(z0+z1)/2),y=this.w(0,o.y0||0,0)[1],m=this.M,k=Math.hypot(m[0],m[8]),q={cx,cz,hx:(x1-x0)/2*k,hz:(z1-z0)/2*k,c:m[0]/k,s:-m[8]/k,y0:y,y1:y+(h-(o.y0||0)),cam:o.cam!==0};if(o.pass!==1)this.solid.push(q);if(this.gd!==this.dep||this.own<0){this.own=this.ng++;this.gd=this.dep}q.g=this.own;if(!o.soft)this.occ.push(q);return q}
  /** raised floor */
  pad(x0,z0,x1,z1,h){this.pads.push([x0,z0,x1,z1,h])}
  /** a place where something can be done */
  spot(x,z,label,act,o={}){const p=this.w(x,0,z);const s={x:p[0],z:p[2],r:1.25,label,act,icon:'use',yaw:this.yaw,...o};this.spots.push(s);return s}
  /** somebody in the room; a = direction they face in the drawing (0 = +z) */
  npc(kind,x,z,a=0,o={}){const p=this.w(x,o.y||0,z);const q={kind,x:p[0],y:p[1],z:p[2],a:this.yaw+a,...o};this.npcs.push(q);return q}
  /** ceiling light: a panel w×d that shines down */
  light(x,y,z,w,d,o={}){const p=this.w(x,y,z),q=Math.abs(Math.sin(this.yaw))>.7;this.lights.push({x:p[0],y:p[1],z:p[2],w:q?d:w,d:q?w:d,c:o.c||[1,.96,.89],i:o.i||1,pt:o.pt,n:o.n});return this}
  // ---------------------------------------------------------------- soft light, once
  bake(o={}){const T0=performance.now(),{W,D,H}=this,L=this.lights,occ=this.occ,day=o.day||[0,0,0];const area=2*(W*D+(W+D)*H);let F=[0,0,0];for(const l of L){const p=l.pt?4:l.w*l.d*PI;for(let c=0;c<3;c++)F[c]+=l.i*l.c[c]*p}const holes=this.holes;for(const h of holes)for(let c=0;c<3;c++)F[c]+=day[c]*(h[1]-h[0])*(h[3]-h[2])*.75;
    const rho=o.rho??.62,am=F.map(f=>f*rho/(area*(1-rho)));
    const blocked=(px,py,pz,lx,ly,lz,own)=>{const dx=lx-px,dy=ly-py,dz=lz-pz;for(let i=0;i<occ.length;i++){const b=occ[i];if(b.g===own)continue;const ex=px-b.cx,ez=pz-b.cz;let ox=ex*b.c-ez*b.s,oz=ex*b.s+ez*b.c,rx=dx*b.c-dz*b.s,rz=dx*b.s+dz*b.c,t0=.004,t1=.995,k,a,c;if(Math.abs(rx)<1e-6){if(Math.abs(ox)>b.hx)continue}else{k=1/rx;a=(-b.hx-ox)*k;c=(b.hx-ox)*k;if(a>c){const q=a;a=c;c=q}if(a>t0)t0=a;if(c<t1)t1=c;if(t0>=t1)continue}if(Math.abs(rz)<1e-6){if(Math.abs(oz)>b.hz)continue}else{k=1/rz;a=(-b.hz-oz)*k;c=(b.hz-oz)*k;if(a>c){const q=a;a=c;c=q}if(a>t0)t0=a;if(c<t1)t1=c;if(t0>=t1)continue}if(Math.abs(dy)<1e-6){if(py<b.y0||py>b.y1)continue}else{k=1/dy;a=(b.y0-py)*k;c=(b.y1-py)*k;if(a>c){const q=a;a=c;c=q}if(a>t0)t0=a;if(c<t1)t1=c;if(t0>=t1)continue}return true}return false};
    const X0=this.x0,X1=this.x1,out=[0,0,0,0],DR=[[0,0,1],[.8,0,.6],[-.8,0,.6],[0,.8,.6],[0,-.8,.6]];
    /** light arriving at a point: r,g,b and how open it is */
    const at=(x,y,z,nx,ny,nz,own,q)=>{x+=nx*.012;y+=ny*.012;z+=nz*.012;let a=1;const co=(d,f)=>{if(f<.5&&d<.9)a*=1-.20*Math.exp(-Math.max(0,d)/.16)-.09*Math.exp(-Math.max(0,d)/.6)};co(y,Math.abs(ny)>.7&&ny>0?1:0);co(H-y,Math.abs(ny)>.7?1:0);co(x-X0,Math.abs(nx)>.7?1:0);co(X1-x,Math.abs(nx)>.7?1:0);co(D-z,Math.abs(nz)>.7?1:0);if(!holes.length)co(z,Math.abs(nz)>.7?1:0);
      // a few short feelers for corners between furniture
      let tx,ty,tz;if(Math.abs(ny)<.9){tx=nz;ty=0;tz=-nx}else{tx=1;ty=0;tz=0}const bx=ny*tz-nz*ty,by=nz*tx-nx*tz,bz=nx*ty-ny*tx;let op=0;for(const d of DR){const R=.75,X=tx*d[0]+bx*d[1]+nx*d[2],Y=ty*d[0]+by*d[1]+ny*d[2],Z=tz*d[0]+bz*d[1]+nz*d[2];if(!blocked(x,y,z,x+X*R,y+Y*R,z+Z*R,own))op+=d[2]}op/=3.4;a*=.30+.70*op;
      const g=(.80+.20*ny)*a;let r=am[0]*g,gg=am[1]*g,b=am[2]*g;for(const l of L){const n=q>1&&!l.pt?q:1;let e=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const lx=l.x+(n>1?((i+.5)/n-.5)*l.w:0),lz=l.z+(n>1?((j+.5)/n-.5)*l.d:0),dx=lx-x,dy=l.y-.02-y,dz=lz-z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)||1,cs=(nx*dx+ny*dy+nz*dz)/d;if(cs<=.01)continue;const cl=l.pt?1:dy/d;if(cl<=.01)continue;const A=l.pt?1.0:l.w*l.d,k=cs*cl*A/(d2+A*.32);if(k*l.i<.004)continue;if(blocked(x,y,z,lx,l.y-.03,lz,own))continue;e+=k}e*=l.i/(n*n);r+=e*l.c[0];gg+=e*l.c[1];b+=e*l.c[2]}
      for(const h of holes){let e=0;for(let i=0;i<3;i++)for(let j=0;j<2;j++){const lx=h[0]+(h[1]-h[0])*(i+.5)/3,ly=h[2]+(h[3]-h[2])*(j+.5)/2,dx=lx-x,dy=ly-y,dz=.02-z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)||1,cs=(nx*dx+ny*dy+nz*dz)/d;if(cs<=.01||dz>-.02)continue;const A=(h[1]-h[0])*(h[3]-h[2])/6;if(blocked(x,y,z,lx,ly,.03,own))continue;e+=cs*(-dz/d)*A/(d2+A*.32)}r+=e*day[0];gg+=e*day[1];b+=e*day[2]}
      out[0]=r;out[1]=gg;out[2]=b;out[3]=a;return out};
    // exposure: a sheet of paper in the middle of the room should be about as bright as `lux`
    let m=0,c=0;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const p=at(X0+(i+.5)/4*(X1-X0),1.15,(j+.5)/4*D,0,1,0,-1,1);m+=p[0]*.3+p[1]*.55+p[2]*.15;c++}const K=(o.lux||1.0)/Math.max(.02,m/c);
    const enc=v=>{v=Math.sqrt(Math.max(0,v)*K*.25)*255;return v>255?255:v};
    for(const s of[this.O,this.G]){let px=1e9,py=0,pz=0,pn=-1,po=-9,k0=0;const F=s.f,B=s.b;for(let i=0;i<s.n;i++){const k=i*6,q=i*16;if(B[q+10]>140&&B[q+11]!==0){continue}const n=B[q]<<16|B[q+1]<<8|B[q+2];if(F[k]===px&&F[k+1]===py&&F[k+2]===pz&&n===pn&&s.own[i]===po){B[q+12]=B[k0+12];B[q+13]=B[k0+13];B[q+14]=B[k0+14];B[q+15]=B[k0+15];continue}const p=at(F[k],F[k+1],F[k+2],B[q]/127.5-1,B[q+1]/127.5-1,B[q+2]/127.5-1,s.own[i],1),d=s.dim[i];B[q+12]=enc(p[0]*d);B[q+13]=enc(p[1]*d);B[q+14]=enc(p[2]*d);B[q+15]=p[3]*255*Math.sqrt(d);px=F[k];py=F[k+1];pz=F[k+2];pn=n;po=s.own[i];k0=q}}
    // the floor gets a fine picture of its light
    const cell=Math.max(.075,Math.sqrt(W*D/(o.fine||15000))),nx=Math.ceil(W/cell),nz=Math.ceil(D/cell),d=new Uint8Array(nx*nz*4);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const p=at(X0+(i+.5)/nx*W,.002,(j+.5)/nz*D,0,1,0,-1,W*D>260?1:2),k=(j*nx+i)*4;d[k]=enc(p[0]);d[k+1]=enc(p[1]);d[k+2]=enc(p[2]);d[k+3]=p[3]*255}
    this.fl={d,nx,nz};this.K=K;this.am=am.map(v=>v*K);this.bakeMs=performance.now()-T0;return this}
}
// ==================================================================== drawing
const VS=`in vec3 aP;in vec4 aN,aC,aM,aL;in vec3 aT;uniform vec3 uEye;out vec3 vP,vN,vE,vW,vT,vL;out vec2 vA;out vec3 vC;flat out vec4 vM;flat out float vD;
void main(){vP=aP;vN=aN.xyz*2.-1.;vC=aC.rgb;vD=aC.a*255.;vM=aM;vT=aT;vec3 l=aL.rgb;vL=l*l*4.;vA=vec2(aL.a,0.);vE=uEye-aP;vec4 w=modelMatrix*vec4(aP,1.);vW=w.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(aP,1.);}`;
const HEAD=`uniform highp sampler2DArray uPics;uniform sampler2D uFl,uMir;uniform vec4 uFR,uMK;uniform vec3 uB0,uB1,uPr,uEye;uniform vec2 uYaw;uniform mat4 uMM;in vec3 vP,vN,vE,vW,vT,vL;in vec2 vA;in vec3 vC;flat in vec4 vM;flat in float vD;
/** what is seen in direction r from here: the cube picture of the room, bent to its walls */
vec3 envR(vec3 r,float rough){vec3 k=max((uB1-vP)/(r+sign(r)*1e-4+1e-5),(uB0-vP)/(r+sign(r)*1e-4+1e-5));float t=min(min(k.x,k.y),k.z);vec3 d=vP+r*t-uPr;d=normalize(mix(d,r*length(d),smoothstep(.35,.9,rough)));d=vec3(d.x*uYaw.x+d.z*uYaw.y,d.y,-d.x*uYaw.y+d.z*uYaw.x);if(uEnvK>.5)return textureLod(uEnv,d,rough*5.5).rgb/max(uExp,.01);return uRA*(1.05+d.y*.8);}
float gl2(vec2 g,vec2 hw){vec2 w=fwidth(g)+1e-5,d=.5-abs(fract(g)-.5),l=clamp((hw-d)/w+.5,0.,1.);l=mix(l,hw*2.,clamp(w*1.6-.6,0.,1.));return 1.-(1.-l.x)*(1.-l.y);}
vec2 ab(float rough,float nv){vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04),r=rough*c0+c1;float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return vec2(-1.04,1.04)*a+r.zw;}`;
const FS=HEAD+`
#ifdef OUT
uniform mat4 modelMatrix;
#endif
const float SC[12]=float[12](1.5,2.4,2.3,1.3,3.2,2.2,1.6,.22,1.15,2.4,.55,.38);const float SK[12]=float[12](1.,1.,1.,1.,.7,1.,.22,1.1,.75,.0,1.5,1.0);const float SB[12]=float[12](1.,1.,1.,1.,1.1,1.,.05,1.25,1.7,1.7,1.2,1.0);
void main(){
#ifndef OUT
 // the camera stands behind the front wall: what is on that wall is left out
 if(uEye.z<.05&&vP.z<.30&&vP.y>.02&&vP.y<uB1.y-.02)discard;
#endif
if(uDepth>.5){oC=vec4(1.);return;}vec3 N=normalize(vN),V=normalize(vE),n=N;float rough=max(vM.x,.03),metal=vM.y,em=vM.z;int code=int(vM.w*255.+.5),dl=int(vD+.5);vec3 c=vC;vec3 L=vL;float ao=vA.x;
 vec2 du=dFdx(vT.xy),dv=dFdy(vT.xy);vec3 A=abs(N);vec2 p=A.y>.6?vP.xz:A.x>A.z?vP.zy:vP.xy;vec2 px=dFdx(p),py=dFdy(p);float LY=vT.z,al2=1.;
 if(code==5){float z=floor(LY+.5),l=floor(z/4.),k=z-l*4.;vec2 q=(vec2(mod(k,2.),floor(k/2.))+.006+fract(vT.xy)*.988)*.5;c*=textureGrad(uPics,vec3(q,l),du*.5,dv*.5).rgb;}
 else if(LY>-.5)c*=textureGrad(uPics,vT,du,dv).rgb;
 vec3 al=lin(c);

#ifndef OUT
 if(A.y>.9&&N.y>0.&&vP.y<.03){vec4 f=texture(uFl,(vP.xz-uFR.xy)*uFR.zw);L=f.rgb*f.rgb*4.;ao=f.a;}
#endif
 vec2 q=LY>-.5?p:vT.xy,qx=LY>-.5?px:du,qy=LY>-.5?py:dv;vec2 sl=vec2(0.);
 if(code==1||code==2||code==4||code==8){float s=code==1?.6:code==2?.3:code==4?.9:.2;vec2 g=p/s,id=floor(g);float h=hash1(id+3.7),e=gl2(g,vec2(code==4?.0011:.0021)/s);al*=1.+(h-.5)*(code==4?.05:.07);n=normalize(N+vec3(hash1(id+9.1)-.5,0.,hash1(id+5.3)-.5)*(code==8?.03:.010)*(1.-abs(N)));al=mix(al,al*vec3(.60,.58,.55),e);rough=mix(rough,.8,e);if(code==4)q+=vec2(hash1(id)*7.,h*5.);}
 else if(code==10){vec2 g=p/vec2(.2,.1);g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g);float e=gl2(g,vec2(.010,.020)),h=hash1(id);al*=.95+.09*h;n=normalize(N+(vec3(hash1(id+1.),hash1(id+2.),hash1(id+4.))-.5)*.05);al=mix(al,al*.62,e);rough=mix(rough,.85,e);}
 else if(code==9){vec2 g=p/vec2(.225,.075);g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g);float e=gl2(g,vec2(.022,.066)),h=hash1(id);al*=.72+.52*h;al=mix(al,vec3(.42,.39,.35),e);}
 else if(code==3){vec2 g=vec2(q.x/.135,q.y/1.45);float r=floor(g.x);g.y+=hash1(vec2(r,3.))*3.;vec2 id=floor(g);float e=gl2(g,vec2(.010,.0011)),h=hash1(id+1.3);al*=.78+.40*h;al=mix(al,al*.28,e);q+=vec2(h*3.7,hash1(id)*9.);rough=mix(rough*(.85+.3*h),.8,e);}
 else if(code==12){vec2 g=vec2(p.x/.52,(p.y-.10)/.86);vec2 f=abs(fract(g)-.5)*vec2(.52,.86);vec2 q1=vec2(.26,.43)-f;float d=min(q1.x,q1.y);float w=fwidth(d)+1e-4;float gr=1.-smoothstep(.004,.004+w*1.5,d),b=smoothstep(.055,.058+w,d)*(1.-smoothstep(.078,.080+w,d));vec2 sd=q1.x<q1.y?vec2(sign(fract(g.x)-.5),0.):vec2(0.,sign(fract(g.y)-.5));vec3 t=A.x>A.z?vec3(0.,sd.y,sd.x):vec3(sd.x,sd.y,0.);n=normalize(N+t*b*.55);al*=mix(1.,.35,gr)*(1.+b*.10);}
 else if(code==7){vec2 g=p/.6;float e=gl2(g,vec2(.020)),f=gl2(g,vec2(.034));al*=mix(1.,.62,f*(1.-e));}
 float wet=0.;
 if(dl<12&&code!=8){float s=1./SC[dl];vec4 d=det(dl,q*s,qx*s,qy*s);vec3 q1=dFdx(vP),q2=dFdy(vP);float D=qx.x*qy.y-qx.y*qy.x;if(abs(D)>1e-14){vec3 T=(q1*qy.y-q2*qx.y)/D,B=(q2*qx.x-q1*qy.x)/D;float lt=length(T),lb=length(B);if(lt>1e-5&&lb>1e-5)n=normalize(n+(T/lt*(d.x-.5)+B/lb*(d.y-.5))*SK[dl]);}al*=clamp(1.+(d.z-.5)*2.*SB[dl],.2,1.9);rough=clamp(rough+(d.z-.5)*-.25,.03,1.);}

#ifdef OUT
 {mat3 MM=mat3(modelMatrix);vec3 nw=normalize(MM*n),vw=normalize(uCam-vW),gn=normalize(MM*N);if(!gl_FrontFacing){nw=-nw;gn=-gn;}float sh=shadowAt(vW,gn);vec3 fz=mix(vec3(.04),al,metal);vec3 oo=lit(al*(1.-metal),vW,nw,ao,sh)+gloss(fz,rough,vW,nw,vw,ao,sh);if(em>0.){float k=em*(code==11?(3.4+1.4*sin(uTime*11.+vP.x*9.)*sin(uTime*7.3+vP.y*7.)):4.2);oo=oo*(1.-smoothstep(.10,.30,em))+al*k*(uRoom>.5?1.:mix(.55,1.,uNight));}oC=vec4(finish(fogTo(oo,vW)),1.);return;}
#endif
 float tilt=dot(n-N,vec3(.35,.75,.55))*.9;L*=clamp(1.+tilt,.35,1.7);
 float nv=max(dot(n,V),.03);vec3 R=reflect(-V,n),f0=mix(vec3(.04),al,metal);vec3 E;
 bool fl=uMK.x>.5&&uMK.x<1.5&&N.y>.9&&vP.y<.03;bool mi=code==6;
 if(mi&&uMK.x>1.5){vec4 m=uMM*vec4(vP,1.);vec3 e=textureLod(uMir,m.xy/m.w,0.).rgb/max(uExp,.01);oC=vec4(finish(e*.93),1.);return;}
 E=envR(R,rough);if(fl){vec4 m=uMM*vec4(vP,1.);float b=rough*5.;vec2 o=m.xy/m.w+(n-N).xz*.35;vec3 e=textureLod(uMir,o,b).rgb;vec2 w=vec2(.0016,.0024)*(1.+rough*9.);for(int i=0;i<4;i++){vec2 k=PD[i*2]*w*2.2;e+=textureLod(uMir,o+k,b).rgb;}e/=5.*max(uExp,.01);E=mix(E,e,1.-smoothstep(.22,.55,rough));}
 vec2 AB=ab(rough,nv);vec3 sp=E*(f0*AB.x+AB.y)*mix(.30,1.,ao*min(1.,dot(L,vec3(.6))+.35));if(mi)sp=E*.9;
 vec3 o=al*(1.-metal)*L*(1.-f0*.5)+sp;
 if(em>0.){float k=em*(code==11?(3.4+1.4*sin(uTime*11.+vP.x*9.)*sin(uTime*7.3+vP.y*7.)):4.2);o=al*k+sp*.4;}
 oC=vec4(finish(o),1.);}`;
const GFS=HEAD+`void main(){if(uDepth>.5||uEye.z<.05&&vP.z<.30)discard;vec3 N=normalize(vN),V=normalize(vE);if(dot(N,V)<0.)N=-N;float nv=max(dot(N,V),.02),F=.04+.96*pow(1.-nv,5.);vec3 E=envR(reflect(-V,N),.03);vec3 al=lin(vC);float a=clamp(F*1.0+vM.z,.02,1.);if(vT.z>-.5){vec4 t=textureLod(uPics,vT,0.);al*=lin(t.rgb);}vec3 o=(E*F+al*vL*vM.z)/a;oC=vec4(finish(o),a);}`;
let M=null;
/** materials are made once and shared by every room */
export function material(pics){if(M)return M;const U=v=>({value:v}),one=new THREE.DataTexture(new Uint8Array([127,127,127,255]),1,1);one.needsUpdate=true;const un={uPics:U(pics),uFl:U(one),uMir:U(one),uFR:U(new THREE.Vector4()),uMK:U(new THREE.Vector4()),uB0:U(new THREE.Vector3()),uB1:U(new THREE.Vector3()),uPr:U(new THREE.Vector3()),uYaw:U(new THREE.Vector2(1,0)),uMM:U(new THREE.Matrix4()),uEye:U(new THREE.Vector3())};
  return M={un,one,solid:mat({vs:VS,fs:FS,uniforms:un}),free:mat({vs:VS,fs:FS,uniforms:un,defines:{OUT:1},side:THREE.DoubleSide}),glass:mat({vs:VS,fs:GFS,uniforms:un,transparent:true,depthWrite:false,side:THREE.DoubleSide}),
    hole:Object.assign(mat({vs:'in vec3 aP;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(aP,1.);}',fs:'void main(){oC=vec4(0.);}',uniforms:{},side:THREE.DoubleSide}),{colorWrite:false})}}
export function mesh(sink,m,order){const g=new THREE.BufferGeometry(),n=sink.n,f=new THREE.InterleavedBuffer(sink.f.slice(0,n*6),6),b=new THREE.InterleavedBuffer(sink.b.slice(0,n*16),16);g.setAttribute('aP',new THREE.InterleavedBufferAttribute(f,3,0));g.setAttribute('aT',new THREE.InterleavedBufferAttribute(f,3,3));for(const[k,o]of[['aN',0],['aC',4],['aM',8],['aL',12]])g.setAttribute(k,new THREE.InterleavedBufferAttribute(b,4,o,true));g.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(sink.x.subarray(0,sink.m)):sink.x.slice(0,sink.m),1));const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=order;q.layers.set(3);return q}

/** loose things (a cup, a stall, a tent): lit by whatever is around them, in a room or outside. Returns a group */
export function thing(fn,o={}){const k=new Kit();fn(k);const G=new THREE.Group();if(k.cut){const g=new THREE.BufferGeometry();g.setAttribute('aP',new THREE.BufferAttribute(new Float32Array(k.cut),3));g.setDrawRange(0,k.cut.length/3);g.setIndex([...Array(k.cut.length/3).keys()]);const h=new THREE.Mesh(g,M.hole);h.frustumCulled=false;h.renderOrder=(o.order||12)+.5;h.layers.set(0);h.layers.enable(3);G.add(h)}const a=mesh(k.O,M.free,o.order||12);a.layers.set(0);if(o.shadow!==0){a.layers.enable(1);if(o.far)a.layers.enable(2)}a.layers.enable(3);G.add(a);if(k.G.n){const g=mesh(k.G,M.glass,80);g.layers.set(0);g.layers.enable(3);G.add(g)}G.kit=k;return G}
