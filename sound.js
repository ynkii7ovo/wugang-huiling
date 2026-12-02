const trackInfo = {
  mix: {
    file: 'tape-mix.wav',
    label: '合轨监听',
    text: [
      ['00:02', '一个压低的声音：「灯别关。」'],
      ['00:04', '同一个声音：「她还在下面。」'],
      ['00:07', '金属响了两下，挨得很近。'],
      ['00:09', '隔了一拍，第三下。余下是带噪。']
    ]
  },
  desk: {
    file: 'tape-desk.wav',
    label: '左轨独听',
    text: [
      ['00:02', '「灯别关。」气息贴着话筒。'],
      ['00:04', '「她还在下面。」'],
      ['00:07–12', '轻微的底噪，此轨听不见金属声。']
    ]
  },
  line: {
    file: 'tape-line.wav',
    label: '右轨独听',
    text: [
      ['00:00–07', '低低的线路噪声，无人说话。'],
      ['00:07', '两下短促的金属回铃声。'],
      ['00:09', '第三下比前两下隔得久一些。']
    ]
  },
  witness: {
    file: 'witness.wav',
    label: '寄件人口述',
    text: [
      [
        '全文',
        '「档案室的同志，你好。信封里有三张船票。号码不用看，是从废票筐里抓的。我十岁那年，把两个人的位置说反了。请替我把票翻过来。」'
      ]
    ]
  }
};
const clockTime = (sec) => {
  const t = Math.max(0, Math.floor(sec || 0));
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
};
const player = {
  audio: null,
  key: null,
  pendingTime: 0,
  observed: null,
  stop() {
    if (this.observed) {
      this.observed.disconnect();
      this.observed = null;
    }
    if (this.audio) {
      const a = this.audio;
      this.audio = null;
      a.pause();
      scoreDesk.mix();
      a.onloadedmetadata = a.ontimeupdate = a.onplay = a.onpause = a.onended = a.onerror = null;
      a.removeAttribute('src');
      a.load();
    }
    this.key = null;
    this.pendingTime = 0;
  },
  mount() {
    const el = document.querySelector('[data-deck-key]');
    if (!el) {
      this.stop();
      return;
    }
    if (this.key !== el.dataset.deckKey) this.set(el.dataset.deckKey);
    if (this.observed) this.observed.disconnect();
    if (window.ResizeObserver) {
      this.observed = new ResizeObserver(() => this.paint());
      this.observed.observe(el);
    }
    this.update();
  },
  set(key, at = 0, play = false) {
    this.stop();
    this.key = key;
    this.pendingTime = at;
    const a = new Audio();
    a.addEventListener('play', breakActiveSpan);
    this.audio = a;
    listenForDucking(a);
    a.preload = 'metadata';
    a.volume = 0.84;
    a.onloadedmetadata = () => {
      if (a !== this.audio) return;
      const t = this.pendingTime;
      this.pendingTime = 0;
      if (t > 0) a.currentTime = Math.min(t, a.duration || t);
      this.update();
    };
    a.ontimeupdate =
      a.onplay =
      a.onpause =
      a.onended =
        () => {
          if (a === this.audio) this.update();
        };
    a.onerror = () => {
      if (a !== this.audio) return;
      const hint = document.querySelector('.audio-error');
      if (hint) hint.textContent = '此浏览器未能播放录音，可展开下方听写继续调查。';
    };
    a.src = media(trackInfo[key].file);
    if (play) this.play();
  },
  play() {
    const a = this.audio;
    if (!a) return;
    if (a.ended) a.currentTime = 0;
    a.play().catch(() => {
      const hint = document.querySelector('.audio-error');
      if (hint) hint.textContent = '请再按一次播放，或展开听写。';
    });
  },
  toggle() {
    if (!this.audio) return;
    if (this.audio.paused) this.play();
    else this.audio.pause();
  },
  seek(ratio) {
    if (!this.audio) return;
    const t = Math.max(0, Math.min(1, ratio)) * (this.audio.duration || WAVE_DATA[this.key].duration);
    if (this.audio.readyState > 0) this.audio.currentTime = t;
    else this.pendingTime = t;
    this.update();
  },
  change(key) {
    const at = this.audio?.ended ? 0 : this.audio?.currentTime || 0,
      wasPlaying = this.audio && !this.audio.paused;
    this.set(key, at, wasPlaying);
    this.update();
  },
  update() {
    const box = document.querySelector('[data-deck-key]');
    if (!box || !this.key || !this.audio) return;
    const a = this.audio,
      dur = a.duration || WAVE_DATA[this.key].duration,
      pos = this.pendingTime || a.currentTime || 0;
    const btn = box.querySelector('.deck-play'),
      n = a.paused ? 'play' : 'pause';
    if (btn.dataset.symbol !== n) {
      btn.dataset.symbol = n;
      btn.innerHTML = icon(n);
      drawIcons(btn);
    }
    btn.setAttribute('aria-label', a.paused ? '播放录音' : '暂停录音');
    box.querySelector('.deck-time').textContent = clockTime(pos) + ' / ' + clockTime(Math.round(dur));
    const scrub = box.querySelector('[data-seek]');
    scrub.value = String(dur ? Math.round((pos / dur) * 1000) : 0);
    scrub.setAttribute('aria-valuetext', clockTime(pos));
    this.paint();
  },
  paint() {
    const c = document.querySelector('.wave-canvas');
    if (!c || !this.key) return;
    const w = Math.max(50, c.clientWidth),
      h = 34,
      d = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(w * d);
    c.height = Math.round(h * d);
    const g = c.getContext('2d');
    g.scale(d, d);
    const series = WAVE_DATA[this.key].bins,
      pos = this.pendingTime || this.audio?.currentTime || 0;
    const ratio = pos / (this.audio?.duration || WAVE_DATA[this.key].duration),
      n = Math.floor(w / 3.4);
    for (let j = 0; j < n; j++) {
      const f = j / n,
        v = series[Math.min(series.length - 1, Math.floor(f * series.length))] / 100;
      const hh = 2 + v * (h - 3);
      g.fillStyle = f <= ratio ? '#ebbf7e' : '#8b9c79';
      g.fillRect((j * w) / n, (h - hh) / 2, 2, hh);
    }
  }
};
function transcriptHTML(key) {
  return trackInfo[key].text
    .map(([t, s]) => '<p><span class="timestamp">' + t + '</span>' + s + '</p>')
    .join('');
}
function deckHTML(key = 'mix', split = false) {
  return (
    '<section class="deck" data-deck-key="' +
    key +
    '" aria-label="录音播放器"><div class="deck-head"><span>' +
    icon('tape') +
    ' FIELD RECORDER</span><span>' +
    (split ? 'A / B' : 'PLAYBACK') +
    '</span></div>' +
    (split
      ? '<div class="track-tabs" aria-label="监听声轨">' +
        [
          ['mix', '合轨'],
          ['desk', '左轨'],
          ['line', '右轨']
        ]
          .map(
            ([k, t]) =>
              '<button class="track-tab" data-action="track" data-value="' +
              k +
              '" aria-pressed="' +
              (k === key) +
              '">' +
              t +
              '</button>'
          )
          .join('') +
        '</div>'
      : '') +
    '<div class="deck-controls"><button class="deck-play" data-action="play" aria-label="播放录音">' +
    icon('play') +
    '</button><div class="wave-area"><div class="wave-seek"><canvas class="wave-canvas" aria-hidden="true"></canvas><input data-seek type="range" min="0" max="1000" step="1" value="0" aria-label="录音播放位置"></div><div class="deck-time">00:00 / ' +
    clockTime(Math.round(WAVE_DATA[key].duration)) +
    '</div></div></div><p class="audio-error inline-note" role="status"></p><details class="transcript"><summary>查看声音听写</summary><div class="transcript-lines">' +
    transcriptHTML(key) +
    '</div></details></section>'
  );
}
function selectTrack(key) {
  const box = document.querySelector('[data-deck-key]');
  if (!box || !['mix', 'desk', 'line'].includes(key)) return;
  box.dataset.deckKey = key;
  box
    .querySelectorAll('[data-action="track"]')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === key)));
  box.querySelector('.transcript-lines').innerHTML = transcriptHTML(key);
  player.change(key);
}
const shore = {
  ctx: null,
  node: null,
  gain: null,
  target: null,
  follow(evidence = playingAudio(player.audio), narration = playingAudio(activeVoice)) {
    if (!this.ctx || !this.gain) return;
    const level =
      !state.ambient || document.hidden || scoreDesk.leaving || evidence ? 0 : narration ? 0.04 : 0.23;
    if (level === this.target) return;
    this.target = level;
    const t = this.ctx.currentTime,
      param = this.gain.gain;
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(t);
    else {
      const value = param.value;
      param.cancelScheduledValues(t);
      param.setValueAtTime(value, t);
    }
    if (level === 0) param.setValueAtTime(0, t);
    else param.linearRampToValueAtTime(level, t + (narration ? 0.09 : 0.42));
  },
  start() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        const ctx = new AC();
        this.ctx = ctx;
        const rate = ctx.sampleRate,
          len = rate * 8,
          buffer = ctx.createBuffer(1, len, rate);
        const data = buffer.getChannelData(0);
        const overlap = Math.round(rate * 0.12);
        let brown = 0;
        for (let j = 0; j < len + overlap; j++) {
          const t = j / rate;
          brown = (brown + 0.022 * (Math.random() * 2 - 1)) / 1.023;
          const swell = 0.64 - 0.31 * Math.cos((2 * Math.PI * t) / 8);
          const wave = brown * 2.1 * swell;
          if (j < len) data[j] = wave;
          else {
            const k = j - len;
            const blend = k / (overlap - 1);
            data[k] = wave * (1 - blend) + data[k] * blend;
          }
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 730;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        src.connect(filter).connect(gain).connect(ctx.destination);
        src.start();
        this.node = src;
        this.gain = gain;
      }
      this.ctx.resume().catch(() => {});
      this.follow();
      return true;
    } catch {
      return false;
    }
  },
  stop() {
    this.target = null;
    if (this.gain && this.ctx) {
      const t = this.ctx.currentTime,
        param = this.gain.gain;
      if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(t);
      else {
        const value = param.value;
        param.cancelScheduledValues(t);
        param.setValueAtTime(value, t);
      }
      param.linearRampToValueAtTime(0, t + 0.07);
    }
  }
};
