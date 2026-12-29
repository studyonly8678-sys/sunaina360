'use strict';
// الهيكل المتحرك: مشي/هرولة/عدو بأرجل مثبتة على الأرض (IK)، ووضعيات تُخلط بأوزان
const ANI={ // إعدادات كل فصيلة: uK لأنماط الجلد، flex مرونة الظهر، lift رفع القدم
 cat:{flex:1,hoof:0,lift:1,neck:.0,run:1},hoof:{flex:.32,hoof:1,lift:1,neck:0,run:.6},dog:{flex:.7,hoof:0,lift:1,neck:0,run:.8},heavy:{flex:.12,hoof:1,lift:.55,neck:0,run:.25},bird:{flex:0,hoof:0,lift:1.2,neck:0,run:.3},croc:{flex:0,hoof:0,lift:.5,neck:0,run:0}};
const SP={ // نمط الجلد وثوابت الرسم
 lion:{pat:'lion',k:[.86,1.10,0,1],eye:[.62,.33,.07],mane:1},lioness:{pat:'lion',k:[.855,1.034,0,1.06],mane:0,eye:[.60,.36,.10]},
 leopard:{pat:'leopard',k:[.60,.62,0,1.6],eye:[.50,.52,.14]},cheetah:{pat:'cheetah',k:[.58,.74,0,1.5],eye:[.62,.32,.06]},
 zebra:{pat:'zebra',k:[.72,1.25,.62,.9],eye:[.05,.03,.02]},gazelle:{pat:'plain',k:[.45,.7,0,1.6],eye:[.05,.03,.02]},wilde:{pat:'wilde',k:[.8,1.3,0,.9],eye:[.06,.04,.02]},buffalo:{pat:'rough',k:[1,1.5,0,.8],eye:[.05,.03,.02]},
 giraffe:{pat:'giraffe',k:[.75,4.35,0,.6],eye:[.05,.03,.02]},warthog:{pat:'plain',k:[.42,.66,0,1.3],eye:[.06,.04,.02]},elephant:{pat:'rough',k:[1.4,3,0,.45],eye:[.16,.09,.03]},rhino:{pat:'rough',k:[1.2,1.7,0,.6],eye:[.05,.03,.02]},hippo:{pat:'rough',k:[1.0,1.4,0,.6],eye:[.10,.06,.03]},
 hyena:{pat:'hyena',k:[.55,.8,0,1.2],eye:[.10,.06,.03]},jackal:{pat:'plain',k:[.32,.42,0,2],eye:[.45,.25,.06]},hare:{pat:'plain',k:[.1,.2,0,4],eye:[.35,.18,.05]},croc:{pat:'croc',k:[1.0,.4,0,.8],eye:[.55,.45,.08]},ostrich:{pat:'feather',k:[2,2,0,.7],eye:[.10,.06,.03]},flamingo:{pat:'feather',k:[2,2,0,1.4],eye:[.8,.7,.25]},vulture:{pat:'feather',k:[2,2,0,1.4],eye:[.2,.12,.05]}};
