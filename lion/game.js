// منطق اللعبة
const $=i=>document.getElementById(i), DAY=150, KEYSAVE='lion-life-v1', TAU=Math.PI*2;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let nid=0, animals=[], herds=[], P=null, G=null, mode='load', cam={yaw:2.4,pitch:.2,dist:6,fp:false,idle:0,shake:0}, inp={x:0,y:0,run:false,crouch:false}, last=0, saveT=0;
const d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), wrap=a=>{a=(a+Math.PI)%TAU;return(a<0?a+TAU:a)-Math.PI}, dirTo=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);

/* ---------- الصوت ---------- */
let AC=null,master,muted=false,nbuf;
function audio(){if(AC){AC.resume&&AC.resume();return}try{AC=new(window.AudioContext||webkitAudioContext)();master=AC.createGain();master.gain.value=muted?0:.8;master.connect(AC.destination);
 nbuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const mkN=(f,q,type)=>{const s=AC.createBufferSource();s.buffer=nbuf;s.loop=true;const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(b).connect(g).connect(master);s.start();return g};
 AC.wind=mkN(320,.6,'bandpass');AC.rain=mkN(2600,.3,'highpass');
 const o=AC.createOscillator(),am=AC.createOscillator(),ag=AC.createGain(),g=AC.createGain();o.frequency.value=4300;am.type='square';am.frequency.value=17;ag.gain.value=0;am.connect(ag.gain);o.connect(ag).connect(g).connect(master);g.gain.value=0;o.start();am.start();AC.cri=g}catch(e){AC=null}}
function growl(v=1,f=88,len=2,at=0){if(!AC)return;const t=AC.currentTime+at,g=AC.createGain(),lp=AC.createBiquadFilter(),o=AC.createOscillator(),o2=AC.createOscillator(),n=AC.createBufferSource(),ng=AC.createGain(),am=AC.createOscillator(),ag=AC.createGain();
 o.type='sawtooth';o2.type='square';for(const[x,m]of[[o,1],[o2,.502]]){x.frequency.setValueAtTime(f*.75*m,t);x.frequency.linearRampToValueAtTime(f*1.35*m,t+len*.25);x.frequency.exponentialRampToValueAtTime(f*.55*m,t+len)}
 lp.type='lowpass';lp.Q.value=3;lp.frequency.setValueAtTime(f*3,t);lp.frequency.linearRampToValueAtTime(f*9,t+len*.3);lp.frequency.linearRampToValueAtTime(f*2.5,t+len);
 n.buffer=nbuf;n.loop=true;ng.gain.value=.35;am.frequency.value=26;ag.gain.value=.35;const tr=AC.createGain();tr.gain.value=.65;am.connect(ag).connect(tr.gain);
 o.connect(lp);o2.connect(lp);n.connect(ng).connect(lp);lp.connect(tr).connect(g).connect(master);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+len*.18);g.gain.exponentialRampToValueAtTime(.001,t+len);
 for(const x of[o,o2,n,am]){x.start(t);x.stop(t+len+.05)}}
function puff(f,len,v,type='bandpass'){if(!AC)return;const t=AC.currentTime,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nbuf;b.type=type;b.frequency.value=f;s.connect(b).connect(g).connect(master);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.start(t,rnd());s.stop(t+len)}
const near=(a,r=70)=>P?clamp(1-d2(a,P)/r,0,1):0;

/* ---------- الكائنات ---------- */
function mk(k,x,z,o={}){const B=spawnBody(k),S=B.S,a={id:nid++,k,...B,x,z,y:hAt(x,z),yaw:rnd(TAU),sp:0,tsp:0,tyaw:0,turn:4,hp:S.hp||150,max:S.hp||150,scale:o.scale||rnd(.93,1.06),ph:rnd(),pant:0,look:0,lookT:0,st:'idle',t:rnd(4),cd:0,slow:0,want:{},an:{crouch:0,lie:0,eat:0,atk:0,roar:0,dead:0,sleep:0},...o};a.tyaw=a.yaw;animals.push(a);return a}
function kill(a){scene.remove(a.g);const i=animals.indexOf(a);if(i>=0)animals.splice(i,1);a.mesh.skeleton.dispose();a.gone=true}
function spot(cx,cz,r,far=0){for(let i=0;i<60;i++){const a=rnd(TAU),q=Math.sqrt(rnd())*r,x=cx+Math.cos(a)*q,z=cz+Math.sin(a)*q;if(free(x,z,-20)&&(!far||!P||Math.hypot(x-P.x,z-P.z)>far))return{x,z}}return{x:cx,z:cz}}
const HERD=[['gazelle',7],['zebra',6],['wilde',7],['gazelle',6],['warthog',3],['buffalo',4],['hare',4],['hare',4],['giraffe',3],['elephant',3],['zebra',4],['gazelle',5],['warthog',2]];
function populate(){for(const[k,n]of HERD){const c=spot(0,0,k=='hare'?190:EDGE-60,70),h={k,n,x:c.x,z:c.z,t:rnd(20),re:0,m:[]};herds.push(h);for(let i=0;i<n;i++)addHerd(h,i)}
 const c=spot(0,0,330,130);G.pack={x:c.x,z:c.z,t:0};for(let i=0;i<4;i++)mk('hyena',c.x+rnd(-5,5),c.z+rnd(-5,5),{role:'hyena'})}
function addHerd(h,i){const s=spot(h.x,h.z,h.k=='elephant'?16:h.k=='hare'?40:14),a=mk(h.k,s.x,s.z,{herd:h});if(h.k=='elephant'&&i==2){a.scale=.48;a.hp=a.max=300}h.m.push(a);return a}
const maneFor=(age)=>sstep(1.1,5,age), sizeFor=age=>lerp(.36,1,sstep(-.6,3.6,age));
function dress(a,age,male){a.age=age;a.male=male;a.scale=sizeFor(age)*(a.big||1);if(a.mane)a.mane.value=male?maneFor(age):0}
function lionAt(rock,k,role,age,o={}){const r=ROCKS[rock],an=rnd(-.6,2.2),q=rnd(12,18),a=mk(k,r.x+Math.sin(an)*q,r.z+Math.cos(an)*q+3,{role,rock,...o});dress(a,age,k=='lion');return a}
function setupLions(){const h=G.home,r=1-h;
 lionAt(h,'lioness','mother',6);lionAt(h,'lioness','kin',5);if(G.age<3||G.gen==1)lionAt(h,'lion','father',8);if(G.age<3)for(let i=0;i<2;i++)lionAt(h,'lioness','sib',G.age);
 for(let i=0;i<3;i++)lionAt(r,'lioness','pride',5,{big:rnd(.95,1.05)});
 if(!G.owned)lionAt(r,'lion','rival',7,{hp:165,max:165,big:1.04});
 for(const c of G.cubs)c.a=cubBody(c)}
const cubBody=c=>lionAt(1-G.home,c.male?'lion':'lioness','cub',c.age,{ref:c});

/* ---------- بداية وحفظ ---------- */
const fresh=(age,o={})=>({age,start:age,tod:.29,days:0,hp:100,food:75,water:75,en:95,st:100,gen:1,home:0,owned:false,cubs:[],marks:0,mk:[],n:{},done:0,rain:0,rainT:rnd(120,260),chal:0,preg:0,exiled:age>=3,...o});
function begin(g,x,z){for(const a of[...animals])kill(a);herds=[];G=g;P=null;const r=ROCKS[G.home];
 x??=r.x+9;z??=r.z+19;P=mk('lion',x,z,{role:'me',hp:100,max:100});P.leap=0;P.act=null;P.hitT=0;P.dying=false;P.yaw=cam.yaw=.9;dress(P,G.age,true);setupLions();populate();mode='play';cam.fp=false;inp.crouch=inp.run=false;
 $('title').hidden=$('pause').hidden=$('end').hidden=true;$('hud').hidden=false;$('zz').style.opacity=0;$('c').focus();stageOf(true)}
