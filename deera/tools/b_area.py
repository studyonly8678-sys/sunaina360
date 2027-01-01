# Geographic database of Bahrain's areas → data/areas.json
# Every row names its source: ov = OpenStreetMap place (Overture divisions), wd = Wikidata, gn = GeoNames,
# ad = addresses of real places (Overture places), lu = named polygon in OpenStreetMap, cl = cluster of mapped buildings.
# Nothing is invented: a name without an open position is listed in MISSING and stays out of the map.
import json,csv,re,math,sys,collections
import numpy as np, pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import Point,Polygon,MultiPolygon,box
from shapely.ops import unary_union,linemerge
from shapely import prepared
S='../data/';GEO='../geo/'
def utm(lon,lat,z0=51.0):
    a=6378137.0;f=1/298.257223563;k0=.9996;e2=f*(2-f);ep=e2/(1-e2)
    p=math.radians(lat);l=math.radians(lon-z0);s=math.sin(p);c=math.cos(p);t=math.tan(p)
    N=a/math.sqrt(1-e2*s*s);T=t*t;C=ep*c*c;A=c*l
    M=a*((1-e2/4-3*e2*e2/64-5*e2**3/256)*p-(3*e2/8+3*e2*e2/32+45*e2**3/1024)*math.sin(2*p)+(15*e2*e2/256+45*e2**3/1024)*math.sin(4*p)-(35*e2**3/3072)*math.sin(6*p))
    return k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120)+500000-455000,2893000-k0*(M+N*t*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720))
def geo(x,z):   # inverse by Newton steps, good to a centimetre
    lon,lat=50.55,26.1
    for _ in range(6):
        X,Z=utm(lon,lat);a,b=utm(lon+1e-4,lat),utm(lon,lat+1e-4)
        J=np.array([[(a[0]-X)/1e-4,(b[0]-X)/1e-4],[(a[1]-Z)/1e-4,(b[1]-Z)/1e-4]]);d=np.linalg.solve(J,[x-X,z-Z]);lon+=d[0];lat+=d[1]
    return round(lon,5),round(lat,5)
def togame(g):
    if g.geom_type=='Polygon':return Polygon([utm(*c[:2]) for c in g.exterior.coords],[[utm(*c[:2]) for c in r.coords] for r in g.interiors])
    return MultiPolygon([togame(p) for p in g.geoms if p.geom_type=='Polygon'])
# --- governorates
GID={'المحافظة الشمالية':0,'المحافظة الجنوبية':1,'محافظة العاصمة':2,'محافظة المحرق':3}
GN=[('المحافظة الشمالية','Northern Governorate'),('المحافظة الجنوبية','Southern Governorate'),('محافظة العاصمة','Capital Governorate'),('محافظة المحرق','Muharraq Governorate')]
GP=[None]*4
for r in pq.read_table(S+'division_area.parquet').to_pylist():
    if r['country']=='BH' and r['subtype']=='region' and r['is_land']:GP[GID[r['names']['primary']]]=togame(wkb.loads(r['geometry'])).buffer(0)
def gov(x,z):
    p=Point(x,z);d=[g.distance(p) for g in GP];i=int(np.argmin(d));return i,d[i]
# --- sources
OV={};WD={};GNM={};LU={}
for r in pq.read_table(S+'division.parquet').to_pylist():
    if r['country']!='BH':continue
    g=wkb.loads(r['geometry']).centroid;OV.setdefault(r['names']['primary'],[]).append(utm(g.x,g.y))
for f in ('w1.csv','w2.csv'):
    for r in csv.DictReader(open(GEO+f)):
        m=re.match(r'Point\(([-\d.]+) ([-\d.]+)\)',r['c'] or '')
        if m:
            for k in (r.get('en'),r.get('ar'),r.get('t')):
                if k:WD.setdefault(k,utm(float(m[1]),float(m[2])))
for l in open(GEO+'gn/BH.txt'):
    p=l.rstrip('\n').split('\t');GNM.setdefault(p[1],utm(float(p[5]),float(p[4])))
for f in ('land','land_use','infrastructure'):
    for r in pq.read_table(S+f+'.parquet',columns=['names','geometry','class']).to_pylist():
        n=r['names']
        if not n or not n['primary']:continue
        g=wkb.loads(r['geometry'])
        for k in [n['primary']]+[v for c,v in (n['common'] or []) if c=='en']:
            if k not in LU or g.area>LU[k].area:LU[k]=g
