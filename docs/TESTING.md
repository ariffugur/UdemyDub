# Elle test listesi

## Otomatik testlerin kapsamı

`npm test` model indirmeden ve tarayıcı açmadan çalışır. GitHub Actions aynı testleri Node 20, 22, 24 ve 26'da çalıştırır.

| Kapsanan | Nasıl |
|---|---|
| `src/core/` | Saf mantık doğrudan denenir |
| `src/content/`: `controller.js`, `translator.js`, `tts-client.js`, `player.js`, `preview.js`, `overlay.js`, `exclusive.js` | Sahte video, saat, ses motoru ve tarayıcı nesneleriyle |

Testi **olmayanlar**: `src/content/` içindeki `main.js`, `captions.js`, `selectors.js`; `src/tts/` (ses ve çeviri motorları), `src/popup/`, `src/background.js`, `pages/` ve `tools/setup.mjs`.

Kapsanan dosyaların da her satırı denenmiş değildir. Güncel ölçüm için `node --test --experimental-test-coverage` (yalnızca testlerin yüklediği dosyaları listeler).

Otomatik testler gerçek Udemy sayfasını, WebGPU'yu, ses kalitesini ve gerçek zamanlamayı denemez; bunlar aşağıdaki elle testlerdedir.

## Hazırlık
- [ ] Chromium 138 veya üstü tarayıcı
- [ ] `npm run setup` hatasız bitti
- [ ] Eklenti sayfasında hata yok
- [ ] Derste altyazı açık

## Ses kalitesi (Faz 0)
Ses deneme sayfasında, kulaklıkla:
- [ ] Beş kadın ve beş erkek sesi dinlendi
- [ ] Vurgu ve tonlama doğal
- [ ] `ç ğ ı ö ş ü` doğru
- [ ] Sayılar ve sürüm numaraları doğru (`Python 3.12`)
- [ ] İngilizce terimler anlaşılır (`API`, `deploy`, `framework`)
- [ ] 1,5 ve 1,9 tempoda anlaşılır; ses incelmiyor, titreme veya yankı yok

## Çeviri (Faz 2)
Ses deneme sayfasındaki çeviri bölümünde:
- [ ] "Motor" satırı kullanılan motoru gösteriyor (Brave: Bergamot, Chrome: Translator API)
- [ ] Aynı 25 cümle Chrome'da ve Brave'de çevrildi, sonuçlar karşılaştırıldı
- [ ] "İşaretsiz çeviriye dönülen" sayısı not edildi
- [ ] Terimlerin ekleri doğru, "Dinle" ile okunuşları anlaşılır

İngilizce altyazılı bir Udemy dersinde:
- [ ] Türkçe okunuyor, İngilizce cümle duyulmuyor
- [ ] Konsoldaki `[UD] Çeviri` satırında motor ve konu doğru
- [ ] Gitar kursunda konsolda `konu: guitar`, yazılım kursunda `konu: software`, belirsiz başlıkta `konu: general`
- [ ] Türkçe altyazılı derste `[UD] Çeviri` satırı yok

## Ses örneği ve ses düzeyi (Faz 3)
- [ ] Dinle: düğmede "Hazırlanıyor", ardından seçili ses duyuluyor
- [ ] Ders çalarken Dinle: video ve dublaj duruyor, üst üste ses yok, örnek bitince kaldığı yerden sürüyor
- [ ] Video duraklatılmışken Dinle: video kendiliğinden başlamıyor
- [ ] Arka arkaya basınca önceki örnek susuyor
- [ ] Örnek çalarken popup'ı kapat: örnek susuyor, ders sürüyor
- [ ] Sürgü %0 ve %100: cümle sırasında hemen etkili; aralarda ses eski düzeyinde
- [ ] Udemy'nin ses düğmesini değiştir: yeni düzey korunuyor
- [ ] Popup'ı yeniden aç: sürgü değeri hatırlanmış

