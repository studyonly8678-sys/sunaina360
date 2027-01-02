// Everyday life: hunger, thirst and rest, what is in the bag, what he wears, prayer times, sleep, petrol, the hospital and the traffic office.
import{looks}from'./people.js';
import{clamp,wrap}from'./camera.js';
import{bd,km,esc,svg,$}from'./ui.js';
import{ar}from'./games.js';
import{DS}from'./kinds.js';
import*as F from'./furni.js';
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
/** n name, p price, i icon, e food, d drink, r rest, h health, k grooming, g worth as a gift, f plate picture, c kind of cup */
export const ITEMS={
  water:{n:'ماي',p:.1,i:'drop',d:.36,c:'bottle',s:26},cola:{n:'كولا',p:.2,i:'cup',d:.28,c:'can',s:27},juice:{n:'عصير برتقال',p:.3,i:'cup',d:.32,e:.03,c:'glass',col:'#f08a1e',s:28},laban:{n:'لبن',p:.25,i:'cup',d:.32,e:.06,c:'glass',col:'#f8f6ee',s:29},milk:{n:'حليب',p:.55,i:'cup',d:.3,e:.10,c:'glass',col:'#fbfaf4',s:32},
  rice:{n:'كيس رز',p:2.2,i:'bag',cook:1},tuna:{n:'تونة',p:.6,i:'food',cook:1},eggs:{n:'طبق بيض',p:1.3,i:'food',cook:1},tea:{n:'شاي',p:.9,i:'cup',cook:1},spice:{n:'بهارات مشكّلة',p:.8,i:'food',cook:1},
  dates:{n:'تمر خلاص',p:1.2,i:'food',e:.24,g:3,f:9},bread:{n:'خبز',p:.2,i:'bread',e:.2,f:14},chips:{n:'بطاطس',p:.15,i:'food',e:.1},biscuit:{n:'بسكوت',p:.2,i:'food',e:.12},nuts:{n:'مكسّرات',p:.8,i:'food',e:.18},choc:{n:'كاكاو',p:.25,i:'food',e:.12,g:1},
  soap:{n:'صابون',p:.4,i:'drop'},paste:{n:'معجون ومسواك',p:.9,i:'drop',k:.08},tissue:{n:'كلينكس',p:.3,i:'bag'},
  karak:{n:'كرك',p:.1,i:'cup',d:.16,r:.05,c:'glass',col:'#b5672c'},karakz:{n:'كرك زعفران',p:.2,i:'cup',d:.16,r:.07,c:'glass',col:'#c98a2c'},chapati:{n:'چباتي جبن',p:.3,i:'bread',e:.24,f:7},chapegg:{n:'چباتي بيض',p:.35,i:'bread',e:.3,f:7},nekhi:{n:'نخي',p:.4,i:'food',e:.3,f:6},balaleet:{n:'بلاليط',p:.6,i:'food',e:.42,f:5},sambosa:{n:'سمبوسة',p:.1,i:'food',e:.1,f:13},
  majd:{n:'مچبوس دياي',p:1.8,i:'food',e:.8,f:0},majl:{n:'مچبوس لحم',p:2.5,i:'food',e:.9,f:0},majr:{n:'مچبوس ربيان',p:2.8,i:'food',e:.85,f:1},safi:{n:'صافي مقلي',p:2.6,i:'food',e:.75,f:2},salad:{n:'سلطة',p:.8,i:'food',e:.2,f:3},fruit:{n:'صحن فواكه',p:1,i:'food',e:.22,d:.1,f:10},laim:{n:'ليمون ونعناع',p:.7,i:'cup',d:.36,c:'glass',col:'#b9d35a'},
  gahwa:{n:'قهوة عربية',p:1,i:'cup',d:.1,r:.12,c:'finjan'},latte:{n:'لاتيه',p:1.6,i:'cup',d:.14,r:.16,c:'mug',col:'#c89a6a'},cortado:{n:'كورتادو',p:1.5,i:'cup',d:.1,r:.18,c:'mug',col:'#a06a3c'},teamilk:{n:'شاي حليب',p:.8,i:'cup',d:.16,r:.08,c:'mug',col:'#c08a54'},cake:{n:'كيكة تمر',p:1.8,i:'food',e:.26,f:13},cookie:{n:'كوكيز',p:.9,i:'food',e:.16,f:13},
  shawd:{n:'شاورما دياي',p:.4,i:'food',e:.34,f:4},shawl:{n:'شاورما لحم',p:.5,i:'food',e:.38,f:4},falafel:{n:'فلافل',p:.3,i:'food',e:.28,f:4},
  tannoor:{n:'خبز تنّور',p:.1,i:'bread',e:.2,f:14},mahyawa:{n:'خبز مهياوة',p:.3,i:'bread',e:.3,f:7},cheeseb:{n:'خبز بالجبن',p:.3,i:'bread',e:.3,f:7},
  panadol:{n:'مسكّن',p:.6,i:'heart',h:30},plaster:{n:'لصقات جروح',p:.8,i:'heart',h:18},vit:{n:'فيتامينات',p:3.5,i:'heart',h:12,r:.2},
  halwa:{n:'حلوى بالزعفران',p:1.8,i:'gift',e:.25,g:7,f:8},halwag:{n:'صحن حلوى فاخر',p:6,i:'gift',g:16,f:8},rahash:{n:'رهش',p:1.2,i:'food',e:.2,g:3,f:13},
  ear:{n:'سماعات',p:8,i:'music',keep:1},charger:{n:'شاحن سيارة',p:2,i:'phone'},cover:{n:'كفر جوال',p:1.5,i:'phone',g:2},phone2:{n:'جوال يديد',p:120,i:'phone',g:40},
  notebook:{n:'دفتر وأقلام',p:.6,i:'book',g:1},novel:{n:'رواية',p:3,i:'book',g:6},cookbook:{n:'كتاب طبخ بحريني',p:4.5,i:'book',g:9},colors:{n:'ألوان',p:1.5,i:'book',g:3},card:{n:'كرت معايدة',p:.3,i:'gift',g:3},
  bukhoor:{n:'بخور',p:2.5,i:'gift',k:.25,g:8},oud:{n:'دهن عود',p:18,i:'gift',k:.5,g:24},mabkhar:{n:'مبخرة',p:4,i:'gift',g:10},saffron:{n:'زعفران',p:3,i:'food',g:7},perfume:{n:'عطر',p:6,i:'gift',k:.35,g:14},
  ringg:{n:'دبلة ذهب',p:95,i:'ring',g:60},chain:{n:'سلسلة ذهب',p:140,i:'pearl',g:75},goldset:{n:'طقم ذهب',p:680,i:'pearl',g:140},
  abaya:{n:'عباية',p:22,i:'shirt',g:26},abayag:{n:'عباية مطرّزة',p:48,i:'shirt',g:42},shaila:{n:'شيلة',p:7,i:'shirt',g:11},
  toycar:{n:'سيارة لعبة',p:2,i:'car',g:4},doll:{n:'دمية',p:3.5,i:'gift',g:5},ball:{n:'كورة',p:1.5,i:'gift',g:4},
  ext:{n:'طفّاية حريق',p:6,i:'flame'},rod:{n:'خيط وسنّارة',p:9,i:'fish',keep:1},bait:{n:'ييم (طعم)',p:.5,i:'fish'},petrol:{n:'دبّة بانزين',p:2,i:'gas'},pearl:{n:'لولوة طبيعية',p:25,i:'pearl',g:22},shrimp:{n:'ربيان طازج',p:3.5,i:'fish',cook:1},flowers:{n:'ورد',p:3,i:'gift',g:10},bouq:{n:'باقة ورد كبيرة',p:9,i:'gift',g:20},
  mango:{n:'عصير مانجو',p:.7,i:'cup',d:.34,e:.05,c:'glass',col:'#f2a81e'},avo:{n:'أفوكادو بالعسل',p:.9,i:'cup',d:.28,e:.14,c:'glass',col:'#a9c46a'},cock:{n:'كوكتيل فواكه',p:.8,i:'cup',d:.34,e:.05,c:'glass',col:'#e8746a'},icec:{n:'آيسكريم',p:.5,i:'food',e:.14,d:.06,ice:1},
  apple:{n:'تفاح وبرتقال',p:.6,i:'food',e:.16,d:.06},veg:{n:'خضرة مشكّلة',p:.7,i:'food',cook:1},lamb:{n:'لحم غنم',p:3.9,i:'food',cook:1},chick:{n:'دياية طازجة',p:1.6,i:'food',cook:1},mince:{n:'لحم مفروم',p:2.2,i:'food',cook:1},pbar:{n:'بار بروتين',p:.9,i:'food',e:.2},
  // kitchens of the world: what the real restaurants cook
  burger:{n:'برجر لحم',p:1.6,i:'food',e:.6,f:16},burgerd:{n:'برجر دياي',p:1.4,i:'food',e:.55,f:16},fries:{n:'بطاط مقلي',p:.6,i:'food',e:.24,f:17},brost:{n:'بروستد ٤ قطع',p:2.2,i:'food',e:.8,f:18},nugg:{n:'ناغتس',p:1.2,i:'food',e:.4,f:18},pizza:{n:'بيتزا مارغريتا',p:2.4,i:'food',e:.72,f:19},pizzav:{n:'بيتزا خضار',p:2.6,i:'food',e:.74,f:19},pasta:{n:'باستا',p:2.5,i:'food',e:.68,f:20},garlic:{n:'خبز بالثوم',p:.9,i:'bread',e:.24,f:7},
  tikka:{n:'تكة دياي',p:1.6,i:'food',e:.58,f:21},kabab:{n:'كباب',p:1.5,i:'food',e:.58,f:21},mixg:{n:'مشاوي مشكّلة',p:3.5,i:'food',e:.95,f:21},hummus:{n:'حمّص',p:.7,i:'food',e:.28,f:31},kabda:{n:'كبدة',p:1.2,i:'food',e:.5,f:22},chelo:{n:'چلو كباب',p:2.6,i:'food',e:.88,f:25},
  biry:{n:'برياني دياي',p:1.4,i:'food',e:.8,f:0},biryl:{n:'برياني لحم',p:1.9,i:'food',e:.88,f:0},butter:{n:'بتر چكن',p:1.8,i:'food',e:.58,f:22},dal:{n:'دال',p:.6,i:'food',e:.34,f:22},dosa:{n:'دوسا',p:.7,i:'food',e:.44,f:23},parat:{n:'باراتا',p:.2,i:'bread',e:.2,f:7},naan:{n:'خبز نان',p:.2,i:'bread',e:.2,f:7},thali:{n:'ثالي',p:1.5,i:'food',e:.78,f:25},lassi:{n:'لسّي',p:.6,i:'cup',d:.3,e:.05,c:'glass',col:'#f3efe0'},karahi:{n:'كراهي دياي',p:2,i:'food',e:.68,f:22},nihari:{n:'نهاري',p:1.6,i:'food',e:.62,f:22},
  momo:{n:'مومو',p:1.2,i:'food',e:.5,f:24},dalb:{n:'دال بهات',p:1.5,i:'food',e:.78,f:25},noodle:{n:'نودلز',p:1.5,i:'food',e:.62,f:20},friedr:{n:'رز مقلي',p:1.4,i:'food',e:.62,f:1},roll:{n:'سبرنق رول',p:.9,i:'food',e:.3,f:26},sushi:{n:'سوشي ٨ قطع',p:3.8,i:'food',e:.6,f:27},tempura:{n:'تمبورا ربيان',p:2.9,i:'food',e:.5,f:29},soup:{n:'شوربة',p:.9,i:'food',e:.26,d:.08,f:28},adobo:{n:'أدوبو دياي',p:1.6,i:'food',e:.64,f:22},pancit:{n:'بانسيت',p:1.4,i:'food',e:.6,f:20},
  hamf:{n:'هامور مقلي',p:3.6,i:'food',e:.85,f:2},shrf:{n:'ربيان مقلي',p:3.4,i:'food',e:.74,f:29},koshari:{n:'كشري',p:1,i:'food',e:.72,f:30},foul:{n:'فول',p:.5,i:'food',e:.4,f:22},mandi:{n:'مندي دياي',p:2.2,i:'food',e:.86,f:0},mandil:{n:'مندي لحم',p:3.2,i:'food',e:.95,f:0},club:{n:'كلوب ساندويتش',p:1.5,i:'food',e:.5,f:17},donut:{n:'دونات',p:.6,i:'food',e:.2,f:13},cinn:{n:'سينامون رول',p:1.1,i:'food',e:.28,f:13},
  kit:{n:'عدّة تصليح السيارة',p:9,i:'wrench',do:'صلّح السيارة'},shades:{n:'نظارة شمسية',p:12,i:'star',keep:1,g:9,do:'البسها أو شيلها'},reading:{n:'نظارة قراية',p:18,i:'book',g:14},
  // delivered to his room at home
  tvs:{n:'شاشة ٥٥ بوصة',p:95,i:'play',home:1},sofan:{n:'كنبة مفردة',p:48,i:'home',home:1},rugn:{n:'زولية',p:22,i:'home',home:1},lampf:{n:'أبجورة طويلة',p:14,i:'lamp',home:1},matt:{n:'مرتبة طبية',p:60,i:'bed',home:1},artp:{n:'لوحة حق اليدار',p:12,i:'cam',home:1},plantp:{n:'زرع داخلي',p:6,i:'tree',home:1},dumb:{n:'دنابل للبيت',p:16,i:'gym',home:1}};