const snap=()=>G&&mode!='end'&&mode!='title'?{...G,pack:null,cubs:G.cubs.map(c=>({age:c.age,male:c.male})),px:P.x,pz:P.z}:null;
function save(){const s=snap();try{s?localStorage.setItem(KEYSAVE,JSON.stringify(s)):localStorage.removeItem(KEYSAVE)}catch(e){}}
function load(){try{return JSON.parse(localStorage.getItem(KEYSAVE))}catch(e){return null}}
const resume=s=>begin({...fresh(1),...s},s.px,s.pz);
const cnt=(k)=>G.n[k]=(G.n[k]||0)+1;

/* ---------- المراحل والأهداف ---------- */
const STG=[[0,'شبل'],[2,'يافع'],[4,'أسد بالغ'],[11,'أسد عجوز']];let stg='';
function stageOf(q){const s=STG.filter(x=>G.age>=x[0]).pop()[1];if(s!=stg&&!q)toast({'يافع':'صرت يافع! لبدتك بدت تطلع وعضّتك صارت أقوى.','أسد بالغ':'صرت أسد بالغ! زئيرك يخوّف السافانا.','أسد عجوز':'كبرت بالعمر.. قوتك بدت تخف، انتبه لنفسك.'}[s]||'');stg=s;return s}
const power=()=>G.age<4?lerp(.22,1,sstep(0,4,G.age)):G.age<11?1.1:lerp(1.1,.6,sstep(11,16,G.age));
const GOALS=[[0,'drink','اشرب من البحيرة'],[0,'eat','كل من فريسة'],[0,'hare','صيد أرنب بري',3],[1,'gazelle','تسلل بين العشب الطويل وصيد غزال'],[2,'zebra','صيد حمار وحشي'],[3,'win','اهزم الأسد المسيطر على الصخرة الثانية'],[3,'mark','علّم حدود أرضك في 3 أماكن',99,3],[3,'cubs','تقرّب من لبؤة وكوّن عائلة'],[3,'buffalo','صيد جاموس، أخطر فريسة'],[4,'hyena','اقتل 3 ضباع',99,3]];
const goal=()=>GOALS.find(g=>!(G.start>=(g[3]||99))&&(G.n[g[1]]||0)<(g[4]||1));
let toastT=0;function toast(s,d=4.5){if(!s)return;$('toast').textContent=s;$('toast').style.opacity=1;toastT=d}

/* ---------- الموت ---------- */
function die(why){if(P.dying)return;P.dying=true;P.want={dead:1};P.tsp=0;mode='end';G.why=why;P.meat=0;growl(.5,60,1.6);try{localStorage.removeItem(KEYSAVE)}catch(e){}
 $('zz').style.opacity=0;setTimeout(()=>{if(mode!='end')return;const n=G.n,h=G.cubs.length;$('why').textContent=why+(h?' بس دمك باقي في أشبالك.':'');
  $('mini').innerHTML=[[G.age.toFixed(1),'سنة عشتها'],[n.kill||0,'فريسة'],[(n.hyena||0),'ضبع'],[n.cubs||0,'شبل'],[G.gen,'الجيل']].map(x=>`<span><b>${x[0]}</b>${x[1]}</span>`).join('');
  $('eHeir').hidden=!h;$('hud').hidden=true;$('end').hidden=false},3800)}
function hurt(dm,by){if(P.dying)return;const m=G.age<2?.6:1;G.hp-=dm*m;P.hitT=1;cam.shake=.5;P.act=null;puff(180,.25,.7);if(G.sleep)wake();if(G.hp<=0)die(by)}

/* ---------- حركة عامة ---------- */
function move(a,dt){const S=a.S;a.yaw+=clamp(wrap(a.tyaw-a.yaw),-a.turn*dt,a.turn*dt);const ts=a.tsp*(a.slow>0?.25:1);a.slow-=dt;a.sp+=clamp(ts-a.sp,-(a==P?34:22)*dt,(a==P?16:11)*dt);if(a.sp<.03)a.sp=0;
 let nx=a.x+Math.sin(a.yaw)*a.sp*dt,nz=a.z+Math.cos(a.yaw)*a.sp*dt;const r=(S.r||.55)*a.scale;
 if(a.sp>0)for(const c of COLL){const dx=nx-c.x,dz=nz-c.z,R=c.r+r*.8;if(Math.abs(dx)<R&&Math.abs(dz)<R){const d=Math.hypot(dx,dz)||.01;if(d<R){nx=c.x+dx/d*R;nz=c.z+dz/d*R;a.bump=1}}}
 const h=hAt(nx,nz),min=a==P?-.55*a.scale-.1:.12;if(h<min&&h<=a.y+.001&&a.sp>0){a.bump=1;a.tyaw=a.yaw+1.2;a.sp*=.6}else{a.x=nx;a.z=nz}
 const R=Math.hypot(a.x,a.z);if(R>EDGE){a.x*=EDGE/R;a.z*=EDGE/R;a.bump=1}
 a.y=hAt(a.x,a.z)}
function place(a,dt){const g=a.g,L=a.S.L*.5*a.scale,s=Math.sin(a.yaw),c=Math.cos(a.yaw),k=1-a.an.dead,p=Math.atan2(hAt(a.x-s*L,a.z-c*L)-hAt(a.x+s*L,a.z+c*L),2*L);a.tilt=lerp(a.tilt||0,p,Math.min(1,dt*8));
 g.position.set(a.x,a.y+(a.jy||0),a.z);g.rotation.set(a.tilt,a.yaw,0);g.scale.setScalar(a.scale);
 const D=Math.hypot(a.x-camera.position.x,a.z-camera.position.z);g.visible=D<(a.S.H>2?420:240);if(g.visible&&(D<130||(a.id+(U.time.value*20|0))%4==0))pose(a,D<130?dt:dt*4);a.mesh.castShadow=D<55;if(a.mane)g.children[1].castShadow=D<30}
function steer(a,x,z,sp){a.tyaw=Math.atan2(x-a.x,z-a.z);a.tsp=sp;if(a.bump){a.bump=0;a.dodge=1.1;a.dd=a.dd||(Math.random()<.5?1:-1)}if(a.dodge>0)a.tyaw+=a.dd*1.1;else a.dd=0}
const face=(a,b)=>{a.tyaw=dirTo(a,b);a.tsp=0};
function fall(a){a.dead=true;a.hp=0;a.want={dead:1};a.tsp=0;a.st='dead';a.rot=0;a.meat??=a.S.meat*a.scale||40;a.meat0=a.meat;if(a.herd)a.herd.m=a.herd.m.filter(m=>m!=a)}
function spook(h,from){for(const m of h.m)if(m.st!='charge'){m.st='flee';m.t=rnd(6,9);m.from=from}}

