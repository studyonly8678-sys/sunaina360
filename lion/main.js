'use strict';
// التشغيل: تحميل، شاشة البداية، والحلقة الرئيسية
let last=0,secT=0,saveT=0;const AUTO={t:0,s:0,n:0,bad:0};
const bar=v=>{$('#load i').style.transform=`scaleX(${v})`};
/* شاشة البداية: أسد على الصخرة عند الشروق */
const TT={a:.6,t:0};let pv={coat:'gold',mane:'brown',adult:0,diff:1,len:1};
function toTitle(){clearAll();G=fresh({age:7,coat:pv.coat,mane:pv.mane,name:''});mode='title';const R=ROCKS[0],x=R.x+R.sx*R.L*.33,z=R.z+R.sz*R.L*.33;P=new Ani('lion',x,z,{own:1,coat:pv.coat,mane:pv.mane});dress(P,7);P.y=hAt(x,z);P.gnd=1;P.yaw=P.tyaw=R.a+.12;take(P);P.b.shells(QP.shell);G.tod=.268;wet=0;G.rainT=1e9;TT.t=0;flX=1e9;$('#hud').hidden=true;for(const s of $$('.scr'))s.hidden=s.id!='title';$('#panel').hidden=true;UI.open=0;const s=loadSave();$('#load').hidden=true;$('#starts').hidden=false;$('#sCont').hidden=!s;if(s)$('#sCont span').textContent=`${s.name||'أسدك'}، ${UI.age(s.age)}`;$('#setup').hidden=true;$('#menu').hidden=false;UI.sv=s}
function preview(){if(!P||mode!='title')return;P.coat=pv.coat;P.mane=pv.mane;dress(P,pv.adult?7:.9);P.b&&P.b.shells(QP.shell)}
UI.setup=()=>{$('#menu').hidden=true;$('#setup').hidden=false;UI.opt();preview();$('#nm').value='';$('#nm').placeholder='ليث'};
UI.opt=()=>{const seg=(k,o)=>`<div class="seg">${o.map(([v,n])=>`<button data-o="${k}" data-v="${v}" aria-pressed="${pv[k]==v}">${n}</button>`).join('')}</div>`,sw=(k,o)=>`<div class="sw">${o.map(([v,n,c])=>`<button data-o="${k}" data-v="${v}" aria-pressed="${pv[k]==v}" aria-label="${n}" title="${n}"><i style="background:${c}"></i></button>`).join('')}</div>`;
 $('#opts').innerHTML=`<div class="set"><span>ابدأ حياتك</span>${seg('adult',[[0,'شبل'],[1,'أسد بالغ']])}</div><div class="set"><span>لون الفرو</span>${sw('coat',[['gold','ذهبي','#c99a5b'],['pale','فاتح','#e3c799'],['tawny','بني','#9c7446'],['dark','غامق','#6e4f33'],['white','أبيض','#f1ece0']])}</div><div class="set"><span>لون اللبدة</span>${sw('mane',[['brown','بنية','#6b3f1f'],['gold','ذهبية','#b9803c'],['dark','غامقة','#3b271a'],['black','سوداء','#1a1413'],['red','حمراء','#8e3f1d'],['white','بيضاء','#ece6d8']])}</div><div class="set"><span>الصعوبة</span>${seg('diff',[[0,'سهل'],[1,'عادي'],[2,'صعب']])}</div><div class="set"><span>سرعة العمر</span>${seg('len',[[0,'سريعة'],[1,'عادية'],[2,'طويلة'],[3,'بدون شيخوخة']])}</div>`};
