// Builder for coloured solid objects (street furniture, cars, boats…) and the material that draws them.
import*as THREE from'../vendor/three.module.min.js';
import{mat}from'./shaders.js';
// material codes: 0 matte, 1 body paint (takes the instance colour), 2 dark glass, 3 lit at night, 4 always lit, 5 metal, 6 picture from the atlas,
// 7/8/9 red/amber/green signal lens, 10 head lamp, 11 tail lamp, 12 beacon red, 13 beacon blue, 14 plate, 15 indicator left, 16 indicator right, 17 second paint colour
const srgb=c=>{const q=new THREE.Color(c);return[q.r,q.g,q.b].map(v=>Math.pow(v,1))};
export class Shape{
  constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.x=[];this.k=0;this.m=new THREE.Matrix4();this.v=new THREE.Vector3();this.w=new THREE.Vector3()}
  at(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){this.m.compose(this.v.set(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),this.w.set(s,s,s));this.m3=new THREE.Matrix3().setFromMatrix4(this.m);return this}
  col(c,code=0){this.cc=[...srgb(c),code];return this}
  vert(x,y,z,nx,ny,nz,u=0,v=0){const a=this.v.set(x,y,z).applyMatrix4(this.m);this.p.push(a.x,a.y,a.z);const b=this.w.set(nx,ny,nz);if(this.m3)b.applyMatrix3(this.m3);b.normalize();this.n.push(b.x,b.y,b.z);this.c.push(...this.cc);this.u.push(u,v);return this.k++}
  tri(a,b,c){this.x.push(a,b,c)}quad(a,b,c,d){this.x.push(a,b,c,a,c,d)}
  face(P,uv){ // flat polygon, counter-clockwise from outside
    const[a,b,c]=P,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],i=this.k;P.forEach((q,k)=>this.vert(...q,...n,...(uv?uv[k]:[0,0])));for(let k=1;k<P.length-1;k++)this.tri(i,i+k,i+k+1);return this}
  box(cx,cy,cz,sx,sy,sz,o={}){const x=sx/2,y=sy/2,z=sz/2,t=o.taper??1,X=x*t,Z=z*(o.taperZ??t),sh=o.shift||0,F=[[[-x,-y,z],[x,-y,z],[X+sh,y,Z],[-X+sh,y,Z]],[[x,-y,-z],[-x,-y,-z],[-X+sh,y,-Z],[X+sh,y,-Z]],[[x,-y,z],[x,-y,-z],[X+sh,y,-Z],[X+sh,y,Z]],[[-x,-y,-z],[-x,-y,z],[-X+sh,y,Z],[-X+sh,y,-Z]],[[-X+sh,y,Z],[X+sh,y,Z],[X+sh,y,-Z],[-X+sh,y,-Z]],[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]]];
    F.forEach((f,k)=>{if(o.skip&&o.skip.includes(k))return;this.face(f.map(p=>[p[0]+cx,p[1]+cy,p[2]+cz]),[[0,0],[1,0],[1,1],[0,1]])});return this}
  cyl(cx,y0,cz,h,r0,r1,n=8,cap=true){const i=this.k;for(let k=0;k<=n;k++){const a=k/n*6.28318,c=Math.cos(a),s=Math.sin(a);this.vert(cx+c*r0,y0,cz+s*r0,c,(r0-r1)/h,s,k/n,0);this.vert(cx+c*r1,y0+h,cz+s*r1,c,(r0-r1)/h,s,k/n,1)}for(let k=0;k<n;k++){const a=i+k*2;this.quad(a,a+1,a+3,a+2)}if(cap&&r1>.001){const c=this.vert(cx,y0+h,cz,0,1,0,.5,.5);for(let k=0;k<=n;k++){const a=k/n*6.28318;this.vert(cx+Math.cos(a)*r1,y0+h,cz+Math.sin(a)*r1,0,1,0,.5+.5*Math.cos(a),.5+.5*Math.sin(a))}for(let k=0;k<n;k++)this.tri(c,c+k+2,c+k+1)}return this}
  tube(P,r,n=6){const i=this.k,m=P.length;for(let j=0;j<m;j++){const a=P[Math.max(0,j-1)],b=P[Math.min(m-1,j+1)],d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),e=Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),s=new THREE.Vector3().crossVectors(e,d).normalize(),t=new THREE.Vector3().crossVectors(d,s),R=Array.isArray(r)?r[j]:r;for(let k=0;k<=n;k++){const q=k/n*6.28318,c=Math.cos(q),w=Math.sin(q),x=s.x*c+t.x*w,y=s.y*c+t.y*w,z=s.z*c+t.z*w;this.vert(P[j][0]+x*R,P[j][1]+y*R,P[j][2]+z*R,x,y,z,k/n,j/m)}}for(let j=0;j<m-1;j++)for(let k=0;k<n;k++){const a=i+j*(n+1)+k,b=a+n+1;this.quad(a,a+1,b+1,b)}return this}
  sphere(cx,cy,cz,rx,ry=rx,rz=rx,n=10,m=7,y0=-1,y1=1){const i=this.k;for(let j=0;j<=m;j++){const t=y0+(y1-y0)*j/m,ph=Math.asin(Math.max(-1,Math.min(1,t))),r=Math.cos(ph),y=Math.sin(ph);for(let k=0;k<=n;k++){const a=k/n*6.28318,x=Math.cos(a)*r,z=Math.sin(a)*r;this.vert(cx+x*rx,cy+y*ry,cz+z*rz,x/rx,y/ry,z/rz,k/n,j/m)}}for(let j=0;j<m;j++)for(let k=0;k<n;k++){const a=i+j*(n+1)+k,b=a+n+1;this.quad(a,b,b+1,a+1)}return this}
  geo(inst){const g=inst?new THREE.InstancedBufferGeometry():new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(this.c,4));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setIndex(this.x);return g}
}
export const OBJ_VS=`in vec4 aC;
#ifdef INST
in vec4 iP;in vec4 iR;in vec4 iC;uniform vec3 uOrg;
#endif
out vec3 wp;out vec3 vn;out vec4 vc;out vec2 vu;flat out vec4 vi;flat out vec4 vb;flat out float vsd;
void main(){vc=aC;vu=uv;
#ifdef INST
 vec3 p=position*iP.w;p=vec3(p.x*iR.x-p.z*iR.y,p.y,p.x*iR.y+p.z*iR.x)+iP.xyz;vn=vec3(normal.x*iR.x-normal.z*iR.y,normal.y,normal.x*iR.y+normal.z*iR.x);wp=p+uOrg;vi=iC;vsd=iR.z;vb=vec4(iR.w,0.,0.,0.);gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(wp-cameraPosition,1.);
#else
 vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vn=mat3(modelMatrix)*normal;vi=vec4(1.);vb=vec4(0.);vsd=0.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#endif
}`;
export const OBJ_FS=`uniform sampler2D uAds;in vec3 wp;in vec3 vn;in vec4 vc;in vec2 vu;flat in vec4 vi;flat in vec4 vb;flat in float vsd;
void main(){if(uDepth>.5){oC=vec4(1.);return;}vec3 n=normalize(vn),v=uCam-wp;float d=length(v);v/=d;int k=int(vc.w+.5);vec3 a=lin(vc.rgb);float sh=shadowAt(wp,n);float gl=0.,em=0.;vec3 ec=a;
 if(k==1)a=vi.rgb;else if(k==6){float i=floor(vsd*6.);a=lin(texture(uAds,vec2(vu.x,(i+1.-vu.y)/6.)).rgb);em=uNight*.9;ec=a;}
 vec3 c=lit(a,wp,n,.9,sh);
 if(k==1||k==17){gl=.055;}else if(k==2)gl=.10;else if(k==5)gl=.45;
 if(gl>0.){vec3 r=reflect(-v,n);float f=gl+(1.-gl)*pow(1.-max(dot(n,v),0.),5.);vec3 e=skyBase(vec3(r.x,abs(r.y)+.02,r.z));if(r.y<0.)e=uGnd*.8;e+=uSun*pow(max(dot(r,uSunDir),0.),k==5?60.:260.)*(k==5?1.2:3.)*sh;c=c*(1.-f*.6)+e*f;}
 if(k==3){em=uNight*2.2+.05;}else if(k==4)em=1.6;else if(k==7){em=vb.x<.5?3.:.0;ec=vec3(1.,.06,.03);}else if(k==8){em=abs(vb.x-1.)<.5?3.:0.;ec=vec3(1.,.55,.05);}else if(k==9){em=vb.x>1.5?3.:0.;ec=vec3(.05,1.,.35);}
 c+=ec*em;oC=vec4(finish(fogTo(c,wp)),1.);}`;
