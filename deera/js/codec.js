// Reads the compact text formats written by tools/b_out.py (see README.md for the layout).
const AB='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const RV=new Uint8Array(128);for(let i=0;i<64;i++)RV[AB.charCodeAt(i)]=i;
export const CELL=512;

export class Reader{
  constructor(s,i=0,end=s.length){this.s=s;this.i=i;this.end=end}
  get more(){return this.i<this.end}
  peek(){return this.s.charCodeAt(this.i)}
  raw(){return RV[this.s.charCodeAt(this.i++)]}
  raw2(){const a=RV[this.s.charCodeAt(this.i++)];return a*64+RV[this.s.charCodeAt(this.i++)]}
  uv(){let r=0,k=1,c;do{c=RV[this.s.charCodeAt(this.i++)];r+=(c&31)*k;k*=32}while(c>31);return r}
  sv(){const n=this.uv();return n%2?-(n+1)/2:n/2}
}

/** Road graph. Coordinates are world metres; heights are metres above the terrain. */
export function decodeRoads(R){
  const N=R.nodeCount,E=R.count,nx=new Float32Array(N),nz=new Float32Array(N);
  let r=new Reader(R.nodes),x=0,z=0;
  for(let i=0;i<N;i++){x+=r.sv();z+=r.sv();nx[i]=x/4;nz[i]=z/4}
  const G={N,E,nx,nz,names:R.names,signals:R.signals,
    a:new Uint32Array(E),b:new Uint32Array(E),cls:new Uint8Array(E),oneway:new Uint8Array(E),link:new Uint8Array(E),flags:new Uint8Array(E),
    hw:new Float32Array(E),med:new Float32Array(E),name:new Int32Array(E).fill(-1),speed:new Uint8Array(E),
    p0:new Uint32Array(E+1),len:new Float32Array(E),hot:new Int32Array(E).fill(-1)};
  const PX=[],PZ=[],PH=[],PD=[];let pa=0,e=0;
  for(const s of R.edges){
    r=new Reader(s);
    while(r.more){
      const a=pa+r.sv(),b=a+r.sv();pa=a;const c=r.raw(),f=r.raw();
      G.a[e]=a;G.b[e]=b;G.cls[e]=c&15;G.oneway[e]=c>>4&1;G.link[e]=c>>5&1;G.flags[e]=f;G.hw[e]=r.raw()/5;
      if(f&16)G.med[e]=r.raw()/4;
      if(f&4)G.name[e]=r.uv();
      if(f&8)G.speed[e]=r.raw()*10;
      const n=r.uv();G.p0[e]=PX.length;
      let X=Math.round(nx[a]*4),Z=Math.round(nz[a]*4);PX.push(nx[a]);PZ.push(nz[a]);
      for(let k=0;k<n;k++){X+=r.sv();Z+=r.sv();PX.push(X/4);PZ.push(Z/4)}
      PX.push(nx[b]);PZ.push(nz[b]);
      let L=0;for(let k=G.p0[e]+1;k<PX.length;k++)L+=Math.hypot(PX[k]-PX[k-1],PZ[k]-PZ[k-1]);
      G.len[e]=L;
      if(f&1){G.hot[e]=PH.length;for(let k=0;k<n+2;k++){const v=r.uv();PH.push((v>>1)/10);PD.push(v&1)}}
      e++;
    }
  }
  G.p0[E]=PX.length;
  // roads below ground: for each one the step to its number, then depth and roof at every point
  G.cut=new Uint8Array(E);G.cuts=[];G.shut=new Uint8Array(E);if(R.cuts){r=new Reader(R.cuts);let c=0;while(r.more){c+=r.uv();G.cut[c]=1;G.cuts.push(c);G.hot[c]=PH.length;for(let k=G.p0[c];k<G.p0[c+1];k++){const v=r.uv();PH.push(-(v>>1)/10);PD.push(v&1)}}}
  G.px=new Float32Array(PX);G.pz=new Float32Array(PZ);G.ph=new Float32Array(PH);G.pd=new Uint8Array(PD);
  G.count=e;
  // adjacency (compressed rows): value = edge*2 + (1 when the node is the b end)
  const deg=new Uint32Array(N+1);for(let i=0;i<e;i++){deg[G.a[i]+1]++;deg[G.b[i]+1]++}
  for(let i=0;i<N;i++)deg[i+1]+=deg[i];
  const fill=deg.slice(0,N),adj=new Uint32Array(deg[N]);
  for(let i=0;i<e;i++){adj[fill[G.a[i]]++]=i*2;adj[fill[G.b[i]]++]=i*2+1}
  G.adj0=deg;G.adj=adj;
  return G;
}

