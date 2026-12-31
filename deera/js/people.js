// People: a small rig (14 bones), clothes of the Gulf, painted faces, and procedural animation.
// Model axes: +x is the way they look, +y up, +z their right hand side. Heights in metres for a 1.75 m adult.
import*as THREE from'../vendor/three.module.min.js';
import{mat}from'./shaders.js';
export const B={hip:0,chest:1,head:2,aL:3,fL:4,aR:5,fR:6,tL:7,sL:8,oL:9,tR:10,sR:11,oR:12,prop:13};
const PAR=[-1,0,1,1,3,1,5,0,7,8,0,10,11,6];
const PIV=[[0,.95,0],[0,1.10,0],[0,1.50,0],[0,1.42,-.185],[0,1.15,-.205],[0,1.42,.185],[0,1.15,.205],[0,.93,-.092],[0,.50,-.092],[0,.085,-.092],[0,.93,.092],[0,.50,.092],[0,.085,.092],[.02,.86,.215]];
const NB=14;

class Mesh{constructor(){this.p=[];this.c=[];this.b=[];this.u=[];this.x=[];this.k=0;this.cc=[1,1,1,0]}
  col(h,k=0){const c=new THREE.Color().setStyle(h,THREE.LinearSRGBColorSpace);this.cc=[c.r,c.g,c.b,k];return this}
  v(x,y,z,b1,b2=b1,w=0,u=0,v=0){this.p.push(x,y,z);this.c.push(...this.cc);this.b.push(b1,b2,w,0);this.u.push(u,v);return this.k++}
  /** tube through elliptical rings [x,y,z,rx,rz,bone,(bone2,weight)] listed from top to bottom or bottom to top */
  tube(R,n=8,caps=3,skin){const i0=this.k,up=R[R.length-1][1]>R[0][1];for(const r of R)for(let k=0;k<n;k++){const a=k/n*6.28318,x=r[0]+Math.cos(a)*r[3],z=r[2]+Math.sin(a)*r[4];if(skin){const[s1,s2,w]=skin(x,r[1],z,r);this.v(x,r[1],z,s1,s2,w)}else this.v(x,r[1],z,r[5],r[6]??r[5],r[7]??0)}
    for(let j=0;j<R.length-1;j++)for(let k=0;k<n;k++){const a=i0+j*n+k,b=i0+j*n+(k+1)%n;if(up)this.x.push(a,a+n,b,b,a+n,b+n);else this.x.push(a,b,a+n,b,b+n,a+n)}
    const cap=(j,flip)=>{const r=R[j];let s=[r[5],r[6]??r[5],r[7]??0];if(skin)s=skin(r[0],r[1],r[2],r);const c=this.v(r[0],r[1]+(flip?-1:1)*Math.min(r[3],r[4])*.35,r[2],...s);for(let k=0;k<n;k++){const a=i0+j*n+k,b=i0+j*n+(k+1)%n;if(flip)this.x.push(c,a,b);else this.x.push(c,b,a)}};
    if(caps&1)cap(0,up);if(caps&2)cap(R.length-1,!up);return this}
  box(cx,cy,cz,sx,sy,sz,b,ry=0){const c=Math.cos(ry),s=Math.sin(ry),P=[];for(const y of[-1,1])for(const[a,d]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const x=a*sx/2,z=d*sz/2;P.push([cx+x*c-z*s,cy+y*sy/2,cz+x*s+z*c])}for(const f of[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[3,2,1,0]]){const i=this.k;for(const q of f)this.v(...P[q],b);this.x.push(i,i+2,i+1,i,i+3,i+2)}return this}
  geo(){const n=this.k,N=new Float32Array(n*3),P=this.p,X=this.x,key=new Map(),id=new Int32Array(n);for(let i=0;i<n;i++){const k=Math.round(P[i*3]*2000)+','+Math.round(P[i*3+1]*2000)+','+Math.round(P[i*3+2]*2000)+','+this.c[i*4+3];let q=key.get(k);if(q===undefined)key.set(k,q=i);id[i]=q}
    for(let k=0;k<X.length;k+=3){const[a,b,c]=[X[k],X[k+1],X[k+2]],u=[0,1,2].map(i=>P[b*3+i]-P[a*3+i]),v=[0,1,2].map(i=>P[c*3+i]-P[a*3+i]),r=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const q of[a,b,c])for(let i=0;i<3;i++)N[id[q]*3+i]+=r[i]}
    const M=new Float32Array(n*3);for(let i=0;i<n;i++){const q=id[i]*3,l=Math.hypot(N[q],N[q+1],N[q+2])||1;M[i*3]=N[q]/l;M[i*3+1]=N[q+1]/l;M[i*3+2]=N[q+2]/l}
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(M,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(this.c,4));g.setAttribute('aB',new THREE.Float32BufferAttribute(this.b,4));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setIndex(X);return g}}
const ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// robe: above the hips it follows the trunk, below it is shared between the two legs
const robeSkin=(x,y,z)=>{if(y>1.12)return[1,0,1-ss(1.08,1.2,y)];if(y>.88)return[0,1,.0];const w=ss(-.11,.11,z);return y>.47?[7,10,w]:[8,11,w]};