export function objMaterial(inst,un={},side){return mat({vs:OBJ_VS,fs:OBJ_FS,defines:inst?{INST:1}:{},uniforms:{uAds:{value:null},uOrg:{value:new THREE.Vector3()},...un},side})}
/** a set of instances of one shape */
export class Pool{
  constructor(scene,geo,material,cap,o={}){this.cap=cap;this.b=new THREE.InstancedInterleavedBuffer(new Float32Array(cap*12),12);this.b.setUsage(THREE.DynamicDrawUsage);this.g=geo;['iP','iR','iC'].forEach((n,k)=>geo.setAttribute(n,new THREE.InterleavedBufferAttribute(this.b,4,k*4)));geo.instanceCount=0;this.m=new THREE.Mesh(geo,material);this.m.frustumCulled=false;this.m.renderOrder=o.order??12;if(o.cast!==0)this.m.layers.enable(1);if(o.cast===3)this.m.layers.enable(2);scene.add(this.m);this.n=0}
  begin(){this.n=0}
  add(x,y,z,s,h,seed=0,state=0,r=1,g=1,b=1,w=0){if(this.n>=this.cap)return-1;const o=this.n*12,A=this.b.array;A[o]=x;A[o+1]=y;A[o+2]=z;A[o+3]=s;A[o+4]=Math.cos(h);A[o+5]=Math.sin(h);A[o+6]=seed;A[o+7]=state;A[o+8]=r;A[o+9]=g;A[o+10]=b;A[o+11]=w;return this.n++}
  end(){this.g.instanceCount=this.n;this.m.visible=this.n>0;if(this.n){this.b.clearUpdateRanges();this.b.addUpdateRange(0,this.n*12);this.b.needsUpdate=true}}
}
