// The guide on the map: keeps a route to one target and knows the next turn.
import{route,onRoute,orders}from'./nav.js';
export class Gps{
  constructor(g){this.g=g;this.tv={};this.t=null;this.R=null;this.i=0;this.cool=0;this.left=0;this.turn=null}
  /** target {x,z,label,color}; own marks a pin the player dropped */
  set(x,z,label='',own=false){this.tv={};this.t={x,z,label,own};this.R=null;this.cool=0;this.i=0}
  clear(){this.t=null;this.R=null;this.turn=null}
  update(dt){const t=this.t,p=this.g.player;if(!t)return;this.cool-=dt;const d=Math.hypot(p.x-t.x,p.z-t.z);this.air=d;if(t.own&&d<22){this.clear();this.g.sfx('gps',.6);p.car&&this.g.voice&&this.g.voice.way('end');return}
    const fly=p.car&&(p.car.t.sea||p.car.t.air);if(fly){this.R=null;this.left=d;this.turn=null;return}
    let o=null;if(this.R){o=onRoute(this.R,p.x,p.z,this.i);if(o.d>45&&this.cool<=0)o=null}
    if(!o){if(this.cool>0){this.left=d;return}this.cool=d>8000?4:2;this.R=route(this.g.phys,p.x,p.z,t.x,t.z,{free:!p.car});this.L=this.R?orders(this.g.phys,this.R):null;this.li=0;if(this.R&&this.tv.on&&p.car&&this.g.voice&&this.g.set.nav!==0)this.g.voice.way('re');this.tv.on=1;this.i=0;if(!this.R){this.left=d;return}o=onRoute(this.R,p.x,p.z,0)}
    const e=this.R.pts[this.R.pts.length-1];this.i=o.i;this.o=o;this.left=o.left+Math.hypot(e[0]-t.x,e[1]-t.z)+(o.d>12?o.d:0);if(d<70||(o.d>30&&d<this.left*.75))this.left=d;this.turn=this.next();if(p.car)this.speak(p.car)}
  /** the next order on the way: {dist, k, ang, x, z} */
  next(){const L=this.L,at=this.R.len-this.o.left;if(!L)return null;let i=this.li||0;while(i<L.length&&L[i].s<at-6)i++;this.li=i;const q=L[i];return q?{dist:Math.max(0,q.s-at),k:q.k,x:q.x,z:q.z,ang:{r:1,x:.5,l:-1,u:3}[q.k]??.5}:{dist:this.left,ang:0}}
  /** says the next order twice: well before it, and just before it */
  speak(c){const V=this.g.voice,T=this.turn,S=this.tv;if(!V||!T.k||this.g.set.nav===0)return;if(S.k!==this.li){S.k=this.li;S.far=S.near=0}const v=Math.max(6,c.speed),K=T.k,o=K[0]==='o',fast=v>22;if(!S.near&&T.dist<Math.max(30,v*(o?4.2:3.2))){S.near=S.far=1;V.way(K)}else if(!S.far&&v>7){if(fast&&!o&&K!=='u'&&T.dist<540&&T.dist>430){S.far=1;V.way(K+'5')}else if(!fast&&!o&&K!=='u'&&T.dist<235&&T.dist>165){S.far=1;V.way(K+'2')}}}
}
