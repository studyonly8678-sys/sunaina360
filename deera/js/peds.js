// People on the pavements: they stroll, stop to talk, answer greetings, jump out of the way and tell you off.
import{along,leave,lanesOf}from'./roads.js';
import{looks}from'./people.js';
import{Body}from'./player.js';
import{wrap,clamp}from'./camera.js';
import{pick}from'./traffic.js';
import{say}from'./talk.js';
const MIX=[['thobe',24],['shmagh',7],['plain',9],['casual',22],['worker',14],['abaya',11],['abaya2',8],['lady',2],['boy',5],['girl',3]],p1={},gr={};
const grp=k=>k==='boy'||k==='girl'?'K':k==='abaya'||k==='abaya2'||k==='lady'?'F':k==='worker'||k==='cook'||k==='mech'?'W':'';
export class Ped extends Body{constructor(x,z,h,kind,seed=Math.random(),o){super(x,z,h,looks(kind,seed,o));this.kind=kind;this.grp=grp(kind);this.st='walk';this.tm=0;this.v0=1.15+seed*.5;if(this.grp==='K')this.v0+=.5;this.seed=seed;this.mood=0;this.cd=0;this.role=null}}
export class Peds{
  constructor(g){this.g=g;this.G=g.world.G;this.l=[];this.max=g.Q.peds;this.R=g.Q.hi?125:85;this.dens=1;this.fill=true;this.shots=[]}
  make(kind,x,z,h,o={}){const p=new Ped(x,z,h,kind,o.seed,o.look);const q=this.g.phys.ground(x,z,(o.y??this.g.world.T.h(x,z))+.6,gr);p.y=p.gy=q.h;const{look,...e}=o;Object.assign(p,e);this.l.push(p);return p}
  remove(p){const i=this.l.indexOf(p);if(i>=0)this.l.splice(i,1);p.dead=true}
  // ---------------------------------------------------------- walking along the street
  lateral(e,side){const G=this.G;return G.cls[e]===9?side*G.hw[e]*.45:side*(G.hw[e]+(G.side[e]>.5?G.side[e]*.55:1.0))}
  step(p){const G=this.G;if(!p.way){const n=this.g.phys.nearest(p.x,p.z,120,e=>G.cls[e]>=2&&G.cls[e]<=9);if(!n){p.st='idle';p.tm=9;p.tx=p.x;p.tz=p.z;return}p.way={e:n.e,dir:Math.random()<.5?1:-1,side:n.u>0?1:-1,s:n.s}}const w=p.way,L=G.len[w.e];w.s+=w.dir*(7+Math.random()*6);const tr=1.5;if(w.s<tr||w.s>L-tr){const n=w.dir>0?G.b[w.e]:G.a[w.e],l=[];for(let i=G.adj0[n];i<G.adj0[n+1];i++){const q=G.adj[i],f=q>>1,end=q&1;if(G.cls[f]<2||G.cls[f]>9||G.link[f]||G.flags[f]&34||G.hot[f]>=0||f===w.e&&G.adj0[n+1]-G.adj0[n]>1)continue;l.push([{f,end},G.cls[f]===8?.5:G.cls[f]<5?1:2])}
      if(!l.length){w.dir=-w.dir;w.s=clamp(w.s,tr,L-tr)}else{const{f,end}=pick(l,Math.random()),M=G.len[f],t0=Math.min(M*.4,(end?G.trimB[f]:G.trimA[f])+1.2);w.e=f;w.dir=end?-1:1;w.s=end?M-t0:t0;let b=1e9;for(const sd of[-1,1]){const u=this.lateral(f,sd);along(G,f,w.s,p1);const x=p1.x-p1.dz*u,z=p1.z+p1.dx*u,d=Math.hypot(x-p.x,z-p.z);if(d<b){b=d;w.side=sd}}}}
    along(G,w.e,w.s,p1);const u=this.lateral(w.e,w.side)+(Math.random()-.5)*.5;p.tx=p1.x-p1.dz*u;p.tz=p1.z+p1.dx*u;p.stuck=0}
  spawn(init){const g=this.g,G=this.G,x=g.fx0,z=g.fz0,R=this.R,c=G.near(x,z,R);if(!c.length)return;for(let q=0;q<8;q++){const e=c[Math.floor(Math.random()*c.length)],cl=G.cls[e];if(cl<2||cl>9||cl===8&&Math.random()<.7||G.hot[e]>=0||G.link[e]||G.flags[e]&34||G.len[e]<16||cl!==9&&G.side[e]<.5)continue;const side=Math.random()<.5?-1:1,s=2+Math.random()*(G.len[e]-4);along(G,e,s,p1);const u=this.lateral(e,side),X=p1.x-p1.dz*u,Z=p1.z+p1.dx*u,d=Math.hypot(X-x,Z-z);if(d>R||d<(init?9:26))continue;if(!init&&d<R*.7&&g.seen(X,Z))continue;let ok=true;g.phys.touch(X,Z,.35,p1.h+g.world.T.h(X,Z)+.4,g.world.T.h(X,Z)+1.6,()=>{ok=false});if(!ok)continue;const old=g.zone?.old;let kind=pick(MIX,Math.random());const hr=g.world.hour;if((hr<6||hr>22.5)&&(kind==='boy'||kind==='girl'))kind='casual';
      const dir=Math.random()<.5?1:-1,p=this.make(kind,X,Z,Math.atan2(p1.dz*dir,p1.dx*dir));p.way={e,dir,side,s};this.step(p);if(Math.random()<.24&&cl!==9){p.st='idle';p.tm=12+Math.random()*40;p.act=Math.random()<.35?'phone':'idle';if(Math.random()<.62){const k2=p.grp==='F'?'abaya':p.grp==='K'?'boy':p.grp==='W'?'worker':pick([['thobe',3],['plain',2],['casual',2],['shmagh',1]],Math.random()),a=Math.random()*6.28,b=this.make(k2,X+Math.cos(a)*.95,Z+Math.sin(a)*.95,a+3.14);b.way={e,dir:-dir,side,s};b.tx=b.x;b.tz=b.z;b.st='idle';b.tm=p.tm;p.h=a;p.act='talk';b.act='talk';b.pal=p;p.pal=b}}return}}
  onRoad(O){for(const p of this.l){if(p.shadowOnly||p.st==='seat')continue;if(p.st==='fall'||p.crossing||p.vx*p.vx+p.vz*p.vz>.1||p.st==='scold')O.push({x:p.x,y:p.y,z:p.z,r:.45,vx:p.vx,vz:p.vz,o:0})}}
  // ---------------------------------------------------------- reactions
  react(p,st,t){if(p.fixed&&st==='flee')return;p.st=st;p.tm=t;p.pal=null}
  speak(p,key,t=2.6){if(this.g.time<(p.quiet||0))return;p.quiet=this.g.time+1.2;this.g.ui.bubble(p,typeof key==='string'&&key.length<9&&/^[a-zA-Z]+$/.test(key)?say(key):key,t)}
  greetAll(){const g=this.g,pl=g.player;let n=0,first=0;for(const p of this.l){const d=Math.hypot(p.x-pl.x,p.z-pl.z);if(d>8.5||p.st==='fall'||p.st==='flee')continue;if(p.st!=='seat'&&!p.fixed){p.st='greet';p.tm=2.4}p.look=p.look;p.face=1;if(g.time>(p.hello||-1)){p.hello=g.time+180;first++;setTimeout(()=>{if(!p.dead)this.speak(p,'salam'+p.grp)},350+n*420+Math.random()*250)}n++}return[n,first]}
  hit(p,vx,vz,f,who){if(p.st==='fall')return;const g=this.g;p.st='fall';p.tm=1.4+Math.min(2.6,f*.16);p.vx=vx;p.vz=vz;p.vy=Math.min(5,f*.33);p.on=false;p.ph=0;p.play('tumble',.08);p.by=who;g.sfx('thud',.8,0,p.x,p.z);p.up=0}
  scare(x,z,r,src){for(const p of this.l){if(p.fixed||p.st==='fall'||p.st==='seat')continue;const d=Math.hypot(p.x-x,p.z-z);if(d<r&&p.st!=='flee'){p.st='flee';p.tm=4+Math.random()*4;p.fx=x;p.fz=z;p.pal=null;if(Math.random()<.35)this.speak(p,'flee')}}}
  update(dt){const g=this.g,P=g.phys,x=g.fx0,z=g.fz0,pl=g.player,car=pl.car;
    for(let i=this.l.length-1;i>=0;i--){const p=this.l[i],d=Math.hypot(p.x-x,p.z-z);p.d=d;p.cd-=dt;if(!p.keep&&d>this.R+22){this.l.splice(i,1);p.dead=true;continue}if(p.ctl){p.ctl(p,dt);p.tick(dt);continue}
      const cl=d<60;p.tm-=dt;let s=0,tx=p.tx,tz=p.tz;
      if(p.st==='seat'){p.play(p.act||'sit');p.tick(dt);if(p.face&&d<9)p.look2=clamp(wrap(-Math.atan2(pl.z-p.z,pl.x-p.x)+p.h),-1.1,1.1)*Math.min(1,(p.lk=(p.lk||0)+dt*2));continue}
      if(p.st==='fall'){p.vy-=11.5*dt;p.y+=p.vy*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;if(cl)p.walls(P,.3);const o=P.ground(p.x,p.z,p.y+.5,gr);p.gy=o.h;if(p.y<=o.h){p.y=o.h;p.vy=0;const k=Math.exp(-3.4*dt);p.vx*=k;p.vz*=k;if(p.anim==='tumble'&&p.speed<3)p.play('fall',.25)}else if(p.anim==='tumble')p.ph+=dt*Math.min(9,p.speed*1.2);
        if(p.tm<=0&&p.speed<.8&&p.vy===0){p.play('idle',.7);p.on=true;p.st=p.by&&Math.random()<.75?'scold':'flee';p.tm=p.st==='scold'?4.5:6;p.fx=pl.x;p.fz=pl.z;this.speak(p,p.st==='scold'?'hit':'flee',3);if(p.st==='scold')p.next=g.time+2.4}p.tick(dt);continue}
      // a car coming at them
      if(car&&!car.t.air&&!p.fixed&&car.speed>4.5&&d<26&&p.st!=='dodge'&&p.cd<0){const vx=car.vx,vz=car.vz,sp=car.speed,dx=p.x-car.x,dz=p.z-car.z,f=(dx*vx+dz*vz)/sp,w=(-dx*vz+dz*vx)/sp;if(f>0&&f<sp*1.0+4&&Math.abs(w)<car.t.W/2+1.1){p.st='dodge';p.tm=.75;p.cd=2.5;const q=Math.sign(w)||1;p.dx=-vz/sp*q;p.dz=vx/sp*q;if(Math.random()<.6)this.speak(p,'careful');p.pal=null}}
      if(p.st==='walk'){if(tx===undefined)this.step(p);const l=Math.hypot(tx-p.x,tz-p.z);if(l<.6||(p.stuck+=dt)>16){this.step(p);if(Math.random()<.02){p.st='idle';p.tm=5+Math.random()*12;p.act=Math.random()<.5?'phone':'idle'}}s=p.v0;if(p.stuck>9&&!g.seen(p.x,p.z)){this.l.splice(i,1);p.dead=true;continue}}
      else if(p.st==='flee'){const a=Math.atan2(p.z-p.fz,p.x-p.fx);tx=p.x+Math.cos(a)*5;tz=p.z+Math.sin(a)*5;s=4.6;if(p.tm<=0){p.st=p.way?'walk':'idle';p.tm=8}}
      else if(p.st==='dodge'){tx=p.x+p.dx*3;tz=p.z+p.dz*3;s=4.4;if(p.tm<=0){p.st='scold';p.tm=2.2}}
      else if(p.st==='greet'||p.st==='scold'||p.st==='wait'){const a=Math.atan2(pl.z-p.z,pl.x-p.x);p.h=wrap(p.h+wrap(a-p.h)*Math.min(1,dt*7));if(p.st==='scold'&&p.next&&g.time>p.next){p.next=0;this.speak(p,'scold',3)}if(p.tm<=0){p.st=p.way?'walk':'idle';p.tm=10;p.act='idle'}}
      else if(p.st==='idle'){if(p.tm<=0){if(p.way&&!p.fixed){p.st='walk';p.pal=null}else p.tm=9}}
      if(s){const l=Math.hypot(tx-p.x,tz-p.z)||1,a=1-Math.exp(-7*dt);p.vx+=((tx-p.x)/l*s-p.vx)*a;p.vz+=((tz-p.z)/l*s-p.vz)*a}else{const k=Math.exp(-9*dt);p.vx*=k;p.vz*=k}
      const v=p.speed;if(v>.05){p.x+=p.vx*dt;p.z+=p.vz*dt;if(cl){const h=p.walls(P);if(h&&p.st==='walk'){p.x+=-h.nz*dt*.8;p.z+=h.nx*dt*.8;p.stuck+=dt*2}if(g.traffic.block(p,p.st!=='seat')){p.tick(dt);continue}}else if(v>.4&&d<this.R)g.traffic.block(p,false);if(v>.3&&p.st!=='greet')p.h=wrap(p.h+wrap(Math.atan2(p.vz,p.vx)-p.h)*Math.min(1,dt*7))}
      else if(cl&&p.d<12&&!p.fixed)g.traffic.block(p,true);
      if(cl||(p.gt=(p.gt||0)-dt)<0){p.gt=.4;const o=P.ground(p.x,p.z,p.y+.6,gr);p.y+=clamp(o.h-p.y,-dt*6,dt*4);if(Math.abs(o.h-p.y)>2)p.y=o.h;p.gy=o.h}
      if(v>.25){if(p.anim!=='gait')p.play('gait',.2);p.gait(dt,v)}else p.play(p.st==='greet'?p.tm>1.2?'wave':'idle':p.st==='scold'?'scold':p.st==='idle'?p.act||'idle':'idle',.25);p.tick(dt)}
    if(P.room)return;const hr=g.world.hour,busy=hr<5?.10:hr<7?.55:hr<11?.8:hr<15.5?.55:hr<22?1:.4,want=Math.round(this.max*busy*this.dens*g.crowdK),n=this.l.reduce((s,p)=>s+(p.keep||p.role?0:1),0);if(this.fill){for(let k=0;k<want*3&&this.l.length<want;k++)this.spawn(true);this.fill=false}else if(n<want&&Math.random()<dt*14)this.spawn(false);this.fly(dt)}
  // ---------------------------------------------------------- things that are thrown: slippers and pebbles
  /** by: who threw it at the player */
  toss(x,y,z,vx,vy,vz,kind,by=null){this.shots.push({x,y,z,vx,vy,vz,k:kind,t:0,a:0,by})}
  fly(dt){const g=this.g;for(let i=this.shots.length-1;i>=0;i--){const s=this.shots[i];s.t+=dt;s.a+=dt*14;s.vy-=9.8*dt*(s.k===2?.45:1);const n=Math.max(1,Math.ceil(Math.hypot(s.vx,s.vz)*dt/.35));let end=s.t>3;for(let q=0;q<n&&!end;q++){const h=dt/n;s.x+=s.vx*h;s.y+=s.vy*h;s.z+=s.vz*h;if(s.by){const p=g.player;if(!p.car&&p.state!=='fall'&&Math.hypot(p.x-s.x,p.z-s.z)<.42&&s.y>p.y&&s.y<p.y+1.8){end=true;g.slapped(s.by,s);break}}else for(const p of this.l){if(p.st==='fall'||p.st==='seat'&&p.role)continue;if(Math.hypot(p.x-s.x,p.z-s.z)<.42&&s.y>p.y&&s.y<p.y+1.85){end=true;g.struck(p,s);break}}if(!end){g.phys.touch(s.x,s.z,.08,s.y-.05,s.y+.05,()=>{end=true});for(const c of g.traffic.cars){if(c===g.player.car)continue;const[u,w]=c.local(s.x,s.z);if(Math.abs(u)<c.t.L/2&&Math.abs(w)<c.t.W/2&&s.y<c.y+c.t.H&&s.y>c.y){end=true;g.pinged(c,s)}}if(s.y<g.phys.ground(s.x,s.z,s.y+.5,gr).h)end=true}}if(end){g.sfx('slap',.5,0,s.x,s.z);this.shots.splice(i,1)}}}
  nearest(x,z,r,f=()=>true){let b=null,bd=r;for(const p of this.l){if(p.st==='fall'||!f(p))continue;const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;b=p}}return b}
  draw(K){for(const p of this.l)p.row=-1;const g=this.g,x=g.cam.c.position.x,z=g.cam.c.position.z,cy=Math.cos(g.cam.yaw),sy=Math.sin(g.cam.yaw),t=g.time,L=this.l.filter(p=>{const dx=p.x-x,dz=p.z-z;p.dc=Math.hypot(dx,dz);return p.dc<this.R+30&&(p.dc<6||dx*cy+dz*sy>-3)}).sort((a,b)=>a.dc-b.dc);for(const p of L){if(p.hide){p.row=-1;continue}p.row=K.add({look:p.look,x:p.x,y:p.y,z:p.z,h:p.h,anim:p.anim,from:p.from,w:p.w,ph:p.ph,k:p.k,gy:p.gy,look2:p.look2,shadow:p.st==='seat'?0:1},p.still?p.seed*20:t+p.seed*20)}}
}
export{lanesOf,leave};