/* ---------- ذكاء الحيوانات ---------- */
function visib(){const run=P.sp/9;return(inp.crouch?.42:1)*(tallAt(P.x,P.z)>.4?.62:1)*lerp(1,.72,nightK)*(P.sp<.3?.75:.85+run*.6)*lerp(.5,1,P.scale)}
function herdAI(a,dt,vis){const h=a.herd,S=a.S,d=d2(a,P),liveP=!P.dying,run=S.run*Math.sqrt(a.scale);a.t-=dt;
 if(a.k=='elephant'){ if(a.st=='charge'){a.want={};steer(a,P.x,P.z,run);if(d<3.6*a.scale+1&&a.cd<=0){a.cd=2.5;a.want={atk:1};hurt(S.dmg*a.scale,'داسك فيل غاضب.');P.kx=Math.sin(a.yaw)*14;P.kz=Math.cos(a.yaw)*14}if(d>32||a.t<0||!liveP)a.st='idle';return}
  if(liveP&&d<9){a.st='charge';a.t=7;growl(.6*near(a),190,1.3);if(!G.n.eleW){G.n.eleW=1;toast('الفيل عصّب! ابعد عنه فورًا.')}return}}
 else if(liveP&&a.st!='flee'&&a.st!='charge'){const R=S.sense*vis,behind=Math.cos(wrap(dirTo(a,P)-a.yaw))<-.2?.7:1;
  if(d<R*behind){a.al=(a.al||0)+dt*(1.6-d/(R+1))*1.5;if(a.al>.9){if(a.k=='buffalo'){if(d<6||a.hp<a.max&&d<18){a.st='charge';a.t=6}else{a.st='watch';a.t=1}}else{spook(h,P);puff(700,.2,.25*near(a))}}else if(a.al>.25){a.st='watch';a.t=.6}}else a.al=Math.max(0,(a.al||0)-dt*.35)}
 if(a.st=='flee'){a.want={};a.al=1;const f=a.from||P,dd=d2(a,f),an=dirTo(f,a)+Math.sin(U.time.value*1.3+a.id*2)*.45;const tir=a.t<3?.86:1;steer(a,a.x+Math.sin(an)*10,a.z+Math.cos(an)*10,run*tir*(a.hp<a.max?.88:1));a.turn=5;if(Math.hypot(a.x,a.z)>EDGE-25)a.tyaw=Math.atan2(-a.x,-a.z)+.6;if(a.t<0&&dd>42){a.st='idle';a.al=0;h.x=a.x;h.z=a.z}return}
 if(a.st=='charge'){a.want={};steer(a,P.x,P.z,run);if(d<2.3&&a.cd<=0){a.cd=1.8;a.want={atk:1};hurt(S.dmg,'نطحك جاموس.');P.kx=Math.sin(a.yaw)*9;P.kz=Math.cos(a.yaw)*9}if(a.t<0||!liveP)a.st='flee',a.t=4;return}
 if(a.st=='watch'){a.want={};a.tsp=0;a.lookT=clamp(wrap(dirTo(a,P)-a.yaw),-1.3,1.3);if(a.t<0){a.st='idle';a.lookT=0}return}
 a.lookT=0;a.turn=2;if(a.st=='walk'){a.want={};steer(a,a.gx,a.gz,a.S.H*.9+.4);if(Math.hypot(a.gx-a.x,a.gz-a.z)<1.5||a.t<0){a.st='graze';a.t=rnd(5,14)}}
 else{a.tsp=0;a.want=a.st=='graze'?{eat:1}:{};if(a.t<0){if(Math.random()<.5||Math.hypot(h.x-a.x,h.z-a.z)>18){const s=spot(h.x,h.z,14);a.gx=s.x;a.gz=s.z;a.st='walk';a.t=14}else{a.st=a.st=='graze'?'idle':'graze';a.t=rnd(3,10)}}}}
function carcassNear(a,r){let b=null,m=r;for(const c of animals)if(c.dead&&c.meat>0&&c.st=='dead'&&c!=P){const d=d2(a,c);if(d<m){m=d;b=c}}return b}
function hyAI(a,dt){const d=d2(a,P),live=!P.dying,pk=G.pack;a.t-=dt;a.turn=5;
 if(a.st=='flee'){a.want={};const an=dirTo(P,a)+Math.sin(a.id)*.4;steer(a,a.x+Math.sin(an)*9,a.z+Math.cos(an)*9,12.5);if(a.t<0){a.st='roam';pk.x=a.x;pk.z=a.z}return}
 const m=animals.find(q=>(q.role=='mother'||q.role=='father')&&d2(q,a)<14);if(m&&G.age<3){a.st='flee';a.t=8;return}
 const weak=G.age<3.5||G.hp<45||P.want.eat||nightK>.6;
 if(live&&d<(weak?34:18)&&a.brave!==0){if(d>3.4){a.want={};const an=dirTo(P,a)+Math.sin(a.id*2.4)*.8;steer(a,P.x+Math.sin(an)*1.5,P.z+Math.cos(an)*1.5,d>9?10.5:5.5)}else{face(a,P);if(d>1.9)a.tsp=5;a.want=a.cd>1?{atk:1}:{};if(a.cd<=0&&d<2.6){a.cd=rnd(1.3,2.1);hurt(a.S.dmg,'تكاثرت عليك الضباع.');puff(900,.12,.3)}}
  if(Math.random()<dt*.3)laugh(a);return}
 const c=carcassNear(a,80);if(c){if(d2(a,c)>1.5){a.want={};steer(a,c.x,c.z,7)}else{face(a,c);a.want={eat:1};c.meat-=dt*1.2}return}
 if(pk.t<=0){const s=spot(pk.x,pk.z,90);pk.x=s.x;pk.z=s.z;pk.t=rnd(18,40)}a.want={};const gx=pk.x+Math.sin(a.id*2)*5,gz=pk.z+Math.cos(a.id*2)*5;if(Math.hypot(gx-a.x,gz-a.z)>3)steer(a,gx,gz,2.6);else a.tsp=0}
function laugh(a){if(!AC||near(a)<=0)return;const t=AC.currentTime,g=AC.createGain(),o=AC.createOscillator();o.type='triangle';g.gain.value=0;for(let i=0;i<6;i++){o.frequency.setValueAtTime(520+i*50,t+i*.13);o.frequency.linearRampToValueAtTime(820+i*40,t+i*.13+.08);g.gain.setValueAtTime(.16*near(a),t+i*.13);g.gain.linearRampToValueAtTime(0,t+i*.13+.11)}o.connect(g).connect(master);o.start(t);o.stop(t+.9)}
function lionAI(a,dt){const d=d2(a,P),r=ROCKS[a.rock],live=!P.dying;a.t-=dt;a.turn=4;a.follow=(a.follow||0)-dt;
 if(a.ref){const c=a.ref;dress(a,c.age,c.male)}if(a.role=='sib')dress(a,Math.min(G.age,2.9),false);
 if(a.role=='rival'){ if(a.st=='flee'){a.want={};const an=dirTo(P,a);steer(a,a.x+Math.sin(an)*9,a.z+Math.cos(an)*9,11);if(a.t<0&&d>70)kill(a);return}
  if(live&&G.age>=2&&d<(a.mad?60:28)){if(!a.mad){a.mad=1;growl(1,82,2);a.want={roar:1};a.cd=1.6;toast('الأسد المسيطر شافك! قاتله أو اهرب.');}
   if(a.cd>1.25&&d>3){face(a,P);return}
   if(d>2.7){a.want={};steer(a,P.x,P.z,d>12?10:6)}else{face(a,P);if(d>1.9)a.tsp=3;if(a.cd<=0){a.cd=rnd(1.5,2.2);a.wind=.38;a.want={atk:1};growl(.5,120,.5)}else if(a.cd<1)a.want={}}
   if(a.wind>0){a.wind-=dt;if(a.wind<=0&&d<2.9&&Math.cos(wrap(dirTo(a,P)-a.yaw))>.2){hurt(15,'مت في قتال مع أسد ثاني.');P.slow=.3}}return}
  a.mad=0;a.hp=Math.min(a.max,a.hp+dt*4)}
 // اللبؤات يدافعن ويصطدن معك
 const fr=a.role=='mother'||a.role=='father'||(a.role=='pride'&&G.owned)||a.role=='kin'&&G.age<3;
 if(fr&&live){const hy=animals.find(h=>h.k=='hyena'&&!h.dead&&d2(h,P)<16&&d2(h,a)<45);if(hy){a.want={};if(d2(a,hy)>2.4)steer(a,hy.x,hy.z,12);else{face(a,hy);if(a.cd<=0){a.cd=1.2;a.want={atk:1};strike(hy,18,a)}}return}
  const pr=G.prey;if(a.role=='pride'&&pr&&!pr.dead&&!pr.gone&&G.preyT>0&&d2(a,pr)<70){a.want={};if(d2(a,pr)>2.4)steer(a,pr.x,pr.z,14.2);else{face(a,pr);if(a.cd<=0){a.cd=1.3;a.want={atk:1};strike(pr,20,a)}}return}
  if(a.follow>0||(a.role=='mother'&&G.age<1.6&&d<90&&d>9)){a.want={};if(d>7+a.id%4)steer(a,P.x,P.z,d>16?10:Math.max(2,P.sp));else a.tsp=0;return}}
 const c=carcassNear(a,45);if(c&&(d2(c,r)<60)&&!(a.role=='rival')){if(d2(a,c)>1.7*c.scale+.4){a.want={};steer(a,c.x,c.z,4)}else{face(a,c);a.want={eat:1};c.meat-=dt*.25}return}
 if(a.role=='cub'||a.role=='sib'){if(a.t<0){a.t=rnd(2,6);const s={x:r.x+rnd(-12,12),z:r.z+rnd(8,22)};a.gx=s.x;a.gz=s.z;a.st=Math.random()<.6?'walk':'lie'}}
 else if(a.t<0){a.t=rnd(8,22);a.st=Math.random()<(nightK>.5?.6:.35)?'walk':'lie';const s=spot(r.x+3,r.z+15,13);a.gx=s.x;a.gz=s.z}
 if(a.st=='walk'){a.want={};const q=Math.hypot(a.gx-a.x,a.gz-a.z);if(q>1.2)steer(a,a.gx,a.gz,a.age<2?3.4:1.5);else{a.tsp=0;a.st='lie'}}else{a.tsp=0;a.want={lie:1,sleep:a.id%3==0&&nightK<.5?1:0}}}

