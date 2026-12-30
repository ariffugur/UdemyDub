---
description: PLAN.md içindeki bir fazı uygular
argument-hint: "[faz numarası]"
---

Uygulanacak faz ve kullanıcının notları: $ARGUMENTS

Faz verilmediyse `docs/PLAN.md` içindeki ilk tamamlanmamış fazı al.

1. `docs/SPEC.md` ve `docs/PLAN.md` dosyalarını oku.
2. Önceki faz tamamlanmadıysa dur ve eksikleri söyle.
3. Kısa bir uygulama planı ve değişecek dosyaları göster, onay bekle.
4. Yalnızca bu fazı uygula. `src/core/` için önce testi yaz.
5. `npm test` çalıştır, hataları düzelt.
6. Kullanıcıya Chrome'da deneyeceği adımları ver.
7. Kullanıcı onaylayınca `docs/PLAN.md` dosyasını güncelle.
