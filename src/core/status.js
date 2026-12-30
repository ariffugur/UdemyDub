// Popup'ta gösterilecek dublaj durumu. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  const BUSY = 'Hazırlanıyor…';

  /**
   * @param {object} input
   * @param {boolean} input.lecture ders sayfası açık mı
   * @param {boolean} input.starting dublaj başlatılıyor mu
   * @param {boolean} input.active dublaj açık mı
   * @param {string} input.message düğmenin yanındaki yazı
   * @returns {{state: 'none' | 'off' | 'busy' | 'on', message: string}}
   */
  UD.dubState = ({ lecture, starting, active, message }) => {
    if (!lecture) return { state: 'none', message: '' };
    if (starting) return { state: 'busy', message: '' };
    if (active) return { state: message === BUSY ? 'busy' : 'on', message: '' };
    return { state: 'off', message }; // Kapalıyken kalan yazı kapanma nedenidir.
  };
})();