/* ---------- قتال اللاعب ---------- */
function strike(t,dm,by){if(t.dead)return;t.hp-=dm;t.slow=t.S.H>2?.2:1.4;blood(t);puff(260,.18,.6*near(t,40));
 if(t.hp<=0){if(t.role=='rival'){t.hp=1;t.st='flee';t.t=9;rivalWon(t);return}fall(t);if(by==P)P.sp*=.25;if(by==P||G.prey==t){cnt('kill');cnt(t.k);if(t.k!='hyena')toast(`صدت ${t.S.name}! اقترب وكل قبل لا تجي الضباع.`);else toast('قتلت ضبع!')}
  if(t.herd)spook(t.herd,P);return}
 if(t.role=='rival'){t.mad=1;if(t.hp<30){t.st='flee';t.t=9;rivalWon(t)}return}
 if(t.k=='hyena'){if(t.hp<22){t.st='flee';t.t=14}return}
 if(t.k=='buffalo'){for(const m of t.herd.m)if(d2(m,P)<25){m.st='charge';m.t=6}t.st='charge';t.t=7;return}
 if(t.k=='elephant'){t.st='charge';t.t=8;return}
 if(t.herd)spook(t.herd,P)}
function rivalWon(){cnt('win');cam.shake=.4;if(G.owned)toast('طردت الأسد الغريب! زمرتك بأمان.',6);else{G.owned=true;G.cubCd=0;toast('هزمته! الزمرة والصخرة صارت لك.',6)}G.chal=0;save()}
function attack(){if(mode!='play'||P.dying||G.sleep||P.atkCd>0)return;if(G.st<8){toast('تعبت، خذ نفس.',1.5);return}
 P.act=null;P.atkCd=.62;G.st-=9;P.strikeT=.17;P.want.atk=1;const fast=P.sp>3||inp.crouch;if(fast){P.leap=.42;P.lsp=Math.max(P.sp,inp.crouch?15:13)*lerp(.65,1,P.scale)}growl(.35,lerp(260,115,sstep(0,4,G.age)),.45);
 // مساعدة التصويب
 let b=null,m=8;for(const a of animals)if(a!=P&&!a.dead&&foe(a)){const d=d2(a,P),k=Math.abs(wrap(dirTo(P,a)-P.yaw));if(d<m&&k<.9){m=d;b=a}}if(b){P.tyaw=dirTo(P,b);P.yaw+=wrap(P.tyaw-P.yaw)*.7;P.aim=b}else P.aim=null}
const foe=a=>a.herd||a.k=='hyena'||a.role=='rival';
function land(){let b=null,m=9;for(const a of animals)if(a!=P&&!a.dead&&foe(a)){const d=d2(a,P)-(a.S.r||.6)*a.scale,k=Math.cos(wrap(dirTo(P,a)-P.yaw));if(d<1.95*Math.max(.7,P.scale)&&k>.1&&d<m){m=d;b=a}}
 if(!b)return false;const sneak=b.herd&&(b.al||0)<.9&&b.st!='flee'?1.9:1;if(b.herd&&b.k!='elephant'){G.prey=b;G.preyT=14}strike(b,34*power()*sneak*(G.food<=0?.7:1)*rnd(.9,1.15),P);cam.shake=.25;P.leap=0;return true}
function roar(){if(mode!='play'||P.dying||G.sleep||P.roarCd>0)return;P.roarCd=4;P.act=null;P.roarT=1.9;const big=G.age>=3;growl(big?1.1:.35,lerp(300,86,sstep(0,4.5,G.age)),big?2.3:.8);if(big){growl(.6,80,1,2.2);cam.shake=.3}
 if(!big){for(const a of animals)if(a.role=='mother')a.follow=15;toast('ناديت أمك.',2);return}
 let f=0;for(const a of animals){const d=d2(a,P);if(a.k=='hyena'&&d<45&&!a.dead){a.st='flee';a.t=12;f++}else if(a.herd&&d<60&&a.k!='elephant'&&a.k!='buffalo')spook(a.herd,P);else if(a.role=='pride'&&G.owned&&d<160){a.follow=60;f+=10}else if(a.role=='rival'&&d<90)a.mad=1}
 toast(f>=10?'زمرتك سمعتك وجاية معك للصيد.':f?'هربت الضباع من زئيرك!':'',3)}
function sleepT(){if(mode!='play'||P.dying)return;if(G.sleep)return wake();if(animals.some(a=>!a.dead&&(a.k=='hyena'||a.role=='rival'&&a.mad)&&d2(a,P)<30)){toast('ما تقدر تنام والخطر قريب.',2.5);return}if(hAt(P.x,P.z)<.3){toast('ما تنام في الماء.',2);return}G.sleep=true;P.act=null;$('zz').style.opacity=.5;toast('نايم.. اضغط نوم مرة ثانية تصحى.',3)}
function wake(){G.sleep=false;$('zz').style.opacity=0}
function mark(){if(mode!='play'||P.dying||G.sleep)return;if(G.age<3){toast('لسه صغير على تعليم الحدود.',2.5);return}if(G.mk.some(m=>Math.hypot(m[0]-P.x,m[1]-P.z)<60)){toast('هذا المكان معلّم. ابعد شوي وعلّم غيره.',2.5);return}G.mk.push([P.x,P.z]);cnt('mark');puff(1500,.5,.15);toast('علّمت حدود أرضك.',2.5)}
let sense=0;function smell(){if(mode!='play')return;sense=8;puff(1100,.35,.2);setTimeout(()=>puff(1300,.3,.18),380)}

/* الدم والغبار */
const PN=160,pt=(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(PN*3).fill(-99),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(PN*3),3));const cv=document.createElement('canvas');cv.width=cv.height=32;const x=cv.getContext('2d'),q=x.createRadialGradient(16,16,2,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,32,32);
 const o=new T.Points(g,new T.PointsMaterial({size:.42,map:new T.CanvasTexture(cv),vertexColors:true,transparent:true,opacity:.55,depthWrite:false}));o.frustumCulled=false;scene.add(o);return{o,i:0,l:Array.from({length:PN},()=>({t:0}))}})();
