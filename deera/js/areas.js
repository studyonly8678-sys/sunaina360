// The areas of Bahrain: 4 governorates and 191 towns, villages, districts, old quarters, new developments and islands, each with its source.
// Which area a place belongs to comes from a picture of 100 m squares made from governorate borders, area centres and real addresses (tools/b_area.py).
import D from'./areadata.js';
import{Reader}from'./codec.js';
const{x0,z0,step,w:W,h:H}=D.grid,L=new Uint8Array(W*H);
{const r=new Reader(D.runs);let i=0;while(r.more){const v=r.uv(),n=r.uv();if(v)L.fill(v,i,i+n);i+=n}}
/** the line at sea (made for the game: it keeps all of Bahrain's islands inside; it is not an official border) */
export const SEA=[[-22262,-22300],[27800,-22300],[27800,50500],[28050,54000],[27350,57600],[25600,58900],[23400,60950],[22000,64950],[20300,65500],[18700,65300],[16500,62000],[10000,52000],[0,44500],[-9000,33500],[-15500,20000],[-22262,8500]];
/** outside the line: how far, and the way back; null inside */
export function beyond(x,z){let inn=false,b=1e18,nx=0,nz=0;for(let i=0,j=SEA.length-1;i<SEA.length;j=i++){const[ax,az]=SEA[i],[bx,bz]=SEA[j];if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)inn=!inn;const ex=bx-ax,ez=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez))),qx=ax+ex*t-x,qz=az+ez*t-z,d=qx*qx+qz*qz;if(d<b){b=d;nx=qx;nz=qz}}if(inn)return null;const d=Math.sqrt(b)||1;return{d,nx:nx/d,nz:nz/d}}
export const GOV=D.gov,AREAS=D.areas,BLOCKS=D.blocks,MISSING=D.missing;AREAS.forEach((a,i)=>{a.i=i;a.shut=a.en==='Isa Air Base'});
/** the areas somebody can visit: a closed base is only a name on the map */
export const OPEN=AREAS.filter(a=>!a.shut);
export const KIND={c:['مدينة','City'],t:['بلدة','Town'],v:['قرية','Village'],d:['حي','District'],f:['فريج قديم','Old quarter'],i:['جزيرة','Island'],n:['منطقة صناعية وخدمية','Industry and services'],p:['مشروع عمراني جديد','New development'],b:['بر وساحل مفتوح','Open land']};
export const SOURCE={ov:'خريطة OpenStreetMap',wd:'ويكي بيانات',gn:'GeoNames',ad:'عناوين الأماكن الحقيقية',lu:'حدود مرسومة في OpenStreetMap',cl:'تجمّع مبانيها على الخريطة'};
const cell=(x,z)=>{const i=Math.floor((x-x0)/step),j=Math.floor((z-z0)/step);return i<0||j<0||i>=W||j>=H?0:L[j*W+i]};
/** the area of a place on land, else null */
export const areaAt=(x,z)=>{const k=cell(x,z);return k?AREAS[k-1]:null};
/** nearest area within r metres, for places at sea or on a bridge */
export function areaNear(x,z,r=1500){let b=0,bd=1e9;const a=areaAt(x,z);if(a)return{a,d:0};const n=Math.ceil(r/step),i0=Math.floor((x-x0)/step),j0=Math.floor((z-z0)/step);
  for(let q=1;q<=n&&q*q<=bd+2;q++)for(let i=i0-q;i<=i0+q;i++)for(let j=j0-q;j<=j0+q;j++){if(Math.max(Math.abs(i-i0),Math.abs(j-j0))!==q||i<0||j<0||i>=W||j>=H)continue;const k=L[j*W+i];if(!k)continue;const d=(i-i0)**2+(j-j0)**2;if(d<bd){bd=d;b=k}}
  return b?{a:AREAS[b-1],d:Math.sqrt(bd)*step}:null}
