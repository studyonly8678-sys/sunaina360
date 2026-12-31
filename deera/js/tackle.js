// Fishing gear and work bags: the fish of the Gulf, a crab, rod, line and float, the ice box, the wire trap, and what a delivery rider carries. Front is +z, everything stands on y = 0.
import*as THREE from'../vendor/three.module.min.js';
import{mat}from'./shaders.js';
const PI=Math.PI,HP=PI/2,TAU=PI*2,cos=Math.cos,sin=Math.sin;
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),mix=(a,b,t)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*t),cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const hs=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
/** what each fish looks like. h, w: height and width as a part of the length; p: where it is highest; pd: thickness before the tail; up: share of the height above the middle line; back, side, belly: colours; tail: fork 0 round … 1 deep */
const LOOK={
  hamour:{h:.285,w:.17,p:.36,pd:.105,up:.52,back:'#736552',side:'#a39479',belly:'#d6cab4',fin:'#7a6a55',tail:0,m:.10,r:.36,spots:['#a5683f',.50,38]},
  kanad:{h:.175,w:.105,p:.40,pd:.035,up:.50,back:'#4a5862',side:'#b7bfc3',belly:'#f1f3f3',fin:'#5d6a72',tail:1,m:.55,r:.22,bars:['#6b7a83',17,.42],low:1},
  safi:{h:.36,w:.13,p:.40,pd:.055,up:.52,back:'#66694f',side:'#9a9778',belly:'#d3ceb6',fin:'#7f7e60',tail:.35,m:.16,r:.34,spots:['#cfccb0',.34,46]},
  shari:{h:.36,w:.145,p:.36,pd:.085,up:.58,back:'#7f836a',side:'#b9b294',belly:'#e9e4d2',fin:'#a4946a',tail:.55,m:.28,r:.28,spots:['#a3b8c0',.40,44]},
  maid:{h:.215,w:.155,p:.38,pd:.085,up:.48,back:'#56666c',side:'#c3cbcd',belly:'#f5f6f4',fin:'#7c8a8e',tail:.65,m:.50,r:.24,lines:['#8f9ba0',7]},
  rabeeb:{h:.37,w:.125,p:.38,pd:.045,up:.52,back:'#a39a72',side:'#cfc594',belly:'#ece7cf',fin:'#d9bf62',tail:.95,m:.36,r:.24,bars:['#5a5847',8,.60]},
  subaiti:{h:.38,w:.155,p:.35,pd:.080,up:.60,back:'#69747c',side:'#bcc4c8',belly:'#eef0ef',fin:'#6e787f',tail:.55,m:.52,r:.24,lines:['#98a4aa',9]}};
