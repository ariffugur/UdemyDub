// Web Audio ile zamanlı çalma ve orijinal sesi kısma.
(() => {
  const UD = (globalThis.UD ??= {});

  UD.createPlayer = () => {
    const context = new AudioContext();
    let running = true;

    return {
      now: () => context.currentTime,
      latency: () => context.outputLatency || 0,

      createBuffer: (samples, sampleRate) => {
        const buffer = context.createBuffer(1, samples.length, sampleRate);
        buffer.copyToChannel(samples, 0);
        return buffer;
      },

      /** Sesi, AudioContext saatine göre tam `when` anında başlatır. */
      play: (buffer, when, offset = 0) => {
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = buffer;
        source.connect(gain).connect(context.destination);
        if (offset > 0) {
          // Cümlenin ortasından girerken çıtırtı olmasın.
          gain.gain.setValueAtTime(0, when);
          gain.gain.linearRampToValueAtTime(1, when + 0.02);
        }
        source.start(when, offset);
        return {
          when,
          offset,
          end: when + buffer.duration - offset,
          stop: () => {
            gain.disconnect();
            source.stop();
          },
        };
      },

      /** Durdurunca saat de durur: çalan cümle kaldığı yerden sürer. */
      setRunning: (value) => {
        if (value === running) return;
        running = value;
        (value ? context.resume() : context.suspend()).catch(() => {});
      },

      close: () => context.close().catch(() => {}),
    };
  };

  /** Orijinal sesi yumuşakça kısar ve geri açar. */
  UD.createDucker = (video, level = 0.15) => {
    const ATTACK = 0.15;
    const RELEASE = 0.5;
    let base = video.volume;
    let factor = 1;
    let written = video.volume;
    let last = performance.now();

    const write = (volume) => {
      video.volume = volume;
      written = video.volume;
    };

    return {
      update: (duck) => {
        const time = performance.now();
        const step = ((time - last) / 1000) * (1 - level);
        last = time;
        // Değer bizim yazdığımız değilse düzeyi kullanıcı değiştirmiştir.
        if (Math.abs(video.volume - written) > 0.001) base = video.volume;
        factor = duck
          ? Math.max(level, factor - step / ATTACK)
          : Math.min(1, factor + step / RELEASE);
        if (Math.abs(base * factor - video.volume) > 0.001) write(base * factor);
      },
      restore: () => {
        if (Math.abs(video.volume - written) > 0.001) base = video.volume;
        factor = 1;
        write(base);
      },
    };
  };
})();
