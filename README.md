# <img src="icons/icon48.png" width="32" height="32" alt=""> Udemy Dublaj

Udemy derslerini doğal bir Türkçe sesle, videoyla eşzamanlı dinlemeni sağlayan tarayıcı eklentisi (Manifest V3). Ücretsizdir; çeviri ve ses cihazında üretilir. Kişisel kullanım içindir.

> Bu proje Udemy ile bağlantılı değildir; Udemy tarafından desteklenmez veya onaylanmaz. "Udemy", sahibinin ticari markasıdır.

![Eklenti popup'ı, açık ve koyu tema](docs/popup.png)

## Ne yapar?

- Türkçe altyazı varsa doğrudan okur, yoksa İngilizce altyazıyı Türkçeye çevirir.
- Her cümleyi önceden üretir. Ses hazır değilse video bekler; ses geriden gelmez, cümle atlanmaz.
- 5 kadın ve 5 erkek sesi sunar. Türkçe cümle okunurken orijinal sesi kısar; düzeyi ayarlanabilir.
- Video hızını izler ve sesin perdesini bozmadan hızlandırır (en çok 1,9 kat).
- Genel, gitar ve yazılım terim sözlükleri vardır; konu kurs başlığından kendiliğinden seçilir. Komut, kod ve dosya adlarını çevirmez.
- Ses motoru yanıt vermezse onu yeniden kurar; olmazsa dublajı kapatıp orijinal sesle sürdürür.

Altyazısız derslerde çalışmaz. Videoyu veya sesi kaydetmez. Çeviri otomatiktir, hata yapabilir.

## Desteklenen tarayıcılar

Chromium 138 veya üstünü kullanan masaüstü tarayıcılar içindir. Firefox, Safari ve mobil desteklenmez.

| Tarayıcı | Çeviri motoru | Durum |
|---|---|---|
| Brave | Bergamot (yerel) | Denendi (159) |
| Chrome, Edge | Varsa tarayıcının Translator API'si, yoksa Bergamot | Ayrıntılı denenmedi |
| Opera, Vivaldi vb. | Varsa Translator API, yoksa Bergamot | Denenmedi |

Ses üretimi WebGPU ile hızlıdır. WebGPU yoksa işlemci kullanılır; bu yol belirgin biçimde yavaş olabilir.

## Kurulum

Git ve Node 20 veya üstü gerekir.

```
git clone https://github.com/ariffugur/UdemyDub.git
cd UdemyDub
npm install
npm run setup
```

Son komut ses ve çeviri modellerini indirir; birkaç yüz MB yer kaplar ve bir kez yapılır.

Sonra:

1. `chrome://extensions` sayfasını aç (Brave'de `brave://extensions`, Edge'de `edge://extensions`).
2. **Geliştirici modu**nu aç.
3. **Paketlenmemiş öğe yükle** ile proje klasörünü seç.

Kodu güncelledikten sonra eklentiyi, ardından Udemy sekmesini yenile.

## Kullanım

1. Udemy'de bir ders aç, Türkçe veya İngilizce altyazıyı etkinleştir.
2. Oynatıcının üzerindeki **Dublaj** düğmesine bas. İlk açılışta model yüklenirken biraz bekler.
3. Eklenti simgesinden sesi seç ve **Dinle** ile dene; orijinal ses düzeyini de buradan ayarla. Popup, dublajın açık, kapalı veya hazırlanıyor olduğunu ve varsa hatayı gösterir. Açık ve koyu temaya uyar, klavyeyle kullanılabilir.

Sesleri ve çeviriyi ayrıca denemek için eklentinin **Ayrıntılar > Uzantı seçenekleri** sayfasını aç.

## Gizlilik

Eklenti kurulumdan sonra bir sunucuya veri göndermez ve API anahtarı istemez. Çalışırken yalnızca oynatıcının kullandığı altyazı dosyasını Udemy'den ister. Translator API kullanılıyorsa tarayıcı kendi çeviri modelini indirebilir.

## Geliştirme

`npm test` birim testlerini çalıştırır. Derleme adımı yoktur.

- [Gereksinimler](docs/SPEC.md)
- [Elle test listesi](docs/TESTING.md)

## Kullanılan bileşenler

- Supertonic 3: kod MIT, model OpenRAIL-M (kullanım kısıtları içerir)
- ONNX Runtime Web: MIT
- Bergamot çeviri motoru: MPL-2.0
