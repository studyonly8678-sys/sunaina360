// Honest work: driving a taxi with all kinds of people in it, and carrying orders from the shops to the houses.
import{route}from'./nav.js';
import{along}from'./roads.js';
import{walk,follow}from'./script.js';
import{SIGHTS,SERVICES,ZONES,zoneAt}from'./places.js';
import{TYPES}from'./cars.js';
import{paper}from'./tackle.js';
import{clamp,wrap}from'./camera.js';
import{bd,km}from'./ui.js';
import{ar}from'./games.js';
import{MENU}from'./trade.js';
import{ITEMS}from'./life.js';
const R=Math.random,PI=Math.PI,hy=Math.hypot,cos=Math.cos,sin=Math.sin,pick=L=>L[Math.floor(R()*L.length)],P1={},gr={};
/** cars that people like to sit in */
const FIT=new Set(['taxi','sedan','hatch','suv','shas','pickup','sport']);
// ------------------------------------------------------------------ places people want to go to
const PL={};for(const s of SIGHTS)PL[s[0]]=[s[1],s[2],s[3]];
Object.assign(PL,{market:['السوق المركزي',1592,-8208],fishm:['سوق السمك',1385,-8270],hosp:['مجمع السلمانية',2286,-6714],kfh:['مستشفى الملك حمد',5111,-11795],air:['مطار البحرين',8393,-12681],port:['مرسى المحرق',6330,-9500],jobs:['مكتب التوظيف',4074,-8474],hall:['صالة الأفراح',6531,-10771],seef:['مجمعات السيف',-1268,-8521],mall2:['مجمع السنابس',449,-8597],shopst:['شارع المحلات',4100,-8420],traffic:['إدارة المرور',-1100,-94]});
for(const z of ZONES)PL['z:'+z[0]]=[z[0],z[1],z[2]];
const HOMES=ZONES.map(z=>'z:'+z[0]);
// ------------------------------------------------------------------ who sits in the back. Lines that start with > are Jasim's
const WHO=[
  {id:'hajja',k:'abaya',n:'الحجية أم حسن',f:1,look:{face:10},calm:1.7,tip:.6,hi:'السلام عليكم يمّه. على هونك، الركب تعبانة.',to:['market','hosp','bab','souqm','kfh'],
    talk:[['يمّه انت ولد منو؟ ويهك مو غريب عليّ.','>من المحرق يا حجية، بيتنا يم سوق القيصرية.','إي! أهل المحرق كلهم خير وبركة.'],['قبل كنّا نروح السوق مشي، وترد وياك السمچة للحين تتحرّك!','>والحين كلها ثلاجات يا حجية.','ثلاجات وتلفونات… بس الطعم راح.'],['تغدّيت يمّه؟','>للحين لا والله.','ضعيف… قول حق أمك تزيد العيش.']],
    bad:['يمّه شوي شوي! قلبي!','بسم الله… بتودّينا السلمانية قبل وقتنا؟','هدّ يمّه، السوق ما بيطير!'],ok:['الله يوفقك ويرزقك بنت الحلال.','سواقتك مثل الزبدة، الله يحفظك.'],sad:['يمّه تعلّم تسوق… الطريق مو لك بروحك.']},
  {id:'stud',k:'casual',n:'عبدالله الطالب',look:{face:5},hurry:12.5,calm:.4,tip:.5,hi:'هلا! عندي امتحان ونمت! دوس الله يخلّيك!',to:['uob','z:مدينة عيسى','jobs','seef'],
    talk:[['انزين اسألني: كم عاصمة أوروبا؟','>أوروبا قارة يا بو الشباب!','…يعني بنرسب.'],['الدكتور يقفل الباب بعد خمس دقايق بالضبط!','>لا تحاتي، بنوصل قبله.'],['المذاكرة كلها في هالورقة… وين الورقة؟!']],
    bad:['لحّق علينا! بس مو جذي!','أبي أوصل الجامعة مو المستشفى!'],ok:['وصلنا قبل الوقت؟! انت أسطورة!'],late:['راح الامتحان… يلا، نتغدّى.'],sad:['والله لو ماشي أسرع.']},
  {id:'kuwait',k:'shmagh',n:'بو عبدالله من الكويت',look:{face:1},calm:1,tip:1,hi:'السلام عليكم! حياكم الله يا أهل البحرين. ودّنا نشوف المعالم.',to:['bab','qal','museum','pearl','arad','isa','theatre','bwtc','fateh'],
    talk:[['شنو أحلى شي تاكلونه هني؟','>مچبوس عندنا، وعقبه حلوى بالزعفران.','بس قلت المچبوس… لف على مطعم!'],['صج إن عندكم شجرة عمرها أربعمية سنة في نص البر؟','>إي، شجرة الحياة. ومحد يدري من وين تشرب.','سبحان الله!'],['ما شاء الله، كل شي قريب عندكم.','>من الشمال للجنوب ساعة، والقلوب أقرب.']],
    bad:['هونك هونك يا الحبيب!','أنا ضيف! خلني أرجع لعيالي!'],ok:['مشكور يا الأجودي، والبحرين منوّرة بأهلها.'],sad:['الديرة حلوة… والسواقة يبيلها كلام.']},
  {id:'doc',k:'abaya2',n:'الدكتورة هدى',f:1,look:{face:8,b:'#e9f1f2'},hurry:11.8,calm:.9,tip:.6,hi:'السلام عليكم. مناوبتي بدت وسيّارتي ما اشتغلت.',to:['hosp','kfh'],
    talk:[['ألو؟ جهّزوا الغرفة، أنا في الطريق… إي، سبع دقايق.','>نوصل قبلها إن شاء الله دكتورة.'],['تدري شنو أكثر شي يوصلنا الطوارئ؟','>شنو؟','اللي يطالع الجوال وهو يسوق. الله يهديهم.'],['ثالث مناوبة هالأسبوع… والكرك ساكن في عروقي.']],
    bad:['لو سمحت! أبي أوصل دكتورة، مو مريضة!','بالراحة! عندنا أسرّة قليلة!'],ok:['وصلنا في الوقت. الله يكثر من أمثالك.'],late:['تأخّرنا شوي… الله يعين.'],sad:['بسجّلك أنا أول مريض اليوم.']},
  {id:'fly',k:'plain',n:'بو علي المسافر',look:{face:1},hurry:12.2,calm:.8,tip:.9,hi:'المطار الله يخلّيك! الطيّارة ما تنطر أحد.',to:['air'],
    talk:[['الجواز… التذكرة… الشنطة… نسيت شي، أدري إني نسيت شي.','>الفرشاة؟ الشاحن؟','أم علي! …لا لا، سبقتني.'],['وين رايح؟ العمرة إن شاء الله.','>تقبّل الله مقدّماً يا بو علي، لا تنسانا.','ما أنساك، بس وصّلني!']],
    bad:['أبي أطير من المطار مو من هني!','شوي شوي على الشنطة!'],ok:['الله يعطيك العافية، بادعي لك.'],late:['سكّروا البوابة؟! …بأركض لهم.'],sad:['والله الطيّارة أهدى.']},
  {id:'cake',k:'abaya',n:'أم علي وكيكتها',f:1,look:{face:9},calm:2.2,tip:.7,hi:'حاسب! معاي كيكة ثلاث طوابق، والله لو طاحت ما أسامحك.',to:HOMES,
    talk:[['عيد ميلاد ولدي اليوم، وسوّيتها بإيدي.','>كل عام وهو بخير! شنو عليها؟','ديناصور. وراسه يهتز كل ما تلف.'],['المطبّ! المطبّ! شوي شوي على المطبّ!','>شايفه، لا تحاتين.']],
    bad:['الكيكة! الكيكة!','راح راس الديناصور!','قلت لك شوي شوي!'],ok:['وصلت مثل ما طلعت من الثلاجة! تستاهل قطعة.'],sad:['كانت ثلاث طوابق… الحين طابق ونص.']},
  {id:'pray',k:'thobe',n:'بو محمد',look:{face:3},hurry:11.2,calm:1,tip:.6,hi:'السلام عليكم. ودّي ألحق الصلاة جماعة.',to:['fateh','siyadi'],if:h=>[4.75,11.75,15.1,18,19.5].some(t=>h>t-1.1&&h<t+.05),
    talk:[['تصلّي وياهم في الفريج؟','>أحاول ما أفوّتها يا عمّي.','ما شاء الله عليك. الصلاة تنظّم اليوم كله.'],['أول كنّا نروح مشي قبل الأذان بنص ساعة، ونسولف في الدرب.']],
    bad:['هوّن، اللي يستعجل في الصلاة يوصل متأخر!','بهداوة يا ولدي، العجلة من الشيطان.'],ok:['جزاك الله خير، وفي ميزان حسناتك.'],late:['بنلحق آخر ركعة إن شاء الله.'],sad:['الله يهديك في السواقة.']},
  {id:'busy',k:'thobe',n:'أستاذ فيصل',look:{face:0},hurry:11,calm:.9,tip:.7,hi:'وعليكم السلام… لا مو انت، ألو؟ إي جاي!',to:['bwtc','seef','jobs','mall2','traffic'],
    talk:[['ألو؟ أنا عند الإشارة… إي وصلت تقريباً.','>توّنا تحرّكنا أستاذ!','(يهمس) اشش!'],['ألو؟ إي إي، أدوّر موقف. زحمة وايد هني!','>…'],['الاجتماع كان ممكن يكون رسالة، بس لازم نقعد ونشرب گهوة.']],
    bad:['ألو؟ لا ما في شي… السايق! هد شوي!','القهوة على ثوبي!'],ok:['ممتاز. ألو؟ إي، وصلت من زمان!'],late:['ألو؟ الجسر مسكّر… أي جسر؟ كل الجسور.'],sad:['بأقول لهم صار لي حادث… وهو صج.']},
  {id:'souq',k:'worker',n:'سليم',look:{},calm:1,tip:.35,hi:'السلام عليكم أخوي. السوق من فضلك.',to:['market','bab','shopst','fishm','souqm'],
    talk:[['اليوم راتب! أول شي أحوّل حق البيت، بنتي أول يوم مدرسة.','>ما شاء الله! الله يخلّيها لك.','هي تكتب اسمي بالعربي، أحسن مني!'],['عشر سنين هني. أعرف البحرين أحسن من الخريطة.','>صج؟ شنو أقصر درب للسوق؟','اسأل واحد غيري، أنا أحب الدرب الطويل.']],
    bad:['شوي شوي أخوي!','الحياة حلوة، على مهلك!'],ok:['شكراً أخوي، الله يعطيك العافية.'],sad:['المرّة الياية آخذ الباص.']},
  {id:'groom',k:'bisht',n:'المعرس يوسف',look:{face:0},hurry:12,calm:1.2,tip:1.6,hi:'بسرعة! بس لا تخرب البشت! العرس بدا من غير المعرس!',to:['hall'],if:h=>h>17.5&&h<22.5,
    talk:[['إيدي ترجف. طبيعي؟','>طبيعي! كل المعاريس جذي.','وانت معرس؟','>ادعي لي.'],['خمسمية معزوم… وأنا ناسي أسماء نصهم.','>قول «يا هلا» وبوس الخشم، تمشي الأمور.']],
    bad:['البشت! البشت!','أبي أدخل الصالة واقف!'],ok:['والله ما أنساها لك! تعال تعشّ ويانا!'],late:['العشا خلص… بس العروس تنطر.'],sad:['ادعوا لي… مرّتين.']},
  {id:'fisher',k:'plain',n:'بو إبراهيم السمّاك',look:{face:2,a:'#8fa3a8'},calm:.7,tip:.5,hi:'هلا! لا تحاتي الريحة، تروح بعد أسبوع.',to:['fishm','market','port'],
    talk:[['اليوم البحر عطانا: صافي وكنعد، والهامور متغلّي.','>بكم الكيلو؟','عليك انت؟ …نفس السعر.'],['السمچ إذا عينه تلمع اشتره، وإذا عينه حزينة خلّه.','>وأنا عيني شلونها؟','…عطها كرك.']],
    bad:['الثلج انكبّ! …هاذي ريحة سيارتك من اليوم.','شوي شوي، السمچ داخ!'],ok:['تعال السوق وأعطيك صافي على حسابي.'],sad:['السمچ كان أهدى وأنا أصيده.']},
  {id:'khat',k:'abaya',n:'أم سالم الخطّابة',f:1,look:{face:10,b:'#4a1f35'},calm:1.3,tip:.8,hi:'السلام عليكم… إنت جاسم! أعرفك، وأعرف أمك، وأعرف خالتك.',to:HOMES,
    talk:[['كم عمرك الحين؟ …مو مهم، العمر رقم والبنات وايد.','>خالتي أم سالم، أنا أسوق الحين.','وأنا أشتغل الحين!'],['عندي لك ثلاث بنات: وحدة شاعرة، ووحدة مهندسة، ووحدة ما تتزوّج إلا اللي يسوق زين.','>…والثالثة تشوفنا؟','أنا أشوف عنها.']],
    wed:[['وشلون الأهل عندك؟ مستانسين؟','>الحمد لله، كل خير منّچ عقب الله.','قلت لك! عيني ما تخطي.']],
    bad:['جذي تسوق؟ بأشطب عليك من الدفتر!','شوي شوي، وراي بنات تنطر!'],ok:['سواقة وأدب… كتبتك في الصفحة الأولى.'],sad:['نقص مهرك عشر دنانير… لا، زاد!']},
  {id:'fan',k:'casual',n:'محمود المشجّع',look:{face:4,a:'#c1121f'},hurry:12.6,calm:.6,tip:.7,hi:'المباراة بدت! دوس دوس، والهدف علينا!',to:['z:الرفاع','z:مدينة عيسى','z:مدينة حمد'],
    talk:[['ألو؟ شنو النتيجة؟ …قوووول!! …حقهم؟ لا حول ولا.','>الشوط للحين طويل.'],['أبوي كان يوديني الاستاد وأنا قد الكورة.','>وانت بعد بتودّي عيالك.','إذا فزنا.']],
    bad:['بنوصل ولا بنروح ركلات الترجيح؟','كرت أصفر على هاللفّة!'],ok:['لحقنا على الشوط الثاني! إنت لاعب المباراة!'],late:['صفّر الحكم… وأنا في السيارة.'],sad:['كرت أحمر يا كابتن.']},
  {id:'noor',k:'abaya2',n:'أم نور',f:1,look:{face:9,b:'#8fb7c9'},calm:1.4,tip:.7,kid:1,hi:'السلام عليكم. نور، سلّمي على عمّو.',to:['seef','mall2','malkiya','budaiya','museum','z:البديع','areen'],
    talk:[['نور: وصلنا؟','لا ماما، توّنا ركبنا.','نور: …وصلنا؟'],['نور: عمّو، سيارتك تطير؟','>إذا أكلتي خضرتچ كلها تطير.','نور: لا خلاص، نمشي.'],['نور: وصلنا؟','>قرّبنا!','نور: إنت قلت قرّبنا من زمان.']],
    bad:['هوّن الله يخلّيك، البنية معاي!','نور: مرّة ثانية! مرّة ثانية!'],ok:['نور: عمّو أحسن سوّاق في العالم!'],sad:['ما بأوصف لك وش سوّت نور في الكرسي…']}];
