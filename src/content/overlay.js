// Videonun köşesindeki Dublaj düğmesi ve durum yazısı.
(() => {
  const UD = (globalThis.UD ??= {});

  const STYLE = `
    :host { all: initial; position: fixed; z-index: 2147483647; }
    :host([hidden]) { display: none; }
    div { display: flex; align-items: center; gap: 8px; font: 14px/1.4 system-ui, sans-serif; }
    button, span { color: #fff; background: rgb(20 20 25 / 85%); border-radius: 6px; padding: 6px 12px; }
    button { font: inherit; font-weight: 600; border: 1px solid rgb(255 255 255 / 40%); cursor: pointer; }
    button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
    button[aria-pressed="true"] { background: #5b21b6; }
    span { max-width: 360px; }
    span:empty { display: none; }
  `;

  UD.createOverlay = (onToggle) => {
    const host = document.createElement('div');
    host.hidden = true;
    const root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = STYLE;
    const row = document.createElement('div');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Dublaj';
    button.setAttribute('aria-pressed', 'false');
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    row.append(button, status);
    root.append(style, row);
    document.body.append(host);

    button.addEventListener('click', () => {
      button.blur(); // Boşluk tuşu videoda kalsın.
      onToggle();
    });

    return {
      setActive: (active) => button.setAttribute('aria-pressed', String(active)),
      setStatus: (text) => (status.textContent = text),
      /** Sayfa yapısına dayanmamak için yalnızca videonun konumu kullanılır. */
      place: (video) => {
        // Tam ekranda yalnızca tam ekran öğesinin içindekiler çizilir; düğme oraya taşınır.
        const full = document.fullscreenElement;
        const parent = full && video && full !== video && full.contains(video) ? full : document.body;
        if (host.parentNode !== parent) parent.append(host);
        const box = video?.getBoundingClientRect();
        host.hidden = !box || box.width < 200 || box.bottom < 60 || box.top > innerHeight;
        if (host.hidden) return;
        host.style.left = `${Math.max(0, box.left) + 12}px`;
        host.style.top = `${Math.max(0, box.top) + 12}px`;
      },
    };
  };
})();
