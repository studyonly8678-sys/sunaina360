# what each real shop is, from its map tags and its name
import re
G,KARAK,TAILOR,BAKERY,BARBER,PHARM,SWEET,PHONE,LAUND,STAT,SPICE,GOLD,REST,FISH,ABAYA,GARAGE,PHOTO,TOYS,GYM,COFFEE,BANK,OFFICE,FASHION,FAST=range(24)
SUPER,FURN,ELEC,TOOLS,OPTIC,FLOWER,SPORT,CLINIC,BUTCHER,HOUSE,LADIES,JUICE,CARS,ESTATE=range(24,38)
NAMES=['برادة','كرك/كافتيريا','خياط','مخبز','حلاق','صيدلية','حلويات','تلفونات','مغسلة','قرطاسية','بهارات/عطور','ذهب','مطعم','سمك','عبايات','كراج','استوديو','ألعاب','نادي','كوفي','بنك/صرافة','مكتب','ملابس','وجبات سريعة','سوبرماركت','أثاث','إلكترونيات','عدة','نظارات','ورود وهدايا','رياضة','عيادة','ملحمة','أدوات منزلية/متجر','صالون نسائي','عصير/آيسكريم','معرض سيارات','عقارات']
# bigger places: 100 + type of building
MOSQUE,SCHOOL,HOSP,MALL,HOTEL=108,109,110,111,114
MATAM,CHURCH,GOV,POLICE,MUSEUM,CINEMA,FUEL,LIB,POST,CLUB,PARK,UNI,MARKET,COMPANY=120,121,122,123,124,125,126,127,128,129,130,131,132,133
OSM_SHOP={'convenience':G,'kiosk':G,'food':G,'greengrocer':G,'deli':G,'water':G,'frozen_food':G,'dairy':G,'supermarket':SUPER,'wholesale':SUPER,'clothes':FASHION,'boutique':FASHION,'shoes':FASHION,'bag':FASHION,'fashion':FASHION,'fashion_accessories':FASHION,'fabric':TAILOR,'hairdresser':BARBER,'beauty':LADIES,'cosmetics':SPICE,'electronics':ELEC,'computer':ELEC,'electrical':ELEC,'appliance':ELEC,'hifi':ELEC,'satelite':ELEC,'radiotechnics':ELEC,'telecommunication':PHONE,'mobile_phone':PHONE,'laundry':LAUND,'dry_cleaning':LAUND,'tailor':TAILOR,'sewing':TAILOR,'car_parts':GARAGE,'car_repair':GARAGE,'tyres':GARAGE,'motorcycle_repair':GARAGE,'car':CARS,'motorcycle':SPORT,'bicycle':SPORT,'furniture':FURN,'interior_decoration':FURN,'curtain':FURN,'carpet':FURN,'bed':FURN,'lighting':FURN,'antiques':FURN,'kitchen':FURN,'bathroom_furnishing':TOOLS,'bakery':BAKERY,'pastry':SWEET,'confectionery':SWEET,'chocolate':SWEET,'stationery':STAT,'copyshop':STAT,'books':STAT,'printing':STAT,'newsagent':STAT,'art':STAT,'craft':STAT,'frame':STAT,'travel_agency':OFFICE,'ticket':OFFICE,'estate_agent':OFFICE,'insurance':OFFICE,'trade':TOOLS,'hardware':TOOLS,'paint':TOOLS,'doityourself':TOOLS,'building_materials':TOOLS,'tiles':TOOLS,'glass':TOOLS,'glaziery':TOOLS,'locksmith':TOOLS,'gas':TOOLS,'garden_centre':FLOWER,'optician':OPTIC,'jewelry':GOLD,'watches':GOLD,'florist':FLOWER,'gift':FLOWER,'party':FLOWER,'houseware':HOUSE,'department_store':HOUSE,'variety_store':HOUSE,'second_hand':HOUSE,'charity':HOUSE,'general':HOUSE,'yes':None,'sports':SPORT,'outdoor':SPORT,'fishing':SPORT,'nutrition_supplements':SPORT,'seafood':FISH,'butcher':BUTCHER,'photo':PHOTO,'camera':PHOTO,'perfumery':SPICE,'perfume':SPICE,'herbalist':SPICE,'spices':SPICE,'tea':SPICE,'coffee':COFFEE,'toys':TOYS,'baby_goods':TOYS,'video_games':TOYS,'games':TOYS,'video':TOYS,'music':TOYS,'musical_instrument':TOYS,'pet':HOUSE,'ice_cream':JUICE,'medical_supply':PHARM,'medical':PHARM,'hearing_aids':PHARM,'mall':MALL}
OSM_AM={'restaurant':REST,'cafe':COFFEE,'fast_food':FAST,'food_court':FAST,'bank':BANK,'bureau_de_change':BANK,'money_transfer':BANK,'pharmacy':PHARM,'car_rental':OFFICE,'car_wash':GARAGE,'hospital':HOSP,'clinic':CLINIC,'dentist':CLINIC,'doctors':CLINIC,'veterinary':CLINIC,'school':SCHOOL,'college':SCHOOL,'university':UNI,'kindergarten':SCHOOL,'childcare':SCHOOL,'language_school':OFFICE,'driving_school':OFFICE,'ice_cream':JUICE,'internet_cafe':PHONE,'studio':PHOTO,'post_office':POST,'police':POLICE,'fire_station':GOV,'public_building':GOV,'townhall':GOV,'community_centre':CLUB,'social_centre':CLUB,'library':LIB,'cinema':CINEMA,'theatre':CINEMA,'arts_centre':MUSEUM,'marketplace':MARKET,'events_venue':CLUB,'fuel':FUEL,'place_of_worship':MOSQUE,'gym':GYM}
OSM_T={'hotel':HOTEL,'guest_house':HOTEL,'hostel':HOTEL,'apartment':HOTEL,'motel':HOTEL,'museum':MUSEUM,'gallery':MUSEUM}
OV={'restaurant':REST,'middle_eastern_restaurant':REST,'indian_restaurant':REST,'italian_restaurant':REST,'asian_restaurant':REST,'turkish_restaurant':REST,'american_restaurant':REST,'chicken_restaurant':FAST,'seafood_restaurant':REST,'thai_restaurant':REST,'filipino_restaurant':REST,'japanese_restaurant':REST,'lebanese_restaurant':REST,'breakfast_and_brunch_restaurant':REST,'barbecue_restaurant':REST,'steakhouse':REST,'mediterranean_restaurant':REST,'chinese_restaurant':REST,'pakistani_restaurant':REST,'buffet_restaurant':REST,'vegetarian_restaurant':REST,'diner':REST,'korean_restaurant':REST,'mexican_restaurant':REST,'arabian_restaurant':REST,'sushi_restaurant':REST,'persian_restaurant':REST,'french_restaurant':REST,'halal_restaurant':REST,'moroccan_restaurant':REST,'nepalese_restaurant':REST,'spanish_restaurant':REST,'greek_restaurant':REST,'brazilian_restaurant':REST,'asian_fusion_restaurant':REST,'texmex_restaurant':REST,'health_food_restaurant':REST,'fish_and_chips_restaurant':REST,
'burger_restaurant':FAST,'pizza_restaurant':FAST,'fast_food_restaurant':FAST,'sandwich_shop':FAST,'doner_kebab_restaurant':FAST,'pizza_delivery_service':FAST,'food_truck_stand':FAST,'cafeteria':KARAK,'cafe':COFFEE,'coffee_shop':COFFEE,'tea_room':COFFEE,'donut_shop':SWEET,'dessert_shop':SWEET,'candy_store':SWEET,'chocolatier':SWEET,'cupcake_shop':SWEET,'ice_cream_shop':JUICE,'smoothie_juice_bar':JUICE,'frozen_yogurt_shop':JUICE,'bubble_tea_shop':JUICE,'bakery':BAKERY,'bagel_shop':BAKERY,
'grocery_store':G,'convenience_store':G,'specialty_foods_store':G,'food_and_beverage_store':G,'health_food_store':G,'organic_grocery_store':G,'produce_store':G,'ethical_grocery_store':G,'wholesale_grocer':SUPER,'warehouse_club_store':SUPER,'superstore':SUPER,'butcher_shop':BUTCHER,'meat_wholesaler':BUTCHER,'fishmonger':FISH,
'clothing_store':FASHION,'womens_clothing_store':FASHION,'mens_clothing_store':FASHION,'childrens_clothing_store':FASHION,'fashion_and_apparel_store':FASHION,'fashion_boutique':FASHION,'fashion_accessories_store':FASHION,'shoe_store':FASHION,'sportswear_store':FASHION,'bridal_shop':FASHION,'uniform_store':FASHION,'clothing_company':FASHION,'jewelry_store':GOLD,'watch_store':GOLD,'eyewear_store':OPTIC,'optometry':OPTIC,'vision_or_eye_care_clinic':OPTIC,'beauty_supply_store':SPICE,'cosmetics_and_fragrance_store':SPICE,'sewing_and_alterations':TAILOR,'fabric_store':TAILOR,
'beauty_salon':LADIES,'nail_salon':LADIES,'hair_salon':LADIES,'hair_supply_store':LADIES,'makeup_artist':LADIES,'barber':BARBER,'gym':GYM,'martial_arts_club':GYM,'yoga_studio':GYM,'pilates_studio':GYM,'fitness_trainer':None,'sport_or_fitness_facility':GYM,
'electronics_store':ELEC,'computer_store':ELEC,'appliance_store':ELEC,'it_service_and_computer_repair':ELEC,'electronic_equipment_supplier':ELEC,'mobile_phone_store':PHONE,'telecommunications_company':PHONE,'furniture_store':FURN,'mattress_store':FURN,'carpet_store':FURN,'lighting_store':FURN,'home_goods_store':HOUSE,'linen_store':FURN,'interior_design':None,'hardware_store':TOOLS,'home_improvement_store':TOOLS,'building_supply_store':TOOLS,'glass_and_mirror_sales_service':TOOLS,'nursery_and_gardening_store':FLOWER,'flowers_and_gifts_store':FLOWER,'florist':FLOWER,'gift_shop':FLOWER,'party_supply_store':FLOWER,
'bookstore':STAT,'office_supply_store':STAT,'printing_service':STAT,'arts_crafts_and_hobby_store':STAT,'hobby_shop':TOYS,'toy_store':TOYS,'video_game_store':TOYS,'music_and_dvd_store':TOYS,'sporting_goods_store':SPORT,'bike_store':SPORT,'motorcycle_dealer':SPORT,'vitamin_and_supplement_store':SPORT,'pet_store':HOUSE,'department_store':HOUSE,'discount_store':HOUSE,'antique_store':FURN,'second_hand_store':HOUSE,'flea_market':None,'camera_and_photography_store':PHOTO,'pharmacy':PHARM,'medical_supply_store':PHARM,'laundromat':LAUND,'dry_cleaning':LAUND,
'automotive_repair':GARAGE,'auto_parts_store':GARAGE,'automotive_service':GARAGE,'auto_detailing':GARAGE,'car_wash':GARAGE,'tire_shop':GARAGE,'tire_dealer_and_repair':GARAGE,'motorcycle_repair':GARAGE,'auto_body_shop':GARAGE,'oil_change_station':GARAGE,'auto_dealer':CARS,'car_rental_service':OFFICE,'travel_service':OFFICE,'real_estate_agent':ESTATE,'insurance_agency':OFFICE,'tour_operator':OFFICE,'bank_or_credit_union':BANK,'bank':BANK,'currency_exchange':BANK,'money_transfer_service':BANK,
'dental_clinic':CLINIC,'doctors_office':CLINIC,'outpatient_care_facility':CLINIC,'dermatology':CLINIC,'physical_therapy':CLINIC,'pediatric_clinic':CLINIC,'veterinarian':CLINIC,'laboratory_testing':CLINIC,'hospital':HOSP,'hotel':HOTEL,'resort':HOTEL,'service_apartment':HOTEL,'shopping_mall':MALL,'muslim_place_of_worship':MOSQUE,'school':SCHOOL,'private_school':SCHOOL,'high_school':SCHOOL,'elementary_school':SCHOOL,'middle_school':SCHOOL,'preschool':SCHOOL,'college_university':UNI,'museum':MUSEUM,'history_museum':MUSEUM,'art_gallery':MUSEUM,'movie_theater':CINEMA,'gas_station':FUEL,'library':LIB,'post_office':POST,'police_station':POLICE,'farmers_market':MARKET,'christian_place_of_worship':CHURCH,'hindu_place_of_worship':CHURCH}
BLOCK=re.compile(r'\b(bar|pub|club night|night ?club|disco|lounge bar|liquor|wine|beer|alcohol|whisk|vodka|shisha|sheesha|hookah|hooka|vape|vapor|tobacco|cigar|smoke|smoking|casino|massage|spa|escort|strip|karaoke|embassy|consulate|military|army|navy|royal court|palace of|bdf|wefaq|home sweet|my home|my house|our house|bedroom|toilet|test|temp)\b|شيشة|شيشه|معسل|تبغ|تدخين|سجائر|خمور|سفارة|قنصلية|عسكري|قوة الدفاع|الديوان الملكي|مساج|بيتنا|بيتي$|غرفتي',re.I)
R=[(re.compile(p,re.I),k) for p,k in [
 (r'karak|كرك|cafeteria|كافتيريا|كفتيريا|chapati|چباتي',KARAK),(r'abay|عباي|عبايات|sheila|hijab|حجاب',ABAYA),(r'shawarm|شاورما|broast|بروست|burger|برجر|برغر|pizza|بيتزا|falafel|فلافل|sandwich|سندوي|سندويش',FAST),
 (r'halwa|حلوى|حلوا|sweets|حلويات|chocolat|شوكولا|patisser|cake|كيك|donut|dates|تمور',SWEET),(r'baker|مخبز|مخابز|خباز|bread|خبز',BAKERY),(r'pharma|صيدلي',PHARM),(r'optic|نظارات|بصريات|eyewear|lenses',OPTIC),
 (r'super ?market|hyper|سوبر ?ماركت|هايبر|أسواق|اسواق',SUPER),(r'cold ?store|براد|food ?stuff|مواد غذائية|grocer|بقالة|mini ?m[ae]rket|خضرو|خضار|vegetable|fruit',G),
 (r'butcher|ملحمة|لحوم|meat|poultry|دواجن|chicken cent',BUTCHER),(r'\bfish\b|أسماك|اسماك|سمك|seafood|sea food',FISH),(r'coffee|café|cafe|قهوة|كافيه|كوفي|roast|محمصة|مقهى',COFFEE),(r'juice|عصير|عصائر|ice ?cream|آيس|ايسكريم|gelato|froz',JUICE),
 (r'restaurant|مطعم|مطاعم|grill|مشاوي|kitchen$|مطبخ|biryani|tikka|تكة|تكه|kabab|كباب|resturant|restuarant',REST),
 (r'jewel|مجوهرات|gold\b|ذهب|goldsmith|pearl|لؤلؤ|diamond|ألماس|watch|ساعات',GOLD),(r'perfum|عطور|عطر|oud\b|عود|bakhoor|بخور|spice|بهارات|herb|أعشاب|اعشاب|عطار|cosmetic|honey|عسل|oriental',SPICE),
 (r'tailor|خياط|stitch|textile|أقمشة|اقمشة|fabric|embroider|تطريز',TAILOR),(r'laundry|مغسلة ملابس|مغسلة|dry ?clean|ironing|مصبغة|كوي',LAUND),
 (r'ladies|lady|نسائي|سيدات|beauty|تجميل|bridal|عرايس|nail|women',LADIES),(r'barber|gents|men.?s? sal|حلاق|رجالي|saloon for men',BARBER),
 (r'mobile|phone|تلفون|هواتف|اتصالات|telecom|cellular',PHONE),(r'computer|كمبيوتر|electronic|إلكترون|الكترون|electric|كهرب|satellite|cctv|air ?condition|تكييف|refriger|appliance|أجهزة',ELEC),
 (r'furnitur|أثاث|اثاث|مفروش|curtain|ستائر|carpet|سجاد|mattress|decor|ديكور|interior|upholster|lighting|إنارة|lamp|sofa|kitchens|antique|انتيك|موكيت',FURN),
 (r'hardware|building mat|مواد بناء|paint|أصباغ|اصباغ|صباغ|sanitary|صحية|tools|عدد|aluminium|aluminum|ألمنيوم|المنيوم|steel|حداد|glass|زجاج|ceramic|سيراميك|tile|marble|رخام|carpent|نجار|wood|أخشاب|plumb|welding|cement|plywood|keys?\b|مفاتيح|safety equip|machinery|معدات',TOOLS),
 (r'tyre|tire|تواير|إطارات|اطارات|garage|كراج|auto ?(parts|spare|service|repair|elect|center|centre)|spare ?parts|قطع غيار|car ?(wash|care|repair|acces|polish|service)|غسيل|motors? ?(service|repair)|workshop|ورشة|batter|بطاريات|radiator|lube|oil change|زينة سيارات|accessories for car|mechanic',GARAGE),
 (r'real ?estate|عقار|property|properties|realty',ESTATE),
 (r'rent ?a ?car|car rent|تأجير سيارات|travel|سفريات|سياحة|سفر|tours|tourism|insurance|تأمين|consult|استشار|contracting|مقاولات|advertis|إعلان|اعلان|clearance|تخليص|law|محام|typing|طباعة معاملات|cargo|شحن|express|recruit|manpower|accounting|driving|تعليم السياقة|employment',OFFICE),
 (r'exchange|صرافة|bank|بنك|مصرف|money',BANK),(r'station[ae]ry|قرطاسية|library|مكتبة|book|كتب|print|طباعة|copy|photocopy|مطبعة|press\b|stamps?\b|أختام',STAT),
 (r'photo|استوديو|ستوديو|studio|تصوير|camera',PHOTO),(r'toy|ألعاب|العاب|games|playstation|baby|kids|أطفال|اطفال|cd\b|video|فيديو|cassette',TOYS),
 (r'flower|ورد|ورود|زهور|gift|هدايا|party|حفلات|nursery|مشتل|plants|balloon',FLOWER),(r'sport|رياض|bike|bicycle|دراجات|fishing|الصيد|hunting|nutrition|marine|scuba|diving',SPORT),(r'gym|fitness|نادي صحي|karate|كاراتيه|taekwondo|boxing',GYM),
 (r'clinic|عيادة|dental|أسنان|اسنان|medical|طبي|doctor|hospital|مستشفى|physio|laborator|مختبر|veterin|بيطري',CLINIC),
 (r'fashion|أزياء|ازياء|garment|cloth|ملابس|textil|dress|فساتين|shoes|أحذية|احذية|footwear|bags|boutique|بوتيك|readymade|ready made|ready-made|wear|thobe|ثياب|tailoring|jeans|collection|lingerie|underwear',FASHION),
 (r'pets?\b|aquarium|طيور|birds|حيوانات|أليفة',HOUSE),(r'household|house ?hold|أدوات منزلية|منزلية|plastic|بلاستيك|variety|antiq|novelt|stores?$|trading|تجارة|للتجارة|center|centre|مركز|general|market|bazaar|بازار|est\.?$|shop$|500 fils|discount',HOUSE)]]