/** Bucket the edges of a graph into square cells so nearby roads can be found quickly. */
export function indexRoads(G,size=256){
  const m=new Map(),key=(i,j)=>(i+1000)*4000+(j+1000);
  for(let e=0;e<G.count;e++){
    let last=-1;const pad=G.hw[e]+1;
    for(let k=G.p0[e];k<G.p0[e+1]-1;k++){
      const x0=Math.min(G.px[k],G.px[k+1])-pad,x1=Math.max(G.px[k],G.px[k+1])+pad,z0=Math.min(G.pz[k],G.pz[k+1])-pad,z1=Math.max(G.pz[k],G.pz[k+1])+pad;
      const i0=Math.floor(x0/size),i1=Math.floor(x1/size),j0=Math.floor(z0/size),j1=Math.floor(z1/size);
      for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
        if(i1-i0>1&&j1-j0>1){ // skip boxes a long diagonal does not touch
          const cx=(i+.5)*size,cz=(j+.5)*size,ax=G.px[k],az=G.pz[k],bx=G.px[k+1]-ax,bz=G.pz[k+1]-az,t=Math.max(0,Math.min(1,((cx-ax)*bx+(cz-az)*bz)/(bx*bx+bz*bz||1)));
          if(Math.hypot(ax+bx*t-cx,az+bz*t-cz)>size*.71+pad)continue;
        }
        const q=key(i,j);if(q===last)continue;last=q;let l=m.get(q);if(!l)m.set(q,l=[]);if(l[l.length-1]!==e)l.push(e);
      }
    }
  }
  G.cellSize=size;G.cells=m;G.cellKey=key;
  G.near=function(x,z,r,out=[]){out.length=0;const s=new Set();
    for(let i=Math.floor((x-r)/size);i<=Math.floor((x+r)/size);i++)for(let j=Math.floor((z-r)/size);j<=Math.floor((z+r)/size);j++){const l=m.get(key(i,j));if(l)for(const e of l)if(!s.has(e)){s.add(e);out.push(e)}}
    return out};
  return G;
}

/** Terrain heights on a 100 m grid. */
export function decodeDem(D){
  const h=new Float32Array(D.w*D.h);let k=0;
  for(const s of D.rows){const r=new Reader(s);let p=18,x=0;
    while(x<D.w){const d=r.sv();if(d===0){let n=1+r.uv();while(n--)h[k+x++]=p/10}else{p+=d;h[k+x++]=p/10}}
    k+=D.w}
  return{x0:D.x0,z0:D.z0,step:D.step,w:D.w,h:D.h,v:h};
}

const ringOf=(r,flags)=>{const n=r.uv(),o=new Float32Array(n*2);let x=r.raw2(),z=r.raw2();o[0]=x/4;o[1]=z/4;
  for(let k=1;k<n;k++){x+=r.sv();z+=r.sv();o[k*2]=x/4;o[k*2+1]=z/4}
  if(!flags)return{p:o};
  const f=new Uint8Array(n);for(let k=0;k<n;k+=6){const v=r.raw();for(let m=0;m<6&&k+m<n;m++)f[k+m]=v>>m&1}
  return{p:o,f}};
const polyOf=(s,flags,i=0)=>{const r=new Reader(s,i),o=[];for(;;){o.push(ringOf(r,flags));if(r.more&&s[r.i]==='.')r.i++;else break}return o};