/** people who stop the taxi in the street */
const GEN={M:{n:'راكب',calm:1,tip:.5,hi:['تاكسي! زين وقّفت.','السلام عليكم. فاضي؟'],talk:[['شلون الشغل؟','>ماشي الحال، الحمد لله.','الرزق على الله يا خوي.'],['اليوم الجو يفتح النفس.','>إي والله، طلعة بر.'],['خففت الزحمة بعد الجسر اليديد؟','>لين باجر الصبح.']],bad:['هونك يا معوّد!','شوي شوي!'],ok:['كثّر الله خيرك.'],sad:['الله يهديك.']},
  F:{n:'راكبة',f:1,calm:1.3,tip:.5,hi:['لو سمحت، فاضي؟'],talk:[['الحرّ في السوق ذبحني.','>المكيّف على راسچ، تفضّلي.'],['زين إنك وقّفت، صار لي ساعة أنطر.']],bad:['بالراحة لو سمحت!'],ok:['يعطيك العافية.'],sad:['الله يصلحك.']},
  W:{n:'راكب',calm:1,tip:.3,hi:['سلام أخوي. فاضي؟'],talk:[['اليوم الشغل خلّص بدري، الحمد لله.','>تستاهل الراحة.']],bad:['شوي شوي أخوي!'],ok:['شكراً أخوي.'],sad:['المرّة الياية أمشي.']}};
