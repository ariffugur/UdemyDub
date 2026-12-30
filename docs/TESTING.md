# Elle test listesi

Otomatik testler (`npm test`) yalnızca `src/core/` mantığını kapsar.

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

## Temel
- [ ] Dublaj düğmesi görünüyor
- [ ] Başlatınca video, ses hazır olana kadar bekliyor; ikisi birlikte başlıyor
- [ ] Kapatınca Türkçe ses hemen susuyor, orijinal ses geri geliyor
- [ ] Kadın/Erkek değişimi sonraki cümlede etkili

## Senkron
- [ ] Konsol kaydında hiçbir cümle 100 ms'den fazla gecikmiyor
- [ ] Duraklat/devam: cümle kaldığı yerden sürüyor
- [ ] 10 sn geri: hemen çalıyor
- [ ] Uzak bir noktaya sarma: kısa bekleme, sonra eşzamanlı
- [ ] Hızlı arka arkaya sarma: üst üste ses yok
- [ ] 1.25x, 1.5x ve 2x video hızı: ses videoyla hızlanıyor, hiçbir cümle yarım kalmıyor
- [ ] Uzun cümlede video bekliyor ve kendiliğinden sürüyor
- [ ] Bekletme sırasında kullanıcı duraklatırsa video kendiliğinden başlamıyor
- [ ] 10 dakika kesintisiz: tampon boşalmıyor, bellek sürekli artmıyor

## Gezinme
- [ ] Sonraki derse geçiş
- [ ] Başka sekmeye geçip dönme
- [ ] Tam ekran

## Hata durumları
- [ ] Altyazısız ders: anlaşılır mesaj
- [ ] Model dosyaları eksik: kurulum yönergesi
- [ ] Çeviri API'si yok: anlaşılır mesaj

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
