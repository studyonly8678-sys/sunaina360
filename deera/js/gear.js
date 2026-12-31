// Things of the desert, the sea and the feast: tents, camp fire, coffee, a pearl diver's tools, drums, sweets, the auction. Front is +z, everything stands on y = 0.
import*as F from'./furni.js';
import{kettle}from'./machines.js';
import{signo,frame}from'./pics.js';
const PI=Math.PI,HP=PI/2,TAU=PI*2,cos=Math.cos,sin=Math.sin;
/** ridge tent of cream canvas with a red lining. w along the ridge (x), d deep; open in front */
export const tent=(o={})=>k=>{const w=o.w||6.4,d=o.d||4.2,h=o.h||2.7,e=o.e||1.55,X=w/2,Z=d/2,c=o.col||'#eee6d3',n=10,m=5,sag=(u,v)=>-.10*sin(u*PI)*(.4+.6*sin(v*PI))-.05*sin(v*PI);
  const sheet=(z0,y0,z1,y1,cc,lift=0)=>{k.mt('cloth').col(cc);const s=k.s,b=s.n,ny=Math.abs(z1-z0),nz=(y0>y1?1:-1)*Math.sign(z1-z0)*(y0-y1),l=Math.hypot(ny,nz)||1;for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const u=i/n,v=j/m;k.v(-X-.12+(w+.24)*u,y0+(y1-y0)*v+sag(u,v)+lift,z0+(z1-z0)*v,0,ny/l,Math.sign(z1-z0)*Math.abs(y0-y1)/l,u*w,v*d)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=b+j*(n+1)+i,q=a+n+1;s.tri(a,q,q+1);s.tri(a,q+1,a+1)}void nz};
  sheet(0,h,Z+.25,e,c);sheet(0,h,-Z-.25,e,c);sheet(0,h,Z+.2,e,o.in||'#8c1f28',-.03);sheet(0,h,-Z-.2,e,o.in||'#8c1f28',-.03);
  // scalloped edge
  for(const s of[1,-1])for(let i=0;i<Math.round(w/.32);i++){const x=-X+i*.32+.16;k.mt('cloth').col(i&1?'#8c1f28':c);k.quad([x-.16,e-.20+(i&1?.03:0),s*(Z+.25)],[x+.16,e-.20+(i&1?.03:0),s*(Z+.25)],[x+.16,e+.02+sag((x+X)/w,1),s*(Z+.25)],[x-.16,e+.02+sag((x+X)/w,1),s*(Z+.25)],{n:[0,0,s],sub:9})}
  // walls: back and sides, the front is tied open
  k.mt('cloth').col(c);k.drape(X,-Z,-X,-Z,0,e,{f:2.2,a:.03,two:1});for(const s of[-1,1]){k.drape(s*X,-Z,s*X,Z,0,e,{f:2.2,a:.03,two:1});k.quad([s*X,e,Z],[s*X,e,-Z],[s*X,h-.05,-.02],[s*X,h-.05,.02],{n:[s,0,0],sub:.8});k.drape(s*X,Z,s*(X-.45),Z,0,e,{f:7,a:.05,two:1})}
  k.mt('carpet').col('#8c1f28');k.drape(X-.06,-Z+.06,-X+.06,-Z+.06,.0,e,{f:.5,a:.01,two:1});
  k.mt('wood').col('#8a6238');for(const x of[-X+.05,0,X-.05])k.cyl(x,0,0,h-.02,.045,.04,{n:8});
  k.mt('raw').col('#c9b48a');for(const s of[1,-1])for(let i=0;i<4;i++){const x=-X+i*w/3;k.tube([[x,e,s*(Z+.24)],[x+(i-1.5)*.10,.04,s*(Z+1.65)]],.009,{n:5});k.mt('wood').col('#6b4c2a').at(x+(i-1.5)*.10,0,s*(Z+1.65),0,()=>k.cyl(0,-.05,0,.22,.018,.024,{n:6}),s*.4);k.mt('raw').col('#c9b48a')}
  k.block(-X,-Z,X,-Z+.1,e);if(o.rug!==0){F.rug(k,w-.3,d-.2,{pic:o.pic??0,y:.015})}};
