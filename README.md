# Kənd Yolu

Metsamula, Daştəpə, Şüləvər, Araplı, Yeni Mahmudlu, Yenikənd və Seyidqocalı kəndlərinin 1:1 ölçülü 3D sürmə oyunu. Tam statikdir, build addımı və server tələb etmir.

## GitHub Pages-ə yükləmək
1. GitHub-da yeni repo yarat və bu qovluğun **içindəki** bütün faylları repo kökünə yüklə (`index.html` kökdə olmalıdır). Çox fayl olduğu üçün `git push` və ya GitHub Desktop rahatdır.
2. Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, qovluq `/ (root)`.
3. 1–2 dəqiqəyə `https://<ad>.github.io/<repo>/` açılır.

Kompüterdə yoxlamaq: `python3 -m http.server` yazıb `http://localhost:8000` aç. `index.html`-i iki kliklə açmaq olmur, brauzer modulları `file://` ünvanda bloklayır.

## Telefonda
- Oyun yalnız yan ekranda işləyir, dik tutanda "Telefonu yan çevir" çıxır və oyun pauzaya keçir.
- iPhone Safari-də saytın özü tam ekrana keçə bilmir. Ünvan sətri olmasın deyə: Paylaş → Ana ekrana əlavə et, sonra ikondan aç.
- Düymələrin ölçüsü və şəffaflığı: Ayarlar → İdarəetmə. G-ölçən telefonda ilkin olaraq bağlıdır.
- Başlanğıc kəndi menyuda "Haradan başlayaq?" ilə seçilir. Pauzada "Başqa yerə keç" var, böyük xəritədə isə istədiyin yerə toxunub "Bura keç" bas. "Peyk" düyməsi yolların altında peyk şəklini göstərir.

## Xəritə
- Sərhəd: south 41.341, west 44.839, north 41.377, east 44.912 (6,1 × 4,0 km)
- Başlanğıc 41.3570260, 44.8537106 · Son 41.3602268, 44.8989847
- `assets/map/area.geojson`: yollar, binalar, torpaq, su. Redaktə edib `node tools/build-chunks.mjs` işlət, hasar, ağac, dirək və 250 m-lik chunk-lar yenidən qurulur.
- `node tools/fetch-osm.mjs`: eyni sərhəd üçün Overpass API-dən təzə məlumat çəkir. İstixanaları gətirmir: ondan sonra `tools/sentinel-features.py`, sonra `node tools/build-chunks.mjs` işlət (tam ardıcıllıq `CREDITS.md`-də).
- Başqa ərazi üçün `meta.json`, `height.bin` və `ground*.jpg` də dəyişməlidir.

## Ev redaktoru

Pauza → Ev redaktoru. Addım-addım təlimat: `SEKIL-TELIMATI.md`. Dəyişikliklər brauzerdə saxlanır, `houses.json` kimi çıxarılıb `assets/map/houses.json` yerinə qoyulanda hamıya görünür (açıq repoya şəkilsiz variantı qoy).

## Hazır 3D maşın modeli qoymaq
Maşın modelləri `assets/cars/<id>.glb` (oyunçu) və `<id>_low.glb` (trafik) fayllarıdır. Mənbə və müəlliflər `CREDITS.md`-dədir.

## Kod
| Fayl | Nə edir |
|---|---|
| `js/map.js` | hündürlük, yol qrafı, marşrut |
| `js/world.js` | relyef, yol, ev, hasar, ağac, səma, chunk yükləmə |
| `js/cars.js` | 5 maşının göstəriciləri, modeli, nömrə nişanı |
| `js/physics.js` | asqı, təkər, mühərrik, qutu, ABS/TCS/ESP, toqquşma |
| `js/editor.js`, `js/houses.js` | ev redaktoru və ev dəyişiklikləri |
| `js/traffic.js` | NPC maşın və piyadalar |
| `js/input.js` | klaviatura, toxunma, giroskop, geympad |
| `js/audio.js` | səs |
| `js/settings.js` | keyfiyyət profilləri, cihaz tanıma |

Mənbələr və lisenziyalar: `CREDITS.md`

Müstəqil yoxlama (mənbə ilə oyun faylları, hər 100x100 m sektor): `python3 tools/qc-export.py ../data src.json && node tools/qc-sectors.mjs src.json ../data/osm_all.json qc.json`
