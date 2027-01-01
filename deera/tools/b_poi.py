import sys;sys.path.insert(0,'.')
from geo import *
import collections,pickle,re,unicodedata,difflib,time
import kinds as K
from scipy.spatial import cKDTree
t0=time.time();XY=lambda g:(shapely.get_x(g)-OX,OZ-shapely.get_y(g))
hasar=lambda s:bool(s and re.search('[\u0620-\u06ff]',s));haslat=lambda s:bool(s and re.search('[A-Za-z]',s))
EMO=re.compile('[\U0001F000-\U0001FAFF\u2600-\u27bf\ufe0f\u200d\u200e\u200f\u202a-\u202e®™©]')
ODD=re.compile("[^\u0000-\u024f\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff\u2000-\u206f\u2100-\u214f]")
GR=str.maketrans('ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ','ABEZHIKMNOPTYX')
def bal(s):
    """drop brackets that have no partner, and punctuation at the ends"""
    st=[];bad=set()
    for n,c in enumerate(s):
        if c=='(':st.append(n)
        elif c==')':
            if st:st.pop()
            else:bad.add(n)
    bad|=set(st);s=''.join(c for n,c in enumerate(s) if n not in bad);s=re.sub(r'\(\s*\)','',s);s=re.sub(r'\s+',' ',s)
    return re.sub(r'[<>"]','',s).strip(' -–—,.:;/\\[]"\'')
def clean(s):
    if not s:return''
    s=unicodedata.normalize('NFKC',s).translate(GR);s=EMO.sub('',s)
    if ODD.search(s):s=' '.join(w for w in re.split(r'\s+|,|/',s) if not ODD.search(w))
    s=re.sub(r'\+?\d[\d\s-]{6,}','',s);s=re.sub(r'https?://\S+|www\.\S+|@\S+|#\S+','',s);s=re.sub(r'[_|•·~*]+',' ',s)
    s=re.sub(r'\(?\bclosed\b\)?|\(?\bB\.?S\.?C\.?\b\)?\s*(closed)?|\bS\.?P\.?C\.?\b|\bW\.?L\.?L\.?\b|\bCO\.? ?$','',s,flags=re.I);return bal(s)
def split(s): # one field that holds both languages
    s=clean(s);a=' '.join(re.findall(r"[\u0600-\u06ff][\u0600-\u06ff\s()٠-٩0-9./ـ-]*",s)).strip(' -–/.');l=re.sub(r"[\u0600-\u06ff][\u0600-\u06ff\s()٠-٩./-]*",' ',s);l=bal(l);a=bal(a)
    return (re.sub(r'\s+',' ',a),l) if hasar(s) and haslat(l) and len(l)>2 else ((s,'') if hasar(s) else ('',s))
W=re.compile(r'\b(restaurant|resturant|rest|cafe|coffee|shop|store|stores|bahrain|branch|co|company|w\.?l\.?l|bsc|est|establishment|trading|the|and|al|el|for|of|salon|saloon|center|centre|supermarket|market|cold|cafeteria|kingdom|manama|muharraq|riffa)\b',re.I)
def norm(s):
    s=s.lower();s=re.sub('[\u064b-\u0652\u0640]','',s);s=re.sub('[أإآٱ]','ا',s).replace('ة','ه').replace('ى','ي').replace('ؤ','و').replace('ئ','ي');s=re.sub(r'(مطعم|كافتيريا|براده|برادة|محل|محلات|صالون|مركز|مؤسسه|موسسه|شركه|البحرين|فرع|للتجاره|سوبرماركت|كافيه|مقهي)',' ',s);s=re.sub(r'\bال','',s);s2=W.sub(' ',re.sub(r'[^\w\s]',' ',s));s2=re.sub(r'\s+',' ',s2).strip();return s2 or re.sub(r'\s+',' ',s).strip()
