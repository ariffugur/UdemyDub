# Spec: Udemy Dublaj

## Amaç

Yabancı dildeki bir Udemy dersini, ücretli servis kullanmadan, doğal bir Türkçe sesle ve videoyla eşzamanlı izlemek.

## Öncelikler

1. Ses gecikmez.
2. Ses doğaldır.
3. Kadın veya erkek sesi seçilebilir.
4. Chromium tabanlı tarayıcılarda çalışır.

## Kapsam

**İlk sürümde var**
- Altyazısı olan Udemy dersleri (`*.udemy.com`)
- İngilizceden Türkçeye çeviri; Türkçe altyazı varsa doğrudan kullanım
- Yerel Supertonic 3 modeliyle 5 kadın ve 5 erkek sesi

**İlk sürümde yok**
- Altyazısız dersler (konuşma tanıma)
- Ses klonlama, dudak senkronu, konuşmacı ayırma
- Video veya dublajı dosya olarak kaydetme
- Mobil, Firefox, Safari

## Tarayıcı desteği

| Tarayıcı | Seslendirme | İngilizce > Türkçe çeviri |
|---|---|---|
| Chrome 138+ | Var | Yerleşik Translator API |
| Edge 148+ | Var | Yerleşik Translator API |
| Brave (159'da ölçüldü) | Var | Yerleşik çeviri yok; yerel Bergamot (Faz 2) |
| Opera, Vivaldi vb. (Chromium 138+) | Var | Translator API varsa o, yoksa yerel Bergamot |

Karar tarayıcı adına göre değil, özelliğin varlığına göre verilir. Translator API varsa o, yoksa yerel Bergamot motoru kullanılır (Faz 2).

## Kullanıcı akışı

1. Kullanıcı dersi açar ve altyazıyı etkinleştirir.
2. Oynatıcının üzerindeki **Dublaj** düğmesine basar.
3. Video durur, "Hazırlanıyor" görünür, ilk cümleler üretilir.
4. Video ve Türkçe ses birlikte başlar. Orijinal ses, Türkçe cümle okunurken kısılır.
5. Kullanıcı popup'tan Kadın/Erkek, ses numarası ve konuşma hızını değiştirebilir.
6. Düğmeye yeniden basınca her şey eski hâline döner.

## Veri akışı

```
Altyazı -> Cümle birleştirici -> Çevirmen -> Süre ölçümü -> Üretim -> Ses tamponu -> Oynatıcı
                                                  |                       |
                                             Zamanlayıcı ----------> video öğesi
```

| Parça | Dosya | Görev |
|---|---|---|
| Altyazı kaynağı | `src/content/captions.js` | `.vtt` adresini yakalar ve dosyayı ister |
| Altyazı ayrıştırıcı | `src/core/vtt.js` | Dosya seçimi, dil kodu, `{start, end, text}` listesi |
| Cümle birleştirici | `src/core/segmenter.js` | Bölünmüş altyazılardan tam cümle kurar |
| Terim sözlüğü | `src/core/glossary.js` | Terimlerin çevirisini ve okunuşunu düzeltir |
| Çevirmen | `src/content/translator.js` | Translator API veya Bergamot, önbellek |
| Zamanlayıcı | `src/core/scheduler.js` | Tempo, bekletme ve tampon kararı |
| Ses hazırlığı | `src/core/audio.js` | Baştaki ve sondaki sessizliği kırpar |
| Ses motoru | `src/tts/engine.js` | Supertonic 3: süre ölçümü ve üretim |
| Motor sahibi | `src/tts/offscreen.js` | Modeli yüklü tutar, üretim kuyruğunu işler |
| Oynatıcı | `src/content/player.js` | Web Audio ile tam zamanında çalar |
| Denetleyici | `src/content/controller.js` | Video olaylarını dinler, parçaları bağlar |
| Arayüz | `src/content/overlay.js`, `src/popup/` | Düğme, durum, ayarlar |

## Gereksinimler

### G1. Altyazı
- Altyazının tamamı baştan alınır; önceden üretim buna dayanır.
- Kaynak, oynatıcının kendi yüklediği `.vtt` dosyasıdır. `video.textTracks` kullanılmaz (Udemy'de boş).
- Adres `PerformanceObserver` ile yakalanır. `thumb-sprites.vtt` altyazı değildir, elenir.
- Dil, adresteki koddan anlaşılır (ör. `tr_TR`).
- Dosya, sorgu parametreleri dahil tam adresiyle istenir. Tam adres konsola yazılmaz.
- Ders değişince eski dersin dosyası kullanılmaz.
- Önce ek izin olmadan `fetch` denenir. CORS engellerse yalnızca `https://*.udemycdn.com/*` izni kullanıcıya sorulur.
- Ekranda beliren yazıyı anlık okuma yöntemi KULLANILMAZ: cümle ancak söylenirken görüldüğü için ses kaçınılmaz olarak gecikir.
- Zamanlı altyazı alınamıyorsa nedeni gösterilir ve dublaj başlamaz.

### G2. Cümle birleştirme
- Parçalar `.`, `?`, `!`, `…` görülene kadar birleştirilir.
- 1,5 saniyeden uzun boşlukta veya 220 karakter sınırında bölünür.
- Noktalama içermeyen otomatik altyazılarda da çalışır.

### G3. Çeviri
- Ses tamponundan daha ilerisi çevrilmiş olur.
- Aynı cümle aynı oturumda ikinci kez çevrilmez.
- Translator API varsa o, yoksa yerel Bergamot kullanılır. Bergamot modeli kurulumda iner.
- Çeviri yapılamıyorsa neden söylenir; yabancı metin Türkçe sesle okunmaz.

### G4. Gecikmesiz oynatma
- Oynatma konumunun en az **30 saniye** ilerisi üretilmiş tutulur.
- Başlatmada en az 2 cümle hazır olmadan video oynamaz.
- Ses, `AudioContext` saatine göre cümlenin başlangıç anına yerleştirilir.
- Üretilen sesin başındaki sessizlik kırpılır.
- Sıradaki cümle zamanında hazır değilse video, cümle hazır olana kadar durur. Ses geç başlatılmaz.
- Sarmada üretilmiş cümle varsa hemen çalar; yoksa yeni konum öne alınır ve video kısa süre bekler.
- Üretim gerçek zamandan yavaşsa kullanıcı uyarılır ve üretim adımı bir kademe düşürülür.

### G5. Doğal ses
- Motor: Supertonic 3, 44,1 kHz, dil `tr`, varsayılan 8 üretim adımı.
- Cümleler bölünmeden, tek seferde üretilir.
- Kullanıcı konuşma hızını **1,0x-1,8x** arasında seçer; varsayılan 1,0x.
- `tempo = doğal süre / kullanılabilir süre`; alt sınırı seçilen hızdır.
- Üst sınır, video 1x iken `en küçük(seçilen hız × 1,25; 1,8)`; video 1x'in üstündeyken 1,8'dir.
- Üst sınır yetmezse video, cümle bitene kadar bekler. Ses daha fazla hızlandırılmaz.
- Tempo üretim sırasında verilir; hazır sesin hızı değiştirilmez.
- Video hızı veya konuşma hızı değişince çalınmamış cümleler yeni tempoyla yeniden üretilir.
- Teknik terimler için okunuş düzeltmesi yapılabilir (ör. `API` > `ey pi ay`).

### G6. Ses seçimi
- Popup'ta önce **Kadın / Erkek**, sonra 1-5 arası ses seçilir. Her sesin "Dinle" düğmesi vardır (Faz 3).
- 10 sesin hepsi sunulur. Varsayılan Kadın 1'dir; son seçilen ses hatırlanır.
- Ses değişince çalan cümle biter, sonrakiler yeni sesle üretilir.

### G7. Orijinal ses ve denetim
- Orijinal ses yalnızca Türkçe cümle okunurken kısılır (varsayılan %15), aralarda yumuşakça eski düzeyine döner.
- Dublaj kapatılınca orijinal ses eski düzeyinde kalır.
- Duraklatmada iki ses birlikte durur.
- Eklentinin kendi bekletmesi, kullanıcının duraklatmasıyla karıştırılmaz.

### G8. Ayarlar
`chrome.storage.local` içinde saklanır.

| Ayar | Varsayılan |
|---|---|
| Cinsiyet | Kadın |
| Ses numarası | 1 |
| Orijinal ses düzeyi | %15 |
| Konuşma hızı | 1,0x |
| Üretim adımı | 8 |
| Terim sözlüğü | Boş |

## İlk sürümün kabul ölçütleri

- [ ] Hiçbir cümle, videodaki başlangıcından 100 ms'den fazla geç başlamaz.
- [ ] Model yüklüyken dublaj 5 saniye içinde başlar.
- [ ] 10 dakikalık derste, başlangıçtan sonra tampon boşaldığı için bekleme olmaz (hedef bilgisayarda).
- [ ] 10 kez ileri/geri sarmada üst üste binen ses oluşmaz.
- [ ] Kullanıcı en az bir kadın ve bir erkek sesini "doğal" bulur.
- [ ] Ders değişince eski dersin sesi susar.
- [ ] Kapatınca orijinal ses düzeyi geri gelir.
- [ ] Kurulumdan sonra eklenti dış adrese istek göndermez (tarayıcının çeviri modeli indirmesi ve Udemy'nin altyazı dosyası hariç).
- [ ] Chrome, Edge ve bir diğer Chromium tarayıcısında denendi.

## Bilinen riskler

| Risk | Karşılık |
|---|---|
| Türkçe ses yeterince doğal bulunmayabilir | Faz 0'da dinle; beğenilmezse başka kod yazmadan motoru değiştir |
| Bilgisayar gerçek zamandan yavaş üretebilir | Faz 0'da ölç; adımı düşür veya dersi önceden hazırla |
| `.vtt` isteğini CORS engelleyebilir | Önce izinsiz dene; olmazsa `udemycdn.com` iznini sor |
| Diğer Chromium tarayıcılarında çeviri API'si olmayabilir | Özellik denetimi; Faz 2'de Bergamot |
| Bergamot İngilizce > Türkçe modeli Brave'de çalışmayabilir | Faz 2 küçük bir denemeyle başlar |
| 1,25 üstü tempoda ses doğallığı henüz dinlenmedi | Faz 1'de deneme sayfasında 1,8'e kadar dinle |
| Supertonic arşivlendi, güncelleme almıyor | Kod `vendor/` içinde, model sürümü sabit ve yerel |

## Lisanslar

- Supertonic kodu MIT, model OpenRAIL-M (kullanım kısıtları içerir). Eklenti dağıtılacaksa model lisansı ayrıca incelenmeli.
- ONNX Runtime Web: MIT.
