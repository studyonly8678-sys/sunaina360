// Geometry worker: decodes the map once, then answers requests for single cells.
import{decodeRoads,indexRoads,decodeDem,decodePlaces,cellId}from'./codec.js';
import{Terrain}from'./terrain.js';
import*as build from'./build.js';
import{buffersOf}from'./geom.js';
import{landmarks}from'./landmarks.js';
let hi=true,T;
onmessage=ev=>{const m=ev.data;try{
  if(m.cmd==='init'){
    const R=JSON.parse(m.roads),W=JSON.parse(m.world),cells=new Map();for(const s of JSON.parse(m.cells)){cells.set(cellId(s).join(','),s)}
    const g=m.green,green=g?(x,z)=>{for(const r of g){const a=Math.floor((x-r.x)/r.s),b=Math.floor((z-r.z)/r.s);if(a>=0&&b>=0&&a<r.w&&b<r.h)return r.v[b*r.w+a]/255}return 0}:null;
    hi=m.hi;T=new Terrain(decodeDem(W.dem));build.setup({G:indexRoads(decodeRoads(R)),T,cells,green,track:W.track,places:decodePlaces(JSON.parse(m.places))});
    postMessage({id:m.id,ok:1});
  }else if(m.cmd==='skyline'){const r=build.skyline(m.min);postMessage({id:m.id,r},r.flatMap(q=>buffersOf(q.g)))}
  else if(m.cmd==='landmarks'){const r=landmarks(T);postMessage({id:m.id,r},r.list.flatMap(q=>buffersOf(q.g)))}
  else{const[o,tr]=m.cmd==='near'?build.near(m.i,m.j,hi):build[m.cmd](m.i,m.j);postMessage({id:m.id,r:o},tr)}
}catch(e){postMessage({id:m.id,err:String(e&&e.stack||e)})}};
