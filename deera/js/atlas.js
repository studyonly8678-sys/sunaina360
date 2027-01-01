// Every real place of the map by its number: what it is called, what it is and where. All names come from open maps (data/places.json); nothing is made up here.
import{decodePlaces,CELL}from'./codec.js';
import{word,KINDS}from'./kinds.js';
const plain=s=>s.toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
/** the consonants of a word, the same for Arabic and Latin letters: «ستاربكس» and "starbucks" */
const LET={'ب':'b','پ':'b','ت':'t','ط':'t','ث':'s','س':'s','ص':'s','ز':'s','ش':'s','ج':'g','گ':'g','غ':'g','خ':'k','ق':'k','ك':'k','چ':'s','د':'d','ذ':'d','ض':'d','ظ':'d','ر':'r','ف':'f','ڤ':'f','ل':'l','م':'m','ن':'n'};
const bones=w=>{let s='';if(/[\u0600-\u06ff]/.test(w)){for(const c of w.replace(/تش/g,'چ'))s+=LET[c]||''}else s=w.replace(/zz/g,'ts').replace(/ph/g,'f').replace(/t?ch|sh|sch/g,'s').replace(/gh/g,'g').replace(/kh|ck/g,'k').replace(/c(?=[eiy])/g,'s').replace(/[cq]/g,'k').replace(/x/g,'ks').replace(/z/g,'s').replace(/j/g,'g').replace(/v/g,'f').replace(/p/g,'b').replace(/[^bcdfgklmnrst]/g,'');return s.replace(/(.)\1+/g,'$1')};
const ALIAS={'ايكيا':'ikea','لولو':'lulu','هندي':'indian','هنديه':'indian','صيني':'chinese','صينيه':'chinese','كنتاكي':'kfc','تاي':'thai','تايلندي':'thai','تايلنديه':'thai','فلبيني':'filipin','تركي':'turk','ايطالي':'ital','ياباني':'japan','كوري':'korea','باكستاني':'pakist','ايراني':'iran','نيبالي':'nepal','صبواي':'subway','سبواي':'subway','زارا':'zara','كي':'k','جيان':'géant','جيم':'gym','سوشي':'sushi','بيتزا':'pizz','برجر':'burger','برغر':'burger','لبناني':'leban','مصري':'egypt','يمني':'yemen','مندي':'mandi','كافيه':'cafe','سبا':'spa','كراج':'garage'};
export class Atlas{
  constructor(text){Object.assign(this,decodePlaces(JSON.parse(text)))}
  ar(i){const t=this.t[i]||'',k=t.indexOf('|');return k<0?t:t.slice(0,k)}
  en(i){const t=this.t[i]||'',k=t.indexOf('|');return k<0?'':t.slice(k+1)}
  /** the name as it is read in Arabic text; a name known only in English keeps its letters behind the plain Arabic word */
  name(i){const a=this.ar(i);return a||word(this.k[i])[0]+' \u2068'+this.en(i)+'\u2069'}
  /** the name alone, without the word for its kind */
  bare(i){return this.ar(i)||'\u2068'+this.en(i)+'\u2069'}
  /** nearest places of some kinds: [{i,d}], nearest first. ty: kinds of entries to take (0 door, 1 upstairs, 2 inside a mall, 3 building, 4 open ground) */
  near(kinds,x,z,{R=4e4,n=1,ty=[0,3]}={}){const L=[],K=new Set(kinds),Y=new Set(ty);let lim=R;const ci=Math.floor(x/CELL),cj=Math.floor(z/CELL),max=Math.ceil(R/CELL)+1;
    for(let r=0;r<=max;r++){if(L.length>=n&&(r-1)*CELL>L[n-1].d)break;for(let i=ci-r;i<=ci+r;i++)for(let j=cj-r;j<=cj+r;j++){if(Math.max(Math.abs(i-ci),Math.abs(j-cj))!==r)continue;const q=this.cell.get(i+','+j);if(!q)continue;for(let m=q[0];m<q[1];m++){if(!K.has(this.k[m])||!Y.has(this.ty[m]))continue;const d=Math.hypot(this.x[m]-x,this.z[m]-z);if(d<lim)L.push({i:m,d})}}L.sort((a,b)=>a.d-b.d)}
    return L.slice(0,n)}
  /** search by name or by kind, nearest first. Most names are known in Latin letters only, so Arabic words are also compared by their consonants */
  find(text,x,z,n=30){const q=plain(text);if(q.length<2)return[];if(!this.pl){this.pl=this.t.map(plain);this.sk=this.pl.map(t=>t.replace(/[^a-z' ]/g,' ').split(/ +/).map(w=>' '+bones(w)).join(''))}
    const W=q.split(' ').filter(w=>w.length>1||q.length<3),kw=w=>{const r=[];for(let k=0;k<134;k++){const a=k<KINDS.length||k>107?word(k):null;if(a&&(plain(a[0]).includes(w)||plain(a[1]).startsWith(w)))r.push(k)}return new Set(r)},KS=W.map(kw),AL=W.map(w=>ALIAS[w]||null),BO=W.map(w=>{const b=/[\u0600-\u06ff]/.test(w)?bones(w.replace(/^ال(?=...)/,'')):'';return b.length>2?' '+b:null}),L=[];
    for(let m=0;m<this.n;m++){const t=this.pl[m];let s=0;for(let w=0;w<W.length;w++){const p=t.indexOf(W[w]);if(p>=0)s+=p===0?3:t[p-1]===' '?2:1;else if(AL[w]&&t.includes(AL[w]))s+=2;else if(BO[w]&&this.sk[m].includes(BO[w]))s+=this.sk[m].startsWith(BO[w])?2.5:1.5;else if(KS[w].has(this.k[m]))s+=1;else{s=-1;break}}if(s>0)L.push({i:m,d:Math.hypot(this.x[m]-x,this.z[m]-z),s})}
    return L.sort((a,b)=>(b.s-a.s)*2500+a.d-b.d).slice(0,n)}
}
