// Ayarları gösterir ve değişince kaydeder; açık ders sayfası değişikliği kendisi duyar.
const form = document.getElementById('form');

chrome.storage.local.get(['gender', 'number']).then((stored) => {
  const settings = UD.normalizeSettings(stored);
  form.elements.gender.value = settings.gender;
  form.elements.number.value = String(settings.number);
});

form.addEventListener('change', () => {
  chrome.storage.local.set(
    UD.normalizeSettings({
      gender: form.elements.gender.value,
      number: Number(form.elements.number.value),
    })
  );
});
