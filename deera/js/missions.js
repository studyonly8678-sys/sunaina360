// The story of the Dana: how a chapter is offered, started, paid for and followed by the next one.
import{wrap,clamp}from'./camera.js';
import{along}from'./roads.js';
import{A1}from'./story1.js';
import{A2}from'./story2.js';
import{A3}from'./story3.js';
import{walk,follow,carRay}from'./script.js';
import{ar}from'./games.js';
import{DS}from'./kinds.js';
const R=Math.random,hy=Math.hypot,cos=Math.cos,sin=Math.sin;
/** everybody who plays a part, always dressed the same */
export const CAST={yadti:['abaya',{name:'يدّتي',look:{face:10,a:'#1d1a20',b:'#2a2530'}}],ham:['thobe',{name:'حمّود',look:{face:1}}],rashid:['thobe',{name:'النوخذة بو راشد',look:{face:3,a:'#d8ccb2'}}],khalid:['police',{name:'النقيب خالد',look:{face:0}}],
  thief:['casual',{name:'الحرامي',look:{face:4,a:'#23272f',b:'#2f3440'}}],saleh:['shmagh',{name:'بو صالح',look:{face:1,a:'#d9cfb8'}}],hamour:['bisht',{name:'الهامور',look:{face:2}}],sultan:['casual',{name:'سلطان',look:{face:0,a:'#b3202a',b:'#22252b'}}],
  mariam:['abaya2',{name:'مريم',look:{face:8,a:'#2d2433',b:'#b79ac8'}}],khal:['bisht',{name:'بو خالد',look:{face:3}}],sad:['thobe',{name:'سعد',look:{face:4}}],ibra:['casual',{name:'إبراهيم',look:{face:5,a:'#2c6a58'}}]};
