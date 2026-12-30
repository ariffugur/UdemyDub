# Plan

**Güncel faz: 1**

Her faz tek başına denenebilir bir sonuç verir. Bir faz, kullanıcı deneyip onaylayınca biter.

## Faz 0: Sesi dinle, varsayımları ölç (tamamlandı, 2026-12-30)
Amaç: Projenin dayandığı belirsizlikleri kod yazmadan önce gidermek. **Ses doğal bulunmazsa Faz 1'e geçilmez.**

- [x] Kurulum betiği, ses motoru ve ses deneme sayfası
- [x] Udemy tanılama betiği (`src/content/probe.js`)
- [x] `npm install`, `npm run setup`, eklentiyi yükle
- [x] Ses deneme sayfasında 10 sesi dinle
- [x] Udemy'de bir ders aç, konsoldaki `[UD]` raporunu al
- [x] Altyazı kaynağına karar ver
- [x] Tabloyu tamamla

| Ölçüm | Sonuç |
|---|---|
| Beğenilen kadın / erkek sesi | 10 sesin hepsi doğal; varsayılan Kadın 1 |
| WebGPU veya WASM | WebGPU (Brave 159) |
| Üretim hızı (hedef: 2x gerçek zaman veya üstü) | 14,8x (F2: 9,7 sn ses, 0,7 sn'de) |
| `textTracks` tüm satırları veriyor mu? | Hayır, liste boş |
| `.vtt` dosyası görünüyor mu? | Evet (`tr_TR`; ayrıca altyazı olmayan `thumb-sprites.vtt`) |
| Çeviri durumu: Chrome / Edge / diğer | Brave: API yok. Chrome ve Edge ölçülmedi |

## Faz 1: Türkçe altyazıyı gecikmesiz oku
Amaç: Çeviri olmadan, önceden üretim ve tam zamanlı oynatmayı kurmak.

- [x] `segmenter.js`, `scheduler.js`, `audio.js` ve testleri
- [ ] `vtt.js` ve testi: altyazı dosyasını seçme, dil kodu, ayrıştırma
- [ ] `captions.js`, `selectors.js`: `PerformanceObserver`, ders değişiminde eski adresi atma
- [ ] `.vtt` için izinsiz `fetch` dene; CORS engellerse `udemycdn.com` iznini sor (izinle istek service worker'dan yapılır)
- [ ] `src/tts/offscreen.js` ve service worker (`offscreen` izni eklenecek)
- [ ] `player.js`: Web Audio ile zamanlama
- [ ] `overlay.js`: Dublaj düğmesi ve "Hazırlanıyor" durumu
- [ ] `controller.js`: tampon, bekletme, duraklatma, sarma
- [ ] Popup: Kadın/Erkek, ses 1-5, konuşma hızı (1,0x-1,8x)
- [ ] `chrome.storage.local` (`storage` izni onaylandı): son ses ve hız hatırlanır
- [ ] `scheduler.js` ve testi: yeni tempo sınırları
- [ ] Ses deneme sayfasında tempo sürgüsünü 1,8'e çıkar, doğallığı dinle
- [ ] Orijinal sesi yalnızca cümle okunurken yumuşakça kıs
- [ ] Hata ayıklama kaydı: her cümle için planlanan ve gerçekleşen başlangıç farkı

Bitti sayılır: Türkçe altyazılı derste 5 dakika boyunca hiçbir cümle 100 ms'den fazla gecikmiyor.

## Faz 2: Çeviri
- [ ] İlk iş: Bergamot İngilizce > Türkçe modelinin Brave'de çalıştığını küçük bir denemeyle doğrula (yeni bağımlılık gerekirse önce sor)
- [ ] `translator.js`: Translator API varsa o, yoksa Bergamot; durum denetimi, model indirme ilerlemesi, önbellek
- [ ] Çeviriyi ses üretiminin önünde tut
- [ ] İkisi de çalışmıyorsa anlaşılır mesaj

Bitti sayılır: İngilizce altyazılı ders Türkçe ve gecikmesiz dinleniyor.

## Faz 3: Ses seçimi ve ayarlar
- [ ] Popup: her ses için Dinle düğmesi
- [ ] `glossary.js`: çeviri ve okunuş düzeltmesi, testleri

## Faz 4: Dayanıklılık
- [ ] Video hızı değişimi, ders değişimi, sekme değişimi
- [ ] Yavaş bilgisayarda üretim adımını düşürme
- [ ] Bellek: çalınmış ve uzak cümlelerin sesini bırak
- [ ] `docs/TESTING.md` "Senkron" bölümü

## Faz 5: Tarayıcılar ve kabul
- [ ] Chrome, Edge ve bir diğer Chromium tarayıcısı
- [ ] Tam ekran ve sinema modu
- [ ] SPEC kabul ölçütlerinin tamamı
- [ ] Tanılama betiğini kaldır veya ayara bağla

## Faz 6: İsteğe bağlı
- [ ] Altyazısız dersler için yerel Whisper

## Karar günlüğü

| Tarih | Karar | Neden |
|---|---|---|
| 2026-12-30 | Düz JavaScript, derleme yok | Kurulum ve hata ayıklama kolay |
| 2026-12-30 | `speechSynthesis` yerine Supertonic 3 | Yerel, Türkçe, kadın/erkek sesli; süre üretimden önce bilinir |
| 2026-12-30 | Cümleler 30 saniye önden üretilir, gerekirse video bekler | Ses gecikmesi kabul edilmiyor |
| 2026-12-30 | En yüksek tempo 1,25 | Hızlandırılmış ses yapay duyulur |
| 2026-12-30 | Ekrandaki yazıyı anlık okuma modu kaldırıldı | Doğası gereği gecikmeli |
| 2026-12-30 | `onnxruntime-web` geliştirme bağımlılığı eklendi | Modeli tarayıcıda çalıştırmak için gerekli |
| 2026-12-30 | Altyazı kaynağı oynatıcının `.vtt` dosyası | `textTracks` boş |
| 2026-12-30 | 10 ses de kalır, varsayılan Kadın 1; ses seçimi Faz 1'de, `storage` izni onaylı | Hepsi doğal bulundu |
| 2026-12-30 | Konuşma hızı 1,0x-1,8x; 1,25 sınırının yerini alır | Kullanıcı kararı |
| 2026-12-30 | Orijinal ses yalnızca cümle okunurken kısılır | Kullanıcı kararı |
| 2026-12-30 | Bergamot Faz 6'dan Faz 2'ye alındı | Brave'de Translator API yok |
