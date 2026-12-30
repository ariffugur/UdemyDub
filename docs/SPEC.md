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
5. Kullanıcı popup'tan Kadın/Erkek ve ses numarasını değiştirebilir.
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
| Terim sözlüğü | `src/core/glossary.js` | Terim listeleri, konu tahmini, okunuş listesi |
| Terim koruma | `src/core/terms.js`, `src/core/suffix.js` | Terimi işarete çevirir, denetler, Türkçe ekiyle geri koyar |
| Çeviri akışı | `src/core/translation.js` | İşaretsiz yeniden çeviri, önbellek |
| Çevirmen | `src/content/translator.js`, `src/tts/bergamot.js` | Motor seçimi: Translator API veya Bergamot |
| Zamanlayıcı | `src/core/scheduler.js` | Tempo, bekletme ve tampon kararı |
| Ses hazırlığı | `src/core/audio.js` | Sessizliği kırpar, tempoyu model ile hızlandırma arasında böler |
| Hızlandırma | `src/core/stretch.js` | Perdeyi koruyarak kısaltır (WSOLA) |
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
- `[Music]`, `♪` ve baştaki konuşmacı işareti okunmaz.
- Noktalama içermeyen otomatik altyazılarda da çalışır.

### G3. Çeviri
- Ses tamponundan daha ilerisi çevrilmiş olur.
- Aynı cümle aynı oturumda ikinci kez çevrilmez.
- Translator API varsa o, yoksa yerel Bergamot kullanılır. Bergamot modeli kurulumda iner.
- Motor yalnızca `src/content/translator.js` içinde seçilir ve değiştirilebilir.
- Türkçe altyazı varsa çeviri yapılmaz. Kaynak dil İngilizcedir; başka dilde neden söylenir.
- Komut, kod ve dosya adları her konuda çevrilmez.
- Terim listeleri: genel, gitar, yazılım. Konu kurs adından tahmin edilir; emin olunamazsa yalnızca genel liste kullanılır. Elle seçim yoktur; daha önce kaydedilmiş seçim yok sayılır. Seçilen konu konsoldaki `[UD] Çeviri` satırında yazar.
- Hem isim hem eylem olan terim (`pick`, `commit`, `loop`) yalnızca önündeki kelime isim olduğunu gösteriyorsa korunur.
- Çeviriden sonra her işaretin bir kez ve tanınan bir ekle geçtiği denetlenir. Geçmiyorsa cümle işaretsiz yeniden çevrilir; işaret hiçbir zaman okunmaz.
- Kalıp düzeltmeleri (`src/core/phrases.js`): "Hey everyone" > "Herkese merhaba"; gitar konusunda "play" > "çalmak".
- Çevirinin başındaki fazladan çizgi silinir.
- Çeviri yapılamıyorsa neden söylenir; yabancı metin Türkçe sesle okunmaz.

