// The guide on the map: keeps a route to one target and knows the next turn.
import{route,onRoute,nextTurn}from'./nav.js';
export class Gps{
  constructor(g){this.g=g;this.t=null;this.R=null;this.i=0;this.cool=0;this.left=0;this.turn=null}
  /** target {x,z,label,color}; own marks a pin the player dropped */
  set(x,z,label='',own=false){this.t={x,z,label,own};this.R=null;this.cool=0;this.i=0}
  clear(){this.t=null;this.R=null;this.turn=null}
  update(dt){const t=this.t,p=this.g.player;if(!t)return;this.cool-=dt;const d=Math.hypot(p.x-t.x,p.z-t.z);this.air=d;if(t.own&&d<22){this.clear();this.g.sfx('gps',.6);return}
    const fly=p.car&&(p.car.t.sea||p.car.t.air);if(fly){this.R=null;this.left=d;this.turn=null;return}
    let o=null;if(this.R){o=onRoute(this.R,p.x,p.z,this.i);if(o.d>45&&this.cool<=0)o=null}
    if(!o){if(this.cool>0){this.left=d;return}this.cool=d>8000?4:2;this.R=route(this.g.phys,p.x,p.z,t.x,t.z,{free:!p.car});this.i=0;if(!this.R){this.left=d;return}o=onRoute(this.R,p.x,p.z,0)}
    const e=this.R.pts[this.R.pts.length-1];this.i=o.i;this.o=o;this.left=o.left+Math.hypot(e[0]-t.x,e[1]-t.z)+(o.d>12?o.d:0);if(d<70||(o.d>30&&d<this.left*.75))this.left=d;this.turn=nextTurn(this.R,o)}
}
