# Udemy Dublaj

Udemy derslerinin altyazısını Türkçeye çevirip doğal bir sesle, videoyla eşzamanlı okuyan eklenti (Manifest V3). Chromium tabanlı masaüstü tarayıcılar içindir. Kişisel kullanım.

## Önce oku

- `docs/SPEC.md`: ne yapıyoruz, kabul ölçütleri
- `docs/PLAN.md`: fazlar ve güncel durum
- `docs/TESTING.md`: elle yapılacak testler

## Üç öncelik

Bir karar bunlarla çelişiyorsa dur ve kullanıcıya sor.

1. **Ses geç kalmaz.** Her cümle, zamanı gelmeden önce üretilmiş ve bellekte hazır olur. Hazır değilse video bekler; ses asla geriden gelmez ve cümle atlanmaz.
2. **Ses doğal olur.** Tek ses motoru yerel Supertonic 3'tür. `speechSynthesis` gibi robotik bir sese sessizce geçme. Üretilmiş sesi oynatırken hızlandırma; hızı üretim sırasında ver ve üst sınırı (`docs/SPEC.md` G5) aşma.
3. **Kadın ve erkek sesi seçilebilir.** `F1`-`F5` kadın, `M1`-`M5` erkek.

## Değişmez kurallar

- Ücretli servis, API anahtarı ve uzak sunucu YOK. Çeviri ve ses cihazda çalışır.
- Çalışma sırasında dış adrese istek atma. Ses modeli `npm run setup` ile önceden iner. Tek istisna: Udemy oynatıcısının yüklediği `.vtt` altyazı dosyası.
- Videoyu veya sesi indirme, kaydetme. DRM'ye dokunma.
- Yeni npm bağımlılığı veya manifest izni eklemeden önce kullanıcıya sor.
- `chrome.*` dışında tarayıcıya özgü API kullanacaksan önce özelliğin varlığını denetle. Tarayıcı adına göre dallanma.

## Teknik yapı

- Düz JavaScript, derleme adımı yok. Klasör tarayıcıya doğrudan yüklenir.
- `src/core/`: saf mantık. DOM, `chrome.*` ve `window` kullanamaz; her dosyanın testi olur.
- `src/content/`: Udemy sayfası, çeviri, oynatma, arayüz.
- `src/core/` ve `src/content/` ES modülü değildir: her dosya bir IIFE'dir, `globalThis.UD` nesnesine eklenir ve bağımlılık sırasıyla `manifest.json` içindeki `js` listesine yazılır.
- `src/tts/` ve `pages/`: eklenti sayfaları, ES modülü kullanır.
- `vendor/supertonic/`: dış kod, elle düzenleme. `vendor/ort/` ve `assets/` kurulumla oluşur, git'e girmez.
- Udemy'ye özgü tüm CSS seçicileri `src/content/selectors.js` içinde durur.

## Komutlar

- `npm install`, sonra `npm run setup`: ses motorunu ve modeli indirir (bir kez)
- `npm test`: birim testleri (Node 20+)
- Yükleme: `chrome://extensions` (Edge'de `edge://extensions`) > Geliştirici modu > Paketlenmemiş öğe yükle
- Ses denemesi: eklentinin **Ayrıntılar > Uzantı seçenekleri** sayfası
- Kod değişince: eklentiyi yenile, sonra Udemy sekmesini yenile

## Dikkat edilecek noktalar

**Zamanlama**
- Sesi `AudioContext` saatine göre `source.start(when)` ile başlat. `setTimeout` ile başlatma.
- Üretilen sesin başındaki sessizliği `UD.trimSilence` ile kırp; yoksa ses geç kalmış gibi duyulur.
- Süreyi karakter sayısından tahmin etme. `predictDuration()` üretimden önce gerçek süreyi verir.
- Üretim tek sırada yürür. Sarmada kuyruğu boşalt, yeni konumu öne al, eski sonuçları oturum numarasıyla ele.

**Ses motoru**
- Model eklentinin offscreen belgesinde bir kez yüklenir; service worker kapanabileceği için orada çalıştırma.
- `chrome.runtime` mesajları `ArrayBuffer` taşımaz. PCM'i 16 bit base64 olarak gönder.
- Önce WebGPU, olmazsa WASM dene.

**Çeviri**
- `Translator.create()` model indirecekse kullanıcı tıklaması ister. Popup'taki tıklama sayfa için geçerli sayılmaz; başlatma düğmesi sayfanın içinde olmalı.
- `Translator` worker ve service worker içinde yoktur.

**Udemy**
- Altyazı `textTracks` içinde yoktur; `.vtt` dosyasından okunur (`docs/SPEC.md` G1). Adresinin sorgu kısmı imza taşıyabilir, konsola yazma.
- Tek sayfalı uygulamadır: ders değişince sayfa yenilenmez, `video` öğesi değişebilir.
- Sayfa yapısını tahmin etme. Seçici gerekiyorsa kullanıcıdan DevTools çıktısı iste.

## Çalışma biçimi

1. `docs/PLAN.md` içindeki ilk tamamlanmamış fazı bul. Tek seferde yalnızca bir faz yap.
2. Kod yazmadan önce kısa planını ve değişecek dosyaları söyle.
3. `src/core/` için önce testi yaz.
4. Bitince `npm test` çalıştır ve kullanıcıya elle deneyeceği adımları ver.
5. Udemy'de çalıştığını ve sesin doğal olduğunu kendin doğrulayamazsın. Kullanıcı onaylamadan fazı tamamlandı işaretleme.
6. Onaydan sonra `docs/PLAN.md` dosyasını güncelle; önemli kararları "Karar günlüğü" bölümüne ekle.

Kullanıcıyla Türkçe konuş. Kod adları İngilizce, yorumlar ve arayüz metinleri Türkçe olsun.
