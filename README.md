# Udemy Dublaj

Udemy altyazılarını Türkçeye çevirip doğal bir kadın veya erkek sesiyle, videoyla eşzamanlı okuyan eklenti. Ücretsizdir ve cihazda çalışır. Chromium tabanlı masaüstü tarayıcılar içindir.

Faz 0 tamamlandı; sırada Faz 1 var. Ses deneme sayfası ve Udemy tanılama raporu hazır, dublaj henüz yok.

## Kurulum

Node 20 veya üstü gerekir.

```
npm install
npm run setup
```

İkinci komut ses modelini indirir; birkaç yüz MB yer kaplar ve bir kez yapılır.

Sonra `chrome://extensions` (Edge'de `edge://extensions`) > **Geliştirici modu** > **Paketlenmemiş öğe yükle** > bu klasörü seç.

## Faz 0

1. Eklentinin **Ayrıntılar > Uzantı seçenekleri** sayfasını aç. Sesleri dinle, hız sonucunu not et.
2. Udemy'de bir ders aç, altyazıyı etkinleştir, videoyu en az 5 saniye oynat.
3. F12 > Console bölümünde `[UD]` ile başlayan raporu kopyala.
4. VS Code'da Claude Code'u aç, `/faz 0` yaz; raporu, beğendiğin sesleri ve hız sonucunu yapıştır.

Sonraki fazlarda `/faz 1`, `/faz 2` diye ilerle.

## Belgeler

- [CLAUDE.md](CLAUDE.md): Claude'un uyduğu kurallar
- [Spec](docs/SPEC.md)
- [Plan](docs/PLAN.md)
- [Test listesi](docs/TESTING.md)
