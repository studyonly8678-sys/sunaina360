// What is solid and what the ground is: walls, houses, trees, bridges, sea and sand.
import{project,humps}from'./roads.js';
import{CELL}from'./codec.js';
import{DUNE}from'./terrain.js';
const BIN=16,MG=128,NB=(CELL+2*MG)/BIN; // every cell also knows its solids that stick out, up to MG metres
export const SURF={dirt:0,paved:1,grass:2,sand:3,rock:4,pond:5,road:6,deck:7,roof:8,track:9};
/** solid kinds: 1 house, 2 yard wall, 3 bridge rail, 4 landmark, 5 bench/shelter; round things: 10 trunk, 11 lamp post, 12 container, 13 pole */
function csr(n,bbox){const cnt=new Uint32Array(NB*NB+1),R=[];for(let k=0;k<n;k++){const[x0,z0,x1,z1]=bbox(k),a=Math.max(0,Math.floor((x0+MG)/BIN)),b=Math.min(NB-1,Math.floor((x1+MG)/BIN)),c=Math.max(0,Math.floor((z0+MG)/BIN)),d=Math.min(NB-1,Math.floor((z1+MG)/BIN));R.push(a,b,c,d);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)cnt[j*NB+i+1]++}
  for(let k=0;k<NB*NB;k++)cnt[k+1]+=cnt[k];const at=cnt.slice(),it=new Uint32Array(cnt[NB*NB]);for(let k=0;k<n;k++){const[a,b,c,d]=R.slice(k*4,k*4+4);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)it[at[j*NB+i]++]=k}return{s:cnt,it}}
