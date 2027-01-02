// Weather: clouds, rain, dust and fog over the year, wet shining streets, heat and cold. Monthly means of Manama (temperature, days with rain).
import*as THREE from'../vendor/three.module.min.js';
import{common as C,mat}from'./shaders.js';
import{env}from'./vehicle.js';
const HI=[20.7,22,25.5,30.6,36.1,38.6,39.7,39.6,37.7,34,28,22.9],LO=[14.5,15.4,18.1,22.4,27.2,30,31.4,31.5,29.5,26.4,21.6,16.8],RD=[2.5,1.9,2.5,1.3,.3,0,0,0,0,.2,1.6,2.3];
export const MONTH=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},rnd=(d,k)=>{let h=Math.imul(d+11,374761393)+Math.imul(k,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
/** four days of play are one month; the story begins in November, when the cool season does */
export const month=d=>(10+Math.floor((d-1)/4))%12;
/** what the sky has planned for a day; the first two days of a new game are clear, the third brings rain, the fifth a foggy morning */
export function forecast(d){const m=month(d),o={m,rain:null,fog:0,dust:0,cloud:rnd(d,1)*(RD[m]>1?.5:.16),hi:HI[m]+(rnd(d,2)-.5)*4,lo:LO[m]+(rnd(d,3)-.5)*3};
  if(rnd(d,4)<RD[m]/8||d===3){const L=1.6+rnd(d,5)*2.8;o.rain={a:d===3?15.5:5+rnd(d,6)*14,L,k:.4+rnd(d,7)*.6,th:rnd(d,8)<.4}}
  else if(d===5||d>2&&(m===11||m<2||m===10)&&rnd(d,9)<.22)o.fog=d===5?.6:.45+rnd(d,10)*.5;else if(d>2&&rnd(d,11)<[.03,.05,.14,.16,.16,.26,.26,.1,.05,.03,.03,.03][m])o.dust=.4+rnd(d,12)*.6;return o}
const DROPS=2600;
export class Weather{
  constructor(g){this.g=g;const W=g.wx={rain:0,wind:.1,dust:0,fog:0,cloud:0,wet:0,temp:25,lamps:false,grip:1,v:1,out:1};this.now=W;g.weather=this;g.world.wx=()=>this.paint();this.key='';this.th=0;this.fl=0;this.make();g.add({begin:()=>{this.first=1},update:dt=>this.update(dt),app:id=>{if(id!=='sky')return null;const q=this.say();return['الطقس',[{t:`${q.t} · ${q.s}`,s:q.m,i:q.i},...this.next().map((f,i)=>({t:['اليوم','باچر','عقب باچر'][i],s:`${f.t} · ${f.s}`,i:f.i}))]]}})}
  make(){const I=[],n=this.g.Q.post?DROPS:1300;for(let i=0;i<n;i++)I.push(Math.random(),Math.random(),Math.random(),Math.random());const b=new THREE.InstancedBufferGeometry();b.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));b.setIndex([0,1,2,0,2,3]);b.setAttribute('aI',new THREE.InstancedBufferAttribute(new Float32Array(I),4));b.instanceCount=n;
    const m=mat({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uV:{value:new THREE.Vector3(1,-9,.5)},uNear:{value:.9}},vs:`in vec4 aI;uniform vec3 uV,uCam;uniform vec4 uWx;uniform float uNear,uTime;out float A;out vec2 q;out vec3 wp;void main(){vec3 B=vec3(19.,13.,19.);float k=.85+.3*aI.w;vec3 p=fract(aI.xyz+(uV*uTime*k-uCam)/B);p=(p-.5)*B+uCam;vec3 d=normalize(uV),e=normalize(cross(p-uCam,d));float l=length(p-uCam);q=vec2(position.x,position.y);wp=p;A=step(fract(aI.w*7.31),uWx.y)*smoothstep(uNear,uNear+1.2,l)*(1.-smoothstep(6.,9.4,l));p+=e*position.x*(.0035+.0011*l)+d*position.y*(.34+.30*uWx.y);gl_Position=A<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fs:`in float A;in vec2 q;in vec3 wp;void main(){float a=A*(1.-q.x*q.x)*smoothstep(0.,.3,q.y)*(1.-smoothstep(.6,1.,q.y))*(.20+.16*uWx.y);vec3 c=mix(uHor,uZen,.25)*1.05+uSun*.10+lampLight(wp,vec3(0.,1.,0.))*.9+uFlash;oC=vec4(finish(c),a);}`});
    const q=this.mesh=new THREE.Mesh(b,m);q.frustumCulled=false;q.renderOrder=87;q.visible=false;this.g.world.scene.add(q)}
  /** wishes for this moment: what the day brings, or what the player chose in the settings */
  want(){const g=this.g,S=g.S,h=S.hour,f=this.f&&this.f.d===S.day?this.f:(this.f={...forecast(S.day),d:S.day}),n=this.f2&&this.f2.d===S.day+1?this.f2:(this.f2={...forecast(S.day+1),d:S.day+1}),mode=g.set.wx||'auto';let cloud=f.cloud*(.6+.4*Math.sin(h*.7+S.day)),rain=0,fog=0,dust=0,wind=.08+.1*rnd(S.day,20),th=0;
    if(mode==='auto'){for(const[q,o]of[[f,0],[n,24]])if(q.rain){const R=q.rain,t=h-R.a-o;cloud=Math.max(cloud,ss(-2.2,-.3,t)*(1-ss(R.L+.4,R.L+2.4,t)));const u=ss(0,.35,t)*(1-ss(R.L-.5,R.L,t))*R.k*(.62+.38*Math.sin(t*5.1)*Math.sin(t*2.3+1));rain=Math.max(rain,u);wind=Math.max(wind,.5*u+.2*ss(-1,0,t)*(1-ss(R.L,R.L+1,t)));if(u>.3&&R.th)th=1}fog=f.fog*ss(2.5,4.6,h)*(1-ss(7.2,9.4,h));dust=f.dust*ss(8,11.5,h)*(1-ss(17.5,21,h));wind=Math.max(wind,dust*.9)}
    else if(mode==='rain'){cloud=1;rain=.75;wind=.4;th=1}else if(mode==='dust'){dust=.85;wind=.8}else if(mode==='fog')fog=.85;else cloud=.1;
    // scripted evenings stay dry
    if(mode==='auto'&&g.story&&g.story.busy&&!(g.story.now&&g.story.now.job)){rain=0;fog*=.2;dust*=.3;th=0;cloud*=.6}
    const day=.5-.5*Math.cos((h-5+(h<5?24:0))/(h<14&&h>=5?9:15)*Math.PI*(h<14&&h>=5?1:1)+(h<14&&h>=5?0:0)),warm=h>=5&&h<14?.5-.5*Math.cos((h-5)/9*Math.PI):.5+.5*Math.cos(((h<5?h+24:h)-14)/15*Math.PI);return{cloud:cl(cloud),rain:cl(rain),fog,dust,wind:cl(wind),th,temp:f.lo+(f.hi-f.lo)*warm-4*rain-2*fog,day}}
  update(dt){const g=this.g,W=this.now;if((this.t=(this.t||0)-dt)<=0){this.t=.5;this.w=this.want()}const w=this.w,k=this.first?1:1-Math.exp(-dt/(g.set.wx&&g.set.wx!=='auto'?2.5:9)),go=(n,v)=>{W[n]+=(v-W[n])*k};if(this.first&&this.w){this.first=0;W.wet=w.rain>.05?1:0}
    for(const n of['cloud','fog','dust','wind','temp'])go(n,w[n]);go('rain',W.cloud>.6||w.rain<W.rain?w.rain:0);if(W.rain<.004&&!w.rain)W.rain=0;W.wet=cl(W.wet+(W.rain>.03?W.rain*.035:-(.0035+.004*ss(18,40,W.temp)*(1-g.night)))*dt*(g.speedOfTime||1));
    W.lamps=W.rain>.2||W.fog>.3||W.dust>.55||W.cloud>.93;W.grip=1-.26*ss(0,.5,W.wet);env.grip=W.grip;W.v=1-.16*W.rain-.3*W.fog-.14*W.dust;W.out=cl(1-.5*W.rain-.35*W.dust-.2*W.fog-.45*ss(37,42,W.temp));
    const u=C.uWx.value;u.set(W.wet,W.rain,W.cloud,W.wind);const key=[W.cloud,W.fog,W.dust,W.rain].map(v=>v.toFixed(2)).join();if(key!==this.key){this.key=key;g.lastH=undefined}
    const room=!!g.phys.room,sea=C.uSea.value.x>.5;this.mesh.visible=W.rain>.01&&!room&&!sea;const v=this.mesh.material.uniforms.uV.value;v.set(1.2+4*W.wind,-9.2,.6+2*W.wind);this.mesh.material.uniforms.uNear.value=g.player.car&&!g.player.car.t.open&&g.cam.view===0?2.2:.8;
    // thunder: the flash first, the sound after its way through the air
    if(w.th&&W.rain>.3&&(this.th-=dt)<0){this.th=9+Math.random()*22;this.fl=1;const d=1.2+Math.random()*4.5;this.bo=d;this.bv=.9-.14*d}if(this.fl>0){this.fl-=dt*2.6;const q=Math.max(0,this.fl)*(Math.random()<.35?.25:1)*.85;C.uFlash.value.setRGB(q*.8,q*.88,q);this.lit=1}else if(this.lit){this.lit=0;C.uFlash.value.setRGB(0,0,0)}if(this.bo>0&&(this.bo-=dt)<=0)g.sfx('thunder',this.bv*(room?.4:1));
    // umbrellas go up, and come down again
    if((this.ut=(this.ut||0)-dt)<0){this.ut=.35;const on=W.rain>.12;for(const p of g.peds.l){if(p.fixed||p.scene||p.keep)continue;if(on){if(p.um===undefined&&Math.random()<.25){p.um=p.kind!=='boy'&&p.kind!=='girl'&&p.seed<.42&&!(p.ex&8)?1:0;if(p.um)p.ex=(p.ex||0)|16}}else if(p.um!==undefined&&Math.random()<.2){if(p.um)p.ex&=~16;p.um=undefined}}}}
  /** the light of the hour, changed by what hangs in the air; called each time the hour's colours have been set */
  paint(){const W=this.now,c=ss(.35,1,W.cloud),d=W.dust,f=W.fog,Z=C.uZen.value,H=C.uHor.value,G=C.uGnd.value,S=C.uSun.value,L=o=>o.r*.25+o.g*.6+o.b*.15,to=(o,r,g,b,k)=>{o.r+=(r-o.r)*k;o.g+=(g-o.g)*k;o.b+=(b-o.b)*k};
    if(c>0){const l=(L(Z)*.55+L(H)*.45)*(1-.22*W.rain);to(Z,l*.74,l*.80,l*.90,.9*c);to(H,l*1.02,l*1.07,l*1.14,.86*c);to(G,l*.52,l*.52,l*.52,.7*c);S.multiplyScalar(1-.94*c);C.uGlow.value.multiplyScalar(1-.95*c);C.uExp.value*=1+(this.g.Q.post?.28:.62)*c}
    if(d>0){const l=L(Z)*.35+L(H)*.65;to(Z,l*1.02,l*.80,l*.55,.85*d);to(H,l*1.18,l*.95,l*.66,.9*d);to(G,l*.66,l*.52,l*.36,.6*d);S.r*=1-.5*d;S.g*=1-.62*d;S.b*=1-.76*d}
    if(f>0){const l=L(Z)*.3+L(H)*.7;to(Z,l*.9,l*.95,l,.8*f);to(H,l*1.02,l*1.04,l*1.06,.9*f);S.multiplyScalar(1-.78*f);C.uGlow.value.multiplyScalar(1-.6*f)}
    const F=C.uFog.value,hum=ss(30,40,W.temp)*.9;F.x*=1+hum+16*W.rain+42*d*d+6*d+230*f*f;F.y+=(.011-F.y)*ss(.1,.6,f)}
  /** one line for the telephone */
  say(){const W=this.now,S=this.g.S;return{t:Math.round(W.temp)+'°',s:W.rain>.05?'مطر':W.dust>.3?'غبار':W.fog>.25?'ضباب':W.cloud>.7?'غيوم':W.wind>.5?'هوا قوي':W.temp>37?'حر ورطوبة':this.g.night>.5?'صافي':'شمس',i:W.rain>.05?'rain':W.dust>.3||W.wind>.5?'windy':W.fog>.25||W.cloud>.7?'cloud':this.g.night>.5?'moon':'sun',m:MONTH[month(S.day)]}}
  next(){const S=this.g.S,o=[];for(let i=0;i<3;i++){const f=forecast(S.day+i);o.push({d:S.day+i,t:`${Math.round(f.hi)}° / ${Math.round(f.lo)}°`,s:f.rain?`مطر ${f.rain.a<12?'الصبح':f.rain.a<17?'العصر':'بالليل'}`:f.fog?'ضباب الفجر':f.dust?'غبار':f.cloud>.35?'غيوم متفرقة':'صافي',i:f.rain?'rain':f.fog?'cloud':f.dust?'windy':'sun'})}return o}
}
