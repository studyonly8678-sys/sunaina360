// The camera of the phone: look through it, zoom, turn it around for a picture of yourself, press the shutter.
import{SIGHTS}from'./places.js';
import{svg}from'./icons.js';
import{carRay}from'./script.js';
import{clamp}from'./camera.js';
export class Lens{
  constructor(g){this.g=g;this.on=false;this.f=46;this.self=false;this.t=0;g.lens=this;g.photo=()=>{this.open()}}
  /** o.watch(lens) gives the words shown in the frame, o.shot(lens) runs with every picture */
  open(o={}){const g=this.g,p=g.player;if(this.on||g.cut||p.car||p.act||p.state!=='foot')return false;this.on=true;this.o=o;this.self=false;this.f=o.fov||46;this.t=0;this.txt=null;g.cam.lens=this;g.cam.pitch=clamp(g.cam.pitch+.13,-.6,.4);p.hide=true;p.emote=null;g.sfx('tick',.5);
    const e=this.el=document.createElement('div');e.className='lens';e.innerHTML=`<i></i><i></i><i></i><i></i><b class="nm" hidden></b><div class="bt"><button type="button" class="x" aria-label="سكّر">${svg('x')}</button><button type="button" class="sh" aria-label="صوّر"></button><button type="button" class="fl" aria-label="صوّر نفسك">${svg('swap')}</button></div><div class="zm"><button type="button">${svg('plus')}</button><button type="button">−</button></div><p>${g.ui.keys('{use} تصوّر، {swap} سيلفي، {jump} تسكّر')}</p><u></u>`;
    const[x,sh,fl]=e.querySelectorAll('.bt button'),[a,b]=e.querySelectorAll('.zm button'),on=(n,f)=>n.addEventListener('pointerdown',q=>{q.preventDefault();q.stopPropagation();f()});on(x,()=>this.close());on(sh,()=>this.shoot());on(fl,()=>this.flip());on(a,()=>this.zoom(-1));on(b,()=>this.zoom(1));g.ui.root.append(e);document.body.classList.add('lensing');return true}
  close(){if(!this.on)return;const g=this.g;this.on=false;this.el.remove();document.body.classList.remove('lensing');g.cam.lens=null;g.cam.first=true;g.cam.pitch=clamp(g.cam.pitch-.13,-.6,.2);g.player.hide=false;g.player.emote=null;const o=this.o;this.o={};o.done&&o.done()}
  zoom(d){this.f=clamp(this.f*(d>0?1.18:1/1.18),12,62);this.g.sfx('tick',.3)}
  flip(){const g=this.g;this.self=!this.self;g.cam.yaw+=Math.PI;g.player.hide=!this.self;g.player.emote=this.self?'offer':null;if(this.self){this.f=Math.max(this.f,50);g.cam.pitch=-.02}g.sfx('click',.5)}
  /** is a point in the middle part of the picture, near enough and not hidden? gives the distance or 0 */
  sees(x,y,z,far=12,part=.62){const c=this.g.cam.c,e=c.matrixWorld.elements,p=c.position,dx=x-p.x,dy=y-p.y,dz=z-p.z,d=Math.hypot(dx,dy,dz)||1,f=(dx*-e[8]+dy*-e[9]+dz*-e[10])/d;if(d>far||f<Math.cos(c.fov*Math.PI/360*part*Math.min(1.5,Math.max(.7,c.aspect))))return 0;return this.g.phys.ray(p.x,p.y,p.z,x,y,z)>.97&&carRay(this.g,p.x,p.y,p.z,x,y,z)>=.98?d:0}
  shoot(){if(this.t<.35)return;this.t=0;const g=this.g,p=g.player,s=p.room?null:SIGHTS.find(s=>Math.hypot(s[2]-p.x,s[3]-p.z)<260),o=this.o,u=this.el.querySelector('u');u.className='';void u.offsetWidth;u.className='go';const n=o.name||(s?s[1]:p.room?p.room.name||p.room.def.name||'':g.zoneAt(p.x,p.z).n);g.capture(n,s);o.shot&&o.shot(this)}
  /** the buttons while the camera is open; true = nothing else may use them */
  keys(i){if(!this.on)return false;if(i.take('use')||i.take('hit'))this.shoot();if(i.take('swap')||i.take('greet'))this.flip();if(i.take('jump')||i.take('phone')||i.take('cam')||i.take('pause'))this.close();for(const k of['talk','horn','lamps','radio'])i.take(k);return true}
  update(dt){if(!this.on)return;const g=this.g,p=g.player;this.t+=dt;if(g.cut||p.car||p.state!=='foot'||p.act&&!p.act.lens){this.close();return}p.lock=Math.max(p.lock,.12);p.vx=p.vz=0;p.h=g.cam.yaw+(this.self?0:0);const dz=g.input.dz;if(dz)this.f=clamp(this.f*(1+dz*.10),12,62);const w=this.o.watch?this.o.watch(this):null;if(w!==this.txt){this.txt=w;const n=this.el.querySelector('.nm');n.hidden=!w;if(w){n.textContent=w;n.classList.toggle('ok',w[0]==='✓')}}}
  /** where the camera stands: called by the follow camera */
  place(c,cam,p){const a=cam.yaw,q=cam.pitch,k=Math.cos(q);if(this.self){const y=p.y+1.52*(p.look&&p.look.scale||1),P=this.g.phys;let d=.92;const f=P.ray(p.x,y,p.z,p.x+Math.cos(a)*1.1,y+.12,p.z+Math.sin(a)*1.1);if(f<1)d=Math.max(.45,f*1.1-.15);c.position.set(p.x+Math.cos(a+.16)*d,y+.10-q*.5,p.z+Math.sin(a+.16)*d);c.lookAt(p.x-Math.sin(a)*.10,y+.02,p.z+Math.cos(a)*.10)}
    else{const x=p.x+Math.cos(a)*.24,y=p.y+(p.eye>1.3?1.56:p.eye+.1),z=p.z+Math.sin(a)*.24;c.position.set(x,y,z);c.lookAt(x+Math.cos(a)*k,y+Math.sin(q),z+Math.sin(a)*k)}}
}