/** number of the block («مجمع») as the addresses around here give it, or 0 */
export function blockAt(x,z,r=330){let b=0,bd=r;for(const q of BLOCKS){const d=Math.hypot(q[1]-x,q[2]-z);if(d<bd){bd=d;b=q[0]}}return b}
const ar=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
/** n name, old: narrow old quarter, wild: open land or sea, a area, g governorate */
export function zoneAt(x,z){const q=areaNear(x,z,1200);if(!q)return{n:'عرض البحر',wild:true,sea:true,a:null,g:null};const a=q.a;
  if(q.d>160)return{n:'قبالة '+a.ar,wild:true,sea:true,a,g:GOV[a.g]};return{n:a.ar,old:!!a.old,wild:a.t==='b'||a.t==='i'&&a.ar!=='النبيه صالح',a,g:GOV[a.g]}}
/** second line below the name of the area: governorate and block */
export function under(x,z,Z=zoneAt(x,z)){if(!Z.g)return'';const b=Z.sea?0:blockAt(x,z);return Z.g.ar+(b?' · مجمع '+ar(b):'')}
/** lived-in areas as [name, x, z, reach] */
export const ZONES=AREAS.filter(a=>'ctvdfp'.includes(a.t)&&a.km>2).map(a=>[a.ar,a.x,a.z,a.r]);
// ---------------------------------------------------------------- names on the big map
const RANK={c:0,t:1,i:2,p:2,v:2,n:3,d:3,b:4,f:4},SIZE=[17,15,13.5,12.5,12.5],MINR=[22,40,40,44,60];
const box=(B,b)=>{for(const o of B)if(o[0]<b[2]&&o[2]>b[0]&&o[1]<b[3]&&o[3]>b[1])return false;B.push(b);return true};
/** borders and names of governorates and areas. B: boxes already taken on the canvas; hits: what can be touched */
export function drawAreas(q,m,w,h,B,hits,en){const k=m.k,s=m.s;
  q.save();q.setLineDash([3*k,7*k]);q.lineWidth=2.2*k;q.strokeStyle='#9fd0e099';q.beginPath();SEA.forEach(([x,z],i)=>{const[X,Y]=m.P(x,z);i?q.lineTo(X,Y):q.moveTo(X,Y)});q.closePath();q.stroke();q.restore();
  q.save();q.setLineDash([9*k,6*k]);q.lineWidth=(s>20?2:2.6)*k;q.strokeStyle='#ffd98a88';for(const l of D.borders){q.beginPath();for(let i=0;i<l.length;i+=2){const[X,Y]=m.P(l[i],l[i+1]);i?q.lineTo(X,Y):q.moveTo(X,Y)}q.stroke()}q.restore();
  q.textAlign='center';q.textBaseline='middle';q.lineJoin='round';const put=(t,X,Y,f,c,lw,t2)=>{q.font=f;q.lineWidth=lw*k;q.strokeStyle='#0c1519dd';q.strokeText(t,X,Y);q.fillStyle=c;q.fillText(t,X,Y)};
  if(s>24)for(const[i,x,z]of[[0,-15500,-9500],[1,600,20500],[2,1400,-13600],[3,16500,-11500],['ساحل قطر',26600,60200],['الساحل السعودي',-26200,-20500]]){const[X,Y]=m.P(x,z);q.font=`700 ${13*k}px Tajawal`;const t=GOV[i]?.ar||i,tw=q.measureText(t).width;if(X>-tw/2&&X<w+tw/2&&box(B,[X-tw/2,Y-9*k,X+tw/2,Y+9*k]))put(t,X,Y,q.font,GOV[i]?'#ffc95c':'#b9b2a4',3.6)}
  const O=drawAreas.o||(drawAreas.o=[...AREAS].sort((a,b)=>RANK[a.t]-RANK[b.t]||b.r-a.r));
  for(const a of O){const r=RANK[a.t];if(a.r<s*MINR[r]*(a.t==='i'?.35:1)&&!(r<2&&s<40))continue;const[X,Y]=m.P(a.x,a.z);if(X<-80*k||Y<-20*k||X>w+80*k||Y>h+20*k)continue;
    const f=`${r<2?900:700} ${SIZE[r]*k}px Tajawal`;q.font=f;const two=en||s<9,tw=q.measureText(a.ar).width,b=[X-tw/2-3*k,Y-9*k,X+tw/2+3*k,Y+(two?20:9)*k];if(!box(B,b))continue;
    put(a.ar,X,Y,f,a.t==='i'?'#bfe6ee':a.t==='b'?'#e0cfa0':a.t==='n'?'#d8d2c8':r<2?'#fff3cf':'#eef3ec',3.6);if(two)put(a.en,X,Y+13*k,`600 ${9.5*k}px Tajawal`,'#b9c6c2',3);hits&&!a.shut&&hits.push([X/k,Y/k,{x:a.x,z:a.z,t:a.ar,d:KIND[a.t][0]+' — '+GOV[a.g].ar,area:a}])}}