/** ring of stones with logs that glow */
export const fire=k=>{for(let i=0;i<11;i++){const a=i/11*TAU,r=.52+.04*sin(i*5);k.mt([.95,0,0,0,4]).col(['#6b5e50','#7d6f5e','#584d43'][i%3]).ball(cos(a)*r,.07,sin(a)*r,.13+.03*sin(i*3),.10,.12,{n:8,m:5})}k.mt([1,0,0,0,5]).col('#2a2421').disc(0,.02,0,.46,{n:18});for(let i=0;i<6;i++){const a=i*1.05+.3;k.at(0,0,0,a,()=>k.mt('raw').col(i&1?'#3a2415':'#23150d').tube([[.40,.05,0],[.05,.26,.02]],[.055,.045],{n:8}))}k.mt([1,0,.62,11,255]).col('#ff5a18').disc(0,.05,0,.33,{n:16});for(let i=0;i<9;i++){const a=i*2.4,r=.05+.02*i;k.mt([1,0,.55,11,255]).col(i&1?'#ff7a22':'#ff4210').ball(cos(a)*r,.07,sin(a)*r,.055,.04,.05,{n:6,m:4})}};
/** iron grate beside the fire with the black kettle and a dallah */
export const brew=k=>{k.mt('iron').col('#26221f');for(const s of[-1,1]){k.tube([[-.26,0,s*.16],[-.24,.28,s*.15],[.24,.28,s*.15],[.26,0,s*.16]],.010,{n:5})}for(let i=0;i<7;i++)k.tube([[-.22+i*.073,.28,-.15],[-.22+i*.073,.28,.15]],.006,{n:4});k.mt([1,0,0,0,5]).col('#2a2320').disc(0,.012,0,.24,{n:14});for(let i=0;i<14;i++){const a=i*2.4,r=.045*Math.sqrt(i);k.mt([1,0,i%3?.30:0,11,255]).col(i%3?'#e8481a':'#3a2a22').ball(cos(a)*r,.028,sin(a)*r,.032,.022,.028,{n:6,m:4})}kettle(k,-.09,.285,0,1.15,'#3a3632',.6);F.dallah(k,.14,.285,.02,1,-.5)};
/** tray on the floor: coffee, cups and dates */
export const tray=k=>{k.mt('brass').col('#d6ac52').lathe(0,0,0,[[0,.004],[.25,.004],[.27,.03],[.262,.032],[.245,.012],[0,.012]],{n:26});F.dallah(k,-.07,.012,-.04,1,.7);for(let i=0;i<4;i++)F.finjan(k,.06+(i%2)*.07,.012,-.10+Math.floor(i/2)*.075);F.dates(k,.05,.012,.10)};
/** seats on the sand: a back rest row, length L */
export const seats=(L,o={})=>k=>F.majlis(k,L,{pic:o.pic??1,col:o.col||'#8c1f28',col2:o.col2,seed:o.seed||3});
export const rug=(w,d,pic=0)=>k=>F.rug(k,w,d,{pic,y:.018});
/** lantern hung on a crooked stick */
export const lantern=(h=1.5)=>k=>{k.mt('wood').col('#5a3c20').tube([[0,0,0],[0,h,0],[.05,h+.10,0],[.17,h+.09,0]],[.022,.018,.013,.010],{n:7});k.at(.17,h-.27,0,0,()=>{k.mt('brass').col('#8a6a2c').lathe(0,0,0,[[0,0],[.075,0],[.08,.02],[.055,.045]],{n:12});k.mt([.2,0,.62,0,255]).col('#ffd08a').lathe(0,.045,0,[[.05,0],[.062,.05],[.056,.12],[.045,.15]],{n:12});k.mt('brass').lathe(0,.195,0,[[.056,0],[.06,.012],[.02,.06],[.008,.07]],{n:12});k.mt('iron').col('#333').tube([[-.05,.20,0],[-.06,.28,0],[0,.35,0],[.06,.28,0],[.05,.20,0]],.004,{n:4})})};
/** cord with bulbs between two points, d metres apart along x and h high */
export const bulbs=(d,h=3.2,n=0,cols=['#ffe2a0'])=>k=>{n=n||Math.round(d/.55);const y=t=>h-.10*d*(1-(2*t-1)**2)*.55;const P=[];for(let i=0;i<=16;i++)P.push([(i/16-.5)*d,y(i/16),0]);k.mt('rubber').col('#17181a').tube(P,.006,{n:4});for(let i=0;i<n;i++){const t=(i+.5)/n;k.mt([.2,0,.75,0,255]).col(cols[i%cols.length]).ball((t-.5)*d,y(t)-.055,0,.036,.048,.036,{n:8,m:6})}};
export const pole=(h=3.3,c='#8a6238')=>k=>{k.mt('wood').col(c).cyl(0,0,0,h,.05,.038,{n:9});k.mt('brass').col('#d8b04a').ball(0,h+.02,0,.05,.05,.05,{n:8,m:6})};
// ------------------------------------------------------------------ the diver
const net=(k,r,h,c='#c9b083')=>{k.mt('raw').col(c);const n=16,m=6,R=t=>r*(.62+.38*sin((.15+t*.80)*PI));for(let i=0;i<n;i++)for(const s of[-1,1]){const P=[];for(let j=0;j<=m;j++){const t=j/m,a=(i+s*j*.5)/n*TAU;P.push([cos(a)*R(t),h*t+.01,sin(a)*R(t)])}k.tube(P,.0042,{n:3})}for(const t of[0,1]){const P=[];for(let i=0;i<=20;i++)P.push([cos(i/20*TAU)*R(t),h*t+.01,sin(i/20*TAU)*R(t)]);k.tube(P,t?.012:.007,{n:5})}};
/** rope basket (deyyin) with its neck cord */
export const basket=(n=0)=>k=>{net(k,.19,.30);k.mt('raw').col('#b79b6a').tube([[-.15,.30,0],[-.17,.42,.05],[0,.52,.10],[.17,.42,.05],[.15,.30,0]],.007,{n:5});if(n)heap(k,.13,.05,n,7)};
/** stone weight with foot loop */
export const stone=k=>{k.mt([.9,0,0,0,4]).col('#6e675c').lathe(0,0,0,[[0,0],[.075,.004],[.10,.05],[.088,.15],[.055,.22],[.02,.245],[0,.25]],{n:14});k.mt('raw').col('#c9b083').tube([[0,.24,0],[-.07,.33,0],[0,.42,0],[.07,.33,0],[0,.24,0]],.011,{n:6});const P=[];for(let i=0;i<=34;i++)P.push([.26+cos(i*.62)*(.13+.002*i),.012+i*.0016,sin(i*.62)*(.13+.002*i)]);k.tube(P,.009,{n:5})};
/** nose clip of turtle horn on a cord */
export const clip=k=>{k.mt('gloss').col('#4a3018').tube([[-.018,0,0],[-.022,.022,0],[-.010,.040,0],[.010,.040,0],[.022,.022,0],[.018,0,0]],.0055,{n:6});k.mt('raw').col('#8a1c24').tube([[-.022,.03,0],[-.06,.05,.02],[-.09,.01,.05],[-.04,.004,.09],[.05,.004,.09],[.09,.01,.05],[.06,.05,.02],[.022,.03,0]],.0028,{n:4})};
export const knife=k=>{k.mt('wood').col('#6b4426').cyl(0,.012,0,.02,.012,.012,{n:7});k.at(0,.012,0,0,()=>{k.mt('wood').col('#6b4426').tube([[0,0,-.02],[0,0,-.12]],[.011,.013],{n:8});k.mt('chrome').col('#d5d9db').box(-.011,-.001,-.02,.011,.0015,.11,{b:.0005})})};
/** closed oysters thrown on a heap */
export function heap(k,r,h,n,seed=1){let q=seed;const R=()=>{q=(q*16807+11)%2147483647;return q/2147483647};for(let i=0;i<n;i++){const t=Math.sqrt(R()),a=R()*TAU,x=cos(a)*r*t,z=sin(a)*r*t,y=.012+h*(1-t*t)*R(),s=.036+R()*.016,c=['#6d6152','#7e7262','#5c5245','#8b7e6b'][(R()*4)|0];k.at(x,y,z,R()*TAU,()=>{k.mt([.85,0,0,0,4]).col(c);k.ball(0,0,0,s,s*.24,s*.92,{n:8,m:4});k.mt([.55,0,0,0,255]).col('#d8cdb8').ball(s*.05,0,0,s*.97,s*.05,s*.93,{n:8,m:2})},(R()-.5)*.8,(R()-.5)*.8)}}
export const oysters=(r=.5,h=.22,n=130)=>k=>heap(k,r,h,n,5);
/** palm-leaf mat with the tools of the trade laid out */
export const divergear=k=>{k.mt([.95,0,0,0,7]).col('#c8ad78').box(-.85,0,-.5,.85,.012,.5,{b:.004});for(let i=0;i<9;i++)k.col(i&1?'#b2945c':'#d6bf8f').box(-.85+i*.19,.012,-.5,-.85+i*.19+.095,.0135,.5,{b:0});k.at(-.5,.014,-.05,0,()=>stone(k));k.at(.12,.014,-.12,.4,()=>basket()(k));k.at(.55,.016,.12,.3,()=>clip(k),0,0,1.7);k.at(.30,.016,.32,1.1,()=>knife(k))};
/** unit rope from (0,0,0) to (0,1,0): stretched to any length by rope(q,a,b) */
export const cord=(r=.012,c='#d8c79c')=>k=>{k.mt('raw').col(c).cyl(0,0,0,1,r,r,{n:6,top:0})};
export const stretch=(T,q,a,b)=>{const G=q.G;if(!G)return;const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length()||1e-3;G.position.set(...a);G.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.divideScalar(l));G.scale.set(1,l,1)};
/** oar pushed out over the side: the diver's rope hangs from it */
export const oar=(l=4.6)=>k=>{k.mt('wood').col('#8f6d4d').tube([[0,0,-l*.42],[0,0,l*.44]],[.034,.028],{n:7});k.at(0,0,l*.44,0,()=>k.box(-.085,-.012,0,.085,.012,l*.16,{b:.006}));k.mt('raw').col('#cfc6b2').tube([[-.05,.03,-.05],[.05,.03,0],[-.05,.03,.05],[.05,-.03,.02]],.010,{n:4})};
/** the big pearl on red cloth */
export const gem=(r=.017)=>k=>{k.mt('wood').col('#7a4a26').lathe(0,0,0,[[0,0],[.085,0],[.10,.018],[.094,.020],[.080,.008],[0,.008]],{n:28});k.mt('cloth').col('#7a1020').soft(-.066,.008,-.066,.066,.026,.066,.028,{n:8,puff:.006});k.mt([.10,.20,.03,0,255]).col('#fbf1e6').ball(0,.026+r*.86,0,r,r,r,{n:30,m:22});for(const[a,b,s]of[[.036,.018,.32],[-.034,-.022,.28],[-.012,.040,.22]])k.ball(a,.030,b,r*s,r*s,r*s,{n:12,m:9})};
/** woven basket of palm leaves; fill: sweets and nuts */
export const zabeel=(o={})=>k=>{const s=o.s||1;k.at(0,0,0,0,()=>{k.mt([.95,0,0,0,7]).col('#caa864').lathe(0,0,0,[[.16,0],[.21,.06],[.245,.16],[.255,.26],[.262,.27],[.245,.262],[.235,.16]],{n:18});for(const y of[.07,.15,.23])k.col(['#8c2430','#2c6a4a','#8c2430'][Math.round(y*12)%3]).lathe(0,y,0,[[.212+y*.17,0],[.219+y*.17,.009],[.212+y*.17,.02]],{n:18});for(const a of[-1,1])k.col('#b2904e').tube([[a*.24,.25,-.05],[a*.29,.33,-.03],[a*.29,.33,.03],[a*.24,.25,.05]],.011,{n:6});if(o.fill!==0)sweets(k,.21,.20,.075,90)},0,0,s)};
export function sweets(k,r,y,h,n){let q=9;const R=()=>{q=(q*16807+7)%2147483647;return q/2147483647},C=['#d8202c','#f2b81c','#2a8a4a','#2a6ac0','#e86aa0','#f4efe2','#a8743c','#8a5a2c','#c89a5a'];for(let i=0;i<n;i++){const t=Math.sqrt(R()),a=R()*TAU,c=C[(R()*C.length)|0],x=cos(a)*r*t,z=sin(a)*r*t,Y=y+h*(1-t*t)*(.75+.25*R());if(R()<.45)k.mt('gloss').col(c).ball(x,Y,z,.015,.011,.011,{n:7,m:5});else k.at(x,Y,z,R()*TAU,()=>{k.mt([.25,0,0,0,255]).col(c).ball(0,0,0,.017,.010,.011,{n:7,m:4});for(const s of[-1,1])k.mt([.3,0,0,0,255]).col(c).tube([[s*.015,0,0],[s*.027,0,0]],[.003,.009],{n:5})},0,R()-.5)}}
/** small cloth bag of a child on gargee'an night */
export const bag=(c='#c8202a',d='#f2b81c')=>k=>{k.mt('cloth').col(c).lathe(0,-.20,0,[[0,0],[.065,.01],[.085,.06],[.080,.13],[.045,.18],[.055,.20]],{n:12});k.col(d).lathe(0,-.13,0,[[.0855,0],[.088,.012],[.0855,.024]],{n:12});k.mt('raw').col(d).tube([[-.045,-.02,0],[-.02,.05,0],[.02,.05,0],[.045,-.02,0]],.004,{n:4})};
// ------------------------------------------------------------------ music
/** big two-headed drum carried on a strap */
export const drum=(c='#8c1f28')=>k=>{k.at(0,0,0,0,()=>{k.mt('wood').col(c).lathe(0,-.26,0,[[.20,0],[.225,.04],[.235,.26],[.225,.48],[.20,.52]],{n:20});for(const y of[-.262,.255]){k.mt([.7,0,0,0,11]).col('#ead9b8').lathe(0,y,0,[[0,.007],[.198,.007],[.205,.004],[.20,0],[0,0]],{n:20});k.mt('raw').col('#d8b04a').lathe(0,y,0,[[.205,-.004],[.216,.004],[.205,.012]],{n:20})}k.mt('raw').col('#efe3c4');for(let i=0;i<14;i++){const a=i/14*TAU,b=a+PI/14;k.tube([[cos(a)*.212,-.25,sin(a)*.212],[cos(b)*.240,0,sin(b)*.240],[cos(a+TAU/14)*.212,.25,sin(a+TAU/14)*.212]],.005,{n:4})}},0,HP)};
export const tar=k=>{k.at(0,0,0,0,()=>{k.mt('wood').col('#8a5a30').lathe(0,-.03,0,[[.20,0],[.208,.004],[.208,.066],[.20,.07],[.197,.066],[.197,.004]],{n:26});k.mt([.7,0,0,0,11]).col('#eadcbc').disc(0,.036,0,.2,{n:26});k.disc(0,.035,0,.2,{n:26,down:1})},HP)};
// ------------------------------------------------------------------ the auction
/** table with a dark cloth, a glass case for the chest, the ledger and a hammer */
export const stand=k=>{k.block(-.8,-.38,.8,.38,.92);k.mt('wood').col('#4a2c16').box(-.78,0,-.36,.78,.88,.36,{b:.01});k.mt('cloth').col('#5a1420').soft(-.84,.84,-.42,.84,.92,.42,.03,{n:4});for(const s of[1,-1])k.drape(-.84,s*.425,.84,s*.425,.28,.90,{f:3.2,a:.022,two:1});k.mt('brass').col('#d8b04a');k.box(-.30,.92,-.20,.30,.95,.20,{b:.006});k.glass(()=>{k.mt([.03,0,.05,0,255]).col('#d6ebf0');k.quad([-.29,.95,.19],[.29,.95,.19],[.29,1.32,.19],[-.29,1.32,.19],{sub:9});k.quad([.29,.95,-.19],[-.29,.95,-.19],[-.29,1.32,-.19],[.29,1.32,-.19],{sub:9});for(const s of[-1,1])k.quad([s*.29,.95,s*.19],[s*.29,.95,-s*.19],[s*.29,1.32,-s*.19],[s*.29,1.32,s*.19],{sub:9});k.quad([-.29,1.32,.19],[.29,1.32,.19],[.29,1.32,-.19],[-.29,1.32,-.19],{sub:9})});k.mt('brass');for(const x of[-.29,.29])for(const z of[-.19,.19])k.box(x-.006,.95,z-.006,x+.006,1.325,z+.006,{b:.001})};
export const ledger=k=>{k.mt('leather').col('#4a1a14').box(-.17,0,-.12,.17,.018,.12,{b:.004});for(const s of[-1,1]){k.mt('paper').col('#f3ead4').box(s*.082-.078,.018,-.112,s*.082+.078,.034,.112,{b:.004});k.mt('paper').col('#4a4238');for(let i=0;i<9;i++)k.box(s*.082-.062,.0342,-.09+i*.02,s*.082+.045-(i%3)*.018,.0346,-.087+i*.02,{b:0})}k.mt('gloss').col('#1c2a4a').at(.05,.040,.03,.6,()=>k.tube([[0,0,-.07],[0,.004,.07]],[.002,.005],{n:6}))};
/** wooden crate */
export const crate=(w=.6,h=.42,d=.42,c='#a57c4a')=>k=>{k.mt('wood').col(c);for(let i=0;i<3;i++){const y=.02+i*h/3;for(const s of[-1,1]){k.box(-w/2,y,s*d/2-.012,w/2,y+h/3-.02,s*d/2+.012,{b:.003});k.box(s*w/2-.012,y,-d/2,s*w/2+.012,y+h/3-.02,d/2,{b:.003})}}k.box(-w/2,0,-d/2,w/2,.02,d/2)};
/** stack of fire wood */
export const logs=k=>{let i=0;for(let r=0;r<3;r++)for(let c=0;c<5-r;c++){const x=(c-(4-r)/2)*.15,y=.075+r*.13;k.mt('raw').col(['#5a3c22','#6b4a2c','#4a301b'][i++%3]).tube([[x,y,-.45+.03*(i%3)],[x+.01,y,.45-.04*(i%2)]],.068,{n:8});for(const s of[-1,1])k.mt('raw').col('#b8925c').at(x,y,s*(.45-.02*(i%3)),0,()=>k.disc(0,.0,0,.06,{n:8}),s*HP)}};
/** note that somebody dropped */
export const note=k=>{k.mt('paper').col('#efe2c2').quad([-.09,.012,.06],[.09,.004,.06],[.09,.014,-.06],[-.09,.004,-.06],{n:[0,1,0],sub:9})};
/** tow rope lying as a coil */
export const coil=k=>{const P=[];for(let i=0;i<=60;i++)P.push([cos(i*.52)*(.12+.0022*i),.012+i*.0022,sin(i*.52)*(.12+.0022*i)]);k.mt('raw').col('#e0a030').tube(P,.012,{n:5})};
/** round tray of rice with meat for many people */
export const feast=k=>{k.mt('steel').col('#d9dcdc').lathe(0,0,0,[[0,.004],[.40,.004],[.44,.045],[.432,.048],[.395,.014],[0,.014]],{n:32});k.mt([.75,0,0,0,5]).col('#e2b45c').lathe(0,.014,0,[[.38,0],[.33,.05],[.18,.095],[0,.11]],{n:26});let q=3;const R=()=>{q=(q*16807+5)%2147483647;return q/2147483647};for(let i=0;i<9;i++){const a=i*.7+R()*.3,r=.08+R()*.16;k.mt([.5,0,0,0,5]).col(['#8a4a20','#a35a28','#6f3a18'][i%3]).at(cos(a)*r,.105-r*.16,sin(a)*r,R()*6,()=>k.ball(0,0,0,.062,.036,.045,{n:8,m:6}),R()*.6)}for(let i=0;i<40;i++){const a=R()*TAU,r=Math.sqrt(R())*.33;k.mt('gloss').col(i%3?'#3a1c10':'#c8902c').ball(cos(a)*r,.112-r*.21,sin(a)*r,.010,.007,.007,{n:5,m:4})}};