/* clothing codes: 1 skin, 2 cloth A, 3 cloth B, 4 face, 5 checked headscarf, 0 fixed colour */
function person(o){const m=new Mesh();
  // head
  const S='#ffffff';m.col(S,4);{const n=16,r=10,i0=m.k;for(let j=0;j<=r;j++){const t=j/r*Math.PI,y=Math.cos(t),q=Math.sin(t);for(let k=0;k<=n;k++){const a=(k/n-.5)*6.28318,c=Math.cos(a),s=Math.sin(a);let X=c*q*.098,Y=1.652+y*.128,Z=s*q*.080;if(y<-.1){const f=1+y*.24;Z*=f;X*=c>0?1-.04*-y:1+y*.35}m.v(X+(c>0?.012:0),Y,Z,2,2,0,c>-.15?.5-Z/.18:1.5,(Y-1.524)/.256)}}for(let j=0;j<r;j++)for(let k=0;k<n;k++){const a=i0+j*(n+1)+k,b=a+n+1;m.x.push(a,a+1,b,a+1,b+1,b)}}
  m.col(S,1);{const i=m.v(.104,1.665,0,2),a=m.v(.137,1.622,0,2),b=m.v(.105,1.614,-.019,2),c=m.v(.105,1.614,.019,2);m.x.push(i,c,a,i,a,b,a,c,b)}if(!o.cover)for(const g of[-1,1])m.tube([[-.005,1.625,g*.083,.018,.009,2],[0,1.655,g*.090,.024,.011,2],[-.005,1.685,g*.086,.018,.009,2]],5);
  m.tube([[-.012,1.56,0,.055,.052,2],[-.012,1.50,0,.056,.055,2,1,.5],[-.012,1.43,0,.066,.075,1]],8,0);
  // hands and arms
  const slv=o.sleeve||2,arm=g=>{const U=g<0?3:5,F=g<0?4:6,z=g*.2,w=o.robe?1.18:1;m.col(o.sc||S,slv);if(o.short){m.tube([[-.004,1.470,g*.128,.042,.044,U,1,.45],[-.002,1.435,g*.166,.058,.054,U],[0,1.36,z*.95,.060,.056,U],[0,1.24,z*1.01,.062,.058,U]],7,1);m.col(S,1).tube([[0,1.25,z*1.02,.046,.043,U],[0,1.15,z*1.04,.041,.039,U,F,.5],[0,1.03,z*1.06,.039,.036,F],[.01,.91,z*1.07,.029,.026,F]],7,0)}
    else m.tube([[-.004,1.470,g*.128,.040*w,.042*w,U,1,.45],[-.002,1.437,g*.166,.053*w,.052*w,U],[0,1.36,z*.95,.056*w,.053*w,U],[0,1.15,z*1.04,.051*w,.047*w,U,F,.5],[0,1.03,z*1.06,.052*w,.047*w,F],[.005,.905,z*1.075,.047*w,.043*w,F]],7,3);
    m.col(S,1).tube([[.008,.92,z*1.07,.024,.020,F],[.014,.865,z*1.08,.035,.019,F],[.018,.80,z*1.08,.032,.017,F],[.022,.755,z*1.08,.014,.012,F]],6,2);m.tube([[.03,.875,z*1.08-g*.004,.013,.011,F],[.055,.84,z*1.08-g*.012,.011,.010,F],[.062,.81,z*1.08-g*.014,.008,.008,F]],4,3)};arm(-1);arm(1);
  // trunk and legs
  if(o.robe){const f=o.robe==='abaya'?1.16:1;m.col(o.rc||S,2);const R=[[-.008,1.502,0,.062,.064],[-.007,1.478,0,.078,.118],[-.004,1.448,0,.093,.160],[0,1.405,0,.106,.181],[.004,1.34,0,.118,.184],[.006,1.24,0,.120,.178],[.008,1.12,0,.122*f,.170*f],[.004,1.0,0,.130*f,.176*f],[0,.88,0,.136*f,.182*f],[0,.72,0,.138*f,.186*f],[0,.56,0,.142*f,.190*f],[0,.42,0,.147*f,.196*f],[0,.27,0,.153*f,.202*f],[0,o.hem||.10,0,.160*f,.210*f]];m.tube(R,14,0,robeSkin);
      if(o.robe==='thobe'){m.col('#d9d6cc',0);for(let k=0;k<4;k++)m.box(.108+k*.0035,1.44-k*.05,0,.012,.012,.012,1);m.col('#ffffff',2).tube([[-.008,1.525,0,.060,.058,1],[-.008,1.485,0,.064,.066,1]],10,0)}
      if(o.trim){m.col(o.trim,0);for(const g of[-1,1])m.tube([[.112,1.42,g*.03,.006,.012,1],[.135,1.15,g*.035,.006,.012,1],[.150*f*.9,.9,g*.04,.006,.012,0]],4,3)}
      m.col(o.under||'#2b2622',0);for(const g of[-1,1]){const T=g<0?8:11;m.tube([[0,.30,g*.092,.045,.045,T],[0,.10,g*.092,.036,.036,T]],6,0)}}
  else{m.col(S,2).tube([[-.008,1.502,0,.062,.064,1],[-.007,1.478,0,.078,.118,1],[-.004,1.448,0,.091,.158,1],[0,1.405,0,.103,.179,1],[.004,1.33,0,.114,.181,1],[.006,1.22,0,.112,.168,1],[.006,1.10,0,.112,.158,1,0,.5],[.004,.985,0,.118,.165,0]],12,2);m.col(S,3).tube([[.004,.99,0,.117,.164,0],[0,.90,0,.120,.168,0],[0,.86,0,.105,.150,0]],12,1);
      m.col(o.belt||'#2a221b',0).tube([[.004,1.005,0,.121,.168,0],[.004,.965,0,.122,.169,0]],12,0);if(o.vest){m.col(o.vest,0).tube([[-.004,1.455,0,.092,.135,1],[0,1.42,0,.108,.176,1],[.004,1.33,0,.122,.192,1],[.006,1.10,0,.122,.170,1,0,.5]],12,0);m.col('#e8ecd8',0);for(const y of[1.18,1.30])m.tube([[.004,y+.02,0,.126,.190,1],[.004,y-.02,0,.126,.188,1]],12,0)}
      m.col(S,3);for(const g of[-1,1]){const T=g<0?7:10,H=g<0?8:11;m.tube([[0,.96,g*.080,.100,.088,0],[0,.84,g*.092,.092,.084,T],[0,.68,g*.092,.080,.075,T],[.004,.50,g*.092,.066,.062,T,H,.5],[-.006,.36,g*.092,.066,.062,H],[-.004,.10,g*.092,.058,.056,H]],8,3)}}
  // feet: sandals show skin, shoes do not
  for(const g of[-1,1]){const F=g<0?9:12,z=g*.092;if(o.shoe){m.col(o.shoe,0).tube([[-.055,.035,z,.03,.035,F],[-.055,.09,z,.045,.042,F]],7,3);m.box(.045,.042,z,.20,.062,.082,F).box(.0,.075,z,.13,.05,.072,F)}else{m.col('#3a2717',0).box(.035,.014,z,.265,.028,.095,F);m.col(S,1).tube([[-.05,.025,z,.036,.032,F],[-.035,.10,z,.036,.036,F]],7,3);m.box(.055,.045,z,.175,.038,.074,F);m.col('#3a2717',0).box(.075,.062,z,.045,.02,.088,F)}}
  // what covers the head
  const ring=(R,n,a0,a1,code,c)=>{m.col(c,code);const i0=m.k;for(const r of R)for(let k=0;k<=n;k++){const t=a0+(a1-a0)*k/n,q=r[4]?Math.max(0,Math.cos(t-Math.PI)):0;m.v(r[0]+Math.cos(t)*r[2],r[1]-(r[4]||0)*(1-q)*0,Math.sin(t)*r[3],r[5]??2,r[6]??2,r[7]??0,k/n*6,r[1]*7)}for(let j=0;j<R.length-1;j++)for(let k=0;k<n;k++){const a=i0+j*(n+1)+k,b=a+n+1;m.x.push(a,a+1,b,a+1,b+1,b);m.x.push(a,b,a+1,a+1,b,b+1)}};
  const F=.98;if(o.head==='ghutra'||o.head==='shmagh'){const k=o.head==='shmagh'?5:3,c='#ffffff';ring([[-.004,1.800,.001,.001],[-.004,1.795,.050,.044],[-.002,1.772,.096,.082],[.0,1.735,.116,.099],[.004,1.70,.121,.103]],18,-Math.PI,Math.PI,k,c);ring([[.004,1.70,.121,.103],[-.004,1.64,.117,.110],[-.012,1.56,.116,.124],[-.02,1.48,.128,.150,0,2,1,.5],[-.026,1.41,.150,.185,0,1],[-.03,1.30,.158,.170,0,1]],16,F,6.28318-F,k,c);m.col('#0d0c0c',0);for(const[y,r]of[[1.752,.110],[1.730,.120]])m.tube([[0,y-.010,0,r-.006,r*.86-.006,2],[0,y,0,r+.008,r*.86+.008,2],[0,y+.010,0,r-.004,r*.86-.004,2]],14,0)}
  else if(o.head==='shayla'){const c='#ffffff',k=o.shk||3;ring([[-.006,1.802,.001,.001],[-.006,1.797,.056,.050],[-.004,1.774,.102,.088],[0,1.735,.119,.103]],18,-Math.PI,Math.PI,k,c);ring([[0,1.735,.119,.103],[-.002,1.66,.119,.108],[-.006,1.58,.110,.105],[-.004,1.52,.098,.098,0,2,1,.5]],16,.80,6.28318-.80,k,c);ring([[-.004,1.545,.098,.094,0,2,1,.3],[0,1.50,.110,.120,0,1],[.0,1.43,.126,.190,0,1],[.004,1.34,.130,.196,0,1]],16,-Math.PI,Math.PI,k,c)}
  else if(o.head==='qahfiya'){ring([[0,1.800,.001,.001],[0,1.795,.062,.054],[0,1.765,.101,.086],[0,1.715,.108,.092]],16,-Math.PI,Math.PI,0,'#f6f4ee');m.col('#17120f',0);ring([[0,1.72,.104,.0885],[-.01,1.66,.102,.0885],[-.02,1.60,.086,.078]],12,1.35,6.28318-1.35,0,'#17120f')}
  else if(o.head==='hair'||o.head==='long'){const h=o.hair||'#17120f';ring([[-.004,1.798,.001,.001],[-.004,1.793,.056,.048],[-.004,1.768,.098,.083],[.0,1.735,.110,.0925]],16,-Math.PI,Math.PI,0,h);ring([[.0,1.735,.110,.0925],[-.006,1.68,.106,.092],[-.014,1.62,.094,.086]],14,1.25,6.28318-1.25,0,h);if(o.head==='long')ring([[-.012,1.66,.108,.098],[-.03,1.52,.104,.116],[-.04,1.40,.10,.12,0,1]],12,1.9,6.28318-1.9,0,h)}
  else if(o.head==='cap'||o.head==='pcap'){const c=o.cap||'#1e3f7a';ring([[0,1.70,.112,.096],[0,1.775,o.head==='pcap'?.128:.106,o.head==='pcap'?.118:.090],[0,1.795,.05,.05],[0,1.797,.001,.001]].reverse(),16,-Math.PI,Math.PI,0,c);m.col(o.head==='pcap'?'#0c0d10':c,0).box(.138,1.715,0,.085,.012,.13,2);if(o.head==='pcap')m.col('#d9b24a',0).box(.122,1.752,0,.012,.03,.03,2);ring([[-.004,1.70,.106,.091],[-.014,1.63,.094,.086]],12,1.35,6.28318-1.35,0,'#17120f')}
  else if(o.head==='helmet'){ring([[0,1.825,.001,.001],[0,1.815,.07,.06],[0,1.775,.118,.102],[0,1.72,.130,.112],[.01,1.712,.150,.125]],16,-Math.PI,Math.PI,0,o.cap||'#f2c21a')}
  else if(o.head==='bukhnuq'){ring([[-.006,1.802,.001,.001],[-.006,1.797,.056,.050],[-.004,1.774,.102,.088],[0,1.735,.119,.103]],18,-Math.PI,Math.PI,0,'#141210');ring([[0,1.735,.119,.103],[-.002,1.66,.119,.108],[-.006,1.56,.112,.112],[0,1.48,.115,.14,0,1],[0,1.38,.135,.20,0,1],[-.01,1.18,.15,.21,0,1],[-.02,.98,.155,.205,0,0]],16,.72,6.28318-.72,0,'#141210');m.col('#e0b13c',0);for(const g of[-1,1])m.tube([[.092,1.72,g*.072,.008,.010,2],[.092,1.58,g*.082,.008,.010,2],[.105,1.40,g*.12,.008,.012,1],[.11,1.0,g*.135,.008,.012,0]],4,3)}
  if(o.bisht){m.col(o.bisht,0);const R=[[-.02,1.47,.10,.15,0,1],[-.02,1.42,.135,.222,0,1],[-.02,1.28,.155,.245,0,1],[-.02,1.05,.165,.25,0,0],[-.015,.80,.175,.25,0,0],[-.01,.5,.19,.255,0,0],[0,.2,.205,.265,0,0]];ring(R,18,.42,6.28318-.42,0,o.bisht);m.col('#d8a93a',0);for(const g of[-1,1])m.tube([[.07,1.478,g*.055,.010,.018,1],[.108,1.42,g*.088,.010,.018,1],[.128,1.28,g*.102,.010,.018,1],[.137,1.05,g*.105,.010,.016,0],[.150,.8,g*.105,.010,.014,0]],4,3)}
  return m.geo()}