### G4. Gecikmesiz oynatma
- Oynatma konumunun en az **30 saniye** ilerisi üretilmiş tutulur.
- Başlatmada en az 2 cümle hazır olmadan video oynamaz.
- Ses, `AudioContext` saatine göre cümlenin başlangıç anına yerleştirilir.
- Üretilen sesin başındaki sessizlik kırpılır.
- Sıradaki cümle zamanında hazır değilse video, cümle hazır olana kadar durur. Ses geç başlatılmaz.
- Sarmada üretilmiş cümle varsa hemen çalar; yoksa yeni konum öne alınır ve video kısa süre bekler.
- Ses veya çeviri isteği süresinde yanıt vermezse (WebGPU'da üretim 10 sn, çeviri 15 sn) offscreen belge yeniden kurulur ve dublaj bulunduğu yerden sürer. Aynı dakika içinde yine takılırsa dublaj kapanır, video orijinal sesle sürer ve neden gösterilir. Olay `[UD]` ile yazılır.
- Arka plandaki sekmede dublaj sürer. Tarayıcı zamanlayıcıları yavaşlatsa da ses geç kalmaz, gerekirse video bekler.
- Uykudan dönünce ses saati yeniden başlatılır; ses üretimi hata verirse motor bir kez yeniden kurulur.
- Eklentinin kendi bekletmesi 20 sn sürerse durum konsola yazılır, yarım işler bırakılır ve bulunulan yerden yeniden başlanır. 20 sn daha sürerse dublaj kapanır, video orijinal sesle sürer ve neden gösterilir. Motorun kendi toparlanması ve süresi dolmamış yavaş istek bu süreye sayılmaz. Kullanıcının veya tarayıcının duraklattığı video başlatılmaz.
- Üretilmiş ses, konumun 60 sn gerisinden üretim ufkunun biraz ilerisine kadar bellekte tutulur; bırakılan cümleye dönülürse yeniden üretilir.
- Üretim gerçek zamandan yavaşsa kullanıcı uyarılır ve üretim adımı bir kademe düşürülür (Faz 7).

### G5. Doğal ses
- Motor: Supertonic 3, 44,1 kHz, dil `tr`, 8 üretim adımı. Adım için ayar yoktur; yavaş bilgisayarda düşürme Faz 7'dedir.
- Cümleler bölünmeden, tek seferde üretilir.
- Konuşma hızı ayarı yoktur. Temel tempo video hızıdır; cümle süreye sığsa bile uygulanır. Video 1x'in altındaysa ses 1x kalır.
- Cümle sığmazsa tempoya en fazla **1,25 kat** eklenir.
- Toplam tempo **1,9**'u geçmez. Hiçbir cümle 0,35 sn'den kısaya sıkıştırılmaz; tek kelimelik cümleler bunun altında anlaşılmıyor.
- **1,35**'e kadar tempo modelde üretilir (üstünde model kelime yutuyor), kalanı perdeyi koruyan WSOLA ile hızlandırılır.
- Üst sınır yetmezse video, cümle bitene kadar bekler. Ses daha fazla hızlandırılmaz.
- Başlayan cümle sonuna kadar okunur. Sesi yalnızca duraklatma, sarma, ders değişimi ve dublajı kapatma durdurur.
- Model, cümlenin başına ve sonuna hızdan bağımsız sessizlik koyar. Tempo modele doğrudan değil, `UD.splitTempo` ile yalnızca konuşmaya düşecek biçimde verilir.
- Tempo bütünüyle çalmadan önce, üretim aşamasında uygulanır. Oynatıcı ve zamanlama hazır sesin gerçek süresini kullanır; `playbackRate` ile hızlandırma yapılmaz.
- Video hızı değişince çalan cümle eski temposuyla biter, çalınmamış cümleler yeni tempoyla yeniden üretilir.
- İngilizce kalan terimlerin okunuş listesi vardır (ör. `API` > `ey pi ay`); yalnızca sesi etkiler.

### G6. Ses seçimi
- Popup'ta önce **Kadın / Erkek**, sonra 1-5 arası ses seçilir. Popup'taki **Dinle** düğmesi seçili sesi kısa bir Türkçe örnekle okur.
- Örnek hazırlanırken düğmede "Hazırlanıyor" yazar. Arka arkaya basınca önceki örnek susar.
- Örnek çalarken açık sekmedeki video ve dublaj durur, bitince kaldığı yerden sürer. Zaten durmuş video başlatılmaz.
- Popup kapanırsa örnek susar ve ders sürer. Kullanıcı videoyu başlatırsa örnek susar.
- 10 sesin hepsi sunulur. Varsayılan Kadın 1'dir; son seçilen ses hatırlanır.
- Ses değişince çalan cümle biter, sonrakiler yeni sesle üretilir.

### G7. Orijinal ses ve denetim
- Orijinal ses yalnızca Türkçe cümle okunurken kısılır, aralarda yumuşakça eski düzeyine döner.
- Düzey popup'taki %0-%100 sürgüsüyle seçilir (varsayılan %15) ve kullanıcının oynatıcıda seçtiği düzeye oranlanır. Değişiklik hemen uygulanır.
- Kullanıcı oynatıcının ses düzeyini değiştirirse yeni düzey korunur.
- Dublaj kapatılınca orijinal ses eski düzeyinde kalır.
- Dublaj düğmesi ve durum yazısı tam ekranda ve sinema modunda da görünür; mod değişimi dublajı kesmez. Düğme, oynatıcı kontrolleri gizlenince gizlenmez. Kanıt: kullanıcı, gerçek Udemy (2026-12-30).
- Duraklatmada iki ses birlikte durur.
- Aynı anda yalnızca bir sekmede dublaj çalar: son başlatılan çalar; öbür sekmenin dublajı kapanır, videosu duraklar ve nedeni düğmenin yanında yazar.
- Eklentinin kendi bekletmesi, kullanıcının duraklatmasıyla karıştırılmaz.

### G8. Ayarlar
`chrome.storage.local` içinde saklanır.

| Ayar | Varsayılan |
|---|---|
| Cinsiyet | Kadın |
| Ses numarası | 1 |
| Orijinal ses düzeyi | %15 |

### G9. Görünüm
- Simge: iki konuşma balonu (çeviri) ve ses dalgası; petrol mavisi ana renk, turuncu yalnızca vurgu. Kaynak `icons/logo.svg` (48 ve 128 piksel) ve `icons/logo-small.svg` (16 ve 32 piksel).
- Popup üstte simgeyi, adı ve dublajın durumunu gösterir: "Dublaj açık", "Dublaj kapalı", "Dublaj hazırlanıyor" veya "Udemy dersi açık değil". Popup açıkken güncellenir; dublaj hata ile kapandıysa kısa nedeni yazar.
- Sistemin açık ve koyu temasına uyar, klavyeyle kullanılır, dar pencerede taşmaz. Dış font veya görsel kullanılmaz.
- Udemy üzerindeki Dublaj düğmesi aynı simge ve renklerdedir.

## İlk sürümün kabul ölçütleri

Kapsam Brave'dir (2026-12-30). "Sahte sayfa": Udemy'yi taklit eden yerel sayfada, görünmez Brave ile ölçüm.

- [x] Hiçbir cümle, videodaki başlangıcından 100 ms'den fazla geç başlamaz. Kanıt: sahte sayfa; 120 cümlede en çok 28 ms, 10 sarmada 21 ms, arka plan sekmesinde 25 ms. Gerçek Udemy'de konsoldaki GEÇ satırlarına bakılmadı.
- [x] Model yüklüyken dublaj 5 saniye içinde başlar. Kanıt: sahte sayfa, 1,2 sn (modelin ilk yüklemesiyle 14,6 sn).
- [ ] 10 dakikalık derste, başlangıçtan sonra tampon boşaldığı için bekleme olmaz (hedef bilgisayarda). Denenmedi (10 dakika): sahte sayfada 9,5 dakikada bekleme olmadı; kullanıcı gerçek derste bu denemeyi yapmadı.
- [x] 10 kez ileri/geri sarmada üst üste binen ses oluşmaz. Kanıt: sahte sayfa, 25 seste 0.
- [x] Kullanıcı en az bir kadın ve bir erkek sesini "doğal" bulur. Kanıt: kullanıcı, Faz 0; 10 sesin hepsi.
- [x] Ders değişince eski dersin sesi susar. Kanıt: kullanıcı, gerçek Udemy (Faz 1 ve Faz 4).
- [x] Kapatınca orijinal ses düzeyi geri gelir. Kanıt: sahte sayfa, 0,7 > 0,7.
- [x] Kurulumdan sonra eklenti dış adrese istek göndermez (tarayıcının çeviri modeli indirmesi ve Udemy'nin altyazı dosyası hariç). Kanıt: kodda yalnızca paket içi dosyalar ve altyazı adresi isteniyor; sahte sayfada istekler yalnızca eklentiye ve Udemy adreslerine gitti (Türkçe altyazıyla).
- [ ] Chrome, Edge ve bir diğer Chromium tarayıcısında denendi. Denenmedi (Faz 7).

## Bilinen riskler

| Risk | Karşılık |
|---|---|
| Türkçe ses yeterince doğal bulunmayabilir | Faz 0'da dinle; beğenilmezse başka kod yazmadan motoru değiştir |
| Bilgisayar gerçek zamandan yavaş üretebilir | Faz 0'da ölç; adımı düşür veya dersi önceden hazırla |
| `.vtt` isteğini CORS engelleyebilir | Önce izinsiz dene; olmazsa `udemycdn.com` iznini sor |
| Diğer Chromium tarayıcılarında çeviri API'si olmayabilir | Özellik denetimi; Faz 2'de Bergamot |
| Bergamot çevirisi orta kalitede: deyimler, sen/siz karışması | Chrome'daki Translator API ile karşılaştır; motor değiştirilebilir |
| 1,35 üstünde sonradan hızlandırılan ses yapay duyulabilir | Udemy'de dinle; beğenilmezse `UD.MAX_TEMPO` düşürülür |
| Supertonic arşivlendi, güncelleme almıyor | Kod `vendor/` içinde, model sürümü sabit ve yerel |

## Lisanslar

- Supertonic kodu MIT, model OpenRAIL-M (kullanım kısıtları içerir). Eklenti dağıtılacaksa model lisansı ayrıca incelenmeli.
- ONNX Runtime Web: MIT.
- Bergamot çeviri motoru: MPL-2.0.