// ------------------------------------------------------------------ the race circuit
const sheetQ=(k,x0,y0,x1,y1,z,i,back)=>{k.mt([.5,0,.02,0,255]).col('#ffffff').quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],{p:signo(i),n:[0,0,1],sub:9});if(back!==undefined)k.quad([x1,y0,back],[x0,y0,back],[x0,y1,back],[x1,y1,back],{p:signo(i),n:[0,0,-1],sub:9})};
/** gate over the start line, w wide; its front looks at the drivers */
export const gantry=(w=20)=>k=>{const X=w/2;for(const s of[-1,1]){k.mt('paint').col('#e8eaee').box(s*X-.26,0,-.26,s*X+.26,6.9,.26,{b:.04});k.mt('paint').col('#c8102e').box(s*X-.42,0,-.42,s*X+.42,1.15,.42,{b:.10});k.mt('paint').col('#ffffff').box(s*X-.43,.42,-.43,s*X+.43,.72,.43,{b:.10})}
  k.mt('paint').col('#16181d').box(-X,5.45,-.20,X,6.95,.20,{b:.03});sheetQ(k,-3.6,5.62,3.6,6.78,.215,32,-.215);for(const s of[-1,1]){const n=9,m=3,a=.40;for(let i=0;i<n;i++)for(let j=0;j<m;j++){k.mt('paint').col((i+j)&1?'#f4f4f2':'#101216');const x=s*(4.35+i*a),y=5.62+j*a;for(const f of[1,-1])k.quad([x-f*a/2,y,f*.212],[x+f*a/2,y,f*.212],[x+f*a/2,y+a-.01,f*.212],[x-f*a/2,y+a-.01,f*.212],{n:[0,0,f],sub:9})}}
  k.mt('steel').col('#8f959c');for(const s of[-1,1])k.tube([[s*1.95,5.45,.0],[s*1.95,5.0,.0]],.03,{n:6})};
