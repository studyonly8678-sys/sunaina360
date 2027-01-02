// Start-up: choose a picture quality, load Bahrain, show the title, keep the frame rate steady, save and restore.
import*as THREE from'../vendor/three.module.min.js';
import{loadData}from'./world.js';
import{Game}from'./game.js';
import{Input}from'./input.js';
import{UI,$,esc,km,nameAt}from'./ui.js';
import{Audio,STATIONS}from'./audio.js';
import{Gps}from'./gps.js';
import{Police}from'./police.js';
import{SIGHTS,SERVICES,zoneAt}from'./places.js';
import{extend}from'./desk.js';
import{Rooms}from'./rooms.js';
import{Things}from'./things.js';
import{Games}from'./games.js';
import{Life}from'./life.js';
import{trade}from'./trade.js';
import{Story}from'./script.js';
import{spots}from'./spots.js';
import{family}from'./family.js';
import{missions}from'./missions.js';
import{Deep}from'./deep.js';
import{wife}from'./wife.js';
import{fishing}from'./fishing.js';
import{jobs}from'./jobs.js';
import{pearls}from'./pearls.js';
import{side}from'./side.js';
import{guide}from'./guide.js';
import{book}from'./areas.js';
import{Harm}from'./harm.js';import{Fight}from'./fight.js';
import{Emergency}from'./emerg.js';
import{Scenes}from'./scenes.js';
import{english}from'./en.js';
import{publicRooms}from'./public.js';
import{Owner}from'./owner.js';
import{cases}from'./cases.js';
import{Weather}from'./weather.js';
import{border}from'./border.js';
import{Voice}from'./voice.js';

