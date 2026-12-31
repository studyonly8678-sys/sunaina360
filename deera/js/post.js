// The camera's eye: high-range picture, soft corner shadows, glow of bright things, sun rays, exposure that adapts, film curve, sharpening.
import*as THREE from'../vendor/three.module.min.js';
import{common as C}from'./shaders.js';
const VS='out vec2 uvO;void main(){uvO=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const HEAD='precision highp float;precision highp sampler2D;\n#define uv uvO\nin vec2 uvO;out vec4 oC;\n';
const mk=(fs,uniforms,defines={})=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS,fragmentShader:HEAD+fs,uniforms,defines,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});
const U=v=>({value:v});
const DEPTH=`uniform sampler2D tD;uniform vec4 uP;float Z(vec2 q){float d=textureLod(tD,q,0.).r;return uP.z*uP.w/(uP.w-d*(uP.w-uP.z));}vec3 V(vec2 q){vec2 f=vec2(textureSize(tD,0));q=(floor(q*f)+.5)/f;float z=Z(q);return vec3((q*2.-1.)*uP.xy*z,z);}\n`;
export class Post{
  constructor(R,Q){this.R=R;this.Q=Q;const x=R.extensions;this.on=Q.post>0&&!!(x.has('EXT_color_buffer_float')||x.has('EXT_color_buffer_half_float'));C.uHdr.value=this.on?1:0;this.k=1;if(!this.on)return;
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));this.q=new THREE.Mesh(g);this.q.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(this.q);this.cam=new THREE.Camera();
    const cl=THREE.LinearFilter,nr=THREE.NearestFilter;this.rt=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w),Math.max(1,h),{type:o.type||THREE.HalfFloatType,format:o.format||THREE.RGBAFormat,minFilter:o.near?nr:cl,magFilter:o.near?nr:cl,depthBuffer:!!o.depth,samples:o.samples||0,depthTexture:o.depth||null,generateMipmaps:false,colorSpace:THREE.NoColorSpace});
    this.expo=[this.rt(1,1),this.rt(1,1)];this.f=0;this.first=true;
    this.ao=mk(DEPTH+`uniform vec2 uR;const int N=NS;
     void main(){float z=Z(uv);if(z>170.){oC=vec4(1.,1.,1.,1.);return;}vec3 p=V(uv);vec2 e=1./uR;vec3 r=V(uv+vec2(e.x,0.)),l=V(uv-vec2(e.x,0.)),t=V(uv+vec2(0.,e.y)),b=V(uv-vec2(0.,e.y));
      vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b;vec3 n=normalize(cross(dy,dx));
      float cl=smoothstep(1.2,8.,z),R=mix(mix(.22,.80,cl),2.6,smoothstep(8.,60.,z)),rs=min(R/(z*uP.y)*.5,.20),R2=R*R;float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;float s=0.;
      for(int i=0;i<N;i++){float a=(float(i)+.5)/float(N),g=a*6.2832*float(TURNS)+ph;vec2 q=uv+vec2(cos(g)*uP.y/uP.x,sin(g))*rs*a;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec3 v=V(q)-p;float vv=dot(v,v),vn=dot(v,n)-.012*z*.12-.004;float f=max(R2-vv,0.);s+=f*f*f*max(vn/(vv+.012),0.);}
      float A=max(0.,1.-s*5.2*R/(R2*R2*R2*float(N)));A=mix(A,1.,max(smoothstep(110.,170.,z),.34*(1.-cl)));oC=vec4(A,z/170.,0.,1.);}`,{tD:U(null),uP:U(new THREE.Vector4()),uR:U(new THREE.Vector2())},{NS:Q.post>1?14:8,TURNS:Q.post>1?5:3});
    this.blur=mk(`uniform sampler2D tA;uniform vec2 uE;void main(){vec4 c=textureLod(tA,uv,0.);float w=1.,s=c.r,z=c.g*170.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=textureLod(tA,uv+uE*float(i),0.).rg;float k=exp(-abs(q.g*170.-z)*(6./(.4+z*.10)))*(1.-abs(float(i))*.18);s+=q.r*k;w+=k;}oC=vec4(s/w,c.g,0.,1.);}`,{tA:U(null),uE:U(new THREE.Vector2())});
    this.down=mk(`uniform sampler2D tC;uniform vec2 uE;uniform float uF;vec3 T(float x,float y){return min(textureLod(tC,uv+uE*vec2(x,y),0.).rgb,vec3(48.));}float k(vec3 c){return 1./(1.+max(c.r,max(c.g,c.b)));}
     void main(){vec3 a=T(-1.,-1.),b=T(1.,-1.),c=T(-1.,1.),d=T(1.,1.),e=T(0.,0.),f=T(-2.,0.),g=T(2.,0.),h=T(0.,-2.),i=T(0.,2.),j=T(-2.,-2.),l=T(2.,-2.),m=T(-2.,2.),n=T(2.,2.);
      vec3 q0=(a+b+c+d)*.25,q1=(j+h+f+e)*.25,q2=(h+l+e+g)*.25,q3=(f+e+m+i)*.25,q4=(e+g+i+n)*.25;
      if(uF>.5){float w0=k(q0)*.5,w1=k(q1)*.125,w2=k(q2)*.125,w3=k(q3)*.125,w4=k(q4)*.125;vec3 o=(q0*w0+q1*w1+q2*w2+q3*w3+q4*w4)/(w0+w1+w2+w3+w4);oC=vec4(o,1.);}
      else oC=vec4(q0*.5+(q1+q2+q3+q4)*.125,1.);}`,{tC:U(null),uE:U(new THREE.Vector2()),uF:U(0)});
    this.up=mk(`uniform sampler2D tC,tL;uniform vec2 uE;uniform float uK;void main(){vec3 s=textureLod(tC,uv,0.).rgb*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708;vec2 d=vec2(cos(a),sin(a));s+=textureLod(tC,uv+uE*d,0.).rgb*2.;s+=textureLod(tC,uv+uE*vec2(d.x-d.y,d.x+d.y),0.).rgb;}oC=vec4(textureLod(tL,uv,0.).rgb+s/16.*uK,1.);}`,{tC:U(null),tL:U(null),uE:U(new THREE.Vector2()),uK:U(1)});
    this.meter=mk(`uniform sampler2D tC,tP;uniform float uK,uN;void main(){float s=0.,w=0.;for(int y=0;y<6;y++)for(int x=0;x<8;x++){vec2 q=(vec2(float(x),float(y))+.5)/vec2(8.,6.);float g=1.-.55*length(q-.5)*1.4;vec3 c=textureLod(tC,q,0.).rgb;s+=log(max(dot(c,vec3(.2126,.7152,.0722)),.003))*g;w+=g;}float l=exp(s/w);float t=clamp(pow(.34/max(l,.01),.42),mix(.72,.8,uN),mix(1.75,1.45,uN));float p=textureLod(tP,vec2(.5),0.).r;oC=vec4(uK>.999?t:mix(p,t,uK),l,0.,1.);}`,{tC:U(null),tP:U(null),uK:U(1),uN:C.uNight});
    this.rays=mk(DEPTH+`uniform vec2 uS;uniform sampler2D tC;void main(){vec2 d=(uS-uv);float l=length(d);d*=min(1.,.55/max(l,.01))/20.;vec2 q=uv+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 s=vec3(0.);float w=1.,t=0.;for(int i=0;i<20;i++){float sky=step(.999995,textureLod(tD,q,0.).r);vec3 c=min(textureLod(tC,q,0.).rgb,vec3(5.));s+=c*sky*w;t+=w;w*=.93;q+=d;}oC=vec4(s/t*exp(-l*2.4),1.);}`,{tD:U(null),uP:U(new THREE.Vector4()),uS:U(new THREE.Vector2()),tC:U(null)});
    this.out=mk(`uniform sampler2D tC,tB,tA,tE,tR;uniform vec2 uT;uniform vec4 uG;uniform float uTime,uAO,uRay,uSat,uCon,uWarm,uVig,uUp,uFade;
     vec3 cv(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 iv(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.002);}
     vec3 px(vec2 q){return cv(max(textureLod(tC,q,0.).rgb,vec3(0.)));}
     vec3 cubic(vec2 q){vec2 p=q/uT,f=fract(p-.5),i=p-f;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,o=w2/w;vec2 a=(i-1.)*uT,b=(i+o)*uT,c=(i+2.)*uT;vec3 s=px(vec2(b.x,b.y))*w.x*w.y+px(vec2(a.x,b.y))*w0.x*w.y+px(vec2(c.x,b.y))*w3.x*w.y+px(vec2(b.x,a.y))*w.x*w0.y+px(vec2(b.x,c.y))*w.x*w3.y;float n=w.x*w.y+w0.x*w.y+w3.x*w.y+w.x*w0.y+w.x*w3.y;return max(s/n,vec3(0.));}
     float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
     vec3 film(vec3 x){x*=.92;vec3 a=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return clamp(a,0.,1.);}
     void main(){vec3 e=uUp>.5?cubic(uv):px(uv);vec3 a=px(uv+vec2(uT.x,0.)),b=px(uv-vec2(uT.x,0.)),c=px(uv+vec2(0.,uT.y)),d=px(uv-vec2(0.,uT.y));vec3 mn=min(e,min(min(a,b),min(c,d))),mx=max(e,max(max(a,b),max(c,d)));
      vec3 am=sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(.02)),0.,1.));vec3 w=-am*uG.x;e=clamp((e+(a+b+c+d)*w)/(1.+4.*w),mn*.92,min(mx*1.08,vec3(.997)));
      vec3 h=iv(e);float ao=textureLod(tA,uv,0.).r;float L=dot(h,vec3(.25,.6,.15));ao=mix(1.,ao,uAO*(1.-.45*smoothstep(.5,2.2,L)));h*=mix(vec3(ao),vec3(1.),.10*(1.-ao)*vec3(1.25,1.,.75));
      h+=textureLod(tB,uv,0.).rgb*uG.y+textureLod(tR,uv,0.).rgb*uRay;h*=textureLod(tE,vec2(.5),0.).r;
      vec2 q=uv-.5;h*=1.-uVig*dot(q,q)*1.5;h*=vec3(1.+uWarm*.06,1.,1.-uWarm*.07);
      vec3 o=film(h);float g=dot(o,vec3(.2126,.7152,.0722));o=mix(vec3(g),o,uSat);o=pow(max(o,0.),vec3(1./2.2));o=mix(o,o*o*(3.-2.*o),uCon);
      o+=(hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)*(uG.z*(1.-.6*g)+1./255.);oC=vec4(o*uFade,1.);}`,
      {tC:U(null),tB:U(null),tA:U(null),tE:U(null),tR:U(null),uT:U(new THREE.Vector2()),uG:U(new THREE.Vector4(.12,.016,.010,0)),uTime:C.uTime,uAO:U(1),uRay:U(0),uSat:U(1.06),uCon:U(.16),uWarm:U(0),uVig:U(.42),uUp:U(0),uFade:U(1)});
    const wt=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);wt.needsUpdate=true;this.white=wt;const bt=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);bt.needsUpdate=true;this.black=bt}
  /** w,h: size of the drawing buffer; k: share of it that the scene is drawn at */
  size(w,h,k=this.k){if(!this.on)return;const W=Math.round(w*k),H=Math.round(h*k);this.w=w;this.h=h;this.k=k;if(this.W===W&&this.H===H)return;this.W=W;this.H=H;for(const t of this.all||[])t.dispose();
    const d=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);d.minFilter=d.magFilter=THREE.NearestFilter;this.main=this.rt(W,H,{depth:d,samples:this.Q.msaa||0});const a=this.Q.post>1?.5:.5;this.a0=this.rt(Math.round(W*a),Math.round(H*a),{type:THREE.HalfFloatType,format:THREE.RGBAFormat});this.a1=this.rt(Math.round(W*a),Math.round(H*a),{type:THREE.HalfFloatType,format:THREE.RGBAFormat});
    this.b=[];this.u=[];let x=W>>1,y=H>>1;for(let i=0;i<6&&Math.min(x,y)>5;i++){this.b.push(this.rt(x,y));this.u.push(this.rt(x,y));x>>=1;y>>=1}this.r0=this.rt(W>>2,H>>2);this.all=[this.main,this.a0,this.a1,...this.b,...this.u,this.r0]}
  pass(m,t){this.q.material=m;this.R.setRenderTarget(t);this.R.render(this.sc,this.cam)}
  /** renders the scene; then everything the eye does */
  render(scene,cam,dt=1/60){this.open();this.draw(scene,cam);this.close(cam,dt)}
  /** start a picture made of several drawings on top of each other */
  open(){const R=this.R;this.ac=R.autoClear;R.setRenderTarget(this.on?this.main:null);R.autoClear=false;R.clear(true,true,false);this.calls=this.tris=0}
  draw(scene,cam){const R=this.R;R.render(scene,cam);this.calls+=R.info.render.calls;this.tris+=R.info.render.triangles}
  /** limit drawing to a part of the picture (0..1 from the lower left) or to all of it */
  clip(r){const R=this.R;if(this.on){const m=this.main;m.scissorTest=!!r;if(r)m.scissor.set(Math.floor(r[0]*m.width),Math.floor(r[1]*m.height),Math.ceil((r[2]-r[0])*m.width)+1,Math.ceil((r[3]-r[1])*m.height)+1);else m.scissor.set(0,0,m.width,m.height);R.setRenderTarget(m)}else{const s=R.getSize(this.sv||(this.sv=new THREE.Vector2()));R.setScissorTest(!!r);if(r)R.setScissor(Math.floor(r[0]*s.x),Math.floor(r[1]*s.y),Math.ceil((r[2]-r[0])*s.x)+1,Math.ceil((r[3]-r[1])*s.y)+1);R.setRenderTarget(null)}}
  /** forget distances: what is drawn next covers what is there */
  over(){const R=this.R;R.setRenderTarget(this.on?this.main:null);R.clear(false,true,false)}
  close(cam,dt=1/60){const R=this.R,ac=this.ac;if(!this.on){R.autoClear=ac;return}
    const D=this.main.depthTexture,p=cam.projectionMatrix.elements,P=[1/p[0],1/p[5],cam.near,cam.far];
    this.ao.uniforms.tD.value=D;this.ao.uniforms.uP.value.set(...P);this.ao.uniforms.uR.value.set(this.a0.width,this.a0.height);this.pass(this.ao,this.a0);
    const B=this.blur.uniforms;B.tA.value=this.a0.texture;B.uE.value.set(1.4/this.a0.width,0);this.pass(this.blur,this.a1);B.tA.value=this.a1.texture;B.uE.value.set(0,1.4/this.a0.height);this.pass(this.blur,this.a0);
    const dn=this.down.uniforms;let src=this.main;this.b.forEach((t,i)=>{dn.tC.value=src.texture;dn.uE.value.set(1/src.width,1/src.height);dn.uF.value=i?0:1;this.pass(this.down,t);src=t});
    const last=this.b[this.b.length-1],M=this.meter.uniforms;this.f^=1;M.tC.value=last.texture;M.tP.value=this.expo[this.f^1].texture;M.uK.value=this.first?1:1-Math.exp(-dt*1.6);this.first=false;this.pass(this.meter,this.expo[this.f]);
    const u=this.up.uniforms;let low=last;for(let i=this.b.length-2;i>=0;i--){u.tC.value=low.texture;u.tL.value=this.b[i].texture;u.uE.value.set(1/low.width,1/low.height);u.uK.value=i>2?1.15:.95;this.pass(this.up,this.u[i]);low=this.u[i]}
    const O=this.out.uniforms,s=C.uSunDir.value;this.v=(this.v||new THREE.Vector3()).copy(s).multiplyScalar(1000).add(cam.position).project(cam);const vis=this.Q.post>1&&this.v.z<1&&Math.max(Math.abs(this.v.x),Math.abs(this.v.y))<1.5&&s.y>-.02&&C.uNight.value<.9,k=vis?Math.max(0,1-Math.max(0,s.y-.12)*2.6)*(1.5-Math.max(1,Math.abs(this.v.x),Math.abs(this.v.y)))*2:0;
    if(k>.02&&!this.noRays){const r=this.rays.uniforms;r.tD.value=D;r.uP.value.set(...P);r.uS.value.set(this.v.x*.5+.5,this.v.y*.5+.5);r.tC.value=this.b[1].texture;this.pass(this.rays,this.r0);O.tR.value=this.r0.texture;O.uRay.value=.30*Math.min(1,k)}else{O.tR.value=this.black;O.uRay.value=0}
    O.tC.value=this.main.texture;O.tB.value=low.texture;O.tA.value=this.a0.texture;O.tE.value=this.expo[this.f].texture;O.uT.value.set(1/this.W,1/this.H);O.uUp.value=this.k<.985?1:0;O.uG.value.x=this.k<.985?.17:.12;this.pass(this.out,null);R.autoClear=ac}
}
