// Small objects that come and go: a plate on the table, a cup in the hand, a stall on the pavement.
import*as THREE from'../vendor/three.module.min.js';
import{thing}from'./kit.js';
const v=new THREE.Vector3();
export class Things{
  constructor(g){this.g=g;this.l=[];this.h=null;this.fix=[];g.things=this}
  /** fn draws it around (0,0,0); yaw is a heading of the world. Returns {G,kill} */
  put(fn,x,y,z,yaw=0,o={}){this.g.rooms.ready();const G=thing(fn,o);G.position.set(x,y,z);G.rotation.y=Math.PI/2-yaw;G.updateMatrixWorld(true);this.g.world.scene.add(G);const q={G,x,y,z,room:o.room??this.g.player.room??null,far:o.far||0,kill:()=>this.kill(q)};this.l.push(q);if(o.shadow!==0&&!q.room)this.g.world.shadows.dirty=true;return q}
  kill(q){const i=this.l.indexOf(q);if(i>=0)this.l.splice(i,1);if(!q.G)return;this.g.world.scene.remove(q.G);q.G.traverse(m=>m.geometry&&m.geometry.dispose());q.G=null}
  move(q,x,y,z,yaw){if(!q.G)return;q.x=x;q.y=y;q.z=z;q.G.position.set(x,y,z);if(yaw!==undefined)q.G.rotation.y=Math.PI/2-yaw}
  /** put something into the player's hand (1 right, 0 left); null empties it */
  hold(fn,o={}){if(this.h){this.kill(this.h);this.h=null}if(!fn)return;this.h=this.put(fn,this.g.player.x,-50,this.g.player.z,0,{shadow:0});this.h.side=o.side??1;this.h.up=o.up||0;this.h.till=o.t?this.g.time+o.t:0}
  /** tie a thing to somebody's hands: side 0 left, 1 right, 2 between both, 3 round the neck; up, fwd: small offsets; palm: how far above the open palm */
  tie(q,who,side=2,o={}){q.tie={who,side,up:o.up||0,fwd:o.fwd||0,turn:o.turn||0,palm:o.palm||0};if(!this.fix.includes(q))this.fix.push(q);return q}
  untie(q,x,y,z,yaw){q.tie=null;const i=this.fix.indexOf(q);if(i>=0)this.fix.splice(i,1);if(q.G){q.G.visible=true;if(x!==undefined)this.move(q,x,y,z,yaw)}}
  /** after everybody has been posed */
  hands(K){const h=this.h,g=this.g,p=g.player;for(const q of this.fix){if(!q.G||!q.tie)continue;const{who:w,side:s,up,fwd,turn,palm}=q.tie,row=w===p?g.row:w.row;if(!(row>=0)||w.dead||w.hide){q.G.visible=false;continue}q.G.visible=true;let x,y,z;if(s===4){K.brow(row,w,v);this.move(q,v.x,v.y,v.z,v.w);continue}if(s===3){K.chest(row,w,v);x=v.x;y=v.y;z=v.z}else if(s===2){K.palm(row,w,0,v);x=v.x;y=v.y;z=v.z;K.palm(row,w,1,v);x=(x+v.x)/2;y=(y+v.y)/2;z=(z+v.z)/2}else{K.palm(row,w,s,v,palm);x=v.x;y=v.y;z=v.z}this.move(q,x+Math.cos(w.h)*fwd,y+up,z+Math.sin(w.h)*fwd,w.h+turn)}if(!h)return;if(h.till&&g.time>h.till||p.car){this.hold(null);return}if(!(g.row>=0)||p.hide){h.G.visible=false;return}h.G.visible=true;K.palm(g.row,p,h.side,v);this.move(h,v.x,v.y+h.up,v.z,p.h)}
  outside(r){for(const q of[...this.l])if(q.room===r)this.kill(q);this.fix=this.fix.filter(q=>q.G)}
  begin(){for(const q of[...this.l])this.kill(q);this.h=null;this.fix=[]}
}