export const KINDS={
  thobe:{o:{robe:'thobe',head:'ghutra',cover:1},a:['#fbfaf6','#fbfaf6','#f4efe2','#e9e4d8'],b:['#ffffff'],f:[0,1,2,3]},
  shmagh:{o:{robe:'thobe',head:'shmagh',cover:1},a:['#fbfaf6','#efe8d8','#cfc6b2','#8f8778','#4b5560'],b:['#c0202a'],f:[0,1,2,3]},
  plain:{o:{robe:'thobe',head:'qahfiya'},a:['#fbfaf6','#e6e0d2','#d5dbe0'],b:['#ffffff'],f:[0,1,2,4]},
  casual:{o:{short:1,head:'hair',shoe:'#e9e9e6'},a:['#3a5474','#7f4642','#efeee9','#2f3336','#5b7763','#b08d55','#7b93a6'],b:['#28324a','#3c3a38','#8c7a5c','#1d2026'],f:[4,5,1,0]},
  worker:{o:{head:'cap',vest:'#c9713a',shoe:'#4a3a2a',cap:'#d6b53a',sleeve:2},a:['#3a5f8c','#48617a'],b:['#2f3f56','#3c3a38'],f:[5,6,4]},
  abaya:{o:{robe:'abaya',head:'shayla',cover:1,sleeve:2,hem:.07,shoe:'#1c1a19'},a:['#131214','#17151a','#1d1a20'],b:['#121113','#1c1920','#2a2530'],f:[8,9,10]},
  abaya2:{o:{robe:'abaya',head:'shayla',cover:1,trim:'#c9a24a',hem:.07,shoe:'#3a2a24'},a:['#2b2024','#3a3f55','#5a4a52','#4b5a50'],b:['#c9b7a4','#7d8aa5','#b98f97','#d9d2c4'],f:[8,9,10]},
  lady:{o:{head:'long',shoe:'#efe9e0',sleeve:2},a:['#b0707a','#e9e2d2','#5a8488','#c2a267'],b:['#28324a','#e8e2d6','#54433a'],f:[8,9]},
  boy:{o:{robe:'thobe',head:'qahfiya'},a:['#fbfaf6'],b:['#ffffff'],f:[7]},
  girl:{o:{robe:'abaya',head:'bukhnuq',cover:1,rc:'#ffffff',trim:'#e0b13c'},a:['#2f7d5a','#9c3f6c','#3f659e','#a83238'],b:['#141210'],f:[11]},
  police:{o:{head:'pcap',cap:'#1a2747',shoe:'#0e0f12',belt:'#0e0f12',sleeve:2},a:['#8fb0d0'],b:['#1a2747'],f:[0,1]},
  bisht:{o:{robe:'thobe',head:'ghutra',cover:1,bisht:'#17120d'},a:['#fbfaf6'],b:['#ffffff'],f:[3,2]},
  diver:{o:{short:1,head:'hair'},a:['#fbfaf6'],b:['#fbfaf6'],f:[0]}};