/** five lamps under the gate, the first n are lit */
export const lamps=(n=0,c='#ff1a12')=>k=>{k.mt('plastic').col('#101114').box(-2.15,0,-.10,2.15,.74,.10,{b:.04});for(let i=0;i<5;i++){const on=i<n;k.at(-1.64+i*.82,.37,.10,0,()=>{k.mt('plastic').col('#050506').cyl(0,0,0,.05,.29,.29,{n:20});k.mt(on?[.4,0,.95,0,255]:[.25,0,0,0,255]).col(on?c:'#3a1210').cyl(0,.012,0,.05,.235,.235,{n:20})},HP)}};
/** chequered line across the road, w wide and d deep; slope = rise to the right */
export const cheque=(w=16.4,d=1.6,slope=0,n=26)=>k=>{const a=w/n,m=4,b=d/m;for(let i=0;i<n;i++)for(let j=0;j<m;j++){k.mt([.75,0,0,0,255]).col((i+j)&1?'#efefec':'#15161a');const x0=-w/2+i*a,z0=-d/2+j*b;k.quad([x0,x0*slope+.014,z0+b],[x0+a,(x0+a)*slope+.014,z0+b],[x0+a,(x0+a)*slope+.014,z0],[x0,x0*slope+.014,z0],{n:[0,1,0],sub:9})}};
/** the painted corner of a starting place */
export const slot=(sx=0,sz=0)=>k=>{k.mt([.75,0,0,0,255]).col('#efefec');const q=(x0,z0,x1,z1)=>{const h=(x,z)=>x*sx+z*sz+.013;k.quad([x0,h(x0,z1),z1],[x1,h(x1,z1),z1],[x1,h(x1,z0),z0],[x0,h(x0,z0),z0],{n:[0,1,0],sub:9})};q(-1.35,2.45,1.35,2.60);q(-1.35,1.55,-1.21,2.45);q(1.21,1.55,1.35,2.45)};
/** wall of old tyres, painted red and white in turn */
export const wall=(n=8)=>k=>{for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.68;for(let y=0;y<4;y++){k.mt('rubber').col(i&1?(y&1?'#c42030':'#e9e7e2'):'#1b1c1f').lathe(x,.02+y*.225,0,[[.17,0],[.30,.004],[.335,.05],[.335,.16],[.30,.214],[.17,.218]],{n:16})}}};
/** flag on a short stick, held in the hand. kind 0 chequered, 1 Bahrain, else a colour */
export const flag=(kind=0,w=.92,h=.62)=>k=>{k.mt('wood').col('#b99a6a').cyl(0,-.12,0,1.12,.011,.009,{n:7});const y0=1.10-h,W=(u,v)=>[0,y0+v*h-.05*u*(1-v)-.03*sin(u*5),.02+u*w],Z=(u,v)=>[.055*sin(u*7.5+v*1.1)*u,0,0],P=(u,v)=>{const a=W(u,v),b=Z(u,v);return[a[0]+b[0],a[1],a[2]]},cell=(u0,u1,v0,v1,c)=>{k.mt('cloth').col(c);for(const f of[1,-1]){const a=P(u0,v0),b=P(u1,v0),d=P(u1,v1),e=P(u0,v1);f>0?k.quad(a,b,d,e,{n:[1,0,0],sub:9}):k.quad(b,a,e,d,{n:[-1,0,0],sub:9})}};
  if(kind===0){for(let i=0;i<8;i++)for(let j=0;j<6;j++)cell(i/8,(i+1)/8,j/6,(j+1)/6,(i+j)&1?'#f4f4f2':'#101216')}
  else if(kind===1){for(let i=0;i<10;i++){const u0=i/10,u1=(i+1)/10;if(u1<=.301)cell(u0,u1,0,1,'#f6f5f1');else cell(u0,u1,0,1,'#c8102e')}for(let j=0;j<5;j++){const v0=j/5,v1=(j+1)/5,q=(v0+v1)/2;k.mt('cloth').col('#f6f5f1');for(const f of[1,-1]){const a=P(.299,v0),b=P(.299,v1),t=P(.42,q),d=[f*.006,0,0],A=a.map((x,i)=>x+d[i]),B=b.map((x,i)=>x+d[i]),T=t.map((x,i)=>x+d[i]);f>0?k.quad(A,T,T,B,{n:[1,0,0],sub:9}):k.quad(T,A,B,T,{n:[-1,0,0],sub:9})}}}
  else for(let i=0;i<8;i++)cell(i/8,(i+1)/8,0,1,kind)};