/** a fish of length 1, head towards +z, back up, its middle at the origin */
const body=(k,f)=>{const N=46,M=26,B=hex(f.back),S=hex(f.side),W=hex(f.belly),sp=f.spots&&hex(f.spots[0]),br=f.bars&&hex(f.bars[0]),ln=f.lines&&hex(f.lines[0]),s=k.s,i0=s.n;
  // length without the tail fin: from .5 (snout) to -.33
  const Z=t=>.5-t*.83,Ht=t=>{const a=t<f.p?Math.pow(sin(t/f.p*HP),.62):f.pd/f.h+(1-f.pd/f.h)*Math.pow(cos((t-f.p)/(1-f.p)*HP),1.25);return Math.max(.012,a*f.h*sm(-.012,.03,t+.004))},Wd=t=>{const a=t<.30?Math.pow(sin(t/.30*HP),.60):.17+.83*Math.pow(cos((t-.30)/.70*HP),1.15);return Math.max(.008,a*f.w)};
  k.mt([f.r,f.m,0,0,255]);const dn=(F,t)=>(F(Math.min(1,t+.01))-F(Math.max(0,t-.01)))/(Math.min(1,t+.01)-Math.max(0,t-.01))/.83;
  for(let j=0;j<=N;j++){const t=Math.pow(j/N,1.18),h=Ht(t),w=Wd(t)/2,z=Z(t),dh=dn(Ht,t),dw=dn(Wd,t)/2;for(let q=0;q<=M;q++){const a=q/M*TAU,c=cos(a),e=sin(a),up=e>0?f.up:1-f.up,pw=.86,X=Math.sign(c)*Math.pow(Math.abs(c),pw)*w,Y=Math.sign(e)*Math.pow(Math.abs(e),pw)*h*up,nx=c/w,ny=e/(h*up),l=Math.hypot(nx,ny),nz=(Math.abs(c)*dw+Math.abs(e)*dh*up);
      // colours: dark back, light belly, then the marks of the kind
      const v=e*.5+.5;let col=v>.5?mix(S,B,sm(.60,.93,v)):mix(W,S,sm(.14,.46,v));if(sp){const u=hs(Math.round(t*f.spots[2]),Math.round(a*5.2+t*3)),g=1-sm(.40,.60,Math.abs(((t*f.spots[2]+.5)%1)-.5)*1.0+.12);if(u<f.spots[1]&&t>.03&&v>.14)col=mix(col,sp,.72*(.55+.45*g))}
      if(br){const b=Math.pow(Math.max(0,cos(t*f.bars[1]*TAU/2+sin(a*2)*.6)),3);col=mix(col,br,b*f.bars[2]*sm(.22,.5,v)*sm(.18,.30,t))}if(ln){const b=Math.pow(Math.abs(sin(v*f.lines[1]*PI)),6);col=mix(col,ln,b*.42*sm(.18,.26,t)*sm(.12,.3,v))}
      // gill cover, mouth
      const gl=Math.exp(-Math.pow((t-.235-.03*Math.abs(c))/.010,2));col=mix(col,[38,32,30],gl*.45*Math.abs(c));if(t<.075&&Math.abs(e+.22)<.16)col=mix(col,[52,34,32],.55);k.c=col.map(x=>cl(x|0,0,255));k.v(X,Y,z,nx/l,ny/l,nz,a*.1,t)}}
  for(let j=0;j<N;j++)for(let q=0;q<M;q++){const a=i0+j*(M+1)+q,b=a+M+1;s.tri(a,b,b+1);s.tri(a,b+1,a+1)}
  // eyes
  const te=.105,xe=Wd(te)/2*.93,ye=Ht(te)*f.up*.36,re=Math.min(.017,f.h*.052);for(const x of[-1,1]){k.mt([.2,.2,0,0,255]).col('#d9c37a').ball(x*xe*.96,ye,Z(te),re*.45,re*1.25,re*1.25,{n:10,m:6});k.mt([.06,0,0,0,255]).col('#0b0b0d').ball(x*xe*1.02,ye,Z(te),re*.42,re*.78,re*.78,{n:10,m:6})}
  // fins: thin leaves with rays
  const fc=hex(f.fin),leaf=(P,Q,x=0)=>{const n=P.length;for(const d of[1,-1]){const b=s.n;k.mt([f.r+.12,f.m*.5,0,0,255]);for(let i=0;i<n;i++){const y=.78+.22*(i%2);k.c=mix(fc,[255,255,255],.10).map(v=>v*y|0);k.v(P[i][2]||x,P[i][0],P[i][1],d,0,0,i*.1,0);k.c=mix(fc,[20,20,22],.16).map(v=>v*y|0);k.v(Q[i][2]||x,Q[i][0],Q[i][1],d,0,0,i*.1,1)}for(let i=0;i<n-1;i++){const a=b+i*2;if(d>0){s.tri(a,a+2,a+3);s.tri(a,a+3,a+1);s.tri(a,a+3,a+2);s.tri(a,a+1,a+3)}}}};
  const back=(t0,t1,H,F,n=11)=>{const P=[],Q=[];for(let i=0;i<=n;i++){const u=i/n,t=t0+(t1-t0)*u,y=Ht(t)*f.up;P.push([y*.93,Z(t)]);Q.push([y+H*F(u)*(i%2?.93:1),Z(t)-H*.42*(.4+u)])}leaf(P,Q)},under=(t0,t1,H,F,n=7)=>{const P=[],Q=[];for(let i=0;i<=n;i++){const u=i/n,t=t0+(t1-t0)*u,y=-Ht(t)*(1-f.up);P.push([y*.93,Z(t)]);Q.push([y-H*F(u),Z(t)-H*.5*(.4+u)])}leaf(P,Q)};
  if(f.low){back(.30,.58,.034,u=>1-u*.55);back(.60,.72,.075,u=>1-u*.8,6);under(.62,.74,.070,u=>1-u*.8,6);for(let i=0;i<7;i++){const t=.76+i*.033;back(t,t+.018,.018,()=>1,1);under(t,t+.018,.018,()=>1,1)}}
  else{back(.27,.62,.080,u=>.55+.45*sin(u*2.6+.35));back(.62,.88,.072,u=>1-u*.45);under(.62,.84,.078,u=>1-u*.55)}
  under(.32,.36,.10,u=>1-u*.4,3);for(const x of[-1,1]){const t=.27,X=x*Wd(t)/2*.98,y=-Ht(t)*(1-f.up)*.30,z=Z(t);leaf([[y+.018,z,X],[y,z,X],[y-.018,z,X]],[[y+.012,z-.13,X+x*.030],[y-.022,z-.145,X+x*.036],[y-.045,z-.105,X+x*.028]])}
  // tail fin
  const tz=Z(1)+.012,d=f.pd,H=f.tail>.8?.155:f.tail>.4?.135:.115,L=f.tail>.8?.165:.150,P=[],Q=[];for(let i=0;i<=12;i++){const u=i/12*2-1,g=Math.abs(u);P.push([u*d*.5,tz]);Q.push([u*H,tz-L*(f.tail?1-f.tail*.62*(1-Math.pow(g,1.3)):.72+.28*Math.sqrt(Math.max(0,1-u*u)))])}leaf(P,Q)};
