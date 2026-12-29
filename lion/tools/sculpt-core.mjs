// نواة النحت: دوال مسافة ناعمة (SDF) ← شبكة عالية الدقة ← تبسيط بمستويات تفاصيل + ربط بالعظام + تظليل محيطي
import {MeshoptSimplifier as MS} from 'meshoptimizer/simplifier';
await MS.ready;
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const D=Math.PI/180;
let sd=11;export const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};export const reseed=s=>{sd=s};
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
export function n3(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
  const h=(a,b,c)=>hash(i+a,j+b,k+c);return lerp(lerp(lerp(h(0,0,0),h(1,0,0),u),lerp(h(0,1,0),h(1,1,0),u),v),lerp(lerp(h(0,0,1),h(1,0,1),u),lerp(h(0,1,1),h(1,1,1),u),v),w)}
export const hex=h=>{const n=parseInt(h.slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};

export class Sculpt{
  constructor(name,o){Object.assign(this,{name,k:.03,cell:.01,soft:.035,lods:[5000,1400,420],...o});this.g={body:[]};this.cur='body';this.bones=[];this.chains={};this.eyes=[];this.rigid=[];this.hairs=[];this.info={}}
  // عظام
  bone(n,parent,p){this.bones.push([n,parent,...p]);return this}
  chain(part,names,pts,soft=.3){this.chains[part]={names,pts,soft};return this}
  group(n,f){const c=this.cur;this.cur=n;this.g[n]??=[];f();this.cur=c}
  _p(o){o.k??=this.k;o.w??=1;(this.g[this.cur]).push(o);return o}
  // كبسولة مدببة: part اسم الجزء، s تمديد للمقطع
  cap(part,a,b,ra,rb,o={}){const c=[0,1,2].map(i=>(a[i]+b[i])/2),d=[0,1,2].map(i=>b[i]-a[i]);return this._p({t:0,part,a,b,ra,rb,c,d,i:1/(d[0]**2+d[1]**2+d[2]**2+1e-12),s:o.s||null,ms:o.s?Math.min(...o.s):1,...o})}
  // مجسم بيضوي مع دوران بالدرجات
  ell(part,c,r,o={}){let m=null;if(o.rot){const[x,y,z]=o.rot.map(v=>v*D),cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
    m=[cy*cz,-cy*sz,sy, sx*sy*cz+cx*sz,-sx*sy*sz+cx*cz,-sx*cy, -cx*sy*cz+sx*sz,cx*sy*sz+sx*cz,cx*cy]}return this._p({t:1,part,c,r,m,...o})}
  both(f){f(1,'L');f(-1,'R')}
  eye(part,c,r,dir,col,o={}){this.eyes.push({part,c,r,dir,col,...o})}
  // قطع صلبة: أنياب، حوافر حادة
  cone(part,a,b,r,col,o={}){this.rigid.push({part,a,b,r,col,...o})}
  hair(n,f){this.hairs.push([n,f])}
  // تقييم
  ev(p,x,y,z){if(p.t===0){let X=x,Y=y,Z=z;if(p.s){X=(x-p.c[0])/p.s[0]+p.c[0];Y=(y-p.c[1])/p.s[1]+p.c[1];Z=(z-p.c[2])/p.s[2]+p.c[2]}
      X-=p.a[0];Y-=p.a[1];Z-=p.a[2];let t=(X*p.d[0]+Y*p.d[1]+Z*p.d[2])*p.i;t=t<0?0:t>1?1:t;const u=X-p.d[0]*t,v=Y-p.d[1]*t,w=Z-p.d[2]*t;return(Math.sqrt(u*u+v*v+w*w)-(p.ra+(p.rb-p.ra)*t))*p.ms}
    let X=x-p.c[0],Y=y-p.c[1],Z=z-p.c[2];if(p.m){const m=p.m,a=m[0]*X+m[3]*Y+m[6]*Z,b=m[1]*X+m[4]*Y+m[7]*Z,c=m[2]*X+m[5]*Y+m[8]*Z;X=a;Y=b;Z=c}
    const r=p.r,a=X/r[0],b=Y/r[1],c=Z/r[2],k0=Math.sqrt(a*a+b*b+c*c),a2=a/r[0],b2=b/r[1],c2=c/r[2],k1=Math.sqrt(a2*a2+b2*b2+c2*c2);return k1<1e-9?-Math.min(...r):k0*(k0-1)/k1}
  sdf(P,x,y,z){let d=1e3;for(let i=0;i<P.length;i++){const p=P[i],e=this.ev(p,x,y,z),k=p.k;if(p.sub){const a=-d,h=Math.max(k-Math.abs(a-e),0)/k;d=-(Math.min(a,e)-h*h*k*.25)}else{const h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}}
    return this.disp?d-this.disp(x,y,z,d):d}
  grad(P,x,y,z,e){const f=(a,b,c)=>this.sdf(P,x+a*e,y+b*e,z+c*e),a=f(1,-1,-1),b=f(-1,-1,1),c=f(-1,1,-1),d=f(1,1,1),X=a-b-c+d,Y=-a-b+c+d,Z=-a+b-c+d,l=Math.hypot(X,Y,Z)||1;return[X/l,Y/l,Z/l]}
  poly(gn){ // شبكة سطح بدقة عالية لمجموعة واحدة
    const P=this.g[gn],h=this.cells?.[gn]||this.cell,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
    for(const p of P){if(p.sub)continue;for(let i=0;i<3;i++){let a,b;if(p.t===0){const s=p.s?p.s[i]:1,r=Math.max(p.ra,p.rb)*s,m=p.c[i];a=m+(Math.min(p.a[i],p.b[i])-m)*s-r;b=m+(Math.max(p.a[i],p.b[i])-m)*s+r}else{const r=p.m?Math.max(...p.r):p.r[i];a=p.c[i]-r;b=p.c[i]+r}lo[i]=Math.min(lo[i],a);hi[i]=Math.max(hi[i],b)}}
    const pad=this.k+h*3,B=6;for(let i=0;i<3;i++){lo[i]-=pad;hi[i]+=pad}const nb=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/(h*B))),n=nb.map(v=>v*B+1),V=new Float32Array(n[0]*n[1]*n[2]),st=[1,n[0],n[0]*n[1]],act=[];
    const R=h*B*.5*1.7321*1.35;
    for(let c=0;c<nb[2];c++)for(let b=0;b<nb[1];b++)for(let a=0;a<nb[0];a++){const d=this.sdf(P,lo[0]+(a+.5)*B*h,lo[1]+(b+.5)*B*h,lo[2]+(c+.5)*B*h),on=Math.abs(d)<R+this.k*.3;if(on)act.push([a,b,c]);else for(let z=c*B;z<=c*B+B;z++)for(let y=b*B;y<=b*B+B;y++){const o=z*st[2]+y*st[1];for(let x=a*B;x<=a*B+B;x++)if(!V[o+x])V[o+x]=d}}
    const done=new Uint8Array(V.length);for(const[a,b,c]of act)for(let z=c*B;z<=c*B+B;z++)for(let y=b*B;y<=b*B+B;y++)for(let x=a*B;x<=a*B+B;x++){const o=z*st[2]+y*st[1]+x;if(done[o])continue;done[o]=1;V[o]=this.sdf(P,lo[0]+x*h,lo[1]+y*h,lo[2]+z*h)||1e-7}
    const id=new Map(),pos=[],idx=[];
    const cellV=(x,y,z)=>{const o=z*st[2]+y*st[1]+x;if(id.has(o))return id.get(o);let cnt=0,sx=0,sy=0,sz=0;for(let q=0;q<8;q++){const A=V[o+(q&1)+(q>>1&1)*st[1]+(q>>2)*st[2]];for(let ax=0;ax<3;ax++){if(q>>ax&1)continue;const q2=q|1<<ax,Bv=V[o+(q2&1)+(q2>>1&1)*st[1]+(q2>>2)*st[2]];if(A<0===Bv<0)continue;const t=A/(A-Bv);sx+=(q&1)+(ax==0?t:0);sy+=(q>>1&1)+(ax==1?t:0);sz+=(q>>2)+(ax==2?t:0);cnt++}}
      let X=lo[0]+(x+sx/cnt)*h,Y=lo[1]+(y+sy/cnt)*h,Z=lo[2]+(z+sz/cnt)*h;for(let k=0;k<2;k++){const d=this.sdf(P,X,Y,Z),g=this.grad(P,X,Y,Z,h*.4),s=clamp(d,-h*.5,h*.5);X-=g[0]*s;Y-=g[1]*s;Z-=g[2]*s}
      const i=pos.length/3;pos.push(X,Y,Z);id.set(o,i);return i};
    for(const[a,b,c]of act)for(let z=c*B;z<c*B+B;z++)for(let y=b*B;y<b*B+B;y++)for(let x=a*B;x<a*B+B;x++){if(!x||!y||!z)continue;const o=z*st[2]+y*st[1]+x,A=V[o]<0;
      if(A!==V[o+1]<0){const q=[cellV(x,y-1,z-1),cellV(x,y,z-1),cellV(x,y,z),cellV(x,y-1,z)];A?idx.push(q[0],q[1],q[2],q[0],q[2],q[3]):idx.push(q[0],q[2],q[1],q[0],q[3],q[2])}
      if(A!==V[o+st[1]]<0){const q=[cellV(x-1,y,z-1),cellV(x-1,y,z),cellV(x,y,z),cellV(x,y,z-1)];A?idx.push(q[0],q[1],q[2],q[0],q[2],q[3]):idx.push(q[0],q[2],q[1],q[0],q[3],q[2])}
      if(A!==V[o+st[2]]<0){const q=[cellV(x-1,y-1,z),cellV(x,y-1,z),cellV(x,y,z),cellV(x-1,y,z)];A?idx.push(q[0],q[1],q[2],q[0],q[2],q[3]):idx.push(q[0],q[2],q[1],q[0],q[3],q[2])}}
    return{pos,idx,h}}
  // لون وفرو كل نقطة
  paint(P,x,y,z,n){let s=0,r=0,g=0,b=0,f=0,dm=1e9;const E=[];for(const p of P){if(p.sub&&!p.col)continue;const d=p.sub?Math.abs(this.ev(p,x,y,z)):this.ev(p,x,y,z);E.push(d);if(d<dm)dm=d}
    let i=0;const q=this.paintK||this.k*.22;for(const p of P){if(p.sub&&!p.col)continue;const w=Math.exp(-(E[i++]-dm)/(p.pk||q))*(p.cw||1),c=p._c||(p._c=hex(p.col||this.col));s+=w;r+=c[0]*w;g+=c[1]*w;b+=c[2]*w;f+=(p.fur??this.fur??.5)*w}
    let c=[r/s,g/s,b/s,f/s];if(this.tint)c=this.tint(x,y,z,n,c)||c;return c}
  // أوزان العظام
  weights(P,x,y,z){const W={};let dm=1e9;const E=P.map(p=>{if(p.sub)return 1e9;const d=this.ev(p,x,y,z);if(d<dm)dm=d;return d}),part={};
    P.forEach((p,i)=>{if(p.sub)return;const pt=p.wp||p.part;let w=Math.exp(-(E[i]-dm)/(p.soft||this.soft))*p.w;const m=pt.match(/^(F|H|ear|wing)([LR])$/);if(m){const sg=m[2]=='L'?1:-1;w*=ss(-.02,.02,x*sg)}part[pt]=Math.max(part[pt]||0,w)});
    let s=0;for(const k in part)s+=part[k];for(const k in part){const w=part[k]/s;if(w<.004)continue;const c=this.chains[k];if(!c){W[k]=(W[k]||0)+w;continue}
      // إسقاط على سلسلة المفاصل
      let bd=1e9,u=0;for(let i=0;i<c.pts.length-1;i++){const a=c.pts[i],b=c.pts[i+1],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=d[0]**2+d[1]**2+d[2]**2;let t=((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/l;const tc=clamp(t),q=Math.hypot(x-a[0]-d[0]*tc,y-a[1]-d[1]*tc,z-a[2]-d[2]*tc);if(q<bd-1e-9){bd=q;u=i+tc}}
      const nb=c.names.length;for(let i=0;i<nb;i++){ // كل عظمة تغطي المقطع i..i+1 مع انتقال ناعم
        const so=c.soft,a=i==0?1:ss(i-so,i+so,u),b2=i==nb-1?0:ss(i+1-so,i+1+so,u),v=a*(1-b2);if(v>.001)W[c.names[i]]=(W[c.names[i]]||0)+w*v}}
    return Object.entries(W).sort((a,b)=>b[1]-a[1]).slice(0,4)}
  ao(P,x,y,z,n){const R=this.aoR||this.H*.32;let o=0,t=0;for(let i=0;i<28;i++){const u=(i+.5)/28,a=i*2.39996,c=Math.sqrt(1-u*.92),s=Math.sqrt(u*.92);let v=[Math.cos(a)*s,Math.sin(a)*s,c];
      const up=Math.abs(n[2])<.9?[0,0,1]:[1,0,0],T=[up[1]*n[2]-up[2]*n[1],up[2]*n[0]-up[0]*n[2],up[0]*n[1]-up[1]*n[0]],l=Math.hypot(...T);T.forEach((q,j)=>T[j]=q/l);const Bt=[n[1]*T[2]-n[2]*T[1],n[2]*T[0]-n[0]*T[2],n[0]*T[1]-n[1]*T[0]],d=[0,1,2].map(j=>T[j]*v[0]+Bt[j]*v[1]+n[j]*v[2]);
      let q=this.H*.012,occ=0;for(let k=0;k<14&&q<R;k++){const e=this.sdf(P,x+d[0]*q,y+d[1]*q,z+d[2]*q);if(e<this.H*.0015){occ=1-q/R*.75;break}q+=Math.max(e,this.H*.008)}
      const w=.6+.4*clamp(d[1]*.5+.5);t+=w;o+=occ*w}return 1-o/t}
  build(log=true){const t0=Date.now(),all=this.lods.map(()=>({p:[],n:[],c:[],w:[],i:[]})),bi=Object.fromEntries(this.bones.map((b,i)=>[b[0],i])),frac={body:1,...(this.share||{})},surf={};
    const tot=Object.keys(this.g).reduce((a,k)=>a+(frac[k]??.12),0);
    for(const gn in this.g){const P=this.g[gn],m=this.poly(gn),nv=m.pos.length/3,A=new Float32Array(nv*7),F=new Float32Array(nv*4);
      for(let i=0;i<nv;i++){const x=m.pos[i*3],y=m.pos[i*3+1],z=m.pos[i*3+2],n=this.grad(P,x,y,z,m.h*.5),c=this.paint(P,x,y,z,n);A.set([...n,c[0],c[1],c[2],c[3]],i*7);F.set(c,i*4)}
      surf[gn]={m,A,P};const pos=new Float32Array(m.pos),I=new Uint32Array(m.idx),wn=.35,wc=this.wc||1.1;
      this.lods.forEach((t,L)=>{const target=Math.floor(t*3*(frac[gn]??.12)/tot/3)*3,lk=null;
        const[r,err]=MS.simplifyWithAttributes(I,pos,3,A,7,[wn,wn,wn,wc,wc,wc,.2],null,target,1,['RegularizeLight']);
        const o=all[L],map=new Map();for(const v of r){let k=map.get(v);if(k===undefined){k=o.p.length/3;map.set(v,k);const x=m.pos[v*3],y=m.pos[v*3+1],z=m.pos[v*3+2],n=[A[v*7],A[v*7+1],A[v*7+2]];o.p.push(x,y,z);o.n.push(...n);
            const oc=this._ao??=new Map(),ky=gn+v;let ao=oc.get(ky);if(ao===undefined){ao=this.ao(this.aoGroup?this.g[this.aoGroup]:P,x,y,z,n);oc.set(ky,ao)}
            o.c.push(F[v*4],F[v*4+1],F[v*4+2],ao,F[v*4+3]);o.w.push(this.weights(P,x,y,z).map(([b,q])=>{if(bi[b]===undefined)throw Error(this.name+': عظمة ناقصة '+b);return[bi[b],q]}))}o.i.push(k)}});
      if(log)console.log(this.name,gn,'سطح',nv,'←',all.map(o=>o.i.length/3).join('/'))}
    // عيون وأنياب
    const addG=(o,part,vs,ns,is,col,aux,ao=1)=>{const s=o.p.length/3;vs.forEach((v,i)=>{o.p.push(...v);o.n.push(...ns[i]);o.c.push(...col,ao,aux);o.w.push([[bi[part],1]])});for(const i of is)o.i.push(s+i)};
    this.lods.forEach((_,L)=>{const o=all[L];if(L<2)for(const e of this.eyes){const nu=L?8:16,nr=L?4:9,vs=[],ns=[],is=[];for(let j=0;j<=nr;j++)for(let i=0;i<=nu;i++){const t=j/nr*Math.PI,f=i/nu*Math.PI*2,n=[Math.sin(t)*Math.cos(f),Math.cos(t),Math.sin(t)*Math.sin(f)];ns.push(n);vs.push(n.map((q,k)=>e.c[k]+q*e.r))}
        for(let j=0;j<nr;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;is.push(a,a+1,b,b,a+1,b+1)}addG(o,e.part,vs,ns,is,hex(e.col),-1)}
      if(L<2)for(const c of this.rigid){const d=[0,1,2].map(i=>c.b[i]-c.a[i]),l=Math.hypot(...d),u=d.map(v=>v/l),up=Math.abs(u[1])<.9?[0,1,0]:[1,0,0],T=[up[1]*u[2]-up[2]*u[1],up[2]*u[0]-up[0]*u[2],up[0]*u[1]-up[1]*u[0]],tl=Math.hypot(...T);T.forEach((q,j)=>T[j]=q/tl);const B=[u[1]*T[2]-u[2]*T[1],u[2]*T[0]-u[0]*T[2],u[0]*T[1]-u[1]*T[0]],vs=[],ns=[],is=[],N=L?5:8,M=L?2:4,bend=c.bend||[0,0,0];
        for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const t=j/M,f=i/N*6.28318,r=c.r*Math.pow(1-t,.7)*(1-.0*t)+.0005,q=[0,1,2].map(k=>T[k]*Math.cos(f)+B[k]*Math.sin(f));vs.push([0,1,2].map(k=>c.a[k]+d[k]*t+q[k]*r*(k==0&&c.flat?c.flat:1)+bend[k]*t*t));ns.push(q)}
        for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;is.push(a,a+1,b,b,a+1,b+1)}addG(o,c.part,vs,ns,is,hex(c.col),c.aux??0)}});
    // شعر: بطاقات خصل (لبدة، ذيل، عرف)
    const H=[];if(this.hairs.length){const src=surf.body,pos=src.m.pos,I=src.m.idx,area=[];let S=0;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,u=[pos[b]-pos[a],pos[b+1]-pos[a+1],pos[b+2]-pos[a+2]],v=[pos[c]-pos[a],pos[c+1]-pos[a+1],pos[c+2]-pos[a+2]];S+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);area.push(S)}
      for(const[n,f]of this.hairs){let got=0,tr=0;while(got<n&&tr++<n*400){const r=rnd()*S;let a=0,b=area.length-1;while(a<b){const m=a+b>>1;area[m]<r?a=m+1:b=m}const v=I[a*3+(rnd()*3|0)],x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2],nn=[src.A[v*7],src.A[v*7+1],src.A[v*7+2]],h=f(x,y,z,nn);if(!h)continue;got++;
          let d=h.dir;const l=Math.hypot(...d);d=d.map(q=>q/l);const w=this.weights(src.P,x,y,z).map(([b,q])=>[bi[b],q]);H.push({p:[x,y,z],n:nn,d,len:h.len,wd:h.wd,g:h.g??.35,col:h.col,ao:h.ao??1,w})}}}
    this.out={all,H};if(log)console.log(this.name,'جاهز',((Date.now()-t0)/1000).toFixed(1)+'s','شعر',H.length);return this}
  pack(){const{all,H}=this.out,b=[],lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const o of all)for(let i=0;i<o.p.length;i++){lo[i%3]=Math.min(lo[i%3],o.p[i]);hi[i%3]=Math.max(hi[i%3],o.p[i])}
    const sc=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])+.001,q16=v=>Math.round(clamp(v)*65535),i8=v=>Math.round(clamp(v,-1,1)*127)&255,u8=v=>Math.round(clamp(v)*255);let bytes=[];const push16=v=>bytes.push(v&255,v>>8&255);
    const wt=w=>{const W=w.slice(0,4);while(W.length<4)W.push([0,0]);const s=W.reduce((a,x)=>a+x[1],0);let q=W.map(x=>Math.round(x[1]/s*255));q[0]+=255-q.reduce((a,x)=>a+x,0);bytes.push(...W.map(x=>x[0]),...q)};
    const lods=[];for(const o of all){const nv=o.p.length/3,off=bytes.length;for(let i=0;i<nv;i++){for(let k=0;k<3;k++)push16(q16((o.p[i*3+k]-lo[k])/sc));push16(0);for(let k=0;k<3;k++)bytes.push(i8(o.n[i*3+k]));bytes.push(i8(o.c[i*5+4]));for(let k=0;k<4;k++)bytes.push(u8(o.c[i*5+k]));wt(o.w[i])}
      const io=bytes.length;for(const i of o.i)push16(i);lods.push([nv,off,o.i.length,io]);while(bytes.length%4)bytes.push(0);if(nv>65535)throw Error('كبير')}
    const ho=bytes.length;for(const h of H){for(let k=0;k<3;k++)push16(q16((h.p[k]-lo[k])/sc));push16(Math.round(h.len*20000));for(let k=0;k<3;k++)bytes.push(i8(h.d[k]));bytes.push(u8(h.g));for(let k=0;k<3;k++)bytes.push(i8(h.n[k]));bytes.push(u8(h.wd*8));bytes.push(...h.col.map(u8),u8(h.ao));wt(h.w)}
    const r=v=>+v.toFixed(4);return{h:{b:this.bones.map(x=>[x[0],x[1],r(x[2]),r(x[3]),r(x[4])]),q:[...lo.map(r),r(sc)],l:lods,s:[H.length,ho],e:this.eyes.map(e=>[...e.c.map(r),r(e.r),...e.dir.map(r),e.slit||0]),i:this.info},bin:Buffer.from(bytes)}}
}
