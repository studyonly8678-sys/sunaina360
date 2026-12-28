// الحيوانات: مجسم عضوي أملس يُبنى من كبسولات (SDF) ثم يُربط بهيكل عظمي متحرك
const SPEC={};
function quad(o){ // هيكل عام لذوات الأربع
 const {H,L,w}=o,HH=o.HH||H,z=L/2,B={},C=[],c=o.col,lg=o.leg||c;
 const b=(n,p,x,y,zz)=>B[n]={p,x,y,z:zz},cap=(bn,a,e,ra,rb,col,sx=1)=>C.push({b:bn,a,e,ra,rb,col,sx});
 b('body',null,0,H*.8,0);b('chest','body',0,H*.8,z*.35);
 cap('body',[0,HH*.80,-z*.95],[0,H*.775,0],o.hr,o.br,c,.82);cap('chest',[0,H*.765,0],[0,H*.77,z*.95],o.br,o.cr,c,.8);
 for(const s of[1,-1]){const n=s>0?'L':'R';
  const f=[[s*w,H*.72,z],[s*w,H*.45,z-.05*H],[s*w,H*.21,z+.0*H],[s*w,o.ft*.75,z+.02*H]];
  b('fu'+n,'chest',...f[0]);b('fl'+n,'fu'+n,...f[1]);b('ff'+n,'fl'+n,...f[2]);
  cap('fu'+n,f[0],f[1],o.lt*1.15,o.lt*.8,c);cap('fl'+n,f[1],f[2],o.lt*.76,o.lb*1.1,lg);cap('ff'+n,f[2],f[3],o.lb,o.lb*.95,lg);cap('ff'+n,f[3],[s*w,o.ft*.7,z+.02*H+o.fl],o.ft,o.ft*.9,o.hoof||lg);
  const h=[[s*w*.95,HH*.74,-z],[s*w,HH*.47,-z+.1*H],[s*w,HH*.25,-z-.12*H],[s*w,o.ft*.75,-z-.07*H]];
  b('hu'+n,'body',...h[0]);b('hl'+n,'hu'+n,...h[1]);b('hf'+n,'hl'+n,...h[2]);
  cap('hu'+n,h[0],h[1],o.lt*1.6,o.lt*.95,c);cap('hl'+n,h[1],h[2],o.lt*.85,o.lb*1.05,lg);cap('hf'+n,h[2],h[3],o.lb,o.lb*.95,lg);cap('hf'+n,h[3],[s*w,o.ft*.7,-z-.07*H+o.fl],o.ft,o.ft*.9,o.hoof||lg)}
 const n0=[0,H*.84,z*1.02],n1=[0,n0[1]+o.neck[1],n0[2]+o.neck[0]];b('neck','chest',...n0);b('head','neck',...n1);b('jaw','head',n1[0],n1[1]-.05*o.hs,n1[2]+.05*o.hs);
 cap('neck',n0,n1,o.nr[0],o.nr[1],c,.85);
 const hd=(bn,a,e,ra,rb,col,sx)=>{const f=p=>[p[0]*o.hs,n1[1]+p[1]*o.hs,n1[2]+p[2]*o.hs];cap(bn,f(a),f(e),ra*o.hs,rb*o.hs,col||c,sx)};
 const E=[];o.head(hd,(x,y,zz,r,col)=>{for(const s of[1,-1])E.push([s*x*o.hs,n1[1]+y*o.hs,n1[2]+zz*o.hs,r*o.hs,col])});
 let t=[0,HH*.86,-z-o.hr*.7];const tl=o.tail||[.3,.02,.01],d=tl[0]/3;for(let i=1;i<4;i++){const e=[0,t[1]-d*.85,t[2]-d*.5];b('t'+i,i>1?'t'+(i-1):'body',...t);cap('t'+i,t,e,lerp(tl[1],tl[2],(i-1)/3),lerp(tl[1],tl[2],i/3),i==3?(o.tuft||c):c);t=e}
 if(o.tuft)cap('t3',t,[0,t[1]-.05,t[2]-.02],tl[2]*2.2,tl[2]*1.6,o.tuft);
 return{...o,B,C,E,n0,n1}}

