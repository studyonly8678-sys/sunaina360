// What the phone, the map and the menus ask the game for: search, taxi, messages, own cars, photos, settings, saved games.
import{Lens}from'./lens.js';
import{SIGHTS,SERVICES,zoneAt}from'./places.js';
import{OPEN,GOV,KIND,under}from'./areas.js';
import{Car}from'./vehicle.js';
import{STATIONS}from'./audio.js';
import{$,esc,bd,km}from'./ui.js';
import{along}from'./roads.js';
export const HOME={x:6116,z:-10538.13,nx:.968,nz:-.25,name:'بيت العايلة'};
const norm=s=>String(s).replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g,' ').trim().toLowerCase();
const wait=ms=>new Promise(r=>setTimeout(r,ms)),p1={};
export function extend(g,{LS,SAVE,SET}){
  const S0=()=>({money:35,rep:0,day:1,hour:6.2,done:[],flags:{},stat:{km:0,crash:0,salam:0,help:0,rides:0},cars:[],pearls:[],seen:[],msgs:[]});
  g.zoneAt=zoneAt;g.HOME=HOME;
  g.setq=(k,v,quiet)=>{g.set[k]=v;if(k==='q')g.set.slow=0;if(k==='fx'||k==='mu'||k==='vo')g.audio.volumes();if(k==='sens')g.input.sens=v;if(k==='inv')g.input.invert=!!v;if(k==='dens'){g.crowdK=v;g.traffic.dens=v}if(k==='day')g.speedOfTime=v;if(k==='en')g.english(v);if(!quiet){LS.set(SET,g.set);if(k==='q')g.ui.toast('تتغيّر الجودة بعد ما تعيد تحميل الصفحة','gear')}};
  /** a menu opens or closes */
  g.hold=on=>{if(!g.started){g.paused=true;return}g.paused=on;g.input.on=!on&&!g.cut;if(on)g.input.release();else if(g.input.kind==='keys')g.input.grab&&g.input.grab()};
  g.full=on=>{try{const d=document,e=d.documentElement;if(d.fullscreenElement&&!on){d.exitFullscreen().catch(()=>{});return}if(!d.fullscreenElement&&e.requestFullscreen)e.requestFullscreen({navigationUI:'hide'}).then(()=>{try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch{}}).catch(()=>{if(!on)g.ui.toast('ملء الشاشة مو متاح هني')});else if(!on)g.ui.toast('ملء الشاشة مو متاح هني')}catch{}};
  // ------------------------------------------------------------------ moving across the map
  /** wait until everything around a point is built */
  g.settle=async(x,z,cb)=>{g.busy=true;g.world.tick0=1;let n=0,top=1,t=performance.now();for(;;){const left=g.world.stream(x,z,g.Q.hi?6:4);top=Math.max(top,left);if(cb)cb(1-left/top);if(!left||n++>5000||performance.now()-t>45000)break;await wait(8)}g.busy=false;g.world.snap=2;g.world.shadows.dirty=true};
  g.tele=async(x,z,h=g.player.h,o={})=>{const p=g.player;if(p.car&&!o.car)p.leave(true);await g.settle(x,z);const c=p.car;if(c){c.x=x;c.z=z;c.yaw=h;c.vx=c.vz=0;c.y=g.world.T.h(x,z)+.4;c.place(g.phys);p.drive(0)}else p.place(x,z,h);g.fx0=x;g.fz0=z;g.traffic.cars=g.traffic.cars.filter(q=>q===c||q.keep||q.owned);g.traffic.fill=true;g.peds.l=g.peds.l.filter(q=>q.keep);g.peds.fill=true;g.cam.snap(h);g.world.post.first=true;p.fallen=0};
  /** put the player beside the nearest street */
  g.kerb=(x,z)=>{const G=g.world.G,n=g.phys.nearest(x,z,400,e=>G.cls[e]>=2&&G.cls[e]<=9&&G.hot[e]<0);if(!n)return[x,z,0];const s=n.u>0?1:-1,u=s*(G.hw[n.e]+(G.side[n.e]>.5?G.side[n.e]*.5:.9));return[n.x-n.dz*u,n.z+n.dx*u,Math.atan2(n.dz,n.dx)]};
  g.fare=d=>Math.round((1+d/1000*.22)*10)/10;
  g.canTaxi=()=>!g.player.car&&g.player.state==='foot'&&!g.police.stars&&!g.story?.now?.noTaxi&&!g.player.room;
  g.taxiTo=async(x,z,fare)=>{if(!g.canTaxi())return;if(g.S.money<fare){g.ui.toast('ما عندك فلوس تكفي التاكسي','bank');return}const d=g.dist(x,z);g.money(-fare,'أجرة التاكسي');g.cut=true;g.input.on=false;g.paused=true;await g.ui.fade(1,.6);g.S.hour+=d/1000/46;if(g.S.hour>=24){g.S.hour-=24;g.S.day++;g.newDay()}const[a,b,h]=g.kerb(x,z);await g.tele(a,b,h);g.cut=false;g.paused=false;g.input.on=true;g.life&&g.life.pass(d/1000/46);await g.ui.fade(0,.6);g.ui.toast('وصلت! الحساب '+bd(fare)+' د.ب','car')};
  // ------------------------------------------------------------------ search
  let idx=null;const index=()=>{if(idx)return idx;const G=g.world.G,L=new Map();for(let e=0;e<G.count;e++){const n=G.name[e];if(n<0)continue;const o=L.get(n);if(!o||G.len[e]>o[1])L.set(n,[e,G.len[e]])}idx=[];for(const a of OPEN)idx.push({n:norm(a.ar+' '+a.en),t:a.ar,s:KIND[a.t][0]+' — '+GOV[a.g].ar,x:a.x,z:a.z,k:Math.max(2,a.r/260),w:a.t==='c'?5:3.4});for(const s of SIGHTS)idx.push({n:norm(s[1]),t:s[1],s:'معلم',x:s[2],z:s[3],w:4});for(const s of SERVICES)idx.push({n:norm(s[1]),t:s[1],s:'خدمة',x:s[2],z:s[3],w:3.5});for(const[n,[e]]of L){along(G,e,G.len[e]/2,p1);idx.push({n:norm(G.names[n]),t:G.names[n],s:zoneAt(p1.x,p1.z).n,x:p1.x,z:p1.z,w:G.cls[e]<4?2:1})}return idx};
  g.find=t=>{const q=norm(t);if(q.length<2)return[];const L=[];for(const o of index()){const i=o.n.indexOf(q);if(i<0)continue;const full=o.n===q||o.n.startsWith(q+' ')&&o.w>=3.4||o.n.replace(/^(شارع|طريق|ممر|مجمع) /,'')===q;L.push([(full?100:i===0?30:/ $/.test(o.n.slice(0,i))?20:6)+o.w*3-o.n.length*.2,o])}return L.sort((a,b)=>b[0]-a[0]).slice(0,14).map(l=>l[1])};
  // ------------------------------------------------------------------ messages of the neighbourhood group
  g.msg=(n,t,quiet)=>{const M=g.S.msgs;M.push({n,msg:t,r:quiet?1:0});if(M.length>40)M.shift();if(!quiet){g.sfx('ping',.5);g.ui.toast(`<b>${esc(n)}</b> كتب في قروب الفريج`,'chat')}};
  // ------------------------------------------------------------------ own cars
  /** remember a car the player owns */
  g.own=(c,nick,price=0)=>{c.owned=true;c.keep=true;c.nick=nick;c.rec={type:c.type,rgb:c.rgb,seed:c.seed,nick,price,fuel:c.fuel??1,hp:c.hp,x:c.x,z:c.z,yaw:c.yaw};g.S.cars.push(c.rec);return c};
  g.bring=(r,x,z,yaw)=>{let c=g.traffic.cars.find(q=>q.rec===r);if(c&&c!==g.player.car){c.x=x;c.z=z;c.yaw=yaw;c.vx=c.vz=0;c.y=g.world.T.h(x,z)+.4;c.place(g.phys);c.asleep=false}else if(!c){c=new Car(r.type,x,z,yaw,{rgb:r.rgb,seed:r.seed,dirt:.05});c.place(g.phys);c.owned=true;c.keep=true;c.nick=r.nick;c.rec=r;c.hp=r.hp??100;c.dmg=r.dmg||0;if(r.dz)c.dz=[...r.dz];if(r.burnt){c.burnt=1;c.hp=0}c.fuel=r.fuel;c.boost=1+.07*(r.tune||0);g.traffic.cars.push(c)}Object.assign(r,{x,z,yaw});return c};
  g.syncCars=()=>{for(const c of g.traffic.cars)if(c.rec){Object.assign(c.rec,{x:c.x,z:c.z,yaw:c.yaw,hp:c.hp,fuel:c.fuel,rgb:c.rgb,dmg:c.dmg||0,dz:c.dz?c.dz.map(v=>+v.toFixed(2)):0})}};
  /** a free spot next to the kerb near a point: [x,z,yaw,edge,place on it,side]. Streets with room for two cars come first */
  g.park=(x,z)=>spot(x,z,2.2)||spot(x,z,0)||[x+4,z+4,0];
  const spot=(x,z,hw)=>{const G=g.world.G;let b=null,bd=1e9;for(const e of G.near(x,z,90)){if(G.cls[e]<3||G.cls[e]>8||G.hot[e]>=0||G.len[e]<9||G.hw[e]<hw)continue;for(let s=4;s<G.len[e]-3;s+=3)for(const sd of[-1,1]){along(G,e,s,p1);const u=sd*Math.max(.9,G.hw[e]-1.05),X=p1.x-p1.dz*u,Z=p1.z+p1.dx*u,d=Math.hypot(X-x,Z-z);if(d<bd&&d>2.5&&!g.traffic.cars.some(c=>Math.hypot(c.x-X,c.z-Z)<5.4)){let ok=true;g.phys.touch(X,Z,1.1,g.world.T.h(X,Z)+.4,g.world.T.h(X,Z)+1.4,()=>{ok=false});if(ok){bd=d;let yaw=Math.atan2(p1.dz*sd,p1.dx*sd);const y=g.world.T.h(X,Z)+.9,f=a=>g.phys.ray(X,y,Z,X+Math.cos(a)*16,y,Z+Math.sin(a)*16);if(f(yaw)<.8&&f(yaw+Math.PI)>f(yaw)+.2)yaw+=Math.PI;b=[X,Z,yaw,e,s,sd]}}}}return b};
  // ------------------------------------------------------------------ camera shot kept in the phone
  g.shots=[];
  /** keep what is on the screen as a picture with a name */
  g.capture=(name,s)=>{const p=g.player;g.sfx('shutter',.9);setTimeout(()=>{const c=g.R.domElement,w=640,h=Math.round(640*c.height/c.width),k=document.createElement('canvas');k.width=w;k.height=h;g.draw(0);k.getContext('2d').drawImage(c,0,0,w,h);const u=k.toDataURL('image/jpeg',.82);g.shots.unshift({u,t:name,d:g.S.day});if(g.shots.length>12)g.shots.pop();const n=$(`<div class="shot"><img alt="" src="${u}"><b>${esc(name)}</b></div>`);g.ui.e.over.append(n);setTimeout(()=>n.classList.add('out'),2600);setTimeout(()=>n.remove(),3200);for(const m of g.mods)m.photo&&m.photo(s)},60)};
  g.add(new Lens(g));
  // ------------------------------------------------------------------ phone
  /** a burnt car: the tow truck takes it, the insurance pays all but the excess */
  const insure=async r=>{const P=g.player,e=Math.max(30,Math.round((r.price||900)*.08/5)*5),i=await g.ui.menu({title:r.nick,sub:'احترقت… الحمد لله على سلامتك',items:[{t:'كلّم التأمين',s:'السطحة تشيلها والورشة ترجعها، وعليك مبلغ التحمّل بس',p:bd(e)+' د.ب',i:'shield',off:!g.can(e)||!!P.car||!!P.room},{t:'وين واقفة؟',s:'الطريق على الخريطة',i:'pin'},{t:'بعدين',i:'x'}]});if(i===1){g.gps.set(r.x,r.z,r.nick,true);return}if(i!==0||!g.spend(e,'تحمّل التأمين'))return;const o=g.traffic.cars.find(q=>q.rec===r);if(o){if(o===g.last)g.last=null;g.traffic.remove(o)}Object.assign(r,{burnt:0,hp:100,dmg:0,dz:0,rgb:r.rgb0||r.rgb});const[x,z,h]=g.park(P.x,P.z);g.bring(r,x,z,h);g.sfx('horn',.7,1,x,z);g.ui.toast(r.nick+' رجعت يديدة، والسطحة نزّلتها يمّك','car');g.save()};
  g.phoneApp=(id,list,close)=>{const S=g.S,P=g.player;for(const m of g.mods){const r=m.app&&m.app(id,list,close);if(r)return r}
    if(id==='chat'){for(const m of S.msgs)m.r=1;return['قروب الفريج',S.msgs.length?S.msgs.map(m=>({msg:m.msg,n:m.n,me:m.me})):['القروب هادي للحين']]}
    if(id==='sights')return[`المعالم ${S.seen.length}/${SIGHTS.length}`,SIGHTS.map(s=>{const k=S.seen.includes(s[0]);return{t:s[1],s:k?s[4]:km(g.dist(s[2],s[3]))+' عنك — ما زرته للحين',i:k?'check':'pin',f:()=>{close();g.gps.set(s[2],s[3],s[1],true);g.ui.toast('الطريق على الخريطة','pin')}}})];
    if(id==='radio')return['الراديو',[...STATIONS.map((s,k)=>({t:s.n,s:s.s,i:g.audio.station===k?'check':'music',f:()=>{g.audio.tune(k);S.radio=k;close();g.ui.toast('شغّلت '+s.n,'music')}})),{t:'اسكّت الراديو',i:'x',f:()=>{g.audio.tune(-1);S.radio=-1;close()}}]];
    if(id==='cars')return['سياراتي',S.cars.length?S.cars.map(r=>({t:r.nick+(r.burnt?' — محروقة':''),s:`${km(g.dist(r.x,r.z))} عنك — بانزين ${Math.round((r.fuel??1)*100)}٪`,i:r.burnt?'flame':'car',f:()=>{close();if(r.burnt)return insure(r);g.ui.menu({title:r.nick,items:[{t:'وين واقفة؟',s:'الطريق على الخريطة',i:'pin',f:()=>g.gps.set(r.x,r.z,r.nick,true)},{t:'خل حمّود ييبها لك',s:'تكلّف ١٫٥٠٠ د.ب',i:'car',off:S.money<1.5||P.car||P.room,f:()=>{const[x,z,h]=g.park(P.x,P.z);g.money(-1.5,'توصيل السيارة');g.bring(r,x,z,h);g.sfx('horn',.7,1,x,z);g.ui.toast(r.nick+' وصلت يمّك','car')}}]})}})):['ما عندك سيارة للحين. زور بو فهد راعي معرض السيارات في سلماباد، أو أي معرض قريب منك، أو تاكسي ومشي أحسن للصحّة!']];
    if(id==='bank')return['البنك',[{t:bd(S.money)+' د.ب',s:'الرصيد',i:'bank'},{t:Math.round(S.stat.km*10)/10+' كم',s:'سقت لين الحين',i:'car'},{t:String(S.stat.salam),s:'سلّمت على الناس',i:'wave'},{t:String(S.stat.help||0),s:'فزعات',i:'heart'},{t:'المخالفات المرورية',s:g.emerg&&g.emerg.due()?'عليك '+bd(g.emerg.due())+' د.ب':'ما عليك شي',i:'shield',f:()=>list(...g.emerg.rows(list,close))}]];
    if(id==='work')return['شغل وأنشطة',[{t:'مكتب التوظيف',s:'شغل في الكرك والصالون والورشة',i:'cash',f:()=>{close();g.gps.set(4074,-8474.6,'مكتب التوظيف',true);g.ui.toast('الطريق على الخريطة','pin')}},'التاكسي والتوصيل والحداق… قريب إن شاء الله']];
    return['الديرة تيل',['ما في شي هني للحين']]};
  // ------------------------------------------------------------------ starting a day
  /** out of every room, at once */
  g.leaveAll=()=>{g.rooms&&g.rooms.clear();g.games&&g.games.stop();g.player.act=null;g.player.emote=null;g.things&&g.things.hold(null)};
  g.newDay=()=>{for(const m of g.mods)m.newDay&&m.newDay(g.S.day)};
  g.begin=async o=>{const p=g.player;g.S=S0();if(o&&o.S)Object.assign(g.S,o.S);const S=g.S;S.stat={...S0().stat,...S.stat};g.traffic.cars.length=0;g.peds.l.length=0;g.police.clear();g.ui.money(0);g.ui.rep(0);g.paused=false;p.hp=100;p.car=null;p.lock=0;p.carry=null;p.hide=false;p.room=null;g.leaveAll();g.rockets.stop();g.freeze=false;for(const m of g.mods)m.begin&&m.begin(o);let x=o?.x,z=o?.z,h=o?.h??Math.atan2(HOME.nz,HOME.nx);if(x===undefined){x=HOME.x+HOME.nx*1.8;z=HOME.z+HOME.nz*1.8}await g.tele(x,z,h);for(const r of S.cars)if(g.dist(r.x,r.z)<900)g.bring(r,r.x,r.z,r.yaw);if(S.radio!==undefined&&S.radio>=0)g.audio.tune(S.radio);for(const m of g.mods)m.began&&m.began(o)};
  // ------------------------------------------------------------------ where am I
  g.add({t:0,z:'',r:'',update(dt){if((this.t-=dt)>0)return;this.t=.5;const p=g.player,S=g.S;if(p.room){g.hush=!!p.room.hush;return}const Z=g.zone=zoneAt(p.x,p.z);const neu=!Z.sea&&g.areas&&!g.busy&&g.areas.visit(Z.a);if(Z.n!==this.z||neu){this.z=Z.n;g.ui.zoneName(Z.n,under(p.x,p.z,Z),neu)}const G=g.world.G,e=p.car?p.car.edge:p.edge,n=e>=0&&G.name[e]>=0?G.names[G.name[e]]:'';if(n&&n!==this.r){this.r=n;if(p.car)g.ui.roadName(n)}
      for(const s of SIGHTS)if(!S.seen.includes(s[0])&&Math.hypot(s[2]-p.x,s[3]-p.z)<(s[5]||95)&&!g.cut){S.seen.push(s[0]);g.ui.card(s[1],s[4]);g.rep(2);g.sfx('gps',.7);g.save();for(const m of g.mods)m.sight&&m.sight(s[0]);break}
      for(const r of S.cars){const c=g.traffic.cars.find(q=>q.rec===r),d=c?g.dist(c.x,c.z):g.dist(r.x,r.z);if(!c&&d<260)g.bring(r,r.x,r.z,r.yaw);else if(c&&d>420&&c!==p.car&&!(g.story&&g.story.s&&g.story.s.C.includes(c))){g.syncCars();g.traffic.remove(c)}}if((this.q=(this.q||0)+1)%8===0)g.syncCars()},
    blips(){return g.S.cars.filter(r=>g.player.car?.rec!==r).map(r=>({x:r.x,z:r.z,i:'car',c:'#37506b',t:r.nick,r:8}))}});
}