/** advertising board on the ground, w wide */
export const hoard=(i,w=5,h=.9)=>k=>{k.mt('paint').col('#d9dbdf').box(-w/2-.05,0,-.05,w/2+.05,h+.06,.05,{b:.015});sheetQ(k,-w/2,.05,w/2,h,.056,i,-.056)};

// ------------------------------------------------------------------ the desert
/** low heap of sand, w along x and d along z */
export const mound=(w=1.2,d=.8,h=.22,c='#c9ae7c')=>k=>{k.mt([1,0,0,0,2]).col(c).ball(0,-.02,0,w/2,h,d/2,{n:18,m:9});k.ball(w*.28,-.02,d*.2,w*.26,h*.6,d*.30,{n:12,m:7});k.ball(-w*.26,-.02,-d*.16,w*.28,h*.68,d*.28,{n:12,m:7})};
/** two ruts that a car dug, l long and g apart */
export const ruts=(l=3,g=1.44,c='#a98f62')=>k=>{k.mt([1,0,0,0,2]).col(c);for(const s of[-1,1]){k.quad([s*g/2-.13,.012,l/2],[s*g/2+.13,.012,l/2],[s*g/2+.13,.012,-l/2],[s*g/2-.13,.012,-l/2],{n:[0,1,0],sub:.5});for(const e of[-1,1])k.at(s*g/2+e*.19,0,0,0,()=>k.ball(0,-.02,0,.10,.085,l/2,{n:10,m:6}))}};
export const spade=k=>{k.mt('wood').col('#9a7348').cyl(0,.26,0,.98,.017,.016,{n:8});k.tube([[-.07,1.25,0],[.07,1.25,0]],.016,{n:7});k.mt('steel').col('#8d9296').quad([-.11,.02,.02],[.11,.02,.02],[.10,.30,0],[-.10,.30,0],{n:[0,0,1],sub:.2});k.quad([.11,.02,.02],[-.11,.02,.02],[-.10,.30,0],[.10,.30,0],{n:[0,0,-1],sub:.2})};
/** torch in a hand, the light goes out along +y */
export const torch=k=>{k.mt('plastic').col('#1b1d20').cyl(0,-.10,0,.17,.017,.019,{n:10});k.cyl(0,.07,0,.05,.02,.033,{n:12});k.mt([.1,0,.95,0,255]).col('#fff4d6').disc(0,.122,0,.030,{n:14})};
/** somebody sells fire wood beside the road: stacks, sacks and a painted board */
export const woodstall=k=>{for(const[x,z,r]of[[-1.7,-.9,.1],[-.35,-1.1,-.05],[1.0,-.95,.06],[-1.0,.35,1.62]])k.at(x,0,z,r,()=>logs(k));k.at(-.35,.40,-1.1,.02,()=>logs(k));for(let i=0;i<3;i++)k.at(1.75+i*.10,0,.05+i*.48,i*.6,()=>F.sack(k,0,0,.19,.42,'#b99b68'));k.at(2.2,0,-1.2,.3,()=>crate(.7,.4,.5)(k));
  for(const s of[-1,1])k.mt('wood').col('#7a5430').tube([[s*1.25,0,-1.75],[s*1.25,2.5,-1.75]],.038,{n:8});k.mt('wood').col('#8a5f36').box(-1.45,1.72,-1.79,1.45,2.46,-1.73,{b:.008});k.mt([.7,0,.02,0,255]).col('#ffffff').quad([-1.40,1.76,-1.722],[1.40,1.76,-1.722],[1.40,2.42,-1.722],[-1.40,2.42,-1.722],{p:signo(48),n:[0,0,1],sub:9});k.at(1.9,0,-1.0,0,()=>lantern(1.5)(k))};
