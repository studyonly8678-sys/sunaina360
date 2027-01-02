// Blows work everywhere, and the street answers: people stagger, hit back, step in between, walk you out of a mosque and ring the police.
// And accidents: some people notice a car, some notice it too late; whoever is knocked down needs help.
import{wrap,clamp}from'./camera.js';
import{walk}from'./script.js';
import{SAY,say}from'./talk.js';
const R=Math.random,hy=Math.hypot,pick=l=>l[Math.floor(R()*l.length)],PI=Math.PI;
Object.assign(SAY,{
  hitM:['آخ! شفيك انت؟!','ويش هاذا؟! صاحي انت؟','لا تمد إيدك!','شتبي مني؟!'],
  fightM:['تعال تعال! وريني مراجلك!','تمد إيدك عليّ؟! زين!','انت اللي بديت!','والله ما أخليها لك!'],
  enough:['خلاص خلاص! ما تسوى!','بس بس! راسي!','روح، الله يسامحك!','خلّنا نتفاهم يا أخي!'],
  sep:['صلّوا على النبي يا جماعة!','استهدوا بالله!','بس بس، امسحوها بويهي!','عيب يا شباب، انتو إخوان!','تعوّذوا من الشيطان!'],
  hitF:['ما تستحي على ويهك؟!','الحقوا يا ناس! يمد إيده!','ما عندك خوات انت؟!','بتصل في الشرطة الحين!'],
  defF:['تمد إيدك على مرة؟! تعال لي أنا!','وين مراجلك يا بطل؟','ابعد عنها أحسن لك!'],
  hitK:['يمّه! يمّه!','أبوي! الحقني!'],defK:['هذا ياهل! ما تخاف ربّك؟!','ابعد عن العيال!'],
  house:['أستغفر الله! هذا بيت الله!','عيب يا ولدي، احنا في مكان عبادة','استهد بالله واطلع برّع لين تهدى'],
  c999:['ألو ٩٩٩؟ في هوشة هني!','ألو الشرطة؟ في واحد يضرب الناس!'],c999a:['ألو ٩٩٩؟ نبي إسعاف، في حادث!','ألو؟ دعموا واحد هني، أرسلوا إسعاف!'],
  out:['اطلع برّع محلي! الشرطة ياية!','برّع! لا أشوفك هني مرّة ثانية!','خرّبت علينا! برّع!'],
  banned:['انت مرّة ثانية؟! ما عندنا لك شي','بعد اللي سويته أمس؟ لا والله','روح اعتذر أول وبعدين تعال'],
  nudge:['هيييه! شوي شوي!','ويه! ما تشوف جدّامك؟','ريولي يا أخي!','وقّف وقّف! أنا هني!'],
  crowd:['اتصلوا في الإسعاف!','لا تحركونه! خلّوه مكانه','شفتوا شلون دعمه؟!','أحد ياخذ رقم السيارة!','الله يستر…','بسيطة إن شاء الله، خلّه يتنفّس'],
  ouch:['آه… ريولي…','ظهري… الله يهديك','الحمد لله… بس ما أقدر أقوم'],
  thanks:['ما قصّرت، الله يجزاك خير','حصل خير، المهم السلامة','العفو عند المقدرة يا ولدي']});