export const SKIN=['#c49b7c','#b28566','#d0ab8e','#9f7455','#85604a','#64473a','#dbb89c'];

function faceAtlas(){const S=256,c=document.createElement('canvas');c.width=S*4;c.height=S*3;const g=c.getContext('2d');
  for(let i=0;i<12;i++){g.save();g.translate((i%4)*S,(i>>2)*S);g.beginPath();g.rect(0,0,S,S);g.clip();const X=x=>128+x*128/.09,Y=y=>S-(y-1.524)/.256*S;const fem=i>=8,kid=i===7||i===11,el=(x,y,rx,ry,col,a=0)=>{g.fillStyle=col;g.beginPath();g.ellipse(X(x),Y(y),rx*1422,ry*1000,a,0,7);g.fill()};
    const ey=1.672,ex=.034;
    for(const s of[-1,1]){el(s*ex,ey+.002,.0185,.0105,'rgba(60,30,20,.22)');el(s*ex,ey,.0145,.0072,'#f4efe8');el(s*ex,ey,.0068,.0070,i%3===1?'#4a2f1c':'#24160e');el(s*ex,ey,.0034,.0036,'#060404');el(s*(ex)+.002,ey+.0025,.0014,.0014,'#fff');g.strokeStyle='rgba(20,12,8,.9)';g.lineWidth=fem?6:4;g.beginPath();g.ellipse(X(s*ex),Y(ey),.0155*1422,.0085*1000,0,Math.PI*1.03,Math.PI*1.97);g.stroke();
      if(fem&&!kid){g.lineWidth=4;g.beginPath();g.moveTo(X(s*(ex+.013)),Y(ey+.002));g.lineTo(X(s*(ex+.021)),Y(ey+.007));g.stroke()}
      const w=i===3?'#8d8780':'#1a110b';g.strokeStyle=w;g.lineCap='round';g.lineWidth=fem?6:kid?6:11;g.beginPath();g.moveTo(X(s*.016),Y(1.690));g.quadraticCurveTo(X(s*.034),Y(1.699),X(s*.053),Y(1.688));g.stroke()}
    g.fillStyle='rgba(90,40,25,.35)';g.beginPath();g.ellipse(X(-.007),Y(1.615),6,3.6,0,0,7);g.ellipse(X(.007),Y(1.615),6,3.6,0,0,7);g.fill();
    // mouth
    g.strokeStyle='rgba(70,25,20,.75)';g.lineWidth=3;g.beginPath();g.moveTo(X(-.021),Y(1.5905));g.quadraticCurveTo(X(0),Y(1.5845),X(.021),Y(1.5905));g.stroke();g.fillStyle=fem&&!kid?'rgba(165,50,55,.75)':'rgba(140,65,55,.42)';g.beginPath();g.moveTo(X(-.021),Y(1.5905));g.quadraticCurveTo(X(-.006),Y(1.599),X(0),Y(1.5955));g.quadraticCurveTo(X(.006),Y(1.599),X(.021),Y(1.5905));g.quadraticCurveTo(X(0),Y(1.577),X(-.021),Y(1.5905));g.fill();
    if(fem||kid)for(const s of[-1,1]){const q=g.createRadialGradient(X(s*.045),Y(1.628),0,X(s*.045),Y(1.628),30);q.addColorStop(0,'rgba(200,80,70,.25)');q.addColorStop(1,'rgba(200,80,70,0)');g.fillStyle=q;g.fillRect(X(s*.045)-30,Y(1.628)-30,60,60)}
    // beards: 0 short, 1 moustache, 2 full, 3 white, 4 stubble, 5 clean, 6 moustache
    const beard=(col,top,den)=>{const r=(a=>()=>(a=(a*16807)%2147483647)/2147483647)(i*77+5);g.fillStyle=col;for(let k=0;k<den;k++){const a=(r()-.5)*2,x=a*.082,lo=1.527+Math.abs(a)*.02,hi=top+Math.pow(Math.abs(a),2.2)*(1.665-top),y=lo+(hi-lo)*r();if(Math.abs(x)<.024&&y>1.572&&y<1.602)continue;g.globalAlpha=.55;g.fillRect(X(x),Y(y),4,6)}g.globalAlpha=1},mous=(col)=>{g.fillStyle=col;g.beginPath();g.moveTo(X(-.03),Y(1.592));g.quadraticCurveTo(X(-.014),Y(1.612),X(0),Y(1.607));g.quadraticCurveTo(X(.014),Y(1.612),X(.03),Y(1.592));g.quadraticCurveTo(X(.012),Y(1.600),X(0),Y(1.598));g.quadraticCurveTo(X(-.012),Y(1.600),X(-.03),Y(1.592));g.fill()};
    if(i===0){beard('#1c120c',1.572,1500);mous('#1c120c')}if(i===1)mous('#1c120c');if(i===2){beard('#120c08',1.582,4200);mous('#120c08')}if(i===3){beard('#e6e2da',1.584,4200);mous('#e6e2da')}if(i===4)beard('rgba(30,20,14,.5)',1.575,1100);if(i===6)mous('#17100b');g.restore()}
  const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.premultiplyAlpha=true;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;return t}