const pr={},g0={};
export class Phys{
  constructor(W){this.W=W;this.T=W.T;this.G=W.G;this.cells=new Map();this.tiles=new Map();this.lm=new Map();this.extra=[];
    for(const s of W.lmSolid||[]){const p=s.p,keys=new Set();let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<p.length;k+=2){x0=Math.min(x0,p[k]);x1=Math.max(x1,p[k]);z0=Math.min(z0,p[k+1]);z1=Math.max(z1,p[k+1])}
      for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++)keys.add(i+','+j);for(const k of keys)(this.lm.get(k)||this.lm.set(k,[]).get(k)).push(s)}
    // the race circuit is painted ground, not part of the road graph
    this.trk=new Map();const t=W.meta.track||[];for(let k=0;k<t.length;k++){const a=t[k],b=t[(k+1)%t.length];for(let i=Math.floor((Math.min(a[0],b[0])-12)/64);i<=Math.floor((Math.max(a[0],b[0])+12)/64);i++)for(let j=Math.floor((Math.min(a[1],b[1])-12)/64);j<=Math.floor((Math.max(a[1],b[1])+12)/64);j++){const q=i+','+j;(this.trk.get(q)||this.trk.set(q,[]).get(q)).push([a[0],a[1],b[0],b[1]])}}
    W.listeners.push((t,c)=>{if(t==='drop')this.cells.delete(c.i*4096+c.j);else if(c.near&&c.near!==1)this.build(c)})}
  build(c){const o=c.near.o,ox=c.i*CELL,oz=c.j*CELL,S=[],K=[],R=[],B=[];
    const ring=(p,o0,o1,y0,y1,kind)=>{let A=0;for(let a=o1-1,b=o0;b<o1;a=b++)A+=p[a*2]*p[b*2+1]-p[b*2]*p[a*2+1];const s=A>0?1:-1;for(let a=o1-1,b=o0;b<o1;a=b++){if(s>0)S.push(p[a*2],p[a*2+1],p[b*2],p[b*2+1],y0,y1);else S.push(p[b*2],p[b*2+1],p[a*2],p[a*2+1],y0,y1);K.push(kind)}};
    if(o.info)for(let b=0;b<o.info.length/6;b++){const I=o.info,k=b*6;ring(o.ring,o.off[b],o.off[b+1],I[k+3]-3,I[k+4],1);B.push([I[k],I[k+1],I[k+2],I[k+4],o.ring,o.off[b],o.off[b+1],I[k+3],I[k+5]])}
    for(const s of this.lm.get(c.k)||[]){const p=s.p.map((v,k)=>v-(k&1?oz:ox)),n=p.length/2;ring(p,0,n,s.y0,s.y1,4);let x=0,z=0,r=0;for(let k=0;k<n;k++){x+=p[k*2]/n;z+=p[k*2+1]/n}for(let k=0;k<n;k++)r=Math.max(r,Math.hypot(p[k*2]-x,p[k*2+1]-z));B.push([x,z,r,s.y1,p,0,n,s.y0,15])}
    if(o.walls)for(let k=0;k<o.walls.length;k+=6){S.push(...o.walls.subarray(k,k+6));K.push(2)}
    const b=c.base&&c.base!==1&&c.base.o;if(b){if(b.rails)for(let k=0;k<b.rails.length;k+=6){S.push(...b.rails.subarray(k,k+6));K.push(3)}
      if(b.trees)for(let k=0;k<b.trees.length;k+=5){const t=b.trees[k+4];if(t===3)continue;R.push(b.trees[k],b.trees[k+2],t===4?.35:.24*b.trees[k+3],b.trees[k+1]-1,b.trees[k+1]+5,10,k)}
      if(b.props)for(let k=0;k<b.props.length;k+=5){const[x,y,z,h,t]=b.props.subarray(k,k+5),co=Math.cos(h),si=Math.sin(h),at=(a,d)=>[x+a*co-d*si,z+a*si+d*co];if(t===10||t===11)R.push(x,z,.16,y-1,y+9,11,k);else if(t===0)R.push(x,z,.85,y-1,y+1.35,12,k);else if(t===3)for(const d of[-1.8,1.8]){const q=at(0,d);R.push(q[0],q[1],.22,y-1,y+6,13,k)}else if(t===2){for(const[a,d,e,f]of[[-1.95,.6,1.95,.6],[-1.9,.6,-1.9,-.5]]){const p=at(a,d),q=at(e,f);S.push(p[0],p[1],q[0],q[1],y-1,y+2.6);K.push(5)}}}}
    const nS=K.length,nR=R.length/7;this.cells.set(c.i*4096+c.j,{k:c.k,ox,oz,land:this.W.cellText.has(c.k),S:new Float32Array(S),K:new Uint8Array(K),R:new Float32Array(R),B,seg:csr(nS,k=>[Math.min(S[k*6],S[k*6+2]),Math.min(S[k*6+1],S[k*6+3]),Math.max(S[k*6],S[k*6+2]),Math.max(S[k*6+1],S[k*6+3])]),rnd:csr(nR,k=>[R[k*7]-1,R[k*7+1]-1,R[k*7]+1,R[k*7+1]+1]),roof:csr(B.length,k=>[B[k][0]-B[k][2],B[k][1]-B[k][2],B[k][0]+B[k][2],B[k][1]+B[k][2]]),shore:o.shore,surf:o.surf})}
  at(x,z){return this.cells.get(Math.floor(x/CELL)*4096+Math.floor(z/CELL))}
  /** a car took a lamp post down: it stops being solid and disappears from the street furniture */
  fell(it,car){const c=it.c,k=it.n*7;if(c.R[k+2]<-50)return;c.R[k+2]=-99;const w=this.W.cells.get(c.k),b=w&&w.base&&w.base!==1&&w.base.o;if(b){const A=b.props,q=it.k,two=A[q+4]===11,h=A[q+3];A[q+4]=-1;this.W.propsDirty=true;this.onFell&&this.onFell(it.x,A[q+1],it.z,h,two,car)}}
  ready(x,z){return !!this.at(x,z)||!this.W.cellText.has(Math.floor(x/CELL)+','+Math.floor(z/CELL))}
  /** calls cb(cell, binIndex, localX, localZ) for the bins a box touches */
  bins(x0,z0,x1,z1,cb){for(let i=Math.floor((x0-MG)/CELL);i<=Math.floor((x1+MG)/CELL);i++)for(let j=Math.floor((z0-MG)/CELL);j<=Math.floor((z1+MG)/CELL);j++){const c=this.cells.get(i*4096+j);if(!c)continue;const a=Math.max(0,Math.floor((x0-c.ox+MG)/BIN)),b=Math.min(NB-1,Math.floor((x1-c.ox+MG)/BIN)),d=Math.max(0,Math.floor((z0-c.oz+MG)/BIN)),e=Math.min(NB-1,Math.floor((z1-c.oz+MG)/BIN));for(let v=d;v<=e;v++)for(let u=a;u<=b;u++)cb(c,v*NB+u)}}
  /** push a circle out of everything solid between heights y0 and y1; cb(nx,nz,depth,kind,top,item) for every contact */
  touch(x,z,r,y0,y1,cb){if(this.room)return this.room.touch(x,z,r,y0,y1,cb);this.bins(x-r-.9,z-r-.9,x+r+.9,z+r+.9,(c,b)=>{const lx=x-c.ox,lz=z-c.oz,S=c.S;
      for(let q=c.seg.s[b];q<c.seg.s[b+1];q++){const n=c.seg.it[q],k=n*6;if(S[k+5]<=y0||S[k+4]>=y1)continue;const ax=S[k],az=S[k+1],dx=S[k+2]-ax,dz=S[k+3]-az,l2=dx*dx+dz*dz;if(l2<1e-4)continue;const t0=((lx-ax)*dx+(lz-az)*dz)/l2,t=t0<0?0:t0>1?1:t0,qx=lx-ax-dx*t,qz=lz-az-dz*t,d=Math.hypot(qx,qz),kind=c.K[n];
        if(kind===1||kind===4){ // closed outline, counter-clockwise in (x,z): outside is to the right of the edge
          const l=Math.sqrt(l2),sd=(qx*dz-qz*dx)/l;if(t0>0&&t0<1&&sd<0){if(sd>-.8)cb(dz/l,-dx/l,r-sd,kind,S[k+5],n)}else if(d<r&&d>1e-4&&sd>=-1e-3)cb(qx/d,qz/d,r-d,kind,S[k+5],n)}
        else if(d<r){if(d>1e-4)cb(qx/d,qz/d,r-d,kind,S[k+5],n)}}
      const R=c.R;for(let q=c.rnd.s[b];q<c.rnd.s[b+1];q++){const n=c.rnd.it[q],k=n*7;if(R[k+4]<=y0||R[k+3]>=y1)continue;const qx=lx-R[k],qz=lz-R[k+1],d=Math.hypot(qx,qz),rr=r+R[k+2];if(d<rr&&d>1e-4)cb(qx/d,qz/d,rr-d,R[k+5],R[k+4],{c,n,k:R[k+6],x:c.ox+R[k],z:c.oz+R[k+1]})}});
    for(const e of this.extra){if(e.y1<=y0||e.y0>=y1)continue;const qx=x-e.x,qz=z-e.z;if(e.hx){ // a box that is turned by e.a
        const c=Math.cos(e.a),s=Math.sin(e.a),u=qx*c+qz*s,v=-qx*s+qz*c,cu=u<-e.hx?-e.hx:u>e.hx?e.hx:u,cv=v<-e.hz?-e.hz:v>e.hz?e.hz:v;let nu=u-cu,nv=v-cv,l=Math.hypot(nu,nv);if(l>=r)continue;if(l<1e-4){const pu=e.hx-Math.abs(u),pv=e.hz-Math.abs(v);if(pu<pv){nu=Math.sign(u)||1;nv=0;l=-pu}else{nu=0;nv=Math.sign(v)||1;l=-pv}}else{nu/=l;nv/=l}cb(nu*c-nv*s,nu*s+nv*c,r-l,14,e.y1,e);continue}
      const d=Math.hypot(qx,qz);if(d<r+e.r&&d>1e-4)cb(qx/d,qz/d,r+e.r-d,14,e.y1,e)}}
  /** first solid hit on the way from a to b (heights ya, yb); returns the fraction 0..1, 1 when free */
  ray(ax,ya,az,bx,yb,bz){if(this.room)return this.room.ray(ax,ya,az,bx,yb,bz);let best=1;const x0=Math.min(ax,bx),x1=Math.max(ax,bx),z0=Math.min(az,bz),z1=Math.max(az,bz),dx=bx-ax,dz=bz-az;
    this.bins(x0,z0,x1,z1,(c,b)=>{const S=c.S;for(let q=c.seg.s[b];q<c.seg.s[b+1];q++){const k=c.seg.it[q]*6,px=S[k]+c.ox-ax,pz=S[k+1]+c.oz-az,ex=S[k+2]-S[k],ez=S[k+3]-S[k+1],D=dx*ez-dz*ex;if(Math.abs(D)<1e-9)continue;const t=(px*ez-pz*ex)/D,u=(px*dz-pz*dx)/D;if(t<0||t>=best||u<0||u>1)continue;const y=ya+(yb-ya)*t;if(y>S[k+4]&&y<S[k+5])best=t}});return best}
  /** edges close to a point, remembered per 32 m tile */
  roads(x,z){const i=Math.floor(x/32),j=Math.floor(z/32),k=i*8192+j;let l=this.tiles.get(k);if(l)return l;l=[];const cx=i*32+16,cz=j*32+16;for(const e of this.G.near(cx,cz,40)){project(this.G,e,cx,cz,pr);if(pr.d<24+this.G.hw[e]+2)l.push(e)}if(this.tiles.size>6000)this.tiles.clear();this.tiles.set(k,l);return l}
  /** is a carriageway closer than m metres beside its edge */
  nearRoad(x,z,m){for(const e of this.roads(x,z)){project(this.G,e,x,z,pr);if(pr.d<this.G.hw[e]+m)return true}return false}
  onTrack(x,z){const l=this.trk.get(Math.floor(x/64)+','+Math.floor(z/64));if(!l)return 0;let b=1e9;for(const[ax,az,bx,bz]of l){const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));b=Math.min(b,Math.hypot(ax+dx*t-x,az+dz*t-z))}return b<8.2?1:b<14?2:0}
  /** height of what is under (x,z) for something whose feet are at y */
  ground(x,z,y,o=g0){if(this.room)return this.room.ground(x,z,y,o);const G=this.G;let h=this.T.h(x,z),kind=-1,edge=-1,u=0,le=-1,low=0,lu=0;o.hump=0;o.low=0;
    const L=this.roads(x,z);for(const e of L){const cl=G.cls[e],hw=G.hw[e];if(G.hot[e]<0){if(kind>=6||cl>8&&cl!==9)continue;project(G,e,x,z,pr);if(pr.d<hw+.4){kind=G.flags[e]&2?0:cl===9?1:6;edge=e;u=pr.u;if(cl===5||cl===6){for(const q of humps(G,e)){const w=Math.abs(pr.s-q);if(w<1.9){const b=.5+.5*Math.cos(w/1.9*3.1416);o.hump=.10*b}}}}}
      else{project(G,e,x,z,pr);if(G.cut[e]&&pr.h<-.02){if(pr.d<hw+.56){const t=this.T.h(pr.x,pr.z);if(!pr.open||y<t-1.2){low=t+pr.h;le=e;lu=pr.u}}continue}if(pr.d>hw+.75)continue;const d=this.T.h(pr.x,pr.z)+pr.h+.03;if(pr.h<=.05){if(kind<6){kind=6;edge=e;u=pr.u}continue}if(d<=y+1.1&&(d>h||kind<6)){h=Math.max(h,d);kind=7;edge=e;u=pr.u}}}
    if(le>=0&&kind!==7){h=low;kind=7;edge=le;u=lu;o.low=1}   // on the floor of an underpass
    const c=this.at(x,z);o.wet=0;
    if(kind<7){const d=c?this.shore(c,x,z):this.sea(x,z);if(d>0){h=this.floor(c,x,z,d,h);kind=3;edge=-1;if(h<0)o.wet=-h}}
    if(y>h+1.5)this.bins(x,z,x,z,(c,b)=>{const lx=x-c.ox,lz=z-c.oz;for(let q=c.roof.s[b];q<c.roof.s[b+1];q++){const B=c.B[c.roof.it[q]];if(B[3]>y+.7||B[3]<=h)continue;const p=B[4];let inn=false;for(let a=B[6]-1,k=B[5];k<B[6];a=k++){const zi=p[k*2+1],zj=p[a*2+1];if((zi>lz)!==(zj>lz)&&lx<(p[a*2]-p[k*2])*(lz-zi)/(zj-zi)+p[k*2])inn=!inn}if(inn){h=B[3];kind=8;edge=-1;o.wet=0}}});
    if(kind<0){const t=this.onTrack(x,z);if(t)kind=t===1?9:0;else if(((x-DUNE.x)/DUNE.rx)**2+((z-DUNE.z)/DUNE.rz)**2<1)kind=3;else{kind=c&&c.surf?c.surf[Math.floor((z-c.oz)/4)*128+Math.floor((x-c.ox)/4)]:3;if(kind===6)kind=3;if(kind===5){const u=(x-c.ox)/4-.5,v=(z-c.oz)/4-.5,a=Math.floor(u),b=Math.floor(v),W=(i,j)=>c.surf[Math.max(0,Math.min(127,j))*128+Math.max(0,Math.min(127,i))]===5?1:0,f=u-a,q=v-b,k=(W(a,b)*(1-f)+W(a+1,b)*f)*(1-q)+(W(a,b+1)*(1-f)+W(a+1,b+1)*f)*q;h-=.44*Math.max(0,k*2-1);o.wet=.44*Math.max(0,k*2-1)}}}
    o.h=h+o.hump;o.kind=kind;o.e=edge;o.u=u;return o}
  /** height of the bottom d metres out at sea */
  floor(c,x,z,d,h){const b=c&&c.surf&&c.surf[Math.floor((z-c.oz)/4)*128+Math.floor((x-c.ox)/4)]===6?d<5?h+(.42-h)*d/5:d<12?.42-.82*(d-5)/7:d<24?-.4-.1*(d-12):-1.6-.06*(d-24):d<.5?h:d<1.6?h+.12-(h+.87)*(d-.5)/1.1:d<3.6?-.75-.375*(d-1.6):-1.5-.13*(d-3.6);return Math.max(-9,b)}
  bed(x,z){if(this.room)return 0;const c=this.at(x,z),h=this.T.h(x,z),d=c?this.shore(c,x,z):this.sea(x,z);return d>0?this.floor(c,x,z,d,h):h}
  /** metres out to sea at this point (0 or less on land) */
  shore(c,x,z){return!c.shore?(c.land?-60:60):(128-c.shore[Math.floor((z-c.oz)/2)*256+Math.floor((x-c.ox)/2)])/4}
  sea(x,z){if(this.room)return-60;const c=this.at(x,z);return c?this.shore(c,x,z):this.W.cellText.has(Math.floor(x/CELL)+','+Math.floor(z/CELL))?-1:60}
  /** nearest drivable edge */
  nearest(x,z,r=160,ok=e=>this.G.cls[e]<=8,all=0){let best=-1,bd=1e9;for(const e of this.G.near(x,z,r)){if(!ok(e)||!all&&this.G.shut[e])continue;project(this.G,e,x,z,pr);if(pr.d<bd){bd=pr.d;best=e}}return best<0?null:{e:best,...project(this.G,best,x,z,{})}}
}