AD=collections.defaultdict(list);BL=collections.defaultdict(list)
for r in pq.read_table(S+'place.parquet',columns=['geometry','addresses']).to_pylist():
    g=wkb.loads(r['geometry'])
    if g.x<50.25:continue
    x,z=utm(g.x,g.y)
    for a in r['addresses'] or []:
        c=(a.get('locality') or '').strip();f=(a.get('freeform') or '')+' '+c
        if c:AD[c].append((x,z))
        k=re.search(r'\b(?:block|blk|مجمع|بلوك)\s*(?:no\.?|number|#|:|-|رقم)?\s*\.?\s*(\d{3,4})\b',f,re.I)
        if k and 100<=int(k[1])<=1299:BL[int(k[1])].append((x,z))
# --- the areas: (arabic, english, type, source, reach in metres, parent, [spellings in addresses])
# types: c city, t town, v village, d district, f old quarter, i island, n industry and ports, p new development, b open land
A=[
# Capital
('المنامة','Manama','c','ov:المنامة',2600,'',[]),
('سوق المنامة','Manama Souq','f','wd:Manama Souq',420,'المنامة',[]),
('فريج الفاضل','Fareej Al Fadhel','f','wd:Fareej el-Fadhel',230,'المنامة',[]),
('فريج الحطب','Fareej Al Hatab','f','wd:Fareej el-Hatab',200,'المنامة',[]),
('العوضية','Awadhiya','f','wd:Awadhiya, Bahrain',260,'المنامة',[]),
('النعيم','Naim','d','ov:حي النعيم',520,'المنامة',[]),
('رأس رمان','Ras Rumman','d','ov:رأس رمان',420,'المنامة',[]),
('الحورة','Hoora','d','ov:الحورة',560,'المنامة',['Hoora']),
('القضيبية','Gudaibiya','d','ov:القضيبية',600,'المنامة',['Gudebiya','Gudabiya']),
('السلمانية','Salmaniya','d','ov:السلمانية',560,'المنامة',[]),
('السقية','Segaya','d','ov:السقية',380,'المنامة',[]),
('العدلية','Adliya','d','ov:Adliya',560,'المنامة',['Adliya','Adliyah','Adlyia','Manama, Adliya']),
('القفول','Gufool','d','ov:القفول',480,'المنامة',[]),
('السويفية','Suwayfiyah','d','ov:Suwayfiya',520,'المنامة',[]),
('الماحوز','Mahooz','d','ov:الماحوز',420,'المنامة',['Al Mahooz']),
('بوعشيرة','Bu Ashira','d','ov:بوعشيرة',360,'المنامة',['Town BU ASHIRA, Block 332']),
('بوغزال','Bu Ghazal','d','ov:بوغزال',420,'المنامة',[]),
('الغريفة','Ghuraifa','d','ov:الغريفة',440,'المنامة',[]),
('أم الحصم','Umm Al Hassam','d','ov:أم الحصم',620,'المنامة',['Um Al Hassam','Um Al Hassan']),
('الجفير','Juffair','d','ov:الجفير',640,'المنامة',['Juffair','AlJuffair','JUFFAIR']),
('الفاتح','Al Fateh','d','ov:الفاتح',560,'المنامة',[]),
('ميناء سلمان','Mina Salman','n','ov:ميناء سلمان',900,'المنامة',[]),
('المنطقة الدبلوماسية','Diplomatic Area','d','ov:المنطقة الدبلوماسية',560,'المنامة',['Diplomatic Area, Manama']),
('مرفأ البحرين المالي','Bahrain Financial Harbour','p','ov:مرفأ البحرين المالي',380,'المنامة',[]),
('خليج البحرين','Bahrain Bay','p','wd:Bahrain Bay',620,'المنامة',['Bahrain Bay']),
('جزيرة الريف','Reef Island','p','lu:جزيرة الريف',650,'المنامة',[]),
('السيف','Seef','d','ov:السيف',1050,'',['Seef','Seef District','Al Seef','AL SEEF','Al Seef District','Seef district','Seef, Bahrain','ضاحية السيف','SEEF District','Alseef District','Alseef','Al seef','Seef Distric']),
('السنابس','Sanabis','v','ov:السنابِس',520,'',['Sanabis','السنابس','Sanbis']),
('الديه','Daih','v','ov:الدِّيْهْ',360,'',['الديه']),
('كرباباد','Karbabad','v','ov:كرباباد',420,'',['Karbabad']),
('القلعة','Al Qala','v','ov:القلعة',520,'',['القلعة']),
('البرهامة','Burhama','v','ov:البرهامة',420,'',[]),
('الصالحية','Salihiya','v','ov:الصالحية',360,'',['Salhiya']),
('الزنج','Zinj','v','ov:الزنج',560,'',[]),
('البلاد القديم','Bilad Al Qadeem','v','ov:البلاد القديم',420,'',[]),
('الخميس','Khamis','v','wd:Khamis',360,'',[]),
('طشان','Tashan','v','ov:طشان',340,'',['طشان']),
('أبو بهام','Abu Baham','v','ov:أَبُو بَهَام',260,'',[]),
('عذاري','Adhari','v','ov:قرية عذاري',680,'',['عذاري']),
('المصلى','Musalla','v','ov:المُصلى',300,'',['المصلى','Al Musalla']),
('السهلة الجنوبية','South Sehla','v','ov:السهلة الجنوبية',360,'',['South Sehla']),
('جدحفص','Jidhafs','t','ov:جِدحفص',760,'',['جد حفص','Jidhafs','Jidḩafş']),
('عين الدار','Ain Al Dar','d','ov:عين الدار',300,'جدحفص',[]),
('مروزان','Marwazan','d','ov:مروزان',280,'جدحفص',[]),
('مني','Mani','d','ov:مني',280,'',[]),
('النبيه صالح','Nabih Saleh','i','lu:Nabih Saleh',900,'',[]),
('توبلي','Tubli','t','ad:توبلي',1500,'',['توبلي','Tubli','Tubli 713','Tubli,','Tubli, Manama']),
('الكورة','Kawarah','v','ov:الكورة',480,'',[]),
('جد علي','Jid Ali','v','ov:جدعلي',620,'',['جد علي','Jid Ali','Jidd Ali']),
('جرداب','Jurdab','v','ov:جرداب',560,'',['جرداب','Jerdab']),
('سند','Sanad','v','ov:سند',900,'',['سند','Sanad','هورة سند']),
('العكر','Eker','v','ov:آل إيكر',860,'',['العكر الشرقي','العكر الغربي','WEST AKER','Al Eker']),
('المعامير','Ma\'ameer','v','ov:المعامير',900,'',['المعامير','Ma\'amir','Ma’Ameer']),
('سترة','Sitra','t','ad:سترة',2600,'',['سترة','Sitra','Sitra, Bahrain']),
('مهزة','Mahazza','v','ov:مهزة',520,'سترة',['مهزة']),
('مركوبان','Markuban','v','ov:مركوبان',360,'سترة',['مرقوبان','Murqoban']),
('القرية (سترة)','Al Qarya (Sitra)','v','ov:القرية (سترة)',620,'سترة',['القرية','Al Qaryah (Sitra)']),
('الخارجية','Al Kharijiya','v','ov:الخارجية',460,'سترة',['الخارجية']),
('واديان','Wadyan','v','ov:واديان',460,'سترة',['واديان']),
('أبو العيش','Abul Aish','v','ov:أبو العيش',330,'سترة',['ابو العيش']),
('سفالة','Sufala','v','ov:سفالة',460,'سترة',['سفالة']),
('حالة أم البيض','Halat Umm Al Baidh','v','ad:أم البيض',420,'سترة',['أم البيض']),
('الحمرية','Al Hamriya','d','ad:الحمرية',320,'سترة',['الحمرية']),
('منطقة سترة الصناعية','Sitra Industrial Area','n','ad:منطقة سترة الصناعية',1100,'سترة',['منطقة سترة الصناعية','Sitra Industrial Area','Mahazzah sitra industrial area']),
('شرق سترة','East Sitra','p','cl:9250,1250',1500,'سترة',[]),
# Muharraq
('المحرق','Muharraq','c','ov:المحرق',1700,'',['المحرق','Muharraq','Al Muharraq','MUHARRAQ','Muharraq Town','Al-Muharraq']),
('المحرق القديمة','Old Muharraq','f','wd:Bahrain Pearling Trail',620,'المحرق',[]),
('حالة بو ماهر','Halat Bu Maher','v','wd:Halat Bu Maher',420,'المحرق',[]),
('البسيتين','Busaiteen','t','ov:بسيتين',1300,'',['البسيتين','Busaiteen','Busaiteen, Kingdom of Bahrain']),
('الساية','Al Sayh','d','ad:الساية',900,'البسيتين',['الساية','Al Sayh']),
('الدير','Al Dair','v','ov:الدير',900,'',['الدير','Dair']),
('سماهيج','Samaheej','v','ov:سماهيج',800,'',['سماهيج','Samaheej']),
('قلالي','Galali','v','ov:قلالي',1200,'',['قلالي','Galali','Qalali','GiLALI']),
('عراد','Arad','t','ov:عراد',1500,'',['عراد','Arad']),
('حالة النعيم','Halat Al Naim','v','wd:Halat Nuaim',420,'',[]),
('حالة السلطة','Halat Al Seltah','v','ov:ﺣﺎﻟﺔ اﻟﺳﻟطﺔ',420,'',[]),
('الحد','Hidd','t','ov:الحد',1500,'',['الحد','Hidd','Al Hidd','AL HIDD','Al-Ḩidd','Alhidd']),
('شرق الحد','East Hidd','p','wd:East Hidd City',1300,'الحد',[]),
('دلمونيا','Dilmunia','p','ov:دلمونيا',900,'',[]),
('جزر أمواج','Amwaj Islands','p','ov:جزر أمواج',1700,'',['أمواج','Amwaj','Amwaj Island','AMWAJ ISLANDS']),
('جزيرة تالا','Tala Island','p','lu:جزيرة تالا',420,'جزر أمواج',[]),
('ديار المحرق','Diyar Al Muharraq','p','wd:Diyar Al Muharraq',2400,'',['Diyar Al Muharraq']),
('مراسي البحرين','Marassi Al Bahrain','p','ad:Marassi',620,'ديار المحرق',['Marassi','Marassi Al Bahrain','Marassi al Bahrain']),
('مطار البحرين الدولي','Bahrain International Airport','n','lu:مطار البحرين الدولي',1500,'',[]),
('مدينة سلمان الصناعية','Salman Industrial City','n','lu:مدينة سلمان الصناعية',2400,'',[]),
('ميناء خليفة بن سلمان','Khalifa Bin Salman Port','n','lu:ميناء خليفة بن سلمان',1100,'',[]),
('منتزه خليفة بن سلمان','Khalifa Bin Salman Park','b','lu:منتزه الأمير خليفة بن سلمان',420,'الحد',[]),
# Northern
('مدينة سلمان','Salman City','c','ov:المدينة الشمالية',2600,'',['المدينة الشمالية']),
('الشريبة','Al Shuraybah','d','ov:Ash Shuraybah',600,'مدينة سلمان',[]),
('البديع','Budaiya','t','ov:البديع',1300,'',['البديع','Al Budayyi‘']),
('الدراز','Diraz','v','ov:الدراز',900,'',['الدراز','Diraz']),
('بني جمرة','Bani Jamra','v','ov:بني جمرة',620,'',['بني جمرة','Bani Jamra']),
('القرية','Al Qurayyah','v','ov:القرية',620,'',['القريية','Alqurayyah','Al Qurayyah']),
('المرخ','Al Markh','v','ov:المرخ',760,'',['المرخ']),
('مقابة','Muqaba','v','ov:مقابة',560,'',['مقابة']),
('باربار','Barbar','v','ov:باربار',860,'',['باربار','Barbar']),
('جنوسان','Jannusan','v','ov:جنوسان',620,'',['جنوسان','Jannusan','Jannūsān','Janusan']),
('جد الحاج','Jid Al Haj','v','ov:جد الحاج',520,'',['جد الحاج']),
('كرانة','Karrana','v','ov:كرانة',560,'',['كرانة']),
('حلة عبد الصالح','Hillat Abdul Saleh','v','ov:حلة عبد الصالح',360,'',[]),
('المقشع','Maqsha','v','ov:المقشع',460,'',['المقشع','Al Magshaa']),
('أبو صيبع','Abu Saiba','v','ov:أبو صيبع',460,'',['أبو صيبع']),
('الشاخورة','Shakhura','v','ov:الشاخورة',520,'',['الشاخورة']),
('الحجر','Al Hajar','v','ov:الحَجَرْ',320,'',[]),
('القدم','Al Qadam','v','ov:القدم',380,'',['القدم','AlQadam']),
('جبلة حبشي','Jeblat Hebshi','v','ov:جبلة حبشي',460,'',['جبلة حبشي','Jeblat Hebshi']),
('السهلة الشمالية','North Sehla','v','ov:السهلة الشمالية',420,'',['السهلة الشمالية']),
('أبو قوة','Bu Quwa','v','ov:أبو قوة',760,'',['بوقوة','Bu Quwah']),
('سار','Saar','v','ov:سار',1700,'',['سار','Saar','Sar']),
('الجنبية','Janabiyah','v','ov:الجَنَبِيَة',1500,'',['الجنبية','Janabiyah','Janabiya','Aljanabiyah','Al Janabiyah']),
('الجسرة','Jasra','v','ad:الجسرة',1100,'',['الجسرة','Jasrah']),
('الهملة','Hamala','v','ov:الهملة',1700,'',['الهملة','Hamala','Al Hamala','Hamala 1014']),
('اللوزي','Al Lawzi','d','ad:اللوزي',620,'',['اللوزي']),
('دمستان','Dumistan','v','ov:دِمِسْتان',760,'',['دمستان']),
('كرزكان','Karzakan','v','ov:كرزكان',760,'',['كرزكان']),
('المالكية','Malkiya','v','ov:المالكية',860,'',['المالكية','Malkiya']),
('صدد','Sadad','v','ov:صدد',760,'',['صدد','Sadad']),
('شهركان','Shahrakan','v','ov:شَهْرَكَّان',760,'',['شهركان']),
('دار كليب','Dar Kulaib','v','ov:دار كليب',1000,'',['دار كليب','Dar Kulaib','Dar Kulayb']),
('مدينة حمد','Hamad Town','c','ov:مدينة حمد',2700,'',['مدينة حمد','Hamad Town','HAMAD TOWN BAHRAIN','مدينة جمد']),
('بوري','Buri','v','ov:بوري',860,'',['بوري']),
('عالي','A\'ali','t','ov:عالي',1700,'',['عالي','A\'ali','A\'Ali','Aali','Aali Village']),
('هورة عالي','Hoorat A\'ali','d','ad:هورة عالي',620,'عالي',['هورة عالي']),
('سلماباد','Salmabad','v','ov:سلماباد',1200,'',['سلماباد','Salmabad','SALMABAD','إسكان سلماباد']),
('جزر نورانا','Nurana Islands','p','wd:Nurana Islands',1100,'',[]),
('جزيرة أم الصبان','Umm As Sabaan Island','i','wd:Umm as Sabaan',420,'',[]),
('جزيرة جدة','Jidda Island','i','lu:جزيرة جدة',520,'',[]),
('جزيرة أم النعسان','Umm Al Nasan Island','i','lu:جزيرة أم النعسان',2800,'',[]),
('جسر الملك فهد','King Fahd Causeway','n','lu:جزيرة الملك فهد',700,'',['جسر الملك فهد']),
# Southern
('الرفاع','Riffa','c','ov:الرفاع',2600,'',[]),
('الرفاع الشرقي','East Riffa','d','ad:الرفاع الشرقي',1000,'الرفاع',['الرفاع الشرقي','East Riffa','East riffa']),
('الرفاع الغربي','West Riffa','d','ad:الرفاع الغربي',1000,'الرفاع',['الرفاع الغربي','West Riffa','West riffa']),
('الرفاع الشمالي','North Riffa','d','ad:الرفاع الشمالي',620,'الرفاع',['الرفاع الشمالي']),
('بوكوارة','Bu Kowara','d','ad:بو كوارة',760,'الرفاع',['بو كوارة','Bu Kuwarah','Bu Kawara','Riffa/BuKuwarah 913']),
('البحير','Al Buhair','d','ad:الرفاع البحير',860,'الرفاع',['الرفاع البحير']),
('الحجيات','Al Hajiyat','d','ad:الحجيات',860,'الرفاع',['الحجيات','Riffa Al Hajiyaat','Riffa Hajiyaat']),
('وادي السيل','Wadi Al Sail','d','ad:وادي السيل',820,'الرفاع',['وادي السيل']),
('جاري الشيخ','Jary Al Shaikh','d','ad:جاري الشيخ',760,'الرفاع',['جاري الشيخ']),
('الحنينية','Al Hunainiya','b','ad:الحنينية',620,'الرفاع',['الحنينية']),
('سويدرة','Suwaidrah','d','ad:سويدرة',420,'',['سويدرة']),
('المزروعية','Al Mazrowiah','d','ad:المزروعية',820,'',['المزروعية','Al Mazroeyah 943']),
('سافرة','Safrah','d','ad:سافرة',620,'',['سافرة']),
('الرفاع فيوز','Riffa Views','p','lu:الرفاع ڤيوز',900,'',[]),
('النويدرات','Nuwaidrat','v','ov:النويدرات',860,'',['النويدرات','Nuwaidrat','Nuwidrat']),
('مدينة عيسى','Isa Town','c','ov:مدينة عيسى',1700,'',['مدينة عيسى','Isa Town','Isa town']),
('مدينة زايد','Zayed Town','t','ov:Zayed Town',600,'',['مدينة زايد','Zayed Town']),
('المنطقة التعليمية','Education Area','d','ov:Education Zone',520,'مدينة عيسى',[]),
('عوالي','Awali','t','ov:عوالي',1300,'',['عوالي','`Awali']),
('مصفاة البحرين','Bahrain Refinery','n','lu:مصفاة نفط البحرين',1400,'',[]),
('راس زويد','Ras Zuwayed','n','ad:راس زويد',1500,'',['راس زويد','Ras Zuwayed, Bahrain','Ras zuwayed']),
('ألبا','Alba','n','lu:محطة توليد الطاقة ألبا',1100,'',[]),
('الحسي','Al Hassi','n','ad:الحسي',620,'',['الحسي']),
('عسكر','Askar','v','ov:عسكر',1500,'',['عسكر','Askar','ASKAR','`Askar','Askar 952','Asker - عسكر']),
('جو','Jaw','v','ov:جو',1300,'',['جو']),
('مدينة خليفة','Khalifa Town','p','cl:5620,18480',900,'',[]),
('الدور','Al Dur','v','gn:Ad Dūr',1400,'',['Al Dur']),
('الصخير','Sakhir','b','wd:Sakhir',3200,'',['Sakhir']),
('هورة عنقة','Hoorat Inqa','b','ad:هورة عنقة',1300,'',['هورة عنقة']),
('الزلاق','Zallaq','t','ov:الزلاق',1500,'',['الزلاق','Zallaq','alzallaq','Al Zallaq']),
('الوسمية','Al Wasmiyah','b','gn:Al Wasmīyah',1000,'',[]),
('العرين','Al Areen','b','gn:Al ‘Arīn',2200,'',['Al Arin']),
('بلاج الجزائر','Al Jazayer Beach','b','wd:رَأْس اَلْجَزَائِر',1700,'',[]),
('أم جدر','Umm Jidr','b','gn:Umm Jidr',1500,'',[]),
('جبل الدخان','Jabal Al Dukhan','b','wd:Mountain of Smoke',2200,'',[]),
('القارة','Al Qarah','b','ad:القارة',1200,'',['القارة']),
('الممطلة','Al Mamtalah','b','gn:Al Mamţalah',2400,'',[]),
('الرميثة','Al Rumaitha','b','gn:Ar Rumaythah',2200,'',[]),
('جسيرة','Jusayrah','b','gn:Jusayrah',2400,'',['الجسيرة']),
('قاعدة الشيخ عيسى الجوية','Isa Air Base','n','wd:Isa Air Base',2600,'',[]),
('درة البحرين','Durrat Al Bahrain','p','wd:Durrat Al Bahrain',2600,'',['درة البحرين']),
('درة مارينا','Durrat Marina','p','cl:5644,31856',900,'درة البحرين',[]),
('رأس البر','Ras Al Barr','b','wd:Ra’s al Barr',2600,'',[]),
('جزيرة حوار','Hawar Island','i','lu:جَزِيرَة حَوَار',9000,'',['Al Jemailiya']),
('سواد الشمالية','Suwad Al Shamaliyah','i','lu:سُوَاد اَلشَّمَالِيَّة',1400,'',[]),
('سواد الجنوبية','Suwad Al Janubiyah','i','lu:سُوَاد اَلْجَنُوبِيَّة',2200,'',[]),
('ربض الشرقية','Rubud Al Sharqiyah','i','lu:رَبَض اَلشَّرْقِيَّة',1000,'',[]),
('ربض الغربية','Rubud Al Gharbiyah','i','lu:رَبَض اَلْغَرْبِيَّة',900,'',[]),
('محزورة','Muhazwarah','i','lu:أمحزوزة',600,'',[]),
('أم جني','Umm Jinni','i','lu:أم جني',380,'',[]),
('الحجيات (حوار)','Al Hajiyat Islands','i','lu:الحجيات',700,'',[]),
('جزر بو سداد','Busadad Islands','i','wd:جُزُر بُو سَدَاد',600,'',[]),
('جزر الوكور','Al Wukur Islands','i','gn:Juzur al Wukūr',500,'',[]),
('جزيرة عجيرة','Ajirah Island','i','gn:Jazīrat ‘Ajīrah',400,'',[]),
('جزيرة مشتان','Mashtan Island','i','lu:جزيرة مشتان',300,'',[]),
('حالة نون','Halat Noon','i','lu:حَالَة نُون',250,'',[]),
('جزر الدار','Al Dar Islands','i','lu:جزر الدار',350,'',[]),
('جزيرة الشيخ','Al Shaikh Island','i','gn:Jazīrat ash Shaykh',250,'',[]),
('جزيرة يعصوف','Yasuf Island','i','gn:Jazīrat Ya‘şūf',300,'',[]),
('قطعة جرادة','Jarada Island','i','lu:قطعة جرادة',400,'',[]),
('جزيرة الساية','Al Sayah Island','i','lu:جزيرة السايا',200,'',[]),
('قصار القليعة','Qassar Al Qulaiah','i','wd:Qassar al Qulay`ah',350,'',[]),
]
# housing on ground reclaimed after the boundary polygons were drawn: belongs to the governorate of its parent town
OWNGOV={'شرق سترة':2,'حالة أم البيض':2};SHAPE={'مدينة حمد':(7,950)}
MISSING=['المنطقة التجارية المركزية (المنامة)','فريج الحمام','فريج المخارقة','فريج مشبر','مدينة خليفة (الموقع مستنتج من تجمّع البيوت الجديد جنوب غربي جو)']
def centroid(g):
    c=g.centroid;return utm(c.x,c.y)
