// Ayarları gösterir ve değişince kaydeder; açık ders sayfası değişikliği kendisi duyar.
const form = document.getElementById('form');
const speedValue = document.getElementById('speedValue');
const showSpeed = () =>
  (speedValue.value = `${Number(form.elements.speed.value).toFixed(1).replace('.', ',')}x`);

chrome.storage.local.get(['gender', 'number', 'speed']).then((stored) => {
  const settings = UD.normalizeSettings(stored);
  form.elements.gender.value = settings.gender;
  form.elements.number.value = String(settings.number);
  form.elements.speed.value = String(settings.speed);
  showSpeed();
});

form.addEventListener('input', showSpeed);
form.addEventListener('change', () => {
  chrome.storage.local.set(
    UD.normalizeSettings({
      gender: form.elements.gender.value,
      number: Number(form.elements.number.value),
      speed: Number(form.elements.speed.value),
    })
  );
});