const VS=`uniform highp sampler2D uBones;uniform vec3 uOrg;in vec4 aC;in vec4 aB;in vec4 iP;in vec4 iR;in vec4 iC;in vec4 iD;out vec3 wp;out vec3 vn;out vec4 vc;out vec2 vu;flat out vec4 vi;flat out vec4 vd;
 mat4x3 bone(float b){int k=int(b+.5)*3,r=int(iR.z+.5);vec4 a=texelFetch(uBones,ivec2(k,r),0),c=texelFetch(uBones,ivec2(k+1,r),0),d=texelFetch(uBones,ivec2(k+2,r),0);return mat4x3(a.x,c.x,d.x,a.y,c.y,d.y,a.z,c.z,d.z,a.w,c.w,d.w);}
 void main(){vec4 p=vec4(position,1.);mat4x3 M=bone(aB.x);if(aB.z>.001)M=M*(1.-aB.z)+bone(aB.y)*aB.z;vec3 q=M*p;vec3 n=mat3(M)*normal;q*=iP.w;q=vec3(q.x*iR.x-q.z*iR.y,q.y,q.x*iR.y+q.z*iR.x);vn=vec3(n.x*iR.x-n.z*iR.y,n.y,n.x*iR.y+n.z*iR.x);wp=q+iP.xyz+uOrg;vc=aC;vu=uv;vi=iC;vd=iD;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(wp-cameraPosition,1.);}`;
const FS=`uniform sampler2D uFace;in vec3 wp;in vec3 vn;in vec4 vc;in vec2 vu;flat in vec4 vi;flat in vec4 vd;uniform vec3 uSkin[7];
 void main(){if(uDepth>.5){oC=vec4(1.);return;}vec3 n=normalize(vn),v=normalize(uCam-wp);if(dot(n,v)<0.)n=-n;int k=int(vc.w+.5);vec3 a=lin(vc.rgb),sk=uSkin[int(vi.w+.5)];float rim=0.;
  if(k==1)a=sk;else if(k==2){a=lin(vi.rgb)*lin(vc.rgb);rim=.35;}else if(k==3){a=lin(vd.rgb);rim=.3;}else if(k==5){vec2 g=abs(fract(vu*vec2(2.2,2.6))-.5);float w=step(.22,min(g.x,g.y))+step(max(g.x,g.y),.2);a=mix(vec3(.80),lin(vd.rgb),clamp(w,0.,1.)*.82);rim=.2;}
  else if(k==4){a=sk;if(vu.x>-.01&&vu.x<1.01){float i=vd.w;vec4 f=texture(uFace,(vec2(mod(i,4.),floor(i/4.))+vec2(clamp(vu.x,.01,.99),1.-clamp(vu.y,.01,.99)))/vec2(4.,3.));a=mix(a,lin(f.rgb/max(f.a,.01)),f.a);}}
  float sh=shadowAt(wp,n);vec3 c=lit(a,wp,n,.62+.38*smoothstep(0.,1.,n.y*.5+.5),sh);if(k==1||k==4){float w=max(dot(n,uSunDir)*.5+.5,0.);c+=a*vec3(.20,.06,.03)*uSun*w*w*.25*sh;}c+=a*rim*pow(1.-max(dot(n,v),0.),3.)*ambient(n);oC=vec4(finish(fogTo(c,wp)),1.);}`;