/** names of the streets, written along them. G road graph */
export function drawStreets(q,m,w,h,B,G){const k=m.k,s=m.s;if(s>7.5)return;const x0=m.x-w/k*s/2,x1=m.x+w/k*s/2,z0=m.z-h/k*s/2,z1=m.z+h/k*s/2,key=[s.toFixed(2),Math.round(m.x/s/40),Math.round(m.z/s/40),w,h].join();let c=drawStreets.c;
  if(!c||c.key!==key){const max=s>4?2:s>2.2?4:s>1.1?5:7,R=Math.hypot(x1-x0,z1-z0)/2,N=new Map();for(const e of G.near(m.x,m.z,R+60)){if(G.name[e]<0||G.cls[e]>max||G.link&&G.link[e])continue;const p=(G.p0[e]+G.p0[e+1])>>1,x=G.px[p],z=G.pz[p];if(x<x0||x>x1||z<z0||z>z1)continue;const a=Math.max(G.p0[e],p-1),b=Math.min(G.p0[e+1]-1,p+1);(N.get(G.name[e])||N.set(G.name[e],[]).get(G.name[e])).push([G.len[e],x,z,Math.atan2(G.pz[b]-G.pz[a],G.px[b]-G.px[a]),G.cls[e]])}
    const T=[];for(const[n,l]of N){l.sort((a,b)=>b[0]-a[0]);const got=[];for(const o of l){if(got.length>=4)break;if(got.some(g=>Math.hypot(g[1]-o[1],g[2]-o[2])<s*330))continue;got.push(o);T.push([o[4],G.names[n],o[1],o[2],o[3]])}}T.sort((a,b)=>a[0]-b[0]);c=drawStreets.c={key,T:T.slice(0,150)}}
  q.textAlign='center';q.textBaseline='middle';q.lineJoin='round';let n=0;for(const[cl,t,x,z,an]of c.T){if(n>70)break;const[X,Y]=m.P(x,z);if(X<0||Y<0||X>w||Y>h)continue;let a=an;if(Math.cos(a)<0)a+=Math.PI;const f=`700 ${(cl<3?11.5:10.5)*k}px Tajawal`;q.font=f;const tw=q.measureText(t).width/2+3*k,ex=Math.abs(Math.cos(a))*tw+7*k*Math.abs(Math.sin(a)),ey=Math.abs(Math.sin(a))*tw+7*k*Math.abs(Math.cos(a));if(!box(B,[X-ex,Y-ey,X+ex,Y+ey]))continue;n++;q.save();q.translate(X,Y);q.rotate(a);q.lineWidth=3*k;q.strokeStyle='#121b1fe6';q.strokeText(t,0,0);q.fillStyle=cl<3?'#ffe6a6':'#e3e9e4';q.fillText(t,0,0);q.restore()}}