const V4=T.Vector4,_c=new T.Color;
function mkUni(sp){const S=SPEC[sp],o=SP[sp]||{k:[1,1,0,1]};return{uK:{value:new V4(...(S.info.k||o.k))},uTi:{value:new V4(1,1,1,0)},uEy:{value:new V3(...S.eye)},uEyC:{value:new V3(...(o.eye||[.1,.06,.03]))},uSh:{value:new V3(8,.016,0)},uBl:{value:0},uWt:{value:0},uFlash:{value:0},uMane:{value:o.mane??1},uSwy:{value:1},uMv:{value:new V3},uMc:{value:new V4(1,1,1,0)}}}
const SIT0={lion:-.125,lioness:-.12,leopard:-.025,cheetah:-.115,hyena:-.085,jackal:-.045,hare:-.02};
function spec(sp){if(SPEC[sp]?.ready)return SPEC[sp];const S=decode(sp),o=SP[sp]||{};S.uni=mkUni(sp);S.mat=furMat(sp,o.pat||'plain');if(S.hair){S.hm=hairMat(S);S.hd=hairMat(S,1)}S.an=ANI[S.info.kind]||ANI.hoof;S.ready=1;
  // حل زاوية الرقبة ليصل الفم للأرض
  const P=S.P,n1=P('neck1'),n2=P('neck2'),hd=P('head'),m=S.info.mouth||[0,hd?.[1]-.05,hd?.[2]+.3];if(n1&&n2&&hd){const rot=(p,o,a)=>{const y=p[1]-o[1],z=p[2]-o[2],c=Math.cos(a),s=Math.sin(a);return[p[0],o[1]+y*c-z*s,o[2]+y*s+z*c]};
    S.reach=(ty,k2=.55,kh=-.5)=>{let lo=0,hi=2.5;const f=a=>{let q=rot(m,hd,a*kh);q=rot(q,n2,a*k2);q=rot(q,n1,a);return q[1]};for(let i=0;i<18;i++){const a=(lo+hi)/2;f(a)>ty?lo=a:hi=a}return lo}}
  const tb=['t1','t2','t3','t4'].filter(n=>S.bi[n]!==undefined);if(tb.length&&S.info.kind!='croc'&&S.info.kind!='bird'){S.tail=tb.map((n,i)=>{const a=P(n),b=P(tb[i+1]);if(!b)return{n};const y=b[1]-a[1],z=a[2]-b[2];return{n,L:Math.hypot(y,z),b0:Math.atan2(y,z)}});const l=S.tail.length;if(l>1)S.tail[l-1]={n:tb[l-1],L:S.tail[l-2].L*.9,b0:S.tail[l-2].b0};else S.tail=null}
  S.bel=S.info.belly??S.hip*.68;const g=S.an,H=S.hip;
  const cat=S.info.kind=='cat'||S.info.kind=='dog';
  S.pose={crouch:{dy:-.24*H,pel:-.05,chs:.05,n1:.55,n2:.12,hd:-.52,t1:-.15,t2:.05,t3:.25,ear:.2},
   lie:cat?{dy:-S.bel+.02*H,pit:0,pel:.02,chs:-.06,n1:-.05,n2:-.05,hd:.10,t1:.05,t2:.55,t3:.35,t4:.2,Fk:1,Fa:-.62,Fb:1.52,Fc:1.55,Fp:0,Fl:.04,Hk:1,Ha:1.28,Hb:-1.38,Hc:1.5,Hp:0,Hl:.26}:{dy:-S.bel+.03*H,pel:0,chs:0,n1:0,hd:0,Fk:1,Fa:-.35,Fb:1.75,Fc:-1.5,Fp:-1.5,Fl:.05,Hk:1,Ha:1.30,Hb:-1.3,Hc:1.45,Hp:.2,Hl:.22},
   sleep:{dy:-S.hip+(S.info.half||.17*H)*1.05,rol:1.42,pel:-.06,chs:.05,n1:.12,n2:.10,hd:.12,t1:-.2,t2:.35,t3:.2,Fk:1,Fa:.42,Fb:.62,Fc:.2,Fp:.35,Fl:0,Hk:1,Ha:.55,Hb:-.35,Hc:.45,Hp:.45,Hl:0,jaw:.02},
   sit:{dy:-.16*H+(SIT0[sp]||0),pit:-.62,pel:-.35,chs:.18,n1:.05,n2:.05,hd:.32,t1:.1,t2:.55,t3:.3,Hk:1,Ha:1.55,Hb:-1.0,Hc:1.5,Hp:0,Hl:.16},
   swim:{dy:-.62*H,pit:-.10,n1:-.18,hd:.12,t1:.35,Fk:.85,Hk:.85},
   roar:{n1:.02,n2:-.12,hd:-.14,jaw:.62,chs:-.05,pit:-.03,ear:.5,t1:.12},
   growl:{n1:.22,hd:-.16,jaw:.30,ear:1,dy:-.05*H},
   cling:{pit:-.62,dy:.16*H,Fk:1,Fa:1.35,Fb:1.55,Fc:1.1,Fp:.6,Fl:-.15,n1:.30,n2:.25,hd:.12,jaw:.42,chs:-.15,Hk:0,ear:1},
   rear:{pit:-.75,dy:.05*H,Fk:1,Fa:.9,Fb:-.35,Fc:-.9,Fp:.5,pel:.2,hd:.25}};
  if(S.reach){const a=S.reach((cat?.30:.02)*H),d=S.reach((cat?.26:.0)*H);S.pose.eat=cat?{dy:-.26*H,pit:.10,chs:.10,n1:a*.92,n2:a*.5,hd:-a*.42,jaw:.10,ear:.3}:{n1:a,n2:a*.55,hd:-a*.5,chs:.03,dy:-.015*H,pit:.02};S.pose.drink={...S.pose.eat,n1:d*(cat?.95:1.02),dy:cat?-.30*H:-.05*H,jaw:.06}}
  return S}
