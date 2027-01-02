# Mənbələr və lisenziyalar

## Xəritə
- Yollar, çaylar, kənd adları: © OpenStreetMap contributors, ODbL 1.0
- Bina konturları: Microsoft ML Buildings (ODbL) və OpenStreetMap. Hamısı Overture Maps 2026-12-16 buraxılışından
- Hündürlük: Terrain Tiles on AWS (Mapzen/Tilezen; SRTM və digər açıq mənbələr)
- Yer rəngi, dam rəngi, istixanaların yeri, ağacların yeri: dəyişdirilmiş Copernicus Sentinel məlumatı ehtiva edir, 2025–2026 (Sentinel-2 L2A, 33 buludsuz tarix; yer rəngi 17.05, 20.05 və 04.06.2026; uzaq relyef 17.05.2026)
- Google, Yandex, Bing, Apple və Esri şəkillərindən istifadə olunmayıb

### Nə ölçülüb, nə təxmindir
Oyunda da görünür: böyük xəritədə “Təxmini obyektlər” düyməsi, ev redaktorunda seçilmiş binanın məlumat sətri.

| Ölçülmüş | Təxmin |
|---|---|
| yolların xətti, dəmir yolu, keçidlər (OSM) | yolun eni; etiketsiz küçələrin örtüyü (400 m-dəki etiketli küçələrə görə) |
| evlərin yeri və konturu (Microsoft ML, OSM); yola toxunan binalar 3 m-ə qədər sürüşdürülüb və ya kəsilib | mərtəbə sayı, divar materialı, pəncərə, eyvan, dam forması |
| istixana olan sahələr (peykdə plyonka izi, piksel 10 m) | hər istixananın dəqiq sərhədi və sayı |
| ağaclıq və kanal boyu kolluq (NDVI) | tək-tək ağacların yeri və növü |
| mağaza, məscid, məktəb, polis, tibb, stansiya, abidə, bulaq, bayraq nöqtələri (OSM) | onların görünüşü, bəzilərinin hansı binada olması, adsız mağazaların ümumi lövhəsi |
| kilsənin dairəvi konturu və konus damı, qəbiristanlıqların sərhədi (OSM) | hündürlük, pəncərələr, qəbir daşlarının yeri və sayı, hasar |
| 110 kV dayaqların, rabitə dirəklərinin yeri (OSM) | onların forması; kənd dirəkləri və küçə lampaları tamamilə |
| çay yatağı və 4 göl (Sentinel-2, iyul–dekabr 2026, 10 m) | kiçik arxların eni |
| | hasar, darvaza, talvar, bostan, qaz borusu, həyət sərhədi |

Üzüm cərgələri çıxarılıb: onları göstərən mənbə yox idi.

- Çay yatağı və əlavə göllər: dəyişdirilmiş Copernicus Sentinel məlumatı ehtiva edir, 2026
- Araplı məktəbinin damının 2019-da yenilənməsi: marneuli.gov.ge

### Xəritəni təkrar qurmaq
```
tools/build-all.sh /yol/data
```
Qovluqda `osm_all.json`, `building.parquet` və `land_use.parquet` olmalıdır (yol verilməsə `../data`). Node 18+, Python 3 (`duckdb`, `shapely`) lazımdır, təxminən 40 saniyə çəkir. Skript bunları ardıcıl edir:

1. `tools/gen/12-street.mjs`: elektrik və keçid nöqtələri
2. `tools/build-chunks.mjs`: yollar, binalar, hasar, ağac, dirək
3. `tools/gen/08-shops.mjs`, `tools/make-public.mjs`, `tools/09-worship.py`: mağaza, ictimai və dini obyektlər hazır bina konturlarına oturdulur
4. `tools/build-chunks.mjs` bir də, çünki 3-cü addım binaları və hasarları dəyişir
5. yoxlama: `tools/sectors.mjs`, `tools/06-yard-check.mjs`, `tools/14-overlap-check.mjs`

`assets/map/features/` içində əl ilə və ya ayrıca skriptlə hazırlanmış məlumat var (peyk yoxlaması, su, bina düzəlişləri); `build-all.sh` onları dəyişmir, oxuyur.

