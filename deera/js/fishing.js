// Fishing from the shore and from a boat: throw the line, wait for the float to go under, strike in time, keep the line on the fish, hold it up, put it on the ice.
import{FISH,ITEMS}from'./life.js';
import{fish as fishArt,rod,tip,bob,icebox,junk,Thread,Rings,span,belly}from'./tackle.js';
import{lantern}from'./gear.js';
import{on}from'./story2.js';
import{DHOW}from'./cars.js';
import{clamp,wrap}from'./camera.js';
import{bd}from'./ui.js';
import{ar}from'./games.js';
import*as THREE from'../vendor/three.module.min.js';
const PI=Math.PI,HP=PI/2,cos=Math.cos,sin=Math.sin,hy=Math.hypot,R=Math.random,v=new THREE.Vector3(),gr={},B=[0,.30,.62],wait=s=>new Promise(r=>setTimeout(r,s*1000));
/** good places, for the phone: name, x, z, what bites there */
export const SPOTS=[['مرسى المحرق',6303,-9558,'صافي وميد وقبقب'],['ساحل عراد',7440,-10800,'صافي وشعري'],['ساحل البديع',-10304,-5756,'أحلى غروب مع السنّارة'],['ساحل المالكية',-7056,6757,'شعري وسبيطي']];
/** who comes to the hook: [shore, near the coast in a boat, far out] */
const WHO={safi:[3,1,.3],shari:[2.4,2.2,1],maid:[3,.6,0],gubgub:[1.6,.4,0],subaiti:[1,1.6,1],hamour:[.35,1.7,3],kanad:[0,1,2.4],rabeeb:[.15,.9,1.7],junk:[1.1,.45,.2]};
const SAY={bite:['غمزت! اسحب!','اسحب! اسحب!','ماسكة!'],early:['بدري! شردت…','لا تستعجل، خلها تبلع','سحبت قبل وقتها'],late:['أكلت الييم وراحت','نامت عينك؟ شردت!','فاتتك! الييم راح'],lost:['قطعت الخيط وشردت!','آخ! كانت على وشك…','شردت… نصيب غيرك'],small:['زينة حق المقلى','على قد العشا'],mid:['ما شاء الله! هاذي سمچة','يا سلام! غدا اليوم علينا'],big:['وحش! شوفوا الحجم!','هاذي ينكتب عنها شعر!']};
const one=L=>L[Math.floor(R()*L.length)];
export function fishing(g){
  const S=()=>g.S,ui=g.ui,L=()=>g.life;let f=null,near=null,nt=0,told=0;
  /** the way to throw from here, or nothing */
  const edge=()=>{const p=g.player,P=g.phys;if(p.y>4.8||P.ground(p.x,p.z,p.y+.55,gr).wet>.5)return null;for(const d of[0,.45,-.45,.9,-.9,1.4,-1.4]){const a=p.h+d,c=cos(a),s=sin(a);if(P.sea(p.x+c*12,p.z+s*12)>2.2&&P.sea(p.x+c*5.5,p.z+s*5.5)>-.2&&P.bed(p.x+c*12,p.z+s*12)<-.45&&P.ray(p.x,p.y+1.6,p.z,p.x+c*11,Math.max(1,p.y+.6),p.z+s*11)>.97)return a}return null};
  const boatOk=()=>{const c=g.player.car;return c&&c.t.sea&&!c.anchor&&c.speed<2.2&&g.phys.sea(c.x,c.z)>14&&g.phys.bed(c.x,c.z)<-1.2};
  const free=()=>!g.cut&&!g.story?.busy&&!g.player.room&&!g.busy&&!g.police.stars;
  const best=()=>S().best||(S().best={});
  const box=()=>{if(!f||f.boat)return;f.box&&f.box.kill();const a=f.h+HP,p=f.at,x=p[0]+cos(a)*.95-cos(f.h)*.35,z=p[2]+sin(a)*.95-sin(f.h)*.35,y=g.phys.ground(x,z,p[1]+.6,gr);f.box=g.things.put(icebox(S().fish.slice(-3)),x,y.wet>0?p[1]:y.h,z,f.h+PI+.35,{room:null})};
  /** everything into its place; b: the boat under him */
  const begin=(h,b)=>{const p=g.player;f={st:'ready',t:0,h,boat:b,k:0,pitch:0,at:[p.x,p.y,p.z],n:0,bi:0};if(b){const a=wrap(h-b.yaw);f.L=b.type==='dhow'?[-1.3+cos(a)*.7,DHOW.deck(-1.3+cos(a)*.7),sin(a)*1.25]:[1.75+cos(a)*.45,.33,sin(a)*.45];f.da=f.da0=a;p.car=null;b.driver=null;b.anchor=true;g.input.mode='foot';ui.car(null);g.audio.engine(null)}
    f.rods=B.map(q=>g.things.put(rod(q),p.x,p.y-60,p.z,0,{shadow:0,room:null}));f.bob=g.things.put(bob,p.x,p.y-60,p.z,0,{shadow:0,room:null});f.line=new Thread(g);f.line.show(false);f.rip=new Rings(g);if(!b){box();if(g.night>.35){const a=h+HP,x=p.x+cos(a)*1.75+cos(h)*.1,z=p.z+sin(a)*1.75+sin(h)*.1;f.lamp=g.things.put(lantern(),x,g.phys.ground(x,z,p.y+.6,gr).h,z,h,{room:null});f.off=g.world.props.shine(x,z,5.5,.55,[1,.66,.32])}}
    const act=f.act=p.act={anim:'fish',x:p.x,z:p.z,y:p.y,h,k:0,ph:0,quick:b?60:9,fade:.25,free:0,tick:dt=>{if(b){const P=on(b,...f.L);act.x=P[0];act.y=P[1];act.z=P[2];act.h=b.yaw+f.da;f.at=P;f.h=act.h}}};p.state='foot';p.weapon=0;g.cam.snap(h+.36);g.cam.pitch=-.19;if(!S().flags.fish1){S().flags.fish1=1;ui.hint('ارمِ الخيط، وانطر العوّامة تغطس، وساعتها اسحب — {use}',9)}};
  const clean=()=>{if(!f)return;const q=f;f=null;for(const r of q.rods)r.kill();q.bob.kill();q.line.kill();q.rip.kill();q.box&&q.box.kill();q.lamp&&q.lamp.kill();q.off&&q.off();q.fish&&q.fish.kill();ui.goal('');if(q.shot){g.cam.cut(null);g.cut=false;g.input.on=!g.paused}};
  const end=()=>{if(!f)return;const b=f.boat,p=g.player,ok=p.act===f.act;clean();if(ok)p.act=null;if(b&&ok&&g.traffic.cars.includes(b)){b.anchor=false;p.sit(b)}};
  const bait=()=>{const b=S().bag;if((b.bait||0)>0)return true;if((b.bread||0)>0){L().give('bread',-1,1);L().give('bait',6,1);ui.toast('خلص الييم… عجنت الخبز وحطيته بداله','bread');return true}return false};
  const cast=()=>{if(!bait()){ui.toast('خلص الييم! عند بيّاع السمچ العشر بنص دينار','fish');end();return}const P=g.phys,q=f;q.st='cast';q.t=0;q.k=0;q.n++;let best=null;for(let i=0;i<14;i++){const a=q.h+(R()-.5)*.5,d=7.2+R()*4.2,x=q.at[0]+cos(a)*d,z=q.at[2]+sin(a)*d;if(P.sea(x,z)>2&&P.bed(x,z)<-.4&&P.ray(q.at[0],q.at[1]+1.8,q.at[2],x,1,z)>.95){best=[x,z,d];break}}q.to=best||[q.at[0]+cos(q.h)*8,q.at[2]+sin(q.h)*8,8];q.b=[...q.to];q.act.anim='cast';q.act.fade=.12;q.act.ph=0;ui.goal('');q.flew=0;g.sfx('cloth',.5)};
  /** how long until something bites: sunrise and sunset are the best hours */
  const patience=()=>{const h=S().hour,k=h>4.4&&h<7.6||h>16.3&&h<19.2?.55:h>10.5&&h<15?1.45:1;return(3.5+R()*8.5)*k*(f.boat?.8:1)};
  const settle=()=>{const q=f;q.st='wait';q.t=0;q.bite=patience();q.nib=R()<.55?q.bite*(.35+R()*.3):0;q.nibT=0;q.in=0;ui.goal('انطر العوّامة…','اسحب أول ما تغطس، مو قبل')};
  const which=()=>{const P=g.phys,q=f,zone=q.boat?(P.sea(q.to[0],q.to[1])>700||P.bed(q.to[0],q.to[1])<-7?2:1):0,K=Object.keys(WHO);let s=0;for(const k of K)s+=WHO[k][zone];let r=R()*s;for(const k of K)if((r-=WHO[k][zone])<=0)return k;return'safi'};
  const strike=()=>{const q=f;if(q.st!=='wait')return;if(q.in>0){hook();return}q.act.k=.5;q.kick=.35;g.sfx('whoosh',.4);if(q.nibT>0||q.t>1.2){ui.bubble(g.player,one(SAY.early),1.8);if(R()<.4)L().give('bait',-1,1)}q.t=0;q.bite=patience()*.7+1;q.nib=0;q.nibT=0;q.b[0]+=(q.at[0]-q.b[0])*.10;q.b[1]+=(q.at[2]-q.b[1])*.10;if(hy(q.b[0]-q.at[0],q.b[1]-q.at[2])<4.6){q.st='ready';ui.goal('');ui.toast('لفّيت الخيط… ارمه مرّة ثانية','fish')}};
  const hook=async()=>{const q=f,id=which(),M=FISH[id];q.st='reel';q.in=0;q.t=0;q.p=0;ui.goal('');L().give('bait',-1,1);g.sfx('splash',.35,0,...q.b);try{navigator.vibrate&&navigator.vibrate(40)}catch{}const w=M?Math.round((M.m[0]+(M.m[1]-M.m[0])*Math.pow(R(),2.1))*100)/100:0,hard=M?M.h*(.82+.28*(w-M.m[0])/(M.m[1]-M.m[0]||1))*(1-(S().fit||0)*.0018):.5;q.k=.6;
    const r=await g.games.reel({name:hard>1.15?'شي ثقيل! لا ترخي الخيط':'ماسكة! على هونك',hard,cb:(k,p)=>{q.k=k;q.p=p}});if(f!==q)return;if(r===null){end();return}if(!r){q.st='ready';q.k=0;g.sfx('whoosh',.6);ui.bubble(g.player,one(SAY.lost),2.2);S().stat.lost=(S().stat.lost||0)+1;return}await show(id,w)};
  /** hold it up for the camera */
  const show=async(id,w)=>{const q=f,p=g.player,P=g.phys,s=S(),M=FISH[id];q.st='show';q.k=0;g.fx.splash(q.at[0]+cos(q.h)*3.2,q.at[2]+sin(q.h)*3.2,1);g.sfx('splash',.8);const j=M?-1:Math.floor(R()*3),art=M?fishArt(id,w):junk(j);await wait(.25);if(f!==q)return;q.shot=1;g.cut=true;g.input.on=false;q.fish=g.things.tie(g.things.put(art,p.x,p.y-60,p.z,0,{shadow:0,room:null}),p,2,{up:M?belly(id,w)+.005:.05,fwd:id==='gubgub'?.02:-.045});q.act.anim='hold';q.act.k=0;q.act.ph=0;
    // the sea stays behind him
    const face=q.h+PI,b=q.boat;if(b)q.da=wrap(face-b.yaw);else q.act.h=face;let c=null;for(const[a,d]of[[.42,1.9],[-.42,1.9],[.8,1.8],[-.8,1.8],[0,1.7],[1.3,1.6],[-1.3,1.6]]){const x=p.x+cos(face+a)*d,z=p.z+sin(face+a)*d;if(b||P.ray(p.x,p.y+1.4,p.z,x,p.y+1.45,z)>.99){c=[x,z];break}}c=c||[p.x+cos(face)*1.3,p.z+sin(face)*1.3];const lx=-sin(face)*.0,lz=0;g.cam.cut({x:c[0],y:p.y+1.42,z:c[1],tx:p.x+cos(face)*.18+lx,ty:p.y+1.27,tz:p.z+sin(face)*.18+lz,fov:44,move:[(p.x-c[0])*.05,0,(p.z-c[1])*.05]});
    let title,text,rec=0;if(M){s.fish.push({k:id,w});s.stat.fish=(s.stat.fish||0)+1;const was=best()[id]||0;if(w>was){best()[id]=w;rec=was>0}const rel=(w-M.m[0])/(M.m[1]-M.m[0]||1);title=M.n+' '+ar(w.toFixed(2)).replace('.','٫')+' كجم';text=(rec?'رقم قياسي لك! ':'')+'طوله '+ar(Math.round(span(id,w)*100))+' سم — يسوى '+bd(Math.round(M.p*w*8.5)/10)+' د.ب';ui.bubble(p,one(rel>.6?SAY.big:rel>.25?SAY.mid:SAY.small),2.6);g.sfx(rec||rel>.6?'star':'coin',.8)}
    else if(j===2){const got=R()<.22;title=got?'محارة… وفيها لولوة!':'محارة فاضية';text=got?'الصايغ في محل الذهب يشتريها منك':'البحر يمزح وياك';if(got)L().give('pearl',1,1);g.sfx(got?'star':'tick',.8)}
    else{title=j?'چيس بلاستيك':'نعال قديم';text=j?'طلّعته من البحر، والسلاحف تشكرك':'صاحبه أكيد للحين يدوّره';g.rep(1,'نظّفت البحر');g.sfx('tick',.7)}
    ui.card(title,text,4.2);for(let t=0;t<4;t+=.05){await wait(.05);if(f!==q)return;if(t>.9&&(g.input.take('use')||g.input.take('skip')||g.input.take('jump')||g.input.take('talk')))break}
    q.fish.kill();q.fish=null;ui.e.over.querySelectorAll('.card').forEach(x=>x.remove());q.shot=0;g.cam.cut(null);g.cut=false;g.input.on=!g.paused;if(b)q.da=q.da0;else q.act.h=q.h;q.act.anim='fish';q.act.fade=.3;q.st='ready';box();g.cam.snap((b?b.yaw+q.da0:q.h)+.36);for(const m of g.mods)m.caught&&m.caught(M?id:null,w)};
  const M={
    begin(){clean();near=null;S().best=S().best||{}},
    update(dt){const p=g.player;if(f&&p.act!==f.act){const b=f.boat;clean();if(b){b.anchor=false}}
      if(!f){if((nt-=dt)<=0){nt=.3;near=null;if(!p.act&&!p.carry&&free()){if(p.car)near=boatOk()?1:null;else if(p.state==='foot'&&p.speed<4.4&&!p.hide&&!g.traffic.nearestCar(p.x,p.z,3.6,p.y))near=edge()}
          if(near!==null&&!L().has('rod')&&!p.car&&p.speed<.4&&told!==S().day){told=S().day;ui.hint('البحر قدّامك… الخيط والسنّارة عند بيّاع السمچ بـ ٩ د.ب',7)}}return}
      const q=f,i=g.input;q.t+=dt;q.kick=Math.max(0,(q.kick||0)-dt);const T=g.time;
      if(q.st==='cast'){const t=q.act.ph=Math.min(1,q.t/.95);q.pitch=t<.45?-1.45*(t/.45):t<.62?-1.45+1.75*((t-.45)/.17):.30-.30*(t-.62)/.38;if(t>.56&&!q.flew){q.flew=.001;g.sfx('whoosh',.8)}if(q.flew){q.flew+=dt/(.45+q.to[2]*.035);if(q.flew>=1){q.act.anim='fish';q.act.fade=.35;q.pitch=0;g.fx.splash(q.to[0],q.to[1],.2);q.rip.add(...q.to,1.1);setTimeout(()=>f===q&&q.rip.add(q.to[0],q.to[1],.7),260);g.sfx('splash',.28,0,q.to[0],q.to[1]);settle()}}}
      else if(q.st==='wait'){q.act.k=q.kick>0?.6:0;q.pitch*=1-Math.min(1,dt*5);
        if(q.nib&&q.t>q.nib){q.nib=0;q.nibT=.75;q.rip.add(q.b[0],q.b[1],.45);g.sfx('tick',.35,0,...q.b)}q.nibT=Math.max(0,q.nibT-dt);
        if(q.in>0){q.in-=dt;if(q.in<=0){q.in=0;ui.goal('انطر العوّامة…','اسحب أول ما تغطس، مو قبل');ui.bubble(g.player,one(SAY.late),2);L().give('bait',-1,1);if(!bait()){ui.toast('خلص الييم! عند بيّاع السمچ العشر بنص دينار','fish');q.st='ready';return}q.t=0;q.bite=patience();q.nib=0}}
        else if(q.t>q.bite){q.in=i.kind==='touch'?1.5:1.25;ui.goal('اسحب الحين!','{use}');g.sfx('splash',.45,0,...q.b);g.sfx('ping',.5);try{navigator.vibrate&&navigator.vibrate([50,40,90])}catch{}g.fx.splash(q.b[0],q.b[1],.3);q.rip.add(q.b[0],q.b[1],1.2);q.rip.add(q.b[0]+.1,q.b[1],.7)}
        if(i.on&&hy(i.mx,i.my)>.6){q.mv=(q.mv||0)+dt;if(q.mv>.35){end();return}}else q.mv=0}
      else if(q.st==='reel'){const d=1-.72*clamp((q.p-.3)/.7,0,1),w=sin(T*1.7)*1.6+sin(T*3.1+1)*.7;const dx=q.to[0]-q.at[0],dz=q.to[1]-q.at[2],l=hy(dx,dz)||1;q.b[0]+=(q.at[0]+dx*d-dz/l*w-q.b[0])*Math.min(1,dt*3);q.b[1]+=(q.at[2]+dz*d+dx/l*w-q.b[1])*Math.min(1,dt*3);q.act.k=q.k;if((q.sp=(q.sp||0)-dt)<0){q.sp=.35+R()*.5;q.rip.add(q.b[0],q.b[1],.6+R()*.5);g.fx.splash(q.b[0]+(R()-.5)*.4,q.b[1]+(R()-.5)*.4,.25+q.k*.3);if(R()<.5)g.sfx('splash',.14,0,...q.b)}if((q.tk=(q.tk||0)-dt)<0){q.tk=q.k<.5?.09:.16;g.sfx('tick',q.k<.5?.10:.20)}}
      else if(q.st==='ready'){q.act.k=0;if(i.on&&hy(i.mx,i.my)>.6&&q.t>.4){q.mv=(q.mv||0)+dt;if(q.mv>.2)end()}else q.mv=0}},
    /** the rod, the line and the float follow the hand */
    draw(K){const q=f;if(!q||!q.rods[0].G)return;const p=g.player,vis=g.row>=0&&q.st!=='show';if(!vis){for(const r of q.rods)r.G.visible=false;q.bob.G.visible=false;q.line.show(false);return}K.palm(g.row,p,1,v);const k=q.st==='reel'?q.k:q.in>0?.4:q.kick>0?.5:0,i=k>.6?2:k>.12?1:0;q.rods.forEach((r,j)=>{r.G.visible=j===i;if(j===i){r.G.position.copy(v);r.G.rotation.set(q.pitch,HP-p.h,0,'YXZ')}});const[ty,tz]=tip(B[i]),c=cos(q.pitch),s=sin(q.pitch),Y=ty*c-tz*s,Z=ty*s+tz*c,T=[v.x+cos(p.h)*Z,v.y+Y,v.z+sin(p.h)*Z],t=g.time;q.tp=T;
      let x,y,z,sag=.25;if(q.st==='ready'||q.st==='cast'&&!q.flew){x=T[0]-cos(p.h)*.05;y=T[1]-.75;z=T[2]-sin(p.h)*.05;sag=0}else if(q.st==='cast'){const u=q.flew;x=T[0]+(q.to[0]-T[0])*u;z=T[2]+(q.to[1]-T[2])*u;y=T[1]*(1-u)+4.2*u*(1-u)*(q.to[2]/10);sag=.4}else{x=q.b[0];z=q.b[1];y=sin(t*1.9+x)*.022+sin(t*3.1+z)*.012;if(q.nibT>0)y-=.05*Math.abs(sin(q.nibT*13));if(q.in>0)y-=.20+.05*sin(t*19);if(q.st==='reel'){y-=.16+.06*sin(t*11);sag=.02}}
      q.bob.G.visible=true;q.bob.G.position.set(x,y,z);q.bob.G.rotation.set(q.st==='reel'?.7:sin(t*1.3)*.10,HP-p.h,sin(t*1.7)*.08,'YXZ');q.line.show(true);q.line.set(T,[x,y+.12,z],sag)},
    prompt(){if(f){if(q0())return null;return f.st==='wait'?[['use','اسحب','fish'],['talk','لفّ الخيط','x']]:f.st==='ready'?[['use','ارمِ الخيط','fish'],['talk','خلاص','x']]:null}if(near===null||!L().has('rod'))return null;return g.player.car?[['talk','ارمِ الخيط من الطرّاد','fish']]:[['use','ارمِ الخيط','fish']]},
    use(){if(f){if(f.st==='wait')strike();else if(f.st==='ready')cast();return true}if(near===null||g.player.car||!L().has('rod')||!free())return false;const a=edge();if(a===null)return false;begin(a);cast();return true},
    talk(){if(f){if(f.st==='wait'||f.st==='ready')end();return true}if(!g.player.car||!L().has('rod')||!free()||!boatOk())return false;const b=g.player.car,a=wrap(g.cam.yaw-b.yaw);begin(b.yaw+(Math.abs(a)<.35?.5*(Math.sign(a)||1):a),b);cast();return true},
    faint(){clean();return false},busted(){clean();return false}};
  const q0=()=>f.st==='show'||f.st==='cast'||f.st==='reel';
  g.add(M);g.fishing={SPOTS,get on(){return!!f},get state(){return f},end,edge,best,M};return M}
void ITEMS;