// ------------------------------------------------------------------ what the shops send out
const ORD={0:['خبز وحليب وبيض','أغراض البيت','ماي وعصير'],1:['كرك وچباتي حق أربعة','دلّة كرك حق الديوانية'],3:['عشر خبزات من التنّور','خبز بالجبن'],5:['دوا السكّر','شراب الكحّة'],6:['صحن حلوى حق الخطّار','رهش وحلوى'],12:['مچبوس دياي لخمسة','مچبوس لحم مع الدقوس'],13:['ربيان منظّف','صافي مقلي'],19:['قهوة وكيك','أربعة لاتيه'],23:['عشر شاورما','فلافل وبطاط']};
const HOT=new Set([1,3,12,13,19,23]);
const CUS=[
  ['abaya','أم فاضل',9,1,['ييت بسرعة! الله يعطيك العافية يا ولدي.','زين ما بردت!'],['بارد… يلا، نسخّنه.']],
  ['thobe','بو حمد',2,0,['كفو! والله إنك تعرف الدرب.','ما شاء الله، أسرع من عيالي.'],['وين كنت يا ولدي؟ تغدّينا ونسينا.']],
  ['casual','سلمان',4,0,['حبيبي والله! الشباب بياكلون الطاولة.','وصل! يا شباب، وصل!'],['إحنا طلبنا من غيرك… أمزح، هات.']],
  ['boy','علّاوي',7,0,['أمي! وصل! …هاك الباقي لك عمّو.','ييت على سيكل؟ لا؟ خسارة.'],['أمي تقول ليش تأخّرت؟']],
  ['lady','الدكتورة منى',8,1,['دقيق في وقتك، شكراً.','تسلم إيدك.'],['المرّة الياية بأطلع آخذه بروحي.']],
  ['shmagh','بو ناصر',3,0,['الله يعطيك العافية. تفضّل تقهوى!','بيّض الله ويهك.'],['ما عليه، الغايب عذره معاه.']],
  ['worker','جورج',null,0,['شكراً وايد أخوي!'],['ما يخالف، أهم شي وصل.']],
  ['abaya2','مريم الصغيرة',9,1,['مشكور! الكل ينطر.'],['تأخّرت شوي بس ما عليه.']]];
