# Who says what: joins the lines found by collect.mjs with the cast, and writes want.json [{v,t,s,p}]
# v voice, t text as the game shows it, s text as it is spoken, p pack. python3 script.py spoken.json want.json
import json,re,sys,collections,unicodedata
D=json.load(open(sys.argv[1]));CALLS=D['calls'];LISTS=D['lists'];W=collections.OrderedDict()
MARK=re.compile('[\u064B-\u065F\u0670\u0640\u200c-\u200f\u2011]')
def key(t):
    t=MARK.sub('',t);t=re.sub('[أإآٱ]','ا',t).replace('ى','ي');return ''.join(c for c in t if unicodedata.category(c)[0] in 'LN')
DIG=str.maketrans('٠١٢٣٤٥٦٧٨٩','0123456789')
SAYAS=[('٤٠٠','أربعمية'),('999','تسعة تسعة تسعة'),('٩٩٩','تسعة تسعة تسعة'),('٢٨','ثمانية وعشرين'),('١٤٠','مية وأربعين'),('٥:٠٠','خمس'),('١٣٠٠','ألف وثلاثمية')]
def spoken(t):
    t=re.sub(r'^\((تلفون|لاسلكي|يهمس)\)\s*','',t)
    for a,b in SAYAS:t=t.replace(a,b)
    t=t.replace('«','').replace('»','').replace('—','،').replace('‑',' ').strip();return t
bad=[]
def add(v,t,p,s=None):
    t=t.strip();s=spoken(s or t);k=key(re.sub(r'^\((تلفون|لاسلكي|يهمس)\)\s*','',t))
    if not k or not v:
        if k:bad.append((p,t))
        return
    if re.search(r'[0-9٠-٩{}§]',s):bad.append((p,'DIGIT '+s));return
    W.setdefault((v,k),dict(v=v,t=t,s=s,p=p))
# ------------------------------------------------------------------ the story: (file, place, speaker expression) → voice
S=[
('story1','','يدّتي|y','yadti'),('story1','','جاسم|p|s\\.p','jasim'),('story1','','حمّود|ham|h','hamoud'),('story1','rescue','b|\\?','khal'),('story1','spill','.*','m4'),('story1','souq','b','saleh'),('story1','theft','q','isa'),('story1','souq','q','saleh'),('story1','souq','m','dallal'),('story1','','k','khalid'),('story1','','النوخذة بو راشد','rashid'),
('story2','','p|s\\.p|جاسم','jasim'),('story2','','r','rashid'),('story2','','c\\[0\\]','w3'),('story2','','c\\[2\\]','naham'),('story2','pearl','q','sultan'),('story2','racing','q','sultan'),('story2','','h|حمّود|H2','hamoud'),('story2','','j','jaber'),('story2','','F\\[0\\]','g1'),('story2','','F\\[1\\]','g2'),('story2','','G0|W\\[0\\].*|b','g2'),('story2','','dal','dallal'),('story2','','A\\[2\\]','g1'),('story2','','hq','hamour'),('story2','','sq','saleh'),('story2','','s\\.d\\.o','officer'),('story2','','k','khalid'),
('story3','','y|يدّتي|e\\.yadti','yadti'),('story3','','p|جاسم|s\\.p','jasim'),('story3','','K\\[[024]\\]|k0','kidb'),('story3','','K\\[[135]\\]','kida'),('story3','','اليهال','kida'),('story3','gargee','q','umsalem'),('story3','bridge','q','sultan'),('story3','','hq','hamour'),('story3','','gd|b','g1'),('story3','','k|النقيب خالد|e\\.khalid','khalid'),('story3','','سلطان|e\\.sultan','sultan'),('story3','','h|e\\.ham','hamoud'),
('story3','','o','officer'),('story3','','r|e\\.rashid','rashid'),('story3','','m','naham'),('story3','','e\\.isa','isa'),('story3','','v|e\\.wife|g\\.family\\.bride\\(\\)\\.n','wife*'),('story3','','e\\.umm','umsalem'),('story3','','e\\.seeb','w3'),('story3','','e\\.fahad','fahad'),('story3','','e\\.khal','khal'),('story3','','e\\.sad','g1'),('story3','','e\\.jaber','jaber'),('story3','','t\\.q','m5'),
('wife','','y|يدّتي|r\\.data\\.yadti.*','yadti'),('wife','','me\\(\\)|s\\.p|p','jasim'),('wife','','الممرضة','nurse'),('wife','','c\\.abu','khal'),('wife','','c\\.umm','umm'),('wife','','حمّود','hamoud'),('wife','','.*','wife*'),
('family','','p','jasim'),('family','khattaba|malcha|shofa','c\\.kh','umsalem'),('family','khattaba','q','umsalem'),('family','F0','q|r\\.data\\.yadti','yadti'),('family','hallbook','q','clerk'),('family','','c\\.abu|r\\.data\\.abu','khal'),('family','','c\\.umm','umm'),('family','','c\\.akh','m2'),('family','','h|c\\.her|HER|her','wife*'),('family','shofa','\\?','umm'),
('family','','c\\.bur|r\\.data\\.bur','rashid'),('family','','c\\.shk','shk'),('family','','c\\.ham|ham','hamoud'),('family','','c\\.yad|y|r\\.data\\.yad|r\\.data\\.yadti','yadti')]
WIVES=['wa','wb','wc']  # نورة, زينب, دانة
BYTEXT={'عيل نغنّي… وتعطينا؟':'kida','يا هلا! ما شاء الله، كبرتوا':'m4','لا لا لا! قرقاعون هالأيام':'m6','هاذا القرقاعون! رجّعتوني':'m6','يعني… نصّ نصّ':'m6','أهلين بطلّابي':'m3','صح! السيب، روح':'m3','لا، النهّام هو':'m3','لا، الطوّاش تاجر':'m3','يا حيّ الله عيالي! أول':'f2','خلّيها، عينها على':'f2','ولدي عبدالله كان':'m5','خذوا. خذوا الزبيل':'m5','منو؟! ما عندي شي':'m5','…منو يغنّي؟':'m5','سمّ بالله! مچبوس لحم':'m6','مد إيدك! اللي يستحي':'m5','كل يا جاسم، هاذي صينية':'m4','الفريج كله. كل بيت':'m3','يا هلا بولد الديرة! …يا شباب':'m3','ليش كلّفتوا على روحكم؟ ما':'umm'}
def who(f,at,w,t=''):
    for k,v in BYTEXT.items():
        if t.startswith(k):return v
    for a,b,c,v in S:
        if a==f and (not b or re.match('('+b+')$',at)) and re.fullmatch(c,w):return v
