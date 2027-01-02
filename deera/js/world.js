// Streams the map around the camera: asks the worker for cells, turns answers into meshes, throws distant ones away.
import*as THREE from'../vendor/three.module.min.js';
import{decodeRoads,indexRoads,decodeDem,cellId,CELL}from'./codec.js';
import{shutRoads}from'./border.js';
import{Terrain}from'./terrain.js';
import{prepRoads}from'./roads.js';import{Under}from'./under.js';
import{common as C,noiseTexture,opt}from'./shaders.js';
import{buildDetail}from'./detail.js';
import{Post}from'./post.js';
import{Ground,deckMaterial}from'./ground.js';
import{buildFacades,facadeMaterial,facadeGeometry}from'./facade.js';
import{Plants,Scrub}from'./plants.js';
import{Props}from'./props.js';
import{Scenery}from'./scenery.js';
import{Atlas}from'./atlas.js';
import{Signs}from'./signs.js';
import{skyMesh,waterMesh,Shadows,Probe,setTime}from'./sky.js';

const boxDist=(x,z,i,j)=>Math.hypot(Math.max(i*CELL-x,0,x-(i+1)*CELL),Math.max(j*CELL-z,0,z-(j+1)*CELL));
export class World{
  constructor(R,Q){this.R=R;this.Q=Q;opt.sn=Q.sn||6;this.post=new Post(R,Q);this.scene=new THREE.Scene();this.scene.matrixWorldAutoUpdate=true;this.cells=new Map();this.jobs=new Map();this.id=1;this.hour=6.3;this.haze=1;this.listeners=[]}
  call(cmd,o={},tr=[]){return new Promise((ok,no)=>{const id=this.id++;this.jobs.set(id,[ok,no]);this.wk.postMessage({cmd,id,...o},tr)})}
  /** data = {roads, cells, world: text; images: {satN, satA, land}} */
  async init(data,step=()=>{}){
    const Q=this.Q,tick=()=>new Promise(r=>setTimeout(r,0));
    this.wk=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});this.wk.onmessage=e=>{const m=e.data,j=this.jobs.get(m.id);if(!j)return;this.jobs.delete(m.id);m.err?j[1](new Error(m.err)):j[0](m.r)};this.wk.onerror=e=>{this.fail&&this.fail(e.message||'worker')};
    const green=[];for(const[im,x,z,w]of[[data.images.satN,-20480,-22528,40960],[data.images.satA,-27000,-23000,58000]]){const W=Math.min(im.width,2048),H=Math.round(im.height*W/im.width),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,W,H);const d=g.getImageData(0,0,W,H).data,v=new Uint8Array(W*H);
      for(let k=0;k<v.length;k++){const r=d[k*4],a=d[k*4+1],b=d[k*4+2],s=(2*a-r-b)/(r+a+b+1);v[k]=b>r+6?0:Math.max(0,Math.min(255,(s-.05)*1500))}green.push({v,w:W,h:H,x,z,s:w/W})}
    step(.1);await tick();
    const wi=this.call('init',{roads:data.roads,cells:data.cells,world:data.world,places:data.places,green,hi:Q.hi},green.map(g=>g.v.buffer));
    this.meta=JSON.parse(data.world);this.T=new Terrain(decodeDem(this.meta.dem));const cells=new Map();for(const s of JSON.parse(data.cells))cells.set(cellId(s).join(','),s);this.cellText=cells;step(.2);await tick();
    this.G=indexRoads(decodeRoads(JSON.parse(data.roads)));shutRoads(this.G);prepRoads(this.G,cells);step(.35);await tick();
    const tex=(im,srgb)=>{const t=new THREE.Texture(im);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Q.aniso;t.needsUpdate=true;return t};
    const sat={uSatN:{value:tex(data.images.satN)},uSatA:{value:tex(data.images.satA)},uLand:{value:tex(data.images.land)}};
    const dem=new THREE.DataTexture(this.T.v,this.T.w,this.T.rows,THREE.RedFormat,THREE.FloatType);dem.minFilter=dem.magFilter=THREE.NearestFilter;dem.needsUpdate=true;C.uNoise.value=noiseTexture();C.uDet.value=buildDetail(this.R,Q.det||512,Q.aniso);this.probe=new Probe(this.R,this.post.on?Q.env||0:0);
    this.ground=new Ground(this.R,sat,{tex:Q.tex,aniso:Q.aniso,dem,demR:new THREE.Vector3(this.T.x0,this.T.z0,1/this.T.step)});this.scene.add(this.ground.mesh);step(.45);await tick();
    this.fx=buildFacades(Q.fac,Q.aniso,Q.hi);this.wall=facadeMaterial(this.fx);this.deck=deckMaterial();this.under=new Under(this);this.P=new Atlas(data.places);this.signs=new Signs(this.R,this.scene,this.P,Q);step(.7);await tick();
    this.sky=skyMesh();this.water=waterMesh(this.ground);this.scene.add(this.sky,this.water);this.shadows=new Shadows(this.R,Q);this.plants=new Plants(this.scene,Q);this.scrub=new Scrub(this.scene,this.plants,Q);this.bare=[];this.props=new Props(this.R,this.scene,Q);
    this.setHour(this.hour);await wi;step(.8);
    const S=await this.call('skyline',{min:Q.tall});this.skyl=new Map();for(const s of S){const m=this.wallMesh(s.g,s.i,s.j,10);this.skyl.set(s.i+','+s.j,m)}step(.88);const lm=await this.call('landmarks');this.landmarks=lm.list;this.lmSolid=lm.solid;this.scenery=new Scenery(this,lm.list);step(.94)}
  setHour(h){this.hour=(h+24)%24;const e=setTime(this.hour,this.haze);this.elev=e.elev;if(this.wx)this.wx();this.sky.setHour(this.hour)}
  wallMesh(q,i,j,order,cast=0){const g=facadeGeometry(q);const m=new THREE.Mesh(g,this.wall);m.position.set(i*CELL,0,j*CELL);const cy=(q.y0+q.y1)/2,hy=(q.y1-q.y0)/2;
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<q.P.length;k+=4){const x=q.P[k],z=q.P[k+2];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}x0/=32;x1/=32;z0/=32;z1/=32;
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3((x0+x1)/2,cy,(z0+z1)/2),Math.hypot((x1-x0)/2,hy,(z1-z0)/2)+1);m.matrixAutoUpdate=false;m.updateMatrix();m.renderOrder=order;m.layers.enable(5);if(cast&1)m.layers.enable(1);if(cast&2)m.layers.enable(2);this.scene.add(m);return m}
  deckMesh(q,i,j){const g=new THREE.BufferGeometry(),b=new THREE.InterleavedBuffer(q.v,12);for(const[n,s,o]of[['aP',3,0],['aR',4,3],['aQ',4,7],['aM',1,11]])g.setAttribute(n,new THREE.InterleavedBufferAttribute(b,s,o));g.setIndex(new THREE.BufferAttribute(q.x,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(256,8,256),380);
    const m=new THREE.Mesh(g,this.deck);m.position.set(i*CELL,0,j*CELL);m.matrixAutoUpdate=false;m.updateMatrix();m.renderOrder=8;m.layers.enable(5);m.layers.enable(1);m.layers.enable(2);this.scene.add(m);return m}
  drop(m){if(m){this.scene.remove(m);m.geometry.dispose()}}
  /** decide what should exist around (x,z) and move one step towards it; returns outstanding work */
  stream(x,z,burst=1){
    const Q=this.Q,want=[],ci=Math.floor(x/CELL),cj=Math.floor(z/CELL),rp=9;let left=0;
    if(this.lx===undefined||Math.hypot(x-this.lx,z-this.lz)>40||this.pending>0||this.tick0){this.lx=x;this.lz=z;this.tick0=0;
      for(let i=ci-rp;i<=ci+rp;i++)for(let j=cj-rp;j<=cj+rp;j++){const k=i+','+j;if(!this.cellText.has(k)&&!this.G.near(i*CELL+256,j*CELL+256,200).length)continue;const d=boxDist(x,z,i,j);let c=this.cells.get(k);if(d>4300)continue;if(!c)this.cells.set(k,c={i,j,k});c.d=d;
        if(!c.paint)want.push([d*1.2+(d<900?0:900),c,'paint']);
        if(d<Q.base&&!c.base)want.push([d+80,c,'base']);
        if(d<Q.near&&!c.near)want.push([d*.8,c,'near'])}
      for(const[k,c]of this.cells){c.d=boxDist(x,z,c.i,c.j);
        if(c.near&&c.near!==1&&c.d>Q.near+130)this.dropNear(c);
        if(c.base&&c.base!==1&&c.d>Q.base+500)this.dropBase(c);
        if(c.d>4900&&c.paint!==1){if(c.near&&c.near!==1)this.dropNear(c);if(c.base&&c.base!==1)this.dropBase(c);if(c.base===1||c.near===1)continue;this.ground.dropCell(k);this.cells.delete(k)}}
      want.sort((a,b)=>a[0]-b[0]);this.want=want;this.pending=want.length}
    while(this.want.length&&this.jobs.size<burst+2){const[,c,t]=this.want.shift();if(c[t])continue;c[t]=1;this.call(t,{i:c.i,j:c.j}).then(o=>this.got(c,t,o)).catch(e=>{c[t]=null;console.error(e);this.fail&&this.fail(e.message)})}
    this.pending=this.want.length;return this.want.length+this.jobs.size}
  got(c,t,o){
    if(t==='paint'){c.paint=o;this.ground.addCell(c.i,c.j,o);if(c.near&&c.near!==1)this.ground.addAO(c.i,c.j,c.near.ao)}
    else if(t==='base'){const b={o};b.far=o.far&&this.wallMesh(o.far,c.i,c.j,9,2);b.st=o.st&&this.wallMesh(o.st,c.i,c.j,7,3);b.deck=o.deck&&this.deckMesh(o.deck,c.i,c.j);b.cut=o.cut&&this.under.mesh(o.cut,c.i,c.j);c.base=b;this.showLod(c);this.shadows.dirty=true;this.propsDirty=true;for(const f of this.listeners)f('base',c)}
    else{const n={ao:o.ao,cars:o.cars,m:[],o};for(let k=0;k<4;k++)if(o['b'+k])n.m.push(this.wallMesh(o['b'+k],c.i,c.j,5,3));c.near=n;this.scrubDirty=true;this.ground.addAO(c.i,c.j,o.ao);this.showLod(c);this.shadows.dirty=true;for(const f of this.listeners)f('near',c)}
  }
  showLod(c){const n=c.near&&c.near!==1,b=c.base&&c.base!==1;if(b&&c.base.far){c.base.far.visible=!n}const s=this.skyl&&this.skyl.get(c.k);if(s)s.visible=!(n||b)}
  dropNear(c){for(const f of this.listeners)f('drop',c);for(const m of c.near.m)this.drop(m);c.near=null;this.ground.dropAO(c.i,c.j);this.showLod(c);this.shadows.dirty=true}
  dropBase(c){this.drop(c.base.far);this.drop(c.base.st);this.drop(c.base.deck);this.drop(c.base.cut);c.base=null;this.showLod(c);this.propsDirty=true}
  /** everything that has to be ready before the street can be drawn */
  prep(cam,focus,vel){const c=cam.position,e=cam.matrixWorld.elements,l=Math.hypot(e[8],e[10])||1,dx=-e[8]/l,dz=-e[10]/l;C.uCam.value.copy(c);if(Math.hypot(c.x-focus.x,c.z-focus.z)>60)this.under.update(c.x,c.z);this.ground.update(c.x,c.z,vel?vel.vx||0:0,vel?vel.vz||0:0,this.snap>0,dx,dz);this.plants.update(this,c.x,c.z,C.uTime.value);if(this.phys)this.scrub.update(this,c.x,c.z);this.props.update(this,c.x,c.z);this.signs.update(this,c.x,c.z,dx,dz);this.propsDirty=false;this.scenery.update(cam,C.uTime.value);this.shadows.render(this.scene,focus.x,focus.y,focus.z,c.x,c.z,dx,dz,this.snap>0)}
  render(cam,focus,vel,dt=1/60){const D=this.deep;this.prep(cam,focus,vel);const u=D&&D.frame(cam);if(!u)this.probe.update(this.scene,focus.x,focus.y+1.6,focus.z,this.snap>0?6:1);if(this.snap>0)this.snap--;this.post.render(this.scene,cam,dt);if(u)D.shown()}
}
export async function loadData(Q,step=()=>{}){
  const base=new URL('../data/',import.meta.url),list=[['roads','roads.json',2.07],['cells','cells.json',3.95],['places','places.json',.41],['world','world.json',.11],['satN',Q.fac>256?'sat_n.webp':'sat_n_s.webp',Q.fac>256?1.1:.43],['satA',Q.fac>256?'sat_all.webp':'sat_all_s.webp',Q.fac>256?.68:.25],['land','land.png',.04]],tot=list.reduce((a,b)=>a+b[2],0);let done=0;const o={images:{}};
  await Promise.all(list.map(async([k,f,mb])=>{const u=new URL(f,base).href;if(/webp|png/.test(f)){const im=new Image();im.decoding='async';await new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(new Error('image '+f));im.src=u});o.images[k]=im;done+=mb;step(done/tot)}
    else{const r=await fetch(u);if(!r.ok)throw new Error(f+' '+r.status);if(r.body&&r.body.getReader){const rd=r.body.getReader(),dec=new TextDecoder();let s='',got=0;for(;;){const{done:e,value}=await rd.read();if(e)break;s+=dec.decode(value,{stream:true});const m=Math.min(mb,(got+=value.length/1e6));o['_'+k]=m;step(Math.min(1,(done+m)/tot))}s+=dec.decode();o[k]=s}else o[k]=await r.text();done+=mb;step(done/tot)}}));
  return o}
