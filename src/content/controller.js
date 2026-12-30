// Videoyu izler; cümleleri önceden üretir, zamanında çalar, gerekirse videoyu bekletir.
(() => {
  const UD = (globalThis.UD ??= {});

  const TICK = 25; // ms
  const AHEAD = 40; // Önden üretilen süre (sn); en az 30 olmalı.
  const MIN_READY = 2; // Başlangıçta hazır olması gereken cümle.
  const LOOKAHEAD = 0.5; // Ses bu kadar önceden AudioContext'e verilir.
  const HOLD_LEAD = 0.3; // Bekletme payı: video, pause() sonrası biraz daha ilerleyebilir.
  const DUCK_LEAD = 0.15; // Orijinal ses, cümleden bu kadar önce kısılmaya başlar.
  const DRIFT = 0.02; // Plan bundan fazla kayarsa yeniden kurulur.
  const JOIN_AFTER = 0.5; // Sarmada bundan fazlası geçtiyse cümleye ortasından girilir.
  const SETTLE = 0.15; // Video yeniden akınca saati bu kadar sürede oturur.
  const LATE_LIMIT = 100; // ms

  /**
   * @param {object} input
   * @param {HTMLVideoElement} input.video
   * @param {{start: number, end: number, text: string}[]} input.segments
   * @param {object} input.settings
   * @param {(text: string) => void} input.onStatus
   * @param {(error?: Error) => void} input.onStop
   */
  UD.createDub = ({ video, segments: source, settings, onStatus, onStop }) => {
    const segments = source.map((segment) => ({ ...segment, ready: false, buffer: null, tempo: 1 }));
    const player = UD.createPlayer();
    const ducker = UD.createDucker(video);
    const abort = new AbortController();

    let stopped = false;
    let revision = 0; // Ses veya hız değişince artar; eski üretimler elenir.
    let generating = false;
    let cursor = UD.segmentAt(segments, video.currentTime); // Sıradaki cümle.
    let joining = true; // Sarma sonrası: cümleye ortasından girilebilir.
    let current = null; // Çalan cümle.
    let pending = null; // Saati verilmiş, henüz başlamamış cümle.
    let hold = null; // Videoyu biz beklettiysek { need, resumeAt }.
    let lastTime = -1;
    let flowingSince = 0; // Videonun kesintisiz aktığı süre için AudioContext anı.

    const fail = (error) => {
      console.error('[UD]', error);
      stop(error);
    };

    const generate = async (index) => {
      const segment = segments[index];
      const started = revision;
      const stale = () => stopped || started !== revision;
      const voice = UD.voiceId(settings);

      const naturalDuration = await UD.tts.predict(segment.text, voice);
      if (stale()) return;
      const { tempo } = UD.planSegment({
        start: segment.start,
        nextStart: segments[index + 1]?.start ?? Infinity,
        naturalDuration,
        playbackRate: video.playbackRate || 1,
        speed: settings.speed,
      });
      const { samples, sampleRate } = await UD.tts.synthesize(segment.text, voice, tempo);
      if (stale()) return;
      segment.buffer = samples.length ? player.createBuffer(samples, sampleRate) : null;
      segment.tempo = tempo;
      segment.ready = true;
    };

    // Üretim tek sırada yürür; her seferinde konuma en yakın eksik cümle seçilir.
    const pump = () => {
      if (generating) return;
      const horizon = video.currentTime + AHEAD * (video.playbackRate || 1);
      const index = segments.findIndex((segment, i) => i >= cursor && !segment.ready);
      if (index < 0 || (segments[index].start > horizon && index >= cursor + MIN_READY)) return;
      generating = true;
      generate(index)
        .catch((error) => {
          if (!stopped) fail(error);
        })
        .finally(() => (generating = false));
    };

    const cancelPending = () => {
      if (!pending) return;
      pending.stop();
      pending = null;
      if (hold) hold.resumeAt = null;
    };

    const startHold = (need) => {
      cancelPending();
      hold = { need, resumeAt: null };
      video.pause();
      onStatus('Hazırlanıyor…');
    };

    const releaseHold = () => {
      hold = null;
      onStatus('');
      video.play().catch((error) => {
        if (error.name !== 'AbortError') console.warn('[UD] Video başlatılamadı', error.message);
      });
    };

    const canRelease = () => {
      const needed = segments.slice(cursor, cursor + hold.need);
      return !current && needed.every((segment) => segment.ready);
    };

    // Sarma sonrası cümlenin epey içine düşüldüyse baştan okumak yerine ortasından girilir.
    const entersMiddle = (lead) => joining && lead < -JOIN_AFTER;

    // Ses verildikten `latency` kadar sonra duyulur; bundan az süre kaldıysa yetişemez.
    const tooClose = (lead, margin = 0) => lead < player.latency() + margin && !entersMiddle(lead);

    const start = (when, offset = 0) => {
      const { buffer } = segments[cursor];
      pending = { index: cursor, tempo: segments[cursor].tempo, logged: false, ...player.play(buffer, when, offset) };
    };

    const schedule = (lead, now) => {
      const { buffer } = segments[cursor];
      if (!entersMiddle(lead)) return start(now + lead - player.latency());
      const offset = player.latency() - lead;
      if (offset < buffer.duration) start(now, offset);
      else cursor++;
    };

    // Bekletme biterken cümle başı çok yakınsa önce ses başlar, video duyulduğu anda yürür.
    const updateHold = (lead, now) => {
      if (hold.resumeAt !== null) {
        if (now >= hold.resumeAt) releaseHold();
      } else if (canRelease()) {
        if (!segments[cursor] || !tooClose(lead, SETTLE)) return releaseHold();
        start(now);
        hold.resumeAt = now + player.latency() - lead;
      }
    };

    // Planlanan ile gerçekleşen başlangıç farkı; artı değer sesin geç kaldığını gösterir.
    const logStart = (item, time, rate, now) => {
      if (item.logged || now - Math.max(item.when, flowingSince) < SETTLE) return;
      item.logged = true;
      const segment = segments[item.index];
      const heard = now - player.latency() - item.when + item.offset;
      const late = Math.round(((time - segment.start) / rate - heard) * 1000);
      const line = `[UD] #${item.index + 1} planlanan ${segment.start.toFixed(2)} sn, fark ${late} ms, tempo ${item.tempo.toFixed(2)}`;
      if (late > LATE_LIMIT) console.warn(`${line} GEÇ`);
      else console.log(line);
    };

    const advance = () => {
      const time = video.currentTime;
      const rate = video.playbackRate || 1;
      const moving = time !== lastTime;
      lastTime = time;
      const advancing = !video.paused && !video.seeking && video.readyState >= 3;

      player.setRunning(Boolean(hold) || advancing || video.ended);
      if (video.seeking) return;
      pump();

      const now = player.now();
      if (!advancing) flowingSince = now;
      if (pending && now >= pending.when) {
        current = pending;
        pending = null;
        cursor++;
        joining = false;
      }
      if (current && moving && advancing) logStart(current, time, rate, now);
      if (current && now >= current.end) current = null;

      // Sessizlikten ibaret cümlede çalınacak bir şey yoktur.
      while (segments[cursor]?.ready && !segments[cursor].buffer) cursor++;
      const next = segments[cursor];
      const lead = next ? (next.start - time) / rate : Infinity;

      if (hold) return updateHold(lead, now);
      if (!next || !advancing) return;

      const untilStart = lead - player.latency();
      if (pending) {
        if (!moving) return; // Tarayıcı konumu henüz güncellemedi; bayat değerle plan kurma.
        const ideal = now + Math.max(0, untilStart);
        if (pending.when - now > 0.03 && Math.abs(ideal - pending.when) > DRIFT) {
          cancelPending();
          if (!tooClose(lead)) schedule(lead, now);
        }
        return;
      }
      const busy = current ? current.end - now : 0;
      if (!next.ready || busy > Math.max(0, untilStart)) {
        // Ses geç başlatılmaz; video cümleyi bekler.
        if (untilStart <= HOLD_LEAD) startHold(1);
      } else if (tooClose(lead)) {
        startHold(1);
      } else if (moving && untilStart <= LOOKAHEAD) {
        // Cümleye ortasından girerken düzeltme şansı yoktur; videonun saati otursun.
        if (entersMiddle(lead) && now - flowingSince < SETTLE) return;
        schedule(lead, now);
      }
    };

    const tick = () => {
      if (stopped) return;
      if (!video.isConnected) return stop();
      advance();
      const soon = pending && pending.when - player.now() < DUCK_LEAD;
      ducker.update(Boolean(current || soon));
    };

    const silence = () => {
      cancelPending();
      current?.stop();
      current = null;
      if (hold) hold.resumeAt = null;
    };

    const onSeek = () => {
      silence();
      cursor = UD.segmentAt(segments, video.currentTime);
      joining = true;
    };

    // Çalan cümle biter, sonrakiler yeni ayarla üretilir.
    const regenerate = () => {
      revision++;
      cancelPending();
      for (const segment of segments) {
        segment.ready = false;
        segment.buffer = null;
      }
    };

    const onPlay = () => {
      // Biz bekletirken video duruyor görünür: kullanıcının tıklaması "duraklat" demektir.
      if (!hold) return tick();
      hold = null;
      video.pause();
      onStatus('Duraklatıldı');
    };

    const stop = (error) => {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
      abort.abort();
      silence();
      player.close();
      ducker.restore();
      if (hold && video.isConnected) video.play().catch(() => {});
      onStop(error);
    };

    const listen = (target, type, handler) =>
      target.addEventListener(type, handler, { signal: abort.signal });
    listen(video, 'seeking', onSeek);
    listen(video, 'seeked', onSeek);
    listen(video, 'ratechange', regenerate);
    listen(video, 'play', onPlay);
    listen(video, 'playing', () => {
      if (!hold) onStatus('');
      tick();
    });
    listen(video, 'pause', tick);
    listen(video, 'waiting', tick);
    listen(window, 'pagehide', () => stop());

    const timer = setInterval(tick, TICK);
    startHold(MIN_READY);

    return {
      stop: () => stop(),
      setSettings: (next) => {
        const changed = UD.voiceId(next) !== UD.voiceId(settings) || next.speed !== settings.speed;
        settings = next;
        if (changed) regenerate();
      },
    };
  };
})();
