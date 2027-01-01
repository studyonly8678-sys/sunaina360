// The map on the phone and in the corner: tiles painted from the same road graph and cell text the world uses.
import{Reader}from'./codec.js';
import{SIGHTS,SERVICES}from'./places.js';
import{path}from'./icons.js';
const T=512,LV=[1,4,16,64];
export const PAL={sea:'#0e3340',land:'#3b4442',bld:'#525c58',park:'#3f5a45',farm:'#435a41',sand:'#5c5747',plaza:'#4b524d',road:'#8b9591',main:'#d9d2b4',big:'#f0b84a',foot:'#66706c',track:'#6b6350',case:'#262d2c'};
const USE={1:'park',2:'park',3:'farm',4:'plaza',6:'sand',7:'sand',8:'plaza',10:'sea',11:'park',19:'plaza',20:'park'};
/** rings of one polygon text without decoding the rest of the cell */
function rings(s,i,flags){const r=new Reader(s,i),o=[];for(;;){const n=r.uv(),p=[];let x=r.raw2(),z=r.raw2();p.push(x/4,z/4);for(let k=1;k<n;k++){x+=r.sv();z+=r.sv();p.push(x/4,z/4)}if(flags)r.i+=Math.ceil(n/6);o.push(p);if(r.more&&s[r.i]==='.')r.i++;else break}return o}
export class MapArt{
  constructor(W,Q){this.W=W;this.G=W.G;this.tiles=new Map();this.queue=[];this.max=Q.hi?110:48;this.n=0;this.trk=W.meta.track}
  /** paint whatever is still waiting, for at most ms milliseconds */
  work(ms){const t=performance.now();while(this.queue.length&&performance.now()-t<ms){const q=this.queue.pop();if(!q.c)this.paint(q)}}
  tile(l,i,j){const k=l*1e8+(i+500)*1e4+(j+500);let q=this.tiles.get(k);if(!q){q={l,i,j,c:null,u:0};this.tiles.set(k,q);this.queue.push(q);if(this.tiles.size>this.max){let o=null,ok;for(const[a,b]of this.tiles)if(b!==q&&(!o||b.u<o.u)){o=b;ok=a}if(o){this.tiles.delete(ok);const x=this.queue.indexOf(o);if(x>=0)this.queue.splice(x,1);o.c=null}}}q.u=++this.n;return q}
  paint(q){const m=LV[q.l],S=T*m,x0=q.i*S,z0=q.j*S,c=document.createElement('canvas');c.width=c.height=T;const g=c.getContext('2d'),G=this.G,W=this.W;g.fillStyle=PAL.sea;g.fillRect(0,0,T,T);g.setTransform(1/m,0,0,1/m,-x0/m,-z0/m);
    const poly=(R,ox,oz)=>{for(const p of R){g.moveTo(p[0]+ox,p[1]+oz);for(let k=2;k<p.length;k+=2)g.lineTo(p[k]+ox,p[k+1]+oz);g.closePath()}};const near=[];
    for(let i=Math.floor(x0/512)-(q.l<2?1:0);i<=Math.floor((x0+S-1)/512)+(q.l<2?1:0);i++)for(let j=Math.floor(z0/512)-(q.l<2?1:0);j<=Math.floor((z0+S-1)/512)+(q.l<2?1:0);j++){const s=W.cellText.get(i+','+j);if(!s)continue;const p=s.split('|'),ox=i*512,oz=j*512;near.push([p,ox,oz]);if(!p[1])continue;g.fillStyle=PAL.land;if(p[1]==='*')g.fillRect(ox-m*.6,oz-m*.6,512+m*1.2,512+m*1.2);else{g.beginPath();for(const r of p[1].split(','))poly(rings(r,0,true),ox,oz);g.fill('evenodd');g.lineWidth=m*.7;g.strokeStyle=PAL.land;g.stroke()}}
    if(q.l<2)for(const[p,ox,oz]of near)if(p[3])for(const u of p[3].split(',')){const t=USE['ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(u[0])];if(!t)continue;g.fillStyle=PAL[t];g.beginPath();poly(rings(u,1,false),ox,oz);g.fill('evenodd')}
    if(q.l===0){g.fillStyle=PAL.bld;for(const[p,ox,oz]of near)if(p[2]){g.beginPath();houses(p[2],ox,oz,g);g.fill()}}
    // roads: casing first, then the fill, small ones below big ones
    const E=G.near(x0+S/2,z0+S/2,S*.71+20),by=[[],[],[],[]],K=e=>{const k=G.cls[e];return k<=1?3:k<=3?2:k<=5||k===7?1:0};for(const e of E){const k=K(e);if(q.l===3&&G.cls[e]>2||q.l===2&&(k<2)||q.l===1&&G.cls[e]>7)continue;by[k].push(e)}
    g.lineCap='round';g.lineJoin='round';const draw=(L,w,st)=>{g.strokeStyle=st;const ws=new Map();for(const e of L){const v=Math.round(w(e)*4)/4;(ws.get(v)||ws.set(v,[]).get(v)).push(e)}for(const[v,l]of ws){g.lineWidth=v;g.beginPath();for(const e of l){g.moveTo(G.px[G.p0[e]],G.pz[G.p0[e]]);for(let k=G.p0[e]+1;k<G.p0[e+1];k++)g.lineTo(G.px[k],G.pz[k])}g.stroke()}};
    const W0=e=>Math.max(G.hw[e]*2,m*(q.l===3?(K(e)>2?1.5:.8):q.l===2?1.7:[1.2,1.7,2.4,3.2][K(e)]));for(let k=0;k<4;k++){if(!by[k].length)continue;const foot=by[k].filter(e=>G.cls[e]>=9),rest=by[k].filter(e=>G.cls[e]<9);if(foot.length)draw(foot,e=>Math.max(1.6,m),PAL.foot);if(q.l<2)draw(rest,e=>W0(e)+m*1.7,PAL.case);draw(rest,W0,[PAL.road,PAL.road,PAL.main,PAL.big][k])}
    if(this.trk){g.lineWidth=Math.max(14,m*3.4);g.strokeStyle='#d8dcd8';g.beginPath();this.trk.forEach((p,k)=>k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.stroke()}
    q.c=c}
  /** draw the map around (x,z) into context g: s = metres per pixel, a = rotation, w,h = size in pixels */
  draw(g,x,z,s,a,w,h){const l=s<1.9?0:s<9?1:s<40?2:3,S=T*LV[l],R=Math.hypot(w,h)/2*s;g.save();g.fillStyle=PAL.sea;g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.rotate(a);g.scale(1/s,1/s);g.translate(-x,-z);
    for(let i=Math.floor((x-R)/S);i<=Math.floor((x+R)/S);i++)for(let j=Math.floor((z-R)/S);j<=Math.floor((z+R)/S);j++){const cx=(i+.5)*S-x,cz=(j+.5)*S-z;if(Math.abs(cx*Math.cos(a)-cz*Math.sin(a))>w/2*s+S*.71||Math.abs(cx*Math.sin(a)+cz*Math.cos(a))>h/2*s+S*.71)continue;const q=this.tile(l,i,j);if(q.c)g.drawImage(q.c,i*S,j*S,S+s*.6,S+s*.6);else if(l<3){const r=LV[l+1]/LV[l],u=this.tiles.get((l+1)*1e8+(Math.floor(i/r)+500)*1e4+(Math.floor(j/r)+500));if(u&&u.c){const f=T/r;g.drawImage(u.c,(i-Math.floor(i/r)*r)*f,(j-Math.floor(j/r)*r)*f,f,f,i*S,j*S,S,S)}}}g.restore()}
}
/** footprints from the building text */
function houses(B,OX,OZ,g){const r=new Reader(B);let x=Math.trunc((OX/512+.5)*2048)-OX*4,z=Math.trunc((OZ/512+.5)*2048)-OZ*4;while(r.more){let t=r.raw();if(t<32){x+=r.sv();z+=r.sv();const w=r.uv()/2,d=r.uv()/2,k=r.raw()/64*Math.PI/2;r.uv();const cx=OX+x/4,cz=OZ+z/4,ux=Math.cos(k)*w/2,uz=Math.sin(k)*w/2,vx=-Math.sin(k)*d/2,vz=Math.cos(k)*d/2;g.moveTo(cx-ux-vx,cz-uz-vz);g.lineTo(cx+ux-vx,cz+uz-vz);g.lineTo(cx+ux+vx,cz+uz+vz);g.lineTo(cx-ux+vx,cz-uz+vz);g.closePath()}else{x+=r.sv();z+=r.sv();const n=r.uv();let X=x,Z=z;g.moveTo(OX+X/4,OZ+Z/4);for(let k=1;k<n;k++){X+=r.sv();Z+=r.sv();g.lineTo(OX+X/4,OZ+Z/4)}g.closePath();r.uv()}}}
/** a round badge with a line icon */
export function badge(g,x,y,r,ic,bg,fg='#fff'){g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,6.3);g.fillStyle=bg;g.fill();g.lineWidth=Math.max(1,r*.14);g.strokeStyle='rgba(0,0,0,.55)';g.stroke();const k=r*1.22/24;g.scale(k,k);g.translate(-12,-12);g.lineWidth=2.4;g.lineCap=g.lineJoin='round';g.strokeStyle=fg;g.stroke(path(ic));g.restore()}
export const SVC={fine:['shield','#2a5fa8'],hosp:['plus','#c8102e'],garage:['wrench','#8a6b2e'],police:['shield','#2a5fa8'],race:['flag','#111'],cars:['tag','#7b1021'],fish:['fish','#1f8a8a'],farm:['bag','#4f7a3a'],port:['anchor','#1f8a8a'],heli:['heli','#555f66'],camp:['tent','#a8642a'],home:['home','#7b1021'],shop:['cup','#b2792b'],taxi:['taxi','#b2921b'],bag:['bag','#b2521b'],camel:['camel','#a8642a'],pearl:['pearl','#1f8a8a'],tv:['medal','#7b1021']};
export{SIGHTS,SERVICES,LV};
