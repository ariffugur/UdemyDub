// Popup'ta ses örneği çalarken dersi bekletir. Popup kapanınca bağlantı kopar ve ders sürer.
(() => {
  const UD = (globalThis.UD ??= {});

  /**
   * @param {object} input
   * @param {() => HTMLVideoElement | null} input.findVideo
   * @param {() => object | null} input.getDub
   */
  UD.createPreviewGate = ({ findVideo, getDub }) => {
    let held = null; // { port, video, owed, listener }

    // Kullanıcı videoyu kendisi başlattı: örnek susar, video ona kalır.
    const interrupted = () => {
      if (!held) return;
      held.owed = false;
      held.port.postMessage('interrupted');
    };
    const hooks = {
      interrupted,
      owe: () => held && (held.owed = true),
    };

    const hold = (port) => {
      if (held) return void (held.port = port);
      const video = findVideo();
      held = { port, video, owed: false, listener: null };
      const dub = getDub();
      if (dub) return dub.suspend(hooks);
      if (!video) return;
      held.owed = !video.paused;
      video.pause();
      held.listener = () => {
        if (!getDub()) interrupted();
      };
      video.addEventListener('play', held.listener);
    };

    const release = () => {
      if (!held) return;
      const { video, owed, listener } = held;
      held = null;
      if (listener) video.removeEventListener('play', listener);
      getDub()?.resume();
      if (owed && video?.isConnected) video.play().catch(() => {});
    };

    return {
      connect: (port) => {
        port.onMessage.addListener((message) => {
          if (message !== 'hold') return;
          hold(port);
          port.postMessage('held');
        });
        port.onDisconnect.addListener(() => held?.port === port && release());
      },
      /** Örnek sürerken kurulan dublaj beklemede başlar. */
      attach: (dub) => held && dub.suspend(hooks),
      /** Videoyu şimdi, örnek çalıyorsa örnekten sonra başlatır. */
      play: (video) => {
        if (!video?.isConnected) return;
        if (held) held.owed = true;
        else video.play().catch(() => {});
      },
    };
  };
})();
