// The directory of Bahrain: every shop, mosque and public place that the open maps know, by name, by kind and by distance; in the phone and on the big map.
import{KINDS,word,ICON}from'./kinds.js';
import{km,esc,svg}from'./ui.js';
import{ar}from'./games.js';
import{zoneAt}from'./places.js';
/** [title, icon, colour, kinds] */
export const GROUPS=[['مطاعم ووجبات','food','#b5481a',[12,23]],['قهوة','cup','#6a4a2a',[19]],['كرك وكافتيريا','cup','#c98a1c',[1]],['مخابز وحلويات وعصير','bread','#c0762a',[3,6,35]],['برّادات وسوبرماركت','bag','#2f7d4b',[0,24]],['سمك ولحم','fish','#1f6f8a',[13,32]],['صيدليات وعيادات ومستشفيات','heart','#a03050',[5,31,110]],['مساجد','mosque','#1f7a5a',[108]],['مآتم','mosque','#23312c',[120]],['مجمعات وأسواق','bag','#0f6a72',[111,132]],['ملابس وعبايات وخياطين','shirt','#3a4a8a',[22,14,2]],['ذهب وعطور وهدايا ونظارات','pearl','#8a6b2e',[11,10,29,28]],['هواتف وإلكترونيات وتصوير','phone','#16539a',[7,26,16]],['أثاث وعدّة وأغراض بيت','home','#7a5a3a',[25,33,27]],['كتب وقرطاسية وألعاب','book','#5a3a8a',[9,17]],['حلّاقين وصالونات','cut','#37506b',[4,34]],['نوادي ورياضة','gym','#333a40',[18,30,129]],['بنوك وصرافة','bank','#12405a',[20]],['كراجات ومحطات بانزين','gas','#4a4f55',[15,126]],['معارض سيارات','car','#16181c',[36]],['فنادق','bed','#5a3418',[114]],['سينما ومتاحف','play','#8a1f5a',[125,124]],['حدايق','tree','#3a7a38',[130]],['مدارس وجامعات','book','#2a5a7a',[109,131]],['شرطة وبريد وخدمات','shield','#15305a',[123,128,122,127]],['مكاتب وعقار','info','#55606a',[21,37]]];
const COL=[];for(const g of GROUPS)for(const k of g[3])COL[k]=g[2];
/** order in which marks win over each other on the map */
const RANK=k=>k===111||k===110?0:k===125||k===124||k===126||k===114?1:k>99?2:k===24||k===12||k===20?3:4;
export function guide(g){const P=()=>g.world.P,what=i=>{const k=P().k[i];return word(k)[0]},shut=i=>{const k=P().k[i],d=k<38&&g.shopDefs[k];return d&&!d.out&&d.shut?d.shut():null};
  const go=(i,close)=>{const A=P();g.gps.set(A.x[i],A.z[i],A.name(i),true);g.sfx('gps',.7);close&&close()};
  const row=(q,close)=>{const A=P(),w=shut(q.i);return{t:esc(A.bare(q.i)||A.name(q.i)),s:`${what(q.i)} — ${zoneAt(A.x[q.i],A.z[q.i]).n} — ${km(q.d)}${w?' — مسكّر الحين':''}`,i:ICON[A.k[q.i]]||'pin',f:()=>go(q.i,close)}};
  const open=(list,close)=>{const A=P(),p=g.player;return['دليل البحرين',[{t:'دوّر بالاسم',s:`${ar(A.n.toLocaleString('en-US'))} مكان من الخرايط المفتوحة`,i:'search',f:()=>{close();g.ui.openMap(undefined,undefined,{find:1})}},...GROUPS.map(G=>({t:G[0],i:G[1],f:()=>{const L=A.near(G[3],p.x,p.z,{n:18,ty:[0,1,2,3]});list(G[0],L.length?L.map(q=>row(q,close)):['ما في شي مسجّل قريب'])}}))]]};
  // the search box of the big map: areas, streets and sights first when the words fit them well, then the places
  const old=g.find;g.find=t=>{const L=old(t),A=P();if(!A)return L;const p=g.player,S=A.find(t,p.x,p.z,14).map(q=>({t:A.bare(q.i),s:`${what(q.i)} — ${zoneAt(A.x[q.i],A.z[q.i]).n} — ${km(q.d)}`,x:A.x[q.i],z:A.z[q.i],k:.55,i:q.i}));return[...L.slice(0,S.length?6:14),...S]};
  g.add({app(id,list,close){return id==='dir'?open(list,close):null}});g.guide={GROUPS,go}}
/** the places on the big map, as marks and, close up, with their names; hits: what can be touched */
export function drawPlaces(q,m,A,w,h,badge,hits,B=[]){if(!A||m.s>5.2)return;const k=m.k,x0=m.x-w/k*m.s/2,x1=m.x+w/k*m.s/2,z0=m.z-h/k*m.s/2,z1=m.z+h/k*m.s/2,max=m.s>2.6?0:m.s>1.5?2:m.s>.85?3:4,L=[];
  for(let i=Math.floor(x0/512);i<=Math.floor(x1/512);i++)for(let j=Math.floor(z0/512);j<=Math.floor(z1/512);j++){const c=A.cell.get(i+','+j);if(!c)continue;for(let n=c[0];n<c[1];n++){const r=RANK(A.k[n]);if(r>max||A.ty[n]===2&&m.s>.32)continue;const x=A.x[n],z=A.z[n];if(x>x0&&x<x1&&z>z0&&z<z1)L.push([r,n])}}
  L.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const G=new Set(),T=[],txt=m.s<1.25,cell=17*k;q.textBaseline='middle';q.lineJoin='round';let t=0;
  for(const[r,n]of L){const[X,Y]=m.P(A.x[n],A.z[n]),key=Math.round(X/cell)+','+Math.round(Y/cell);if(G.has(key))continue;G.add(key);const R=(r<2?9.5:7.5)*k,kd=A.k[n];T.push([X,Y,R,n,r]);badge(q,X,Y,R,ICON[kd]||'pin',COL[kd]||'#4a5a66');hits.push([X/k,Y/k,{x:A.x[n],z:A.z[n],t:A.name(n),d:word(kd)[0]}])}
  // names after all the marks, so that no mark covers a name
  for(const[X,Y,R]of T)B.push([X-R*.8,Y-R*.8,X+R*.8,Y+R*.8]);
  for(const[X,Y,R,n,r]of T){if(!txt&&r>0||t>=130)continue;{const s=(A.bare(n)||A.name(n)).slice(0,30);q.font=`700 ${(r<2?12.5:11)*k}px Tajawal`;const W=q.measureText(s).width,b=[X-W/2-2*k,Y+R,X+W/2+2*k,Y+R+13*k];if(B.some(o=>o[0]<b[2]&&o[2]>b[0]&&o[1]<b[3]&&o[3]>b[1]))continue;B.push(b);t++;q.textAlign='center';q.lineWidth=3*k;q.strokeStyle='#0f171bdd';q.strokeText(s,X,Y+R+7*k);q.fillStyle=r<2?'#ffe9b8':'#e9efea';q.fillText(s,X,Y+R+7*k)}}}
