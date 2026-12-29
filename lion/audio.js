'use strict';
// الصوت: عينات حيوانات ومؤثرات قصيرة فقط. ممنوع أي ضجيج خلفية مستمر (طلب صاحب اللعبة)
let AC=null,MG=null,NB=null,RG=null;const BUF={},LST={},SET=Object.assign({q:-1,sens:1,vol:.85,vib:1,inv:0,rain:1,cam:1,br:1,eco:0},(()=>{try{return JSON.parse(localStorage.getItem('lion-set'))||{}}catch(e){return{}}})());
const saveSet=()=>{try{localStorage.setItem('lion-set',JSON.stringify(SET))}catch(e){}};
function audio(){if(AC){if(AC.state!='running')AC.resume?.();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();const c=AC.createDynamicsCompressor();c.threshold.value=-12;c.ratio.value=6;c.attack.value=.004;c.release.value=.22;MG=AC.createGain();MG.gain.value=SET.vol;c.connect(MG).connect(AC.destination);AC.out=c;
  NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  for(const k in SND){const u=Uint8Array.from(atob(SND[k]),c=>c.charCodeAt(0));AC.decodeAudioData(u.buffer,q=>{BUF[k]=q},()=>{})}}catch(e){AC=null}}
const vol=v=>{SET.vol=v;if(MG)MG.gain.setTargetAtTime(v,AC.currentTime,.05);saveSet()};
const near=(a,r=70)=>P?Math.pow(clamp(1-Math.hypot(a.x-P.x,a.z-P.z)/r),1.3):0;
// تشغيل عينة: القوة، السرعة، ومصدرها (للجهة)، ومنع التكرار المزعج
const GAP={hyena:3.5,zebra:2.5,gaz:2.5,gnu:2.5,buff:2,pig:2,eleph:5,growl:1.2,snarl:.5,cub:.8,hit:.05,fall:.3,purr:4,croc:.4,eat:3,drink:3};
function snd(...a){try{return snd_(...a)}catch(e){}}
function snd_(k,v=1,rate=1,src){if(!AC||v<=.015||AC.state!='running')return;if(k=='roar')k=chance(.5)?'roar1':'roar2';const b=BUF[k],t=AC.currentTime;if(!b||t-(LST[k]||-9)<(GAP[k]??.08))return;LST[k]=t;const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();s.buffer=b;s.playbackRate.value=rate*rnd(.96,1.04);f.type='lowpass';f.frequency.value=900+15000*Math.min(1,v*1.2);g.gain.value=Math.min(1,v);let o=s.connect(f).connect(g);
  if(src&&P&&AC.createStereoPanner){const p=AC.createStereoPanner(),a=wrapA(Math.atan2(src.x-P.x,src.z-P.z)-cam.yaw);p.pan.value=clamp(-Math.sin(a)*.8,-1,1);o=o.connect(p)}o.connect(AC.out);s.start();return{g,s}}
const stopSnd=h=>{if(h&&AC)try{h.g.gain.setTargetAtTime(0,AC.currentTime,.05);h.s.stop(AC.currentTime+.3)}catch(e){}};
function puff(...a){try{puff_(...a)}catch(e){}}
function puff_(f,len,v,type='bandpass',f2){if(!AC||AC.state!='running'||v<=.002)return;const t=AC.currentTime,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+len);b.Q.value=.7;s.connect(b).connect(g).connect(AC.out);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.02,len*.2));g.gain.exponentialRampToValueAtTime(.0006,t+len);s.start(t,Math.random()*.6);s.stop(t+len+.02)}
function thump(...a){try{thump_(...a)}catch(e){}}
function thump_(f,len,v,at=0,f2=f*.42){if(!AC||AC.state!='running'||v<=.001)return;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+len*.6);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g).connect(AC.out);o.start(t);o.stop(t+len+.02)}
const splash=(v=.3)=>{puff(1500,.55,v*.55,'bandpass',420);puff(600,.35,v*.4,'lowpass')},whoosh=(v=.10)=>puff(700,.16,v,'bandpass',1500),tick=()=>thump(520,.05,.05,0,420),
 drums=(big=1)=>{thump(150,.28,.34);thump(150,.24,.28,.16);thump(190,.22,.24,.30);thump(big?92:120,.75,big?.55:.32,.46,38)};
function stepSound(a,d){const w=a.depth>.04,me=a===P,k=me?1:clamp(1-d/26)*.8;if(w)return puff(900,.14,.05*k*(.5+Math.min(1,a.sp/8)),'bandpass',500);const h=Math.min(1.6,a.H/1.05);if(me&&a.crouch)return;const v=(me?.022:.03)*k*(.45+Math.min(1,a.sp/9))*h;puff(210/h,.09,v*1.6,'lowpass');if(a.sp>8)thump(95/h,.09,v*1.3)}
const ALM={zebra:'zebra',gazelle:'gaz',wilde:'gnu',buffalo:'buff',warthog:'pig',elephant:'eleph'};
const alarm=a=>{const k=ALM[a.k],v=near(a,80);if(k)snd(k,.75*v,1,a);else if(a.k=='hippo')snd('buff',.8*v,.55,a);else if(a.k=='rhino')snd('buff',.8*v,.72,a)};
function rainSound(k){try{rain_(k)}catch(e){}}
function rain_(k){if(!AC||AC.state!='running')return;k*=SET.rain;if(!RG){if(k<.02)return;const r=AC.createBufferSource(),b=AC.createBiquadFilter();r.buffer=NB;r.loop=true;b.type='lowpass';b.frequency.value=1100;RG=AC.createGain();RG.gain.value=0;RG.src=r;r.connect(b).connect(RG).connect(AC.out);r.start()}if(k<.02&&RG){const g=RG;g.gain.setTargetAtTime(0,AC.currentTime,.6);g.src.stop(AC.currentTime+3);RG=null;return}RG.gain.setTargetAtTime(.040*k,AC.currentTime,.8)}
const buzz=p=>{if(SET.vib&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}};