def byname(n):
    for p,k in R:
        if p.search(n):return k
    return None
def ladies(n):return bool(re.search(r'ladies|lady|نسائي|سيدات|beauty|تجميل|bridal|عرايس|nail|women|girl|princess|bride|henna|حنا|miss\b|cute|بنات|عروس|مشاطة',n,re.I))
def gents(n):return bool(re.search(r'gent|\bmen|barber|رجال|حلاق|\bman\b|sir\b|boys',n,re.I))

# names that say clearly what a place is, against a wrong tag in the source: (pattern, new kind or None = leave it out, only for these kinds or ())
FIX=[(re.compile(p,re.I),k,set(f)) for p,k,f in [
 (r'casa del habano|habano|brewery|ramadan tent|container repair|red dot|^المنامة ?/? ?البحرين|^manama ?/? ?bahrain$|^(bni|test|home|office|shop|store)$|^المنامة|home ?sweet',None,()),
 (r'^(سار مول|saar mall|yateem centre|مجمع يتيم)$',None,(HOUSE,FASHION,G,SUPER)),
 (r'krispy krem|dunkin|cinnabon|yoku ?moku|läderach|laderach|godiva|patchi(?! caf)|nutella|donut|دونات',SWEET,(G,FAST,FLOWER,REST,COFFEE,HOUSE,FASHION,JUICE)),
 (r'pharmac|صيدلي|\bboots\b|^nass?ear$|^nasser$|ناصر فرع',PHARM,(G,HOUSE,SUPER,FASHION,LADIES,CLINIC,SPICE,SPORT)),
 (r'\bgnc\b|muscle|nutrition|protein|supplement',SPORT,(PHARM,G,HOUSE,GYM)),
 (r'bath (and|&) body|sephora|body shop|perfum|عطور|للعطور|\boud\b|للعود|\brituals\b|farmasi|oriflame|l.occitane|jo malone|cosmetic',SPICE,(ELEC,LADIES,FASHION,HOUSE,G,PHARM,FLOWER,GOLD,OFFICE)),
 (r'^(?!.*cold ?store).*(carrefour|كارفور|g[eé]ant\b|lulu\b|لولو هايبر|nesto|hypermax|megamart|mega mart|sultan cent(er|re)|\btsc\b|marqt|alosra|الأسرة|midway|al ?muntazah ?market|hyper ?market|super ?market|سوبر ?ماركت|هايبر|ramez|رامز)',SUPER,(G,HOUSE,FASHION,ELEC,SPICE,BAKERY)),
 (r'cold ?store|برادات|^برادة',G,(SUPER,HOUSE,REST,POST,OFFICE)),
 (r'\bdanube\b|home ?cent(er|re)|home ?box|\bikea\b|ايكيا|pan emirates|zara home|crystal palace|laura ashley|furnitur|مفروشات|أثاث|carpet|سجاد|mattress|curtain',FURN,(G,HOUSE,FASHION,SUPER,ELEC,FLOWER,TOOLS)),
 (r'^batelco(?!.*cold)|^بتلكو|^stc\b|^zain(?! comp)\b(?!.*(cold|travel))|^viva$|mobile ?phone|phones?\b|هواتف|تلفون|\bmobiles?\b(?! car| serv| &)',PHONE,(G,HOUSE,GOLD,ELEC,OFFICE,STAT,FASHION)),
 (r'e-?max\b|sharaf ?dg|^extra$|axiom|ashrafs|virgin mega|فيرجن|samsung|\bimachines|electronic|إلكترون|الكترون',ELEC,(TOOLS,HOUSE,G,FASHION,OFFICE,TOYS)),
 (r'ferragamo|carpisa|bottega|centrepoint|center ?point|\bsplash\b|marks (and|&) spencer|saks fifth|debenhams|hermes|hermès|gucci|prada|chanel(?!.*(watch|jewel))|\bzara\b(?! home)|\bh&m\b|hollister|tory burch|max fashion|red ?tag|^lifestyle(?!.*jewel)',FASHION,(GOLD,HOUSE,G,SUPER,FURN)),
 (r'hour choice|rivoli|tag heuer|rolex|omega\b|watches|swatch|\bdamas\b|مجوهرات|jewel|goldsmith|joyal|malabar gold|swarovski|pandora\b',GOLD,(FASHION,HOUSE,FLOWER,G,ELEC)),
 (r'\btailor|خياط|hilton bespoke|textile|أقمشة|اقمشة',TAILOR,(HOUSE,FASHION,OFFICE,LADIES)),
 (r'disney store|fun ?city|magic planet|\blego\b|toys? ?r|toys\b|ألعاب أطفال|island games|adventure hub|play ?area|مدينة الألعاب|fun ?land',TOYS,(HOUSE,GYM,SPORT,G,FASHION,CLUB,FLOWER)),
 (r'qurtas|قرطاسي|station[ae]r|jashanmal book|book ?(shop|store|case)',STAT,(FAST,REST,HOUSE,G,COFFEE,OFFICE,GYM)),
 (r'hotel suites|هوتيل',HOTEL,(REST,COFFEE)),
 (r'porsche|mopar|chrysler|hawtai|mercedes.?benz|\bbmw\b|lexus(?! serv)|cadillac|bentley|ferrari|maserati|hyundai motor|kia motors|car showroom|motor show|معرض.*سيارات|سيارات للبيع',CARS,(HOUSE,G,OFFICE,TOOLS)),
 (r'porsche cent|chrysler|mopar',CARS,(GARAGE,)),
 (r'car care|car wash|auto ?cent|automall|garage|كراج|workshop|ورشة|tyre|تواير|إطارات|اطارات',GARAGE,(CARS,HOUSE,SPORT)),
 (r'caribou|starbucks|costa\b|tim hortons|coffee bean|lavazza|\billy\b|aroma caf|second cup|gloria jean',COFFEE,(REST,FAST,G,SWEET)),
 (r'venice restaurant|mado restaurant|مطعم|restaurant$|resturant$',REST,(COFFEE,SUPER,G,HOUSE,OFFICE,GYM,SWEET)),
 (r'joe mama|jamie oliver|diet delight|diet center',REST,(HOUSE,G,FAST)),
 (r'tea ?time|كرك|karak|chapati|چباتي|كافتيريا|cafeteria|cafetería|caffeteria',KARAK,(FAST,COFFEE,REST,G,HOUSE)),
 (r'maison de joelle|blisslab|ladies salon|ladies saloon|صالون نسائي|للسيدات',LADIES,(BARBER,PHARM,SPICE,FASHION,HOUSE)),
 (r'barber|حلاق|gents? sal|men.?s sal',BARBER,(LADIES,FASHION,HOUSE)),
 (r'\boptic|نظارات|بصريات|sun ?glass|eyewear',OPTIC,(HOUSE,FASHION,G,CLINIC,TOOLS)),
 (r'^(?!.*cold ?store).*flowers?\b|ورود|زهور|florist',FLOWER,(HOUSE,FASHION,G,OFFICE)),
 (r'laundry|dry ?clean|مغسلة ملابس|مصبغة',LAUND,(HOUSE,G,OFFICE,FASHION,GARAGE)),
 (r'foodstuff|food stuff|مواد غذائية',G,(REST,HOUSE,OFFICE)),
 (r'aluminiu?m|المنيوم|ألمنيوم|sanitary|أدوات صحية|plumb|building mat|مواد بناء|hardware|glass fact|marble',TOOLS,(HOUSE,SUPER,FURN,FASHION)),
 (r'cargo|courier|freight|forwarding|shipping|\bdhl\b|aramex|أرامكس|fedex|\bups\b|express company|clearance|clearing|manpower|recruit|document',OFFICE,(POST,STAT,TOOLS,HOUSE,G,MARKET)),
 (r'music house|دار .*(طرب|الفن)|craft cent|مركز الحرف|traditional cent',MUSEUM,(GOV,CLUB,HOUSE)),
 (r'municipality|بلدية',GOV,(OFFICE,COMPANY)),
 (r'^(?!.*(post|بريد)).*$',None,(POST,)),
 (r'volleyball|اتحاد|federation|association|جمعية|(?<!operative )society',OFFICE,(SPORT,HOUSE,GOV)),
 (r'lagoon park|^حديقة',PARK,(REST,COFFEE)),
]]
def fix(n,k):
    for p,to,only in FIX:
        if (not only or k in only) and p.search(n.strip()):return to
    return k