function emit(x,y,z,vx,vy,vz,c,t,g=3){const i=pt.i=(pt.i+1)%PN;pt.l[i]={t,vx,vy,vz,g};pt.o.geometry.attributes.position.setXYZ(i,x,y,z);pt.o.geometry.attributes.color.setXYZ(i,...c);pt.o.geometry.attributes.color.needsUpdate=true}
function blood(a){for(let i=0;i<9;i++)emit(a.x,a.y+a.S.H*.6*a.scale,a.z,rnd(-2,2),rnd(.5,3),rnd(-2,2),[.35,.015,.01],.6,9)}
function parts(dt){const p=pt.o.geometry.attributes.position;pt.l.forEach((l,i)=>{if(l.t>0){l.t-=dt;l.vy-=l.g*dt;p.setXYZ(i,p.getX(i)+l.vx*dt,p.getY(i)+l.vy*dt,p.getZ(i)+l.vz*dt);if(l.t<=0)p.setY(i,-99)}});p.needsUpdate=true}
// نسور تحوم فوق الجثث
const VUL=Array.from({length:5},(_,i)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,.5,0,0,-.55,1.5,0,-.05, 0,0,.5,-1.5,0,-.05,0,0,-.55],3));const m=new T.Mesh(g,new T.MeshBasicMaterial({color:'#1d1512',side:T.DoubleSide}));m.frustumCulled=false;scene.add(m);return{m,a:i*1.3,x:0,z:0}});
function vultures(dt){const c=(P&&carcassNear(P,300))||{x:LAKES[0].x,z:LAKES[0].z};VUL.forEach((v,i)=>{v.a+=dt*(.32+i*.03);v.x=lerp(v.x,c.x,dt*.3);v.z=lerp(v.z,c.z,dt*.3);const r=9+i*3.5;v.m.position.set(v.x+Math.cos(v.a)*r,hAt(v.x,v.z)+24+i*3,v.z+Math.sin(v.a)*r);v.m.rotation.set(0,-v.a,.25);const w=Math.max(0,Math.sin(U.time.value*.6+i*2)-.6)*Math.sin(U.time.value*9+i)*1.6+.15,p=v.m.geometry.attributes.position;p.setY(2,w);p.setY(4,w);p.needsUpdate=true})}

/* ---------- تفاعل ---------- */
function context(){if(G.sleep)return['نوم','اصحى',wake];if(P.act)return null;
 const c=carcassNear(P,3.2);if(c&&d2(P,c)<1.6+1.1*c.scale*(c.S.r||.5)+.5)return['eat',`كُل ${c.S.name}`,()=>{P.act={k:'eat',c}}];
 if(waterAhead())return['drink','اشرب',()=>{P.act={k:'drink'}}];
 if(G.owned&&G.age>=4){const l=animals.find(a=>a.role=='pride'&&d2(a,P)<3.4);if(l)return['bond','تقرّب من اللبؤة',()=>bond(l)]}
 const m=animals.find(a=>(a.role=='mother'||a.role=='cub'||a.role=='sib')&&d2(a,P)<2.6);if(m)return['nuz',m.role=='mother'?'تمسّح بأمك':m.role=='cub'?'العب مع شبلك':'العب مع أخوك',()=>{P.act={k:'nuz',c:m,t:2};G.en=Math.min(100,G.en+4);growl(.2,150,.8);toast(['ارتحت وصار مزاجك أحسن.','لحظة حلوة مع العائلة.'][nid%2],2.5)}];
 return null}
function waterAhead(){for(const r of[.3,.9,1.5])if(hAt(P.x+Math.sin(P.yaw)*r,P.z+Math.cos(P.yaw)*r)<.03)return true;return false}
function bond(l){P.act={k:'nuz',c:l,t:3};growl(.25,95,1.4);if(G.preg>0)toast('لبؤتك حامل، انتظر شوي.',3);else if(G.cubs.length>3)toast('عندك أشبال كفاية تهتم فيهم.',3);else{G.preg=.55;toast('صار بينكم مودة. بعد كم ساعة بتولد لك أشبال.',4)}}
const use=()=>{if(mode!='play'||P.dying)return;const c=context();c&&c[2]()};

/* ---------- تحديث اللاعب ---------- */
function player(dt){const ad=power(),mag=Math.min(1,Math.hypot(inp.x,inp.y));P.atkCd=(P.atkCd||0)-dt;P.roarCd=(P.roarCd||0)-dt;P.roarT=(P.roarT||0)-dt;P.hitT=Math.max(0,P.hitT-dt*1.6);
 const run=inp.run&&mag>.3&&G.st>1&&!inp.crouch&&!P.wind;if(inp.run&&G.st<=1)P.wind=1;if(P.wind&&G.st>22)P.wind=0;
 const top=lerp(8.5,15.6,sstep(0,4,G.age))*(G.age>11?lerp(1,.75,sstep(11,16,G.age)):1),wade=hAt(P.x,P.z)<-.05?.45:1;
 P.turn=run?4.2:7;P.want={crouch:inp.crouch?1:0};
 if(G.sleep){P.want={lie:1,sleep:1};P.tsp=0;if(mag>.4)wake()}
 else if(P.act){const c=P.act.c;P.tsp=0;if(mag>.3||(c&&(c.gone||c.meat<=0)))P.act=null;else if(P.act.k=='eat'){P.want={eat:1};P.tyaw=dirTo(P,c);const e=dt*13*lerp(.5,1,P.scale);c.meat-=e;G.food+=e*.75;G.hp+=dt*2;P.cr=(P.cr||0)-dt;if(P.cr<0){P.cr=.45;puff(rnd(500,900),.12,.35)}if(!P.act.d){P.act.d=1;cnt('eat')}if(G.food>=100){G.food=100;P.act=null;toast('شبعت!',2)}}
  else if(P.act.k=='drink'){P.want={eat:1};G.water+=dt*17;P.cr=(P.cr||0)-dt;if(P.cr<0){P.cr=.33;puff(1300,.08,.3)}if(!P.act.d){P.act.d=1;cnt('drink')}if(G.water>=100){G.water=100;P.act=null;toast('ارتويت.',2)}}
  else{P.tyaw=dirTo(P,c);P.want={roar:.12};P.act.t-=dt;if(P.act.t<0)P.act=null}}
 else if(mag>.08){const a=Math.atan2(inp.x,inp.y);P.tyaw=cam.yaw-a;P.tsp=(run?top:inp.crouch?1.9:lerp(1.2,mag>.8?4.4:2.4,mag))*wade*lerp(.62,1,P.scale**.5)}else P.tsp=0;
 if(P.leap>0){P.leap-=dt;P.sp=P.lsp;P.tsp=P.lsp;P.jy=Math.sin(clamp(P.leap/.42,0,1)*Math.PI)*.55*P.scale;P.want.atk=1}else P.jy=(P.jy||0)*Math.max(0,1-dt*12);
 if(P.strikeT>-9){P.strikeT-=dt;P.want.atk=1;if(P.strikeT<0&&(land()||P.leap<=0))P.strikeT=-10}
 if(P.roarT>0){P.want.roar=1;P.tsp*=.2}
 if(P.kx){P.x+=P.kx*dt;P.z+=P.kz*dt;P.kx*=1-dt*5;P.kz*=1-dt*5;if(Math.abs(P.kx)+Math.abs(P.kz)<.4)P.kx=0}
 if(run&&P.sp>8){G.st-=dt*lerp(15,9.5,Math.min(1,ad));if(Math.random()<dt*14)emit(P.x+rnd(-.2,.2),P.y+.1,P.z,rnd(-.5,.5),rnd(.3,.9),rnd(-.5,.5),[.55,.4,.24],.8,.4)}else G.st+=dt*(P.tsp>3?7:14)*(G.food>0&&G.water>0?1:.45);
 G.st=clamp(G.st,0,60+G.en*.4);P.pant=lerp(P.pant,sstep(55,10,G.st),dt*2);
 if(P.sp>1&&(P.stp=(P.stp||0)+P.sp*dt)>1.3+P.sp*.1){P.stp=0;puff(wade<1?900:170,.09,wade<1?.25:inp.crouch?.04:.14,wade<1?'bandpass':'lowpass')}
 move(P,dt)}