// ------------------------------------------------------------------ the children's night
/** cloth pouch of a child, hung round the neck. s = size of the child */
export const satchel=(c='#c8202a',d='#f2c23a',s=.65)=>k=>k.at(0,0,0,0,()=>{k.mt('cloth').col(c).soft(-.105,-.27,.0,.105,-.05,.105,.045,{n:4,puff:.012});k.col(d);for(const y of[-.235,-.085])k.box(-.107,y,.004,.107,y+.016,.108,{b:.004});k.mt('cloth').col(c);for(const x of[-.07,0,.07])k.at(x,-.275,.052,0,()=>{k.col(d).lathe(0,-.035,0,[[.0,0],[.016,.004],[.012,.024],[.004,.04]],{n:6})});
  k.mt([.5,0,0,0,255]).col(d);for(let i=0;i<8;i++){const a=i/8*TAU;k.ball(cos(a)*.034,-.16+sin(a)*.034,.110,.008,.008,.004,{n:5,m:4})}k.ball(0,-.16,.110,.013,.013,.005,{n:7,m:4});k.mt('raw').col(d);for(const x of[-1,1])k.tube([[x*.085,-.06,.05],[x*.092,.12,.028],[x*.088,.27,-.035],[x*.070,.355,-.12],[x*.035,.375,-.185],[0,.378,-.20]],.0055,{n:5})},0,0,s);
