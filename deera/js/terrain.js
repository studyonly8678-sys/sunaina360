// Ground height: the measured terrain grid plus one field of sand dunes in the open desert south of the Tree of Life.
export const DUNE={x:2400,z:22700,rx:1150,rz:1250};
export function dune(x,z){
  const q=Math.hypot((x-DUNE.x)/DUNE.rx,(z-DUNE.z)/DUNE.rz);if(q>=1)return 0;
  let m=Math.min(1,Math.max(0,(q-.55)/.45));m=1-m*m*(3-2*m);
  const a=x*.034+Math.sin(z*.021)*1.7,b=z*.027+Math.sin(x*.017)*1.4;
  return m*(6.5*Math.pow(.5+.5*Math.sin(a),1.6)*(.55+.45*Math.sin(b))+.5*Math.sin(x*.09+z*.05));
}
/** the old mound the Tree of Life stands on */
export const MOUND={x:3264,z:17901,h:2.3,a:18,b:32};
const mound=(x,z)=>{const dx=x-MOUND.x,dz=z-MOUND.z;if(dx>33||dx<-33||dz>33||dz<-33)return 0;let t=(Math.hypot(dx,dz)-MOUND.a)/(MOUND.b-MOUND.a);t=t<0?0:t>1?1:t;return MOUND.h*(1-t*t*(3-2*t))};
export class Terrain{
  constructor(D){this.x0=D.x0;this.z0=D.z0;this.step=D.step;this.w=D.w;this.rows=D.h;this.v=D.v;for(let i=0;i<this.v.length;i++)if(this.v[i]>45)this.v[i]=45+(this.v[i]-45)*1.75} // the coarse grid flattens Jabal ad-Dukhan; 134 m at the top
  h(x,z){
    let c=(x-this.x0)/this.step,r=(z-this.z0)/this.step;const w=this.w,V=this.v;
    c=c<0?0:c>w-1.001?w-1.001:c;r=r<0?0:r>this.rows-1.001?this.rows-1.001:r;
    const i=Math.floor(r),j=Math.floor(c),u=c-j,v=r-i,k=i*w+j;
    return(V[k]*(1-u)+V[k+1]*u)*(1-v)+(V[k+w]*(1-u)+V[k+w+1]*u)*v+dune(x,z)+mound(x,z);
  }
}
export const TERRAIN_GLSL=`
uniform highp sampler2D uDem;uniform vec3 uDemR;
float demAt(ivec2 c){return texelFetch(uDem,clamp(c,ivec2(0),textureSize(uDem,0)-1),0).r;}
float dune(vec2 p){float q=length((p-vec2(${DUNE.x.toFixed(1)},${DUNE.z.toFixed(1)}))/vec2(${DUNE.rx.toFixed(1)},${DUNE.rz.toFixed(1)}));if(q>=1.)return 0.;
 float a=p.x*.034+sin(p.y*.021)*1.7,b=p.y*.027+sin(p.x*.017)*1.4;
 return (1.-smoothstep(.55,1.,q))*(6.5*pow(.5+.5*sin(a),1.6)*(.55+.45*sin(b))+.5*sin(p.x*.09+p.y*.05));}
float terrainH(vec2 p){vec2 g=clamp((p-uDemR.xy)*uDemR.z,vec2(0.),vec2(textureSize(uDem,0))-1.001);ivec2 i=ivec2(g);vec2 f=g-vec2(i);
 return mix(mix(demAt(i),demAt(i+ivec2(1,0)),f.x),mix(demAt(i+ivec2(0,1)),demAt(i+ivec2(1,1)),f.x),f.y)+dune(p)+${MOUND.h.toFixed(2)}*(1.-smoothstep(${MOUND.a.toFixed(1)},${MOUND.b.toFixed(1)},length(p-vec2(${MOUND.x.toFixed(1)},${MOUND.z.toFixed(1)}))));}
`;
