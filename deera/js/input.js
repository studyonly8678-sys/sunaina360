// One place for keyboard, mouse, gamepad and touch. Keys are read by position (e.code), so an Arabic layout works the same.
const KEYS={use:['KeyF','Enter'],talk:['KeyE'],jump:['Space'],run:['ShiftLeft','ShiftRight'],hit:['KeyX','ControlLeft'],swap:['KeyQ'],greet:['KeyG'],horn:['KeyH'],radio:['KeyR'],cam:['KeyC'],lamps:['KeyL'],map:['KeyM'],phone:['KeyP','Tab'],pause:['Escape'],back:['KeyB'],skip:['KeyN'],yes:['KeyY'],up:['KeyW','ArrowUp'],down:['KeyS','ArrowDown'],left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight']};
const PAD={use:3,jump:0,run:1,hit:2,talk:4,swap:5,horn:10,back:11,cam:8,pause:9,phone:12,lamps:13,radio:15,greet:14};
const OF={};for(const k in KEYS)for(const c of KEYS[k])OF[c]=k;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,dead=(v,d=.16)=>Math.abs(v)<d?0:(v-Math.sign(v)*d)/(1-d);
export class Input{
  constructor(canvas){this.c=canvas;this.held=new Set();this.now=new Set();this.vb=new Set();this.mode='foot';this.lx=this.ly=0;this.touch=matchMedia('(pointer:coarse)').matches;this.kind=this.touch?'touch':'keys';this.stick=null;this.eye=null;this.mx=this.my=0;this.sens=1;this.invert=false;this.on=true;this.lock=false;this.padWas={};this.idle=0;this.pinch=0;this.zoom=0;this.blocked=()=>false;
    const typing=e=>/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'');
    addEventListener('keydown',e=>{if(typing(e))return;const a=OF[e.code];if(!a)return;if(e.ctrlKey&&e.code!=='ControlLeft'||e.metaKey||e.altKey)return;if(a!=='pause'||this.on)e.preventDefault();this.kind='keys';if(!e.repeat){this.held.add(a);this.now.add(a)}});
    addEventListener('keyup',e=>{const a=OF[e.code];if(a){this.held.delete(a)}});addEventListener('blur',()=>{this.held.clear();this.vb.clear();this.release()});
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('pointerdown',e=>{if(!this.on||this.blocked())return;if(e.pointerType==='touch'||e.pointerType==='pen'){this.kind='touch';this.touch=true;e.preventDefault();const r=canvas.getBoundingClientRect();try{canvas.setPointerCapture(e.pointerId)}catch{}
          if(!this.noStick&&e.clientX-r.left<r.width*.42&&!this.stick)this.stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};else if(!this.eye)this.eye={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),m:0}}
      else{this.kind='keys';const was=this.lock;if(!was){this.grab();this.drag={x:e.clientX,y:e.clientY,m:0}}if(e.button===0&&was)this.now.add('hit');if(e.button===2)this.held.add('aim')}});
    addEventListener('pointermove',e=>{if(this.stick&&e.pointerId===this.stick.id){const s=this.stick,R=58;let dx=e.clientX-s.x,dy=e.clientY-s.y;const l=Math.hypot(dx,dy);if(l>R*1.5){s.x+=dx*(1-R*1.5/l);s.y+=dy*(1-R*1.5/l);dx=e.clientX-s.x;dy=e.clientY-s.y}s.dx=clamp(dx/R,-1,1);s.dy=clamp(dy/R,-1,1)}
      else if(this.eye&&e.pointerId===this.eye.id){const s=this.eye,dx=e.clientX-s.x,dy=e.clientY-s.y;this.lx+=dx*.0062;this.ly+=dy*.0050;s.m+=Math.abs(dx)+Math.abs(dy);s.x=e.clientX;s.y=e.clientY}
      else if(e.pointerType==='mouse'){if(this.lock){this.lx+=e.movementX*.0024;this.ly+=e.movementY*.0021}else if(this.drag&&e.buttons){const a=e.clientX-this.drag.x,b=e.clientY-this.drag.y;this.lx+=a*.0052;this.ly+=b*.0045;this.drag={x:e.clientX,y:e.clientY,m:this.drag.m+Math.abs(a)+Math.abs(b)}}}});
    addEventListener('pointerdown',()=>{if(!this.on&&!this.blocked())this.now.add('skip')},{passive:true});
    const up=e=>{if(this.stick&&e.pointerId===this.stick.id)this.stick=null;if(this.eye&&e.pointerId===this.eye.id)this.eye=null;if(e.pointerType==='mouse'){if(this.nolock&&this.drag&&this.drag.m<5&&e.button===0&&this.on&&!this.blocked())this.now.add('hit');this.drag=null;if(e.button===2)this.held.delete('aim')}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
    canvas.addEventListener('wheel',e=>{this.zoom+=Math.sign(e.deltaY);e.preventDefault()},{passive:false});
    document.addEventListener('pointerlockchange',()=>{const was=this.lock;this.lock=document.pointerLockElement===canvas;if(this.lock)this.ever=true;if(was&&!this.lock&&this.on&&this.onUnlock)this.onUnlock()});
    addEventListener('gamepadconnected',()=>{this.kind='pad'})}
  /** ask for the mouse; where the page may not have it, dragging turns the camera instead */
  grab(){if(this.lock||this.nolock||!this.c.requestPointerLock)return;try{const p=this.c.requestPointerLock();p&&p.catch&&p.catch(e=>{if(e&&e.name!=='NotAllowedError'||!this.ever&&(this.miss=(this.miss||0)+1)>2)this.nolock=true})}catch{this.nolock=true}}
  release(){if(this.lock)try{document.exitPointerLock()}catch{}}
  /** on-screen buttons */
  press(a){this.kind='touch';this.vb.add(a);this.now.add(a)}
  lift(a){this.vb.delete(a)}
  is(a){return this.held.has(a)||this.vb.has(a)||!!this.pb?.has(a)}
  hit(a){return this.now.has(a)}
  take(a){const v=this.now.has(a);this.now.delete(a);return v}
  /** called once per frame before anything reads the state */
  poll(dt){const pb=this.pb=new Set();let gx=0,gy=0,rt=0,lt=0;let pad=null;try{for(const p of navigator.getGamepads?.()||[])if(p&&p.connected&&p.mapping==='standard'){pad=p;break}}catch{}
    if(pad){const b=i=>pad.buttons[i]?.value||0;gx=dead(pad.axes[0]);gy=dead(pad.axes[1]);const rx=dead(pad.axes[2]),ry=dead(pad.axes[3]);this.lx+=rx*Math.abs(rx)*dt*3.4;this.ly+=ry*Math.abs(ry)*dt*2.4;rt=b(7);lt=b(6);let any=Math.abs(gx)+Math.abs(gy)+Math.abs(rx)+Math.abs(ry)+rt+lt>.2;for(const a in PAD){const d=b(PAD[a])>.5;if(d){pb.add(a);any=true;if(!this.padWas[a])this.now.add(a)}this.padWas[a]=d}if(any)this.kind='pad'}
    const k=(a,b)=>(this.is(a)?1:0)-(this.is(b)?1:0);let x=k('right','left')+gx,y=k('up','down')-gy;if(this.stick){x+=this.stick.dx;y-=this.stick.dy}
    this.mx=clamp(x,-1,1);this.my=clamp(y,-1,1);const s=this.stick;
    // steering from keys builds up gradually, analogue input is direct
    const raw=s?clamp(s.dx*1.12,-1,1):gx?gx:k('right','left'),analog=!!(s||gx);const tgt=analog?Math.sign(raw)*Math.pow(Math.abs(raw),1.35):raw;this.st=(this.st||0);this.st=analog?tgt:this.st+clamp(tgt-this.st,-dt*(tgt?3.6:6),dt*(tgt?3.6:6));
    this.gas=clamp((this.is('up')?1:0)+rt+(this.vb.has('gas')?1:0),0,1);this.brake=clamp((this.is('down')?1:0)+lt+(this.vb.has('brake')?1:0),0,1);this.hand=this.is('jump')?1:0;this.steer=this.st;
    this.dx=this.lx*this.sens;this.dy=this.ly*this.sens*(this.invert?-1:1);this.lx=this.ly=0;if(Math.abs(this.dx)+Math.abs(this.dy)>.002)this.idle=0;else this.idle+=dt;this.dz=this.zoom;this.zoom=0}
  end(){this.now.clear()}
}
export const keyName=a=>({use:'F',talk:'E',jump:'مسافة',run:'Shift',hit:'X',swap:'Q',greet:'G',horn:'H',radio:'R',cam:'C',lamps:'L',map:'M',phone:'P',pause:'Esc',back:'B'}[a]||a);
export const padName=a=>({use:'Y',talk:'LB',jump:'A',run:'B',hit:'X',swap:'RB',greet:'◄',horn:'L3',radio:'►',cam:'⧉',lamps:'▼',phone:'▲',pause:'≡',back:'R3'}[a]||a);