/** the blue swimming crab, width 1 across the shell's spines */
const crab=k=>{const c1='#5d6f55',c2='#7f8f6c',b='#3d6fa0',w='#dfe4dd';k.mt([.34,0,0,0,255]).col(c1).ball(0,.13,0,.36,.12,.22,{n:18,m:9});k.col(c2).ball(0,.155,.03,.30,.11,.17,{n:16,m:8});k.col(w).ball(0,.10,0,.33,.10,.20,{n:16,m:8});for(const s of[-1,1]){k.mt([.34,0,0,0,255]).col(c1).tube([[s*.30,.14,.03],[s*.50,.15,.0]],[.050,.004],{n:7});k.col('#1c1c20').ball(s*.075,.21,.20,.020,.026,.020,{n:8,m:6});
    // claws
    k.col(b).tube([[s*.24,.12,.16],[s*.42,.13,.30],[s*.40,.13,.46]],[.045,.055,.045],{n:8});k.at(s*.40,.13,.46,-s*.45,()=>{k.col(b).ball(0,0,.10,.062,.045,.13,{n:10,m:7});k.col(w).tube([[.030,0,.20],[.034,0,.29],[.004,0,.36]],[.026,.018,.004],{n:6});k.col(b).tube([[-.030,0,.20],[-.036,0,.29],[-.006,0,.36]],[.022,.016,.004],{n:6})});
    for(let i=0;i<4;i++){const a=.20-i*.42,r0=.26,r1=.50+(i===1||i===2?.05:0),x=cos(a),z=sin(a);k.col(i===3?b:'#6f86a4').tube([[s*x*r0,.11,z*r0*.7],[s*x*(r0+r1)*.52,.17,z*(r0+r1)*.42],[s*x*r1,.02,z*r1*.8-.03]],[.026,.022,i===3?.045:.007],{n:6})}}};