PACK={'bread':'c1','spill':'c1','rescue':'c2','theft':'c3','souq':'c4','pearl':'c5','racing':'c6','barr':'c7','tree':'c8','gargee':'c9','bridge':'c10','TALKS':'c11','final':'c11'}
for x in CALLS:
    f=x['f'][:-3]
    if f not in('story1','story2','story3','wife','family'):continue
    at=(x['in'].split('.')+['',''])[1];p=PACK.get(at,'wed' if f=='family' else 'home')
    for t in x['t']:
        if '{' in t or t.startswith('§'):continue
        v=who(f,at,x['w'].strip("'"),t)
        for u in (WIVES if v=='wife*' else [v]):add(u,t,p)
def L(f,name,line=None):return [(a,t) for a,t,l in LISTS.get(f+'.js',[]) if a.split('.')[0]==name and (line is None or l==line)]
# the married life: questions are hers, answers his
for i,u in enumerate(WIVES):
    for a,t in L('wife','TALK'):
        if re.fullmatch(r'TALK\.\d+\.0',a) or a.endswith('.2') and a.count('.')==4:add(u,t,'home')
    for a,t in L('wife','OWN'):
        if a.startswith(f'OWN.{i}.') and (re.fullmatch(r'OWN\.\d+\.\d+\.0',a) or a.endswith('.2') and a.count('.')==5):add(u,t,'home')
    for a,t in L('wife','SEE'):
        if a.startswith(f'SEE.{i}.'):add(u,t,'home')
    for a,t in L('family','BRIDES'):
        q=a.split('.')
        if q[1]!=str(i):continue
        if q[2] in('joy','dream'):add(u,t,'wed')
        if q[2]=='term':add(u,'وأنا عندي شرط: '+t,'wed')
        if q[2]=='Q' and (q[-1]=='0' and len(q)==5 or q[-1]=='2' and len(q)==7):add(u,t,'wed')
for a,t in L('wife','TALK')+L('wife','OWN'):
    if re.search(r'\.1\.\d\.0$',a):add('jasim',t,'home')
for a,t in L('family','BRIDES'):
    if re.search(r'\.Q\.\d\.1\.\d\.0$',a):add('jasim',t,'wed')