/* ---------- الحياة والوقت ---------- */
function life(dt){const k=G.sleep?10:1,t=dt*k,D=t/DAY,sl=G.sleep?.45:1;G.tod+=D;if(G.tod>=1){G.tod-=1;G.days++}G.age+=D;
 G.food-=t/300*100*sl;G.water-=t/250*100*sl*(1-G.rain*.8)*(1+.3*(1-nightK));G.en+=G.sleep?t/75*100:-t/330*100;
 if(G.food<=0)G.hp-=t*.8*sl;if(G.water<=0)G.hp-=t*1*sl;if(G.food>35&&G.water>35)G.hp+=t*(G.sleep?.9:.55);if(G.en<=0&&!G.sleep){sleepT();if(G.sleep)toast('ما قدرت تقاوم النوم.',3);else G.en=1}
 if(G.sleep&&G.en>=100&&G.tod>.25&&G.tod<.8){G.en=100;wake();toast('صحيت نشيط.',2)}
 const cap=G.age>12?lerp(100,45,sstep(12,17,G.age)):100;for(const s of['food','water','en'])G[s]=clamp(G[s],0,100);G.hp=Math.min(cap,G.hp);
 if(G.hp<=0)return die(G.water<=0?'مت من العطش.':G.food<=0?'مت من الجوع.':'مت من جروحك.');
 if(G.age>14&&Math.random()<D*sstep(14,18,G.age)*1.6||G.age>18)return die('عشت عمرك كامل ونمت نومتك الأخيرة تحت شمس السافانا.');
 for(const[w,m]of[['food','بطنك فاضي! لازم تاكل.'],['water','عطشان! روح للبحيرة.'],['en','تعبان، دور مكان آمن ونام.']]){if(G[w]<22&&!G['w'+w]){G['w'+w]=1;toast(m)}if(G[w]>45)G['w'+w]=0}
 dress(P,G.age,true);if(cam.fp)P.mane.value=0;stageOf();
 // الأم تجيب الأكل
 G.mom=(G.mom||0)-t;if(G.age<3&&G.food<58&&G.mom<0&&!G.sleep){const m=animals.find(a=>a.role=='mother');if(m&&!carcassNear(m,40)){G.mom=70;const c=mk('gazelle',m.x+1.5,m.z+1);fall(c);c.meat=c.meat0=50;toast('أمك صادت غزال. روح لها وكل.')}}
 if(!G.exiled&&G.age>=3){G.exiled=true;toast('كبرت، وأبوك طردك من الزمرة. الحين تعتمد على نفسك.',7);for(const a of[...animals])if(a.role=='sib')kill(a)}
 // الزمرة
 if(G.owned){G.gift=(G.gift??120)-t;if(G.gift<0){G.gift=rnd(170,260);const l=animals.find(a=>a.role=='pride');if(l&&d2(l,P)>12){const c=mk('zebra',l.x+2,l.z+1);fall(c);toast('لبؤاتك صادن حمار وحشي عند صخرتك.')}}
  G.chal+=D;if(G.chal>3.2&&!animals.some(a=>a.role=='rival')){G.chal=0;const a=lionAt(1-G.home,'lion','rival',6,{hp:145,max:145,mad:0});const s=spot(ROCKS[a.rock].x,ROCKS[a.rock].z,45);a.x=s.x;a.z=s.z;toast('أسد غريب دخل أرضك! ارجع ودافع عن زمرتك.',6)}
  if(G.preg>0){G.preg-=D;if(G.preg<=0){const n=2+(Math.random()<.4);for(let i=0;i<n;i++){const c={age:0,male:i==0||Math.random()<.5};G.cubs.push(c);c.a=cubBody(c);cnt('cubs')}toast(`مبروك! صار عندك ${n} أشبال عند الصخرة.`,6);save()}}}
 for(const c of[...G.cubs]){c.age+=D;if(c.age>4.2&&G.cubs.length>1){G.cubs.splice(G.cubs.indexOf(c),1);kill(c.a);toast('واحد من أشبالك كبر وراح يشق طريقه.')}}
 G.rainT-=t;if(G.rainT<0){G.raining=!G.raining;G.rainT=G.raining?rnd(35,70):rnd(180,420)}G.rain=clamp(G.rain+(G.raining?.12:-.1)*dt,0,1)}
function world(dt){if(G.preyT>0)G.preyT-=dt;const vis=visib();if(G.pack)G.pack.t-=dt;
 for(const h of herds){h.t-=dt;if(h.t<0){h.t=rnd(30,60);const s=spot(h.x,h.z,h.k=='hare'?30:70);h.x=s.x;h.z=s.z}
  if(h.m.length<h.n&&(h.re+=dt)>(h.k=='hare'?25:45)){h.re=0;if(!h.m.length){const s=spot(0,0,h.k=='hare'?190:EDGE-60,120);h.x=s.x;h.z=s.z}if(Math.hypot(h.x-P.x,h.z-P.z)>110)addHerd(h,1)}}
 const hy=animals.filter(a=>a.k=='hyena'&&!a.dead);if(hy.length<4&&(G.hyT=(G.hyT||0)+dt)>60){G.hyT=0;const s=hy[0]&&d2(hy[0],P)>90?hy[0]:spot(0,0,EDGE-80,150);if(!hy.length)Object.assign(G.pack,{x:s.x,z:s.z});mk('hyena',s.x+1,s.z+1,{role:'hyena'})}
 for(const a of[...animals]){a.cd-=dt;a.dodge=(a.dodge||0)-dt;if(a!=P){if(a.dead){a.rot+=dt;a.sp=0;if(a.meat<=0||a.rot>150){a.st='gone';a.jy=(a.jy||0)-dt*.25;if(a.jy<-1.1*a.S.br-.3)kill(a)}}else{if(a.herd)herdAI(a,dt,vis);else if(a.k=='hyena')hyAI(a,dt);else lionAI(a,dt);if(!a.gone)move(a,dt)}}
  if(!a.gone)place(a,dt)}
 // منع التداخل
 for(const a of animals)if(!a.dead&&a!=P&&P.leap<=0){const d=d2(a,P),R=((a.S.r||.5)*a.scale+.35*P.scale);if(d<R&&d>.01){P.x+=(P.x-a.x)/d*(R-d)*.5;P.z+=(P.z-a.z)/d*(R-d)*.5}}}

