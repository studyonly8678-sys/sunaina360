// Names over the shops. build.js hangs empty boards; here the nearest ones get their real name, written with canvas into a texture array and drawn a finger's width in front of the board.
import*as THREE from'../vendor/three.module.min.js';
import{mat,common as C}from'./shaders.js';
import{open}from'./facade.js';
import{BOARD,ICON,word}from'./kinds.js';
import{I as IC}from'./icons.js';
import{CELL}from'./codec.js';
const AR=['Lalezar','900 1px Tajawal','Lalezar','Rakkas','700 1px Tajawal','700 1px Aref'],EN=['900 1px Tajawal','800 1px Montserrat','600 1px Oswald','700 1px Arial','Lalezar','800 1px Montserrat'],
  /* lettering of finer shops, and of places for sweet things */NICE=['700 1px Playfair','600 1px Josefin','600 1px Josefin'],ROUND=['Pacifico','600 1px Josefin','Lalezar','800 1px Montserrat'];
const face=f=>f.includes('px')?s=>f.replace('1px',s.toFixed(1)+'px')+', Tajawal, Arial, sans-serif':s=>s.toFixed(1)+'px '+f+', Tajawal, sans-serif';
const FINE=new Set([10,11,14,2,29,25,22,28,34,114]),SOFT=new Set([19,6,3,35,17,29]),col=new THREE.Color();
/** one line, or two when that lets the letters be bigger: [lines, size] */
function fit(g,t,f,size,w){g.font=f(size);const m=g.measureText(t).width;if(m<=w)return[[t],size];const one=size*w/m;if(one>size*.6||!t.includes(' '))return[[t],one];const q=t.split(' ');let b=null;for(let i=1;i<q.length;i++){const L=[q.slice(0,i).join(' '),q.slice(i).join(' ')],v=Math.max(...L.map(s=>g.measureText(s).width));if(!b||v<b[0])b=[v,L]}const two=Math.min(size*.55,size*w/b[0]);return two>one?[b[1],two]:[[t],one]}
function line(g,t,f,size,w,x,y){const[L,s]=fit(g,t,f,size,w);g.font=f(s);const a=/[\u0600-\u06ff]/.test(t);g.direction=a?'rtl':'ltr';L.forEach((q,i)=>g.fillText(q,x,y+(i-(L.length-1)/2)*s*1.02+(a?s*.03:s*.05)));return s}
/** writes one sign, white on black. r: width of the board divided by its height */
function write(g,W,H,A,id,seed,r,kd){const k=id<0?kd:A.k[id],[wa,we]=word(k),ar=id<0?wa:A.ar(id),en=id<0?we:A.en(id),big=k>=100;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,W,H);g.fillStyle=g.strokeStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.lineJoin=g.lineCap='round';
  const w=Math.min(W,H*r),x0=(W-w)/2,pad=w*.035,fine=FINE.has(k)||k===108||k===120,fa=face(fine?['Rakkas','700 1px Aref','Lalezar'][seed%3]:AR[seed%AR.length]),fl=SOFT.has(k)?ROUND:fine?NICE:EN,fe=face(fl[(seed>>2)%fl.length]);let a=x0+pad,b=x0+w-pad;
  if((seed>>4&3)===1&&!big){g.lineWidth=H*.018;g.strokeRect(x0+H*.045,H*.05,w-H*.09,H*.9);a+=H*.05;b-=H*.05}
  const ic=ICON[k]&&IC[ICON[k]]&&!big&&r>2.9&&(seed>>1&3)!==0;if(ic){const s=H*.56,right=!!ar===((seed&1)===0),cx=right?b-s*.58:a+s*.58;g.save();if(seed&8){g.beginPath();g.arc(cx,H/2,s*.66,0,7);g.fill();g.strokeStyle='#000'}g.translate(cx-s*.42,H/2-s*.42);g.scale(s*.84/24,s*.84/24);g.lineWidth=2.1;g.stroke(new Path2D(IC[ICON[k]]));g.restore();g.strokeStyle='#fff';if(right)b-=s*1.3;else a+=s*1.3}
  const m=(a+b)/2,q=b-a;
  if(ar&&en&&r>3.3&&!ic&&ar.length<15&&en.length<16&&seed%3===0){line(g,ar,fa,H*.52,q*.47,b-q*.245,H*.5);line(g,en,fe,H*.34,q*.47,a+q*.245,H*.5);g.fillRect(m-H*.008,H*.2,H*.016,H*.6)}
  else if(ar){line(g,ar,fa,H*(big?.62:.56),q,m,H*(k===108||k===120&&!en?.5:.37));if(en||k!==108&&k!==120)line(g,en||we,fe,H*.23,q*.94,m,H*.79)}
  else{const long=en.length>26;line(g,en,fe,H*(long?.5:.44),q,m,H*(long?.39:.38));line(g,wa,face('700 1px Tajawal'),H*.24,q*.8,m,H*.80)}}

