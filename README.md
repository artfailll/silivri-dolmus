# Silivri Dolmuş

Three.js ile yapılmış 3B dolmuş oyunu. Silivri'nin yolları, köyleri, durakları ve benzinlikleri OpenStreetMap'ten, binaları uydu izlerinden üretilir; hatlar ve 2026 ücretleri gerçek BL minibüs hatlarıdır.

**Android:** [Son sürüm](../../releases/latest) sayfasından `SilivriDolmus.apk` dosyasını indir.

**iPhone:** Safari ile https://artfailll.github.io/silivri-dolmus/ adresini aç, Paylaş > Ana Ekrana Ekle.

## Derleme

    npm ci
    sh build.sh                 # web/game.js, web/worker.js
    node tools/serve.mjs        # http://localhost:8123

APK, GitHub Actions içinde derlenir ve emülatörde açılarak denenir (`.github/workflows/apk.yml`).

- `src/` oyun kodu, `web/` paketlenen dosyalar, `android/` WebView kabuğu
- `tools/prep.mjs` ham OSM verisini oyun haritasına çevirir (ham veri depoda yoktur)
- `tools/grade.mjs` yollarda basamak ve aşırı eğim arar

## Veri ve kaynaklar

- Harita © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıda bulunanları. `web/data/` bu veriden türetilmiştir ve [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) ile sunulur.
- Bina izleri: [Microsoft GlobalMLBuildingFootprints](https://github.com/microsoft/GlobalMLBuildingFootprints) (ODbL). Yükseklikler: [3D-GloBFP](https://zenodo.org/records/15459025) (CC BY 4.0), uydu tahminidir.
- Yer rengi: [Sentinel-2 cloudless 2016](https://s2maps.eu) by EOX IT Services GmbH (CC BY 4.0, değiştirilmiş Copernicus Sentinel verisi).
- Arazi: [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).
- Yüzey ve gökyüzü: [Poly Haven](https://polyhaven.com) (CC0). İnsanlar ve hareketleri: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT).
- Yazı tipleri: Overpass, Roboto Condensed (OFL). [hls.js](https://github.com/video-dev/hls.js) (Apache 2.0). [three.js](https://threejs.org) (MIT).

Cepheler gerçek evlerin fotoğrafı değildir; bina yeri ve şekli gerçek veriden, boyu uydu tahminindendir. Resmî bir uygulama değildir.