const RATE={crouch:7,lie:3.2,sleep:2.2,sit:3,eat:4,drink:4,roar:9,growl:8,swim:5,cling:14,rear:8,dead:5};
// حركات خاطفة: k الاسم، المدة، منحنى
const ACTS={swL:.46,swR:.46,bite:.42,pounce:.75,flinch:.35,kick:.55,gore:.6,snap:.45,shake:.8,head:.5,dodge:.42};
const bump=(t,a,b,c)=>t<a?sstep(0,a,t):t<b?1:1-sstep(b,c,t);
const _m=new T.Matrix4,_m1=new T.Matrix4,_m2=new T.Matrix4,_v=new V3,_v2=new V3,_e=new T.Euler,DUM=new T.Object3D;
class Body{
  constructor(sp,o={}){const S=this.S=spec(sp);this.sp=sp;this.g=new T.Group;this.sc=o.scale||1;this.b={};const bs=[];this.bl=[];
    S.bones.forEach(([n,p,x,y,z],i)=>{const b=new T.Bone;b.name=n;const q=p?S.P(p):[0,0,0];b.position.set(x-q[0],y-q[1],z-q[2]);b.userData.r=b.position.clone();b.rotation.order=/^[FH][LR]u$/.test(n)?'ZXY':'YXZ';(p?this.b[p]:this.g).add(b);this.b[n]=b;bs.push(b);this.bl.push(b)});
    S.inv??=S.bones.map(b=>new T.Matrix4().makeTranslation(-b[2],-b[3],-b[4]));
    this.sk=new T.Skeleton(bs,S.inv);this.mesh=new T.SkinnedMesh(S.lod[0],S.mat);this.mesh.bind(this.sk,new T.Matrix4);this.mesh.boundingSphere=new T.Sphere(S.ctr.clone(),S.rad*1.15);this.mesh.castShadow=this.mesh.receiveShadow=true;this.g.add(this.mesh);
    if(S.hair){this.hair=new T.SkinnedMesh(S.hair,S.hm);this.hair.bind(this.sk,new T.Matrix4);this.hair.boundingSphere=this.mesh.boundingSphere;this.hair.castShadow=this.hair.receiveShadow=true;this.hair.customDepthMaterial=S.hd;this.g.add(this.hair)}
    this.lodI=0;this.ph=Math.random();this.v=0;this.vs=0;this.turn=0;this.w={};this.want={};for(const k in RATE)this.w[k]=this.want[k]=0;this.act=null;this.actT=0;this.p={};this.lkY=this.lkP=0;this.lookY=this.lookP=0;this.t=Math.random()*50;this.gait=[0,0];this.gy=[0,0,0,0];this.slope=[0,0];this.air=0;this.legs=S.legs.map(()=>[0,0,0,0,0]);this.feet=S.legs.map(()=>new V3);this.breath=1;this.g.scale.setScalar(this.sc);this.child=0;this.u=S.uni;this.onStep=null;this.lst=[0,0,0,0]}
  setScale(s,child=0){this.sc=s;this.child=child;this.g.scale.setScalar(s);const k=1+.52*child;this.b.head?.scale.setScalar(k);this.b.earL?.scale.setScalar(1+.12*child);this.b.earR?.scale.setScalar(1+.12*child);for(const n of['FLp','FRp','HLp','HRp'])this.b[n]?.scale.setScalar(1+.28*child);this.b.t1?.scale.setScalar(1-.15*child)}
  own(){if(this.u!==this.S.uni)return this.u;const S=this.S,keep=S.uni,u=mkUni(this.sp);u.uK=keep.uK;u.uEy=keep.uEy;S.uni=u;this.mesh.material=furMat(this.sp,this.pat||SP[this.sp]?.pat||'plain');if(this.hair){this.hair.material=hairMat(S);this.hair.customDepthMaterial=hairMat(S,1)}S.uni=keep;this.u=u;return u}
  shells(n,len=.016){if(this.sh){this.g.remove(this.sh);this.sh.material.dispose();this.sh=null}if(!n)return;const S=this.S;this.own();const g=new T.InstancedBufferGeometry,src=S.lod[MOBILE?1:0];for(const k in src.attributes)g.setAttribute(k,src.attributes[k]);g.setIndex(src.index);g.instanceCount=n;const keep=S.uni;S.uni=this.u;const m=furMat(this.sp,this.pat||SP[this.sp]?.pat||'plain',1);S.uni=keep;this.u.uSh.value.set(n,len,0);this.sh=new T.SkinnedMesh(g,m);this.sh.bind(this.sk,new T.Matrix4);this.sh.boundingSphere=this.mesh.boundingSphere;this.sh.receiveShadow=true;this.g.add(this.sh)}
  lod(d){const k=QP.lod*Math.max(.55,this.S.rad*this.sc/1.3),L=d<11*k?0:d<38*k?1:2;if(L!=this.lodI){this.lodI=L;this.mesh.geometry=this.S.lod[L]}if(this.hair){const n=this.S.hairN,q=d<16*k?QP.hair:d<45*k?.42*Math.min(1,QP.hair+.2):d<110*k?.16:0;this.hair.visible=q>0;this.S.hair.setDrawRange(0,n);this.hairQ=q;this.hair.castShadow=d<26}if(this.sh)this.sh.visible=d<13;this.mesh.castShadow=d<60}
  do(k,d){this.act=k;this.actT=0;this.actD=d||ACTS[k]||.5}
  add(P,w){const p=this.p;for(const k in P)p[k]=lerp(p[k]??0,P[k],w)}
  upd(dt,gnd){const S=this.S,p=this.p,w=this.w,A=S.an,b=this.b,sc=this.sc,h=S.hip,t=this.t+=dt;
    for(const k in w){const a=this.want[k];if(w[k]!==a){w[k]=damp(w[k],a,RATE[k],dt);if(Math.abs(w[k]-a)<.002)w[k]=a}}
    this.vs=damp(this.vs,this.v,12,dt);const v=this.vs,av=Math.abs(v),hs=h*sc,Fr=av*av/(9.8*hs),lam=(S.info.stride||2.3)*hs*Math.pow(Fr+.03,.3),fq=av<.04?0:av/lam;const G1=A.run?sstep(.32,.75,Fr):0,G2=A.run?sstep(1.7,3.4,Fr)*(S.info.noGallop?0:1):0;this.gait[0]=G1;this.gait[1]=G2;const mv=sstep(.05,.35,av/Math.sqrt(hs));
    this.ph=(this.ph+fq*dt*Math.sign(v)+1)%1;const f=this.ph,duty=lerp(lerp(.64,.46,G1),lerp(.30,.21,sstep(3,20,Fr)),G2),st=lam*duty/sc;
    for(const k in p)p[k]=0;
    // الجذع
    const c2=Math.cos(TAU*2*f),fl=Math.cos(TAU*(f-.92))*G2*A.flex,br=Math.sin(t*(1.7+this.breath*1.2))*.5+.5;
    p.dy=mv*h*(-.012-.02*G1+c2*lerp(.010,.022,G1)*(1-G2))+G2*h*(.02+.045*Math.cos(TAU*2*(f-.92)))-Math.max(0,.0)*h;
    p.pit=G2*.07*Math.sin(TAU*(f-.80))*(A.run)-clamp((this.v-this.vs)*.02,-.12,.12);p.rol=mv*(1-G2)*.018*Math.sin(TAU*f)-clamp(this.turn*av*.018,-.22,.22);p.yaw=0;
    p.pel=-fl*.36;p.chs=fl*.24+.012*br*(1-mv);p.pelY=mv*(1-G2)*.05*Math.sin(TAU*f)-clamp(this.turn*.10,-.22,.22);p.chsY=-p.pelY*.7+clamp(this.turn*.10,-.22,.22);
    p.n1=.02*Math.sin(t*.9)*(1-mv)+G2*.20*A.run+G1*.04-(p.pit+p.chs)*.55+mv*(1-G2)*.025*c2;p.n2=0;p.hd=-G2*.16*A.run-(p.pit+p.chs)*.40-mv*(1-G2)*.02*c2;p.nR=0;p.jaw=(this.pant||0)*(.10+.05*Math.sin(t*15));p.ear=0;
    p.t1=lerp(.0,.75,G2)+.06*Math.sin(t*1.1);p.t2=lerp(.02,-.25,G2)+.08*Math.sin(t*1.3+1);p.t3=lerp(0,-.2,G2)+.1*Math.sin(t*1.3+2);p.t4=p.t3*1.2;p.tY=Math.sin(t*1.25+Math.sin(t*.37)*2)*lerp(.16,.10,mv);
    p.Fk=p.Hk=0;p.Fa=p.Fb=p.Fc=p.Fp=p.Fl=p.Ha=p.Hb=p.Hc=p.Hp=p.Hl=0;
    p.pit+=this.slope[0]*.85;p.rol+=this.slope[1]*.6;p.n1-=this.slope[0]*.5;
    const Q=S.pose;if(w.crouch>.001){this.add(Q.crouch,w.crouch);p.ear=lerp(p.ear,.25,w.crouch)}
    for(const k of['growl','eat','drink','sit','lie','swim','roar','rear','cling'])if(w[k]>.001&&Q[k]){this.add(Q[k],w[k]);if(k=='eat'){const a=Math.sin(t*9),e=Math.sin(t*2.3);p.jaw+=w.eat*.09*(a*.5+.5);p.n1+=w.eat*.05*e;p.nR+=w.eat*.16*Math.sin(t*1.9)}if(k=='drink')p.jaw+=w.drink*.06*(Math.sin(t*13)*.5+.5);if(k=='roar'){const a=Math.sin(t*11);p.jaw+=w.roar*.05*a;p.chs+=w.roar*.02*a}
      if(k=='swim'){const a=Math.sin(TAU*t*1.1);p.Fa=lerp(p.Fa,.35+.5*a,w.swim);p.Fb=lerp(p.Fb,.6+.5*Math.cos(TAU*t*1.1),w.swim);p.Ha=lerp(p.Ha,.1-.4*a,w.swim);p.Hb=lerp(p.Hb,-.5-.3*a,w.swim)}}
    const dz=Math.max(w.sleep,w.dead);if(dz>.001){this.add(Q.sleep,dz);if(w.dead>.01){p.n1=lerp(p.n1,.35,w.dead);p.nR=lerp(p.nR,-.15,w.dead);p.jaw=lerp(p.jaw,.16,w.dead);p.tY*=1-w.dead;p.t1*=1-w.dead}else p.chs+=.014*br*w.sleep}
    // نظرة + حركات خمول
    const al=1-Math.max(w.dead,w.sleep*.95,w.eat*.7,w.drink*.8);this.lkY=damp(this.lkY,clamp(this.lookY,-1.25,1.25)*al,5,dt);this.lkP=damp(this.lkP,clamp(this.lookP,-.6,.6)*al,5,dt);p.nY=this.lkY;p.n1+=this.lkP*.3;p.hd+=this.lkP*.5;
    if(!(this.tw>0)&&Math.random()<dt*.5)this.tw=.35,this.twS=Math.random()<.5?1:-1;this.tw=Math.max(0,(this.tw||0)-dt);const tw=this.tw>0?Math.sin(this.tw*30)*.35:0;
    // حركة خاطفة
    let sw=0,sl=0;if(this.act){this.actT+=dt;const u=this.actT/this.actD,k=this.act;if(u>=1)this.act=null;else if(k=='swL'||k=='swR'){sl=k=='swL'?1:-1;sw=bump(u,.28,.62,1);const s=sstep(.22,.52,u);this.sA=[lerp(1.05,.55,s),lerp(2.1,.75,s),lerp(1.6,.45,s),lerp(-.6,.5,s),lerp(.55,-.65,s)];const q=bump(u,.3,.6,1);p.chsY+=sl*lerp(-.32,.42,s)*q;p.rol+=sl*lerp(-.12,.14,s)*q;p.chs-=.18*q;p.pit-=.10*q;p.nY-=sl*lerp(-.25,.3,s)*q;p.ear+=q;p.jaw+=.28*q}
      else if(k=='bite'||k=='snap'){const q=bump(u,.35,.55,1),o=u<.42?sstep(0,.3,u):1-sstep(.42,.55,u);p.n1+=.16*q;p.dz=(p.dz||0)+.10*h*q;p.jaw+=.75*o;p.chs+=.05*q;p.ear+=q;p.dy-=.06*h*q}
      else if(k=='pounce'){const q=bump(u,.18,.72,1);p.pit+=lerp(-.38,.26,sstep(.15,.85,u))*q;for(const[a,z]of[['Fk',1],['Fa',1.15],['Fb',1.28],['Fc',1.05],['Fp',.2],['Hk',1],['Ha',-.55],['Hb',-.85],['Hc',-.45],['Hp',.7],['n1',.12],['hd',-.12],['jaw',.35],['t1',.5],['ear',1],['pel',.16],['chs',-.14]])p[a]=lerp(p[a],z,q)}
      else if(k=='flinch'){const q=bump(u,.2,.35,1);p.nY+=.5*q*(this.fS||1);p.rol+=.10*q*(this.fS||1);p.dy-=.06*h*q;p.n1-=.15*q}
      else if(k=='kick'){const q=bump(u,.35,.6,1);p.pit+=.34*q;p.dy+=.04*h*q;const e=sstep(.25,.5,u)*(1-sstep(.65,.95,u));p.Hk=q;p.Ha=lerp(.5,-1.25,e);p.Hb=lerp(-1.1,-1.5,e);p.Hc=lerp(.2,-1.5,e);p.Hp=.8;p.hd-=.3*q}
      else if(k=='gore'||k=='head'){const s=sstep(.35,.6,u),q=bump(u,.3,.7,1);p.n1+=lerp(.65,-.25,s)*q;p.hd+=lerp(.45,-.2,s)*q;p.dy-=.05*h*q;p.nR+=.25*q*s}
      else if(k=='shake'){const q=bump(u,.15,.8,1),a=Math.sin(u*46);p.rol+=.10*a*q;p.nR+=.55*a*q;p.nY+=.2*a*q}
      else if(k=='dodge'){const q=bump(u,.25,.6,1);p.dy-=.16*h*q;p.rol+=.16*q*(this.fS||1)}}
    // تطبيق
    const B=b.body;B.position.copy(B.userData.r);B.position.y+=p.dy+this.air/sc;B.position.z+=p.dz||0;if(p.rol>.8)B.position.x-=0;B.rotation.set(p.pit,p.yaw,p.rol);
    if(b.pelvis)b.pelvis.rotation.set(p.pel,p.pelY,0);if(b.chest){b.chest.rotation.set(p.chs,p.chsY,0);const z=1+.012*br*this.breath;b.chest.scale.set(1,1,1)}
    const nk=S.info.neckN||0;if(b.neck1)b.neck1.rotation.set(p.n1,p.nY*.30,p.nR*.25);if(b.neck2)b.neck2.rotation.set(p.n2,p.nY*.33,p.nR*.3);if(b.neck3)b.neck3.rotation.set(p.n2*.6,p.nY*.1,0);b.head?.rotation.set(p.hd,p.nY*.37,p.nR*.45);b.jaw?.rotation.set(p.jaw,0,0);
    const er=S.info.ear||1;b.earL?.rotation.set(-p.ear*.30*er,p.ear*.65*er+(this.twS>0?tw:0),p.ear*.22*er);b.earR?.rotation.set(-p.ear*.30*er,-p.ear*.65*er-(this.twS<0?tw:0),-p.ear*.22*er);
    if(b.t1){b.t1.rotation.set(p.t1,p.tY,0);b.t2?.rotation.set(p.t2,p.tY*1.3,0);b.t3?.rotation.set(p.t3,p.tY*1.6*Math.cos(t*1.25-.8),0);b.t4?.rotation.set(p.t4,p.tY*2*Math.cos(t*1.25-1.5),0)}
    if(b.tr1){const q=w.eat+w.drink,a=Math.sin(t*.8),e=this.tr||0;b.tr1.rotation.set(-.05+.10*a+q*.15-e*1.3,.08*Math.sin(t*.6),0);b.tr2.rotation.set(.05*a-q*.1-e*.8,.08*Math.sin(t*.6-1),0);b.tr3.rotation.set(-.12+.10*Math.sin(t*.8-1)-q*.5-e*.3,0,0);b.tr4.rotation.set(-.3+.14*Math.sin(t*.8-2)-q*1.1,0,0)}
    if(b.w1L){const fw=this.fly||0,a=Math.sin(t*TAU*(this.flap||2.4))*(this.glide?.12:1);for(const[s,n]of[[1,'L'],[-1,'R']]){b['w1'+n].rotation.set(0,s*(fw?0:(p.wg||0)*.3),s*(fw*(.75*a+.1)+(this.spread||0)*.9));b['w2'+n].rotation.set(0,0,s*(fw*(.5*Math.sin(t*TAU*(this.flap||2.4)-1)-.05)+(this.spread||0)*.2))}}
    // الأرجل
    for(const n of['pelvis','chest','body'])b[n]?.updateMatrix();const Bm=B.matrix;
    // الذيل ما ينزل تحت الأرض
    if(S.tail&&b.pelvis&&Math.abs(p.rol)<.7&&(w.sit>.02||w.lie>.02||w.crouch>.02||av>.1)){_m1.multiplyMatrices(Bm,b.pelvis.matrix);_v.copy(b.t1.position).applyMatrix4(_m1);let y=_v.y,z=_v.z,q=p.pit+p.pel;for(const s of S.tail){const e=b[s.n];q+=e.rotation.x;let a=s.b0+q;const g=.035*h+.012-this.slope[0]*(z-s.L*.7);if(y+s.L*Math.sin(a)<g){const n=Math.asin(clamp((g-y)/s.L,-1,1));e.rotation.x+=n-a;q+=n-a;a=n}y+=s.L*Math.sin(a);z-=s.L*Math.cos(a)}}
    const phs=S.legs.length>2?[0,lerp(lerp(.5,.5,G1),.12,G2),lerp(lerp(.25,.5,G1),.62,G2),lerp(lerp(.75,1,G1),.50,G2)]:[0,.5];const sinY=Math.sin(this.g.rotation.y),cosY=Math.cos(this.g.rotation.y);
    for(let i=0;i<S.legs.length;i++){const L=S.legs[i],hd=L.hind||S.legs.length<3,par=b[L.par],pp=S.P(L.par),q=(f+phs[i])%1;let z,y,th3,ft,stn;const lift=h*A.lift*lerp(lerp(.09,.15,G1),hd?.24:.30,G2),ctr=lerp(.0,hd?.10:.12,G2)*h;
      if(q<duty){const u=q/duty;stn=1;z=ctr+st*(.5-u);y=0;th3=lerp(.26,-.42,u)*(hd?.9:1);ft=u>.75?(u-.75)*2.2:0}
      else{const u=(q-duty)/(1-duty),e=u-Math.sin(TAU*u)/TAU*.8;stn=0;z=ctr+st*(e-.5);y=Math.sin(PI*Math.pow(u,.8))*lift;const s=Math.sin(PI*Math.min(1,u*1.12));th3=lerp(-.42,.26,sstep(.35,1,u))-s*(hd?.55:lerp(1.05,1.35,G2));ft=.55*(1-sstep(.2,1,u))+s*.55}
      if(this.lst[i]!==stn){this.lst[i]=stn;if(stn&&mv>.5&&this.onStep)this.onStep(i)}
      z*=mv;y*=mv;th3*=mv;ft*=mv;const sp_=1+.10*G2*0;const T0=L.j[3];const fx=T0[0]*lerp(1,.72,G2*A.run)*(1+.25*w.crouch*0),fz=T0[2]+z;
      let gy=0;if(gnd){const wx=this.g.position.x+(fx*cosY+fz*sinY)*sc,wz=this.g.position.z+(-fx*sinY+fz*cosY)*sc;gy=clamp((gnd(wx,wz)-this.g.position.y)/sc,-.35*h,.45*h);this.gy[i]=damp(this.gy[i],gy,18,dt);gy=this.gy[i]}else gy=-this.slope[0]*fz-0+this.slope[1]*fx*0;
      const hh=L.hind?'H':'F';let k=p[hh+'k'];
      // هدف القدم بإحداثيات العظم الأب
      _m1.multiplyMatrices(Bm,par===B?_m.identity():par.matrix);_m2.copy(_m1).invert();_v.set(fx,T0[1]+gy+y,fz).applyMatrix4(_m2);const X=_v.x-(L.j[0][0]-pp[0]),Y=_v.y-(L.j[0][1]-pp[1]),Z=_v.z-(L.j[0][2]-pp[2]);
      const el=_m1.elements,pt=Math.atan2(-el[9],el[10]);// ميل الأب
      const rx=L.dx,ln=Math.hypot(X,Y),lat=Math.atan2(X,-Y)-Math.atan2(rx,Math.sqrt(Math.max(1e-4,ln*ln-rx*rx))),y2=-Math.sqrt(Math.max(1e-4,ln*ln-rx*rx));
      const a3=L.a3+th3+pt,Wz=Z-L.l3*Math.sin(a3),Wy=y2+L.l3*Math.cos(a3);let D=Math.hypot(Wz,Wy);const mx=(L.l1+L.l2)*.998;D=clamp(D,Math.abs(L.l1-L.l2)*1.05+.001,mx);const td=Math.atan2(Wz,-Wy),al=Math.acos(clamp((L.l1*L.l1+D*D-L.l2*L.l2)/(2*L.l1*D),-1,1)),kn=S.info.knee?.[hh]??(hd?1:-1),t1=td+kn*al,Kz=L.l1*Math.sin(t1),Ky=-L.l1*Math.cos(t1),Dz=D*Math.sin(td),Dy=-D*Math.cos(td),t2=Math.atan2(Dz-Kz,-(Dy-Ky));
      let r1=-(t1-L.a1),r2=-(t2-L.a2),r3=-(a3-L.a3),r4=ft+pt-this.slope[0]*.6,rl=lat;
      if(k>.001){const g=hh=='F',n1=-(p[hh+'a']-L.a1),n2=-(p[hh+'b']-L.a2),n3=-(p[hh+'c']-L.a3);let ex=0;if(dz>.01){const Lr=(L.l1+L.l2+L.l3)*.92,sr=Math.max(.5,Math.sin(p.rol)),x=((L.side>0?.17:.045)*h-B.position.y+Lr*Math.cos(p.rol))/sr;ex=Math.asin(clamp((x-L.j[0][0])/Lr,-.7,.7))*dz}r1=lerp(r1,n1,k);r2=lerp(r2,n2,k);r3=lerp(r3,n3,k);r4=lerp(r4,p[hh+'p'],k);rl=lerp(rl,p[hh+'l']*L.side+ex,k)}
      if(sw>0&&!L.hind&&L.side==sl){const a=this.sA;r1=lerp(r1,-(a[0]-L.a1),sw);r2=lerp(r2,-(a[1]-L.a2),sw);r3=lerp(r3,-(a[2]-L.a3),sw);r4=lerp(r4,a[3],sw);rl=lerp(rl,a[4]*L.side,sw)}
      const N=L.n;b[N+'u'].rotation.set(r1,0,rl);b[N+'l'].rotation.set(r2-r1,0,0);b[N+'f'].rotation.set(r3-r2,0,0);b[N+'p'].rotation.set(r4-r3,0,-rl*.7)}
    if(this.hair){const m=this.u.uMv.value,sp=clamp(av/12,0,1);m.set(damp(m.x,-this.turn*.02,6,dt),damp(m.y,sp*.02+p.dy*-.2,8,dt),damp(m.z,-sp*.06,6,dt));this.u.uSwy.value=1+sp*1.6}
  }
}