const LS={get(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const SAVE='deera-save',SET='deera-set';
/** what each quality step draws */
const QL={
  low:{tex:1024,aniso:2,shadow:1024,near:120,base:1300,fac:256,hi:false,tall:50,cars:16,peds:18,post:0,msaa:0,det:256,env:0,sn:3,px:1.2},
  mid:{tex:1024,aniso:4,shadow:1536,near:160,base:1900,fac:256,hi:true,tall:40,cars:26,peds:30,post:1,msaa:4,det:512,env:64,sn:5,px:1.6},
  high:{tex:2048,aniso:8,shadow:2048,near:250,base:3000,fac:512,hi:true,tall:30,cars:45,peds:52,post:2,msaa:4,det:1024,env:128,sn:8,px:2}};
const TIPS=['كل شارع تشوفه هني موجود في الواقع وبمكانه الصح.','سلّم على الناس بزر «السلام عليكم»… السمعة الطيّبة تفتح لك أبواب.','إذا ضيّعت، افتح الخريطة ودوّر على شارع بيتكم.','وقّف جدّام البرّادة ودق الهرن، والصبي ييب لك الكرك لين السيارة.','وقت الصلاة المسجد مفتوح لك: توضّأ وصفّ ويّا الناس.','الغوّاص الزين يصعد قبل ما يخلص نفسه.','البر حلو في الشتا، بس لا تدخل الرمل بسيارة صغيرة.','الحداق يبي صبر: الصبح بدري والمغرب أحسن وقت.','لا تسوق مخالف… عندنا دوريات وكاميرات!'];

const q=new URLSearchParams(location.search),boot=document.getElementById('boot'),cv=document.getElementById('view');
const bar=boot.querySelector('.line b'),dhow=boot.querySelector('.line svg'),tip=boot.querySelector('.tip');
let lastP=0;const step=(p,t)=>{p=Math.max(lastP,Math.min(1,p));lastP=p;bar.style.width=dhow.style.right=(p*100).toFixed(1)+'%';if(t)tip.textContent=t};
const set=Object.assign({q:'auto',fx:.9,mu:.6,sens:1,inv:0,dens:1,day:1},LS.get(SET)||{});

function pickQuality(R){if(QL[q.get('q')])return q.get('q');if(set.q!=='auto')return set.q;const gl=R.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info'),n=String(e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''),touch=matchMedia('(pointer:coarse)').matches,mem=navigator.deviceMemory||(touch?4:8),cpu=navigator.hardwareConcurrency||4;
  if(/swiftshader|llvmpipe|software/i.test(n))return'low';if(touch)return mem>=6&&cpu>=8||/apple (gpu|a1[4-9]|m\d)/i.test(n)&&cpu>=4||/adreno.*\b(7[2-9]\d|8\d\d)/i.test(n)?'mid':'low';if(set.slow)return'mid';return/intel.*(hd|uhd) graphics|mali|adreno|powervr/i.test(n)||mem<6?'mid':'high'}

/** keeps the frame rate by drawing fewer pixels when the machine is behind */
class Pace{constructor(g,px){this.g=g;this.max=px;this.k=1;this.s=0;this.n=0;this.good=0;this.cap=1;this.low=0;this.fps=60}
  size(){const g=this.g,w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,this.max);g.R.setPixelRatio(d);g.R.setSize(w,h,false);g.resize(w,h,this.k)}
  tick(ms){if(ms>250||ms<=0)return;this.s+=ms;if(++this.n<45)return;const a=this.s/this.n;this.s=this.n=0;this.fps=1000/a;let k=this.k;
    if(a>23){k=Math.max(.5,k*(a>33?.84:.92));this.cap=Math.min(this.cap,this.k*.985);this.good=0;if(k<=.5&&a>38)this.low++;else this.low=0}
    else if(a<18.2){if(++this.good>5&&k<this.cap){k=Math.min(this.cap,k*1.05);this.good=2}}else this.good=0;
    if(Math.abs(k-this.k)>.004){this.k=k;this.g.resize(innerWidth,innerHeight,k)}
    if(this.low>4&&!this.told){this.told=1;const Q=this.g.Q;Q.cars=Math.min(Q.cars,14);Q.peds=Math.min(Q.peds,10);this.g.traffic.max=Q.cars;this.g.peds.max=Q.peds;Q.near=Math.min(Q.near,130);Q.base=Math.min(Q.base,1300);if(set.q==='auto'){set.slow=1;LS.set(SET,set)}this.g.ui.toast('خفّفنا الزحمة عشان اللعبة تمشي بسلاسة')}}}

async function main(state){
  const fonts=['400 20px Lalezar','700 20px Tajawal','500 20px Tajawal','900 20px Tajawal','700 20px Aref','400 20px Rakkas'].map(f=>document.fonts.load(f,'سلام').catch(()=>{})).concat(['400 20px Lalezar','500 20px Tajawal','700 20px Tajawal','900 20px Tajawal','800 20px Montserrat','600 20px Oswald','600 20px Josefin','700 20px Playfair','400 20px Pacifico'].map(f=>document.fonts.load(f,'Abc').catch(()=>{})));
  let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',stencil:false})}catch(e){return fail('جهازك أو متصفحك ما يشغّل الرسم الثلاثي الأبعاد (WebGL 2). جرّب متصفح ثاني محدّث.')}
  R.outputColorSpace=THREE.LinearSRGBColorSpace;const qn=pickQuality(R),Q={...QL[qn]};for(const k of['cars','peds','near','base'])if(q.has(k))Q[k]=+q.get(k);Q.name=qn;if(Q.post===0){R.dispose();R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',stencil:false});R.outputColorSpace=THREE.LinearSRGBColorSpace}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('توقّف كرت الشاشة. أعد تحميل الصفحة ونكمّل من آخر حفظ.')});
  let ti=0;tip.textContent=TIPS[Math.floor(Math.random()*TIPS.length)];const tt=setInterval(()=>{tip.textContent=TIPS[(ti+=1+Math.floor(Math.random()*3))%TIPS.length]},4200);
  await Promise.race([Promise.all(fonts),new Promise(r=>setTimeout(r,3500))]);
  const data=await loadData(Q,p=>step(p*.5));const g=window.g=new Game(R,Q,new Input(cv));g.set=set;g.audio=new Audio(set);g.voice=new Voice(g,set);g.ui=new UI(g,document.getElementById('ui'));g.gps=new Gps(g);g.world.fail=e=>console.error(e);
  await g.load(data,p=>step(.5+p*.42));const pace=g.pc=new Pace(g,Q.px);pace.size();g.add(new Police(g));g.add(new Harm(g));g.add(new Fight(g));g.add(new Emergency(g));new Weather(g);new Scenes(g);g.english=english;if(g.set.en)english(1);extend(g,{LS,SAVE,SET,save,TIPS});new Things(g);g.add(border(g));new Games(g);g.add(new Deep(g));g.world.deep=g.deep;const rm=new Rooms(g);/* at a door the story comes first */const tale=()=>{const s=g.story&&g.story.s;return s&&!rm.cur?s:null};g.add({update:dt=>rm.update(dt),prompt:()=>{const s=tale(),q=s&&s.pr&&s.pr();return q&&q.length||s&&s.noRoom?null:rm.prompt()},use:()=>{const s=tale();if(s&&s.onUse&&s.onUse())return true;if(s&&s.noRoom&&rm.near&&!g.player.car&&g.player.state==='foot'){g.ui.toast(s.noRoom,'people');return true}return rm.use()}});g.add(new Life(g));trade(g);g.add(new Story(g));spots(g);family(g);wife(g);missions(g);fishing(g);jobs(g);pearls(g);side(g);new Owner(g);cases(g);publicRooms(g);guide(g);book(g,{km,esc});rm.ready();g.ui.ready();
  for(const k of['sens','inv','dens','day'])g.setq(k,set[k],1);
  // ---------------------------------------------------------------- saving
  function save(why){if(!g.started||g.story?.busy&&!g.story.now.job)return false;const p=g.player,o={v:1,S:g.S,x:p.room?p.room.sx:p.x,z:p.room?p.room.sz:p.z,h:p.h,at:Date.now()};if(g.life)g.life.save(o);LS.set(SAVE,o);if(why)g.ui.toast('انحفظ لعبك','check');return true}
  g.save=save;addEventListener('visibilitychange',()=>{if(document.hidden){save();g.audio.suspend(true);if(g.started&&!g.paused&&!g.cut&&!g.ui.open)g.ui.pause()}else g.audio.suspend(false)});addEventListener('pagehide',()=>save());
  addEventListener('resize',()=>{pace.size();g.ui.resize()});g.input.onUnlock=()=>{if(g.started&&!g.ui.open&&!g.cut&&!g.paused)g.ui.pause()};g.input.blocked=()=>!g.started||!!g.ui.open;
  // ---------------------------------------------------------------- title
  g.toTitle=async()=>{save();await g.ui.fade(1,.4);g.started=false;g.leaveAll&&g.leaveAll();await title();g.ui.fade(0,.8)};
  async function title(){g.started=false;g.paused=true;g.input.release();g.ui.close(true);g.ui.goal('');g.gps.clear();document.getElementById('ui').classList.add('cine0');const A=[6060,-10330];g.player.place(...A,2.6);g.player.hide=true;g.S.hour=g.S.hour;g.world.setHour(17.25);g.lastH=undefined;g.cam.cut({x:6240,y:86,z:-10260,tx:4300,ty:18,tz:-9500,fov:38,move:[-2.2,-.25,-1.1]});await g.settle(A[0],A[1],lastP<1?p=>step(.92+p*.08):null);
    const S=LS.get(SAVE),ui=document.getElementById('ui');ui.querySelector('.title')?.remove();const el=$(`<div class="title"><h1 class="gb" lang="en" dir="ltr"><span>GTA</span><span>BAHRAIN</span></h1><div class="wd">ولد الديرة</div><div class="tag">حياة كاملة في البحرين</div><nav></nav><div class="foot">الشوارع والمباني والمحلات من خرايط البحرين الحقيقية، والقصة والشخصيات من الخيال. أصحاب المحلات ما لهم علاقة باللعبة.<br>© مساهمو OpenStreetMap · Overture · GlobalBuildingAtlas · Copernicus Sentinel-2 — التفاصيل في «المصادر والحقوق»</div></div>`),nav=el.querySelector('nav');
    const go=(t,f,s)=>{const b=$(`<button type="button">${t}${s?`<small style="display:block;font:500 .95rem Tajawal">${s}</small>`:''}</button>`);b.onclick=()=>{g.audio.start();g.sfx('click',.6);f()};nav.append(b)};
    if(S&&S.S)go('كمّل يومك',()=>start(S),`يوم ${S.S.day} — ${esc(zoneAt(S.x,S.z).n)} — ${Math.floor(S.S.money)} د.ب`);go(S?'ابدأ من يديد':'ابدأ اللعب',async()=>{if(S&&!await g.ui.ask('تبدأ من يديد؟','بينمسح حفظك القديم كله'))return;start(null)});go('الإعدادات',()=>g.ui.settings());go('مفاتيح اللعب',()=>g.ui.help());go('المصادر والحقوق',()=>g.ui.credits());
    ui.append(el);g.titleEl=el}
  async function start(S){if(g.starting)return;g.starting=true;g.audio.start();if(g.input.touch&&q.get('full')!=='0')g.full(1);await g.ui.fade(1,.5);g.titleEl?.remove();document.getElementById('ui').classList.remove('cine0');g.cam.cut(null);g.player.hide=false;g.lastH=undefined;await g.begin(S);g.started=true;g.voice.warm();g.starting=false;g.hold(false);g.ui.resize();g.ui.touchState();g.ui.fade(0,.9)}
  g.start=start;
  // ---------------------------------------------------------------- the frame
  let last=0,auto=0;const loop=t=>{requestAnimationFrame(loop);const ms=t-last;last=t;if(document.hidden||g.lost)return;const dt=Math.min(.05,Math.max(.001,ms/1000));try{g.ui.frame(dt);g.frame(dt)}catch(e){if(!g.erred||performance.now()-g.erred>4000){g.erred=performance.now();console.error(e)}g.input.end()}if(!g.busy&&(g.started||g.titleEl))pace.tick(ms);if(g.started&&!g.paused&&(auto+=dt)>25){auto=0;save()}};
  await title();clearInterval(tt);step(1);requestAnimationFrame(loop);g.audio.bank.load('./').catch(e=>console.warn('sound',e.message||e)).then(()=>g.voice.load('./')).then(()=>{if(g.started)g.voice.warm()}).catch(e=>console.warn('voice',e.message||e));boot.style.opacity=0;setTimeout(()=>boot.remove(),900);window.READY=1;if(state&&state.S)start(state);
  window.claude?.hot?.snapshot?.(()=>{if(!g.started)return null;save();return LS.get(SAVE)})
}
function fail(t){boot.style.opacity=1;if(!boot.isConnected)document.body.append(boot);boot.querySelector('.load').innerHTML=`<div class="err">${t}</div>`;window.g&&(window.g.lost=true)}
const run=s=>main(s).catch(e=>{console.error(e);window.ERR=String(e.stack||e);fail('ما قدرنا نحمّل اللعبة. تأكّد من الإنترنت وأعد تحميل الصفحة.<br><small>'+esc(e.message||e)+'</small>')});
const hot=window.claude&&window.claude.hot;hot&&hot.ready?hot.ready(run):run(hot&&hot.data||null);