def med(P):
    X=sorted(p[0] for p in P);Z=sorted(p[1] for p in P);return X[len(X)//2],Z[len(Z)//2]
L=[];bad=0
for i,(ar,en,t,src,r,par,al) in enumerate(A):
    k,n=src.split(':',1);poly=None
    try:
        if k=='ov':p=OV[n][0]
        elif k=='wd':p=WD[n]
        elif k=='gn':p=GNM[n]
        elif k=='ad':p=med(AD[n])
        elif k=='cl':p=tuple(map(float,n.split(',')))
        elif k=='lu':
            g=LU[n]
            if g.geom_type in('Polygon','MultiPolygon'):poly=togame(g)
            p=centroid(g)
    except KeyError:print('NO SOURCE',ar,src);bad+=1;continue
    pts=[q for a in al for q in AD.get(a,[])];m=med(pts) if len(pts)>=8 else None
    if m and math.hypot(m[0]-p[0],m[1]-p[1])>1600:print('far from its addresses:',ar,[round(v) for v in p],[round(v) for v in m],len(pts))
    L.append(dict(ar=ar,en=en,t=t,src=src,r=r,par=par,p=p,pts=pts,poly=poly,g=(OWNGOV[ar],0) if ar in OWNGOV else gov(*p)))
print('areas',len(L),'without source',bad);N=len(L)
ix={a['ar']:i for i,a in enumerate(L)};assert len(ix)==N,'double name'
# --- which area does each 100 m square belong to
X0,Z0,ST,W,H=-27000,-23000,100,580,900
land=np.load(S+'landr.npy');land=np.asarray(land)[:9000,:5800].reshape(900,10,580,10).max((1,3))>0
gr=np.full((H,W),255,np.uint8)
xs=X0+ST*(np.arange(W)+.5);zs=Z0+ST*(np.arange(H)+.5)
from shapely import contains_xy
GX,GZ=np.meshgrid(xs,zs)
for i,g in enumerate(GP):gr[contains_xy(g,GX,GZ)]=i
# squares on land but outside the polygons (new reclaimed ground): nearest governorate
from scipy.ndimage import distance_transform_edt,binary_dilation
d,(iz,jx)=distance_transform_edt(gr==255,return_indices=True);near=gr[iz,jx];g2=np.where((gr==255)&(d<=25),near,gr)
P=np.array([a['p'] for a in L]);R=np.array([a['r'] for a in L],float);AG=np.array([a['g'][0] for a in L])
lab=np.zeros((H,W),np.uint8);best=np.full((H,W),1e9)
par=np.array([ix.get(a['par'],-1) for a in L])
child=set(par[par>=0])
for i,a in enumerate(L):
    dd=np.hypot(GX-P[i][0],GZ-P[i][1])/R[i]
    if a['ar'] in SHAPE:       # a long town: several centres, found from its addresses
        k,r=SHAPE[a['ar']];from scipy.cluster.vq import kmeans2
        Q_=np.array([q for q in a['pts'] if abs(q[0]-P[i][0])<1700 and abs(q[1]-P[i][1])<7800],float);ce=kmeans2(Q_,k,seed=3,minit='++')[0];print(a['ar'],'centres',ce.round().tolist())
        dd=np.min([np.hypot(GX-x,GZ-z)/r for x,z in ce],0)
    if i in child:dd=dd*1.0+1.02      # a city only takes what none of its districts reaches
    if a['poly'] is not None and a['t'] in 'inp':
        m=contains_xy(a['poly'].buffer(60),GX,GZ);dd=np.where(m,.05,dd+.6)
    elif a['t']=='i':dd=dd*.04
    lim=2.05 if i in child else .05 if a['t']=='i' and a['poly'] is None else 1.25
    ok=(dd<lim)&((g2==AG[i])|(a['t']=='i')|(a['ar'] in OWNGOV))
    m=ok&(dd<best);best[m]=dd[m];lab[m]=i+1
# real addresses vote inside 350 m
from scipy.spatial import cKDTree
pp=[(q,i) for i,a in enumerate(L) for q in a['pts'] if math.hypot(q[0]-P[i][0],q[1]-P[i][1])<max(1800,R[i]*2.2)]
T=cKDTree([q for q,_ in pp]);own=np.array([i for _,i in pp])
iz,jx=np.nonzero(land);Q=np.c_[xs[jx],zs[iz]];dk,ik=T.query(Q,k=7,distance_upper_bound=350)
chg=0
for n in range(len(Q)):
    v=collections.Counter(own[j] for j,dq in zip(ik[n],dk[n]) if dq<350)
    if not v:continue
    a,c=v.most_common(1)[0];cur=int(lab[iz[n],jx[n]])-1
    if c>=3 and a!=cur and not(cur>=0 and L[cur]['t'] in 'vdf' and best[iz[n],jx[n]]<.62) and AG[a]==g2[iz[n],jx[n]] and not(cur>=0 and L[cur]['poly'] is not None) and not(a in child and cur>=0 and par[cur]==a):lab[iz[n],jx[n]]=a+1;chg+=1
print('squares moved by address votes',chg)
keep=binary_dilation(land,iterations=2);lab[~keep]=0
print('land squares',int(land.sum()),'named',int((land&(lab>0)).sum()))
cnt=np.bincount(lab[land].ravel(),minlength=N+1)
np.save(GEO+'lab.npy',lab);np.save(GEO+'gov.npy',g2)
# --- block numbers ("مجمع"): median of the addresses that carry the number, outliers dropped
bl=[]
for b,Pn in sorted(BL.items()):
    m=med(Pn);near=[q for q in Pn if math.hypot(q[0]-m[0],q[1]-m[1])<500]
    bl.append((b,*[round(v) for v in med(near)],len(near)) if near else None)
bl=[b for b in bl if b]
def hood(b):   # most common first digit of the other blocks around
    v=collections.Counter()
    for o in bl:
        d=math.hypot(o[1]-b[1],o[2]-b[2])
        if o is not b and d<1600:v[o[0]//100]+=o[3]
    return v.most_common(1)[0][0] if v else None
ok=[b for b in bl if (b[3]>=2 and hood(b) in(None,b[0]//100)) or hood(b)==b[0]//100]
print('blocks',len(bl),'kept',len(ok))
# --- inland borders between the governorates
bd=[]
for i in range(4):
    for j in range(i+1,4):
        c=GP[i].boundary.intersection(GP[j].buffer(1.5))
        if c.is_empty:continue
        m=linemerge(c) if c.geom_type=='MultiLineString' else c
        for l in (m.geoms if hasattr(m,'geoms') else [m]):
            if l.geom_type=='LineString' and l.length>250:bd.append([round(v) for p in l.simplify(12).coords for v in p])
print('border lines',len(bd),'points',sum(map(len,bd))//2)
# --- label picture as runs: (label, length) pairs, row by row
AB='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def uv(n):
    o=''
    while True:
        c=n&31;n>>=5
        o+=AB[c|(32 if n else 0)]
        if not n:return o
f=lab.ravel();cut=np.flatnonzero(np.diff(f))+1;st=np.r_[0,cut];ln=np.diff(np.r_[st,len(f)]);run=''.join(uv(int(f[a]))+uv(int(n)) for a,n in zip(st,ln))
print('runs',len(st),'bytes',len(run))
out=[]
for i,a in enumerate(L):
    lo,la=geo(*a['p']);out.append(dict(ar=a['ar'],en=a['en'],t=a['t'],g=a['g'][0],x=round(a['p'][0]),z=round(a['p'][1]),lon=lo,lat=la,r=a['r'],up=int(par[i]),src=a['src'].split(':')[0],b=int(a['poly'] is not None),n=int(cnt[i+1])))
json.dump(dict(gov=[dict(ar=x,en=y,km2=round(p.area/1e6,1)) for (x,y),p in zip(GN,GP)],areas=out,missing=MISSING,grid=dict(x0=X0,z0=Z0,step=ST,w=W,h=H),runs=run,blocks=[b[:3] for b in ok],borders=bd),open(GEO+'mid.json','w'),ensure_ascii=False)
for i,a in enumerate(L):print(i+1,a['ar'],a['en'],a['t'],GN[a['g'][0]][1].split()[0],round(a['g'][1]),[round(v) for v in a['p']],cnt[i+1],len(a['pts']),sep='|')
