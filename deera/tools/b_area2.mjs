// Second half of the area database: main streets and landmarks of every area, taken from the game's own road graph and
// place list, then written as js/areadata.js.   node b_area2.mjs <mid.json> <deera folder>
import fs from'fs';
const[,,MID,D]=process.argv,M=JSON.parse(fs.readFileSync(MID)),{decodeRoads,Reader}=await import(D+'/js/codec.js'),{Atlas}=await import(D+'/js/atlas.js'),{SIGHTS}=await import(D+'/js/places.js');
const G=decodeRoads(JSON.parse(fs.readFileSync(D+'/data/roads.json'))),P=new Atlas(fs.readFileSync(D+'/data/places.json','utf8'));
const{x0,z0,step,w,h}=M.grid,L=new Uint8Array(w*h);{const r=new Reader(M.runs);let i=0;while(r.more){const v=r.uv(),n=r.uv();L.fill(v,i,i+n);i+=n}if(i!==w*h)throw Error('runs '+i)}
const at=(x,z)=>{const i=Math.floor((x-x0)/step),j=Math.floor((z-z0)/step);return i<0||j<0||i>=w||j>=h?0:L[j*w+i]};
const A=M.areas,RD=A.map(()=>new Map()),KM=new Float64Array(A.length);
for(let e=0;e<G.E;e++){const k=G.cls[e];if(k>7||k===10)continue;const p=Math.floor((G.p0[e]+G.p0[e+1]-1)/2),a=at(G.px[p],G.pz[p]);if(!a)continue;KM[a-1]+=G.len[e]/1000;const n=G.name[e];if(n<0)continue;const o=RD[a-1].get(n)||{l:0,k:9};o.l+=G.len[e];o.k=Math.min(o.k,k);RD[a-1].set(n,o)}
const num=s=>/^(طريق|ممر|شارع|Road|Avenue|Way)\s*[\d٠-٩]+\s*\w?$/.test(s);
const roads=i=>{const all=[...RD[i]].map(([n,o])=>({s:G.names[n],...o})).filter(o=>o.l>90),big=all.filter(o=>!num(o.s)).sort((a,b)=>(a.k>3)-(b.k>3)||b.l-a.l),sm=all.filter(o=>num(o.s)).sort((a,b)=>b.l-a.l);return[...new Set([...big.slice(0,8),...sm.slice(0,Math.max(0,5-big.length))].map(o=>o.s))]};
const PR=[124,111,110,131,132,114,130,120,108,125,129,109,122,123,128],MK=A.map(()=>[]);
for(const s of SIGHTS){const a=at(s[2],s[3]);if(a)MK[a-1].push([-1,s[1]])}
const cnt=A.map(()=>({}));
for(let i=0;i<P.n;i++){const a=at(P.x[i],P.z[i]);if(!a)continue;const k=P.k[i];cnt[a-1][k]=(cnt[a-1][k]||0)+1;if(P.ty[i]===2)continue;const q=PR.indexOf(k);if(q<0)continue;const s=P.ar(i);if(s&&s.length<46)MK[a-1].push([q,s])}
const marks=i=>{const o=[],c={};for(const[q,s]of MK[i].sort((a,b)=>a[0]-b[0])){if(o.includes(s)||(c[q]=(c[q]||0)+1)>(q<0?9:2)||o.length>9)continue;o.push(s)}return o};
const OLD=new Set(['سوق المنامة','فريج الفاضل','فريج الحطب','العوضية','النعيم','رأس رمان','المحرق القديمة','الحد']);
const out=A.map((a,i)=>({...a,rd:roads(i),mk:marks(i),km:+KM[i].toFixed(1),old:OLD.has(a.ar)?1:undefined}));
const js='// Made by tools/b_area.py and tools/b_area2.mjs: the areas of Bahrain with their sources. Do not edit by hand.\nexport default '+JSON.stringify({...M,areas:out})+';\n';
fs.writeFileSync(D+'/js/areadata.js',js);console.log('bytes',js.length);
if(process.argv[4])for(const a of out)console.log([a.ar,a.t,a.g,a.n,a.km,a.rd.join('، '),'##',a.mk.join('، ')].join(' | '));
