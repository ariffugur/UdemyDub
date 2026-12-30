# Udemy Dublaj

Udemy altyazılarını Türkçeye çevirip doğal bir kadın veya erkek sesiyle, videoyla eşzamanlı okuyan eklenti. Ücretsizdir ve cihazda çalışır. Chromium tabanlı masaüstü tarayıcılar içindir.

Türkçe altyazı varsa doğrudan okur, yoksa İngilizce altyazıyı cihazda çevirir. Güncel durum: çeviri (Faz 2) deneniyor.

## Kurulum

Node 20 veya üstü gerekir.

```
npm install
npm run setup
```

İkinci komut ses ve çeviri modellerini indirir; birkaç yüz MB yer kaplar ve bir kez yapılır.

Sonra `chrome://extensions` (Edge'de `edge://extensions`) > **Geliştirici modu** > **Paketlenmemiş öğe yükle** > bu klasörü seç.

## Kullanım

1. Udemy'de bir ders aç, Türkçe veya İngilizce altyazıyı etkinleştir.
2. Oynatıcının üzerindeki **Dublaj** düğmesine bas.
3. Sesi ve terim sözlüğünü (Otomatik, Genel, Gitar, Yazılım) eklenti simgesinden seç.

Sesleri ve çeviriyi denemek için eklentinin **Ayrıntılar > Uzantı seçenekleri** sayfasını aç.

## Belgeler

- [CLAUDE.md](CLAUDE.md): Claude'un uyduğu kurallar
- [Spec](docs/SPEC.md)
- [Plan](docs/PLAN.md)
- [Test listesi](docs/TESTING.md)
