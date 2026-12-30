// Aynı anda yalnızca bir sekmede dublaj çalar: son başlatılan kazanır.
(() => {
  const UD = (globalThis.UD ??= {});
  const KEY = 'activeDub';

  /**
   * @param {object} input
   * @param {typeof chrome.storage} input.storage
   * @param {() => void} input.onTaken başka sekme dublaj başlattığında
   */
  UD.createExclusive = ({ storage, onTaken }) => {
    let mine = null; // Dublaj bu sekmede açıkken kimliğimiz.

    storage.onChanged.addListener((changes) => {
      const owner = changes[KEY]?.newValue;
      if (!mine || !owner || owner === mine) return;
      mine = null;
      onTaken();
    });

    return {
      claim: () => {
        mine = crypto.randomUUID();
        storage.local.set({ [KEY]: mine });
      },
      release: () => (mine = null),
    };
  };
})();
