// What a beating leads to: somebody weakens, lies there out cold, and in the end he dies. Whoever gives up or lies there can be robbed.
// And the officers: they strike back, call for more, and in the end they are the stronger ones. Children, family and the people of the story stay out of it.
import{wrap,clamp}from'./camera.js';
import{walk,round}from'./script.js';
import{route,onRoute}from'./nav.js';
import{SAY,say}from'./talk.js';
const R=Math.random,hy=Math.hypot;
Object.assign(SAY,{
  mercy:['خلاص خلاص! خذ اللي تبيه!','لا تضربني! خذ البوك كله!','والله ما عندي غيرها، خذها وخلّني!','الله يخلّيك، عندي عيال!','خذ خذ! بس ابعد عني!'],
  mercyF:['خذ الشنطة كلها، بس لا تقرّب!','خذ الفلوس وروح! حسبي الله عليك!','لا تضربني! خذ اللي تبيه!'],
  no:['تسرقني أنا؟! تخسي!','ما عندي شي، روح اشتغل!','فلوسي من عرق جبيني، ما تاخذها!','صاحي انت؟! في نص الشارع؟!'],
  noF:['ابعد عني لا أصارخ!','ما تستحي تسرق حرمة؟!'],
  rob:['طلّع اللي عندك!','هات البوك!','فلوسك، وبسرعة!','لا تسوي فيها بطل. هات!'],robF:['هاتي الشنطة!','طلّعي اللي عندج!'],
  dead:['مات! الريّال مات!','ذبحه! ذبحه!','الحقوا! ما يتنفّس!','انحاشوا! هذا مجرم!','يا ويلي! ذبح الريّال!'],slain:['ماتت! الحرمة ماتت!','ذبحها! ذبحها!'],
  c999k:['ألو ٩٩٩؟ في واحد انذبح هني! بسرعة!','ألو الشرطة؟ ذبح ريّال جدّامي!'],c999r:['ألو الشرطة؟ انسرقت! خذ فلوسي!','ألو ٩٩٩؟ ضربني وسرقني!'],
  dazed:['آه… راسي… وين أنا؟','شصار؟… وين بوكي؟','آخ… كل شي يدور…'],guilt:['يا ويلي… شسويت أنا؟!','ما كنت أبي أذبحه…','قوم… تكفى قوم…'],
  copf:['تمد إيدك على الشرطة؟!','نزّل إيدك! آخر تحذير!','لا تقاوم! ما لك مفر!'],copa:['إسناد! محتاج إسناد هني!','من الدورية للعمليات: المشتبه يقاوم، أرسلوا إسناد!'],
  copz:['ثبّت مكانك والا بستخدم الصاعق!','آخر إنذار! الصاعق جاهز!'],copg:['امسكه! امسكه زين!','خلاص، لا تتحرّك!','إيدك ورا ظهرك!'],
  got:['خلصت السالفة. يالله ويانا المركز','انت مقبوض عليك. ولا كلمة','حتى الأبطال يتعبون. قوم ويانا'],
  medd1:['لا حول ولا قوة إلا بالله… ما في نبض'],medd2:['الله يرحمه ويغفر له'],medd3:['الله يرحمها ويغفر لها']});
