// The game itself: owns every system, runs the clock, and decides what happens when things meet.
import*as THREE from'../vendor/three.module.min.js';
import{World}from'./world.js';
import{common as C}from'./shaders.js';
import{Phys}from'./physics.js';
import{Fleet}from'./cars.js';
import{Crowd}from'./people.js';
import{Camera,wrap,clamp}from'./camera.js';
import{Player}from'./player.js';
import{Car}from'./vehicle.js';
import{Traffic}from'./traffic.js';
import{Peds}from'./peds.js';
import{FX}from'./fx.js';
import{Rockets}from'./rockets.js';
import{stepBoat,stepHeli}from'./craft.js';
import{say}from'./talk.js';
import{lampMesh}from'./props.js';
const H=1/120,fr={x:0,y:0,z:0};
export class Game{
  constructor(R,Q,input){this.R=R;this.THREE=THREE;this.Q=Q;this.input=input;this.world=new World(R,Q);this.cam=new Camera();this.time=0;this.acc=0;this.pace=1;this.crowdK=1;this.night=0;this.paused=true;this.fx0=this.fz0=0;this.hourT=0;this.speedOfTime=1;this.zone=null;this.hush=false;this.mods=[];this.S={money:35,rep:0,day:1,hour:6,done:[],flags:{},stat:{km:0,crash:0,salam:0,help:0,rides:0},cars:[],pearls:[],seen:[]}}
  async load(data,step){const W=this.world;await W.init(data,step);this.phys=W.phys=new Phys(W);this.phys.onFell=(x,y,z,h,two,car)=>{this.fx.topple(lampMesh(two),x,y,z,car.speed>1?Math.atan2(car.vz,car.vx):h);this.fx.sparks(x,y+.8,z,18,car.vx,car.vz);this.sfx('crash',.8,0,x,z);if(car===this.player.car)this.offence&&this.offence('lamp')};
    this.fleet=new Fleet(W.scene,this.Q.hi?{hi:30,mid:120}:{hi:0,mid:46});this.crowd=new Crowd(W.scene,this.Q.peds+30,this.fleet,{hi:this.Q.hi?12:4,hiR:this.Q.hi?15:7,face:this.Q.hi?512:256});this.fx=new FX(W.scene,!this.Q.post);this.rockets=new Rockets(this);this.player=new Player(this,0,0,0);this.traffic=new Traffic(this);this.peds=new Peds(this);this.rot=new THREE.Mesh(this.fleet.rotor,lampMesh(false).material);this.rot.visible=false;this.rot.layers.enable(1);W.scene.add(this.rot)}
  add(m){this.mods.push(m);return m}
  /** k: share of the screen's resolution the world is drawn at */
  resize(w,h,k=this.rk||1){this.w=w;this.h=h;this.rk=k;this.cam.resize(w,h);const c=this.R.domElement,P=this.world.post;P.size(c.width,c.height,k);const q=P.on?k:1;C.uRes.value.set(c.width*q,c.height*q)}
  // ------------------------------------------------ helpers used by every system
  sfx(n,v=1,k=0,x,z){this.audio.play(n,v,k,x===undefined?0:Math.hypot(x-this.fx0,z-this.fz0),x===undefined?0:this.pan(x,z))}
  pan(x,z){const a=wrap(Math.atan2(z-this.fz0,x-this.fx0)-this.cam.yaw);return Math.sin(a)*.8}
  seen(x,z){const c=this.cam.c.position,dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz);if(d<8)return true;const a=Math.cos(this.cam.yaw)*dx+Math.sin(this.cam.yaw)*dz;return a>d*.45}
  dist(x,z){return Math.hypot(x-this.player.x,z-this.player.z)}
  money(d,why){this.S.money=Math.max(0,Math.round((this.S.money+d)*1000)/1000);this.ui.money(d,why);if(d>0)this.sfx('coin',.7)}
  rep(d,why){this.S.rep=clamp(this.S.rep+d,-100,200);this.ui.rep(d,why)}
  // ------------------------------------------------ events
  honk(c,o){this.sfx('horn',.5,c.id,c.x,c.z);if(o&&o.o&&Math.random()<.45)this.ui.bubble(c,say('honk'),2)}
  crashed(a,b,f){const me=this.player.car;if(f<1.2)return;const h=a.hits[a.hits.length-1]||[f,a.x,a.z];if(f>2.5)this.fx.sparks(h[1],a.y+.6,h[2],Math.min(22,f*2),a.vx,a.vz);this.sfx('crash',clamp(f/14,.15,1),f,h[1],h[2]);if(a===me||b===me){const o=a===me?b:a;this.cam.shake=Math.min(1.2,this.cam.shake+f*.05);this.S.stat.crash++;if(f>9)this.player.hurt((f-9)*1.6,'car');for(const m of this.mods)m.bumped&&m.bumped(o,f);if(o.was||o.ai||o.pilot){o.angry=this.time+1.5+Math.random();if(f>3)this.offence&&this.offence(o.type.startsWith('police')?'cop':'bump',f)}}}
  ranOver(c,b,rv,nx,nz){const v=c.speed,vx=c.vx*.75+nx*2.2,vz=c.vz*.75+nz*2.2;if(b===this.player){if(b.state==='climb')return;b.hurt(clamp((v-2)*3.6,2,70),'car');b.knock(vx,vz,1.2+v*.05);this.cam.shake=.8;if(c.ai)c.ai.v*=.2;return}if(!b.st||b.fixed==='safe')return;const mine=c===this.player.car;if(!this.fight.ran(c,b,v,mine))return;c.vx*=.94;c.vz*=.94;if(c.ai)c.ai.v*=.3;if(mine)this.S.stat.hit=(this.S.stat.hit||0)+1}
  struck(p,s){const v=Math.hypot(s.vx,s.vz);if(p.enemy){this.sfx('slap',1,0,p.x,p.z);for(const m of this.mods)m.struck&&m.struck(p,s);return}if(v>3)this.fight.blow(p,Math.atan2(s.vz,s.vx),s.k===1?1.1:.8,{thrown:s.k});for(const m of this.mods)m.struck&&m.struck(p,s)}
  pinged(c,s){this.sfx('ping',.6,0,c.x,c.z);if(c.ai){c.ai.near=3;this.honk(c)}for(const m of this.mods)m.pinged&&m.pinged(c,s)}
  entered(c){const cold=!!(c.asleep||c.pid!==undefined&&!c.ai||c.owned&&c.speed<.5);this.input.mode='car';this.traffic.gone(c);c.mine=true;c.asleep=false;c.moved=true;this.cam.free=0;this.last=c;this.S.stat.rides++;this.ui.car(c);this.audio.engine(c,cold);for(const m of this.mods)m.entered&&m.entered(c)}
  left(c){this.input.mode='foot';this.ui.car(null);this.audio.engine(null);this.cam.free=1;c.still=0;for(const m of this.mods)m.left&&m.left(c)}
  /** pressing «ride» next to a car, or «get out» inside one */
  ride(){const p=this.player;if(p.room)return;if(p.car){if(this.noExit){this.ui.toast(this.noExit);return}if(!p.leave())this.ui.toast('انزل للأرض أول');return}if(p.state!=='foot'&&p.state!=='swim'||p.frozen||p.carry)return;const c=this.traffic.nearestCar(p.x,p.z,p.state==='swim'?5:3.6,p.y);if(!c)return;this.ask(c)}
  ask(c){const p=this.player;for(const m of this.mods)if(m.mayRide&&m.mayRide(c)===false)return;if(c.owned||c.mine||c.free){p.enter(c);return}
    if(c.ai||c.was){if(c.speed>4){this.ui.toast('السيارة تمشي، انتظرها توقف');return}if(c.type==='police'||c.type==='police4'){this.ui.toast('هذي سيارة الشرطة… لا تفكّر فيها حتى');this.offence&&this.offence('copcar');return}
      const nice=c.kindly??(c.ai||c.was).kind;if(nice&&!c.refused){this.traffic.loosen(c);this.out(c,'give');p.enter(c);this.offence&&this.offence('borrow');return}if(!c.refused){c.refused=this.time;this.traffic.loosen(c);this.ui.bubble(c,say('refuse'),3);this.sfx('horn',.6,c.id,c.x,c.z);this.ui.hint('مو راضي… إذا ركبت غصب بيبلّغ عليك');return}if(this.time-c.refused>.6){this.out(c,'force');p.enter(c);this.offence&&this.offence('carjack')}return}
    if(c.locked!==false&&c.pid&&c.seed*17%1<.34){c.locked=true;this.sfx('locked',.8,0,c.x,c.z);this.ui.toast('مقفولة… شوف غيرها');return}p.enter(c);this.offence&&this.offence('parked');if(!this.S.flags.key){this.S.flags.key=1;this.ui.hint('السيارة مفتوحة والمفتاح فيها… سلف يا بو الشباب، وسمعتك على المحك')}}
  /** the driver steps out on the left */
  out(c,mood){const s=-(c.t.W/2+.7),x=c.x-Math.sin(c.yaw)*s,z=c.z+Math.cos(c.yaw)*s,k=c.type==='shas'||c.t.big&&c.type!=='bus'?'plain':c.type==='bus'?'casual':c.seed<.62?'thobe':c.seed<.8?'casual':'shmagh',p=this.peds.make(k,x,z,c.yaw+Math.PI/2,{y:c.y});p.st=mood==='force'?'scold':'greet';p.tm=5;p.act='idle';p.way=null;p.tx=x;p.tz=z;setTimeout(()=>{if(!p.dead){this.peds.speak(p,mood,3.4);const n=this.phys.nearest(p.x,p.z,90,e=>this.world.G.cls[e]>=2&&this.world.G.cls[e]<=8);if(n)p.way={e:n.e,dir:1,side:n.u>0?1:-1,s:n.s}}},700);return p}
  /** the fist, the slipper or the sling: see fight.js */
  strike(){this.fight.swing()}
  /** a slipper lands on the player */
  slapped(q,s){const p=this.player;this.sfx('slap',1);p.hurt(4,'slipper');this.cam.shake=Math.max(this.cam.shake,.45);p.vx+=s.vx*.12;p.vz+=s.vz*.12;this.ui.bubble(p,['أخ!','نعالك طاير!','راسي!'][Math.floor(Math.random()*3)],1.2);for(const m of this.mods)m.slapped&&m.slapped(q)}
  salam(){const p=this.player;if(p.car){this.horn();return}if(p.state!=='foot'||this.time<(this.salT||0))return;this.salT=this.time+2;p.play('wave',.15);this.ui.bubble(p,'السلام عليكم',1.8);this.S.stat.salam++;const[n,f]=this.peds.greetAll();if(f){this.rep(Math.min(3,f),'سلّمت على الناس')}for(const m of this.mods)m.salam&&m.salam(n)}
  horn(){const c=this.player.car;if(!c)return;if(!this.audio.honk(c))this.sfx('horn',.9,c.t.big?7:c.id%5);for(const m of this.mods)m.horn&&m.horn();for(const q of this.traffic.cars)if(q.ai&&q.ai.near!==undefined&&Math.hypot(q.x-c.x,q.z-c.z)<16&&Math.random()<.4)q.ai.near=0}
  faint(){this.mods.some(m=>m.faint&&m.faint())}
  // ------------------------------------------------ main loop
  frame(dt){const inp=this.input;inp.poll(dt);if(!this.paused){const s=dt*(this.slow||1);this.update(s)}this.draw(dt);inp.end()}
  update(dt){const p=this.player,inp=this.input;this.time+=dt;C.uTime.value=this.time;
    if(!this.freeze){this.S.hour+=dt*this.speedOfTime/120;if(this.S.hour>=24){this.S.hour-=24;this.S.day++;this.ui.newDay&&this.ui.newDay()}}if((this.hourT-=dt)<=0){this.hourT=.4;this.setHour(this.S.hour)}
    this.fx0=p.x;this.fz0=p.z;this.world.under.update(p.x,p.z);if(inp.on)this.controls();
    this.acc=Math.min(this.acc+dt,H*9);let n=0;while(this.acc>=H){this.acc-=H;this.step(H);n++}
    p.update(dt);if(p.room)this.rooms.outside(dt);else{this.traffic.update(dt);this.gps&&this.gps.update(dt)}this.peds.update(dt);for(const m of this.mods)m.update&&m.update(dt);this.marks(dt);this.fx.update(dt,this);this.rockets.update(dt);this.cam.update(dt,this);if(p.car)this.S.stat.km+=p.car.speed*dt/1000;this.voice&&this.voice.update(dt);this.audio.update(dt,this);this.ui.update(dt,this)}
  setHour(h){const W=this.world;if(this.lastH===undefined||Math.abs(this.lastH-h)>.004){this.lastH=h;W.setHour(h)}this.night=C.uNight.value}
  controls(){const i=this.input,p=this.player;if(this.lens&&this.lens.keys(i))return;if(i.take('use')&&!this.mods.some(m=>m.use&&m.use()))this.ride();if(i.take('talk')&&!this.mods.some(m=>m.talk&&m.talk()))this.chat();if(i.take('greet'))this.salam();if(i.take('horn')){if(p.car)this.horn();else this.salam()}if(i.take('cam')){this.cam.mode=(this.cam.mode+1)%(p.car?3:2);if(!p.car)this.cam.mode=0;this.ui.toast(['كاميرا قريبة','كاميرا بعيدة','من داخل السيارة'][this.cam.mode])}if(i.take('lamps')&&p.car){p.car.lamps^=1;this.sfx('click',.6)}if(i.take('swap')&&!p.car){const l=[0,1,...(this.S.flags.sling?[2]:[])];p.weapon=l[(l.indexOf(p.weapon)+1)%l.length];this.ui.weapon(p.weapon)}if(!p.car&&p.dive===undefined&&i.take('hit'))this.strike()}
  chat(){const p=this.player;if(p.car||p.state!=='foot'||p.act)return;const q=this.peds.nearest(p.x,p.z,2.9);if(!q)return;if(q.st==='fight'||q.st==='stun'||q.st==='hurt')return;if(q.talk){q.talk(q);return}if(this.time<(q.quiet||0))return;if(!q.fixed&&q.st!=='seat'&&q.st!=='watch'){q.st='greet';q.tm=4}p.h=Math.atan2(q.z-p.z,q.x-p.x);this.peds.speak(q,q.say?q.say[Math.floor(Math.random()*q.say.length)]:q.kind==='police'?'near':'chat',4);if(this.time>(q.hello||-1)){q.hello=this.time+180;this.rep(1)}}
  step(h){const c=this.player.car,i=this.input;if(c){const on=i.on&&!this.player.frozen&&c.hp>0,inp=on?{gas:i.gas,brake:i.brake,steer:i.steer,hand:i.hand}:{gas:0,brake:0,steer:0,hand:c.speed<3?1:.4};if(c.hp<=0)inp.gas=0;if(c.t.sea)stepBoat(c,h,inp,this.phys,this.time);else if(c.t.air)stepHeli(c,h,inp,this.phys,on?{up:i.is('jump'),down:i.is('run')||i.vb.has('sink'),fwd:clamp(i.my||i.gas-i.brake,-1,1),yaw:i.mx||i.steer}:{up:0,down:1,fwd:0,yaw:0});else{c.step(h,inp,this.phys);this.wade(c,h)}
      for(const q of c.hits)if(q[3]!==20){const f=q[0];if(f>1.6&&this.time>(this.hitT||0)){this.hitT=this.time+.12;this.sfx(q[3]===12?'metal':'crash',clamp(f/15,.12,1),f);if(f>3)this.fx.sparks(q[1],c.y+.6,q[2],Math.min(20,f*1.6),c.vx,c.vz);this.cam.shake=Math.min(1.2,this.cam.shake+f*.05);if(f>10)this.player.hurt((f-10)*1.7,'car')}}c.hits.length=0;if(c.land>2.4){this.sfx('crash',clamp(c.land/14,.15,.7),2);this.cam.shake=Math.min(1,this.cam.shake+c.land*.06);c.land=0}}
    if(!this.player.room)this.traffic.physics(h);for(const m of this.mods)m.step&&m.step(h)}
  /** cars and deep water do not get along */
  wade(c,h){const w=this.phys.ground(c.x,c.z,c.y+.4,this.gw||(this.gw={})).wet;c.wet=w;if(w>.25&&c.speed>3&&Math.random()<.3)this.fx.add(c.x+(Math.random()-.5)*2,.1,c.z+(Math.random()-.5)*2,c.vx*.3,2.5,c.vz*.3,.6,.3,.8,.9,.96,1,.5,0,8);if(w>.4){const k=Math.exp(-Math.min(6,w*2.6)*h);c.vx*=k;c.vz*=k}if(w>1.05){c.hp=0;if(!c.sunk){c.sunk=this.time;this.sfx('splash',1);this.fx.splash(c.x,c.z,2);this.ui.toast('السيارة شربت ماي البحر!')}if(c.driver&&this.time-c.sunk>1){this.player.leave(true);c.mine=false}}}
  /** tyre marks, dust, exhaust and smoke */
  marks(dt){const F=this.fx,do1=(c,me)=>{if(c.t.sea){if(c.speed>3&&Math.random()<.8){const b=c.t.L*.45,x=c.x-Math.cos(c.yaw)*b,z=c.z-Math.sin(c.yaw)*b;F.add(x+(Math.random()-.5),.05,z+(Math.random()-.5),c.vx*.2+(Math.random()-.5)*2,1.2+c.speed*.1,c.vz*.2+(Math.random()-.5)*2,.9,.35,1.3,.93,.97,1,.42,0,5);for(const s of[-1,1])F.add(c.x+Math.cos(c.yaw)*b*.6-Math.sin(c.yaw)*s*1.1,.1,c.z+Math.sin(c.yaw)*b*.6+Math.cos(c.yaw)*s*1.1,-Math.sin(c.yaw)*s*2.4,1.1,Math.cos(c.yaw)*s*2.4,.6,.2,.8,.95,.98,1,.36,0,6)}return}if(c.t.air){if(!c.on&&c.y-c.gy<9&&Math.random()<.5)F.dust(c.x+(Math.random()-.5)*8,c.gy,c.z+(Math.random()-.5)*8,1,2);return}
      const soft=c.kind===3||c.kind===0||c.kind===4,co=Math.cos(c.yaw),si=Math.sin(c.yaw);if(c.on&&c.slip>.06||c.on&&c.brk>.9&&c.speed>9&&!soft)for(const[a,b,i]of[[c.t.xr,-1,2],[c.t.xr,1,3],...(c.brk>.9?[[c.t.xf,-1,0],[c.t.xf,1,1]]:[])]){const x=c.x+co*a-si*b*c.t.tw,z=c.z+si*a+co*b*c.t.tw;if(!soft)F.skid(c.id*4+i,x,c.y,z,c.yaw,.21,clamp(.25+c.slip*1.6,.2,.75));if(c.slip>.16&&Math.random()<dt*34)soft?F.dust(x,c.y,z,1,1.4):F.smoke(x,c.y+.2,z,1)}
      if(c.on&&soft&&c.speed>5&&Math.random()<dt*Math.min(34,c.speed*1.8)){const s=Math.random()<.5?-1:1;F.dust(c.x+co*c.t.xr-si*s*c.t.tw,c.y,c.z+si*c.t.xr+co*s*c.t.tw,1,1.1+c.speed*.03)}if(c.hp<45&&Math.random()<dt*(c.hp<15?16:6))F.smoke(c.x+co*c.t.L*.38,c.y+c.t.H*.62,c.z+si*c.t.L*.38,1,c.hp<20)};
    const me=this.player.car;if(me)do1(me,1);for(const c of this.traffic.cars)if(c!==me&&!c.ai&&!c.asleep)do1(c);this.audio.skid(me&&me.on&&!me.t.sea&&!me.t.air?clamp(me.slip*2.2,0,1)*(me.kind===3||me.kind===0?0.55:1):0,me&&(me.kind===3||me.kind===0))}
  draw(dt){if(this.player.room&&!this.cam.world){this.rooms.draw(dt);return}const W=this.world,p=this.player,c=this.cam.c,x=c.position.x,z=c.position.z;const work=this.busy?1:W.stream(p.x+p.vx*1.2,p.z+p.vz*1.2,this.Q.hi?2:1);this.work=work;if(this.paused&&this.cam.shot)this.cam.update(dt,this);
    const F=this.fleet,K=this.crowd;F.begin(x,z);K.begin(x,z);const me=p.pose();if(me){me.hero=1;this.row=K.add(me,this.time)}else this.row=-1;this.peds.draw(K);this.things.hands(K);for(const m of this.mods)m.draw&&m.draw(K,F);this.traffic.draw(F);K.end();F.end();const he=this.traffic.cars.find(q=>q.t.air&&Math.hypot(q.x-x,q.z-z)<700);this.rot.visible=!!he;if(he){this.rot.position.set(0,2.86,0).applyQuaternion(he.q);this.rot.position.x+=he.x;this.rot.position.y+=he.y;this.rot.position.z+=he.z;this.rot.rotation.set(0,he.rot||0,0)}
    this.lights();const f=this.cam.shot?null:p;fr.x=(f?p.x*.55+x*.45:x);fr.y=f?p.y:c.position.y-1;fr.z=(f?p.z*.55+z*.45:z);if(f){fr.x+=Math.cos(this.cam.yaw)*(p.car?14:9);fr.z+=Math.sin(this.cam.yaw)*(p.car?14:9)}else{const s=this.cam.shot;const l=Math.hypot(s.tx-x,s.tz-z)||1,d=Math.min(18,l);fr.x+=(s.tx-x)/l*d;fr.z+=(s.tz-z)/l*d;fr.y=this.world.T.h(fr.x,fr.z)}W.render(c,fr,p.car||p,dt)}
  /** a soft light on the faces when a scene is shot in the dark */
  key(){const s=this.cam.shot;if(!s||this.night<.3||this.player.room||s.dark)return null;const c=this.cam.c.position,dx=s.tx-c.x,dy=s.ty-c.y,dz=s.tz-c.z,l=Math.hypot(dx,dy,dz);if(l>11||l<.4)return null;const q=this.kl||(this.kl={}),ux=dx/l,uz=dz/l;q.x=c.x-uz*.9-ux*.4;q.y=c.y+1.0;q.z=c.z+ux*.9-uz*.4;const ex=s.tx-q.x,ey=s.ty-q.y,ez=s.tz-q.z,m=Math.hypot(ex,ey,ez);q.dx=ex/m;q.dy=ey/m;q.dz=ez/m;q.c=.80;q.w=.55*Math.min(1,(this.night-.3)*2.5);return q}
  /** headlamps of the player's car, and one more for whoever needs it */
  lights(){const c=this.player.car,u=C.uHL.value,d=C.uHLd.value;let on=c&&!c.t.sea&&(this.night>.25||c.lamps||this.wx&&this.wx.lamps);if(on){const co=Math.cos(c.yaw),si=Math.sin(c.yaw);u[0].set(c.x+co*c.t.L*.5,c.y+.85,c.z+si*c.t.L*.5,2.6);d[0].set(co*.992,-.115+Math.sin(c.pitch),si*.992,.80)}else u[0].w=0;const s=this.spot||this.key();if(s){u[1].set(s.x,s.y,s.z,s.w);d[1].set(s.dx,s.dy,s.dz,s.c)}else u[1].w=0}
}
export{Car};
