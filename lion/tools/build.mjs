// تشغيل: node build.mjs lion lioness ...  ← يكتب ملفات ثنائية مؤقتة، ثم node build.mjs --pack يجمعها في models-*.js
import fs from 'fs';import path from 'path';
const dir=new URL('.',import.meta.url).pathname,out=process.env.OUT||'/tmp/lion-models';fs.mkdirSync(out,{recursive:true});
const args=process.argv.slice(2);
const PACKS={a:['lion','lioness','gazelle','zebra','wilde','hare'],b:['warthog','buffalo','hyena','elephant','giraffe','croc','ostrich'],c:['leopard','cheetah','jackal','rhino','hippo','flamingo','vulture']};
if(args[0]=='--pack'){for(const k in PACKS){let s='// مولّد من tools/build.mjs — لا يُعدّل يدويًا\nself.MODELS=self.MODELS||{};\n',n=0;for(const m of PACKS[k]){const f=path.join(out,m);if(!fs.existsSync(f+'.json')){console.log('ناقص',m);continue}const h=fs.readFileSync(f+'.json','utf8'),b=fs.readFileSync(f+'.bin');n+=b.length;s+=`MODELS.${m}={h:${h},d:'${b.toString('base64')}'};\n`}fs.writeFileSync(path.join(dir,'../models-'+k+'.js'),s);console.log('models-'+k,(n/1024|0)+'KB ←',(s.length/1024|0)+'KB')}}
else{const all={};for(const f of['cats','beasts'])if(fs.existsSync(path.join(dir,f+'.mjs')))Object.assign(all,...Object.values(await import('./'+f+'.mjs')).filter(v=>typeof v=='object'));
  for(const a of args.length?args:Object.keys(all)){const s=all[a]().build(),k=s.pack();fs.writeFileSync(path.join(out,a+'.json'),JSON.stringify(k.h));fs.writeFileSync(path.join(out,a+'.bin'),k.bin)}}