/** dinars somebody carries: from, to */
const PURSE={bisht:[60,140],thobe:[14,58],shmagh:[10,42],plain:[6,28],casual:[5,34],clerk:[8,30],sport:[1,6],worker:[2,9],builder:[2,8],sweeper:[1,5],cook:[2,9],mech:[3,12],diver:[1,4],abaya:[8,40],abaya2:[12,60],lady:[10,45]};
const SAFE={police:1,medic:1,fireman:1};
/** the strength of a person when nothing has happened to him */
export const full=q=>q.hp0||(q.hp0=Math.round((q.kind==='police'?150:q.old?66:q.grp==='F'?78:q.grp==='W'?112:100)*(.86+.28*(q.seed??.5))));
export class Harm{
  constructor(g){this.g=g;g.harm=this;this.men=[];this.begin()}
  begin(){this.resist=-9;this.swung=-9;this.sheet={};this.last={};this.men.length=0;this.bar=null;this.zt=0;this.out_=0}
  /** the chase is over */
  over(){this.resist=-9;this.last=this.sheet;this.sheet={};this.men.length=0;this.zt=0}
  full(q){return full(q)}
  tip(k,t,s=9){const F=this.g.S.flags;if(F[k])return;F[k]=1;this.g.ui.hint(t,s)}
  /** where the body of somebody who lies on his back is */
  mid(q){const s=.85*(q.look?.scale||1);return[q.x-Math.cos(q.h)*s,q.z-Math.sin(q.h)*s]}
  // ---------------------------------------------------------------- strength
  /** one blow of the player. 0: he stands it, 1: out cold, 2: dead. Officers never die; a slipper or a pebble does not kill */
  take(q,k,o={}){const S=this.g.S,F=full(q),low=q.st==='fall'||q.st==='hurt';if(q.hp===undefined)q.hp=F;q.beat=1;let d=(o.thrown?o.thrown===1?5:10:k>1.3?21+R()*6:12.5+R()*4.5)*(o.part||1)*(o.thrown?1:1+clamp(((S.fit??18)-18)/82,0,1)*.35);if(low)d*=1.15;let m=q.hp-d;if(o.thrown)m=Math.max(m,Math.min(q.hp,F*(o.thrown===1?.30:.15)));const cop=q.kind==='police';if(cop)m=Math.max(m,1);else if(!low)m=Math.max(m,3);/* on his feet he goes down first */q.hp=m;this.show(q);
    if(!cop&&!q.grp)this.tip('hitTip','إذا طاح أو استسلم يطلع لك زر تاخذ فيه فلوسه. وإذا كمّلت عليه يموت، والشرطة تييك',10);return cop?m<=F*.14?1:0:m<=0?2:m<=F*.22?1:0}
  /** out cold: he lies there for half a minute, then he sits up by himself */
  out(q,h,p){const g=this.g,cop=q.kind==='police';g.fight.free(q,cop);q.foe=null;q.next_=null;q.yields=0;q.ko=1;q.shut=1;q.blows=0;q.mo=0;if(q.st!=='fall'){if(q.st==='hurt')q.st='idle';g.peds.hit(q,Math.cos(h)*2.3,Math.sin(h)*2.3,3,p)}q.tm=24+R()*14;q.by=p;
    if(cop){this.sheet.down=(this.sheet.down||0)+1;g.police.add(11);this.tip('copTip','الشرطي طاح، بس بيطلبون إسناد. انحاش قبل لا يزيدون!');const m=this.men.find(m=>m!==q&&!m.dead&&m.st!=='fall');if(m){m.quiet=0;g.fight.after_(.6,()=>!m.dead&&g.peds.speak(m,'copa',3));g.police.call=Math.min(g.police.call,1.4)}return}
    if(p===g.player){this.sheet.ko=(this.sheet.ko||0)+1;if(!p.room)g.fight.after_(7+R()*4,()=>{if(q.ko&&!q.dead&&!q.amb&&this.seen(q,30).length&&g.emerg.free('amb'))this.ambulance(q)})}}
  /** he comes round */
  woke(q){const g=this.g;q.ko=0;q.shut=0;q.hp=Math.max(q.hp||0,full(q)*(q.kind==='police'?.6:.45));q.blows=0;q.vx=q.vz=0;if(q.kind==='police'){q.st='stun';q.tm=1.3;q.next_=null;return}q.st='hurt';q.tm=3.4;q.play('dizzy',.9);g.fight.after_(1,()=>!q.dead&&q.st==='hurt'&&g.peds.speak(q,'dazed',3))}
  /** fight.js asks when somebody gets up; true: this was mine */
  rose(q){if(q.died){q.st='fall';q.tm=1e9;q.play('fall',.01);return true}if(q.ko){this.woke(q);return true}return false}
  die(q,h,p,why){const g=this.g,S=g.S,car=why==='car';g.fight.free(q);q.foe=q.next_=null;q.yields=0;q.ko=0;q.died=1;q.hp=0;q.shut=1;q.still=1;q.bad=0;q.look2=0;q.mo=0;if(q.st==='hurt')q.st='idle';if(q.st!=='fall')g.peds.hit(q,Math.cos(h)*2.5,Math.sin(h)*2.5,3,p);q.tm=1e9;this.show(q);if(p!==g.player)return;
    S.stat.killed=(S.stat.killed||0)+1;g.sfx('heart',.7);const W=this.seen(q,40);if(!car){if(W.length||p.room||g.police.stars)this.sheet.kill=(this.sheet.kill||0)+1;if(W.length||p.room){g.offence('kill',3,q);if(p.room){g.fight.rd=Math.max(g.fight.rd||0,7);if(p.room.data.seller===q){g.fight.ban(p.room);g.S.ban&&(g.S.ban[g.fight.pid(p.room)]=S.day+3)}}}else{g.rep(-8);g.police.add(6);g.fight.after_(2.2,()=>g.ui.toast('ما شافك أحد… بس الله شافك','heart'))}}
    g.fight.after_(1.5,()=>{if(p.state==='foot'&&!p.car&&(S.stat.killed<3||R()<.3))g.ui.bubble(p,q.grp==='F'?SAY.guilt[0]:say('guilt'),2.6)});if(!car)this.panic(q,W);else if(W[0])g.fight.after_(1.1,()=>!W[0].dead&&g.peds.speak(W[0],q.grp==='F'?'slain':'dead',2.6));if(!p.room&&!car&&W.length)g.fight.after_(8+R()*4,()=>{if(!q.dead&&!q.amb&&g.emerg.free('amb'))this.ambulance(q)})}
  ambulance(q,o){q.amb=1;return this.g.emerg.call({b:q,at:this.g.time,t:0,bad:0,x:q.x,z:q.z,v:0},o)}
  /** who is near enough to see it */
  seen(q,r){const g=this.g,L=[];for(const m of g.peds.l)if(m!==q&&!m.dead&&!m.hide&&m.grp!=='K'&&m.st!=='fall'&&m.kind!=='police'){const d=hy(m.x-q.x,m.z-q.z);if(d<r)L.push([d,m])}return L.sort((a,b)=>a[0]-b[0]).map(a=>a[1])}
  /** somebody died: everybody runs, one of them rings */
  panic(q,W){const g=this.g,f=g.fight,p=g.player;for(const m of[...g.peds.l]){if(m===q||m.st==='fall'||m.hide||m.inCar||m.kind==='police'||f.dear(m)||hy(m.x-q.x,m.z-q.z)>26)continue;if(m.foe){m.foe=null;m.ctl=null}if(m.fixed||m.st==='hurt'||m.ctl&&m.grp!=='K')continue;m.st='flee';m.tm=6+R()*4;m.fx=p.x;m.fz=p.z;m.pal=null;m.go=0}
    const k=q.grp==='F'?'slain':'dead';W.slice(0,2).forEach((m,i)=>f.after_(.35+i*1.3,()=>{if(!m.dead){m.quiet=0;g.peds.speak(m,k,2.6)}}));const c=W.find(m=>hy(m.x-p.x,m.z-p.z)>6)||W[W.length-1];if(c&&!f.dear(c))f.after_(2.6,()=>{if(!c.dead&&c.st!=='fall')f.call(c,'c999k',4,16)})}
  // ---------------------------------------------------------------- he gives up, or is told to
  give(q){const g=this.g,p=g.player;q.foe=q.next_=null;q.still=0;q.st='yield';q.yields=g.time+7+R()*2;q.quiet=0;g.peds.speak(q,q.grp==='F'?'mercyF':'mercy',3.2);q.ctl=(b,dt)=>{b.vx*=.7;b.vz*=.7;b.h=wrap(b.h+wrap(Math.atan2(p.z-b.z,p.x-b.x)-b.h)*Math.min(1,dt*8));b.play('handsup',.18);if(g.time>b.yields||p.car||hy(p.x-b.x,p.z-b.z)>7.5)this.go(b)}}
  /** let go: he runs and tells the police */
  go(b){const g=this.g,p=g.player;b.yields=0;b.ctl=null;b.st='flee';b.tm=8;b.fx=p.x;b.fz=p.z;if(!b.told){b.told=1;g.fight.after_(2.5,()=>{if(!b.dead&&b.st!=='fall'&&!b.ko)g.fight.call(b,b.robbed?'c999r':'c999',4,b.robbed?10:7)})}}
  threat(q){const g=this.g,p=g.player,f=g.fight;q.asked=g.time+6;p.h=Math.atan2(q.z-p.z,q.x-p.x);g.ui.bubble(p,say(q.grp==='F'?'robF':'rob'),1.9);const F=full(q),nerve=((q.seed??.5)*5.13)%1,c=.34+(1-(q.hp??F)/F)*.9-(nerve-.5)*.5;q.st='scold';q.tm=3;q.next=0;
    f.after_(1.2,()=>{if(q.dead||q.st==='fall'||q.foe||q.ctl)return;if(R()<c)this.give(q);else if(q.grp==='F'||nerve<.35){q.quiet=0;g.peds.speak(q,q.grp==='F'?'noF':'no',2.4);this.go(q)}else{q.quiet=0;g.peds.speak(q,'no',2.2);f.after_(.9,()=>{if(!q.dead&&q.st!=='fall'&&!q.foe)f.brawl(q)})}})}
  // ---------------------------------------------------------------- what he carries
  purse(q){const P=PURSE[q.kind]||[3,20],h=((q.seed??.5)*91.7)%1;return h<.09?0:Math.round((P[0]+(P[1]-P[0])*h*h)*2)/2}
  near(){const g=this.g,p=g.player;if(p.car||p.state!=='foot'||p.act||p.carry||g.hush||g.cut)return null;let b=null,bd=1.95;for(const q of g.peds.l){if(q.hide||q.grp==='K'||q.enemy||SAFE[q.kind]||g.fight.acc.some(a=>a.b===q&&!a.end))continue;const low=q.st==='fall';if(low?!(q.ko||q.died)||q.vy||q.speed>.8:!(q.yields||q.blows>0&&/^(scold|watch|idle)$/.test(q.st)&&!q.foe))continue;if(Math.abs(q.y-p.y)>1.2)continue;const[x,z]=low?this.mid(q):[q.x,q.z],d=hy(x-p.x,z-p.z);if(d<bd){bd=d;b=q}}return b}
  prompt(){const g=this.g,q=this.near();if(!q)return null;const L=[],w=q.grp==='F';if(q.st==='fall'){if(!q.robbed)L.push(['use',w?'فتّش شنطتها':'فتّش جيوبه','cash']);if(!q.amb&&!g.player.room)L.push(['talk','اتصل بالإسعاف','phone'])}else if(!q.robbed){if(q.yields)L.push(['use',w?'خذ فلوسها':'خذ فلوسه','cash']);else if(g.time>(q.asked||0))L.push(['use',w?'هاتي فلوسج!':'هات فلوسك!','cash'])}return L.length?L:null}
  use(){const q=this.near(),a=q&&this.prompt();if(!a||a[0][0]!=='use')return false;if(q.st==='fall')this.search(q);else if(q.yields)this.grab(q);else this.threat(q);return true}
  talk(){const q=this.near(),a=q&&this.prompt();if(!a||!a.some(b=>b[0]==='talk'))return false;this.help(q);return true}
  /** kneels beside him and goes through the pockets; a blow ends it */
  search(q){const g=this.g,p=g.player,[x,z]=this.mid(q),a=Math.atan2(p.z-z,p.x-x),X=x+Math.cos(a)*.66,Z=z+Math.sin(a)*.66;let n=0;g.sfx('cloth',.6);p.act={anim:'kneel',x:X,z:Z,h:Math.atan2(z-Z,x-X),free:0,quick:6,fade:.2,tick:(dt,A)=>{if(p.hurtT>0||q.dead){p.act=null;p.play('idle',.2);return}if(A.t>.6&&!n){n=1;g.sfx('cloth',.7)}if(A.t>1.25){p.act=null;p.play('idle',.25);this.loot(q)}}}}
  grab(q){const g=this.g,p=g.player;p.h=Math.atan2(q.z-p.z,q.x-p.x);p.play('offer',.12);p.cool=.6;g.sfx('cloth',.6);this.loot(q);g.fight.after_(.7,()=>{if(!q.dead&&q.yields)this.go(q)})}
  loot(q){const g=this.g,S=g.S,m=this.purse(q);q.robbed=1;if(m<=0){g.sfx('cloth',.5);g.ui.toast(q.grp==='F'?'الشنطة ما فيها كاش، كله بطاقات':'البوك فاضي، كله بطاقات','cash')}else{g.money(m,q.grp==='F'?'من شنطتها':'من بوكه');S.stat.robbed=Math.round(((S.stat.robbed||0)+m)*2)/2;this.sheet.rob=(this.sheet.rob||0)+m}g.offence('rob',3,q)}
  help(q){const g=this.g,p=g.player;p.play('phone',.2);g.ui.bubble(p,'ألو ٩٩٩؟ في مصاب هني، تكفون بسرعة',3);g.fight.after_(2.6,()=>{if(p.anim==='phone')p.play('idle',.3)});if(!q.amb&&this.ambulance(q,{mine:1}))g.rep(q.died?1:3,'على الأقل اتصلت');q.amb=1}
  // ---------------------------------------------------------------- how much he still has, over his head
  show(q){if(!this.el){const e=this.el=document.createElement('div');e.className='hpb';e.innerHTML='<b></b>';this.g.ui.e.bub.append(e)}this.bar={q,t:3.4}}
  meter(dt){const B=this.bar,e=this.el;if(!B)return;const q=B.q,g=this.g;B.t-=dt;if(B.t<=0||q.dead||q.hide){this.bar=null;e.style.visibility='hidden';return}const low=q.st==='fall',[x,z]=low?this.mid(q):[q.x,q.z],p=g.ui.project(x,q.y+(low?.62:(q.look?.scale||1)*1.86+.10),z);if(!p||hy(x-g.cam.c.position.x,z-g.cam.c.position.z)>26){e.style.visibility='hidden';return}const k=clamp((q.hp??full(q))/full(q),0,1);e.style.visibility='';e.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`;if(B.k!==k){B.k=k;e.firstChild.style.transform=`scaleX(${k.toFixed(3)})`;e.classList.toggle('low',k<.3);e.classList.toggle('out',k<=0)}}
  // ---------------------------------------------------------------- the officers
  /** an officer was struck: from now on they fight */
  cop(q){const g=this.g,P=g.police,was=g.time<this.resist;this.resist=g.time+9;P.catch=Math.max(0,P.catch-.24);P.join(q);if(P.quiet)return;P.add(this.sheet.cop?1.6:16);if(!this.sheet.cop)g.rep(-2);this.sheet.cop=(this.sheet.cop||0)+1;if(!was){const m=this.men.find(m=>m!==q&&m.st!=='fall'&&!m.dead)||q;g.fight.after_(.5,()=>{if(!m.dead&&m.st!=='fall'){m.quiet=0;g.peds.speak(m,'copf',2.6)}});this.tip('figTip','الشرطة ترد عليك. اضربهم لين تفك نفسك، بس إذا تعبت بيمسكونك')}}
  /** he strikes the air while they are around him, or struggles in their hands */
  wriggle(){const g=this.g,P=g.police;if(!P.stars)return;this.swung=g.time;if(this.men.some(m=>m.st!=='fall'&&hy(m.x-g.player.x,m.z-g.player.z)<3))this.resist=Math.max(this.resist,g.time+4);if(P.catch>.05&&g.time>(this.wt||0)){this.wt=g.time+.16;P.catch=Math.max(0,P.catch-.085)}}
  /** how fast they get hold of him, in shares of a second */
  grip(){const g=this.g,p=g.player;if(p.god||p.car)return 0;let n=0,far=0;for(const m of this.men){if(m.st==='stun')continue;const d=hy(m.x-p.x,m.z-p.z);if(d<1.8)n++;else if(d<4)far++}const k=1+.38*(n-1);if(p.state==='fall')return n?(g.time<this.resist?.32:.7)*k:far?.2:0;if(!n)return 0;if(g.time>=this.resist)return .9*k;if(p.hp<34)return .56*k;return g.time-this.swung>1.5?.42*k:n>2?.19*k:n>1?.1*k:0}
  /** where he runs next: straight, or along the streets when houses are between them */
  way(b,d,dt){const g=this.g,p=g.player,P=g.phys;if((b.lt=(b.lt||0)-dt)<=0){b.lt=.45;b.see=p.room||d<5||P.ray(b.x,b.y+1.2,b.z,p.x,p.y+1.2,p.z)>=1}if(b.see){b.R=null;return[p.x,p.z]}if((b.rt=(b.rt||0)-dt)<=0){b.rt=2.5+R();b.R=route(P,b.x,b.z,p.x,p.z,{free:true,r:170});b.ri=0}const r=b.R;if(!r||r.pts.length<2)return[p.x,p.z];const o=onRoute(r,b.x,b.z,b.ri);b.ri=o.i;if(o.left<3)return[p.x,p.z];let L=4,k=o.i+1,x=o.x,z=o.z;while(k<r.pts.length){const q=r.pts[k],l=hy(q[0]-x,q[1]-z);if(l>=L)return[x+(q[0]-x)/l*L,z+(q[1]-z)/l*L];L-=l;x=q[0];z=q[1];k++}return[p.x,p.z]}
  /** they have him: face to the wall, hands behind the back */
  taken(){const g=this.g,p=g.player;this.resist=-9;p.act=null;p.lock=2.4;p.cool=2.4;p.vx=p.vz=0;if(p.state==='foot')p.play('cuffed',.3);g.sfx('locked',.8);g.ui.banner('انمسكت!','','',1.9);const m=this.men[0];if(m){m.quiet=0;g.peds.speak(m,'got',2.4)}}
  officer(b,dt){const g=this.g,p=g.player,P=g.police,T=g.time,dx=p.x-b.x,dz=p.z-b.z,d=hy(dx,dz)||.01,F=b.cf||(b.cf={cool:.4+R()*.7,wind:0,zap:2+R()*3,aim:0,say:0}),res=T<this.resist&&!p.car,down=p.state==='fall',rk=b.rk||0,turn=k=>{b.h=wrap(b.h+wrap(Math.atan2(dz,dx)-b.h)*Math.min(1,dt*k))};F.cool-=dt;F.zap-=dt;if(P.tk>0){const u=p.h+Math.PI+(rk?(rk&1?1.1:-1.1):.25),l=rk?1.5:.66,X=p.x+Math.cos(u)*l,Z=p.z+Math.sin(u)*l;b.ex&=~128;if(hy(X-b.x,Z-b.z)>.3&&rk<4)walk(g,b,X,Z,2.6,dt,.15);else{b.vx*=.6;b.vz*=.6;turn(9);b.play(rk?'hands':'idle',.2)}return}
    b.ex=F.aim>0?b.ex&~128:res||P.stars>1?b.ex|128:b.ex&~128;
    if(F.wind>0){F.wind-=dt;b.vx*=.8;b.vz*=.8;turn(9);b.ph=clamp(1-F.wind/.48,0,1);if(F.wind<=.20&&!F.hit){F.hit=1;if(d<1.85&&p.state==='foot'&&!p.car&&!p.god&&!g.cut){g.sfx('thud',.9);g.sfx('slap',.45);p.hurt(5.5+R()*3.5,'baton');g.cam.shake=Math.max(g.cam.shake,.5);p.vx+=Math.cos(b.h)*2.2;p.vz+=Math.sin(b.h)*2.2;if(p.act){p.act=null}if(p.anim!=='punch'||p.t>.2)p.play('flinch',.05);if(R()<.07)p.knock(Math.cos(b.h)*2.6,Math.sin(b.h)*2.6,.9)}else g.sfx('whoosh',.45,0,b.x,b.z)}if(F.wind<=0){F.cool=.8+R()*.9;b.play('guard',.2)}return}
    if(F.aim>0){F.aim-=dt;b.vx*=.7;b.vz*=.7;turn(10);b.play('stun',.15);if(F.aim<=0){F.zap=9+R()*5;const x=b.x+Math.cos(b.h)*.7,z=b.z+Math.sin(b.h)*.7,y=b.y+1.38,hit=d<9.5&&p.state==='foot'&&!p.car&&!p.god&&!g.cut&&P.sight(b.x,b.y,b.z);g.sfx('zap',1,0,b.x,b.z);const n=Math.ceil(Math.min(d,7)/.45);for(let i=1;i<n;i++)g.fx.sparks(x+(p.x-x)*i/n,y+(p.y+1.1-y)*i/n,z+(p.z-z)*i/n,1);if(hit){g.fx.sparks(p.x,p.y+1.1,p.z,12);p.act=null;p.hurt(9,'zap');g.cam.shake=Math.max(g.cam.shake,.7);if(p.state==='foot')p.knock(0,0,2.3)}}return}
    if((res||P.stars>=3&&d>3.2&&p.state==='foot'&&hy(p.vx||0,p.vz||0)>3.4)&&!down&&P.stars>=3&&d>2.4&&d<8.5&&F.zap<=0&&T>this.zt&&P.sight(b.x,b.y,b.z)){F.aim=.95;this.zt=T+5.5;b.quiet=0;g.peds.speak(b,'copz',2.4);return}
    if(res&&!down&&p.hp>=34&&d<1.65&&F.cool<=0&&(rk<2||rk<3&&this.men.length>2)){F.wind=.48;F.hit=0;b.play('baton',.06);b.t=0;b.ph=0;return}
    // the sea is not theirs
    if((p.state==='swim'||p.car&&p.car.t.sea)&&d<60){const o=g.phys.ground(b.x+dx/d*1.1,b.z+dz/d*1.1,b.y+.6,{});if(o.wet>.25){b.vx*=.6;b.vz*=.6;turn(8);b.play('hands',.2);if((F.say-=dt)<0){F.say=5+R()*4;if(!rk)g.peds.speak(b,'police',2.4)}return}}
    const stop=p.car?2.3:res&&rk>(this.men.length>2?2:1)&&!down?2.1:res&&!down&&p.hp>=34?1.15:.9;if(d>stop){let[wx,wz]=d>6?this.way(b,d,dt):[p.x,p.z];if(res&&(rk===1||rk===2)&&d<5&&d>1.3){/* the second and the third come from the other sides */const m=this.men[0],o=rk===2&&this.men[1],u=Math.atan2(m.z-p.z,m.x-p.x),w=(o?wrap(Math.atan2(o.z-p.z,o.x-p.x)-u)<0:wrap(Math.atan2(-dz,-dx)-u)>0)?2:-2;wx+=Math.cos(u+w)*.9;wz+=Math.sin(u+w)*.9}
      // does he get on? past his own car he squeezes through, over a garden wall he climbs as the player does
      if((b.pt=(b.pt||0)-dt)<=0){b.pt=.4;b.stk=b.px!==undefined&&hy(b.x-b.px,b.z-b.pz)<.45?(b.stk||0)+.4:0;b.px=b.x;b.pz=b.z}const c=b.unit&&b.unit.c;if(c&&!p.room&&c.speed<.6&&hy(c.x-b.x,c.z-b.z)<5.5){[wx,wz]=round(c,b.x,b.z,wx,wz);if(b.stk>.5)b.thru=1.3}b.thru=Math.max(0,(b.thru||0)-dt);b.room=b.thru>0;walk(g,b,wx,wz,d>4?6.1:d>2.2?3.8:2.3,dt,d>6?.1:stop*.92);
      if(b.stk>.7&&!p.room){const w=b.walls(g.phys),l=hy(wx-b.x,wz-b.z)||1;if(w&&w.kind===2&&w.top-b.y<2.5){b.y=w.top+.06;b.x+=(wx-b.x)/l*.45;b.z+=(wz-b.z)/l*.45;b.stk=.3}else if(b.stk>2.4&&d>9&&!g.seen(b.x,b.z)){b.x+=(wx-b.x)/l*2.5;b.z+=(wz-b.z)/l*2.5;b.stk=0}}}else{b.vx*=.7;b.vz*=.7;turn(9);b.play(p.car?'hands':res&&!down?'guard':'hands',.2)}
    if((F.say-=dt)<0&&d<16){F.say=4+R()*4;if(rk<2)g.peds.speak(b,P.catch>.3?'copg':res?'copf':p.car?'police':'cop',2.4)}}
  /** the same law when he falls to the ground without strength: if officers stand there, they take him */
  faint(){const g=this.g,p=g.player;if(!g.police.stars||p.state==='swim'||!this.men.some(m=>hy(m.x-p.x,m.z-p.z)<16))return false;p.hp=12;g.police.seize();return true}
  update(dt){const g=this.g,P=g.police,p=g.player;this.meter(dt);if(!P.stars){if(this.men.length)this.men.length=0;/* nobody came for three minutes: it is over */if((this.idle=(this.idle||0)+dt)>180){this.idle=0;this.sheet={}}return}this.idle=0;const L=this.men;L.length=0;for(const u of P.units)for(const m of u.men)if(!m.dead&&m.st!=='fall')L.push(m);for(const m of P.foot)if(!m.dead&&m.st!=='fall')L.push(m);if(p.room)for(const m of P.inside||[])if(!m.dead&&m.st!=='fall')L.push(m);L.sort((a,b)=>hy(a.x-p.x,a.z-p.z)-hy(b.x-p.x,b.z-p.z));L.forEach((m,i)=>m.rk=i);
    // two men do not stand in the same place
    for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j],x=b.x-a.x,z=b.z-a.z,d=hy(x,z);if(d>.72||Math.abs(a.y-b.y)>1)continue;const k=(.72-d)*Math.min(1,dt*6)*.5,u=d>.01?x/d:Math.cos(i*2.1),v=d>.01?z/d:Math.sin(i*2.1);a.x-=u*k;a.z-=v*k;b.x+=u*k;b.z+=v*k}}
}