/* ---------- الكاميرا ---------- */
const cp=new T.Vector3(),ct=new T.Vector3();
function camUpd(dt){cam.shake=Math.max(0,cam.shake-dt);cam.idle+=dt;const s=P.scale;
 if(mode=='end'||mode=='title'){cam.yaw+=dt*(calm?0:mode=='end'?.12:.035);const d=mode=='end'?6.5:3.9,p=mode=='end'?.42:.09;ct.set(P.x,P.y+.95*s,P.z);cp.set(P.x-Math.sin(cam.yaw)*Math.cos(p)*d,0,P.z-Math.cos(cam.yaw)*Math.cos(p)*d);cp.y=Math.max(hAt(cp.x,cp.z)+.45,ct.y+Math.sin(p)*d);
  if(mode=='title'){const f=innerWidth>innerHeight?1.15:0;ct.x+=Math.cos(cam.yaw)*f*-1;ct.z+=Math.sin(cam.yaw)*f;ct.y-=innerWidth>innerHeight?.25:.75}}
 else{if(cam.idle>1.6&&P.sp>1.5&&!cam.fp)cam.yaw+=wrap(P.yaw-cam.yaw)*Math.min(1,dt*(Math.abs(wrap(P.yaw-cam.yaw))>2.2?0:.9));
  if(cam.fp){const h=P.b.head;h.updateWorldMatrix(true,false);ct.setFromMatrixPosition(h.matrixWorld);const f=.42*s;cp.set(ct.x+Math.sin(P.yaw)*f,Math.max(ct.y+.1*s,hAt(ct.x,ct.z)+.18),ct.z+Math.cos(P.yaw)*f);ct.set(cp.x+Math.sin(cam.yaw)*5,cp.y-Math.sin(cam.pitch-.12)*5,cp.z+Math.cos(cam.yaw)*5)}
  else{const d=(G.sleep?4.2:cam.dist*(inp.crouch?.8:1))*lerp(.62,1,s),p=cam.pitch+.12*(1-s);ct.set(P.x,P.y+(inp.crouch?1:1.3)*s+.12,P.z);cp.set(ct.x-Math.sin(cam.yaw)*Math.cos(p)*d,ct.y+Math.sin(p)*d,ct.z-Math.cos(cam.yaw)*Math.cos(p)*d);cp.y=Math.max(cp.y,hAt(cp.x,cp.z)+.4);
   for(const c of COLL){if(c.r<1.2)continue;const dx=cp.x-c.x,dz=cp.z-c.z,q=Math.hypot(dx,dz);if(q<c.r+.3)cp.y=Math.max(cp.y,hAt(c.x,c.z)+c.r*1.35)}}}
 const fast=cam.fp||mode!='play'?1:Math.min(1,dt*13);if(!cam.pos||camera.position.distanceTo(cp)>40)camera.position.copy(cp);else camera.position.lerp(cp,fast);cam.pos=1;
 if(cam.shake>0&&!calm)camera.position.y+=Math.sin(U.time.value*70)*cam.shake*.09;camera.lookAt(ct);
 const f=58+(P.sp>10&&mode=='play'?8:0)+(innerWidth<innerHeight?10:0);camera.fov+=(f-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix()}

/* ---------- الواجهة ---------- */
const BARS=[['hp','الصحة','#ff5b45'],['food','الشبع','#ff9f3a'],['water','الماء','#58bdf0'],['en','النوم','#c9a0ff'],['st','النفَس','#ffe08a']];
$('bars').innerHTML=BARS.map(b=>`<div class="bar" id="b-${b[0]}" style="--c:${b[2]}">${b[1]}<i><u></u></i></div>`).join('');
const ACTS=[['atk','انقض','مسافة'],['run','اركض','Shift'],['crouch','تسلل','C'],['roar','ازأر','R'],['smell','شم','Q'],['sleep','نم','Z'],['mark','علّم','T']];
$('acts').innerHTML=ACTS.map(a=>`<button class="k" data-a="${a[0]}">${a[1]}<kbd>${a[2]}</kbd></button>`).join('');
$('keys').textContent=MOBILE?'حرّك بالعصا، ولف الكاميرا بسحب الشاشة.':'الحركة WASD أو الأسهم، الكاميرا بسحب الماوس، الانقضاض بالضغط أو المسافة، والأكل والشرب E.';
if(MOBILE)document.body.classList.add('touch');
const btn=Object.fromEntries([...document.querySelectorAll('.k')].map(b=>[b.dataset.a,b]));let hudT=0,ctxNow=null;
const MK=Array.from({length:4},()=>{const e=document.createElement('div');e.className='mk';e.hidden=true;$('marks').append(e);return e});
function hud(dt){toastT-=dt;if(toastT<0)$('toast').style.opacity=0;$('vig').style.opacity=clamp(P.hitT*.8+(G.hp<25?.3:0),0,1);
 // الشم
 sense-=dt;let L=[];if(sense>0){const nr=f=>animals.filter(f).sort((a,b)=>d2(a,P)-d2(b,P))[0],lk=[...LAKES].sort((a,b)=>d2(a,P)-d2(b,P))[0],pr=nr(a=>a.herd&&!a.dead&&a.k!='elephant'&&a.k!='giraffe'&&a.k!='buffalo'),c=nr(a=>a.st=='dead'&&a!=P),rk=ROCKS[G.age<3?G.home:1-G.home];
  L=[pr&&[pr.S.name,pr],['ماء',lk],c&&['جيفة',c],[G.age<3?'أهلك':G.owned?'زمرتك':'الأسد المسيطر',rk]]}
 MK.forEach((e,i)=>{const l=L[i];if(!l){e.hidden=true;return}const v=new T.Vector3(l[1].x,hAt(l[1].x,l[1].z)+2,l[1].z),d=Math.round(d2(P,l[1]));v.project(camera);let x=v.x,y=v.y;if(v.z>1){x=x>0?-1:1;y=0}x=clamp(x,-.8,.8);y=clamp(y,-.1,.55)-i*.07;e.hidden=false;e.textContent=`${l[0]} ${d} م`;e.style.transform=`translate(${(x*.5+.5)*innerWidth}px,${(.5-y*.5)*innerHeight}px) translate(-50%,-50%)`});
 if((hudT-=dt)>0)return;hudT=.12;for(const[k]of BARS){const e=$('b-'+k);e.querySelector('u').style.width=clamp(G[k],0,100)+'%';e.classList.toggle('low',G[k]<22&&k!='st')}
 $('who').firstChild.textContent=stg;$('who').lastChild.textContent=`عمرك ${G.age.toFixed(1)}`+(G.gen>1?` · جيل ${G.gen}`:'');
 const g=goal();$('goal').lastElementChild.textContent=g?(G.age<g[0]?`اكبر وعش لين يصير عمرك ${g[0]}`:g[2]+(g[4]?` (${G.n[g[1]]||0}/${g[4]})`:'')):'عش ملك لآخر يوم';
 const c=context(),s=c?c[1]:'';if(s!==ctxNow){ctxNow=s;$('prompt').hidden=!c;if(c)$('prompt').innerHTML=`${s}<kbd>E</kbd>`}
 btn.run.classList.toggle('on',inp.run);btn.crouch.classList.toggle('on',inp.crouch);btn.sleep.classList.toggle('on',!!G.sleep);
 const x=$('map').getContext('2d'),R=116,sc=R/135;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,232,232);x.translate(R,R);x.rotate(cam.yaw-Math.PI);x.scale(1,1);
 const dot=(o,r,c)=>{const dx=(o.x-P.x)*sc,dz=(o.z-P.z)*sc;if(Math.hypot(dx,dz)>R+r)return;x.fillStyle=c;x.beginPath();x.arc(dx,dz,r,0,TAU);x.fill()};
 for(const l of LAKES)dot(l,l.r*1.15*sc,'#3d8fb8');for(const r of ROCKS)dot(r,9*sc,'#5d4a3a');for(const m of G.mk)dot({x:m[0],z:m[1]},4,'#ffc24a');
 for(const a of animals)if(a!=P)a.dead?dot(a,5,'#7a1a10'):dot(a,a.k=='elephant'?6:4.5,a.k=='hyena'||a.role=='rival'?'#e2331d':a.role?'#ffd36b':'#fff6e3');
 x.setTransform(1,0,0,1,R,R);x.rotate(cam.yaw-P.yaw);x.fillStyle='#24160b';x.beginPath();x.moveTo(0,-13);x.lineTo(9,10);x.lineTo(0,5);x.lineTo(-9,10);x.fill()}