const catHead=(ear,snout,nose)=>(h,eye)=>{h('head',[0,.03,-.04],[0,.045,.08],.13,.118);h('head',[0,-.02,.12],[0,-.04,.27],.082,.056,snout);h('head',[0,.045,.13],[0,.014,.3],.04,.034);
 for(const s of[1,-1]){h('head',[s*.065,-.035,.05],[s*.05,-.045,.12],.07,.05);h('head',[s*.03,-.05,.265],[s*.034,-.055,.3],.042,.036,'#ead9bb');h('head',[s*.045,.085,.1],[s*.055,.08,.13],.03,.024);h('head',[s*.1,.15,-.05],[s*.128,.205,-.055],.04,.03,ear);h('head',[s*.112,.17,-.025],[s*.125,.2,-.026],.02,.016,'#2c1a10');
  h('head',[s*.018,-.012,.335],[s*.01,-.022,.345],.017,.014,nose)}
 h('head',[0,-.0,.325],[0,-.006,.345],.026,.02,nose);h('jaw',[0,-.105,.08],[0,-.115,.24],.042,.03,'#ead9bb');eye(.058,.05,.15,.0165,'#b87a1e');eye(.058,.05,.15,.0095,'#0a0704')};
const hoofHead=(o={})=>(h,eye)=>{const l=o.l||1;h('head',[0,.02,0],[0,-.1*l,.15*l],.115,.095);h('head',[0,-.09*l,.14*l],[0,-.25*l,.36*l],.085,.058,o.face);h('head',[0,-.25*l,.36*l],[0,-.27*l,.38*l],.06,.055,o.nose||'#2a211b');h('jaw',[0,-.13*l,.08*l],[0,-.27*l,.3*l],.06,.04,o.face);
 for(const s of[1,-1]){h('head',[s*.09,.09,-.03],[s*(o.ex||.2),o.ey||.16,-.07],.03,.036,o.ear);for(const k of o.horn||[])h('head',[s*k[0],k[1],k[2]],[s*k[3],k[4],k[5]],k[6],k[7],o.hc||'#2b241e')}eye(.09,.0,.1,.019,'#120c08')};

const LIONC='#b18a58';
const lionB={H:1.12,L:1.24,w:.155,hr:.205,br:.2,cr:.25,lt:.088,lb:.05,ft:.06,fl:.09,neck:[.34,.2],nr:[.2,.145],hs:1.05,col:LIONC,tail:[.85,.04,.022],tuft:'#3a2415',k:.024,cell:.023,
 pat:`float bl=smoothstep(.76,.62,P.y)*smoothstep(.46,.36,abs(P.z));col=mix(col,vec3(.72,.52,.30),bl*.7);col*=.93+.1*smoothstep(.4,.6,ns(P.zy*9.));
  if(q.z>0.){float ax=abs(q.x);vec3 e=vec3(ax,q.y,q.z)-vec3(.066,.054,.168);float el=length(e*vec3(1.,1.25,.7));col=mix(col,vec3(.75,.62,.44),smoothstep(.05,.034,length(e+vec3(.005,.036,0.)))*.7);col=mix(col,vec3(.03,.018,.012),smoothstep(.036,.026,el));
  float tr=smoothstep(.05,.03,ax-.008+max(0.,-q.y)*.4)*smoothstep(-.04,-.03,q.y)*smoothstep(.31,.322,q.z)*smoothstep(.045,.03,q.y);col=mix(col,vec3(.085,.035,.03),tr);
  float mo=smoothstep(.009,.003,abs(q.y+.082-.03*smoothstep(.02,.0,ax)))*smoothstep(.14,.2,q.z);col=mix(col,vec3(.03,.015,.012),mo);col=mix(col,vec3(.03,.015,.012),smoothstep(.006,.002,ax)*step(.3,q.z)*step(q.y,-.03)*step(-.08,q.y));
  vec2 wg=vec2(q.z*70.,q.y*70.);col*=1.-.6*smoothstep(.3,.15,length(fract(wg)-.5))*smoothstep(.035,.05,ax)*step(.24,q.z)*step(q.z,.32)*step(-.065,q.y)*step(q.y,-.02);}`,run:15.5};