/** length in metres of a fish of this kind that weighs w kilos */
export const span=(id,w)=>id==='gubgub'?.16+.12*w:({hamour:.375,kanad:.52,safi:.355,shari:.36,maid:.44,rabeeb:.365,subaiti:.35}[id]||.37)*Math.cbrt(w);
/** half its height, so that it can lie on the hands */
export const belly=(id,w)=>id==='gubgub'?.03:span(id,w)*(LOOK[id]||LOOK.shari).h*(1-(LOOK[id]||LOOK.shari).up);
/** a caught fish: lying along x with its head to the right of the one who holds it; hang: head up, held by the jaw */
export const fish=(id,w=1,o={})=>k=>{const L=span(id,w);if(id==='gubgub'){k.at(0,-.02,.04,0,()=>crab(k),o.flat?0:-1.15,0,L);return}const f=LOOK[id]||LOOK.shari;if(o.hang)k.at(0,-L*.40,.03,0,()=>k.at(0,0,0,0,()=>body(k,f),-HP,0,L),0,0);else if(o.flat)k.at(0,f.w*L*.5,0,o.flat===1?0:o.flat,()=>k.at(0,0,0,0,()=>body(k,f),0,HP,L));else k.at(0,.02,.06,-HP,()=>body(k,f),.05,0,L)};
/** the rod: grip at the origin, tip forwards and up. b = how far it bends 0..1. TIP(b) gives the end of it */
const RP=(b,t)=>{const a=.86-b*1.05*t*t,L=2.55;let y=0,z=0;for(let i=0;i<20;i++){const u=(i+.5)/20*t,q=.86-b*1.15*u*u;y+=sin(q)*L*t/20;z+=cos(q)*L*t/20}return[0,y,z,a]};
export const tip=b=>{const p=RP(b,1);return[p[1],p[2]]};
export const rod=(b=0)=>k=>{const P=[],W=[];for(let i=0;i<=16;i++){const p=RP(b,i/16);P.push([0,p[1],p[2]]);W.push(.0085-.0068*i/16)}k.mt([.28,.1,0,0,255]).col('#23262c').tube(P,W,{n:7});k.mt([.9,0,0,0,4]).col('#b98c58').tube([[0,-.30*sin(.86),-.30*cos(.86)],[0,.16*sin(.86),.16*cos(.86)]],.0155,{n:9});k.mt([.4,0,0,0,255]).col('#c8102e').tube([[0,.17*sin(.86),.17*cos(.86)],[0,.21*sin(.86),.21*cos(.86)]],.0125,{n:8});
  k.at(0,.038,.078,0,()=>{k.mt('steel').col('#8d949b').tube([[-.026,0,0],[.026,0,0]],.031,{n:14});k.mt([.7,0,0,0,255]).col('#e6ecdf').tube([[-.015,0,0],[.015,0,0]],.0335,{n:14});k.mt('steel').col('#6e757c').tube([[.026,0,0],[.045,0,0],[.045,-.035,.02]],.004,{n:5});k.mt([.4,0,0,0,255]).col('#17181b').ball(.052,-.037,.022,.011,.011,.011,{n:7,m:5})});
  for(let i=4;i<=16;i+=2){const p=RP(b,i/16),r=.013-.0085*i/16;k.mt('steel').col('#b9bfc4').tube(Array.from({length:9},(_,j)=>{const a=j/8*TAU;return[cos(a)*r,p[1]-r-.004+sin(a)*r,p[2]]}),.0014,{n:4})}};