/** the light of a room by hand: every corner drawn since n0 gets darker with its distance from the lamp */
const shade=(k,n0,L,f)=>{const F=k.O.f,B=k.O.b;for(let i=n0;i<k.O.n;i++){const a=i*6,b=i*16;if(B[b+10]>90)continue;const x=L[0]-F[a],y=L[1]-F[a+1],z=L[2]-F[a+2],d=Math.hypot(x,y,z)||1,c=Math.max(0,((B[b]/127.5-1)*x+(B[b+1]/127.5-1)*y+(B[b+2]/127.5-1)*z)/d),q=Math.min(1,(.34+.66*c)*f/(.6+d*d*.42));B[b+4]*=q;B[b+5]*=q*.90;B[b+6]*=q*.74}};
const leaf=(s,k,c,w,y0,open=0)=>{const x=s*w,m=open?[.42,0,.06,0,8]:'wood';k.mt(m).col(c).box(Math.min(0,-x),.02,-.025,Math.max(0,-x),y0,.025,{b:.004});for(const y of[.14,.80,1.46])for(const f of open?[1,-1]:[1]){k.mt(m).col(c).box(Math.min(-x*.12,-x*.88),y,f>0?.025:-.042,Math.max(-x*.12,-x*.88),y+.5,f>0?.042:-.025,{b:.012});if(f>0){k.mt('brass').col('#d2a648');for(const q of[.25,.5,.75])for(const v of[.12,.38])k.ball(-x*q,y+v,.045,.020,.020,.014,{n:8,m:4})}}k.mt('brass').col('#d8ac50').tube(Array.from({length:11},(_,i)=>{const a=i/10*TAU;return[-x*.86+cos(a)*.034,1.02+sin(a)*.042,.052]}),.007,{n:6});k.lathe(-x*.86,1.055,.03,[[.0,0],[.018,.002],[.014,.014],[0,.018]],{n:8})};
/** a house door with lanterns: plaster arch, two carved leaves, coloured glass above. open: one looks into the hall behind it */
export const gate=(open=0,c='#6b3d1e',wall='#e6d7b6')=>k=>{const W=.98,w=.64,y0=1.98,N=16,pt=(a,r)=>[cos(a)*r,y0+sin(a)*r],out=a=>{const t=Math.min(W/Math.max(1e-4,Math.abs(cos(a))),.98/Math.max(1e-4,sin(a)));return[cos(a)*t,y0+sin(a)*t]};
  k.mt([.92,0,0,0,6]).col(wall);for(const s of[-1,1])k.box(s<0?-W:w,0,-.04,s<0?-w:W,y0,.17,{b:.012});
  for(let i=0;i<N;i++){const a=i/N*PI,b=(i+1)/N*PI,p=pt(a,w),q=pt(b,w),P=out(a),Q=out(b);k.quad([p[0],p[1],.17],[P[0],P[1],.17],[Q[0],Q[1],.17],[q[0],q[1],.17],{n:[0,0,1],sub:9});k.quad([p[0],p[1],.17],[q[0],q[1],.17],[q[0],q[1],open?.08:0],[p[0],p[1],open?.08:0],{n:[-cos((a+b)/2),-sin((a+b)/2),0],sub:9})}
  for(const s of[-1,1])k.quad([s*W,y0,s>0?.17:-.04],[s*W,y0,s>0?-.04:.17],[s*W,y0+.98,s>0?-.04:.17],[s*W,y0+.98,s>0?.17:-.04],{n:[s,0,0],sub:9});k.box(-W-.07,y0+.98,-.04,W+.07,y0+1.10,.24,{b:.02});
  k.tube(Array.from({length:N+1},(_,i)=>[...pt(i/N*PI,w+.10),.175]),.022,{n:6});for(const s of[-1,1])k.box(s*(w+.10)-.022,.0,.165,s*(w+.10)+.022,y0,.198,{b:.008});
  // teeth of plaster round the arch
  for(let i=0;i<=12;i++){const a=(i+.5)/13*PI,p=pt(a,w+.20);k.at(p[0],p[1],.17,0,()=>k.box(-.028,-.028,0,.028,.028,.018,{b:.006}),0,a)}
  if(!open){for(const s of[-1,1])k.at(s*w,0,.05,0,()=>leaf(s,k,c,w,y0));k.mt('wood').col(c).box(-.028,.02,.05,.028,y0,.09,{b:.006});k.box(-w,y0-.04,.0,w,y0+.04,.09,{b:.008});const G=['#c8283a','#f2b22a','#2a7ac0','#2f9a5a'];for(let i=0;i<8;i++){const a=i/8*PI,b=(i+1)/8*PI,m=(a+b)/2,p=pt(a,w),q=pt(m,w),r=pt(b,w);k.mt([.12,0,.32,0,255]).col(G[i%4]);k.quad([0,y0,.03],[p[0],p[1],.03],[q[0],q[1],.03],[0,y0,.03],{n:[0,0,1],sub:9});k.quad([0,y0,.03],[q[0],q[1],.03],[r[0],r[1],.03],[0,y0,.03],{n:[0,0,1],sub:9});k.mt('wood').col(c).tube([[0,y0,.04],[p[0],p[1],.04]],.014,{n:5})}}
  // paper lanterns on a string and small flags
  const L=['#ff7a2a','#ffc23a','#ff4a5c','#4cc890','#4a9cf0'],yo=s=>3.26-.24*(1-s*s);for(const s of[-1,1])k.mt('iron').col('#3a2c1c').tube([[s*1.35,3.27,0],[s*1.35,3.27,.34]],.008,{n:4});k.mt('raw').col('#efe3c4').tube(Array.from({length:11},(_,i)=>{const t=i/10*2-1;return[t*1.35,yo(t),.32]}),.005,{n:4});
  for(let i=0;i<6;i++){const t=(i/5*2-1)*.88,y=yo(t)-.02,x=t*1.35,s=i%2?.85:1.05;k.mt('iron').col('#3a2c1c').cyl(x,y-.05*s,.32,.05*s,.004,.012,{n:6});k.mt([.7,0,.36,0,255]).col(L[i%5]).lathe(x,y-.30*s,.32,[[.02*s,0],[.075*s,.03*s],[.092*s,.13*s],[.070*s,.22*s],[.02*s,.255*s]],{n:12});k.mt('brass').col('#d2a648').lathe(x,y-.31*s,.32,[[.0,0],[.03*s,.005],[.028*s,.022*s]],{n:8})}
  for(let i=0;i<12;i++){const t=(i+.5)/12*2-1,y=yo(t),x=t*1.35;k.mt('cloth').col(['#c8283a','#fbf6ea'][i%2]);k.quad([x-.045,y,.32],[x,y-.10,.32],[x,y-.10,.32],[x+.045,y,.32],{n:[0,0,1],sub:9})}
  k.block(-W,-.04,W,.17,3)};