// ------------------------------------------------------------------ animation
const A=()=>new Float32Array(NB*3+4); // euler angles per bone, then root offset x,y,z and pitch
const S=Math.sin,Cs=Math.cos,PI=Math.PI;
const set=(o,b,z,x=0,y=0)=>{o[b*3]=x;o[b*3+1]=y;o[b*3+2]=z};
/** gait: phase in radians, k 0 walk .. 1 run */
function gait(o,p,k,robe){const a=.42+.46*k,s=S(p),c=Cs(p);set(o,7,s*a+.06*k);set(o,10,-s*a+.06*k);set(o,8,-(.12+.18*k+Math.max(0,-Cs(p))*0+(.62+.85*k)*Math.pow(Math.max(0,S(p+2.2)),1.5)));set(o,11,-(.12+.18*k+(.62+.85*k)*Math.pow(Math.max(0,S(p+PI+2.2)),1.5)));set(o,9,.12*S(p+.8));set(o,12,.12*S(p+PI+.8));
  const m=.42+.42*k;set(o,3,-s*m,.10+.06*k);set(o,5,s*m,-.10-.06*k);set(o,4,.22+1.15*k+.16*Math.max(0,-s));set(o,6,.22+1.15*k+.16*Math.max(0,s));set(o,0,-.04-.12*k,0,s*.09);set(o,1,-.02-.06*k,c*.015,-s*.16);set(o,2,.05+.12*k,0,s*.07);o[43]=-.012-.03*k+Math.abs(c)*(.022+.05*k);if(robe){o[8*3+2]*=.75;o[11*3+2]*=.75}}