## Görünüm (Faz 5)
- [ ] Araç çubuğunda simge açık ve koyu temada seçiliyor
- [ ] Popup açık ve koyu temada okunaklı
- [ ] Popup durumu: ders dışında "Udemy dersi açık değil"; dublajı açıp kapatınca açık popup güncelleniyor
- [ ] Altyazısı kapalı derste Dublaj'a basınca popup'ta neden yazıyor
- [ ] Tab, ok tuşları ve Enter ile tüm ayarlar kullanılabiliyor
- [ ] Ses ve orijinal ses düzeyi önceki değerleriyle geliyor
- [ ] Udemy üzerindeki düğme normal, sinema ve tam ekranda görünüyor

## Temel
- [ ] Dublaj düğmesi görünüyor
- [ ] Başlatınca video, ses hazır olana kadar bekliyor; ikisi birlikte başlıyor
- [ ] Kapatınca Türkçe ses hemen susuyor, orijinal ses geri geliyor
- [ ] Kadın/Erkek değişimi sonraki cümlede etkili

## Senkron

Gerçek Udemy dersinde, konsol açıkken. Sahte sayfada denenemeyenler bunlar; kısa liste:

- [ ] Bilgisayarı ders çalarken uyut, birkaç dakika sonra uyandır: dublaj sürüyor veya nedeni yazıyor
- [ ] Ders sekmesini 10 dakika arkada bırak, bir de pencereyi küçült: ses sürüyor, video uzun süre takılıp kalmıyor
- [ ] İki sekmede iki ders aç, ikisinde de Dublaj'a bas: yalnızca sonuncusu konuşuyor, öbürü duraklamış ve "başka bir sekmede başlatıldı" yazıyor
- [ ] "Sonraki ders" düğmesine art arda bas, sonra Dublaj'ı aç: yeni dersin metni okunuyor, eski ses yok
- [ ] 2x hızda birkaç dakika izle, hızı değiştir: cümle yarım kalmıyor, ses geç kalmıyor
- [ ] 10 dakika izledikten sonra 5 dakika geriye sar: kısa beklemeyle yeniden okuyor
- [ ] Ses motoru takılırsa: konsoldaki `[UD] Motor durumu` satırını kaydet
- [ ] Video uzun beklerse: 20 sn sonra kendiliğinden sürüyor veya 40 sn sonra mesajla kapanıp orijinal sesle devam ediyor; `[UD] Video 20 sn'dir bekliyor` satırını kaydet

Genel:

- [ ] Konsol kaydında hiçbir cümle 100 ms'den fazla gecikmiyor
- [ ] Duraklat/devam: cümle kaldığı yerden sürüyor
- [ ] 10 sn geri: hemen çalıyor
- [ ] Uzak bir noktaya sarma: kısa bekleme, sonra eşzamanlı
- [ ] Hızlı arka arkaya sarma: üst üste ses yok
- [ ] Uzun cümlede video bekliyor ve kendiliğinden sürüyor
- [ ] Bekletme sırasında kullanıcı duraklatırsa video kendiliğinden başlamıyor

## Gezinme
- [ ] Sonraki derse geçiş
- [ ] Başka sekmeye geçip dönme
- [ ] Tam ekran: düğme ve mesaj görünüyor, girip çıkarken dublaj kesilmiyor
- [ ] Sinema modu: aynı şekilde
- [ ] Düğme Udemy'nin düğmelerini ve altyazıyı kapatmıyor (normal, sinema, tam ekran)

## Hata durumları
- [ ] Altyazısız ders: anlaşılır mesaj
- [ ] Model dosyaları eksik: kurulum yönergesi
- [ ] Çeviri başlatılamıyor (`assets/bergamot` eksik): anlaşılır mesaj, İngilizce okunmuyor
- [ ] Ses motoru takılırsa: konsolda `[UD] Ses motoru toparlanıyor`, ardından dublaj sürüyor veya mesajla kapanıp orijinal ses açılıyor
- [ ] Türkçe ve İngilizce dışında altyazı: anlaşılır mesaj

## Tarayıcılar

| Tarayıcı ve sürüm | Ses | Çeviri | Senkron |
|---|---|---|---|
| Chrome | | | |
| Edge | | | |
| Diğer: | | | |

## Hata bildirme biçimi

```
Tarayıcı ve sürüm:
Ders dili / altyazı dili:
Seçili ses:
Ne yaptım:
Ne bekliyordum:
Ne oldu:
Konsoldaki [UD] satırları:
```
