// Videonun köşesindeki Dublaj düğmesi ve durum yazısı.
(() => {
  const UD = (globalThis.UD ??= {});

  const STYLE = `
    :host { all: initial; position: fixed; z-index: 2147483647; }
    :host([hidden]) { display: none; }
    div { display: flex; align-items: center; gap: 8px; font: 14px/1.4 system-ui, sans-serif; }
    button, span { color: #fff; background: rgb(18 33 42 / 90%); border-radius: 8px; padding: 6px 12px; }
    button { display: flex; align-items: center; gap: 7px; font: inherit; font-weight: 600; border: 1px solid #5cc8e0; cursor: pointer; }
    button:focus-visible { outline: 2px solid #f59e0b; outline-offset: 2px; }
    button[aria-pressed="true"] { background: #0e7490; border-color: #f59e0b; }
    svg { width: 16px; height: 16px; }
    span { max-width: 360px; }
    span:empty { display: none; }
  `;

  // icons/logo-small.svg ile aynı çizim; sayfaya eklenti dosyası açmamak için burada kurulur.
  const createIcon = () => {
    const draw = (tag, attributes, parent) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
      parent?.append(node);
      return node;
    };
    const icon = draw('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' });
    const mask = draw('mask', { id: 'gap', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 16, height: 16 }, icon);
    draw('rect', { width: 16, height: 16, fill: '#fff' }, mask);
    draw('rect', { y: 4, width: 13, height: 11, rx: 3.5, fill: '#000' }, mask);
    draw('path', { mask: 'url(#gap)', fill: '#f59e0b', d: 'M7.5 0h6A2.5 2.5 0 0 1 16 2.5v5a2.5 2.5 0 0 1-1.5 2.3l.5 2.7-3-2.5H7.5A2.5 2.5 0 0 1 5 7.5v-5A2.5 2.5 0 0 1 7.5 0Z' }, icon);
    draw('path', { fill: '#fff', d: 'M2.5 5h7A2.5 2.5 0 0 1 12 7.5v4A2.5 2.5 0 0 1 9.5 14H6l-4 2 .5-2A2.5 2.5 0 0 1 0 11.5v-4A2.5 2.5 0 0 1 2.5 5Z' }, icon);
    draw('path', { fill: '#0e7490', d: 'M2 8h2v3H2zM5 7h2v5H5zM8 8h2v3H8z' }, icon);
    return icon;
  };

  UD.createOverlay = (onToggle) => {
    const host = document.createElement('div');
    host.hidden = true;
    const root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = STYLE;
    const row = document.createElement('div');
    const button = document.createElement('button');
    button.type = 'button';
    button.append(createIcon(), 'Dublaj');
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