/** the hall that is seen through an open door: draw it with order 4, before the walls */
export const hall=(c='#6b3d1e',wall='#e6d7b6',v=0)=>k=>{const w=.64,y0=1.98,N=16,IN=.36,pt=(a,r)=>[cos(a)*r,y0+sin(a)*r];
  k.hole([[0,y0,.10],[-w,y0,.10],[-w,.0,.10],[w,.0,.10],...Array.from({length:N+1},(_,i)=>[...pt(i/N*PI,w),.10])]);
    k.mt([.92,0,.03,0,6]).col(wall);for(let i=0;i<N;i++){const a=i/N*PI,b=(i+1)/N*PI,p=pt(a,w),q=pt(b,w);k.quad([p[0],p[1],.10],[q[0],q[1],.10],[q[0],q[1],-IN],[p[0],p[1],-IN],{n:[-cos((a+b)/2),-sin((a+b)/2),0],sub:9})}for(const s of[-1,1])k.quad([s*w,0,s<0?.10:-IN],[s*w,0,s<0?-IN:.10],[s*w,y0,s<0?-IN:.10],[s*w,y0,s<0?.10:-IN],{n:[-s,0,0],sub:9});k.mt('stone').col('#a89a80').quad([-w,.022,.10],[w,.022,.10],[w,.022,-IN],[-w,.022,-IN],{n:[0,1,0],sub:9});
    // the hall
    const n0=k.O.n,X=1.35,Z=-IN-2.7,Y=2.95,E=.21,D=['#2f6f66','#7a2f2c','#2f5078'][v%3],q=(A,B,C2,D2,n,m,col)=>k.mt(m).col(col).quad(A,B,C2,D2,{n,sub:.34});q([-X,.02,-IN],[X,.02,-IN],[X,.02,Z],[-X,.02,Z],[0,1,0],[.35,0,E,2,255],'#d8c6a2');
    for(const s of[-1,1]){const a=s<0?-IN:Z,b=s<0?Z:-IN;q([s*X,0,a],[s*X,0,b],[s*X,1.05,b],[s*X,1.05,a],[-s,0,0],[.8,0,E,0,6],D);q([s*X,1.05,a],[s*X,1.05,b],[s*X,Y,b],[s*X,Y,a],[-s,0,0],[.9,0,E,0,6],'#f3e7cc')}q([-X,0,Z],[X,0,Z],[X,1.05,Z],[-X,1.05,Z],[0,0,1],[.8,0,E,0,6],D);q([-X,1.05,Z],[X,1.05,Z],[X,Y,Z],[-X,Y,Z],[0,0,1],[.9,0,E,0,6],'#f3e7cc');q([-X,Y,Z],[X,Y,Z],[X,Y,-IN],[-X,Y,-IN],[0,-1,0],[.8,0,E,0,8],'#8a6238');
    for(let i=0;i<7;i++)k.mt([.7,0,E,0,8]).col('#6e4a28').at(-X,Y-.06,-IN-.2-i*.4,0,()=>k.tube([[0,0,0],[X*2,0,0]],.045,{n:7}));k.mt([.8,0,E,0,8]).col('#f1e6cc');k.box(-X,1.03,Z,X,1.09,Z+.02,{b:.004});for(const s of[-1,1])k.box(s<0?-X:X-.02,1.03,Z,s<0?-X+.02:X,1.09,-IN,{b:.004});
    // a rug, a bench with cushions, a picture, a tray with sweets
    k.mt([1,0,E,0,10]).col('#fff').quad([-.62,.035,-IN-.35],[.62,.035,-IN-.35],[.62,.035,Z+.75],[-.62,.035,Z+.75],{p:[3,[0,0,1,1]],n:[0,1,0],sub:.34});k.mt([.4,0,E,0,8]).col('#6b4020').box(-X+.04,.34,Z+.06,X-.04,.42,Z+.62,{b:.01});for(const x of[-1.15,-.38,.38,1.15])k.box(x-.035,.02,Z+.52,x+.035,.35,Z+.59,{b:.006});const cu=['#a8262c','#c8902c','#a8262c'];for(let i=0;i<3;i++)k.mt([.96,0,E,0,7]).col(cu[i]).soft(-1.24+i*.84,.42,Z+.08,-.44+i*.84,.54,Z+.60,.05,{n:4}).soft(-1.20+i*.84,.55,Z+.03,-.48+i*.84,.98,Z+.18,.06,{n:4});
    k.mt([.4,0,E,0,8]).col('#5a3418').box(-.36,1.42,Z+.005,.36,1.98,Z+.035,{b:.01});k.mt([.6,0,E,0,255]).col('#fff').quad([-.31,1.47,Z+.037],[.31,1.47,Z+.037],[.31,1.93,Z+.037],[-.31,1.93,Z+.037],{p:frame([1,6,3][v%3]),n:[0,0,1],sub:9});
    k.mt([.96,0,E,0,7]).col(['#c89a3a','#2f6a8a','#8a2f52'][v%3]);for(const s of[-1,1])k.drape(s*(X-.10),-IN-.10,s*(X-.10),-IN-.95,.05,2.55,{f:6,a:.035,two:1});
    shade(k,n0,[0,2.05,-IN-1.15],1.5);
    k.mt('iron').col('#2b2420').tube([[0,Y,-IN-1.15],[0,2.32,-IN-1.15]],.006,{n:4});k.mt('brass').col('#b0842e').lathe(0,2.24,-IN-1.15,[[.03,.09],[.10,.05],[.115,0],[.11,-.01]],{n:10});k.mt([.4,0,.62,0,255]).col('#ffcf86').lathe(0,1.98,-IN-1.15,[[.03,0],[.085,.03],[.10,.13],[.085,.24],[.05,.26]],{n:12});k.mt('brass').lathe(0,1.95,-IN-1.15,[[0,0],[.05,.012],[.045,.035]],{n:10});
    for(const s of[-1,1])k.at(s*w,0,-IN,-s*1.72,()=>leaf(s,k,c,w,y0,1))};
/** sweets that fell on the ground */
export const crumbs=(n=7)=>k=>sweets(k,.13,.012,.012,n);
/** traffic cone */
export const cone=k=>{k.mt('plastic').col('#17181a').box(-.18,0,-.18,.18,.035,.18,{b:.01});k.col('#e2481a').lathe(0,.035,0,[[.128,0],[.026,.64],[.018,.655],[0,.655]],{n:18});k.mt('paper').col('#f1f1ee').lathe(0,.035,0,[[.0965,.20],[.0715,.36]],{n:18});k.lathe(0,.035,0,[[.0575,.45],[.0445,.53]],{n:18})};
/** a police barrier with red and white fields and a small lamp */
export const barrier=(w=2.2)=>k=>{for(const s of[-1,1]){k.mt('steel').col('#c9cdd0');k.tube([[s*(w/2-.18),0,-.26],[s*(w/2-.18),.98,0],[s*(w/2-.18),0,.26]],.018,{n:6})}const n=8;for(let i=0;i<n;i++){k.mt('paint').col(i&1?'#f3f3f0':'#c8151f').box(-w/2+i*w/n,.70,-.018,-w/2+(i+1)*w/n,.95,.018)}for(const s of[-1,1]){k.mt([.2,0,.85,0,255]).col('#ff8a1a').ball(s*(w/2-.10),1.02,0,.055,.055,.035,{n:10,m:7})}};
/** what the men in the jeep throw */
export const melon=k=>{k.mt('gloss').col('#2c6a2b').ball(0,0,0,.17,.17,.23,{n:20,m:12});k.col('#a4cf73');for(let i=0;i<8;i++){const a=i/8*TAU,P=[];for(let j=0;j<=8;j++){const t=-HP+.18+j/8*(PI-.36);P.push([cos(a+.10*sin(j*2.1))*cos(t)*.1725,sin(a+.10*sin(j*2.1))*cos(t)*.1725,sin(t)*.232])}k.tube(P,.009,{n:4})}};
export const wheel=k=>{k.mt('rubber').col('#17181a').lathe(0,-.11,0,[[.20,0],[.31,.004],[.335,.03],[.335,.19],[.31,.216],[.20,.22],[.19,.17],[.19,.05],[.20,0]],{n:22})};
/** a big pearl by itself */
export const pearl=(r=.024)=>k=>{k.mt([.10,.20,.06,0,255]).col('#fdf3e8').ball(0,r,0,r,r,r,{n:34,m:24})};
