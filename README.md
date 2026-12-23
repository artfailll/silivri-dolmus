# Silivri Dolmuş

Three.js ile yapılmış 3B dolmuş oyunu. Silivri'nin yolları, köyleri, durakları, benzinlikleri ve binaları OpenStreetMap verisinden üretilir; hatlar ve 2026 ücretleri gerçek BL minibüs hatlarıdır.

**Telefona kurmak için:** [Son sürüm](../../releases/latest) sayfasından `SilivriDolmus.apk` dosyasını indir.

## Derleme

    npm ci
    sh build.sh                 # web/game.js
    node tools/serve.mjs        # http://localhost:8123

APK, GitHub Actions içinde derlenir ve emülatörde açılarak denenir (`.github/workflows/apk.yml`).

- `src/` oyun kodu, `web/` paketlenen dosyalar, `android/` WebView kabuğu
- `tools/prep.mjs` ham OSM verisini oyun haritasına çevirir (ham veri depoda yoktur)
- `tools/grade.mjs` yollarda basamak ve aşırı eğim arar

## Veri

- Harita verisi © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıda bulunanları. `web/data/` bu veriden türetilmiştir ve [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) ile sunulur.
- Yükseklik: [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (SRTM ve diğer kaynaklar).
- OSM'de binası olmayan köylerde bazı evler yol boyunca otomatik yerleştirilmiştir.

Resmî bir uygulama değildir.