/** tone of the skin, build and size of each of them */
const SK={yadti:[0,.31,.93],ham:[1,.27,1.0],rashid:[3,.62],khalid:[0,.45,1.03],thief:[2,.71],saleh:[1,.83],hamour:[2,.19,1.04],sultan:[1,.38],mariam:[6,.52,.95],khal:[0,.57],sad:[1,.09],ibra:[3,.77]};
/** tools that every chapter uses */
export const kit=g=>{const T={
  cast:(s,k,x,z,h,o={})=>{const[a,b]=CAST[k],{kind,...r}=o;return s.npc(kind||a,x,z,h,{seed:SK[k][1],...b,...r,look:{skin:SK[k][0],scale:SK[k][2]||1.01,...b.look,...(r.look||{})}})},
  /** the nearest shop of a kind among the loaded streets: {x,z,nx,nz} */
  shop(id,x,z,R0=700){let b=null,bd=R0;for(const c of g.world.cells.values()){const L=c.near&&c.near!==1&&c.near.o.shops;if(!L)continue;for(let k=0;k<L.length;k+=DS){if(L[k+4]!==id)continue;const X=c.i*512+L[k],Z=c.j*512+L[k+1],d=Math.hypot(X-x,Z-z);if(d<bd){bd=d;b={x:X,z:Z,nx:L[k+2],nz:L[k+3],pid:L[k+8],name:L[k+8]>=0?g.world.P.name(L[k+8]):g.shopDefs[id].name,d}}}}return b},
  inShop:id=>!!(g.rooms.cur&&g.rooms.cur.def===g.shopDefs[id]),inRoom:k=>!!(g.rooms.cur&&g.rooms.cur.def.key===k),
  /** a car length after car length on the same side of a street: gives (metres back)→[x,z,yaw] */
  queue(x,z,room=0){const G=g.world.G,q={},[X,Z,Y,e,s0,sd]=g.park(x,z);if(e===undefined)return b=>[X-Math.cos(Y)*b,Z-Math.sin(Y)*b,Y];let sp=s0;const back=sd>0?s0:G.len[e]-s0;if(back<room)sp=clamp(s0+sd*(room-back),2,G.len[e]-2);return b=>{along(G,e,clamp(sp-sd*b,1,G.len[e]-1),q);const u=sd*Math.max(.9,G.hw[e]-1.2);return[q.x-q.dz*u,q.z+q.dx*u,Math.atan2(q.dz*sd,q.dx*sd)]}},
  /** how well somebody sees the player: 0 not at all … 1 */
  eyes(q,r=15,w=.45){const p=g.player,dx=p.x-q.x,dz=p.z-q.z,d=hy(dx,dz)||1;if(d>r||q.dead||q.hide)return 0;return(dx*cos(q.h)+dz*sin(q.h))/d>w&&g.phys.ray(q.x,q.y+1.6,q.z,p.x,p.y+1.5,p.z)>.98&&carRay(g,q.x,q.y+1.6,q.z,p.x,p.y+1.5,p.z)>=.98?1.15-d/(r*1.33):0},
  /** lines while driving, spoken only when nobody else speaks: [[seconds, who, text], …] */
  chatter(s,L,o={}){let t=0,i=0,busy=0;s.each(dt=>{if(busy||i>=L.length)return;if(o.if&&!o.if())return;t+=dt;if(t<L[i][0])return;const[,w,x]=L[i++];busy=1;t=0;s.say(w,x,{t:clamp(1.2+x.length*.07,2.4,6)}).then(()=>{busy=0},()=>{})})},
  /** a car that hunts the player: along the roads first, then straight at him. o.v top speed, o.push how hard it shoves */
  hunter(s,c,o={}){const D=s.drive(c,{v:o.v||30,free:true,tough:1,grip:6.4,near:3}),base=D.think.bind(D),p=g.player;let rt=0,st=0,rev=0,cool=0;c.tough=.35;D.think=dt=>{if(D.hold)return base(dt);const dx=p.x-c.x,dz=p.z-c.z,d=hy(dx,dz)||1,pv=p.car?p.car.speed:p.speed,I=D.inp;D.d=d;const far=o.see||46,see=d<far&&g.phys.ray(c.x,c.y+1.2,c.z,p.x,p.y+1.2,p.z)>=.99;
    D.o.v=clamp(pv+(d-11)*.34,9,o.v||30);if(!see||d>far){if((rt-=dt)<=0||!D.R){rt=1.6;D.to(p.x,p.z)}return base(dt)}rt=0;D.R=null;cool-=dt;if(d<5.6&&cool<-.9)cool=1.5+R()*1.6;const k=Math.min(1,d/26),a=wrap(Math.atan2(dz+p.vz*k*.7,dx+p.vx*k*.7)-c.yaw),sp=c.fwd??c.speed,lim=cool>0?Math.max(5,pv-3):Math.min(pv+(o.push||3.2)+Math.max(0,d-9)*.4,Math.abs(a)>.9?Math.max(7,d<16?pv-5:7):Math.abs(a)>.4?Math.max(15,pv-2):99,o.v||30);
    if(c.speed<1&&d>7)st+=dt;else st=0;if(st>1.5){st=0;rev=1.2}if(rev>0){rev-=dt;I.gas=0;I.brake=1;I.hand=0;I.steer=-Math.sign(a);return}I.steer=clamp(a*2,-1,1);I.gas=sp<lim?1:0;I.brake=sp>lim+3?1:0;I.hand=Math.abs(a)>1.6&&sp>8?1:0;const f=(b,L)=>g.phys.ray(c.x,c.y+.8,c.z,c.x+cos(c.yaw+b)*L,c.y+.8,c.z+sin(c.yaw+b)*L)*L,L=5+sp*.6,m=f(0,L);if(m<L*.9)I.steer=clamp(I.steer+(f(.38,L)>f(-.38,L)?1:-1)*clamp(1.3-m/L,.2,.9),-1,1)};return D},
  /** an opponent in a friendly brawl; three good hits and he has had enough */
  foe(s,q,o={}){q.enemy=true;q.life=o.life||3;q.cool=1+R();q.st='idle';q.down=0;q.fixed=null;const p=g.player;q.ctl=(b,dt)=>{b.cool-=dt;if(b.down>0){b.down-=dt;b.vx*=.9;b.vz*=.9;if(b.down<=0){if(b.life<=0){b.out=true;b.enemy=false;g.peds.speak(b,o.end||['خلاص خلاص! توبة!','والله ما أعيدها!','امي تنطرني على العشا!'][(R()*3)|0],3);b.ctl=(c,d)=>{const a=Math.atan2(c.z-p.z,c.x-p.x);walkTo(c,c.x+Math.cos(a)*9,c.z+Math.sin(a)*9,5.4,d);if(g.dist(c.x,c.z)>55)s.remove(c)}}else b.play('idle',.4)}return}
      const d=Math.hypot(p.x-b.x,p.z-b.z),far=o.throw&&d>4.5;b.h=wrap(b.h+wrap(Math.atan2(p.z-b.z,p.x-b.x)-b.h)*Math.min(1,dt*6));if(p.state==='fall'||p.hp<=0){b.play('idle',.3);b.vx=b.vz=0;return}
      if(b.wind>0){b.wind-=dt;b.vx=b.vz=0;if(b.wind<=0){if(b.mode==='toss'){const L=Math.max(3,d),a=Math.atan2(p.z+p.vz*L/17-b.z,p.x+p.vx*L/17-b.x)+(R()-.5)*.10;g.peds.toss(b.x+Math.cos(a)*.6,b.y+1.55,b.z+Math.sin(a)*.6,Math.cos(a)*16,1.1+L*.13,Math.sin(a)*16,1,b);g.sfx('whoosh',.6,0,b.x,b.z);b.foul=g.time}else if(d<1.55){g.sfx('thud',.8);p.hurt(o.dmg||5,'fist');g.cam.shake=Math.max(g.cam.shake,.5);if(R()<.18)p.knock(Math.cos(b.h)*3.4,Math.sin(b.h)*3.4,1.1)}}return}
      if(far&&b.cool<0&&d<13){b.mode='toss';b.wind=.34;b.cool=2.4+R()*2;b.play('toss',.08);b.t=0;b.ph=0;return}if(d<1.25&&b.cool<0){b.mode='hit';b.wind=.30;b.cool=1.0+R()*.9;b.play('punch',.08);b.t=0;b.ph=.2;return}
      if(d>(far?8:1.1)){const a=(b.seed||0)*6.28,k=d>3?1.4:.3;walkTo(b,p.x+Math.cos(a)*k,p.z+Math.sin(a)*k,o.v||3.6,dt)}else{b.vx=b.vz=0;b.play('idle',.3);b.cool-=dt*.5}};return q},
  /** the player's blows for foes; call once for a fight */
  blows(s,F,o={}){const hurt=(q,k)=>{if(!F.includes(q)||q.out||q.down>0)return;q.life-=k;g.fx.dust(q.x,q.y+1.2,q.z,3,.4);if(q.life<=0||R()<.34){q.down=q.life<=0?1.5:1.15;q.vx=Math.cos(g.player.h)*3;q.vz=Math.sin(g.player.h)*3;q.play('fall',.12)}else{q.wind=0;q.cool=Math.max(q.cool,.45);q.vx+=Math.cos(g.player.h)*2.4;q.vz+=Math.sin(g.player.h)*2.4}g.sfx('oof',.6,0,q.x,q.z);o.cb&&o.cb(q)};s.onPunch=q=>hurt(q,1);s.onHit=q=>hurt(q,1);return s.until(()=>F.every(q=>q.out||q.dead),{})}};
  T.lapText=t=>ar(Math.floor(t/60))+':'+ar(String(Math.floor(t%60)).padStart(2,'0'))+'٫'+ar(Math.floor(t*10%10));const walkTo=(q,x,z,v,dt)=>walk(g,q,x,z,v,dt,.2);T.follow=o=>follow(g,o);T.walk=walkTo;return T};