export function jobs(g){
  const S=()=>g.S,ui=g.ui,T=g.kit,W=()=>S().work||(S().work={taxi:0,sum:0,rate:0,rn:0,orders:0,streak:0,best:0});
  const F2=v=>ar(bd(v)).replace('.','٫'),J=()=>g.story.now&&g.story.now.job?g.story.now:null,road=e=>{const n=g.world.G.name[e];return n>=0?g.world.G.names[n]:''};
  // ---------------------------------------------------------------- streets
  /** a place on a street near (x,z), a0 to a1 metres away as the crow flies: {e,s,x,z} on the middle line */
  const street=(x,z,a0,a1,cls=[4,8],hw=0)=>{const G=g.world.G,L=G.near(x,z,a1).filter(e=>G.hw[e]>=hw&&G.cls[e]>=cls[0]&&G.cls[e]<=cls[1]&&G.hot[e]<0&&!(G.flags[e]&34)&&G.len[e]>16&&!G.link[e]);for(let i=0;i<70&&L.length;i++){const e=pick(L),s=5+R()*(G.len[e]-10);along(G,e,s,P1);const d=hy(P1.x-x,P1.z-z);if(d<a0||d>a1||g.phys.sea(P1.x,P1.z)>-2)continue;return{e,s,x:P1.x,z:P1.z,d}}return null};
  /** the way there and the kerb on its right-hand side: {x,z where the car stops, px,pz where one stands, h, len} */
  const arrive=(x0,z0,x,z,o={})=>{const r=route(g.phys,x0,z0,x,z,{free:!!o.foot,r:420});if(!r||r.pts.length<2)return null;const G=g.world.G,n=g.phys.nearest(x,z,420,e=>G.cls[e]>=3&&G.cls[e]<=8&&G.hot[e]<0&&!(G.flags[e]&2));if(!n)return null;const p=r.pts,a=p[p.length-1],b=p[Math.max(0,p.length-2)];let dx=n.dx,dz=n.dz;if((a[0]-b[0])*dx+(a[1]-b[1])*dz<0&&!G.oneway[n.e]){dx=-dx;dz=-dz}const hw=G.hw[n.e],k=hw+(G.side[n.e]>.5?Math.min(1.5,G.side[n.e]*.55):.8),u=Math.max(.7,hw-1.25);return{x:n.x-dz*u,z:n.z+dx*u,px:n.x-dz*k,pz:n.z+dx*k,h:Math.atan2(dz,dx),len:r.len,e:n.e}};
  /** somewhere to stand that is free of walls: tries along the kerb and the other side */
  const stand=o=>{const q=h=>{for(const s of[0,2,-2,4,-4,7,-7,10,-10])for(const u of[0,.5,-.5]){const x=o.px+cos(o.h)*s-sin(o.h)*u,z=o.pz+sin(o.h)*s+cos(o.h)*u,y=g.world.T.h(x,z);let ok=true;g.phys.touch(x,z,.42,y+.3,y+1.6,()=>{ok=false});if(ok&&g.phys.ray(o.x,y+1.1,o.z,x,y+1.1,z)>=.99)return[x,z]}return null};return q()||[o.px,o.pz]};
  const near=(x,z,r)=>g.dist(x,z)<r;
  /** he goes his own way from now on */
  const letGo=(s,q)=>{s.P=s.P.filter(o=>o!==q);if(q.dead)return;ui.tag(q);q.ctl=null;q.keep=false;q.fixed=null;q.talk=null;q.act='idle';q.st='idle';q.tm=.3+R();q.tx=q.x;q.tz=q.z;q.way=null;const n=g.phys.nearest(q.x,q.z,90,e=>g.world.G.cls[e]>=2&&g.world.G.cls[e]<=8);if(n)q.way={e:n.e,dir:R()<.5?1:-1,side:n.u>0?1:-1,s:n.s}};
  /** gets out of the car on the side of the pavement */
  const out=(q,k)=>{const w=k.t.W/2+.65,b=q.kid?-.8:.1,x=k.x-sin(k.yaw)*w+cos(k.yaw)*b,z=k.z+cos(k.yaw)*w+sin(k.yaw)*b;q.inCar=null;q.ctl=null;q.hide=false;q.x=x;q.z=z;q.y=g.phys.ground(x,z,k.y+.8,gr).h;q.h=k.yaw+PI/2;q.vx=q.vz=0;q.act='idle';q.play('idle',.1);g.sfx('cardoor',.6,0,k.x,k.z)};
  /** a small talk while driving. Gives a function that ends it; `free()` says when somebody may speak */
  const chat=(s,L,sp)=>{let i=0,t=-4.5,on=1;const off=s.each(dt=>{if(!on||i>=L.length||sp.busy||!sp.free())return;t+=dt;if(t<L[i][0])return;const[,w,x]=L[i++];t=0;sp.say(w,x)});return()=>{on=0;off()}};
  const lines=(q,w,L)=>{const O=[];L.forEach((c,k)=>c.forEach((x,i)=>{const me=x[0]==='>';let who=me?g.player:q,t=me?x.slice(1):x;if(t.startsWith('نور: ')){who='نور';t=t.slice(5)}O.push([i?.7:k?8+R()*5:2.5,who,t])}));return O};
  // ================================================================ the taxi
  const DEST=(w,x,z,a,b)=>{const L=(w.to||HOMES).filter(k=>{const p=PL[k];if(!p)return false;const d=hy(p[1]-x,p[2]-z);return d>a&&d<b});return L.length?PL[pick(L)]:null};
  let last=[];
  const someone=(x,z,k)=>{const h=S().hour,fit=WHO.filter(w=>(g.jobs.force?w.id===g.jobs.force:1)&&(!k||w.k===k)&&(g.jobs.force||!last.includes(w.id))&&(!w.if||w.if(h))&&!(w.id==='khat'&&!S().flags.khat&&!S().done.includes('rescue')));for(let i=0;i<12&&fit.length;i++){const w=fit.splice(Math.floor(R()*fit.length),1)[0],to=DEST(w,x,z,800,5200);if(to){last.push(w.id);if(last.length>5)last.shift();return{w,to}}}const w={...GEN[k==='worker'?'W':R()<.5?'M':'F'],id:'gen'};w.k=w.f?'abaya':k||'thobe';w.hi=pick(w.hi);return{w,to:DEST({to:HOMES.concat(['market','bab','souqm','seef','shopst'])},x,z,700,6500)}};
  const shift=async s=>{const D=s.d,p=s.p,sp={busy:0,free:()=>p.car===D.car,say(w,x,o={}){if(this.busy)return;this.busy=1;s.say(w,x,{t:clamp(1.1+x.length*.066,2,5.6),...(w==='نور'?{v:2}:{}),...o}).then(()=>{this.busy=0},()=>{})}};Object.assign(D,{n:0,sum:0,tot:0,off:0,streak:0});let hail=null;
    if(D.office){const[x,z,h]=g.park(p.x,p.z);D.car=s.car('taxi',x,z,h,{nick:'تاكسي المكتب'});ui.toast('المكتب وقّف لك تاكسي يمّك','car');await s.ride(D.car,'اركب تاكسي المكتب',{s:'العهدة عليك… ردّه نظيف'})}
    // whoever leaves the taxi for long has finished the day
    s.each(dt=>{if(p.car===D.car){D.off=0;return}D.off+=dt;const T0=D.q?32:45;if(D.off>T0-12&&!D.warn){D.warn=1;ui.toast('ارجع التاكسي، ولا بينتهي الدوام','car')}if(D.off<1)D.warn=0;if(D.off>T0||D.car.hp<=0||!g.traffic.cars.includes(D.car))g.story.quit()});
    s.onHorn=()=>{if(D.q||p.car!==D.car||p.car.speed>4)return;const c=D.car,q=g.peds.nearest(c.x,c.z,10,q=>!q.keep&&!q.fixed&&!q.ctl&&!q.hide&&(q.st==='walk'||q.st==='idle')&&q.grp!=='K'&&q.kind!=='police');if(!q)return;if(R()<.62){hail=q}else g.peds.speak(q,pick(['مشكور، بيتي هني','لا الله يسلمك، أتمشّى','سيّارتي يايّة']),2.2)};
    ui.hint('دق الهرن {horn} يم الناس اللي على الرصيف، أو انطر نداء المكتب',8);
    for(;;){hail=null;D.q=null;s.goal('تجوّل في التاكسي',D.n?ar(D.n)+' مشاوير — '+F2(D.sum)+' د.ب':'المكتب بينادي عليك بعد شوي');const T0=D.n?4+R()*6:2.2;let t=0;await s.until(dt=>{t+=dt;return hail||t>T0&&p.car===D.car&&!g.police.stars});
      const c=D.car;let q=hail,o=null,kid=null;
      if(q){const k=q.kind==='abaya2'||q.kind==='lady'?'abaya':q.kind;o={w:{...GEN[q.grp==='F'?'F':q.grp==='W'?'W':'M'],id:'gen'}};o.w.hi=pick(o.w.hi);void k;o.to=DEST({to:HOMES.concat(['market','bab','souqm','seef','shopst'])},c.x,c.z,700,6500);if(!o.to)continue;q.keep=true;q.fixed='safe';q.pal=null;q.tname=o.w.n;s.P.push(q);D.q=q;ui.bubble(q,'تاكسي!',1.6)}
      else{o=someone(c.x,c.z);if(!o.to){ui.toast('ما في زباين هني… روح صوب المدينة','people');await s.wait(16);continue}let a=null;for(let i=0;i<14&&!a;i++){const wild=g.zone?.wild,m=street(c.x,c.z,wild?160:70,wild?1500:i<8?330:620,[3,7],i<10?2.6:0);if(!m)continue;a=arrive(c.x,c.z,m.x,m.z);if(a&&a.len>(wild?2600:950))a=null}if(!a){await s.wait(6);continue}
        g.sfx('ping',.6);const w=o.w,Z=zoneAt(a.x,a.z).n,m=s.mark(a.x,a.z,{r:2.6,h:1.2,ah:3.2});g.gps.set(a.x,a.z,w.n);s.goal('خذ '+w.n,(w.f?'تنطرك ':'ينطرك ')+(road(a.e)?'في '+road(a.e):'في '+Z));let tm=0,T1=46+a.len/6.2,off=0;
        const r=await s.until(dt=>{if(p.car===c)tm+=dt;if(!q&&near(a.px,a.pz,150)){const[x,z]=stand(a);q=s.npc(w.k,x,z,a.h-PI/2,{name:w.n,look:w.look,act:R()<.4?'phone':'idle'});D.q=q;ui.tag(q,w.n);if(w.kid){const[kx,kz]=[x-cos(a.h)*.7,z-sin(a.h)*.7];kid=s.npc('girl',kx,kz,a.h-PI/2,{name:'نور',kid:1})}}
          if(g.police.stars){off=1;return true}if(q&&q.st==='fall'){off=1;return true}if(q){q.act=near(q.x,q.z,42)?'wave':'idle';if(near(q.x,q.z,8.5)&&p.car===c&&c.speed<1.3)return true}return tm>T1&&(off=2)});void r;s.unmark(m);g.gps.clear();if(q)ui.tag(q);
        if(off){if(off===2)ui.toast(w.n+(w.f?' ركبت':' ركب')+' وياه غيرك','x');if(q){letGo(s,q);kid&&letGo(s,kid)}D.q=null;D.streak=0;continue}}
      // getting in
      const crew=[q];if(kid)crew.push(kid);for(const b of crew){b.act='idle';b.ctl=follow(g);b.st='idle'}s.goal('انطر '+o.w.n+(o.w.f?' تركب':' يركب'));let left=0;const got=await s.until(()=>{if(!near(q.x,q.z,16)&&!q.inCar)return(left=1);return crew.every(b=>b.inCar===c)},{max:9});if(left||g.police.stars){for(const b of crew){if(b.inCar)out(b,c);letGo(s,b)}ui.bubble(q,'هيه! وين رايح؟!',2.4);D.streak=0;continue}if(!got)for(const b of crew){b.inCar=c;b.hide=true}
      await trip(s,o,crew,sp);D.q=null}};
  /** one ride from the door shutting to the money */
  const trip=async(s,o,crew,sp)=>{const D=s.d,p=s.p,c=D.car,q=crew[0],w=o.w,to=arrive(c.x,c.z,o.to[1],o.to[2]);if(!to){for(const b of crew){out(b,c);letGo(s,b)}return}
    const fare=Math.round(g.fare(to.len)*1.35*10)/10,lim=w.hurry?28+to.len/w.hurry:0,f=w.f;let k=.82,tm=0,hp=c.hp,v0=c.speed,al=0,hud=0,lastBad=-9,lost=0,why='';D.q=q;sp.busy=0;
    const mk=s.mark(to.x,to.z,{r:3,h:1.5,ah:3.4});g.gps.set(to.x,to.z,o.to[0]);const mood=()=>k>.74?(f?'مستانسة':'مستانس'):k>.46?(f?'مرتاحة':'مرتاح'):k>.2?(f?'متضايقة':'متضايق'):(f?'خايفة!':'خايف!');
    const bad=(d,say)=>{const was=k;k=clamp(k-d*w.calm,0,1);if(say&&tm-lastBad>5&&was-k>.015){lastBad=tm;if(!sp.busy){const x=pick(w.bad),n=x.startsWith('نور: ');sp.say(n?'نور':q,n?x.slice(5):x)}}};
    s.say(q,w.hi,{t:clamp(1.2+w.hi.length*.06,2,4.6)}).catch(()=>{});s.goal('لين '+o.to[0],km(to.len));
    const stop=chat(s,lines(q,w,[...(w.id==='khat'&&S().wed?.st>=4?w.wed:w.talk)].sort(()=>R()-.5)),sp);
    const r=await s.until(dt=>{if(p.car!==c){if(!lost){lost=1;s.goal('ارجع التاكسي!',w.n+' '+(f?'تنطرك':'ينطرك'))}k=Math.max(0,k-dt*.02);return false}if(lost){lost=0;hud=0;g.gps.set(to.x,to.z,o.to[0])}tm+=dt;
      const v=c.speed,a=(v-v0)/Math.max(.004,dt);v0=v;al+=(a-al)*Math.min(1,dt*6);const lat=Math.abs(c.r||0)*v;if(al<-8.6)bad(dt*.22,1);if(lat>8.2)bad(dt*.13,1);if(v>36)bad(dt*.05*(w.hurry?.3:1),tm%6<.1);if(c.edge<0&&v>7)bad(dt*.05,0);if(c.hp<hp-.25){const d=hp-c.hp;hp=c.hp;bad(clamp(.05+d*.022,0,.42),1)}else hp=c.hp;if(v>6&&al>-4&&lat<4)k=Math.min(1,k+dt*.0065);
      if(g.police.stars){why='cop';return true}if(k<=.001){why='fear';return true}
      if((hud-=dt)<0){hud=.35;const m=Math.min(fare,g.fare(tm*11)*1.35);s.goal('لين '+o.to[0],`${w.n} ${mood()} — العدّاد ${F2(Math.round(Math.min(fare,1.3+ (fare-1.3)*clamp(1-(g.gps.left||to.len)/to.len,0,1))*10)/10)}`);void m}
      ui.bar(k);if(lim)ui.timer(lim-tm);return near(to.x,to.z,9.5)&&v<1.3&&crew.every(b=>b.inCar===c)});void r;stop();s.unmark(mk);g.gps.clear();ui.bar(null);ui.timer(null);
    if(why){const t=why==='cop'?(f?'نزّلني! ما أبي مشاكل!':'نزّلني يا معوّد! ما لي شغل في الشرطة!'):(f?'وقّف! بنزل هني!':'وقّف وقّف! بأكمّل مشي!');sp.busy=0;s.say(q,t,{t:3}).catch(()=>{});s.goal('وقّف السيارة',w.n+(f?' تبي تنزل':' يبي ينزل'));await s.until(()=>c.speed<1.6,{max:7});for(const b of crew){out(b,c);letGo(s,b)}D.streak=0;rate(1);await s.wait(2);return}
    // there: paid, thanked, or told off
    const late=lim&&tm>lim,tip=Math.round(Math.max(0,(k-.35)/.65)*w.tip*(late?.25:1)*(1+Math.min(.5,D.streak*.1))*10)/10*(k>.4?1:0),st=clamp(Math.round((k*5-(late?1:0))*2)/2,1,5),good=k>.55;s.goal('');for(const b of crew)out(b,c);q.act='talk';const word=late&&w.late?pick(w.late):good?pick(w.ok):k>.3?(f?'يعطيك العافية.':'الله يعطيك العافية.'):pick(w.sad),nm=word.startsWith('نور: ');sp.busy=1;g.money(fare+tip,tip>0?'مشوار وإكرامية '+F2(tip):'مشوار تاكسي');g.sfx('coin',.8);D.n++;D.sum=Math.round((D.sum+fare+tip)*10)/10;D.streak=good?D.streak+1:0;const wk=W();wk.taxi++;wk.sum=Math.round((wk.sum+fare+tip)*10)/10;wk.streak=Math.max(wk.streak,D.streak);rate(st);if(good&&D.streak%3===0)g.rep(1,'سمعتك في التاكسي');
    if(w.id==='khat'&&good)g.rep(1);if(!S().flags['px_'+w.id]&&good){S().flags['px_'+w.id]=1}
    await s.say(nm?'نور':q,nm?word.slice(5):word,{t:clamp(1.2+word.length*.06,2,4),...(nm?{v:2}:{})});sp.busy=0;const e=stand({...to,x:to.x,z:to.z});for(const b of crew){const x=e[0]+(b.kid?-.8:0),z=e[1];b.ctl=(m,dt)=>{if(walk(g,m,x,z,1.4,dt,.4)<.6||(m.wt2=(m.wt2||0)+dt)>5)letGo(s,m)}}
    milestone(wk.taxi)};
  const rate=n=>{const w=W();w.rn=Math.min(40,w.rn+1);w.rate+=(n-w.rate)/w.rn};
  const milestone=n=>{if(n===5){ui.banner('سايق معروف','خمس مشاوير، والمكتب صار يطلبك بالاسم','gold',3.4);g.rep(3)}
    if(n===20&&!S().flags.mytaxi){S().flags.mytaxi=1;const c=g.story.s&&g.story.s.d.car;ui.banner('التاكسي صار لك!','عشرين مشوار… والمكتب كتبه باسمك','gold',4.4);g.audio.jingle(true);if(c&&c.type==='taxi'&&!c.owned){g.own(c,'تاكسيّي',900);g.story.s.C=g.story.s.C.filter(q=>q!==c)}else{const p=g.player,[x,z,h]=g.park(p.x,p.z);g.S.cars.push({type:'taxi',rgb:undefined,seed:.4,nick:'تاكسيّي',price:900,fuel:1,hp:100,x,z,yaw:h});}}};
  const taxi=async(c,office)=>{if(g.story.busy)return;if(g.police.stars){ui.toast('خلّص مشكلتك ويا الشرطة أول','lock');return}const r=await g.story.start({id:'taxi',name:'التاكسي',job:1,soft:1,quiet:1,steps:[shift],end:s=>report(s.d,'مشاوير','مشوار')},{car:c,office});return r};
  const report=(D,many,one)=>{if(!D.n)return;ui.banner('خلّص الدوام',`${D.n===1?one+' واحد':D.n===2?'اثنين '+many:ar(D.n)+' '+many} — ${F2(D.sum)} د.ب`,'gold',3.6);if(D.sum>W().best)W().best=D.sum};
  // ================================================================ carrying orders
  let book=[],bt=-99;
  /** something this very place cooks */
  const dish=sh=>{const c=g.cook&&g.cook(sh.pid,sh.id),L=c&&MENU[c];return L&&sh.id!==19?ITEMS[pick(L.slice(0,4))].n:pick(ORD[sh.id])};
  /** three orders from open shops around, each to a house */
  const orders=()=>{const p=g.player;if(g.time-bt<90&&book.length&&book.every(o=>near(o.sh.x,o.sh.z,900)))return book;bt=g.time;book=[];const L=[];for(const id in ORD){const d=g.shopDefs[id];if(d.shut&&d.shut())continue;const sh=T.shop(+id,p.x,p.z,760);if(sh)L.push({...sh,id:+id})}L.sort((a,b)=>a.d-b.d);const car=!!(p.car||g.last&&g.traffic.cars.includes(g.last)&&near(g.last.x,g.last.z,160)),RR=[[110,330],car?[420,1300]:[200,520],car?[1300,2800]:[380,900]];
    for(const[a,b]of RR){for(let i=0;i<14;i++){const sh=L.length?L[Math.floor(R()*R()*L.length)]:null;if(!sh||book.some(o=>o.sh.id===sh.id&&L.length>3))continue;const m=street(sh.x,sh.z,a,b,[5,8]);if(!m)continue;const to=arrive(sh.x,sh.z,m.x,m.z,{foot:1});if(!to||to.len>b*2.6)continue;const cu=pick(CUS);book.push({sh,to,cu,what:dish(sh),pay:Math.round((.7+to.len/1000*.42)*10)/10,len:to.len});break}}return book};
  const place=o=>{const r=road(o.to.e),z=zoneAt(o.to.x,o.to.z).n;return r?r+'، '+z:z};
  /** back behind his counter */
  const home=(s,q,sh)=>{q.act='idle';const x=sh.x+sh.nx*.35,z=sh.z+sh.nz*.35;q.ctl=(m,dt)=>{if(walk(g,m,x,z,1.5,dt,.3)<.5||(m.wt2=(m.wt2||0)+dt)>6)s.remove(m)}};
  const run=async s=>{const D=s.d,p=s.p;Object.assign(D,{n:0,sum:0});let hot=1,bag=0,C=['#c8a06a','#b5121b'],idle=0;const arm=()=>g.things.hold(paper(...C),{side:1,up:.02});
    s.each(()=>{if(bag&&!p.car&&!p.room&&!g.things.h&&p.state==='foot')arm()});s.onBump=(c,f)=>{if(bag&&f>4){hot=Math.max(0,hot-f*.012);if(f>7)ui.toast('حاسب على الطلب!','bag')}};
    for(let o=D.o;;){D.o=o;D.skip=0;const nm=o.sh.name||g.shopDefs[o.sh.id].name,X=o.sh.x+o.sh.nx*1.25-o.sh.nz*.95,Z=o.sh.z+o.sh.nz*1.25+o.sh.nx*.95;
      const cl=s.npc(o.sh.id===12||o.sh.id===3||o.sh.id===23?'cook':'clerk',X,Z,Math.atan2(o.sh.nz,o.sh.nx),{name:nm,act:'idle'}),pb=s.thing(paper(...C),X,-50,Z,0,{shadow:0});g.things.tie(pb,cl,1,{up:.02});
      const got=await visit(s,cl,{t:'خذ الطلب: '+o.what,s:'من «'+nm+'»',label:nm,skip:()=>D.skip});if(!got){s.remove(pb);home(s,cl,o.sh);o=await next(s,o);if(!o)return;continue}
      s.face(p,cl);s.face(cl,p);cl.act='offer';ui.bubble(cl,pick(['تفضّل! حق '+o.cu[1]+'، الله يعطيك العافية','هاك، ولا تتأخّر… '+(HOT.has(o.sh.id)?'حار من النار!':'ينطرونه'),'سلّم على '+o.cu[1]]),3);p.emote='offer';await s.wait(.8);s.remove(pb);bag=1;arm();g.sfx('cloth',.7);p.emote=null;hot=1;await s.wait(.4);home(s,cl,o.sh);
      // on the way
      const car=()=>p.car||g.last&&near(g.last.x,g.last.z,40),lim=(car()?38:55)+o.len/(car()?8.2:3.4),cu=o.cu,ti=HOT.has(o.sh.id)?1:.62;let tm=0,q=null,wait=0;const pt=stand(o.to);
      const r=await visit(s,()=>q||(near(o.to.px,o.to.pz,125)?q=(()=>{const[x,z]=stand(o.to),b=s.npc(cu[0],x,z,o.to.h-PI/2,{name:cu[1],look:{face:cu[2]??undefined}});return b})():null),{x:pt[0],z:pt[1],t:'وصّل الطلب حق '+cu[1],s:()=>place(o)+' — '+F2(o.pay)+' د.ب',label:cu[1],skip:()=>D.skip,tick:dt=>{tm+=dt;hot=Math.max(0,hot-dt/lim*ti*.8);ui.bar(hot);if(p.state==='swim'){hot=0}wait+=dt;return false}});ui.bar(null);void wait;
      if(!r){bag=0;g.things.hold(null);if(q)letGo(s,q);D.sk=(D.sk||0)+1;o=await next(s,o);if(!o)return;continue}
      const fine=hot>.34,tip=Math.round(clamp((hot-.3)/.7,0,1)*(cu[0]==='boy'?.4:.9)*10)/10;s.face(p,q);s.face(q,p);p.emote='offer';q.act='offer';g.sfx('cloth',.6);await s.wait(.7);g.things.hold(null);bag=0;const tb=s.thing(paper(...C),q.x,-50,q.z,0,{shadow:0});g.things.tie(tb,q,1,{up:.02});q.act='talk';p.emote=null;ui.bubble(q,pick(fine?cu[4]:cu[5]),3.2);g.money(o.pay+tip,tip>0?'توصيل وإكرامية '+F2(tip):'توصيل');D.n++;D.sum=Math.round((D.sum+o.pay+tip)*10)/10;const w=W();w.orders++;w.sum=Math.round((w.sum+o.pay+tip)*10)/10;if(fine&&D.n%3===0)g.rep(1,'أهل الفريج يمدحونك');
      if(w.orders===5){ui.banner('مندوب الفريج','خمس طلبات وكلها وصلت','gold',3.2);g.rep(3)}if(w.orders===25){ui.banner('أسرع واحد في الديرة','خمسة وعشرين طلب… هاذي مكافأة الشركة','gold',4);g.money(40,'مكافأة التوصيل');g.rep(4)}
      q.way=null;const q1=q,t1=tb;setTimeout(()=>{t1.kill();s.T=s.T.filter(t=>t!==t1);if(!q1.dead)letGo(s,q1)},5200);await s.wait(1.6);bt=-99;o=await next(s,o)}};
  /** the phone rings with another order */
  const next=async(s,was)=>{const D=s.d;D.o=null;for(;;){s.goal('انطر طلب يديد',D.n?ar(D.n)+' طلبات — '+F2(D.sum)+' د.ب':'الجوال بيرن الحين');await s.wait(2.6);bt=-99;const L=orders().filter(o=>o.sh.id!==was.sh.id||o.what!==was.what);if(L.length){const o=L[Math.min(L.length-1,Math.floor(R()*L.length))];g.sfx('ping',.7);ui.toast(`طلب يديد: ${o.what} — ${F2(o.pay)} د.ب`,'bag');return o}await s.wait(9);if(!orders().length){ui.toast('ما في طلبات في هالمنطقة الحين','bag')}}};
  /** walk up to somebody. q: a person, or a function that gives one as soon as he can be seen */
  const visit=async(s,q,o)=>{const p=s.p,of=typeof q==='function'?q:()=>q;let w=of(),x=w?w.x:o.x,z=w?w.z:o.z,hud=0;const m=s.mark(x,z,{r:.75,h:.5,ah:2.4,y:w?w.y:undefined});g.gps.set(x,z,o.label);try{return await s.until(dt=>{if(o.skip&&o.skip())return-1;w=of();if(w){m.x=x=w.x;m.z=z=w.z;m.y=w.y;if(w.dead)return-1}if(g.gps.t&&(g.gps.t.own||g.gps.t.label!==o.label))g.gps.set(x,z,o.label);if((hud-=dt)<0){hud=.5;s.goal(o.t,typeof o.s==='function'?o.s():o.s)}if(o.tick&&o.tick(dt))return-1;return w&&!p.car&&!p.room&&p.state==='foot'&&hy(w.x-p.x,w.z-p.z)<1.95&&Math.abs(w.y-p.y)<1.6?w:false}).then(r=>r===-1?null:r)}finally{s.unmark(m);g.gps.clear();s.goal('')}};
  const deliver=o=>g.story.busy?null:g.story.start({id:'dlv',name:'وصّل لي',job:1,soft:1,quiet:1,steps:[run],tidy:()=>g.things.hold(null),end:s=>report(s.d,'طلبات','طلب')},{o});
  // ================================================================ hooks and the phone page
  const M={
    begin(){book=[];bt=-99;last=[];W()},
    entered(c){if(c.type==='taxi'&&!g.story.busy&&g.time>(this.ht||0)){this.ht=g.time+240;ui.hint('تبي تشتغل سايق تاكسي؟ دق الهرن {horn} والزباين ييونك',7)}},
    horn(){const c=g.player.car;if(c&&c.type==='taxi'&&!g.story.busy&&!g.police.stars&&!g.cut)setTimeout(()=>{if(g.player.car===c&&g.hornT!==g.time&&!(g.time-(g.hornT??-9)<.2))taxi(c)},30)}};
  g.add(M);
  const taxiMenu=async()=>{const p=g.player,c=p.car,ok=c&&FIT.has(c.type)&&!c.t.sea,own=!!S().lic;const w=W(),i=await ui.menu({title:'التاكسي',sub:w.taxi?`${ar(w.taxi)} مشوار — تقييمك ${ar(w.rate.toFixed(1)).replace('.','٫')} من ٥`:'وصّل الناس، واسمع سوالفهم، وخذ الأجرة',items:[{t:c&&c.type==='taxi'?'ابدأ بهالتاكسي':'اشتغل بهالسيارة',s:ok?(c.nick||c.t.name):'اركب سيارة أول',i:'car',off:!ok},{t:'تاكسي من المكتب',s:own?'يوقّفونه لك يم الرصيف':'يبي رخصة سياقة — من إدارة المرور',i:'key',off:!!p.car||!!p.room||!own},{note:'أو اركب أي تاكسي في الشارع ودق الهرن. السواقة الهادية إكراميتها أكثر، والمستعيل يبيك تدوس.'}]});if(i===0)taxi(c);else if(i===1)taxi(null,1)};
  g.jobs={W,taxi,deliver,orders,taxiMenu,M,street,arrive,stand,letGo,visit,place,F2,PL,
    /** rows for the phone page */
    rows(list,close){const j=J(),w=W(),D=g.story.s&&g.story.s.d,out=[];if(j){out.push({t:'خلّص الدوام',s:j.name+(D.n?` — ${ar(D.n)} لين الحين، ${F2(D.sum)} د.ب`:''),i:'x',f:()=>{close();g.story.quit()}});if(j.id==='dlv')out.push({t:'بدّل الطلب',s:D.o?D.o.what+' — ما أبيه':'',i:'redo',f:()=>{close();D.skip=1}});return out}
      const busy=!!g.story.busy;out.push({t:'سايق تاكسي',s:w.taxi?`${ar(w.taxi)} مشوار — تقييمك ${ar(w.rate.toFixed(1)).replace('.','٫')}`:'٢ إلى ٦ د.ب لكل مشوار، والإكرامية على سواقتك',i:'taxi',f:()=>{if(busy)return ui.toast('خلّص اللي في يدك أول','star');close();taxiMenu()}});
      out.push({t:'توصيل طلبات',s:w.orders?`${ar(w.orders)} طلب وصل`:'من المحلات لين البيوت — مشي ولا بالسيارة',i:'bag',f:()=>{if(busy)return ui.toast('خلّص اللي في يدك أول','star');if(g.player.room)return ui.toast('اطلع برّع أول','exit');const L=orders();list('وصّل لي',L.length?[...L.map(o=>({t:o.what,s:`${g.shopDefs[o.sh.id].name} — ${km(o.sh.d)} عنك، ومنه ${km(o.len)} — ${F2(o.pay)} د.ب`,i:HOT.has(o.sh.id)?'food':'bag',f:()=>{close();deliver(o)}})),'الأكل الحار يبرد في الطريق، فلا تطوّل']:['ما في محلات فاتحة قريبة منك. روح المحرق أو المنامة، وارجع افتح التطبيق.'])}});return out}};
  void TYPES;void wrap;return M}