/** a float that is seen from far */
export const bob=q=>q.at(0,0,0,0,()=>float(q),0,0,1.65);
const float=k=>{k.mt([.3,0,.12,0,255]).col('#e8201c').lathe(0,-.055,0,[[0,0],[.045,.03],[.062,.075]],{n:14});k.mt([.35,0,.10,0,255]).col('#f6f4ee').lathe(0,.02,0,[[.062,0],[.045,.045],[.012,.065]],{n:14});k.mt([.3,0,.30,0,255]).col('#f7e03a').cyl(0,.08,0,.16,.009,.007,{n:7})};
/** ice box with ice and n fish in it, the lid stands open */
export const icebox=(L=[],o={})=>k=>{const w=.31,d=.19,h=.33;k.mt([.45,0,0,0,255]).col(o.c||'#1d63a8').box(-w,0,-d,w,h,d,{b:.022,skip:'u'});k.col('#f1f2f0');for(const[a,b,c,e]of[[-w,-d,w,-d+.035],[-w,d-.035,w,d],[-w,-d,-w+.035,d],[w-.035,-d,w,d]])k.box(a,h-.03,b,c,h+.004,e,{b:.005});for(const s of[-1,1])k.box(s*w-.012,.20,-.07,s*w+.012,.235,.07,{b:.005});k.at(0,h+.01,-d,0,()=>{k.col('#f1f2f0').box(-w,0,-.04,w,.05*1,0,{b:.01});k.box(-w,.0,-.045,w,d*2,-.012,{b:.014})},-.30);
  k.mt([.25,0,0,0,255]).col('#dcebf2');for(let i=0;i<46;i++){const x=(hs(i,1)-.5)*(w*1.75),z=(hs(i,2)-.5)*(d*1.7);k.at(x,h-.085+hs(i,3)*.025,z,hs(i,4)*3,()=>k.box(-.024,-.02,-.02,.024,.022,.02,{b:.007}),hs(i,5)*.8)}L.slice(-4).forEach((q,i)=>k.at((i%2?.03:-.03),h-.055+i*.022,-.075+i*.05,i%2?.12:-.10,()=>fish(q.k,Math.min(q.w,q.k==='kanad'?1.0:1.6),{flat:HP})(k)))};
/** wire trap (gargoor): a dome of wire net with a funnel, a float on a rope lies on it */
export const trap=(r=.62)=>k=>{const N=22,M=9,y=t=>sin(t*HP)*r*.86,R=t=>cos(t*HP)*r;k.mt([.45,.7,0,0,255]).col('#8f8d84');for(let i=0;i<N;i++){const a=i/N*TAU;if(Math.abs(a-HP)<.30)continue;for(const d of[.55,-.55])k.tube(Array.from({length:M+1},(_,j)=>{const t=j/M*.97,b=a+d*t;return[cos(b)*R(t),y(t),sin(b)*R(t)]}),.0032,{n:4})}for(const t of[0,.35,.65,.97])k.tube(Array.from({length:29},(_,i)=>{const a=i/28*TAU;return[cos(a)*R(t),y(t)+.004,sin(a)*R(t)]}),t?.004:.009,{n:5});
  for(let i=0;i<12;i++){const a=i/12*TAU;k.tube([[cos(a)*.19,.24+sin(a)*.19,r*.93],[cos(a)*.10,.20+sin(a)*.10,r*.30]],.0032,{n:4})}k.tube(Array.from({length:21},(_,i)=>{const a=i/20*TAU;return[cos(a)*.19,.24+sin(a)*.19,r*.93]}),.006,{n:5});for(let i=0;i<9;i++)k.tube([[-r+.02+i*r*.245,.006,-Math.sqrt(Math.max(0,r*r-(r-.02-i*r*.245)**2))],[-r+.02+i*r*.245,.006,Math.sqrt(Math.max(0,r*r-(r-.02-i*r*.245)**2))]],.003,{n:4});k.mt('raw').col('#3b7fc4').tube([[0,r*.86,0],[.16,r*.80,.10],[.30,r*.52,.24]],.007,{n:5});k.mt([.5,0,0,0,255]).col('#f3f1ea').ball(.33,r*.46,.27,.075,.075,.075,{n:12,m:8})};
