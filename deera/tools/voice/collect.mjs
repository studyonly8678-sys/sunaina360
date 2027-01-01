// Collects every line that somebody says in the game: node collect.mjs <deera/js> > spoken.json
// Needs acorn and acorn-walk (NODE_PATH or the folder given as second argument).
import fs from'node:fs';import path from'node:path';import{createRequire}from'node:module';
const dir=process.argv[2]||'.',req=createRequire((process.argv[3]||process.cwd())+'/x.js'),acorn=req('acorn'),walk=req('acorn-walk');
const AR=/[\u0600-\u06ff]/,CALL={say:[0,1],talk:[0,1],speak:[0,1],bubble:[0,1],sub:[0,1],line:[0,1]};
const out=[],lists={};
/** texts of a literal with the way to them: NAME.key.0 */
function flat(n,src,at,o){if(!n)return;if(n.type==='ArrayExpression')n.elements.forEach((e,i)=>flat(e,src,at+'.'+i,o));else if(n.type==='ObjectExpression')for(const p of n.properties){if(p.value)flat(p.value,src,at+'.'+(p.key.name??p.key.value),o)}else if(n.type==='CallExpression'&&n.callee.type==='MemberExpression')flat(n.callee.object,src,at,o);else for(const t of texts(n,src))o.push([at,t])}
/** every text an expression can become; ${…} turns into {} */
function texts(n,src,o=[]){if(!n)return o;switch(n.type){
  case'Literal':if(typeof n.value==='string'&&AR.test(n.value))o.push(n.value);break;
  case'TemplateLiteral':{let s='';n.quasis.forEach((q,i)=>{s+=q.value.cooked;if(i<n.expressions.length)s+='{'+src.slice(n.expressions[i].start,n.expressions[i].end)+'}'});if(AR.test(s))o.push(s);break}
  case'ConditionalExpression':texts(n.consequent,src,o);texts(n.alternate,src,o);break;
  case'LogicalExpression':texts(n.left,src,o);texts(n.right,src,o);break;
  case'BinaryExpression':{const s=src.slice(n.start,n.end);const L=texts(n.left,src),R=texts(n.right,src);if(n.operator==='+'&&(L.length||R.length))o.push('§'+s);break}
  case'ArrayExpression':for(const e of n.elements)texts(e,src,o);break;
  case'ObjectExpression':for(const p of n.properties)if(p.value)texts(p.value,src,o);break;
  case'CallExpression':for(const a of n.arguments)texts(a,src,o);if(n.callee.type==='MemberExpression')texts(n.callee.object,src,o);break;
  case'MemberExpression':texts(n.object,src,o);break;case'AwaitExpression':texts(n.argument,src,o);break;
  case'SequenceExpression':for(const e of n.expressions)texts(e,src,o);break;case'SpreadElement':texts(n.argument,src,o);break}return o}
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.js')).sort()){const src=fs.readFileSync(path.join(dir,f),'utf8');let ast;try{ast=acorn.parse(src,{ecmaVersion:'latest',sourceType:'module',locations:true})}catch(e){console.error(f,e.message);continue}
  walk.fullAncestor(ast,(n,_,anc)=>{if(n.type==='VariableDeclarator'&&n.init&&n.id.name||n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.property.name==='assign'&&n.arguments[1]){const o=[],I=n.init||n.arguments[1],N=n.init?n.id.name:src.slice(n.arguments[0].start,n.arguments[0].end);flat(I,src,N,o);if(o.length>1)(lists[f]=lists[f]||[]).push(...o.map(([a,t])=>[a,t,n.loc.start.line]))}const IN=()=>anc.map(a=>a.type==='VariableDeclarator'&&a.id.name||a.type==='FunctionDeclaration'&&a.id?.name||a.type==='MethodDefinition'&&a.key.name||a.type==='Property'&&a.value?.type?.includes('Function')&&a.key.name||a.type==='AssignmentExpression'&&a.left.type==='MemberExpression'&&a.left.property.name||'').filter(Boolean).slice(0,4).join('.');
    // [who, 'text'] and [seconds, who, 'text'] anywhere else: conversations kept in lists
    if(n.type==='ArrayExpression'){const e=n.elements,who=q=>q&&(q.type==='Identifier'||q.type==='MemberExpression'),i=who(e[0])?0:e[0]?.type==='Literal'&&typeof e[0].value==='number'&&who(e[1])?1:-1;if(i>=0&&e[i+1]&&e[i+1].type!=='ArrayExpression'){const T=texts(e[i+1],src);if(T.length)out.push({f,l:n.loc.start.line,c:i?'chatter':'pair',in:IN(),w:src.slice(e[i].start,e[i].end),t:T})}return}
    if(n.type!=='CallExpression')return;const c=n.callee,name=c.type==='MemberExpression'&&!c.computed?c.property.name:c.type==='Identifier'?c.name:'';if(!CALL[name])return;const at={f,l:n.loc.start.line,c:name,in:IN()};
    if(name==='talk'&&n.arguments[0]&&n.arguments[0].type==='ArrayExpression'){for(const e of n.arguments[0].elements){if(e&&e.type==='ArrayExpression'&&e.elements.length>1){const T=texts(e.elements[1],src);out.push({...at,w:src.slice(e.elements[0].start,e.elements[0].end),t:T,x:T.length?undefined:src.slice(e.elements[1].start,e.elements[1].end).slice(0,80)})}else if(e)out.push({...at,w:'?',t:texts(e,src),x:src.slice(e.start,e.end).slice(0,90)})}return}
    if(n.arguments.length<2)return;const T=texts(n.arguments[1],src);out.push({...at,w:src.slice(n.arguments[0].start,n.arguments[0].end).slice(0,60),t:T,x:T.length?undefined:src.slice(n.arguments[1].start,n.arguments[1].end).slice(0,90)})})}
console.log(JSON.stringify({calls:out,lists}));