export const ANIM={
  idle(o,t,q){const b=S(t*1.6+q*9);set(o,0,0,S(t*.5+q*5)*.012);set(o,1,.01+b*.012);set(o,2,S(t*.7+q)*.04,0,S(t*.33+q*7)*.32);set(o,3,.05+b*.01,.10);set(o,5,.05+b*.01,-.10);set(o,4,.20);set(o,6,.20);set(o,7,.03);set(o,10,-.03);set(o,8,-.04);set(o,11,-.02)},
  walk(o,t,q,p){gait(o,p,0,1)},run(o,t,q,p){gait(o,p,1,1)},gait(o,t,q,p,k){gait(o,p,k,1)},
  talk(o,t,q){ANIM.idle(o,t,q);const g=.5+.5*S(t*2.1+q*7);set(o,5,.35+.25*g,-.12-.15*g,.2);set(o,6,1.25+.45*S(t*3.3+q));set(o,2,S(t*2.7)*.06,0,S(t*.9+q)*.2);if(S(t*.6+q*3)>.2){set(o,3,.3+.2*S(t*2.6),.15);set(o,4,1.1+.3*S(t*3.1))}},
  phone(o,t,q){ANIM.idle(o,t,q);set(o,5,.75,-.35,.3);set(o,6,2.35);set(o,2,0,-.12,S(t*.4)*.2)},
  wave(o,t,q){ANIM.idle(o,t,q);set(o,5,.3,-2.45+S(t*9)*.22);set(o,6,.55+S(t*9)*.25)},
  cheer(o,t,q){ANIM.idle(o,t,q);const b=Math.abs(S(t*5+q*6));set(o,3,2.6+b*.3,.3);set(o,5,2.6+b*.3,-.3);set(o,4,.4);set(o,6,.4);o[43]=b*.10},
  clap(o,t,q){ANIM.idle(o,t,q);const b=S(t*11+q*4)*.18;set(o,3,.95,-.25+b,-.25);set(o,5,.95,.25-b,.25);set(o,4,1.05);set(o,6,1.05)},
  ardha(o,t,q){ANIM.idle(o,t,q);const b=S(t*3.2+q*.2);set(o,0,.02+.05*b,0,.10*b);set(o,5,1.9+.35*b,-.35);set(o,6,.35+.25*b);set(o,3,.5+.15*b,.2);set(o,4,1.1);set(o,7,.12*Math.max(0,b));set(o,8,-.3*Math.max(0,b));set(o,10,.12*Math.max(0,-b));set(o,11,-.3*Math.max(0,-b));o[43]=.03*Math.abs(b);set(o,13,1.2)},
  sit(o,t,q){set(o,0,.12);set(o,1,-.02+S(t*1.4)*.01);set(o,2,0,0,S(t*.4+q)*.2);set(o,7,1.42,.10);set(o,10,1.42,-.10);set(o,8,-1.30);set(o,11,-1.30);set(o,3,.55,.12);set(o,5,.55,-.12);set(o,4,.95);set(o,6,.95);o[43]=-.42},
  drive(o,t,q,p,k){ANIM.sit(o,0,0);set(o,3,1.12+k*.25,-.05);set(o,5,1.12-k*.25,.05);set(o,4,.55);set(o,6,.55);set(o,2,0,0,k*.35)},
  floor(o,t,q){set(o,0,.10);set(o,1,.12);set(o,2,-.05+S(t*.8+q)*.05,0,S(t*.35+q*4)*.3);set(o,7,1.45,-.62);set(o,10,1.45,.62);set(o,8,-2.1);set(o,11,-2.1);set(o,3,.45,.2);set(o,5,.45,-.2);set(o,4,.8);set(o,6,.8+.3*Math.max(0,S(t*.7+q*5)));o[43]=-.80},
  swim(o,t,q,p){const s=S(p),c=Cs(p);o[45]=1.25;o[43]=-.55+.05*c;set(o,2,.75);set(o,3,1.9+s*1.25,.3);set(o,5,1.9-s*1.25,-.3);set(o,4,.35);set(o,6,.35);set(o,7,S(p*2)*.32);set(o,10,-S(p*2)*.32);set(o,8,-.2);set(o,11,-.2);set(o,0,0,s*.18)},
  tread(o,t,q){const s=S(t*2.2);o[43]=-.62+.04*S(t*1.5);o[45]=.18;set(o,3,.9,.8+.3*s);set(o,5,.9,-.8-.3*s);set(o,4,.7);set(o,6,.7);set(o,7,.45+.3*s);set(o,10,.45-.3*s);set(o,8,-.8-.3*s);set(o,11,-.8+.3*s)},
  dive(o,t,q,p){const s=S(t*3);o[45]=1.55;o[43]=-.5;set(o,2,.35);set(o,3,2.7,.2+.15*s);set(o,5,2.7,-.2-.15*s);set(o,7,s*.3);set(o,10,-s*.3);set(o,8,-.25);set(o,11,-.25)},
  punch(o,t,q,p){ANIM.idle(o,0,q);const k=S(Math.min(1,p)*PI),L=q>.5;set(o,0,-.10*k,0,(L?-1:1)*.35*k);set(o,1,-.06,0,(L?-1:1)*.55*k);set(o,L?3:5,.6+1.0*k,(L?.12:-.12)*(1-k));set(o,L?4:6,2.1-1.95*k);set(o,L?5:3,.7,L?-.1:.1);set(o,L?6:4,2.1);set(o,7,.32);set(o,8,-.25);set(o,10,-.28);set(o,11,-.2)},
  toss(o,t,q,p){ANIM.idle(o,0,q);const k=Math.min(1,p),w=k<.4?k/.4:1-(k-.4)/.6,f=k<.4?0:Math.min(1,(k-.4)/.22);set(o,1,.12*w-.22*f,0,.5*w-.35*f);set(o,5,-.7*w*(1-f)+2.2*Math.max(0,.9-f*.9)*w+1.3*f,-.4);set(o,6,1.9*(1-f)+.2);set(o,3,.8*w,.3);set(o,4,.6);set(o,7,.3);set(o,10,-.3);set(o,11,-.3)},
  aim(o,t,q){ANIM.idle(o,0,q);set(o,3,1.5,-.10);set(o,4,.05);set(o,5,1.35,-.5,.5);set(o,6,1.9);set(o,1,0,0,.45);set(o,2,0,0,-.4);set(o,7,.2);set(o,10,-.25)},
  fall(o,t,q){ // lying on the back
    o[45]=-1.50;o[43]=-.83;set(o,0,0);set(o,1,0);set(o,2,.12+S(t*2)*.05,0,S(t*1.3)*.3);set(o,3,.2,1.1);set(o,5,.2,-1.1);set(o,4,.5);set(o,6,.5);set(o,7,.25,.15);set(o,10,.5,-.15);set(o,8,-.5);set(o,11,-1.0)},
  tumble(o,t,q,p){o[45]=-p;o[43]=-.35;set(o,3,2,1);set(o,5,1,-1.2);set(o,7,.9);set(o,8,-1.1);set(o,10,.2);set(o,11,-.7);set(o,4,.6);set(o,6,.8)},
  air(o,t,q){set(o,0,-.05);set(o,2,.1);set(o,3,.5,.75);set(o,5,.5,-.75);set(o,4,.5);set(o,6,.5);set(o,7,.55);set(o,8,-.85);set(o,10,-.05);set(o,11,-.55)},
  climb(o,t,q,p){const s=S(p*PI);set(o,3,2.6-p*1.6,.05);set(o,5,2.6-p*1.6,-.05);set(o,4,.5+s);set(o,6,.5+s);set(o,7,.4+s*1.0);set(o,8,-.6-s*1.1);set(o,10,.1);set(o,11,-.4);set(o,0,-.15*s)},
  carry(o,t,q,p,k){if(k>.02)gait(o,p,Math.min(.4,k),1);else ANIM.idle(o,t,q);set(o,3,.95,-.02);set(o,5,.95,.02);set(o,4,.75);set(o,6,.75)},
  offer(o,t,q){ANIM.idle(o,t,q);set(o,5,1.05,-.02);set(o,6,.55);set(o,1,-.12);set(o,2,-.05)},
  hands(o,t,q){ANIM.idle(o,0,q);set(o,3,2.7,.45);set(o,5,2.7,-.45);set(o,4,.7);set(o,6,.7)},
  work(o,t,q){ANIM.idle(o,t,q);const s=S(t*3.4+q*6);set(o,0,-.22);set(o,1,-.18+.06*s);set(o,3,.75+.25*s,.05,-.2);set(o,5,.65+.25*s,-.15,.2);set(o,4,.7);set(o,6,.9);set(o,2,-.1)},
  scold(o,t,q){ANIM.idle(o,t,q);const s=S(t*8);set(o,5,1.35+.18*s,-.18);set(o,6,.85+.3*s);set(o,3,.2,.55);set(o,4,1.7);set(o,1,-.08);set(o,2,-.05+.05*s)}
};
const M=new Float32Array(NB*12),tmp=new Float32Array(12);
/** turns angles into 3x4 bone matrices, written at row r of the bone texture */
function solve(o,out,off){for(let b=0;b<NB;b++){const x=o[b*3],y=o[b*3+1],z=o[b*3+2],cx=Cs(x),sx=S(x),cy=Cs(y),sy=S(y),cz=Cs(z),sz=S(z);
    // R = Ry * Rx * Rz
    const r00=cy*cz+sy*sx*sz,r01=-cy*sz+sy*sx*cz,r02=sy*cx,r10=cx*sz,r11=cx*cz,r12=-sx,r20=-sy*cz+cy*sx*sz,r21=sy*sz+cy*sx*cz,r22=cy*cx,[px,py,pz]=PIV[b];const tx=px-(r00*px+r01*py+r02*pz),ty=py-(r10*px+r11*py+r12*pz),tz=pz-(r20*px+r21*py+r22*pz),k=b*12;
    if(PAR[b]<0){ // root: extra pitch about the hip and an offset
      const a=o[45],c=Cs(-a),s=S(-a),Y=.95;const Rx=[c,-s,0,s*Y],Ry=[s,c,0,Y-c*Y];const L=[[r00,r01,r02,tx],[r10,r11,r12,ty],[r20,r21,r22,tz]];for(let i=0;i<4;i++){M[k+i]=Rx[0]*L[0][i]+Rx[1]*L[1][i]+(i===3?Rx[3]+o[42]:0);M[k+4+i]=Ry[0]*L[0][i]+Ry[1]*L[1][i]+(i===3?Ry[3]+o[43]:0);M[k+8+i]=L[2][i]+(i===3?o[44]:0)}}
    else{const p=PAR[b]*12;for(let i=0;i<3;i++){const a=M[p+i*4],q=M[p+i*4+1],c=M[p+i*4+2],d=M[p+i*4+3];M[k+i*4]=a*r00+q*r10+c*r20;M[k+i*4+1]=a*r01+q*r11+c*r21;M[k+i*4+2]=a*r02+q*r12+c*r22;M[k+i*4+3]=a*tx+q*ty+c*tz+d}}}
  out.set(M,off)}