Mənbədən `area.geojson`-u yenidən çıxarmaq (iş qovluğu `game/`-in üstündədir, Overture faylları `data/`-da): `overture.py` → `geojson.py` → `sentinel-scan.py` → `sentinel-stack.py` → `sentinel-features.py`, sonra `build-all.sh`. `fetch-osm.mjs` istixanaları gətirmir, ondan sonra `sentinel-features.py` işləməlidir.

`area.geojson`, `roads.json` və `chunks/` ODbL altında paylaşılır.

## Səslər
Hamısı real yazıdır, USC sound effects archive (archive.org, CC0 1.0). Dövrəyə kəsilib, səviyyəsi bərabərləşdirilib, sintez yoxdur.
Bunlar oyundakı konkret modellərin öz yazıları deyil: eyni silindr sayına yaxın real mühərriklərdir.

| Oyunda | Yazı | Kolleksiya |
|---|---|---|
| Range Rover Startech (V8) boş gediş | G13-15-V8 Engine Idle Out | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| Range Rover Startech (V8) | VEHCar_Large car interior start & drive; speeds_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| Velar boş gediş | G13-16-Low Engine Idling | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| Velar orta dövr | R03-54-Old Auto Motor Constant High Speed | https://archive.org/details/Red_Library_Cars_2 |
| Velar orta dövr | VEHCar_Car engine start medium distance; idle; idle_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| Velar yüksək dövr | VEHRace_1972 Porsche in fast; idle; stop_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| Velar ən yüksək dövr | VEHRace_1972 Porsche drive by fastw_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| VAZ-21011 boş gediş | R16-59-Steady Idling Motor | https://archive.org/details/Red_Library_Cars_3 |
| VAZ-21011 | VEHAtv_VW dune buggy starts & drives around_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| Prius | G13.1-16-Hillman Minx | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| VAZ-21011, Prius | G13-23-Austin Motor Car | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| Prius, NPC maşınlar | G13-19-Car Steady 30 MPH | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| Tesla Model S | mühərrik səsi yoxdur: uyğun real yazı tapılmayıb | |
| yağış (salonda və çöldə eyni yazı: dam üstünə yağış) | RAINInt_Rain on a flat roof_CS_USC | https://archive.org/details/SSE_Library_RAIN |
| göy gurultusu (ildırımdan sonra, məsafəyə görə gecikir) | G46-10-Thunderclap and Roll | https://archive.org/details/GOLD_TAPE_46_Thunderstorm_Rain |
| külək; həm də sürətlə artan hava səsi | WIND_Jim Cook?s wind; bluster; prairie wind_CS_USC | https://archive.org/details/SSE_Library_WIND |
| yaş yolda təkər (mühərrik süzülüb) | G13-36-Car in Rain | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| quşlar (uzaq maşın süzülüb) | G13.1-25-Car in Distance with Birds | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| gecə cırcıramaları (maşın süzülüb) | G13-30-Crickets and Car Motor | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| xoruz | G12-24-Rooster Crow | https://archive.org/details/GOLD_TAPE_12_Animals |
| it hürməsi (3 kəsik) | ANMLDog_Distant dogs barking; growling; whimpering_CS_USC | https://archive.org/details/SSE_Library_ANIMALS |
| qapı açılması və bağlanması | VEHDoor_Car door movement_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| köhnə əyləcin cırıltısı (yalnız VAZ-21011) | G13-37-Squeaky Brakes | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| işə düşmə, Range Rover Startech və Velar | VEHCar_Large car interior start & drive; speeds_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| işə düşmə, VAZ-21011 | VEHCar_Car engine start medium distance; idle; idle_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| mühərrikin sönməsi | VEHRace_1972 Porsche in fast; idle; stop_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| təkər sürüşməsi | R04-05-Car with Tires Squealing | https://archive.org/details/Red_Library_Cars_2 |
| çınqıl yol | VEHCar_Car starts; peels out on dirt; drives off;_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| yol və külək səsi | VEHInt_Steady car driving; Could be interior or_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| kənd ətraf səsi | AMBFarm_Barnyard bg_CS_USC | https://archive.org/details/SSE_Library_AMBIENCE |
| səs siqnalı | VEHHorn_Impatient car horns with voices; int perspective_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| NPC siqnalı | G13-09-1957 Ford with Horn | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| toqquşma | VEHCar-CRASH_Heavy short car crash_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| ötürmə qolu, dönmə siqnalı kliki | VEHMisc_Car gear shift lever_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |

### Modelin öz yazısını qoymaq üçün
Wikimedia Commons-da CC BY 3.0 lisenziyalı konkret yazılar var, məsələn "Lada 2101", "BMW 335i", "BMW 540i", "BMW X5 F15", "Mercedes-Benz C 63 AMG (W205)" (axtarış: engine and exhaust sound). Yükləyib `assets/snd/` qovluğuna qoy və `manifest.json`-da uyğun dəstin `f`, `len` (saniyə), `pre` (dövrənin başlanğıcı) və `rpm` dəyərlərini yaz. Müəllifin adını bu fayla əlavə etmək lazımdır.

## Teksturalar
ambientCG, CC0: Asphalt026C, Gravel043, Grass004, Ground048, Plaster001, Bricks097, Bricks102, Concrete042A, CorrugatedSteel007A, CorrugatedSteel003, RoofingTiles014A, Bark012

## Proqram və şrift
- three.js r188, MIT (`vendor/three-LICENSE.txt`)
- Fira Sans Extra Condensed, SIL OFL 1.1 (`css/fira/OFL.txt`)

Maşın adları yalnız modelin hansı ölçü və göstəricilərə əsaslandığını bildirir. Loqo istifadə olunmayıb, istehsalçılarla əlaqə yoxdur.

## Avtomobil modelləri

Modellər istifadəçinin verdiyi GTA V mod arxivlərindən GLB formatına çevrilib (`assets/cars/`). Müəlliflik hüququ modellərin müəlliflərinə məxsusdur. Arxivlərin heç birində yenidən yayım üçün açıq icazə yazılmayıb: saytı ictimai saxlamaq üçün müəlliflərdən icazə almaq lazımdır.

| Maşın | Arxiv | Müəllif (Readme-də yazıldığı kimi) |
|---|---|---|
| VAZ-2101/21011 | VAZ-2101-21011-LADA(AKROM) | AKROM |
| Toyota Prius XW30 | Toyota_Prius30 | çevirən: r1-5-qwertyuiop |
| Range Rover Velar | evcvelar | gt@cool + EVC |
| Range Rover Startech | Range_Rover_Vogue_Startech_V1.5 | 青果丶, əsas model: Platinum Motorsport (GTA SA) |
| Tesla Model S | Tesla_Model_S | Dreamsky, teksturalar: manen |

`Toyota_Prius_2003_Hybrid_By_Movado_Gaming` istifadə olunmayıb: müəllif Readme-də çevirməyi və sayta yükləməyi qadağan edib.

Çevirmə: orijinal həndəsədən kənardan və sürücü yerindən heç vaxt görünməyən üçbucaqlar atılıb, qalanı millimetr dəqiqliyi ilə sadələşdirilib, bütün teksturalar WebP-yə keçirilib. Oyunun (GTA V) ortaq teksturaları arxivlərdə yoxdur, onların yerinə düz rəng qoyulub. Ölçü real təkər bazasına görə düzəldilib.

Hava məlumatı: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0), yalnız qeyri-kommersiya istifadəsi üçün.

## Yol örtüyü və sürət maneələri üçün yoxlanan sənədlər (2027-01-02)
Tam siyahı, hər tapıntının etibarlılığı və oyuna daxil edilib-edilmədiyi: `assets/map/db/evidence.json`. Yalnız faktlar istifadə olunub, şəkil götürülməyib.
- Marneuli FM: 2021-ci il infrastruktur layihələri, https://marneulifm.ge/ka/politika/article/39289
- Marneuli bələdiyyəsi: 2024–2027 kapital büdcəsi, https://marneuli.gov.ge/uploads_script/public_library/tmp/phpROH8b8.pdf
- Dünya Bankı: Şüləvər–Qırmızı Körpü yolu, km 7–12, https://documents1.worldbank.org/curated/en/921751521121883297/pdf/SFG4143-V5-EA-P122204-PUBLIC-Disclosed-3-15-2018.pdf
- OpenStreetMap (ODbL): sürət maneələri, avtobus dayanacağı, küçə örtükləri