function titleStep(dt){TT.t+=dt;TT.a+=dt*.035;const R=ROCKS[0];G.tod=.266+.012*Math.sin(TT.t*.05);P.w=P.roarT>0?{roar:1}:{};if(P.roarT>0)P.roarT-=dt;else if(TT.t>(TT.r||6)){TT.r=TT.t+rnd(14,22);P.roarT=2.2}P.look=null;P.sp=0;moveA(P,0);sync(P,dt);const ad=pv.adult||$('#setup').hidden,s=P.sc,W=camera.aspect,d=(W<1?8.4:6.6)*lerp(.62,1,s),a=R.a+.85+Math.sin(TT.a)*.35,tx=P.x,ty=P.y+P.H*.95,tz=P.z;camera.position.set(tx+Math.sin(a)*d,ty+.15+.25*Math.sin(TT.a*1.3),tz+Math.cos(a)*d);const rx=Math.cos(a),rz=-Math.sin(a),o=W<1?0:-1.9*lerp(.7,1,s),oy=W<1?-1.5*lerp(.7,1,s):-.05;_ct.set(tx+rx*o,ty+oy,tz+rz*o);camera.lookAt(_ct);const f=W<1?58:46;if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}camera.updateMatrixWorld()}
/* الجودة التلقائية */
function auto(raw){if(mode!='play'||document.hidden||raw>.4)return;AUTO.s+=raw;AUTO.n++;if(AUTO.s<2.4)return;const ms=AUTO.s/AUTO.n*1000;AUTO.s=AUTO.n=0;AUTO.t++;if(AUTO.t<2)return;const lo=MOBILE?.62:.7;if(ms>24){if(dynR>lo+.01){dynR=Math.max(lo,dynR-.12);size()}else if(SET.q<0&&QI>0&&++AUTO.bad>=2){AUTO.bad=0;dynR=.85;setQuality(QI-1);AUTO.t=0}}else{AUTO.bad=0;if(ms<17.6&&dynR<1){dynR=Math.min(1,dynR+.06);size()}}}
onQ.push(()=>{if(P?.b)P.b.shells(QP.shell);flX=1e9;for(const k in SPEC)SPEC[k].hairQ=QP.hair});
/* خطوة المنطق */
function tickWorld(dt){U.uT.value+=dt;timers(dt);if(mode=='title')titleStep(dt);else{if(mode=='play'||mode=='end'){if(mode=='play')life(dt);if(!P)return;player(dt);stepAll(dt);secT-=dt;if(secT<0){secT=1;if(mode=='play'){questStep();evStep();achStep()}}}}fxStep(dt)}
function frame(t){requestAnimationFrame(frame);const raw=Math.min(.1,Math.max(.001,(t-last)/1000));last=t;if(document.hidden)return;auto((t-(frame.p||t))/1000);frame.p=t;pad(raw);step_(raw);draw()}
function step_(raw){if(mode=='pause'||mode=='load'){return}if(slowT>0){slowT-=raw;if(slowT<=0)slowK=1}if(stopT>0)stopT-=raw;const dt=raw*(slowT>0?slowK:1)*(stopT>0?.12:1),n=dt>.034?Math.ceil(dt/.034):1;camera.getWorldDirection(_fw);for(let i=0;i<n;i++)tickWorld(dt/n);if(!P)return;if(mode=='play'||mode=='end')camStep(dt,raw);present(dt)}
const _fl=new V3;function present(dt){const k=weather(dt);const tx=camera.position.x+_fw.x*8,tz=camera.position.z+_fw.z*8;U.uPl.value.set(camera.position.x+_fw.x*QP.gR*.42,0,camera.position.z+_fw.z*QP.gR*.42);trU.uCd.value.copy(_fw);setSky(G.tod,k,G.dry,lerp(P.x,tx,.5),P.y,lerp(P.z,tz,.5));
 lodTerrain(camera.position.x,camera.position.z);lodFlora(P.x,P.z);// دعس العشب
 const tr=trU.uTr.value;tr[0].set(P.x,P.z,1.05*P.sc+.2,P.gnd===0?0:1);let i=1;for(const a of A){if(i>3)break;if(a!==P&&a.b&&d2(a,P)<20){tr[i++].set(a.x,a.z,.5+a.R*1.25,a.dead?1:.9)}}for(;i<4;i++)tr[i].w=0;
 // الحواس: ألوان خافتة وحيوانات متوهجة
 const s=mode=='play'?clamp(Math.min(sense,1.2)):0,g=PP.fin.uniforms.uGr.value;g.y=damp(g.y,1-.62*s,6,dt);const gl=s*(.30+.12*Math.sin(U.uT.value*4));for(const q in SPEC){const S=SPEC[q];if(S.uni&&q!='lion'&&q!='lioness')S.uni.uFlash.value=gl}
 const B=FLK.material.uniforms,f=U.uT.value*.035;B.uA.value=f+PI;B.uP.value.set(Math.sin(f)*-260+P.x*.5,62+Math.sin(f*3)*8,Math.cos(f)*-260+P.z*.5);B.uA.value=f-PI/2;FLK.visible=nightK<.6&&!k;
 if(nightK>.5&&!k&&chance(dt*5)){const a=rnd(TAU),d=rnd(5,22),x=P.x+Math.sin(a)*d,z=P.z+Math.cos(a)*d;if(atAt(x,z,1)>.35&&hRaw(x,z)>-.2)fx(x,hRaw(x,z)+rnd(.4,1.6),z,{k:1,l:rnd(3,6),s:.035,e:.035,c:[.75,1,.25],a:.9,d:0})}
 if(nightK<.4&&!k&&chance(dt*3.5)){const a=rnd(TAU),d=rnd(3,14);fx(P.x+Math.sin(a)*d,P.y+rnd(.3,2.2),P.z+Math.cos(a)*d,{l:rnd(3,5),s:.012,e:.016,c:[1,.86,.6],a:.55,d:0,vy:.05})}
 if(mode!='title')UI.frame(dt)}