const pickN=(a,r)=>a[Math.floor(r*a.length)%a.length],cl=new THREE.Color(),rgb=h=>{cl.setStyle(h,THREE.LinearSRGBColorSpace);return[cl.r,cl.g,cl.b]};
/** what one person looks like, from a random number 0..1 */
export function looks(kind,r,o={}){const K=KINDS[kind],q=(r*7.13)%1,w=(r*3.71)%1,s=(r*11.9)%1;const wk=kind==='worker';return{kind,seed:r,a:rgb(o.a||pickN(K.a,r)),b:rgb(o.b||pickN(K.b,q)),skin:o.skin??(wk?3+Math.floor(s*3):Math.floor(s*4)),face:o.face??pickN(K.f,w),scale:o.scale??(kind==='boy'?.68+q*.12:kind==='girl'?.62+q*.12:kind.startsWith('abaya')||kind==='lady'?.93+q*.05:.97+q*.07)}}

export class Crowd{
  constructor(scene,cap=80,fleet){this.cap=cap;this.fleet=fleet;this.org={value:new THREE.Vector3()};this.data=new Float32Array(NB*3*4*cap);this.tex=new THREE.DataTexture(this.data,NB*3,cap,THREE.RGBAFormat,THREE.FloatType);this.tex.needsUpdate=true;const face=faceAtlas();
    this.m=mat({vs:VS,fs:FS,side:THREE.DoubleSide,uniforms:{uBones:{value:this.tex},uFace:{value:face},uOrg:this.org,uSkin:{value:SKIN.map(c=>{const q=rgb(c);return new THREE.Color(...q.map(v=>v*v*(v*.305+.695)))})}}});this.P={};this.scene=scene;this.pose=A();this.pose2=A();this.n=0}
  pool(k){let p=this.P[k];if(p)return p;const g=person(KINDS[k].o),b=new THREE.InstancedInterleavedBuffer(new Float32Array(this.cap*16),16);b.setUsage(THREE.DynamicDrawUsage);['iP','iR','iC','iD'].forEach((n,i)=>g.setAttribute(n,new THREE.InterleavedBufferAttribute(b,4,i*4)));g.instanceCount=0;const q=new THREE.Mesh(g,this.m);q.frustumCulled=false;q.renderOrder=10;q.layers.enable(1);this.scene.add(q);return this.P[k]={g,b,q,n:0}}
  begin(x,z){this.org.value.set(Math.round(x/64)*64,0,Math.round(z/64)*64);this.n=0;for(const k in this.P)this.P[k].n=0}
  /** p: {look,x,y,z,h, anim,t,ph,k, blend:{anim,...}, w}; returns the row used */
  add(p,time){if(this.n>=this.cap)return-1;const L=p.look,P=this.pool(L.kind),r=this.n++,o=this.pose;o.fill(0);(ANIM[p.anim]||ANIM.idle)(o,p.t??time,L.seed,p.ph||0,p.k||0);
    if(p.from&&p.w<1){const q=this.pose2;q.fill(0);(ANIM[p.from]||ANIM.idle)(q,p.t??time,L.seed,p.ph||0,p.k||0);const w=p.w*p.w*(3-2*p.w);for(let i=0;i<46;i++)o[i]=q[i]+(o[i]-q[i])*w}
    if(p.look2!==undefined){o[2*3+1]+=p.look2}solve(o,this.data,r*NB*12);
    const g=this.org.value,i=P.n++*16,D=P.b.array;D[i]=p.x-g.x;D[i+1]=p.y;D[i+2]=p.z-g.z;D[i+3]=L.scale;D[i+4]=Cs(p.h);D[i+5]=S(p.h);D[i+6]=r;D[i+7]=L.seed;D[i+8]=L.a[0];D[i+9]=L.a[1];D[i+10]=L.a[2];D[i+11]=L.skin;D[i+12]=L.b[0];D[i+13]=L.b[1];D[i+14]=L.b[2];D[i+15]=L.face;
    if(this.fleet&&p.shadow!==0)this.fleet.shadow(p.x,p.gy??p.y,p.z,.34,.30,p.h,.42);return r}
  /** world position and direction of the right hand of the row returned by add */
  hand(r,p,out){const k=r*NB*12+13*12,D=this.data,x=(D[k]*.02+D[k+1]*.80+D[k+2]*.215+D[k+3])*p.look.scale,y=(D[k+4]*.02+D[k+5]*.80+D[k+6]*.215+D[k+7])*p.look.scale,z=(D[k+8]*.02+D[k+9]*.80+D[k+10]*.215+D[k+11])*p.look.scale,c=Cs(p.h),s=S(p.h);out.set(p.x+x*c-z*s,p.y+y,p.z+x*s+z*c);return out}
  end(){for(const k in this.P){const p=this.P[k];p.g.instanceCount=p.n;p.q.visible=p.n>0;if(p.n){p.b.clearUpdateRanges();p.b.addUpdateRange(0,p.n*16);p.b.needsUpdate=true}}this.tex.needsUpdate=true}
}