const DEFS={
 lion:()=>quad({...lionB,name:'أسد',mane:1,head:catHead('#80603c','#c09a68','#3a211a')}),
 lioness:()=>quad({...lionB,name:'لبؤة',H:1.02,cr:.215,nr:[.155,.12],hs:.93,neck:[.34,.17],col:'#b8925f',head:catHead('#94714a','#c7a273','#3a211a')}),
 gazelle:()=>quad({name:'غزال',H:.78,L:.62,w:.085,hr:.135,br:.135,cr:.14,lt:.052,lb:.022,ft:.026,fl:.02,neck:[.17,.33],nr:[.085,.055],hs:.62,col:'#b8793c',hoof:'#1c140e',tail:[.16,.018,.012],tuft:'#17100b',k:.016,cell:.019,run:16.5,hp:38,meat:55,r:.4,sense:34,
  head:hoofHead({l:.95,ear:'#c08d58',face:'#c99a63',ey:.17,horn:[[.045,.1,.0,.07,.3,-.08,.024,.02],[.07,.3,-.08,.1,.47,-.05,.02,.007]]}),
  pat:`float s=.055;float inb=smoothstep(.42,.36,abs(P.z));float by=.555;col=mix(col,vec3(.03,.02,.015),inb*smoothstep(by-.03,by-.015,P.y)*smoothstep(by+.045,by+.03,P.y));col=mix(col,vec3(.85,.80,.70),inb*smoothstep(by-.015,by-.03,P.y)*step(.42,P.y));col=mix(col,vec3(.85,.8,.7),step(P.z,-.38)*step(.5,P.y)*smoothstep(.07,.04,abs(P.x)));`}),
 zebra:()=>quad({name:'حمار وحشي',H:1.32,L:1.02,w:.15,hr:.27,br:.29,cr:.26,lt:.1,lb:.048,ft:.055,fl:.03,neck:[.38,.42],nr:[.18,.115],hs:1.15,col:'#e8e0d2',hoof:'#1c1713',tail:[.6,.03,.02],tuft:'#17120e',k:.03,cell:.032,run:15,hp:95,meat:110,r:.7,sense:32,crest:1,
  head:hoofHead({l:1.15,face:'#d9cfc0',nose:'#1d1815',ear:'#d8cebf',ex:.13,ey:.24}),
  pat:`float wv=ns(P.zy*3.)*1.6;float leg=smoothstep(.78,.66,P.y);float a=sin(P.z*24.+wv*2.+P.y*(P.z<-.2?-16.:5.));float b=sin(P.y*46.+wv);float hd=smoothstep(.95,1.02,P.z);a=mix(a,sin((P.z-P.y)*34.+wv),hd);float z=mix(a,b,leg);col=mix(col,vec3(.022,.018,.016),smoothstep(-.12,.18,z)*step(.09,P.y)*(1.-smoothstep(.72,.6,P.y)*step(abs(P.z),.32)));`}),
 wilde:()=>quad({name:'نو',H:1.3,HH:1.14,L:1.0,w:.14,hr:.21,br:.25,cr:.27,lt:.09,lb:.04,ft:.05,fl:.03,neck:[.38,.02],nr:[.21,.13],hs:1.15,col:'#5f5046',leg:'#6b5a49',hoof:'#17110d',tail:[.65,.03,.025],tuft:'#120d0a',k:.03,cell:.032,run:14.8,hp:105,meat:120,r:.7,sense:28,crest:2,
  head:hoofHead({l:1.25,face:'#241c18',nose:'#120d0a',ear:'#4a3c32',ex:.2,ey:.06,horn:[[.05,.1,.02,.2,.06,.04,.04,.03],[.2,.06,.04,.25,.2,.03,.03,.01]]}),
  pat:`col*=1.-.45*smoothstep(.0,.4,sin(P.z*30.+ns(P.zy*4.)*3.))*smoothstep(-.1,.3,P.z)*step(.6,P.y);`}),
 warthog:()=>quad({name:'خنزير بري',H:.7,L:.66,w:.12,hr:.17,br:.2,cr:.19,lt:.062,lb:.032,ft:.036,fl:.02,neck:[.2,-.02],nr:[.16,.12],hs:.85,col:'#6a5648',hoof:'#1a1410',tail:[.3,.014,.01],tuft:'#1a120e',k:.02,cell:.023,run:12.5,hp:55,meat:65,r:.5,sense:24,crest:2,
  head:hoofHead({l:1.15,nose:'#4a3a32',ear:'#584538',ex:.15,ey:.18,hc:'#e8dcc4',horn:[[.06,-.22,.3,.15,-.2,.34,.022,.018],[.15,-.2,.34,.16,-.08,.36,.018,.006]]}),pat:`col*=.8+.35*ns(P.zy*24.);`}),
 buffalo:()=>quad({name:'جاموس',H:1.55,HH:1.45,L:1.3,w:.23,hr:.36,br:.42,cr:.4,lt:.145,lb:.075,ft:.085,fl:.04,neck:[.4,.0],nr:[.31,.21],hs:1.55,col:'#4b423a',hoof:'#0e0b09',tail:[.8,.035,.02],tuft:'#0c0908',k:.04,cell:.045,run:12.5,hp:240,meat:200,r:1,sense:20,dmg:20,
  head:hoofHead({l:.95,face:'#433a33',nose:'#0d0a09',ear:'#2a221d',ex:.24,ey:-.02,hc:'#6e6254',horn:[[.03,.15,.04,.17,.12,.03,.07,.06],[.17,.12,.03,.36,.0,.0,.055,.045],[.36,.0,.0,.47,.1,.0,.045,.03],[.47,.1,.0,.42,.27,.0,.03,.008]]}),pat:`col*=.75+.5*ns(P.zy*8.);`}),
 hyena:()=>quad({name:'ضبع',H:.84,HH:.7,L:.68,w:.11,hr:.15,br:.18,cr:.19,lt:.068,lb:.037,ft:.045,fl:.04,neck:[.27,.2],nr:[.15,.115],hs:.88,col:'#94795a',leg:'#6d5843',hoof:'#2c231c',tail:[.3,.03,.025],tuft:'#1d1611',k:.022,cell:.024,run:13.5,hp:50,meat:40,r:.5,dmg:6,
  head:(h,eye)=>{h('head',[0,.03,-.02],[0,.03,.1],.125,.11);h('head',[0,-.02,.12],[0,-.05,.3],.085,.058,'#4a3a2e');h('head',[0,-.03,.34],[0,-.035,.35],.034,.03,'#120d0a');h('jaw',[0,-.09,.08],[0,-.11,.26],.05,.034,'#4a3a2e');for(const s of[1,-1])h('head',[s*.09,.12,-.02],[s*.12,.2,-.02],.05,.045,'#5c4836');eye(.068,.045,.165,.017,'#1a0f08')},
  pat:`vec2 g=P.zy*13.+ns(P.zy*5.);float s=smoothstep(.38,.22,length(fract(g)-.5+.35*(vec2(h21(floor(g)),h21(floor(g)+7.))-.5)));col=mix(col,vec3(.06,.04,.03),s*.8*step(.35,P.y)*step(P.z,.55));`}),
 elephant:()=>quad({name:'فيل',H:3.1,HH:2.9,L:1.9,w:.42,hr:.78,br:.88,cr:.78,lt:.31,lb:.24,ft:.25,fl:.05,neck:[.55,.25],nr:[.6,.5],hs:3.1,col:'#7d7268',hoof:'#6e645b',tail:[1.4,.06,.03],tuft:'#1d1815',k:.09,cell:.095,run:9,hp:900,meat:400,r:1.9,dmg:45,sense:0,
  head:(h,eye)=>{h('head',[0,.06,0],[0,.02,.14],.2,.17);let a=[0,-.06,.24],r=.1;for(const e of[[0,-.24,.33],[0,-.44,.36],[0,-.62,.36],[0,-.72,.42]]){h('head',a,e,r,r*.78);r*=.78;a=e}h('jaw',[0,-.12,.1],[0,-.2,.18],.08,.04);
   for(const s of[1,-1]){h('head',[s*.09,-.12,.22],[s*.13,-.26,.38],.03,.026,'#efe6d2');h('head',[s*.13,-.26,.38],[s*.13,-.27,.54],.026,.01,'#efe6d2');for(const e of[[.28,.2],[.34,.18],[.39,.14],[.43,.09],[.455,.03],[.465,-.03],[.46,-.09],[.445,-.15],[.42,-.21],[.38,-.26],[.34,-.3],[.3,-.3],[.26,-.24]])h('head',[s*.17,.03,-.0],[s*e[0],e[1],-.15],.034,.032)}eye(.165,.0,.17,.013,'#120c08')},pat:`col*=.72+.5*fb(P.zy*5.)+.12*sin(P.y*30.+ns(P.zy*4.)*8.);`}),
 giraffe:()=>quad({name:'زرافة',H:2.95,HH:2.55,L:1.15,w:.23,hr:.4,br:.44,cr:.42,lt:.15,lb:.075,ft:.085,fl:.04,neck:[.75,1.95],nr:[.33,.14],hs:1.35,col:'#d9b988',leg:'#d9bf97',hoof:'#3a2c20',tail:[1.1,.035,.02],tuft:'#17100b',k:.05,cell:.075,run:12,hp:500,meat:250,r:1.1,sense:26,
  head:hoofHead({l:1.05,face:'#c9a878',nose:'#5a4636',ear:'#cdb189',hc:'#4a3424',horn:[[.045,.1,-.02,.055,.23,-.05,.026,.03]]}),
  pat:`vec2 g=vec2(P.z,P.y)*4.6;vec2 i=floor(g),f=fract(g);float m1=9.,m2=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 o=vec2(x,y);float d=length(o+.15+.7*vec2(h21(i+o),h21(i+o+5.))-f);if(d<m1){m2=m1;m1=d;}else m2=min(m2,d);}col=mix(col,vec3(.28,.11,.035),smoothstep(.06,.14,m2-m1)*smoothstep(.9,1.4,P.y)*smoothstep(4.95,4.7,P.y));`}),
 hare:()=>quad({name:'أرنب بري',H:.27,L:.2,w:.05,hr:.085,br:.075,cr:.065,lt:.03,lb:.016,ft:.02,fl:.03,neck:[.06,.07],nr:[.05,.04],hs:.36,col:'#94744e',tail:[.06,.03,.03],tuft:'#eee4d0',k:.009,cell:.0095,run:11.5,hp:8,meat:22,r:.25,sense:17,
  head:(h,eye)=>{h('head',[0,.02,0],[0,-.02,.16],.12,.075);h('jaw',[0,-.05,.05],[0,-.06,.14],.05,.03);for(const s of[1,-1])h('head',[s*.05,.11,-.02],[s*.1,.42,-.12],.035,.03,'#6d5236');eye(.09,.03,.08,.022,'#120a06')},pat:`col*=.8+.35*ns(P.zy*60.);`}),
};