/** One 512 m map cell; all coordinates local to the cell corner, in metres. */
export function decodeCell(s){
  const[ij,L,B,U,T,P]=s.split('|'),[i,j]=ij.split(',').map(Number);
  const c={i,j,all:L==='*',land:L&&L!=='*'?L.split(',').map(q=>polyOf(q,true)):[],use:[],bld:[],trees:null,piers:[]};
  if(U)for(const q of U.split(','))c.use.push({t:RV[q.charCodeAt(0)],r:polyOf(q,false,1)});
  if(B){const r=new Reader(B),ox=i*CELL*4,oz=j*CELL*4;let x=Math.trunc((i+.5)*CELL*4)-ox,z=Math.trunc((j+.5)*CELL*4)-oz;
    while(r.more){let t=r.raw();
      if(t<32){x+=r.sv();z+=r.sv();const w=r.uv()/2,d=r.uv()/2,k=r.raw()/64*Math.PI/2,h=r.uv()/2;
        const cx=x/4,cz=z/4,ux=Math.cos(k)*w/2,uz=Math.sin(k)*w/2,vx=-Math.sin(k)*d/2,vz=Math.cos(k)*d/2;
        c.bld.push({t,h,rect:[w,d,k],x:cx,z:cz,p:new Float32Array([cx-ux-vx,cz-uz-vz,cx+ux-vx,cz+uz-vz,cx+ux+vx,cz+uz+vz,cx-ux+vx,cz-uz+vz])})}
      else{t-=32;x+=r.sv();z+=r.sv();const n=r.uv(),p=new Float32Array(n*2);let X=x,Z=z,sx=0,sz=0;p[0]=X/4;p[1]=Z/4;
        for(let k=1;k<n;k++){X+=r.sv();Z+=r.sv();p[k*2]=X/4;p[k*2+1]=Z/4}
        const h=r.uv()/2;for(let k=0;k<n;k++){sx+=p[k*2];sz+=p[k*2+1]}
        c.bld.push({t,h,rect:null,x:sx/n,z:sz/n,p})}}}
  if(T){const r=new Reader(T),n=T.length/4;c.trees=new Float32Array(n*2);for(let k=0;k<n;k++){c.trees[k*2]=r.raw2()/2;c.trees[k*2+1]=r.raw2()/2}}
  if(P)for(const q of P.split(',')){const r=new Reader(q,1),n=r.uv(),p=new Float32Array(n*2);let X=0,Z=0;for(let k=0;k<n;k++){X+=r.sv();Z+=r.sv();p[k*2]=X/4;p[k*2+1]=Z/4}c.piers.push({t:q[0],p})}
  return c;
}
export const cellId=s=>{const k=s.indexOf(','),m=s.indexOf('|');return[+s.slice(0,k),+s.slice(k+1,m)]};

/** The real places of data/places.json: shops with a door on their building, shops inside a mall, bigger places (kind 100 and up). The index in these lists is the number of the place.
 *  ty: 0 street door, 1 sign upstairs, 2 inside a building, 3 the building itself, 4 a place without a building on the map */
export function decodePlaces(P){
  const T=P.names.split('\n'),n=T.length,o={n,t:T,x:new Float32Array(n),z:new Float32Array(n),k:new Uint8Array(n),ty:new Uint8Array(n),row:new Uint8Array(n),w:new Float32Array(n),b:new Int32Array(n).fill(-1),cell:new Map()};let m=0;
  for(const key in P.cells){const[i,j]=key.split(',').map(Number),[S,B,F]=P.cells[key].split('|'),from=m,X0=Math.trunc((i+.5)*CELL*4),Z0=Math.trunc((j+.5)*CELL*4);let r=new Reader(S),x=X0,z=Z0,b=0;
    while(r.more){b+=r.uv();o.b[m]=b;o.k[m]=r.raw();const t=r.raw();o.ty[m]=t&3;o.row[m]=t>>2;x+=r.sv();z+=r.sv();o.x[m]=x/4;o.z[m]=z/4;if((t&3)<2)o.w[m]=r.raw()/4;m++}
    r=new Reader(B);x=X0;z=Z0;b=0;while(r.more){b+=r.uv();o.b[m]=b;o.k[m]=100+r.raw();o.ty[m]=3;x+=r.sv();z+=r.sv();o.x[m]=x/4;o.z[m]=z/4;m++}
    r=new Reader(F);x=X0;z=Z0;while(r.more){o.k[m]=100+r.raw();o.ty[m]=4;x+=r.sv();z+=r.sv();o.x[m]=x/4;o.z[m]=z/4;m++}
    o.cell.set(key,[from,m])}
  return o}