/* الإقلاع */
async function boot(){try{UI.init();bindInput();if(SET.q>=0){QI=SET.q;QP=PRESETS[QI]}setShadow();size();addEventListener('resize',size);const wait=()=>new Promise(r=>setTimeout(r,0));for(const v of genWorld()){bar(v*.72);await wait()}
 UI.bake();bar(.78);await wait();const L=Object.keys(MODELS);for(let i=0;i<L.length;i++){spec(L[i]);bar(.78+.18*(i+1)/L.length);await wait()}
 // تجهيز المظللات قبل اللعب لتفادي التقطيع
 toTitle();camera.position.set(P.x+4,P.y+1.5,P.z+4);camera.lookAt(P.x,P.y+1,P.z);const tmp=[];for(const k of L){const b=new Body(k);b.g.position.set(P.x,P.y-.2,P.z);scene.add(b.g);b.upd(.01,null);tmp.push(b)}bar(.98);await wait();present(.016);draw();for(const b of tmp){scene.remove(b.g);(POOL[b.sp]??=[]).push(b)}bar(1);
 last=performance.now();requestAnimationFrame(frame)}catch(e){console.error(e);$('#load').hidden=true;$('#err').hidden=false;$('#err').textContent='ما قدرت أشغّل اللعبة على هذا المتصفح. جرّب كروم أو سفاري محدّث.'}}
$('#sCont').onclick=()=>{audio();const s=UI.sv||loadSave();if(s)resume(s)};$('#sNew').onclick=()=>{audio();UI.setup()};$('#sBack').onclick=()=>{$('#setup').hidden=true;$('#menu').hidden=false;pv.adult=0;P.coat=pv.coat;dress(P,7)};
$('#opts').addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(!b)return;const v=b.dataset.v;pv[b.dataset.o]=isNaN(v)?v:+v;tick();UI.opt();preview()});
$('#sGo').onclick=()=>{audio();const n=$('#nm').value.trim().slice(0,14)||'ليث';newLife({name:n,...pv});const r=pv;setTimeout(()=>snd(r.adult?'roar':'cub',.7),500)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();release();AC?.suspend?.()}else{AC?.resume?.();last=performance.now()}});addEventListener('pagehide',save);
window.claude?.hot?.snapshot?.(()=>{save();return{s:snap()}});
boot();