/* ---------- الإدخال ---------- */
const keys={};const KM={KeyW:[0,1],ArrowUp:[0,1],KeyS:[0,-1],ArrowDown:[0,-1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
const act={atk:attack,roar,smell,sleep:sleepT,mark,crouch:()=>{inp.crouch=!inp.crouch;if(inp.crouch)inp.run=false},view:()=>{cam.fp=!cam.fp;if(P)cam.yaw=P.yaw},mute:()=>{muted=!muted;if(master)master.gain.value=muted?0:.8;$('wv').style.display=muted?'none':''},pause:()=>pause()};
const KA={Space:'atk',KeyR:'roar',KeyQ:'smell',KeyZ:'sleep',KeyT:'mark',KeyC:'crouch',KeyV:'view',KeyM:'mute',KeyP:'pause',Escape:'pause'};
const mv=()=>{if(joyOn)return;let x=0,y=0;for(const k in KM)if(keys[k]){x+=KM[k][0];y+=KM[k][1]}inp.x=x;inp.y=y};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||(mode!='play'&&mode!='pause'))return;if(e.code=='Space'&&e.target.tagName=='BUTTON'&&mode=='pause')return;audio();if(KM[e.code]){keys[e.code]=1;mv();e.preventDefault()}else if(e.code.startsWith('Shift')){inp.run=true;inp.crouch=false}else if(e.repeat){if(KA[e.code])e.preventDefault()}else if(e.code=='KeyE')use();else if(KA[e.code]){act[KA[e.code]]();e.preventDefault()}});
addEventListener('keyup',e=>{if(KM[e.code]){keys[e.code]=0;mv()}else if(e.code.startsWith('Shift'))inp.run=false});
const release=()=>{for(const k in keys)keys[k]=0;inp.x=inp.y=0;inp.run=false};addEventListener('blur',release);
let joyOn=false;const drag={};
$('c').addEventListener('pointerdown',e=>{audio();if(mode!='play')return;drag[e.pointerId]={x:e.clientX,y:e.clientY,m:0,t:performance.now()};$('c').setPointerCapture(e.pointerId)});
$('c').addEventListener('pointermove',e=>{const d=drag[e.pointerId];if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.x=e.clientX;d.y=e.clientY;d.m+=Math.abs(dx)+Math.abs(dy);cam.yaw-=dx*.0055;cam.pitch=clamp(cam.pitch+dy*.004,-.22,1.15);cam.idle=0});
for(const n of['pointerup','pointercancel'])$('c').addEventListener(n,e=>{const d=drag[e.pointerId];delete drag[e.pointerId];if(d&&n=='pointerup'&&e.pointerType=='mouse'&&d.m<6)attack()});
$('c').addEventListener('wheel',e=>{cam.dist=clamp(cam.dist*(1+e.deltaY*.001),3,13);e.preventDefault()},{passive:false});addEventListener('contextmenu',e=>e.preventDefault());
{const j=$('joy'),kn=j.firstChild,upd=e=>{const r=j.getBoundingClientRect();let x=(e.clientX-r.left-64)/46,y=(e.clientY-r.top-64)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}inp.x=x;inp.y=-y;kn.style.transform=`translate(${x*40}px,${y*40}px)`};
 j.addEventListener('pointerdown',e=>{audio();joyOn=true;j.setPointerCapture(e.pointerId);upd(e)});j.addEventListener('pointermove',e=>joyOn&&upd(e));for(const n of['pointerup','pointercancel'])j.addEventListener(n,()=>{joyOn=false;inp.x=inp.y=0;kn.style.transform=''})}
for(const k in btn)btn[k].addEventListener('pointerdown',e=>{e.preventDefault();audio();if(k=='run'){inp.run=!inp.run;if(inp.run)inp.crouch=false}else act[k]()});
$('prompt').onclick=use;$('bView').onclick=act.view;$('bMute').onclick=act.mute;$('bPause').onclick=()=>pause();
function pause(){if(mode=='play'){save();release();mode='pause';$('pause').hidden=false;$('pGo').focus();AC&&AC.suspend()}else if(mode=='pause'){mode='play';$('pause').hidden=true;$('c').focus();AC&&AC.resume()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode=='play')pause()});
const WEL=['هذي حياتك الأولى. ابقَ قريب من أمك، واشرب من البحيرة.','أنت أسد بلا زمرة. صيد، تقوّى، وخذ لك أرض.'];
$('sCub').onclick=()=>{audio();begin(fresh(.2));toast(WEL[0],6)};$('sAd').onclick=()=>{audio();begin(fresh(4.5));toast(WEL[1],6)};$('sCont').onclick=()=>{audio();const s=load();s?resume(s):begin(fresh(.2))};
$('pGo').onclick=()=>pause();$('pNew').onclick=$('eNew').onclick=()=>{AC&&AC.resume();begin(fresh(.2));toast(WEL[0],6);save()};
$('eHeir').onclick=()=>{const c=G.cubs.sort((a,b)=>b.male-a.male||b.age-a.age)[0],home=1-G.home;begin(fresh(Math.max(.2,c.age),{gen:G.gen+1,home,exiled:c.age>=3}));toast('الحين أنت الشبل. كمّل مشوار أبوك.',6);save()};

/* ---------- الحلقة ---------- */
let low=0,ratio=Math.min(devicePixelRatio||1,MOBILE?1.5:1.75);
function size(){renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}addEventListener('resize',size);size();
function step(dt){U.time.value+=dt;if(mode=='play'){life(dt);if(mode=='play')player(dt)}else if(mode=='end')move(P,dt);world(dt);parts(dt);vultures(dt);camUpd(dt);
 U.pc.value.set(P.x,P.z);U.pl.value.set(P.x,P.y,P.z);setSky(G.tod,G.rain,P.x,P.y,P.z);
 rainM.visible=G.rain>.15;if(rainM.visible){rainM.material.opacity=G.rain*.35;rainM.position.copy(camera.position);rainM.position.y-=(U.time.value*17)%6-1+3}
 if(AC){const t=AC.currentTime;AC.wind.gain.setTargetAtTime(.05+P.sp*.008,t,.3);AC.rain.gain.setTargetAtTime(G.rain*.12,t,.3);AC.cri.gain.setTargetAtTime(nightK*(1-G.rain)*.018,t,.5)}
 if(mode=='play'){hud(dt);if((saveT+=dt)>6){saveT=0;save()}}}
function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000;last=t;if(mode=='load'||mode=='pause')return;step(clamp(raw,.001,.05));renderer.render(scene,camera);
 if(raw>.03&&raw<.5){if(++low>70&&ratio>.7){ratio*=.82;size();low=0}}else if(low>0)low-=.5}
async function boot(hot){const ks=Object.keys(DEFS),b=$('load').firstChild;for(let i=0;i<ks.length;i++){buildSpec(ks[i]);b.style.width=(i+1)/ks.length*100+'%';await new Promise(r=>setTimeout(r))}
 $('load').hidden=true;requestAnimationFrame(t=>{last=t;frame(t)});if(hot&&hot.age!=null){resume(hot);return}
 G=fresh(6,{tod:.705});P=mk('lion',52,8,{role:'me'});P.leap=0;P.hitT=0;P.dying=true;dress(P,6,true);P.yaw=P.tyaw=-1.9;cam.yaw=-1.9+Math.PI+.7;for(let i=0;i<2;i++){const l=mk('lioness',P.x-3-i*2.5,P.z+3+i*2,{role:'t',st:'lie',rock:0,want:{lie:1}});dress(l,5,false)}populate();mode='title';$('starts').hidden=false;const s=load();if(s&&s.age!=null){$('sCont').hidden=false;$('sCub').classList.add('alt')}}
const hot=window.claude&&window.claude.hot;if(hot&&hot.snapshot)hot.snapshot(()=>snap()||{});
hot&&hot.ready?hot.ready(boot):boot(hot&&hot.data);