AR={'ا':'','أ':'','إ':'','آ':'','ب':'b','ت':'t','ث':'th','ج':'j','ح':'h','خ':'kh','د':'d','ذ':'th','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d','ط':'t','ظ':'z','ع':'','غ':'g','ف':'f','ق':'k','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'w','ي':'y','ى':'','ة':'','ء':'','ؤ':'w','ئ':'','پ':'b','چ':'ch','گ':'g','ڤ':'v'}
def skel(s):
    s=norm(s)
    if hasar(s):s=''.join(AR.get(c,c if c.isascii() else '') for c in s)
    s=s.replace('q','k').replace('gh','g').replace('ph','f').replace('c','k').replace('v','f').replace('p','b').replace('x','ks');s=re.sub('[aeiou]','',s);s=re.sub(r'(.)\1+',r'\1',s);return re.sub(r'[wyh\s]+','',s)
def sim(a,b):
    if not a or not b:return 0
    if a==b:return 1
    A,B=set(a.split()),set(b.split());j=len(A&B)/max(1,min(len(A),len(B)));return max(difflib.SequenceMatcher(None,a,b).ratio(),.93*j if len(A&B)>1 or (A&B and max(map(len,A&B))>4) else 0)
FA=str.maketrans('\u06cc\u06a9\u06d5\u06c1','\u064a\u0643\u0647\u0647');P=[];stat=collections.Counter()
def add(src,x,z,ar,en,kind,cat,conf,hours=None,oid=None):
    if not(-27000<x<28500 and -23000<z<67000):return
    ar=ar.translate(FA);ar='' if re.search('[\u0679\u0688\u0691\u06d2\u06ba\u06be]',ar) and en else ar
    ar,en=(re.sub(r'^\(\s*(cinema|سينما)\s*\)\s*','',q,flags=re.I).strip() for q in(ar,en))
    if ar.startswith('(ع) '):ar=ar[4:]+' (ع)'
    n=(ar+' '+en).strip()
    k0=kind;kind=K.fix(n,kind)
    if kind is None:stat['fixed away']+=1;return
    if kind!=k0:stat['kind by name']+=1
    if K.BLOCK.search(n):stat['blocked']+=1;return
    if len(re.sub(r'\W','',n))<3:stat['short']+=1;return
    P.append(dict(src=src,x=x,z=z,ar=ar,en=en,k=kind,cat=cat,conf=conf,h=hours,id=oid))
# ---------------------------------------------------------------- OpenStreetMap
t=pq.read_table('../real/osm_points_of_interest.parquet').to_pylist();g=shapely.from_wkb([q['geom'] for q in t]);c=shapely.centroid(g);lon=shapely.get_x(c);lat=shapely.get_y(c);X,Y=T.transform(lon,lat);X=X-OX;Z=OZ-Y
SKIP_AM={'bar','pub','nightclub','casino','parking','shelter','parking_entrance','parking_space','bench','waste_basket','atm','fountain','telephone','recycling','toilets','post_box','taxi','bus_station','ferry_terminal','vending_machine','grave_yard','drinking_water','clock','shower','bicycle_rental','bicycle_parking','social_facility','boat_rental','spa','conference_centre','prison','waste_disposal','stripclub','brothel','love_hotel'}
for q,x,z in zip(t,X,Z):
    ar=clean(q['name_ar']);en=clean(q['name_en']);n=clean(q['name'])
    a0,e0=split(n)
    if not ar:ar=a0
    if not en:en=e0
    if hasar(en) and not hasar(ar):ar,en=en,''
    if hasar(en):en=split(en)[1]
    if ar and not hasar(ar):ar=''
    if not(ar or en):stat['noname']+=1;continue
    s,a,tt=q['shop'],q['amenity'],q['tourism'];nn=ar+' '+en
    if a in SKIP_AM or s in('alcohol','tobacco','e-cigarette','hookah','erotic','massage','vacant'):stat['skip '+str(a or s)]+=1;continue
    k=None;by=K.byname(nn)
    if a in K.OSM_AM:
        k=K.OSM_AM[a]
        if a in('restaurant','cafe','fast_food') and by in(K.KARAK,K.FAST,K.JUICE,K.SWEET,K.BAKERY,K.COFFEE,K.REST):k=by if not(a=='restaurant' and by in(K.COFFEE,K.BAKERY,K.SWEET)) else k
        if a=='community_centre' and re.search('مأتم|ماتم|حسيني|matam|hussain',nn,re.I):k=K.MATAM
        if a=='place_of_worship':k=K.MATAM if re.search('مأتم|ماتم|حسينية|matam',nn,re.I) else K.CHURCH if re.search('church|كنيسة|temple|معبد|cathedral|chapel|gurud|synagogue|krishna|shri|hindu|sikh',nn,re.I) else K.MOSQUE
    elif s:
        k=K.OSM_SHOP.get(s,K.HOUSE)
        if k is None or s in('trade','hairdresser','beauty','general','clothes','department_store'):
            if s=='hairdresser':k=K.LADIES if K.ladies(nn) and not K.gents(nn) else K.BARBER
            elif s=='beauty':k=K.SPICE if by==K.SPICE else K.BARBER if K.gents(nn) else K.LADIES
            elif s=='clothes':k=K.ABAYA if by==K.ABAYA else K.TAILOR if by==K.TAILOR else k
            elif s=='department_store':k=K.SUPER if by==K.SUPER else k
            else:k=by if by is not None else (K.TOOLS if s=='trade' else K.HOUSE)
    elif tt in K.OSM_T:k=K.OSM_T[tt]
    if k is None:stat['osm unmapped '+str(a or s or tt)]+=1;continue
    if k==K.POLICE and re.search('check ?point|نقطة|public security|sea port|headquarters|investigation',nn,re.I):continue
    add('osm',float(x),float(z),ar,en,k,s or a or tt,1.0,q['opening_hours'],q['id'])
print('osm',len(P),time.time()-t0)
# ---------------------------------------------------------------- Overture places (Meta, Microsoft, Foursquare, AllThePlaces)
b,g=load('place',50.33);x,z=XY(g);r=b.select(['id','names','taxonomy','confidence','sources','operating_status']).to_pylist()
spot=collections.Counter((round(a*2),round(c*2)) for a,c in zip(x,z))
for q,a,c in zip(r,x,z):
    cat=(q['taxonomy'] or {}).get('primary');nm=q['names'] or {};cm=dict(nm.get('common') or []);ar,en=split(nm.get('primary') or '')
    if not ar and cm.get('ar') and hasar(cm['ar']):ar=clean(cm['ar'])
    if not en and cm.get('en'):en=clean(cm['en'])
    if cat not in K.OV:stat['ov unmapped']+=1;continue
    if (q['confidence'] or 0)<.55:stat['ov low conf']+=1;continue
    if q['operating_status']=='permanently_closed':continue
    if spot[(round(a*2),round(c*2))]>3:stat['ov city centre']+=1;continue
    if ODD.search((nm.get('primary') or '').translate(GR)) and (K.OV[cat] or 0)>=100:stat['ov foreign']+=1;continue   # schools and the like that belong to another country
    k=K.OV[cat];nn=ar+' '+en;by=K.byname(nn)
    if k in(K.POLICE,K.MARKET,K.CINEMA,K.FUEL,K.MUSEUM,K.LIB,K.CHURCH):stat['ov: only the map is trusted']+=1;continue
    if k in(K.CLINIC,K.HOSP) and re.search(r'\bdr\b|doctor|دكتور|د\.|physician|consultant',nn,re.I):stat['ov person']+=1;continue
    if k is None:k=by
    if k==K.MOSQUE and re.search('مأتم|ماتم|حسينية|matam|ma.?tam',nn,re.I):k=K.MATAM
    if cat=='beauty_salon' or cat=='hair_salon':k=K.BARBER if K.gents(nn) else K.LADIES
    if k in(K.REST,K.COFFEE,K.FAST) and by in(K.KARAK,K.FAST,K.JUICE,K.SWEET,K.BAKERY):k=by
    if (k==K.HOUSE and by is not None and by not in(K.LADIES,K.OFFICE,K.ESTATE)) or (k==K.FASHION and by in(K.ABAYA,K.TAILOR,K.SPICE,K.GOLD,K.OPTIC)) or (k==K.G and by in(K.KARAK,K.SPICE,K.SWEET,K.BUTCHER,K.FISH,K.SUPER,K.JUICE,K.FLOWER,K.COFFEE)):k=by
    if k is None:continue
    if k in(K.FASHION,K.SPICE,K.FLOWER,K.SWEET,K.PHOTO,K.LADIES,K.ABAYA) and (q['confidence'] or 0)<.68:stat['ov home business?']+=1;continue   # pages of people who sell from home
    add('ov',float(a),float(c),ar,en,k,cat,float(q['confidence'] or 0),None,q['id'])
print('with overture',len(P),time.time()-t0)
# ---------------------------------------------------------------- the same place twice
P.sort(key=lambda p:(p['src']!='osm',-p['conf']));pts=np.array([[p['x'],p['z']] for p in P]);tr=cKDTree(pts)
for p in P:p['na'],p['ne'],p['sk']=norm(p['ar']) if p['ar'] else '',norm(p['en']) if p['en'] else '',skel(p['en'] or p['ar'])
keep=[True]*len(P);dup=0
BIG=lambda k:k>=100
for i,p in enumerate(P):
    if not keep[i]:continue
    for j in tr.query_ball_point(pts[i],220 if BIG(p['k']) else 130):
        if j<=i or not keep[j]:continue
        q=P[j];d=np.hypot(*(pts[i]-pts[j]));s=max(sim(p['na'],q['na']),sim(p['ne'],q['ne']));sk=difflib.SequenceMatcher(None,p['sk'],q['sk']).ratio() if p['sk'] and q['sk'] else 0
        near=1-d/260;same=p['k']==q['k'] or {p['k'],q['k']}<={K.REST,K.FAST,K.KARAK,K.COFFEE,K.SWEET,K.BAKERY,K.JUICE} or {p['k'],q['k']}<={K.G,K.SUPER,K.HOUSE} or {p['k'],q['k']}<={K.FASHION,K.ABAYA,K.TAILOR} or {p['k'],q['k']}<={K.HOSP,K.CLINIC}
        cross=bool(p['ar'] and not p['en'] and q['en'] and not q['ar']) or bool(q['ar'] and not q['en'] and p['en'] and not p['ar'])
        if (s>.86 and (same or d<60)) or (s>.72 and same and d<70) or (len(p['sk'])>3 and sk>.82 and same and d<90) or (cross and same and sk>.6 and d<25) or (BIG(p['k']) and p['k']==q['k'] and d<35 and (s>.5 or p['k'] in(K.MOSQUE,K.MALL,K.HOTEL) and d<18)):
            if p['src']=='osm' and q['src']=='osm' and d>45 and s<.97:continue
            keep[j]=False;dup+=1
            if not p['ar'] and q['ar']:p['ar']=q['ar'];p['na']=q['na']
            if not p['en'] and q['en']:p['en']=q['en'];p['ne']=q['ne']
            p['conf']=min(1,p['conf']+.1)
Q=[p for p,k in zip(P,keep) if k]
print('duplicates',dup,'left',len(Q),collections.Counter(p['src'] for p in Q),'arabic names',sum(bool(p['ar']) for p in Q))
c=collections.Counter(p['k'] for p in Q);print({(K.NAMES[k] if k<100 else k):v for k,v in c.most_common()});print(stat.most_common(60))
# ---------------------------------------------------------------- entries that are not places for a game: private homes that somebody listed as a "hotel",
# scribbles, places of other countries, and a few entries filed under the wrong kind
DROP={K.HOTEL:{"hani almandeel villa","بيت بشار-سار","jassim hameed","house","hani royal","grnata 22","pool side","sun homes","chevy's place","home.anisa cousin","khamiry","esmael rasheed","atif swati house","get wafooi","fhjjkk","بيت احمد رشيد","my room","manama","al hoora","omar home","altayeb","game 55 home","b","bondok","مونيكا","faisal ahmed home","arif home","our habitas ras abrouq","ground zero","match point lounge","ruchikoottu family restaurant","ruby star restaurant","best at bahrain","k&t al alawi building","qurtoba building","burj omran","diva","concord bah","dilmunia island","teatro downtown"},
 K.SCHOOL:{"datu arnel datukon nhs","salmabad, bahrain","enmaabh","bridge highway","بوهيميان فاطمة"},K.MALL:{"east riffa, bahrain","dukakeen online shopping","البحرين سيتي سنتر"},K.MOSQUE:{"shikh salman fort","sahat alma'3tem","pcc"},
 K.CLUB:{"3lwan room","alriffa employment","extension of the courtyard","siafa","al matrook"},K.MARKET:{"guardian systems"},K.HOUSE:{"villa"},K.FURN:{"my room"}}
MOVE={"st.paul's marthoma parish":(K.CHURCH,),"bethel christian brethren assembly":(K.CHURCH,),"gravity indoor skydiving":(K.CLUB,),"al saada plastic & detergents":(K.HOUSE,),"ramez discount store":(K.SUPER,),"taylos discount":(K.HOUSE,),
 "halat bu maher health center":(K.CLINIC,"مركز حالة بوماهر الصحي"),"ikns":(K.SCHOOL,"مدرسة ابن خلدون الوطنية","Ibn Khuldoon National School"),"صفحة مدارس الفلاح الخاصة - مملكة البحرين":(K.SCHOOL,"مدارس الفلاح الخاصة")}
n0=len(Q);key=lambda p:(p['en'] or p['ar']).strip().lower();Q=[p for p in Q if key(p) not in DROP.get(p['k'],()) and (p['ar'] or '').strip() not in DROP.get(p['k'],())]
for p in Q:
    m=MOVE.get(key(p)) or MOVE.get((p['ar'] or '').strip())
    if m:
        p['k']=m[0]
        if len(m)>1:p['ar']=m[1]
        if len(m)>2:p['en']=m[2]
print('dropped as homes or scribbles',n0-len(Q))
pickle.dump(Q,open('../data/poi.pkl','wb'));print(time.time()-t0)
