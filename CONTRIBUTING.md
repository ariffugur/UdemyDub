# Katkı rehberi

*Contributions are welcome. Issues and pull requests may be written in Turkish or English.*

## Hata bildirme

[Yeni bir issue](https://github.com/ariffugur/UdemyDub/issues/new/choose) aç ve **Hata bildirimi** şablonunu doldur. Altyazı adresini (sorgu kısmı imza taşıyabilir) ve ders içeriğini paylaşma.

## Kurulum

Git ve Node 20 veya üstü gerekir.

```
npm install
npm test
```

Testler için bu yeterlidir. Eklentiyi tarayıcıda çalıştırmak için ayrıca `npm run setup` gerekir; adımlar [README](README.md#kurulum) içinde.

## Öncelikler

Bir değişiklik bunlardan biriyle çelişiyorsa kod yazmadan önce issue açıp konuşalım.

1. **Ses geç kalmaz.** Cümle zamanından önce hazır olur; hazır değilse video bekler, cümle atlanmaz.
2. **Ses doğal olur.** Tek ses motoru yerel Supertonic 3'tür; robotik bir sese (`speechSynthesis`) geçilmez. Ses çalınırken `playbackRate` ile hızlandırılmaz.
3. **Kadın ve erkek sesi seçilebilir.**

## Değişmez kurallar

- Ücretli servis, API anahtarı veya uzak sunucu yok. Çeviri ve ses cihazda çalışır.
- Çalışma sırasında dış adrese istek atılmaz. Tek istisna, Udemy oynatıcısının kullandığı `.vtt` altyazı dosyasıdır.
- Video veya ses indirilmez, kaydedilmez. DRM'ye dokunulmaz.
- Yeni npm bağımlılığı veya manifest izni için önce issue aç.
- `chrome.*` dışında tarayıcıya özgü bir API kullanmadan önce varlığını denetle; tarayıcı adına göre dallanma.

## Kod düzeni

- Düz JavaScript, derleme adımı yok.
- `src/core/`: saf mantık. DOM, `chrome.*` ve `window` kullanmaz. Buradaki değişiklik testiyle birlikte gelir.
- `src/content/`: Udemy sayfası, çeviri, oynatma, arayüz.
- `src/core/` ve `src/content/` ES modülü değildir: her dosya `globalThis.UD` nesnesine ekleme yapan bir IIFE'dir ve bağımlılık sırasıyla `manifest.json` içindeki `js` listesine yazılır.
- Udemy'ye özgü CSS seçicileri yalnızca `src/content/selectors.js` içinde durur.
- `vendor/supertonic/` dış koddur, elle düzenlenmez.
- Kod adları İngilizce; yorumlar ve arayüz metinleri Türkçe.

Ayrıntılı davranış [docs/SPEC.md](docs/SPEC.md) içinde.

## Pull request

- `npm test` geçmeli; GitHub Actions bunu Node 20, 22, 24 ve 26'da denetler.
- Kalan bir testi zayıflatma; nedenini düzelt.
- Zamanlama, ses veya Udemy sayfasıyla ilgili değişiklikte [docs/TESTING.md](docs/TESTING.md) içindeki ilgili maddeleri elle dene ve hangi tarayıcıda denediğini yaz. Deneyemediysen bunu da yaz.
- Commit iletilerinde depodaki biçim kullanılır: `feat:`, `fix:`, `docs:`.

Gönderdiğin katkı projenin [MIT lisansıyla](LICENSE) yayımlanır.