# the grandmother at home
for n in('OLD','YH'):
    for a,t in L('spots',n):add('yadti',t,'home')
for a,t,l in LISTS['wife.js']:
    if a=='T' and l>70:add('yadti',t,'home')
for t in('هلا بو جسوم!','آمر، شعندك؟','لحظة ألبس نعالي!'):add('hamoud',t,'home')
# the chapters' own lists
for a,t in L('story1','say'):
    if a.endswith('.0'):add({'0':'m3','1':'m4','2':'m6'}[a.split('.')[1]],t,'c1')
for a,t in L('story3','SONG'):add('kida',t,'c9')
SW={'فطّوم':'kida','الحارس':'g1','عبّود':'kidb','الهامور':'hamour','نوّور':'kida'}
q={}
for a,t in L('story3','say'):q.setdefault(a.split('.')[1],[]).append(t)
for w,t in q.values():add(SW[w],t,'c9')
# ------------------------------------------------------------------ the street
SAY=collections.OrderedDict()
def put(a,t):SAY.setdefault(a.split('.')[1],[]).append(t)
for a,t,l in LISTS['talk.js']:
    if a.startswith('SAY.') and not re.fullmatch('[mnaelskdxhcruf]{1,3}',t):put(a,t)
for a,t,l in LISTS['fight.js']:
    if a.startswith('SAY.'):put(a,t)
for a,t,l in LISTS.get('harm.js',[]):
    if a.startswith('SAY.'):put(a,t)