const MINE=['yadti','wife','baby','bride','kid','son','girl'];
export class Fight{
  constructor(g){this.g=g;g.fight=this;this.T=[];this.calls=[];this.acc=[];this.bt=0}
  after_(t,f){this.T.push([t,f])}
  // ---------------------------------------------------------------- who can be hit
  /** family, story people and friends: the hand does not obey */
  dear(q){const g=this.g,s=g.story&&g.story.s;if(q.dear)return true;if(s&&s.P&&s.P.includes(q)&&!q.enemy)return true;const r=g.rooms&&g.rooms.cur,D=r&&r.data;return!!D&&MINE.some(k=>D[k]===q)}
  target(h,reach=1.62){const g=this.g,p=g.player;let b=null,bs=9;for(const q of g.peds.l){const low=q.st==='fall';if(q.hide||q.inCar||q.out||low&&(q.died||q.enemy||q.grp==='K'||q.vy||q.speed>2))continue;const[qx,qz]=low?g.harm.mid(q):[q.x,q.z],dx=qx-p.x,dz=qz-p.z,d=hy(dx,dz);if(d>reach||Math.abs(q.y-p.y)>1.3)continue;const a=Math.abs(wrap(Math.atan2(dz,dx)-h));if(a>1.0&&d>.55)continue;const s=d+a*.6+(q.enemy||q.foe||q.ctl&&q.kind==='police'?-.3:0)+(low?.7:0);if(s<bs){bs=s;b=q}}return b}
  // ---------------------------------------------------------------- the player strikes
  swing(){const g=this.g,p=g.player;if(g.police.stars)g.harm.wriggle();if(p.cool>0||p.state!=='foot'||p.frozen||p.carry)return;if(p.act){if(p.act.end&&p.act.stop)p.act.stop();return}for(const m of g.mods)if(m.strike&&m.strike())return;
    if(p.weapon!==0&&!g.hush){this.throw();return}
    const q=this.target(p.h),low=q&&q.st==='fall',at=t=>t.st==='fall'?g.harm.mid(t):[t.x,t.z];if(q){const[x,z]=at(q);p.h=Math.atan2(z-p.z,x-p.x)}const h=p.h;p.cool=low?.48:.36;p.combo=(p.combo+1)%4;p.play(low?'kick':'punch',.06);if(low)p.k=0;p.seedH=p.combo&1;p.t=0;p.ph=0;g.sfx('whoosh',.4);if(!low&&(!q||this.g.time-(this.lastB||-9)>1))p.vx+=Math.cos(h)*1.2,p.vz+=Math.sin(h)*1.2;
    this.after_(low?.22:.14,()=>{const t=q&&!q.dead&&!q.died&&hy(at(q)[0]-p.x,at(q)[1]-p.z)<1.8?q:this.target(h,1.3);if(t)this.blow(t,h,p.combo===0?1.6:1);else this.thing(h)})}
  /** nothing but a car or a wall in front of the fist */
  thing(h){const g=this.g,p=g.player,x=p.x+Math.cos(h)*.95,z=p.z+Math.sin(h)*.95;if(!p.room)for(const c of g.traffic.cars){const[u,w]=c.local(x,z);if(Math.abs(u)<c.t.L/2+.1&&Math.abs(w)<c.t.W/2+.1&&Math.abs(c.y-p.y)<1.6){g.sfx('metal',.7,0,x,z);g.cam.shake=Math.max(g.cam.shake,.2);if(!c.owned&&!c.mine&&!c.t.sea){g.pinged(c);if(!c.ai&&!c.was&&c.pid&&!c.alarm&&R()<.55){c.alarm=6;this.bell=c}if(c.ai)this.yell(c)}return}}
    let hit=0;g.phys.touch(x,z,.12,p.y+.9,p.y+1.4,()=>{hit=1});if(hit){g.sfx('thud',.5);g.cam.shake=Math.max(g.cam.shake,.15);if(R()<.25)g.ui.bubble(p,pick(['آخ إيدي!','الطوفة أقوى مني!']),1.4)}}
  yell(c){const g=this.g;if((c.yt||0)>g.time)return;c.yt=g.time+5;g.ui.bubble(c,pick(['هيي! سيّارتي!','صاحي انت؟!','باتصل في الشرطة!']),2)}
  throw(){const g=this.g,p=g.player,k=p.weapon,aim=g.input.is('aim')||k===2,d=aim?g.cam.yaw:p.h;p.h=d;p.cool=k===1?.75:.5;p.play(k===1?'toss':'aim',.06);p.t=0;p.ph=0;let dir=d,pt=aim?g.cam.pitch+.12:.10;const t=g.peds.nearest(p.x+Math.cos(d)*9,p.z+Math.sin(d)*9,9,o=>!o.hide&&o.grp!=='K'&&Math.abs(wrap(Math.atan2(o.z-p.z,o.x-p.x)-d))<.22);if(t){const L=hy(t.x-p.x,t.z-p.z);dir=Math.atan2(t.z+t.vz*L/20-p.z,t.x+t.vx*L/20-p.x);pt=(t.y-p.y)/L+L*.0075-.02}
    this.after_(k===1?.23:.06,()=>{const v=k===1?17:34,c=Math.cos(pt);g.peds.toss(p.x+Math.cos(dir)*.5,p.y+1.55,p.z+Math.sin(dir)*.5,Math.cos(dir)*v*c,Math.sin(pt)*v+(k===1?1:.3),Math.sin(dir)*v*c,k);g.sfx(k===1?'whoosh':'sling',.8)})}
  // ---------------------------------------------------------------- the blow lands
  /** k: how hard; h: direction */
  blow(q,h,k=1,o={}){const g=this.g,p=g.player,hu=g.harm,low=q.st==='fall';this.lastB=g.time;if(q.died)return;if(q.kind==='police'&&q.dear&&g.emerg.enlist(q))q.dear=0;
    if(q.enemy){g.sfx('thud',.8);g.cam.shake=Math.max(g.cam.shake,.35);for(const m of g.mods)m.punched&&m.punched(q);return}
    if(this.dear(q)){g.sfx('cloth',.5);p.play('idle',.25);q.look2=0;if(g.time>(this.dT||0)){this.dT=g.time+5;g.ui.bubble(p,pick(['لا… ما تطاوعني إيدي','أستغفر الله… شفيني أنا؟']),2);this.after_(1.1,()=>{if(!q.dead)g.peds.speak(q,pick(['جاسم! شفيك؟!','استهد بالله يا جاسم','عيب يا جاسم! هاذا أنا!']),2.4)});g.rep(-1,'استهد بالله')}return}
    if(g.hush){this.house(q);return}
    if(q.grp==='K'){g.sfx('cloth',.5);this.free(q);q.st='flee';q.tm=6;q.fx=p.x;q.fz=p.z;g.peds.speak(q,'hitK');if(g.time>(this.kT||0)){this.kT=g.time+6;g.rep(-4,'هذا ياهل!');g.police&&g.police.add(3);this.stand(q,'defK',1)}return}
    // an officer on his guard takes it on the stick
    if(q.kind==='police'&&q.cf&&q.st==='chase'&&!o.thrown&&!(q.cf.wind>0)&&R()<.2+.05*g.police.stars){g.sfx('metal',.35,0,q.x,q.z);g.sfx('cloth',.8);q.play('guard',.05);q.cf.cool=Math.min(q.cf.cool,.12);hu.cop(q);hu.take(q,1,{part:.3});return}
    g.sfx('slap',.9,0,q.x,q.z);g.sfx('thud',.7);g.cam.shake=Math.max(g.cam.shake,.35);g.fx.dust(q.x,q.y+1.35,q.z,2,.35);g.S.stat.blows=(g.S.stat.blows||0)+1;const cop=q.kind==='police',was=q.foe,end=hu.take(q,k,o);if(cop)hu.cop(q);else if(!was&&!low)g.offence&&g.offence(q.grp==='F'?'woman':'hit',3,q);q.yields=0;
    if(end===2){hu.die(q,h,p);return}if(end===1){if(!q.ko){hu.out(q,h,p);if(!cop)g.offence('ko',3,q);if(!was)this.crowd(q.x,q.z,q)}else q.tm=Math.max(q.tm,20);return}if(low){q.tm=Math.max(q.tm,.8);return}if(cop&&g.time<(q.firm||0)){q.vx+=Math.cos(h)*.9;q.vz+=Math.sin(h)*.9;return}
    if(q.grp==='F'){this.free(q);q.st='stun';q.tm=.55;q.by=p;q.vx=Math.cos(h)*2;q.vz=Math.sin(h)*2;q.play('flinch',.06);q.next_='woman';this.stand(q,'defF',2);this.crowd(q.x,q.z,q);return}
    const f=q.foe;q.blows=(q.blows||0)+k;if(f)f.give-=k;const down=o.down||(cop?R()<.07*k:f?f.give<=0||R()<.16*k:q.blows>=3.4||R()<.14+.13*q.blows);this.free(q,!!f||cop);if(cop){const F=q.cf;if(F){F.wind=F.aim=0;F.cool=.06+R()*.3}q.firm=g.time+1.9}q.by=p;q.next_=null;
    if(down){g.peds.hit(q,Math.cos(h)*2.7,Math.sin(h)*2.7,3,p);q.tm=f&&f.give<=0?2.6:1.5+R()*.7}else{q.st='stun';q.tm=.34+R()*.16;q.vx=Math.cos(h)*(1.6+k);q.vz=Math.sin(h)*(1.6+k);q.play('flinch',.05);q.t=0;if(!f&&R()<.7)g.peds.speak(q,cop?'cop':'hitM',2)}
    if(!f)this.crowd(q.x,q.z,q)}
  /** out of his seat or his stroll; remembers what he was doing */
  free(q,keep){if(q.st==='seat'||q.ctl&&!q.foe){if(!q.was_)q.was_={st:q.st,ctl:q.ctl,act:q.act,fixed:q.fixed,home:q.home||[q.x,q.z,q.h],y:q.y};if(q.st==='seat'&&/sit|floor|eat|sip|phoneSit|drive/.test(q.act||'')){const p=this.g.player,d=hy(q.x-p.x,q.z-p.z)||1;q.x+=(p.x-q.x)/d*.25;q.z+=(p.z-q.z)/d*.25}}if(!keep)q.ctl=null;q.fixed=null;q.pal=null;q.still=0}
  /** he is on his feet again: what now? */
  up(q){const g=this.g,p=g.player;if(q.dead)return;const f=q.foe;if(f&&f.give>0&&!p.car){q.ctl=f.ctl;q.st='fight';return}if(f){g.harm.give(q);return}if(q.kind==='police'&&q.ctl&&g.police.stars){q.st='chase';return}if(q.beat&&q.hp<g.harm.full(q)*.55&&q.kind!=='police'&&!(p.room&&p.room.data.seller===q)&&R()<.5){g.harm.give(q);return}
    if(q.next_==='woman'){q.st='scold';q.tm=3;q.next=0;q.act='idle';g.peds.speak(q,'hitF',3);q.next_='flee';this.call(q,'c999',5);return}if(q.next_==='flee'){q.next_=null;q.st='flee';q.tm=6;q.fx=p.x;q.fz=p.z;return}
    if(q.kind==='police'){q.st='scold';q.tm=2;return}
    const r=(q.seed*7.31+q.blows*.13)%1,room=p.room,sell=room&&room.data.seller===q;if(sell){q.st='scold';q.tm=4;g.peds.speak(q,'out',3);this.call(q,'c999',3);this.ban(room);return}
    const w=q.kind==='worker'||q.kind==='cook'||q.kind==='mech';if(r<(w?.24:.46)&&!p.car)this.brawl(q);else if(r<.66){q.st='scold';q.tm=4.5;q.next=g.time+2.2;g.peds.speak(q,'hit',3)}else if(r<.86){q.st='flee';q.tm=7;q.fx=p.x;q.fz=p.z;g.peds.speak(q,'flee')}else{q.st='scold';q.tm=5;this.call(q,'c999',2)}}
  /** the end of a stagger or a fall */
  rose(q){const g=this.g,p=g.player,k=q.next_;if(g.harm.rose(q))return;if(q.kind==='police'&&q.ctl){q.next_=null;q.st='chase';return}if(k==='nudge'){q.next_=null;q.st='scold';q.tm=3.2;q.next=0;g.peds.speak(q,q.blows?'hit':'nudge',3);return}if(k==='scare'){q.next_=null;q.st='scold';q.tm=1.6;q.next=0;g.peds.speak(q,'careful',2);return}if(k==='limp'){q.next_=null;if(!this.settle(q)){q.st=q.way?'walk':'idle';q.tm=20}return}
    if(q.by===p&&(q.blows||q.foe||k)){this.up(q);return}q.st=q.by&&R()<.75?'scold':'flee';q.tm=q.st==='scold'?4.5:6;q.fx=p.x;q.fz=p.z;g.peds.speak(q,q.st==='scold'?'hit':'flee',3);if(q.st==='scold')q.next=g.time+2.4}
  /** back to what he was doing before */
  settle(q){q.blows=0;q.foe=null;q.next_=null;const w=q.was_;if(w){q.was_=null;q.fixed=w.fixed;if(w.ctl){q.ctl=w.ctl;q.st='idle';q.tm=9;q.act='idle';return true}q.home_=w;q.st='home';q.tm=6;return true}return false}
  // ---------------------------------------------------------------- he hits back
  brawl(q){const g=this.g,p=g.player;const f=q.foe={give:2.6+q.seed*2.6,cool:.3+R()*.5,wind:0,t:0,n:0};q.fixed=null;g.peds.speak(q,'fightM',2.4);f.ctl=(b,dt)=>{f.t+=dt;f.cool-=dt;const d=hy(p.x-b.x,p.z-b.z);b.h=wrap(b.h+wrap(Math.atan2(p.z-b.z,p.x-b.x)-b.h)*Math.min(1,dt*8));
      if(p.car||d>24||p.hp<=16||f.t>32){this.calm(b,p.hp<=16?'scold':d>20?'scold':'sep');return}
      if(p.state==='fall'){b.vx=b.vz=0;b.play('guard',.25);return}
      if(f.wind>0){f.wind-=dt;b.vx*=.8;b.vz*=.8;b.ph=clamp(1-f.wind/.34,0,1);if(f.wind<=.14&&!f.hit){f.hit=1;if(d<1.5&&p.state==='foot'){g.sfx('thud',.85);p.hurt(4+R()*4,'fist');g.cam.shake=Math.max(g.cam.shake,.5);p.vx+=Math.cos(b.h)*2;p.vz+=Math.sin(b.h)*2;p.anim!=='punch'&&p.play('flinch',.05);if(R()<.10)p.knock(Math.cos(b.h)*3,Math.sin(b.h)*3,1.0)}else g.sfx('whoosh',.4,0,b.x,b.z);f.n++}if(f.wind<=0){f.cool=.55+R()*.9;b.play('guard',.2)}return}
      if(d<1.28&&f.cool<=0){f.wind=.34;f.hit=0;b.play('punch',.07);b.t=0;b.ph=0;return}
      if(d>1.1)walk(g,b,p.x,p.z,d>5?4.4:d>2?3:1.7,dt,1.0);else{b.vx*=.7;b.vz*=.7;b.play('guard',.25)}};q.ctl=f.ctl;q.st='fight';this.fx_=[q.x,q.z];this.sepAt=g.time+7+R()*5}
  calm(q,key,flee){const g=this.g,p=g.player;q.foe=null;q.ctl=null;if(key&&SAY[key])g.peds.speak(q,key,2.8);if(flee){q.st='flee';q.tm=7;q.fx=p.x;q.fz=p.z}else{q.st='scold';q.tm=2.6;q.next=0}}
  // ---------------------------------------------------------------- the others
  /** men nearby step in for somebody who cannot hit back */
  stand(q,key,n){const g=this.g;let k=0;for(const m of[...g.peds.l].sort((a,b)=>hy(a.x-q.x,a.z-q.z)-hy(b.x-q.x,b.z-q.z))){if(m===q||m.grp!==''||m.foe||m.enemy||m.st==='fall'||m.kind==='police'||this.dear(m)||hy(m.x-q.x,m.z-q.z)>15)continue;this.free(m);m.blows=0;const t=.3+k*.5;this.after_(t,()=>{if(m.dead||m.st==='fall')return;this.brawl(m);g.peds.speak(m,key,2.6)});if(++k>=n)break}}
  /** people around a fight: some go between, some film, some run, somebody rings the police */
  crowd(x,z,q){const g=this.g,p=g.player;if(g.time<(this.ct||0))return;this.ct=g.time+7;let call=0,sep=0;for(const m of[...g.peds.l]){if(m===q||m.foe||m.enemy||m.yields||m.st==='fall'||m.st==='flee'||m.hide||m.ctl&&m.kind==='police'||this.dear(m))continue;const d=hy(m.x-x,m.z-z);if(d>20)continue;const seat=m.st==='seat',own=p.room&&p.room.data.seller===m;
        if(m.grp==='K'){if(!seat){m.st='flee';m.tm=5;m.fx=x;m.fz=z}continue}
        if(own){this.after_(.7,()=>{if(!m.dead&&m.st!=='fall'){g.peds.speak(m,'out',3);m.act0=m.act;m.play('scold',.2)}});this.call(m,'c999',4+R()*3);call=1;this.ban(p.room);continue}
        if(!call&&d>3&&m.grp!=='W'&&R()<.5){call=1;this.call(m,'c999',3+R()*3);if(!seat){m.st='watch';m.wx=x;m.wz=z;m.tm=9;m.act='phone'}continue}
        if(seat){if(R()<.3)this.after_(.5+R(),()=>!m.dead&&m.st==='seat'&&g.peds.speak(m,'sep',2.4));continue}
        if(m.fixed)continue;if(m.grp===''&&sep<2&&d<13){sep++;m.sep=1;m.st='watch';m.wx=x;m.wz=z;m.tm=14;m.act='hands';m.go=2.1;continue}
        if(R()<.45||m.grp==='F'&&R()<.5){m.st='flee';m.tm=4+R()*3;m.fx=x;m.fz=z;if(R()<.4)g.peds.speak(m,'flee')}else{m.st='watch';m.wx=x;m.wz=z;m.tm=6+R()*6;m.act=R()<.4?'phone':'idle'}}
    if(!call&&g.peds.l.length>2){const m=g.peds.l.filter(m=>m!==q&&!m.foe&&!m.enemy&&m.grp!=='K'&&m.st!=='fall'&&!this.dear(m)).sort((a,b)=>hy(a.x-x,a.z-z)-hy(b.x-x,b.z-z))[0];if(m&&hy(m.x-x,m.z-z)<26)this.call(m,'c999',5)}}
  /** somebody rings 999: t seconds until he is through, then the report counts */
  call(m,key,t,heat=8){if(this.calls.some(c=>c.m===m||c.key===key&&key==='c999'))return;this.calls.push({m,key,t,heat,say:0});}
  /** in a place of worship nobody gets hit: they hold him and walk him out */
  house(q){const g=this.g,p=g.player;if(this.outing)return;this.outing=1;p.cool=3;p.lock=2.4;const M=[q,...g.peds.l.filter(m=>m!==q&&m.grp!=='K'&&hy(m.x-p.x,m.z-p.z)<9)].slice(0,3),mat=/matam/.test(g.rooms.cur?.def.key||g.rooms.cur?.def.kind||'');g.sfx('cloth',.7);p.play('hands',.2);
    M.forEach((m,i)=>this.after_(.25+i*.7,()=>!m.dead&&g.peds.speak(m,mat?pick(['أستغفر الله! احنا في مأتم!','احترم المكان يا خوي','قوم وياي برّع، واستهد بالله']):'house',2.4)));g.rep(-10,'في مكان عبادة؟');this.after_(2.1,async()=>{await g.rooms.leave();this.outing=0;g.ui.hint('طلّعوك بهداوة. استهد بالله، وسلّم عليهم المرّة الياية');p.cool=1})}
  // ---------------------------------------------------------------- shops remember
  pid(r){return r&&r.door?(r.door.pid>=0?'p'+r.door.pid:'d'+Math.round(r.door.x)+','+Math.round(r.door.z)):''}
  ban(r){const S=this.g.S;if(!r||!r.data.seller)return;(S.ban||(S.ban={}))[this.pid(r)]=S.day}
  /** true: the seller does not serve him today. Says sorry and pays: all is well */
  async banned(r){const g=this.g,S=g.S,k=this.pid(r);if(!S.ban||!(k in S.ban))return false;if(S.day>S.ban[k]+2){delete S.ban[k];return false}const q=r.data.seller;if(q&&(q.st==='fall'||q.st==='stun'))return true;if(q)g.peds.speak(q,'banned',3);const i=await g.ui.menu({title:'البيّاع زعلان منك',sub:'آخر مرّة صارت هوشة في المحل',items:[{t:'اعتذر وادفع الضرر',s:'٥ د.ب',i:'cash',off:!g.can(5)},{t:'خلاص، بطلع',i:'exit'}]});if(i===0&&g.spend(5,'اعتذار للمحل')){delete S.ban[k];g.rep(2,'الاعتذار من شيم الكرام');if(q)g.ui.bubble(q,pick(['العفو عند المقدرة… تفضّل','خلاص، حصل خير. شنو تبي؟']),3);return false}return true}
  // ---------------------------------------------------------------- police in the shop
  raid(r){const g=this.g;if(this.in_&&this.in_.some(m=>!m.dead&&!m.ko)||!r||g.rooms.cur!==r)return;const e=r.k.exit||{x:0};this.in_=(this.in_||[]).filter(m=>!m.dead);g.sfx('ping',.5);for(let i=0;i<2;i++){const[x,z]=r.W((e.x||0)+(i?.55:-.35),.75+i*.55),m=g.peds.make('police',x,z,r.H(0),{y:r.y+.3,keep:true});m.y=m.gy=r.y;m.fixed=null;m.st='chase';m.ctl=(b,dt)=>g.harm.officer(b,dt);this.in_.push(m)}g.police.inside=this.in_;g.ui.hint('الشرطة دخلت المحل!')}
  /** he runs into a shop: whoever was close behind comes in too */
  inside(r){const P=this.g.police;this.in_=null;if(P){P.inside=null;if(P.stars&&!P.hid&&!this.g.cut&&P.units.some(u=>this.g.dist(u.c.x,u.c.z)<60))this.rd=3+R()*3}}
  outside(){this.in_=null;this.rd=0;const P=this.g.police;if(P){P.inside=null;if(P.stars)P.call=.4}}
  // ---------------------------------------------------------------- a car comes: does he notice?
  /** called for everybody near the player's car. Children always notice in time */
  aware(p,car,d,dt){const g=this.g,sp=car.speed;if(sp<1.5)return;const vx=car.vx/sp,vz=car.vz/sp,dx=p.x-car.x,dz=p.z-car.z,f=dx*vx+dz*vz-car.t.L/2,w=-dx*vz+dz*vx,kid=p.grp==='K',lane=Math.abs(w)<car.t.W/2+(kid?1.5:.62),tt=f/sp;
    if(f<-.6||!lane){if(p.rt>0)p.rt=0;return}if(p.rt>0){p.rt-=dt;if(p.rt<=0)this.jump(p,w,vx,vz,tt,kid);return}
    if(g.time<(p.no||0)||tt>(kid?2.8:1.9)&&f>(kid?7:3))return;p.no=g.time+4.5;if(kid){p.rt=.02;return}
    const look=Math.cos(wrap(Math.atan2(-dz,-dx)-p.h)),see=.58+.24*look+(g.time-(g.honkT??-9)<1.7?.34:0)+(car.siren?.4:0)-(p.act==='phone'&&p.st==='idle'||p.st==='watch'&&p.act==='phone'?.3:0)-clamp((sp-13)/22,0,.28)-(g.night>.4&&!car.lamps?.18:0);if(R()>=see)return;
    if(R()<.13){p.st='stun';p.tm=Math.min(1.6,tt+.4);p.next_='scare';p.play('hands',.12);return}p.rt=.10+R()*.55}
  jump(p,w,vx,vz,tt,kid){const g=this.g;let q=Math.sign(w)||(R()<.5?1:-1);if(Math.abs(w)<.7&&g.phys.ray(p.x,p.y+.9,p.z,p.x-vz*q*1.7,p.y+.9,p.z+vx*q*1.7)<1)q=-q;this.free(p);p.st='dodge';p.dx=-vz*q;p.dz=vx*q;p.tm=kid?.9:.5+R()*.3;p.fast=kid?7.4:tt<.5?5.6:4.2;p.pal=null;if(kid||tt<.45){p.vx=p.dx*p.fast*.8;p.vz=p.dz*p.fast*.8;p.play('air',.08)}if(R()<.6)g.peds.speak(p,'careful')}
  /** touched by a slow bumper */
  nudge(c,b,rv){const g=this.g;if(b===g.player||b.ctl||b.fixed==='safe'||b.st==='fall'||b.st==='hurt'||g.time<(b.nT||0))return;b.nT=g.time+2.5;if(b.grp==='K'){b.rt=.01;return}this.free(b);b.vx+=c.vx*.6;b.vz+=c.vz*.6;b.st='stun';b.tm=.35;b.next_='nudge';b.by=g.player;b.play('flinch',.06);g.sfx('thud',.35,0,b.x,b.z);g.rep(-.5)}
  // ---------------------------------------------------------------- knocked down by a car
  /** v: speed of the car in m/s */
  ran(c,b,v,mine){const g=this.g;if(b.grp==='K'){b.st='dodge';b.tm=.8;b.fast=7;const q=hy(c.vx,c.vz)||1,w=-(b.x-c.x)*c.vz/q+(b.z-c.z)*c.vx/q,s=Math.sign(w)||1;b.dx=-c.vz/q*s;b.dz=c.vx/q*s;b.vx=b.dx*8;b.vz=b.dz*8;b.play('air',.05);g.peds.speak(b,'hitK');return false}
    this.free(b);b.foe=null;g.peds.hit(b,c.vx*.72,c.vz*.72,v,mine?g.player:null);if(v<5){b.tm=1.5+R();b.next_='nudge'}else if(v<8.5){b.tm=3.4+R()*2;b.next_=null}else{b.tm=5;b.bad=1}const F=g.harm.full(b),w=(b.hp??F)-(v>7?(v-7)*9:2);b.hp=Math.max(w,mine&&b.kind!=='police'?0:F*.25);const gone=b.hp<=0;if(gone)g.harm.die(b,Math.atan2(c.vz,c.vx),g.player,'car');
    if(!mine)return true;c.dmg=Math.min(5,(c.dmg||0)+v*.02);if(v<5){g.rep(-1);return true}g.rep(gone?-10:v<8.5?-3:-5);const cop=g.traffic.cars.some(q=>q.type.startsWith('police')&&q.ai&&g.dist(q.x,q.z)<60),near=this.acc.filter(a=>g.time-a.at<22);
    if(cop||near.length>=1)g.police.add(11*clamp(v/9,.7,1.8));const a={b,c,at:g.time,t:0,v,x:b.x,z:b.z,n:0,bad:gone?1:b.bad};if(gone)g.police.add(6);this.acc.push(a);return true}
  /** the accident scene: a ring of people, a call, help or flight */
  scene(a,dt){const g=this.g,p=g.player,b=a.b;a.t+=dt;if(b.dead||a.end){if(b.dead&&!a.end&&!a.help)a.end=1;return false}a.x=b.x;a.z=b.z;const d=g.dist(a.x,a.z);
    if(!a.ring&&a.t>1.1){a.ring=1;let k=0;const L=g.peds.l.filter(m=>m!==b&&!m.fixed&&!m.ctl&&m.grp!=='K'&&(m.st==='walk'||m.st==='idle'||m.st==='watch')&&hy(m.x-a.x,m.z-a.z)<(a.bad?34:17)).sort((m,n)=>hy(m.x-a.x,m.z-a.z)-hy(n.x-a.x,n.z-a.z));for(const m of L){if(k>=(a.bad?6:3))break;if(R()<.25)continue;k++;m.pal=null;m.st='watch';m.wx=a.x;m.wz=a.z;m.tm=16+R()*9;m.go=2.0+R()*1.1;m.act=pick(['idle','hands','idle','talk'])}a.men=L.slice(0,7)}
    if(a.ring&&a.t>2.4&&!a.said){a.said=1;const m=(a.men||[]).filter(m=>!m.dead&&m.st==='watch');if(m[0]&&a.bad){m[0].act='phone';g.peds.speak(m[0],'c999a',3.4);if(!a.amb&&g.emerg&&g.emerg.free('amb'))this.after_(3,()=>{if(!a.end&&!a.amb&&!a.ride&&!b.dead&&(b.st==='hurt'||b.died)){b.amb=a.amb=1;g.emerg.call(a)}})}if(m[1])this.after_(1.6,()=>!m[1].dead&&g.peds.speak(m[1],'crowd',3))}
    if(a.bad&&a.t>5&&(a.say=(a.say||0)-dt)<0){a.say=6+R()*4;if(!b.dead&&b.st==='hurt')g.peds.speak(b,'ouch',3);const m=(a.men||[]).filter(m=>!m.dead&&m.st==='watch');if(m.length)this.after_(2.6,()=>{const q=pick(m);!q.dead&&g.peds.speak(q,'crowd',2.8)})}
    if(!a.help&&!a.ran&&d>(a.bad?46:60)&&a.t>1.5){a.ran=1;if(a.bad){g.rep(-6,'هربت من حادث!');g.police.add(15);g.ui.hint('هربت من حادث… الناس خذت رقم السيارة')}else if(R()<.35)g.police.add(5)}
    if(a.bad&&!a.help&&!a.told&&a.t>10&&d<46){a.told=1;g.police.add(b.died?20:10.5);g.ui.toast(b.died?'الناس بلّغت. خلّك مكانك واتصل في ٩٩٩':'الناس بلّغت. ساعد المصاب والموضوع يعدّي','heart')}
    if(a.bad&&a.t>34&&b.st==='hurt'&&!a.amb){a.end=1;this.rise(b)}return!a.end&&(a.t<90||a.amb&&a.t<300)}
  rise(b){if(b.dead||b.died||b.ko)return;if(b.beat&&!b.told){b.told=1;this.after_(5,()=>{if(!b.dead&&b.st!=='fall')this.call(b,b.robbed?'c999r':'c999',4,8)})}b.bad=0;b.st='stun';b.tm=.9;b.next_='limp';b.play('idle',.9);b.v0=.7}
  /** somebody lies there: what the player can do about it */
  near(){const g=this.g,p=g.player;if(p.car||p.room||p.state!=='foot'||p.act)return null;let b=null,bd=3.1;for(const a of this.acc){if(a.help||a.end||!a.bad||a.b.dead)continue;const d=g.dist(a.x,a.z);if(d<bd){bd=d;b=a}}return b}
  async aid(a){const g=this.g,S=g.S,b=a.b,c=g.last&&!g.last.sunk&&hy(g.last.x-a.x,g.last.z-a.z)<40&&!g.last.t.sea&&!g.last.t.air?g.last:null;const i=await g.ui.menu({title:'شلونك؟ تسمعني؟',sub:'المصاب يعوره ريله وما يقدر يقوم',items:[a.amb?{t:'طمّنه وخلّك يمّه',s:'الإسعاف في الطريق',i:'heart'}:{t:'اتصل في الإسعاف ٩٩٩',s:'وانطر وياه لين يوصلون',i:'phone'},{t:'ودّه المستشفى بالسيارة',s:c?'يركب وياك لأقرب طوارئ':'ما في سيارة قريبة',i:'car',off:!c},{t:'اعتذر له وعطه ٢٠ د.ب',s:'يتعالج على حسابك',i:'cash',off:!g.can(20)}]});if(i<0||b.dead)return;a.help=1;const ok=()=>{if(g.police.stars<3)g.police.clear(a.mine===0?'':'الشرطة سجّلت الحادث، وما دام وقفت وساعدت انتهى الموضوع')};
    if(i===0&&a.amb){g.ui.bubble(g.player,'لا تخاف، الإسعاف في الطريق وأنا وياك',3);g.rep(4,'وقفت وساعدت');ok()}
    else if(i===0){g.player.play('phone',.2);g.ui.bubble(g.player,'ألو ٩٩٩؟ في مصاب هني، تكفون بسرعة',3);g.rep(4,'وقفت وساعدت');ok();if(g.emerg&&g.emerg.call){a.amb=1;g.emerg.call(a)}else this.after_(9,()=>{g.peds.speak(b,'thanks',3);a.end=1;this.rise(b)});this.after_(2.6,()=>{if(g.player.anim==='phone')g.player.play('idle',.3)})}
    else if(i===1){g.emerg&&g.emerg.cancel(b);g.rep(3,'فزعت له');ok();b.hide=true;b.keep=true;b.st='ride';a.ride=c;g.sfx('cardoor',.7,0,c.x,c.z);const h=this.clinic(a.x,a.z);if(h){a.to=h;g.gps&&g.gps.set(h.x,h.z,h.n,true);g.ui.hint('سوق للطوارئ: '+h.n)}}
    else if(g.spend(20,'علاج المصاب')){g.emerg&&g.emerg.cancel(b);g.peds.speak(b,'thanks',3.4);g.rep(2);ok();this.after_(1.5,()=>{a.end=1;this.rise(b)})}}
  clinic(x,z){const g=this.g,P=g.world.P;let b=null,bd=1e9;for(const s of[['مستشفى الملك حمد',5111,-11795],['مجمع السلمانية الطبي',2305,-6700]]){const d=hy(s[1]-x,s[2]-z);if(d<bd){bd=d;b={n:s[0],x:s[1],z:s[2]}}}if(P)for(const o of P.near([110],x,z,{R:9000,n:12,ty:[3]})){const n=P.name(o.i);if(/مستشفى|hospital/i.test(n)&&o.d<bd-300){bd=o.d;b={n,x:P.x[o.i],z:P.z[o.i]}}}return b}
  ride(a,dt){const g=this.g,b=a.b,c=a.ride,p=g.player;b.x=c.x;b.z=c.z;b.y=c.y;const d=hy(a.to.x-c.x,a.to.z-c.z);if(c.sunk||c.hp<=0||g.dist(c.x,c.z)>120){a.end=1;b.hide=false;b.keep=false;this.out(b,c);return}if(d<75&&c.speed<1.2){a.end=1;this.out(b,c);g.rep(7,'الله يجزاك خير');g.peds.speak(b,'thanks',3.6);g.gps&&g.gps.t&&g.gps.clear();if(a.pay){g.money(a.pay,'من أهل المصاب')}}}
  out(b,c){const s=c.t.W/2+.7;b.hide=false;b.keep=false;b.x=c.x-Math.sin(c.yaw)*s;b.z=c.z+Math.cos(c.yaw)*s;b.y=this.g.phys.ground(b.x,b.z,c.y+.8,{}).h;b.bad=0;b.st='stun';b.tm=.6;b.next_='limp';b.v0=.75;b.h=c.yaw+PI/2}
  // ---------------------------------------------------------------- every frame
  update(dt){const g=this.g,p=g.player;if(this.T.length){const L=this.T;this.T=[];for(const q of L){q[0]-=dt;if(q[0]<=0)q[1]();else this.T.push(q)}}
    for(let i=this.calls.length-1;i>=0;i--){const c=this.calls[i],m=c.m;if(m.dead||m.st==='fall'||m.st==='stun'){this.calls.splice(i,1);continue}c.t-=dt;if(c.t<2.6&&!c.say){c.say=1;g.peds.speak(m,c.key,2.6);if(m.st==='seat'||m.st==='watch')m.play('phone',.2);else if(!m.ctl){m.st='watch';m.wx=p.x;m.wz=p.z;m.tm=4;m.act='phone'}}if(c.t<=0){this.calls.splice(i,1);if(m.st==='seat')m.play(m.act||'idle',.3);if(!g.police.quiet){const was=g.police.stars;g.police.add(was?c.heat*.5:Math.max(c.heat,10.2-g.police.heat));if(!was&&g.police.stars)g.ui.toast('انبلّغ عليك في ٩٩٩','shield');if(p.room&&g.police.stars)this.rd=8+R()*6}}}
    if(this.rd>0&&(this.rd-=dt)<=0){this.rd=0;if(p.room&&g.police.stars)this.raid(p.room)}
    // a neighbour steps between two men who fight
    if(this.sepAt&&g.time>this.sepAt){const F=g.peds.l.filter(q=>q.foe),S=g.peds.l.find(q=>q.sep&&!q.dead&&q.st==='watch'&&g.dist(q.x,q.z)<7);if(!F.length)this.sepAt=0;else if(S){this.sepAt=0;S.sep=0;g.peds.speak(S,'sep',3);for(const q of F)this.after_(.8,()=>!q.dead&&q.foe&&this.calm(q,null));p.cool=Math.max(p.cool,.8)}else this.sepAt=g.time+2.5}
    const c=this.bell;if(c){c.alarm-=dt;if((c.bt=(c.bt||0)-dt)<=0){c.bt=.55;c.lamps^=1;g.sfx('horn',.35,c.id%5,c.x,c.z)}if(c.alarm<=0){c.alarm=0;c.lamps=0;this.bell=null}}
    for(let i=this.acc.length-1;i>=0;i--){const a=this.acc[i];if(a.ride&&!a.end)this.ride(a,dt);else if(!this.scene(a,dt)&&(a.end||a.t>(a.amb?300:90)))this.acc.splice(i,1)}}
  prompt(){const a=this.near();return a?[['use',a.b.died?'اتصل في ٩٩٩':'ساعد المصاب',a.b.died?'phone':'heart']]:null}
  use(){const a=this.near();if(!a)return false;if(a.b.died)this.own(a);else this.aid(a);return true}
  /** an accident, and he is dead: the driver rings and stays where he is */
  own(a){const g=this.g,p=g.player;a.help=1;p.play('phone',.2);g.ui.bubble(p,'ألو ٩٩٩؟ في مصاب هني، تكفون بسرعة',3);this.after_(2.7,()=>{if(p.anim==='phone')p.play('idle',.3);if(!a.amb&&!a.b.amb){a.b.amb=a.amb=1;g.emerg.call(a)}if(g.police.stars<3){g.police.clear();g.rep(3);g.ui.toast('وقفت مكانك وبلّغت. الحادث انسجّل، والتأمين يكمّل','phone')}})}
  horn(){this.g.honkT=this.g.time}
  blips(){return this.acc.filter(a=>a.bad&&!a.help&&!a.end).map(a=>({x:a.x,z:a.z,i:'heart',c:'#b3203a',r:8}))}
}