export function missions(g){
  const S=()=>g.S,T=g.kit=kit(g);g.arNum=ar;
  const L=[...A1(g,T),...A2(g,T),...A3(g,T)],done=id=>S().done.includes(id),by=id=>L.find(m=>m.id===id);g.chapters=L;
  const next=()=>L.find(m=>!done(m.id)),ready=m=>m&&(!m.wait||g.time-(M.end||-99)>m.wait);
  const place=m=>typeof m.at==='function'?m.at():m.at;
  const start=async(m,o)=>{if(g.story.busy)return;const r=await g.story.start({...m,end:null},o);if(r!=='done'){if(r==='quit')g.ui.toast('المهمّة تنطرك وقت ما تبي','star');return r}const s=S();if(!done(m.id))s.done.push(m.id);if(m.pay)g.money(m.pay,m.name);if(m.rep)g.rep(m.rep,m.name);g.audio.jingle(true);M.end=g.time;g.ui.banner('كفو!',m.won||'خلّصت: '+m.name,'gold',3.6);if(m.end)await m.end(r);if(g.save)g.save();const n=next();if(n&&n.call)setTimeout(()=>{if(next()===n&&!g.story.busy)g.msg(n.call[0],n.call[1])},(n.wait||9)*1000);return r};
  const near=()=>{const p=g.player,m=next();if(!m||g.story.busy||p.room||p.car||g.cut||!ready(m)||p.state!=='foot')return null;const a=place(m);return a&&Math.hypot(a[0]-p.x,a[1]-p.z)<2.3?m:null};
  const why=m=>{const s=S(),h=s.hour;if(m.hours&&!(m.hours[0]<=m.hours[1]?h>=m.hours[0]&&h<m.hours[1]:h>=m.hours[0]||h<m.hours[1]))return 1;return 0};
  const M={begin(){this.mk=null},end:-99,
    began(o){if(!S().done.length&&!(o&&o.S)&&!g.noStory)setTimeout(()=>start(L[0]),60)},
    update(){const p=g.player,m=next(),a=m&&!g.story.busy&&ready(m)&&!p.room?place(m):null;if(a&&Math.hypot(a[0]-p.x,a[1]-p.z)<140){if(!this.mk){this.mk={x:a[0],y:g.world.T.h(a[0],a[1]),z:a[1],r:1.5,h:1.7,c:'#f7c948',arrow:1};g.fx.markers.push(this.mk)}this.mk.x=a[0];this.mk.z=a[1];this.mk.y=g.phys.ground(a[0],a[1],p.y+3,{}).h}else if(this.mk){const i=g.fx.markers.indexOf(this.mk);if(i>=0)g.fx.markers.splice(i,1);this.mk=null}},
    prompt(){const m=near();return m?[['use','ابدأ: '+m.name,'star']]:null},
    use(){const m=near();if(!m)return false;(async()=>{if(why(m)){const h=m.hours[0],q=await g.ui.ask(m.name,'هالمهمّة تبدأ الساعة '+g.arNum(Math.floor(h>12?h-12:h))+(h<11?' الصبح':h<15?' الظهر':h<18?' العصر':' بالليل')+'. تنطر؟','إي، أنطر','لا، بعدين');if(!q)return;await g.life.black(async()=>{const H=S().hour,d=(h+.05-H+24)%24;g.life.pass(d*.4);S().hour=H+d;if(S().hour>=24){S().hour-=24;S().day++;g.ui.newDay&&g.ui.newDay()}})}start(m)})();return true},
    blips(){const m=next();if(!m||g.story.busy||!ready(m))return[];const a=place(m);return a?[{x:a[0],z:a[1],i:'star',c:'#e0a020',far:1,t:m.name,d:m.who+' ينطرك'}]:[]},
    app(id,list,close){if(id!=='jobs')return;const n=next(),rows=[];if(g.story.now)rows.push({t:g.story.now.name||'مشهد',s:'شغّالة الحين',i:'play'});L.forEach((m,i)=>{const d=done(m.id),cur=m===n;if(!d&&!cur)return;rows.push({t:(d?'✓ ':'')+m.name,s:d?m.sum||'خلّصتها':m.who+(ready(m)?' ينطرك — اضغط ونوصّلك بالخريطة':' بيتصل فيك بعد شوي'),i:d?'check':'star',f:()=>{if(d){close&&close();replay(m)}else{const a=place(m);if(a&&!g.story.busy){close&&close();g.gps.set(a[0],a[1],m.name,true);g.ui.toast('الطريق على الخريطة','map')}}}});if(cur&&lift(m))rows.push({t:m.lift?'خلّ '+m.lift[0]+' يوصّلك':'خلّ حمّود يوصّلك',s:m.lift?'عنده الوقت، ودربه على دربك':'سيارته تمشي الحين… ببلاش، بس بيسولف وايد',i:'car',f:()=>{close&&close();bring(m)}})});if(n)rows.push(`باقي ${g.arNum(L.filter(m=>!done(m.id)).length)} من ${g.arNum(L.length)} في القصّة`);else rows.push('خلّصت القصّة كلها… والديرة لك.');return['المهمّات',rows]}};
  /** Hammoud gives a lift to a chapter that starts far away */
  const lift=m=>{const p=g.player,a=place(m);return a&&done('rescue')&&ready(m)&&!g.story.busy&&!p.room&&!g.cut&&g.dist(a[0],a[1])>1400?a:null},TALE=['«…وقلت له يا معوّد، هذا بكم؟ قال…»','«…والله العظيم إنها كانت سمچة چبيرة جذي!»','«…المهم، وين كنّا؟ إي! القطوة…»','«…وأنا أقول لك، الكرك سرّه في الهيل.»'];
  const bring=async m=>{const a=lift(m);if(!a)return;const d=g.dist(a[0],a[1])*1.3/1000,p=g.player;await g.life.black(async()=>{if(p.car)p.leave(true);await g.tele(a[0]+2.4,a[1]+2.0,Math.atan2(-2,-2.4));const s=S();s.hour+=d*1.05/60;if(s.hour>=24){s.hour-=24;s.day++}});const w=m.lift||['حمّود',TALE[(R()*TALE.length)|0]];g.ui.sub(w[0],w[1],'#f0b84a');setTimeout(()=>g.ui.sub(),3400)};
  const replay=async m=>{if(g.story.busy||g.player.room){g.ui.toast('اطلع برّع وخلّص اللي في يدك','star');return}if(!(await g.ui.ask('عيد '+m.name+'؟','نوديك لين البداية','يلا','لا')))return;const a=place(m);await g.life.black(async()=>{await g.tele(a[0],a[1],g.player.h)});const n=S().done.indexOf(m.id);start(m).then(()=>{});void n};
  g.add(M);g.mission={start,by,next,done,list:L};return L}