function buildSpec(key){const d=DEFS[key](),{C,k,cell}=d,names=Object.keys(d.B),bi=Object.fromEntries(names.map((n,i)=>[n,i]));
 let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const c of C){c.q=new T.Color(c.col);c.d=[0,1,2].map(i=>c.e[i]-c.a[i]);c.i=1/(c.d[0]**2+c.d[1]**2+c.d[2]**2+1e-9);const r=Math.max(c.ra,c.rb)+k*2+cell*2;for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],c.a[i]-r,c.e[i]-r);hi[i]=Math.max(hi[i],c.a[i]+r,c.e[i]+r)}}
 const dist=(c,x,y,z)=>{x/=c.sx;const X=x-c.a[0],Y=y-c.a[1],Z=z-c.a[2];let t=(X*c.d[0]+Y*c.d[1]+Z*c.d[2])*c.i;t=t<0?0:t>1?1:t;const u=X-c.d[0]*t,v=Y-c.d[1]*t,w=Z-c.d[2]*t;return Math.sqrt(u*u+v*v+w*w)-(c.ra+(c.rb-c.ra)*t)};
 // نعومة المزج تصغر حول الأطراف الدقيقة
 for(const c of C)c.k=Math.min(k,Math.max(c.ra,c.rb)*.45+k*.12);
 const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/cell)+1),[nx,ny,nz]=n,V=new Float32Array(nx*ny*nz);
 // تسريع: تُحسب كل كبسولة داخل صندوقها فقط
 for(const c of C){const r=Math.max(c.ra,c.rb)+k*5,a=[0,1,2].map(i=>Math.max(0,Math.floor((Math.min(c.a[i],c.e[i])-r-lo[i])/cell))),b=[0,1,2].map(i=>Math.min(n[i]-1,Math.ceil((Math.max(c.a[i],c.e[i])+r-lo[i])/cell)));
  for(let z=a[2];z<=b[2];z++)for(let y=a[1];y<=b[1];y++)for(let x=a[0];x<=b[0];x++)V[(z*ny+y)*nx+x]+=Math.exp(-dist(c,lo[0]+x*cell,lo[1]+y*cell,lo[2]+z*cell)/c.k)}
 for(let i=0;i<V.length;i++)V[i]=V[i]>1e-6?-Math.log(V[i]):14;
 const id=new Int32Array(V.length).fill(-1),P=[],I=[],st=[1,nx,nx*ny];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const o=(z*ny+y)*nx+x;let cnt=0,sx=0,sy=0,sz=0,neg=0;for(let q=0;q<8;q++)if(V[o+(q&1)+(q>>1&1)*st[1]+(q>>2)*st[2]]<0)neg++;if(!neg||neg==8)continue;
  for(let q=0;q<8;q++)for(let ax=0;ax<3;ax++){if(q>>ax&1)continue;const a=V[o+(q&1)+(q>>1&1)*st[1]+(q>>2)*st[2]],q2=q|1<<ax,b=V[o+(q2&1)+(q2>>1&1)*st[1]+(q2>>2)*st[2]];if(a<0===b<0)continue;const t=a/(a-b);sx+=(q&1)+(ax==0?t:0);sy+=(q>>1&1)+(ax==1?t:0);sz+=(q>>2)+(ax==2?t:0);cnt++}
  id[o]=P.length/3;P.push(lo[0]+(x+sx/cnt)*cell,lo[1]+(y+sy/cnt)*cell,lo[2]+(z+sz/cnt)*cell)}
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const o=(z*ny+y)*nx+x;for(let ax=0;ax<3;ax++){const a=V[o]<0,b=V[o+st[ax]]<0;if(a===b)continue;const u=st[(ax+1)%3],v=st[(ax+2)%3],q=[id[o-u-v],id[o-v],id[o],id[o-u]];if(q.some(i=>i<0))continue;a?I.push(q[0],q[1],q[2],q[0],q[2],q[3]):I.push(q[0],q[2],q[1],q[0],q[3],q[2])}}
 const nv=P.length/3,Nn=[],Co=[],SI=[],SW=[],F=(x,y,z)=>{let s=0;for(const c of C){const q=dist(c,x,y,z);if(q<k*6)s+=Math.exp(-q/c.k)}return -Math.log(s+1e-9)},e=cell*.6;
 for(let i=0;i<nv;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let a=F(x+e,y,z)-F(x-e,y,z),b=F(x,y+e,z)-F(x,y-e,z),c=F(x,y,z+e)-F(x,y,z-e);const l=Math.hypot(a,b,c)||1;Nn.push(a/l,b/l,c/l);
  const W={};let s=0,r=0,g=0,bb=0;for(const c of C){const q=dist(c,x,y,z);const w=Math.exp(-q/(c.k*1.3));W[c.b]=(W[c.b]||0)+w;const w2=Math.exp(-q/(c.k*.35));s+=w2;r+=c.q.r*w2;g+=c.q.g*w2;bb+=c.q.b*w2}
  Co.push(r/s,g/s,bb/s);const top=Object.entries(W).sort((a,b)=>b[1]-a[1]).slice(0,4);while(top.length<4)top.push(['body',0]);const t=top.reduce((a,b)=>a+b[1],0);for(const q of top){SI.push(bi[q[0]]);SW.push(q[1]/t)}}
 const rigid=(bn,geo,col)=>{const g=geo.index?geo:geo,o=P.length/3,p=g.attributes.position,q=new T.Color(col);for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));Nn.push(g.attributes.normal.getX(i),g.attributes.normal.getY(i),g.attributes.normal.getZ(i));Co.push(q.r,q.g,q.b);SI.push(bi[bn],0,0,0);SW.push(1,0,0,0)}for(const i of g.index.array)I.push(o+i)};
 for(const x of d.E){const s0=Math.sign(x[0]),q=x.slice();for(let i=0;i<40&&F(q[0],q[1],q[2])<-.05;i++){q[0]+=s0*x[3]*.12;q[1]+=x[3]*.02;q[2]+=x[3]*.09}x[0]=q[0]-s0*x[3]*(x[4]=='#0a0704'?.05:.5);x[1]=q[1];x[2]=q[2]+(x[4]=='#0a0704'?x[3]*.5:0)}
 for(const x of d.E)rigid('head',new T.SphereGeometry(x[3],10,8).translate(x[0],x[1],x[2]),x[4]);
 const ribs=(list)=>{for(const r of list){const o=P.length/3;for(let i=0;i<5;i++){P.push(...r.p[i]);Nn.push(...r.n);const m=i>=4?1.1:i>=2?.95:.7;Co.push(r.c.r*m,r.c.g*m,r.c.b*m);SI.push(bi[r.b],bi[r.b2||r.b],0,0);SW.push(r.w??1,1-(r.w??1),0,0)}I.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4)}};
 if(d.crest){const L=[];for(let i=0;i<150;i++){const t=srnd(),y=lerp(d.n0[1],d.n1[1],t)+lerp(d.nr[0],d.nr[1],t)*.85,z=lerp(d.n0[2],d.n1[2],t)-lerp(d.nr[0],d.nr[1],t)*.45,h=d.H*(d.crest==1?.09:.13),x=(srnd()-.5)*.03,w=.018,dr=d.crest==1?0:(srnd()-.5)*h;
   L.push({b:'neck',b2:'head',w:1-t*.8,n:[0,.7,-.7],c:new T.Color(d.crest==1&&Math.sin(t*34)>.1?'#ded6c8':'#17110e'),p:[[x,y-.03,z-w],[x,y-.03,z+w],[x+dr*.4,y+h*.6,z-w-h*.3],[x+dr*.4,y+h*.6,z+w-h*.3],[x+dr,y+h*(d.crest==1?1:.7),z-h*.6]]})}ribs(L)}
 const mk=(P,Nn,Co,SI,SW,I,extra)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));g.setAttribute('color',new T.Float32BufferAttribute(Co,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(SW,4));if(extra)g.setAttribute('root',new T.Float32BufferAttribute(extra,3));g.setIndex(I);return g};
 const geo=mk(P,Nn,Co,SI,SW,I);let maneGeo=null;
 if(d.mane){ // لبدة الأسد: خصل كثيفة تنمو مع العمر
  const p=[],nn=[],co=[],si=[],sw=[],ix=[],rt=[],A=new T.Color('#a37a48'),B2=new T.Color('#5f4229'),D=new T.Color('#251a14'),q=new T.Color(),cnt=MOBILE?2000:3400;
  for(let i=0;i<cnt;i++){const t=srnd(),a=srnd()*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);// a=π/2 أعلى
   const r=lerp(.15,.25,t)*(sa<-.2?1:.92),cx=0,cy=lerp(d.n1[1]+.02,d.n0[1]-.03,t)-(sa<0?t*.08:0),cz=lerp(d.n1[2]+.03,d.n0[2]-.04,t)+(sa<0?.05*t:-.02);
   const o=[ca*r*.86,cy+sa*r,cz+(srnd()-.5)*.05],len=(.13+.15*srnd()+(sa<0?.1:0))*(t<.12?.75:1),dir=[ca*.75+(srnd()-.5)*.4,sa*.55-.25+(srnd()-.5)*.3,-.75+(t<.15?.35:0)+(srnd()-.5)*.35],dl=Math.hypot(...dir);dir.forEach((v,j)=>dir[j]=v/dl);
   const w=.016+srnd()*.014,tx=-sa*w,ty=ca*w,g=len*.35,at=(u,s)=>[o[0]+dir[0]*len*u+tx*s,o[1]+dir[1]*len*u-g*u*u+ty*s,o[2]+dir[2]*len*u];
   const no=new T.Vector3(ca+dir[0]*.4,sa*.9+.25,.05+(srnd()-.5)*.5).normalize();q.copy(A).lerp(B2,sstep(.0,.45,t+srnd()*.3-.1)).lerp(D,sstep(.35,1,t+srnd()*.4-.15)*(sa<.3?.95:.7));
   const v0=p.length/3,bn=t<.3?['head','neck',1-t]:t<.75?['neck','head',1]:['neck','chest',1-(t-.75)*2.4];
   [at(0,-1),at(0,1),at(.55,-.9),at(.55,.9),at(1,0)].forEach((v,j)=>{p.push(...v);rt.push(...o);nn.push(no.x,no.y,no.z);const m=[.55,.55,.95,.95,1.35][j];co.push(q.r*m,q.g*m,q.b*m);si.push(bi[bn[0]],bi[bn[1]],0,0);sw.push(bn[2],1-bn[2],0,0)});ix.push(v0,v0+1,v0+2,v0+1,v0+3,v0+2,v0+2,v0+3,v0+4)}
  maneGeo=mk(p,nn,co,si,sw,ix,rt)}
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:0,side:d.crest?T.DoubleSide:T.FrontSide});
 mat.onBeforeCompile=s=>{s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
  s.fragmentShader='varying vec3 vP;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {vec3 P=vP,col=diffuseColor.rgb,q=(P-vec3(0.,${d.n1[1].toFixed(4)},${d.n1[2].toFixed(4)}))/${d.hs.toFixed(3)};float hd=smoothstep(-.02,.06,q.z);${d.pat.replace(/float hd=[^;]*;/,'hd=smoothstep(.95,1.02,P.z);')}
  float fr=ns(vec2(P.z*${(26/d.H).toFixed(1)},(P.y+P.x)*${(150/d.H).toFixed(1)}));col*=mix(.8+.36*fr,.93+.14*ns(q.xy*90.),hd);diffuseColor.rgb=col;}`)
  .replace('#include <opaque_fragment>','float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*rim*.5*(reflectedLight.indirectDiffuse+.4*reflectedLight.directDiffuse)*3.;\n#include <opaque_fragment>')};
 mat.customProgramCacheKey=()=>'sp_'+key;
 return SPEC[key]={...d,key,names,geo,maneGeo,mat,len:d.L/2+d.neck[0]+.3*d.hs}}

const maneMat=u=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.uM=u;s.vertexShader='attribute vec3 root;uniform float uM;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=mix(root,position,uM);');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};m.customProgramCacheKey=()=>'mane';return m};

function spawnBody(key){const S=SPEC[key],g=new T.Group(),bn={},arr=[];
 for(const n of S.names){const b=new T.Bone(),q=S.B[n],p=q.p?S.B[q.p]:{x:0,y:0,z:0};b.position.set(q.x-p.x,q.y-p.y,q.z-p.z);b.rest=b.position.clone();bn[n]=b;arr.push(b);if(q.p)bn[q.p].add(b)}
 const m=new T.SkinnedMesh(S.geo,S.mat);m.add(bn.body);m.updateMatrixWorld(true);const sk=new T.Skeleton(arr);m.bind(sk);m.castShadow=m.receiveShadow=true;m.boundingSphere=new T.Sphere(new T.Vector3(0,S.H*.8,0),S.H*1.2+S.L);g.add(m);
 let mane=null;if(S.maneGeo){mane={value:1};const h=new T.SkinnedMesh(S.maneGeo,maneMat(mane));h.bind(sk,m.bindMatrix);h.castShadow=true;h.boundingSphere=m.boundingSphere;g.add(h)}
 g.rotation.order='YXZ';scene.add(g);return{g,b:bn,mesh:m,mane,S}}

const LEGS=[['h','L',0,0],['f','L',.25,.52],['h','R',.5,.12],['f','R',.75,.64]];
// حركة الجسم: a.an عوامل ناعمة (crouch, lie, eat, atk, roar, dead)
function pose(a,dt){const b=a.b,S=a.S,H=S.H,A=a.an,s=a.sp/Math.sqrt(a.scale),k=Math.min(1,dt*7);
 for(const n of['crouch','lie','eat','atk','roar','dead','sleep'])A[n]+=((a.want[n]||0)-A[n])*(n=='atk'?Math.min(1,dt*16):n=='dead'?Math.min(1,dt*4):n=='lie'?k*.5:k);
 const gal=sstep(6,9.5,s),mv=sstep(.05,.8,s),stride=H*(1.15+s*.17);a.ph=(a.ph+s*dt/stride)%1;const t=U.time.value+a.id*3.7,am=mv*(.3+Math.min(s,14)*.034),lie=A.lie,cr=Math.max(A.crouch,key(a)?A.eat*.75:0)*(1-lie),dd=A.dead,kp=1-Math.max(lie,dd);
 for(const[f,side,w,g]of LEGS){const p=(a.ph+lerp(w,g,gal))*6.2832,sn=Math.sin(p),li=Math.max(0,Math.cos(p))*mv*(.5+.5*gal)*kp,u=b[f+'u'+side],l=b[f+'l'+side],e=b[f+'f'+side],sw=-am*sn*kp;
  if(f=='f'){u.rotation.x=sw+cr*.75+lie*.75-A.atk*1.35*kp+dd*-.35;l.rotation.x=li*1.25-cr*1.35-lie*2.25+A.atk*.5+dd*.3;e.rotation.x=li*.9+cr*.6+lie*.1-dd*.2;u.rotation.z=0}
  else{u.rotation.x=sw*.9-li*.35-cr*.75-lie*1.05+A.atk*.45*kp+dd*.3;l.rotation.x=li*.95+cr*1.35+lie*1.75-dd*.1;e.rotation.x=-li*.5-cr*.65-lie*2.2;u.rotation.z=lie*.12*(side=='L'?1:-1)}}
 const br=Math.sin(t*(1.6+a.pant*3))*.012*(1+a.pant),gp=Math.sin(a.ph*6.2832+.6)*gal*.11*kp;
 b.body.position.y=b.body.rest.y-H*(cr*.21+lie*.50)+Math.abs(Math.sin(a.ph*6.2832*(gal>.5?1:2)))*mv*H*lerp(.02,.075,gal)*kp-dd*(b.body.rest.y-S.br*.95);
 b.body.rotation.set(gp-A.atk*.28*kp,0,dd*1.5);b.chest.rotation.x=-gp*1.5+br-A.atk*.12;b.chest.scale.setScalar(1+br*.8);
 const gr=key(a)?1.15:(S.n1[1]-S.n0[1]>.25*H?1.75:1.05);a.look+=((a.lookT||0)-a.look)*k*.6;
 b.neck.rotation.set(A.eat*gr*(lie>.5?.55:1)-cr*.12+gp*-.4+lie*(-.12)+A.sleep*.75-A.roar*.12+Math.sin(a.ph*12.566)*mv*.035,a.look*.5*(1-A.eat),0);
 b.head.rotation.set(-A.eat*(gr>1.3?.55:.35)+cr*.1-A.roar*.22-A.sleep*.25+Math.sin(t*.7)*.03+(A.eat>.5?Math.sin(t*7)*.06:0),a.look*.6*(1-A.eat),dd*.2);
 b.jaw.rotation.x=A.roar*.62+A.atk*.5+a.pant*.12+(A.eat>.5?Math.max(0,Math.sin(t*9))*.16:0)+dd*.15;
 const ts=Math.sin(t*1.9);b.t1.rotation.set(-gal*.9-.15*mv+ (key(a)?-.1:0),0,ts*.18*(1-dd));b.t2.rotation.set(-gal*.3+lie*.4,0,Math.sin(t*1.9-.8)*.3*(1-dd));b.t3.rotation.set(-.2-lie*.3+(cr>.5?-.4:0),0,Math.sin(t*1.9-1.6)*.45*(1-dd));
 if(dd>.5&&b.body.rest)b.body.rotation.y=0}
const key=a=>a.S.key=='lion'||a.S.key=='lioness';