export const FISH={hamour:{n:'هامور',p:4.2,m:[1,5],h:1.35,f:2,e:.8},kanad:{n:'كنعد',p:3.2,m:[1.5,6],h:1.4,e:.8},safi:{n:'صافي',p:3.4,m:[.2,.6],h:.75,e:.6},shari:{n:'شعري',p:1.8,m:[.4,1.4],h:.85,e:.6},maid:{n:'ميد',p:1,m:[.15,.4],h:.55,e:.4},rabeeb:{n:'ربيب',p:1.5,m:[1,4],h:1.25,e:.7},subaiti:{n:'سبيطي',p:4,m:[.8,3],h:1.2,e:.8},gubgub:{n:'قبقب',p:2.4,m:[.2,.5],h:.7,e:.5}};
export const PRAY=[['الفجر',4.75],['الظهر',11.75],['العصر',15.1],['المغرب',18],['العشاء',19.5]];
/** clothes: what kind of person it makes, its colours, its name */
const CL0=[{k:'thobe',a:'#fbfaf6',b:'#ffffff',n:'ثوب أبيض وغترة بيضا'},{k:'casual',a:'#3a5474',b:'#2f3336',n:'تيشيرت وبنطلون'}];
/** beards of the picture sheet */
export const BEARD=[[0,'لحية خفيفة مرتّبة'],[2,'لحية كاملة'],[1,'شارب بس'],[4,'لحية يومين'],[5,'حليق']];
export function cupArt(k,it){if(it.c==='finjan')return F.finjan(k,0,0,0);if(it.c==='mug'){k.mt('gloss').col('#fbfaf5').lathe(0,0,0,[[.028,0],[.034,.01],[.036,.085],[.033,.085],[.030,.02]],{n:14});k.mt('gloss').col(it.col).disc(0,.078,0,.033,{n:14});return}if(it.c==='bottle'||it.c==='can'){F.item(k,it.s,0,0,0,.065,it.c==='can'?.125:.22,.065);return}F.glassCup(k,0,0,0,it.col||'#b5622a',.9)}
/** sunglasses, drawn around the bridge of the nose, looking along +z */
const specs=k=>{k.mt([.03,0,.12,0,255]).col('#0b0c0e');for(const s of[-1,1]){k.at(s*.033,-.006,0,0,()=>k.ball(0,0,0,.029,.022,.006,{n:14,m:7}),0,s*.06);k.mt('gloss').col('#101114').tube([[s*.060,.006,-.002],[s*.071,.006,-.030],[s*.075,-.002,-.105]],.0026,{n:4});k.mt([.03,0,.12,0,255]).col('#0b0c0e')}k.mt('gloss').col('#101114').tube([[-.012,.004,.004],[0,.008,.006],[.012,.004,.004]],.0028,{n:4})};
export const art=id=>k=>{const it=ITEMS[id];if(it.ice){k.mt('matte').col('#c98d4a').lathe(0,-.05,0,[[.004,0],[.026,.10],[.029,.105]],{n:14});k.mt('matte').col('#f6ead2').ball(0,.072,0,.031,.030,.031,{n:14,m:9});k.col('#e88aa8').ball(.004,.108,0,.025,.024,.025,{n:13,m:8});return}if(it.c)cupArt(k,it);else if(it.f!==undefined)F.dish(k,it.f,0,0,0,it.e>.6?.165:.12);else F.item(k,9,0,0,0,.09,.12,.06)};
export class Life{
  constructor(g){this.g=g;g.life=this;this.t=0;this.warn={};this.gas=null}
  get S(){return this.g.S}
  now(){return this.S.day*24+this.S.hour}
  // ------------------------------------------------------------------ keeping
  begin(){const S=this.S;S.need=Object.assign({eat:.8,drink:.8,rest:1},S.need);S.bag=S.bag||{};S.fish=S.fish||[];S.furn=S.furn||[];S.fit=S.fit??18;S.kash=S.kash??.45;S.clothes=S.clothes||CL0.map(c=>({...c}));S.wear=S.wear??0;S.face=S.face??0;S.bank=S.bank||{bal:0};S.pray=S.pray||{d:S.day,n:[]};S.orders=S.orders||[];S.own=S.own||[];S.calm=S.calm||0;S.inbox=S.inbox||[];this.warn={};this.lp=null;this.g.things.begin();this.dress();this.ring(1)}
  save(o){const r=this.g.player.room;if(r&&r.def.key)o.room=r.def.key}
  dress(){const S=this.S,c=S.clothes[S.wear]||S.clothes[0],p=this.g.player;p.look=looks(c.k,.13,{a:c.a,b:c.b,skin:1,face:S.face,scale:1})}
  wear(i){this.S.wear=i;this.dress();this.g.sfx('cloth',.8)}
  addCloth(c){const S=this.S;S.clothes.push(c);return S.clothes.length-1}
  has(id,n=1){return(this.S.bag[id]||0)>=n}
  give(id,n=1,quiet){const b=this.S.bag;b[id]=(b[id]||0)+n;if(b[id]<=0)delete b[id];if(!quiet&&n>0)this.g.ui.toast((n>1?ar(n)+' × ':'')+ITEMS[id].n+' في الشنطة','bag')}
  need(e=0,d=0,r=0){const n=this.S.need;n.eat=clamp(n.eat+e,0,1);n.drink=clamp(n.drink+d,0,1);n.rest=clamp(n.rest+r,0,1);this.ring()}
  gain(it,k=1){this.need((it.e||0)*k,(it.d||0)*k,(it.r||0)*k);if(it.h)this.g.player.hp=Math.min(100,this.g.player.hp+it.h*k);if(it.k)this.S.kash=Math.min(1,this.S.kash+it.k*k)}
  /** hours that pass without being played */
  pass(h,o={}){this.need(-h*(o.sleep?.022:.045),-h*(o.sleep?.03:.06),o.sleep?h*.14:-h*.04);this.S.kash=Math.max(.05,this.S.kash-h*.025)}
  clock(h,o){const S=this.S;S.hour+=h;while(S.hour>=24){S.hour-=24;S.day++;this.g.newDay()}this.g.lastH=undefined;this.pass(h,o)}
  // ------------------------------------------------------------------ the three small rings
  ring(all){const e=this.el||(this.el=(()=>{const n=$(`<div class="needs">${[['eat','food'],['drink','drop'],['rest','moon']].map(([k,i])=>`<i data-k="${k}">${svg(i)}</i>`).join('')}</div>`);this.g.ui.e.tr.append(n);return n})()),n=this.S.need;for(const q of e.children){const v=n[q.dataset.k];q.style.setProperty('--v',(v*100).toFixed(0)+'%');q.classList.toggle('low',v<.18)}}
  // ------------------------------------------------------------------ every frame
  update(dt){const g=this.g,S=g.S,p=g.player,n=S.need;if(!n)return;g.games.update(dt);if((this.sht=(this.sht||0)-dt)<0){this.sht=.4;if(S.shade||this.sh)this.wearShades()}const h=dt*g.speedOfTime/120*(g.freeze?0:1),run=!p.car&&p.speed>5?2.2:1;p.fitk=1.25-S.fit*.0085;if(run>1&&!p.room&&S.fit<45)S.fit+=dt*.004;n.eat=Math.max(0,n.eat-h*.055*(run>1?1.4:1));n.drink=Math.max(0,n.drink-h*.08*run*(g.wx&&g.wx.temp>37&&!p.room&&!p.car?1.6:1));n.rest=Math.max(0,n.rest-h*.045);S.kash=Math.max(.05,S.kash-h*.02*run);
    if(n.drink<.06||n.eat<.04)p.stam=Math.min(p.stam,.45);this.fuel(dt);if((this.t-=dt)>0)return;this.t=.5;this.ring();
    if(!g.cut&&!p.act){const w=(k,t,v,i)=>{if(n[k]<v&&!(this.warn[k]>this.now())){this.warn[k]=this.now()+1.6;g.ui.toast(t,i)}else if(n[k]>v+.2)this.warn[k]=0};w('eat','بطنك تصوصو من اليوع… كل لك شي',.16,'food');w('drink','ريجك ناشف، اشرب ماي',.16,'drop');w('rest','تعبان ونعسان… ارجع البيت ونام',.12,'moon')}
    this.prayer();this.orders()}
  // ------------------------------------------------------------------ prayer times
  /** the prayer whose time it is now: [index, hours since it began] */
  prayNow(){const h=this.S.hour;let k=-1;for(let i=0;i<5;i++)if(h>=PRAY[i][1])k=i;if(k<0)return null;const end=k===0?6:k<4?PRAY[k+1][1]:24;return h<end?[k,h-PRAY[k][1]]:null}
  prayed(k){const P=this.S.pray;if(P.d!==this.S.day){P.d=this.S.day;P.n=[]}return P.n.includes(k)}
  prayer(){const g=this.g,S=this.S,q=this.prayNow(),id=q?S.day*5+q[0]:null;if(this.lp===null){this.lp=id??-1;return}if(id===null||id===this.lp)return;this.lp=id;if(q[1]>.4||g.cut)return;const n=PRAY[q[0]][0];g.audio.hushFor&&g.audio.hushFor(45);g.ui.banner('حان وقت صلاة '+n,this.mosque()?'أقرب مسجد عليه علامة على الخريطة':'','calm',5);this.callT=g.time}
  /** nearest mosque door among the streets that are built */
  mosque(){const W=this.g.world,p=this.g.player;let b=null,bd=520;if(p.room)return null;for(const c of W.cells.values()){const L=c.near&&c.near!==1&&c.near.o.shops;if(!L)continue;for(let k=0;k<L.length;k+=DS)if(L[k+4]===108){const x=c.i*512+L[k],z=c.j*512+L[k+1],d=this.g.dist(x,z);if(d<bd){bd=d;b={x:x+L[k+2]*2,z:z+L[k+3]*2,d}}}}return b}
  // ------------------------------------------------------------------ things that will be ready later
  order(n,h,f,o={}){this.S.orders.push({n,at:this.now()+h,f,...o})}
  orders(){const S=this.S,g=this.g;for(let i=S.orders.length-1;i>=0;i--){const o=S.orders[i];if(!o.told&&this.now()>=o.at){o.told=1;g.ui.toast(o.n+' صار جاهز — روح استلمه','check');g.sfx('ping',.5)}}}
  /** the tool box gets a broken car home */
  repair(){const g=this.g,p=g.player,c=p.car||g.last;if(!c||c.t.sea||c.t.air||Math.hypot(c.x-p.x,c.z-p.z)>7||p.room){g.ui.toast('وقّف يمّ السيارة أول','wrench');return}if(c.speed>.6){g.ui.toast('وقّف السيارة أول','wrench');return}if(c.hp>92&&!(c.dmg>.05)){g.ui.toast('السيارة ما فيها شي','check');return}this.give('kit',-1,1);g.ui.fade(1,.3).then(async()=>{for(const n of['ratchet','hammer','wrench']){g.sfx(n,.6);await wait(620)}c.hp=Math.max(c.hp,78);c.dmg=Math.min(c.dmg||0,.22);this.S.hour+=.25;g.ui.fade(0,.4);g.ui.toast('مشّيتها، بس مرّ على الكراج','wrench')})}
  /** sunglasses on or off */
  shade(){const S=this.S;S.shade=S.shade?0:1;this.g.sfx('cloth',.5);this.wearShades();this.g.ui.toast(S.shade?'كشخة بالنظارة':'شلت النظارة','star')}
  wearShades(){const g=this.g,on=this.S.shade&&this.has('shades');if(this.sh&&(!on||!this.sh.G||this.sh.room!==(g.player.room||null))){g.things.kill(this.sh);g.things.fix=g.things.fix.filter(q=>q!==this.sh);this.sh=null}if(on&&!this.sh)this.sh=g.things.tie(g.things.put(specs,0,-50,0,0,{shadow:0}),g.player,4)}
  ready(f){const S=this.S,i=S.orders.findIndex(o=>o.f===f&&this.now()>=o.at);return i<0?null:S.orders.splice(i,1)[0]}
  // ------------------------------------------------------------------ eating and drinking
  /** eat or drink something out of the bag, standing */
  async taste(id){const g=this.g,p=g.player,it=ITEMS[id];if(!this.has(id)||p.act||p.car&&!(it.c||it.e<.4)||g.cut)return;
    if(p.car){this.give(id,-1,1);this.gain(it);g.sfx('cloth',.4);g.ui.toast('بالعافية','food');return}if(p.state!=='foot'){g.ui.toast('اطلع من الماي أول');return}
    this.give(id,-1,1);p.act={anim:'drink',quick:4,t:0,free:0,tick:(dt,a)=>{if(!a.done&&a.t>2.6){a.done=1;this.gain(it);g.things.hold(null);p.act=null;g.ui.bubble(p,['الحمد لله','بالعافية عليّ'][Math.floor(Math.random()*2)],1.6)}}};g.things.hold(art(id),{up:it.c?-.04:-.02});if(it.c){if(it.c==='can')g.sfx('can',.6);setTimeout(()=>g.sfx('gulp',.5),900)}else{g.sfx('bag',.5);setTimeout(()=>g.sfx('chew',.5),700)}}
  /** sit at a table with the food in front */
  sit(r,seat,ids,o={}){const g=this.g,p=g.player,D=[],[x,z]=r.W(seat.x,seat.z),[tx,tz]=r.W(seat.tx,seat.tz),h=r.H(seat.a),L=ids.map(i=>[i,ITEMS[i]]),food=L.some(q=>!q[1].c);const T=o.t||clamp(4+L.length*2.2,5,12);let u=0;const co=Math.cos(h),si=Math.sin(h);
    L.slice(0,4).forEach(([id,it],k)=>{const s=(k-(Math.min(4,L.length)-1)/2)*.24,f=it.c?.05:0;D.push(g.things.put(art(id),tx-si*s+co*f,r.y+seat.ty,tz+co*s+si*f,h,{room:r}))});
    return new Promise(ok=>{let over=0;const end=()=>{if(over)return;over=1;for(const[,it]of L)this.gain(it,1-u);for(const d of D)d.kill();p.act=null;const[a,b]=r.W(seat.x+Math.sin(seat.a+Math.PI/2)*.55,seat.z+Math.cos(seat.a+Math.PI/2)*.55);p.x=a;p.z=b;p.y=r.y;g.ui.bubble(p,'الحمد لله',1.8);ok()};
      p.act={anim:food?'eat':'sip',x,z,y:r.y+(seat.y||0),h,quick:9,free:0,end:'الحمد لله، قوم',icon:'check',eye:1.18,stop:end,tick:(dt,a)=>{if((a.q=(a.q??.5)-dt)<0){a.q=1.3+Math.random()*1.5;g.sfx(food?(Math.random()<.45?'chew':'plates'):(Math.random()<.5?'cup':'gulp'),.35)}const k=Math.min(1-u,dt/T);if(k>0){u+=k;for(const[,it]of L)this.gain(it,k)}if(a.t>T+16)end()}};g.cam.snap(h+2.4)})}
  // ------------------------------------------------------------------ sleep, hospital, police
  async black(f,o={}){const g=this.g,c=g.cut;g.cut=true;g.input.on=false;g.paused=true;await g.ui.fade(1,o.a||.6);await f();g.paused=false;g.lastH=undefined;g.cut=c;g.input.on=!c;await g.ui.fade(0,o.b||.8)}
  async sleep(to,name){const S=this.S,g=this.g;let h=(to-S.hour+24)%24;if(h<.4)h+=24;await this.black(async()=>{this.clock(h,{sleep:1});g.player.hp=100;S.kash=Math.min(1,S.kash+.12);if((S.furn||[]).includes('matt')&&g.rooms.cur&&g.rooms.cur.def.key==='myroom')S.calm=Math.min(1,(S.calm||0)+.25);await wait(700);for(const m of g.mods)m.slept&&m.slept(h)});g.save();g.ui.toast(to<11?'صبّحك الله بالخير! الساعة '+ar(Math.floor(to)):'صح النوم! الساعة '+ar(Math.floor(to)),'moon')}
  faint(){const g=this.g,p=g.player,S=this.S;if(this.out)return true;if(g.story?.fail&&g.story.fail('faint'))return true;this.out=1;this.black(async()=>{g.leaveAll();const bill=Math.min(S.money,10);g.police.clear();p.car&&p.leave(true);p.hp=100;p.air=1;p.dive=undefined;p.act=null;this.clock(3,{sleep:1});await g.hospital(bill);this.out=0});return true}
  busted(bill){const g=this.g,p=g.player,S=this.S;if(this.out)return true;if(g.story?.fail&&g.story.fail('busted'))return true;this.out=1;this.black(async()=>{const c=p.car||g.last;if(p.car)p.leave(true);g.leaveAll();const n=Math.min(S.money,bill);if(c&&!c.owned)g.traffic.remove(c);g.police.clear();const L=g.harm.last;this.clock(L.kill?52:L.cop||L.rob?11:3,{sleep:1});if(L.kill||L.cop||L.rob){const q=S.need;if(q)for(const k in q)q[k]=Math.max(q[k],.5)}S.stat.busted=(S.stat.busted||0)+1;await g.jail(n,L);this.out=0});return true}
  // ------------------------------------------------------------------ petrol
  fuel(dt){const g=this.g,c=g.player.car;this.pump=null;if(!c||c.t.air||c.t.sea||c.type==='quad')return;if(c.fuel===undefined)c.fuel=.25+(c.seed*37%1)*.7;const v=c.speed;c.fuel=Math.max(0,c.fuel-dt*(v/1000/55+.00012)*(g.story?.now?.3:1));if(c.fuel<=0){c.hp>0&&(c.dry=1)}else c.dry=0;if(c.fuel<.13&&!(this.fw>g.time)){this.fw=g.time+70;g.ui.toast(c.fuel<=0?'خلص البانزين! اتصل بحمّود ييب لك دبّة':'البانزين قرّب يخلص — دوّر أقرب محطة','gas')}
    const G=this.stations();for(const s of G){const d=Math.hypot(s[0]-c.x,s[1]-c.z);if(d<20&&v<1){this.pump=s;break}}}
  stations(){return this.gas||(this.gas=this.g.world.meta?.gas||[])}
  async refuel(){const g=this.g,c=g.player.car,S=this.S;if(!c)return;const full=(1-(c.fuel||0))*50,P=[['ممتاز ٩٥',.2],['جيد ٩١',.14]];const i=await g.ui.menu({title:'محطة البانزين',sub:`باقي لك ${ar(Math.round(full))} لتر وتفوّل`,items:[...P.map(q=>({t:'فوّلها '+q[0],p:bd(full*q[1]),i:'gas',off:S.money<full*q[1]||full<1})),{t:'حط لي بدينار',i:'gas',off:S.money<1||full<6},{t:'خلاص',i:'x'}]});if(i<0||i>2)return;const L=i<2?full:Math.min(full,7),cost=i<2?full*P[i][1]:1;g.sfx('hand',.5);g.audio.for('tap',.16,1.5);await this.black(async()=>{g.S.hour+=.05;await wait(900);g.sfx('click',.6)},{a:.35,b:.4});c.fuel=Math.min(1,c.fuel+L/50);c.dry=0;g.money(-cost,'بانزين');g.ui.toast('تفضّل يا الغالي، درب السلامة','gas')}
  // ------------------------------------------------------------------ buttons and marks
  prompt(){const g=this.g,p=g.player;if(this.pump&&p.car&&p.car.fuel<.97)return[['use','عبّ بانزين','gas']];return null}
  use(){const c=this.g.player.car;if(this.pump&&c&&c.fuel<.97&&!this.g.rooms.cur){this.refuel();return true}return false}
  blips(){const g=this.g,L=[],q=this.prayNow();if(q&&!this.prayed(q[0])&&q[1]<1.6){if((this.mT||0)<g.time){this.mT=g.time+4;this.mq=this.mosque()}if(this.mq)L.push({x:this.mq.x,z:this.mq.z,i:'mosque',c:'#2b8f6a',far:1,t:'المسجد',d:'صلاة '+PRAY[q[0]][0]})}const c=g.player.car;if(c&&c.fuel<.35){let b=null,bd=9e3;for(const s of this.stations()){const d=g.dist(s[0],s[1]);if(d<bd){bd=d;b=s}}if(b)L.push({x:b[0],z:b[1],i:'gas',c:'#c0762a',far:1,t:'محطة بانزين'})}return L}
  // ------------------------------------------------------------------ phone
  app(id,list,close){const S=this.S,g=this.g,pc=v=>ar(Math.round(v*100))+'٪';
    if(id==='bag'){const L=Object.keys(S.bag).filter(k=>ITEMS[k]&&S.bag[k]>0),rows=L.map(k=>{const it=ITEMS[k],u=it.e||it.d||it.h||it.k||it.do||k==='petrol';return{t:it.n+(S.bag[k]>1?' × '+ar(S.bag[k]):''),s:u?(it.c?'اشرب':it.h?'استعمل':it.k?'تعطّر وتكشّخ':it.do?it.do:k==='petrol'?'حطها في السيارة':'كل'):it.g?'هدية':it.cook?'للطبخ في البيت':'',i:it.i,f:u?()=>{close();if(k==='kit')this.repair();else if(k==='shades')this.shade();else if(k==='petrol'){const c=g.player.car;if(!c){g.ui.toast('اركب السيارة أول');return}this.give(k,-1,1);c.fuel=Math.min(1,(c.fuel||0)+.2);c.dry=0;g.ui.toast('حطيت الدبّة، كمّل','gas')}else this.taste(k)}:null}});if(S.fish.length)rows.push({t:'سمچ: '+ar(S.fish.length),s:S.fish.map(f=>FISH[f.k].n+' '+f.w.toFixed(1)+' كجم').join('، '),i:'fish'});return['أغراضي',rows.length?rows:['الشنطة فاضية. البرّادة قريبة!']]}
    if(id==='life'){const n=S.need,P=PRAY.map(([t,h],i)=>`${t} ${ar(Math.floor(h))}:${ar(String(Math.round(h%1*60)).padStart(2,'0'))}${this.prayed(i)?' ✓':''}`).join('، ');return['حياتي',[{t:'الأكل '+pc(n.eat)+' — الشرب '+pc(n.drink)+' — الراحة '+pc(n.rest),i:'food'},{t:'اللياقة '+ar(Math.round(S.fit))+' / ١٠٠',s:S.fit>70?'وحش النادي!':S.fit>40?'ماشي زين':'النادي يناديك',i:'gym'},{t:'الكشخة '+pc(S.kash),s:'حلاقة، غسيل وكوي، وبخور',i:'shirt'},{t:'السمعة '+ar(Math.round(S.rep)),s:S.rep>80?'الكل يعرفك ويعزّك':S.rep>30?'ناس الفريج يحبّونك':S.rep>-5?'واحد من الناس':'الناس ماخذة عنك فكرة مو زينة',i:'heart'},{t:'صلوات اليوم',s:P,i:'mosque'},{t:S.lic?'رخصة سياقة سارية':'ما عندك رخصة سياقة',s:S.lic?'':'الاختبار في إدارة المرور بمدينة عيسى',i:'car'},...(g.family?[g.family.status()]:[]),...S.own.map(o=>({t:o.n,s:'دخل يومي '+bd(o.d)+' د.ب',i:'home'}))]]}
    return null}
  /** what the day brings in */
  newDay(day){const S=this.S,g=this.g;if(!S.need)return;S.pray={d:day,n:[]};let s=0;for(const o of S.own)s+=o.d;if(s){S.bank.bal+=s;g.ui.toast('نزل دخل أملاكك '+bd(s)+' د.ب في البنك','bank')}const J=S.bank.jam;if(J){J.d--;if(S.money>=10||S.bank.bal>=10){if(S.bank.bal>=10)S.bank.bal-=10;else g.money(-10);J.p++}if(J.d===J.t){S.bank.bal+=100;g.ui.toast('وصلك دورك في الجمعية: ١٠٠ د.ب في البنك','bank')}if(J.d<=0)S.bank.jam=null}}
}