/** a small folding stool */
export const stool=(c='#2a6a8a')=>k=>{k.mt('steel').col('#9aa0a6');for(const s of[-1,1]){k.tube([[s*.17,0,-.15],[s*.17,.40,.15]],.010,{n:6});k.tube([[s*.17,0,.15],[s*.17,.40,-.15]],.010,{n:6})}for(const z of[-.15,.15]){k.tube([[-.17,.40,z],[.17,.40,z]],.010,{n:6});k.tube([[-.17,.02,z],[.17,.02,z]],.008,{n:6})}k.mt('cloth').col(c);const n=6;for(let i=0;i<n;i++){const a=i/n*2-1,b=(i+1)/n*2-1,y=u=>.398-.045*(1-u*u);k.quad([-.165,y(b),b*.15],[.165,y(b),b*.15],[.165,y(a),a*.15],[-.165,y(a),a*.15],{n:[0,1,0],sub:9});k.quad([.165,y(b)-.004,b*.15],[-.165,y(b)-.004,b*.15],[-.165,y(a)-.004,a*.15],[.165,y(a)-.004,a*.15],{n:[0,-1,0],sub:9})}};
/** paper bag with something warm in it, hangs from the hand */
export const paper=(c='#c8a06a',d='#b5121b')=>k=>{k.mt([.9,0,0,0,255]).col(c);const w=.13,z=.075,y0=-.40,y1=-.10;k.box(-w,y0,-z,w,y1,z,{b:.004});k.col('#a9834f').box(-w+.004,y1-.004,-z+.004,w-.004,y1+.001,z-.004,{b:.001});k.at(0,(y0+y1)/2,z+.0018,0,()=>{k.mt([.8,0,0,0,255]).col(d).disc(0,0,0,.055,{n:24});k.col('#fff6e2').disc(0,.0012,0,.037,{n:22});k.col(d).disc(0,.0022,0,.018,{n:16})},HP);k.mt('raw').col('#e9ddc4');for(const s of[-1,1])k.tube([[-.05,y1,s*z*.8],[-.045,-.02,s*.02],[.045,-.02,s*.02],[.05,y1,s*z*.8]],.0035,{n:5})};
/** a rider's big insulated box */
export const coolbox=(c='#0f8f86',d='#ffd34d')=>k=>{k.mt('cloth').col(c).box(-.22,0,-.22,.22,.44,.22,{b:.02});k.col(d);for(const y of[.06,.36])k.box(-.223,y,-.223,.223,y+.02,.223,{b:.004});k.mt('cloth').col('#0c5f59').box(-.215,.44,-.215,.215,.455,.215,{b:.006})};
/** a line through the air: hanging loose or tight */
export class Thread{
  constructor(g,n=16){const G=this.G=new THREE.BufferGeometry();this.n=n;this.a=new THREE.BufferAttribute(new Float32Array(n*3),3);this.a.setUsage(THREE.DynamicDrawUsage);G.setAttribute('position',this.a);const I=[];for(let i=0;i<n-1;i++)I.push(i,i+1);G.setIndex(I);this.m=new THREE.LineSegments(G,mat({transparent:true,depthWrite:false,vs:`out vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fs:`in vec3 wp;void main(){vec3 l=vec3(.93,.95,.90)*(uSun*max(uSunDir.y,.05)*.30+ambient(vec3(0.,1.,0.))+lampLight(wp,vec3(0.,1.,0.)));oC=vec4(finish(l),.85);}`}));this.m.frustumCulled=false;this.m.renderOrder=85;this.g=g;g.world.scene.add(this.m)}
  set(a,b,sag=0){const p=this.a.array,n=this.n;for(let i=0;i<n;i++){const t=i/(n-1);p[i*3]=a[0]+(b[0]-a[0])*t;p[i*3+1]=a[1]+(b[1]-a[1])*t-sag*4*t*(1-t);p[i*3+2]=a[2]+(b[2]-a[2])*t}this.a.needsUpdate=true}
  show(v){this.m.visible=v}
  kill(){this.g.world.scene.remove(this.m);this.G.dispose()}
}
/** what else comes up on the hook: 0 an old slipper, 1 a plastic bag, 2 an oyster */
export const junk=i=>k=>{if(i===0){k.mt([.85,0,0,0,11]).col('#5a3a22');k.at(0,.03,0,.25,()=>{k.box(-.045,0,-.13,.045,.018,.13,{b:.012});k.col('#3c2716').tube([[-.045,.015,.035],[-.03,.055,.06],[0,.062,.07],[.03,.055,.06],[.045,.015,.035]],.011,{n:7});k.mt([.4,0,0,0,255]).col('#4c6a3a');for(let j=0;j<7;j++)k.tube([[hs(j,1)*.08-.04,.02,hs(j,2)*.22-.11],[hs(j,3)*.1-.05,-.05,hs(j,2)*.22-.10],[hs(j,4)*.12-.06,-.13-hs(j,5)*.05,hs(j,2)*.22-.11]],[.004,.002],{n:4})},-.35)}
  else if(i===1){k.mt([.28,0,0,0,255]).col('#e9eef0');k.soft(-.13,-.20,-.05,.13,.10,.05,.06,{n:9,puff:.03});for(const s of[-1,1])k.tube([[s*.09,.09,0],[s*.07,.18,.01],[s*.025,.17,0],[s*.02,.09,0]],.007,{n:5})}
  else for(const s of[0,1])k.at(0,s?.012:0,0,0,()=>{k.mt([.8,0,0,0,4]).col(s?'#7b6c58':'#6a5d4c').ball(0,0,0,.075,.020,.085,{n:16,m:7});k.col('#5a4e3e');for(let j=1;j<4;j++)k.tube(Array.from({length:13},(_,q)=>{const a=q/12*PI;return[cos(a)*.075*(1-j*.2),(s?1:-1)*(.012+.004*j),.02+sin(a)*.065*(1-j*.2)]}),.0022,{n:4})},s?-.10:0)};
/** rings that run away over still water */
export class Rings{
  constructor(g,N=8){const G=this.G=new THREE.BufferGeometry(),P=[],I=[];for(let i=0;i<N;i++){for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])P.push(a,b,i);I.push(i*4,i*4+2,i*4+1,i*4,i*4+3,i*4+2)}G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));G.setIndex(I);this.u=Array.from({length:N},()=>new THREE.Vector4(0,0,-99,1));this.i=0;this.g=g;
    this.m=new THREE.Mesh(G,mat({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{uQ:{value:this.u}},vs:`uniform float uTime;uniform vec4 uQ[${N}];out vec2 c;out vec3 wp;flat out float a;void main(){vec4 q=uQ[int(position.z+.5)];a=(uTime-q.z)/1.9;float s=q.w*(.12+1.25*sqrt(clamp(a,0.,1.)));c=position.xy;wp=vec3(q.x+position.x*s,.045,q.y+position.y*s);gl_Position=a<0.||a>1.?vec4(0.,0.,9.,1.):projectionMatrix*viewMatrix*vec4(wp,1.);}`,fs:`in vec2 c;in vec3 wp;flat in float a;void main(){float r=length(c),w=.10+.05*a,k=smoothstep(w,0.,abs(r-.86))+.6*smoothstep(w,0.,abs(r-.52))*(1.-a);float f=k*(1.-a)*(1.-a);if(f<.01)discard;vec3 l=vec3(.92,.97,1.)*(uSun*max(uSunDir.y,.05)*.24+ambient(vec3(0.,1.,0.))+lampLight(wp,vec3(0.,1.,0.)));oC=vec4(finish(l),f*.55);}`}));this.m.frustumCulled=false;this.m.renderOrder=71;g.world.scene.add(this.m)}
  add(x,z,s=1){this.u[this.i=(this.i+1)%this.u.length].set(x,z,this.g.time,s)}
  kill(){this.g.world.scene.remove(this.m);this.G.dispose()}
}