// ---------------------------------------------------------------- the traveller's book: every area with its facts, to read, to find and to travel to
export function book(g,{km,esc}){const seen=()=>g.S.areas||(g.S.areas=[]),has=a=>seen().includes(a.ar),num=n=>ar(n.toLocaleString('en-US'));
  const open=(list,close)=>{const S=seen(),rows=[`زرت <b>${num(S.length)}</b> من ${num(OPEN.length)} منطقة. كل ما توصل منطقة جديدة تنكتب هني.`];GOV.forEach((v,i)=>{const A=OPEN.filter(a=>a.g===i);rows.push({t:v.ar,s:`${v.en} — ${num(Math.round(v.km2))} كم² — زرت ${num(A.filter(has).length)} من ${num(A.length)}`,i:'map',f:()=>gov(i,list,close)})});
    rows.push({t:'أقرب المناطق لك',s:'حسب المسافة',i:'pin',f:()=>{const p=g.player;list('أقرب المناطق',[...OPEN].sort((a,b)=>g.dist(a.x,a.z)-g.dist(b.x,b.z)).slice(0,24).map(a=>row(a,list,close)))}});
    rows.push(`<small>الحدود بين المناطق تقريبية: طلّعناها من مراكز المناطق وحدود المحافظات وعناوين حقيقية، لأن حدود المجمعات الرسمية مب منشورة كبيانات مفتوحة. أسماء ما لقينا لها موقعاً مفتوحاً وما حطيناها: ${MISSING.slice(0,4).map(esc).join('، ')}.</small>`);return['مناطق البحرين',rows]};
  const row=(a,list,close)=>({t:a.ar+(has(a)?' ✓':''),s:`${a.en} — ${KIND[a.t][0]} — ${km(g.dist(a.x,a.z))}`,i:has(a)?'check':a.t==='i'?'anchor':a.t==='b'?'tree':a.t==='n'?'wrench':'home',f:()=>one(a,list,close)});
  const gov=(i,list,close)=>list(GOV[i].ar,OPEN.filter(a=>a.g===i).sort((a,b)=>RANK[a.t]-RANK[b.t]||a.ar.localeCompare(b.ar,'ar')).map(a=>row(a,list,close)));
  const one=(a,list,close)=>{const up=a.up>=0?AREAS[a.up]:null,B=BLOCKS.filter(b=>areaAt(b[1],b[2])===a).map(b=>b[0]),d=g.dist(a.x,a.z),fare=g.fare(d);
    list(a.ar,[`<b>${esc(a.en)}</b><br>${KIND[a.t][0]}${up?' — تابعة لـ'+esc(up.ar):''} — ${GOV[a.g].ar}`,`<small>الموقع: ${ar(a.lat.toFixed(4))} شمالاً، ${ar(a.lon.toFixed(4))} شرقاً<br>المصدر: ${SOURCE[a.src]}${a.b?' (حدود مرسومة)':' (حدود تقريبية)'}${B.length?'<br>أرقام مجمعات فيها: '+B.slice(0,14).map(ar).join('، '):''}</small>`,
      {t:'ودّني هني',s:km(d)+' عنك',i:'pin',f:()=>{g.gps.set(a.x,a.z,a.ar,true);g.sfx('gps',.7);close&&close()}},{t:'شوفها على الخريطة',i:'map',f:()=>{close&&close();g.ui.openMap(a.x,a.z,{s:Math.max(1.6,a.r/170),pin:{x:a.x,z:a.z,t:a.ar,d:KIND[a.t][0]+' — '+GOV[a.g].ar}})}},...(d>900&&g.canTaxi()&&a.km>.5?[{t:'خذ تاكسي',s:(Math.round(fare*10)/10)+' د.ب',i:'taxi',f:()=>{close&&close();g.taxiTo(a.x,a.z,fare)}}]:[]),
      ...(a.rd.length?[`<b>شوارعها:</b> ${a.rd.map(esc).join('، ')}${a.km>.5?`<br><small>طول الشوارع فيها ${num(Math.round(a.km))} كم</small>`:''}`]:['<small>ما فيها شوارع سيارات على الخريطة</small>']),...(a.mk.length?[`<b>معالم وأماكن:</b> ${a.mk.map(esc).join('، ')}`]:[])])};
  /** called with the area the player stands in */
  const visit=a=>{if(!a||a.shut)return false;const S=seen();if(S.includes(a.ar))return false;S.push(a.ar);const n=S.length;if(n%15===0){const v=10+n/15*5;g.money(v,`رحّال البحرين: وصلت ${ar(n)} منطقة`);g.sfx&&g.sfx('good',.5)}const A=AREAS.filter(q=>q.g===a.g&&'ctv'.includes(q.t));if('ctv'.includes(a.t)&&A.every(q=>S.includes(q.ar))&&!S.includes('g'+a.g)){g.S.flags['gov'+a.g]=1;g.ui.banner(GOV[a.g].ar,'زرت كل مدنها وقراها',0,4);g.rep(5,'تعرف الديرة')}return true};
  g.add({app(id,list,close){return id==='areas'?open(list,close):null}});g.areas={visit,open,one,seen};return g.areas}