export class Signs{
  constructor(R,scene,A,Q){this.R=R;this.A=A;const hi=Q.post>0,W=this.W=hi?1024:512,H=this.H=W/4,N=this.N=hi?96:64;this.range=hi?120:85;const gl=this.gl=R.getContext(),lv=this.lv=Math.log2(W)+1;
    // the texture is made by hand, so that one name can be replaced without sending all the others again
    const t=this.tx=gl.createTexture(),T=gl.TEXTURE_2D_ARRAY;R.state.activeTexture(gl.TEXTURE0);R.state.bindTexture(T,t);gl.texStorage3D(T,lv,gl.R8,W,H,N);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const ex=gl.getExtension('EXT_texture_filter_anisotropic');if(ex)gl.texParameterf(T,ex.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(Q.aniso||1,gl.getParameter(ex.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    const tex=new THREE.DataArrayTexture(null,W,H,N),pr=R.properties.get(tex);pr.__webglTexture=t;pr.__webglInit=true;
    const c=document.createElement('canvas');c.width=W;c.height=H;this.g=c.getContext('2d',{willReadFrequently:true});this.px=[];for(let l=0;l<lv;l++)this.px.push(new Uint8Array(Math.max(1,W>>l)*Math.max(1,H>>l)));
    const quads=N=>{const geo=new THREE.InstancedBufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));geo.setIndex([0,1,2,0,2,3]);const b=new THREE.InstancedInterleavedBuffer(new Float32Array(N*13),13);b.setUsage(THREE.DynamicDrawUsage);[['iP',4,0],['iQ',4,4],['iC',4,8],['iB',1,12]].forEach(([n,s,o])=>geo.setAttribute(n,new THREE.InterleavedBufferAttribute(b,s,o)));geo.instanceCount=0;return{geo,b}};
    const un={uS:{value:tex},uOpen:open,uSz:{value:new THREE.Vector2(W,H)},uFar:{value:this.range}},vs=`in vec4 iP;in vec4 iQ;in vec4 iC;in float iB;uniform float uTime;out vec3 wp;flat out vec3 vn;out vec2 uv0;flat out vec4 vC;flat out vec2 vB;
      void main(){vec3 p=iP.xyz+vec3(iQ.y,0.,-iQ.x)*position.x*iP.w+vec3(0.,position.y*iQ.z,0.)+vec3(iQ.x,0.,iQ.y)*.012;wp=(modelMatrix*vec4(p,1.)).xyz;vn=vec3(iQ.x,0.,iQ.y);uv0=vec2(.5+position.x*iC.w,.5-position.y*.5);vC=iC;vB=vec2(iQ.w,clamp((uTime-iB)*3.,0.,1.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
    const make=(q,body)=>{const m=new THREE.Mesh(q.geo,mat({uniforms:un,transparent:true,depthWrite:false,offset:-2,vs,
      fs:`uniform sampler2DArray uS;uniform vec2 uSz;uniform float uOpen,uFar;in vec3 wp;flat in vec3 vn;in vec2 uv0;flat in vec4 vC;flat in vec2 vB;
      void main(){if(uDepth>.5)discard;vec2 q=fwidth(uv0)*uSz;float t=texture(uS,vec3(uv0,vB.x)).r,m=1./max(max(q.x,q.y),.01);t=clamp((t-.5)*clamp(m*1.15,1.,4.)+.5,0.,1.);${body}}`}));m.frustumCulled=false;m.renderOrder=41;scene.add(m);return m};
    this.A1=quads(N);this.mesh=make(this.A1,`float d=distance(uCam,wp);t*=vB.y*(1.-smoothstep(uFar*.82,uFar,d));if(t<.004)discard;vec3 a=lin(vC.rgb),n=vn;float sh=shadowAt(wp,n);vec3 c=lit(a,wp,n,1.,sh)+a*uNight*uOpen*2.1;oC=vec4(finish(fogTo(c,wp)),t);`);
    // names on the walls inside: seen only together with the room, and lit from behind
    this.A2=quads(N);this.inn=make(this.A2,`t*=vB.y;if(t<.004)discard;oC=vec4(finish(lin(vC.rgb)*1.5),t);`);this.inn.layers.set(3);this.inn.visible=false;this.In=[];
    this.slot=Array.from({length:N},()=>({id:-1,t:0}));this.at=new Map();this.L=[];this.t=0;this.o=[0,0];this.n=0}
  /** put the name of one place into layer l */
  send(l,s){const{W,H,g,px,gl}=this,T=gl.TEXTURE_2D_ARRAY;write(g,W,H,this.A,s.id,s.sd,s.r,s.kd);const d=g.getImageData(0,0,W,H).data,a=px[0];for(let k=0,q=0;k<a.length;k++,q+=4)a[k]=d[q];
    for(let v=1;v<this.lv;v++){const p=px[v-1],o=px[v],pw=Math.max(1,W>>v-1),ph=Math.max(1,H>>v-1),w=Math.max(1,W>>v),h=Math.max(1,H>>v);for(let y=0,k=0;y<h;y++){const y0=Math.min(ph-1,y*2)*pw,y1=Math.min(ph-1,y*2+1)*pw;for(let x=0;x<w;x++,k++){const x0=Math.min(pw-1,x*2),x1=Math.min(pw-1,x*2+1);o[k]=p[y0+x0]+p[y0+x1]+p[y1+x0]+p[y1+x1]+2>>2}}}
    this.R.state.activeTexture(gl.TEXTURE0);this.R.state.bindTexture(T,this.tx);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);for(let v=0;v<this.lv;v++)gl.texSubImage3D(T,v,0,0,l,Math.max(1,W>>v),Math.max(1,H>>v),1,gl.RED,gl.UNSIGNED_BYTE,px[v])}
  /** which boards are near, the ones ahead first. Names inside the building where the player is come before all */
  collect(W,x,z,dx,dz){const L=[],In=this.In,R=In.length?45:this.range;for(const c of W.cells.values()){const S=c.near&&c.near!==1&&c.near.o.signs;if(!S)continue;const ox=c.i*CELL,oz=c.j*CELL;if(x<ox-R-20||x>ox+CELL+R+20||z<oz-R-20||z>oz+CELL+R+20)continue;
      for(let k=0;k<S.length;k+=10){const X=ox+S[k]-x,Z=oz+S[k+1]-z,d=Math.hypot(X,Z);if(d>R||X*S[k+2]+Z*S[k+3]>5)continue;const f=(X*dx+Z*dz)/(d||1);L.push({v:d*(f>.35?1:f>-.2?1.5:2.2)+(In.length?200:0),id:S[k+7],x:ox+S[k],z:oz+S[k+1],nx:S[k+2],nz:S[k+3],w:S[k+4],y0:S[k+5],y1:S[k+6],bo:S[k+8],sd:S[k+9]})}}
    for(const s of In){const X=s.x-x,Z=s.z-z,d=Math.hypot(X,Z);if(d>75)continue;s.v=d*((X*dx+Z*dz)/(d||1)>-.2?1:1.6);L.push(s)}
    L.sort((a,b)=>a.v-b.v);if(L.length>this.N)L.length=this.N;for(const s of L){const q=Math.max(3,Math.min(8,Math.floor(s.w/(s.y1-s.y0)*2+.05)));s.r=q/2;s.key=(s.id<0?'w'+s.kd:s.id)+'/'+q}this.L=L;const now=++this.n;this.todo=[];for(const s of L){const l=this.at.get(s.key);if(l===undefined)this.todo.push(s);else this.slot[l].t=now}}
  fill(x,z){if(Math.hypot(x-this.o[0],z-this.o[1])>300){this.o=[Math.round(x/64)*64,Math.round(z/64)*64];for(const m of[this.mesh,this.inn]){m.position.set(this.o[0],0,this.o[1]);m.updateMatrixWorld()}}
    for(const[q,m,inn]of[[this.A1,this.mesh,false],[this.A2,this.inn,true]]){const a=q.b.array;let n=0;for(const s of this.L){if(!!s.inn!==inn)continue;const l=this.at.get(s.key);if(l===undefined)continue;const h=s.y1-s.y0,w=Math.min(s.w,h*4),k=n++*13;col.set(BOARD[s.bo][1]).convertLinearToSRGB();a[k]=s.x-this.o[0];a[k+1]=(s.y0+s.y1)/2;a[k+2]=s.z-this.o[1];a[k+3]=w/2;a[k+4]=s.nx;a[k+5]=s.nz;a[k+6]=h/2;a[k+7]=l;a[k+8]=col.r;a[k+9]=col.g;a[k+10]=col.b;a[k+11]=w/h/8;a[k+12]=this.slot[l].b}
      q.geo.instanceCount=n;m.visible=n>0;if(n){q.b.clearUpdateRanges();q.b.addUpdateRange(0,n*13);q.b.needsUpdate=true}}}
  update(W,x,z,dx,dz){const far=Math.hypot(x-(this.px0??1e9),z-(this.pz0??1e9)),fast=W.snap>0||this.hurry;if(--this.t<=0||far>25){this.t=18;this.px0=x;this.pz0=z;this.collect(W,x,z,dx,dz);this.re=1}
    let m=this.hurry?40:fast?14:far>6?1:2;this.hurry=0;while(m-->0&&this.todo.length){const s=this.todo.shift();let l=-1,b=1e9;for(let q=0;q<this.N;q++){const u=this.slot[q];if(u.id===-1){l=q;break}if(u.t<this.n&&u.t<b){b=u.t;l=q}}if(l<0)break;const u=this.slot[l];if(u.id!==-1)this.at.delete(u.id);u.id=s.key;u.t=this.n;u.b=fast?-9:C.uTime.value;this.at.set(s.key,l);this.send(l,s);this.re=1}
    if(this.re){this.re=0;this.fill(x,z)}}
  /** the names on the walls of the rooms one stands in: [{id,kd,x,z,y0,y1,nx,nz,w,bo,sd}] in the world's own measures */
  inside(L){this.In=L;this.t=0;if(L.length)this.hurry=1}
}
