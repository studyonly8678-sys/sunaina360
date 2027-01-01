// Glues small MP3s together into packs and writes the index the game reads.
// node packs.mjs sounds <out folder of sounds.py> <deera>
// node packs.mjs voice <folder with the lines as mp3, list.json [{t,v,p,f,ms}] written by lines.py> <deera>
import fs from'fs';import path from'path';import{key,plain}from'../../js/talk.js';
const[, ,what,from,deera]=process.argv;
if(what==='sounds'){const L=JSON.parse(fs.readFileSync(from+'/list.json')),P={},K={};
  for(const[k,j,p,kind,sec,loop,,,,rpm]of L){const b=fs.readFileSync(`${from}/${k}.${j}.mp3`),q=P[p]||(P[p]={n:0,b:[]}),e=K[k]||(K[k]={p,v:[]});e.v.push([q.n,b.length,+sec.toFixed(2)]);if(kind==='L')e.L=loop;if(rpm)e.r=rpm;q.b.push(b);q.n+=b.length}
  fs.mkdirSync(deera+'/snd',{recursive:true});for(const p in P)fs.writeFileSync(`${deera}/snd/${p}.mp3`,Buffer.concat(P[p].b));fs.writeFileSync(deera+'/data/sound.json',JSON.stringify(K));
  console.log(Object.keys(K).length,'sounds',Object.entries(P).map(([p,q])=>p+' '+(q.n/1e6).toFixed(2)+' MB').join(', '),'index',fs.statSync(deera+'/data/sound.json').size)}
if(what==='voice'){const L=JSON.parse(fs.readFileSync(from+'/list.json')),V=[...new Set(L.map(l=>l.v))].sort(),P={};
  for(const l of L){const b=fs.readFileSync(path.join(from,l.f)),q=P[l.p]||(P[l.p]={b:[],i:[]});q.b.push(b);q.i.push([key(plain(l.t)),V.indexOf(l.v),b.length.toString(36),Math.round(l.ms).toString(36)].join(','))}
  fs.mkdirSync(deera+'/voice',{recursive:true});for(const f of fs.readdirSync(deera+'/voice'))if(f.endsWith('.mp3')&&!P[f.slice(0,-4)])fs.unlinkSync(deera+'/voice/'+f);let n=0;const I={};for(const p of Object.keys(P).sort()){const b=Buffer.concat(P[p].b);n+=b.length;fs.writeFileSync(`${deera}/voice/${p}.mp3`,b);I[p]=P[p].i.join(';')}
  fs.writeFileSync(deera+'/data/voice.json',JSON.stringify({v:V,p:I}));console.log(L.length,'lines',Object.keys(P).length,'packs',(n/1e6).toFixed(2),'MB, index',fs.statSync(deera+'/data/voice.json').size)}