MEN,OLD,WOM,KID,WRK=['m1','m2','m3','m4'],['m5','m6'],['f1','f2'],['kida','kidb'],['w1','w2']
ALL=MEN+OLD+WOM+WRK
def deal(k,V,n,p='st'):
    """every line goes to n of the voices in turn"""
    T=SAY[k]
    for i,t in enumerate(T):
        for j in range(min(n,len(V))):add(V[(i+j*max(1,len(V)//n))%len(V)],t,p+'_'+V[(i+j*max(1,len(V)//n))%len(V)])
for k,V,n in(('salam',MEN,2),('salamO',OLD,2),('salamF',WOM,2),('salamFO',['f3'],1),('salamK',KID,2),('salamW',WRK,2),('chat',MEN,1),('chatO',OLD,1),('chatF',WOM,1),('chatFO',['f3'],1),('chatK',KID,1),('chatW',WRK,1),
  ('careful',MEN+OLD+WRK,3),('hit',MEN+OLD+WOM+WRK,4),('scold',MEN+OLD+WOM,3),('flee',MEN+WOM+WRK,4),('bump',MEN+OLD,2),('give',MEN,2),('refuse',MEN,2),('force',MEN+WOM,2),('honk',MEN+WRK,2),('police',['officer','g1'],1),('cop',['officer','g1'],2),('near',['officer','g1'],2),('shop',WRK,2),
  ('medic',['m1','nurse'],1),('fire',['g1','m3'],1),('c999op',['nurse'],1),('radio',['officer'],1)):
    if k in SAY:deal(k,V,n)
for k,V,n in(('hitM',MEN+OLD+WRK,3),('fightM',MEN+WRK,3),('enough',MEN+WRK,3),('sep',MEN+OLD+WRK,3),('hitF',WOM+['f3'],2),('defF',MEN+OLD,2),('hitK',KID,2),('defK',MEN+WOM,2),('house',OLD+['m4'],2),('c999',MEN+WOM,2),('c999a',MEN+WOM,2),('out',['m3','m4','w2','m1'],3),('banned',['m3','m4','w2','m1'],3),('nudge',MEN+OLD+WOM+WRK,4),('crowd',MEN+OLD+WOM,2),('ouch',MEN+OLD+WRK,3),('thanks',MEN+OLD+WRK,3)):
    if k in SAY:deal(k,V,n)
# what a beating leads to, and the officers who fight back
for k,V,n in(('mercy',MEN+OLD+WRK,4),('mercyF',WOM+['f3'],2),('no',MEN+OLD+WRK,3),('noF',WOM+['f3'],3),('dead',MEN+OLD+WOM,3),('dead',['f3'],1),('slain',MEN+OLD+WOM+['f3'],9),('c999k',MEN+WOM,3),('c999r',MEN+WOM+WRK,3),('c999r',WRK,2),('dazed',MEN+OLD+WRK,3),('dazed',WRK,2),
  ('copf',['officer','g1'],2),('copa',['officer','g1'],2),('copz',['officer','g1'],2),('copg',['officer','g1'],2),('got',['officer','g1'],2),('medd1',MEN,4),('medd2',MEN,4),('medd3',MEN,4)):
    if k in SAY:deal(k,V,n)
for k in('rob','robF','guilt'):
    for t in SAY.get(k,[]):add('jasim',t,'me')
for t in('هالمرّة غرامة وتعهّد… المرّة الياية ما بتطلع بهالسهولة. سوق على مهلك.','طلعت بكفالة، والقضية راحت النيابة. والدية ما ترجّع اللي راح… خاف ربك.','مدّيت إيدك على رجال الشرطة. هالمرّة كفالة وتعهّد، والمرّة الياية حبس.','الفلوس رجعت لأصحابها، وعليك غرامة وتعهّد. اشتغل بعرق جبينك أحسن لك.'):add('officer',t,'help')
for t in('يا ويلي يا جاسم… شهالمصيبة؟ تعال البيت، وتوب لربّك يا ولدي.','فشّلتني في الفريج يا جاسم! ربّيتك على هالشي؟'):add('yadti',t,'help')
# conversations of two
PV={'M':[('m1','m3'),('m2','m4')],'O':[('m5','m6')],'F':[('f1','f2')],'W':[('w1','w2')],'K':[('kida','kidb')]};c=collections.Counter();q=collections.OrderedDict()
for a,t,l in LISTS['talk.js']:
    if a.startswith('PAIRS.'):q.setdefault(a.split('.')[1],[]).append(t)
PK=['M']*9+['O']*3+['F']*4+['W']*2+['K']*2
for i,T in enumerate(q.values()):
    k=PK[i];a,b=PV[k][c[k]%len(PV[k])];c[k]+=1
    for j,t in enumerate(T):add((a,b)[j%2],t,'st_'+(a,b)[j%2])
# radio and way finder
H={'deera':'r1','nabd':'r2','bahri':'m5','karak':'m1','halba':'r2'}
for a,t,l in LISTS['talk.js']:
    if a.startswith('HOSTS.') and not re.fullmatch('[mnaelskdxhcruf]{1,3}',t):add(H[a.split('.')[1]],t,'air')
    if a.startswith('WAY.'):add('nav',t,'way')
# ------------------------------------------------------------------ shops: every kind has its keeper's voice
KEEP={0:'w2',1:'w1',2:'w2',3:'m4',4:'m1',5:'m1',6:'m4',7:'m2',8:'w1',9:'w2',10:'m6',11:'m3',12:'m4',13:'m3',14:'f2',15:'m3',16:'m2',17:'m1',18:'m2',19:'m2',20:'m4',37:'m3',24:'m1',25:'m4',26:'m1',27:'w2',28:'f1',29:'f2',30:'m2',32:'m4',33:'w1',35:'w2',36:'fahad',22:'m2',23:'w1'}
for a,t,l in LISTS['trade.js']:
    if a.startswith('HI.'):add(KEEP[int(a.split('.')[1])],t,'shop')
SELL=['m1','m2','m3','m4','m6','w1','w2','f1','f2']
ROLE={51:['w1','w2','m2','m4'],52:['w1'],56:SELL,57:['w2'],62:['m1'],63:['m3'],64:['m3','m4','m1'],66:['w2'],67:['w2'],70:['w2'],73:['m1'],75:['w1'],76:['m2','f2','m1'],80:['m3'],89:['m3'],90:['m3'],92:['m2'],93:['m1'],96:['m2'],100:['m2'],102:['m2'],105:['m4'],107:['m3'],113:SELL}
def near(ln,M):return M[min(M,key=lambda a:abs(a-ln))]
for x in CALLS:
    f=x['f'][:-3];T=[t for t in x['t'] if '{' not in t and not t.startswith('§')];w=x['w'].strip("'")
    if f=='trade':
        for t in T:
            if w=='me' or w=='p' or 'player' in w:add('jasim',t,'me')
            elif 'الله يبارك لك فيه' in t:add('m3',t,'shop')
            else:
                for v in near(x['l'],ROLE):add(v,t,'shop')
    elif f in('life',) or f=='game':
        for t in T:add('jasim',t,'me')
    elif f=='games':
        for t in T:add('m2',t,'shop')
    elif f=='fight':
        for t in T:
            if w in('p','g.player') or 'player' in w:add('jasim',t,'me')
            elif 'جاسم' in t:add('hamoud',t,'me')
            elif w=='q' and ('العفو' in t or 'خلاص' in t):
                for v in('m3','m4','w2','m1'):add(v,t,'shop')
            else:
                for v in('m3','m6'):add(v,t,'st_'+v)
    elif f=='missions':
        for t in T:add('m2',t,'st_m2')
    elif f=='side':
        for t in T:
            r={'D.r':'rashid','r':'rashid','p':'jasim','d':'dallal','last':'m4','C[1]':'naham','o.q':'w1'}.get(w)
            if r:add(r,t,'side' if r!='jasim' else 'me')
            elif 'بو عيسى' in t or 'طلعت' in t or 'الثلج' in t:
                for v in('m3','m4','m6'):add(v,t,'side')
            else:
                for v in('w1','w2'):add(v,t,'side')
    elif f=='jobs':
        for t in T:
            for v in MEN[:3] if 'تاكسي' in t or 'رايح' in t else ['m1','m3']:add(v,t,'taxi')
    elif f=='spots':
        R=[('o.imam','shk'),('v.p','m3'),('p','jasim'),('d.server','m4'),('n.p','*matam'),('r.data.server','m4'),('r.data.cook','m6'),('v.G[v.i].p','*matam'),('r.data.yadti','yadti'),('r.data.nurse','nurse'),('الممرضة','nurse'),('الضابط','officer'),('المدرّب','m4')]
        r=dict(R).get(w)
        for t in T:
            if r=='*matam':
                for v in('m1','m3','m5'):add(v,t,'hall')
            elif r=='jasim':add('jasim',t,'me')
            elif r=='yadti':add('yadti',t,'home')
            elif r:add(r,t,'hall')
            elif 105<=x['l']<=121:add('yadti',t,'home')
            elif w=='q' and 'جسمك' in ' '.join(T)or'ضغطك تمام' in ' '.join(T):add('f1',t,'hall')
            elif 'زيارتين' in t:add('m6',t,'hall')
            elif 155<=x['l']<=167 or x['l']>=186:add('fahad',t,'hall')
            elif 170<=x['l']<=174:add('officer',t,'hall')
            elif 175<=x['l']<=181:add('m4',t,'hall')
            elif x['l']==182:add('m3',t,'hall')
            elif x['l']==183:add('m1',t,'hall')
            else:add('yadti' if w in('q',) else None,t,'hall')
for a,t in L('spots','TALK'):add('shk',t,'hall')
for a,t in L('spots','VISIT'):add('m6',t,'hall')
# fishing: said by the player
for a,t,l in LISTS['fishing.js']:
    if a.startswith('SAY.'):add('jasim',t,'me')
# ------------------------------------------------------------------ passengers of the taxi and customers
PV={'hajja':'f3','stud':'m2','kuwait':'m3','doc':'f1','fly':'m4','cake':'f2','pray':'m6','busy':'m1','souq':'w1','groom':'m2','khat':'umsalem'}
ids={a.split('.')[1]:t for a,t,l in LISTS['jobs.js'] if re.fullmatch(r'WHO\.\d+\.id',a)}
import os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../js/jobs.js')).read();WH=re.findall(r"\{id:'(\w+)',k:'(\w+)'",src);KV={'abaya':'f2','abaya2':'f1','lady':'f1','thobe':'m3','plain':'m4','shmagh':'m3','casual':'m1','worker':'w1','boy':'kidb','girl':'kida','bisht':'m2','cook':'w2','clerk':'m2'}
for a,t,l in LISTS['jobs.js']:
    q=a.split('.')
    if q[0]=='WHO' and q[2] in('hi','talk','bad','ok','late','sad','wed'):
        i=int(q[1]);v=PV.get(WH[i][0],KV.get(WH[i][1],'m1'))
        if t.startswith('>'):add('jasim',t[1:],'taxi')
        elif t.startswith('نور: '):add('kida',t[5:],'taxi')
        else:add(v,t,'taxi')
    if q[0]=='GEN' and q[2] in('hi','talk','bad','ok','late','sad'):
        for v in {'M':['m1','m3'],'F':['f1','f2'],'W':['w1','w2']}[q[1]]:add('jasim' if t.startswith('>') else v,t.lstrip('>'),'taxi')
    if q[0]=='CUS' and len(q)==4 and q[2] in('4','5'):add({'0':'f3','1':'m3','2':'m2','3':'kidb','4':'f1','5':'m4','6':'w1','7':'f2'}[q[1]],t,'taxi')
    if q[0]=='t' and l>100:
        for v in('f1',) if 'نزّلني! ما أبي' in t or 'بنزل هني' in t else ('m1','m3'):add(v,t,'taxi')
    if q[0]=='word':
        for v in('m1','m3','f1','w1'):add(v,t,'taxi')
for a,t,l in LISTS['missions.js']:
    if a.startswith('TALE'):add('hamoud',t,'taxi',t.strip('«»…'))
# ------------------------------------------------------------------ lines with names and numbers are said without them
GEN=[('yadti','home','تسوى الدنيا هالبنت! قوم خذ لها ورد وانت راد البيت.'),('umsalem','wed','أهل البنت ينطرونك. ثوب مكوي، ولا تتأخّر!'),('umsalem','wed','جهّز الدبلة والمهر، وتعال بيتهم المغرب.'),('umsalem','wed','موعدك مع أهلها بعدين أطرّشه لك. البس ثوب وغترة، وإذا يبت لهم حلوى… زيادة خير.'),('jasim','wed','الله يحيّيك يا عمّي.'),('jasim','wed','وهذي حلوى بسيطة من يدّتي.'),
('shk','wed','بسم الله الرحمن الرحيم. يا بنتي، موافقة على زواجچ من جاسم على هالمهر؟'),('khal','wed','زوّجتك بنتي على سنّة الله ورسوله.'),('clerk','wed','محجوزة باسمك. لا تتأخّر على زفّتك!'),('yadti','home','باقي عليك كم شغلة قبل العرس. خلّصها أول يا وليدي.'),
('jasim','me','هاك طلبك، الله يعطيك العافية'),('m4','taxi','تفضّل! الله يعطيك العافية'),('m4','taxi','هاك، ولا تتأخّر… ينطرونه'),('w1','taxi','هاك، ولا تتأخّر… حار من النار!'),('m4','taxi','سلّم عليهم'),('m3','side','عليّ أنا!'),('m4','side','أزيد عليك!'),('m6','side','وأنا أزود بعد!'),('yadti','home','ييب لي شي وياك إذا مرّيت السوق'),('yadti','home','قلت لك شنو أبي! نسيت؟'),('m4','hall','انتبه للسرعة هني'),('hamoud','c6','عدّيت واحد! كمّل يا وحش!'),
('yadti','c9','چيسك مليان، عدّيتها! والحين نام ساعتين يمّه. الفجر وراك.'),('jasim','c11','هاذي حقّچ.'),('yadti','c11','خلّها حقها… ليلة العرس.'),('yadti','home','في الشغل يمّه، ترد بعد الظهر.'),('wife*','home','خلنا نروح مكان حلو!'),('wife*','home','ييب لي شي من السوق، إذا مرّيت.'),('wife*','home','إي والله، نروح.'),('nurse','home','مبروك! بنت مثل القمر، والأم بخير وسلامة.'),('nurse','home','مبروك! ولد مثل القمر، والأم بخير وسلامة.'),('wife*','home','من يوم يومي أبي هالاسم.'),('wife*','home','حلو هالاسم… يا هلا فيك.'),('jasim','home','الحمد لله على سلامتچ.'),('umsalem','c11','البشت لايق عليك. جدّام أهل البنت البسه جذي!'),('kida','c11','عيل نغنّي… وتعطينا؟')]+[('wife*','home',t) for t in('هدّي السرعة! قلبي وقف','مية وعشرين وزيادة؟ جاسم!','مستعيلين على شنو؟','شرطة؟! وقّف الحين!','تأخّرنا! أبوي ينطرني عند الباب.','الفيلم حلو… بس انت نمت في النص!','جاسم! ليش جذي؟ عيب!')]
from duty import DUTY;GEN+=DUTY
for v,p,t in GEN:
    for u in (WIVES if v=='wife*' else [v]):add(u,t,p)
O=list(W.values());json.dump(O,open(sys.argv[2],'w'),ensure_ascii=False,indent=0)
C=collections.Counter();N=collections.Counter();P=collections.Counter()
for r in O:C[r['v']]+=len(r['s']);N[r['v']]+=1;P[r['p']]+=len(r['s'])
print(len(O),'lines',sum(C.values()),'letters, about',round(sum(C.values())/13.5/60),'minutes');print({k:(N[k],C[k]) for k in sorted(C,key=lambda k:-C[k])});print(dict(P))
print('not given:',len(bad));[print('  ',*b) for b in bad[:60]]
