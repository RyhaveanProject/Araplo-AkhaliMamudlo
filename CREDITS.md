# Mənbələr və lisenziyalar

## Xəritə
- Yollar, çaylar, kənd adları: © OpenStreetMap contributors, ODbL 1.0
- Bina konturları: Microsoft ML Buildings (ODbL) və OpenStreetMap. Hamısı Overture Maps 2026-12-16 buraxılışından
- Hündürlük: Terrain Tiles on AWS (Mapzen/Tilezen; SRTM və digər açıq mənbələr)
- Yer rəngi, dam rəngi, istixanaların yeri, ağacların yeri: dəyişdirilmiş Copernicus Sentinel məlumatı ehtiva edir, 2025–2026 (Sentinel-2 L2A, 33 buludsuz tarix; yer rəngi 17.05, 20.05 və 04.06.2026; uzaq relyef 17.05.2026)
- Google, Yandex, Bing, Apple və Esri şəkillərindən istifadə olunmayıb

### Nə ölçülüb, nə təxmindir
| Ölçülmüş | Təxmin |
|---|---|
| yolların xətti, dəmir yolu, çaylar (OSM) | yolun eni; etiketsiz küçələrin örtüyü (400 m-dəki etiketli küçələrə görə) |
| evlərin yeri və konturu (Microsoft ML, OSM); yola toxunan 198 bina 3,1 m-ə qədər sürüşdürülüb və ya kəsilib | mərtəbə sayı, divar materialı, pəncərə, eyvan, şüşəbənd |
| istixana olan sahələr (peykdə plyonka izi, piksel 10 m) | hər istixananın dəqiq sərhədi və sayı |
| damın ümumi rəngi | dam forması və örtük növü |
| ağaclıq və kanal boyu kolluq (NDVI) | tək-tək ağacların yeri və növü |
| | hasar, darvaza, talvar, bostan, dirək, qaz borusu, həyət sərhədi |

Təkrar qurmaq (iş qovluğu `game/`-in üstündədir, Overture faylları `data/`-da): `overture.py` → `geojson.py` → `sentinel-scan.py` → `sentinel-stack.py` → `sentinel-features.py` → `node build-chunks.mjs`. `fetch-osm.mjs` istixanaları gətirmir, ondan sonra `sentinel-features.py` işləməlidir.

`area.geojson`, `roads.json` və `chunks/` ODbL altında paylaşılır.

## Səslər
Hamısı real yazıdır, USC sound effects archive (archive.org, CC0 1.0). Dövrəyə kəsilib, səviyyəsi bərabərləşdirilib, sintez yoxdur.
Bunlar oyundakı konkret modellərin öz yazıları deyil: eyni silindr sayına yaxın real mühərriklərdir.

| Oyunda | Yazı | Kolleksiya |
|---|---|---|
| BMW boş gediş | G13-16-Low Engine Idling | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| BMW F30/F10 orta dövr | VEHCar_Car engine start medium distance; idle; idle_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| BMW yüksək dövr | VEHRace_1972 Porsche in fast; idle; stop_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| BMW ən yüksək dövr | VEHRace_1972 Porsche drive by fastw_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| BMW F10, X5 | R03-54-Old Auto Motor Constant High Speed | https://archive.org/details/Red_Library_Cars_2 |
| X5 boş gediş | G13-18-Big Engine Idle | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| AMG, X6 boş gediş | G13-15-V8 Engine Idle Out | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| AMG, X6 V8 | VEHCar_Large car interior start & drive; speeds_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| AMG V8 | VEHCar_Thunderbird in fast and stop with skid; engine_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| Lada boş gediş | R16-59-Steady Idling Motor | https://archive.org/details/Red_Library_Cars_3 |
| Lada 07, Prius (4 silindr) | G13.1-16-Hillman Minx | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| Lada, Prius (4 silindr) | G13-23-Austin Motor Car | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
| Lada 011 (4 silindr) | VEHAtv_VW dune buggy starts & drives around_CS_USC | https://archive.org/details/SSE_Library_VEHICLES |
| Prius, NPC maşınlar | G13-19-Car Steady 30 MPH | https://archive.org/details/GOLD_TAPE_13_13.1_Cars |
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
