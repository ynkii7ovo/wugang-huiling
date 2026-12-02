const SCORE_CUES = [
  { id: 'lampwick', title: '灯花未落', scene: '第一幕' },
  { id: 'parallax', title: '错窗', scene: '第二幕' },
  { id: 'safelight', title: '显影液', scene: '第三幕' },
  { id: 'deadletter', title: '无人取件', scene: '第四幕' },
  { id: 'foldlight', title: '折痕背面', scene: '未编号夹页' },
  { id: 'ebb', title: '潮退以后', scene: '结案' }
];

function currentScoreCue() {
  for (let i = modalPath.length - 1; i >= 0; i--) {
    const e = modalPath[i];
    if (e.type === 'secretPage') return SCORE_CUES[4];
    if (e.type === 'ending' || e.type === 'disposition') return SCORE_CUES[5];
    if (e.type === 'prologue') return SCORE_CUES[0];
    if (e.type === 'field' || e.type === 'work') return SCORE_CUES[groupOf(dossier(e.id))];
    if (e.type === 'evidence') return SCORE_CUES[getItem(e.id)?.chapter ?? 0];
    if (Number.isInteger(e.n) && e.n >= 0 && e.n < 4) return SCORE_CUES[e.n];
  }
  if (view === 'field') return SCORE_CUES[mapAct];
  const n = nextAct();
  return n < 4 ? SCORE_CUES[n] : SCORE_CUES[5];
}

function playingAudio(el) {
  return !!el && !el.paused && !el.ended && !el.error;
}

// The embedded edition only makes an audio Blob for the cue actually needed.
function scoreURL(file) {
  const source = media(file);
  if (!source.startsWith('data:')) return { url: source, owned: false };
  const bytes = Uint8Array.from(atob(source.slice(source.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  return { url: URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' })), owned: true };
}

const scoreDesk = {
  armed: false,
  leaving: false,
  wanted: null,
  failed: null,
  timer: 0,
  context: null,
  bus: null,
  meter: null,
  mixLevel: -1,
  channels: new Map(),
  bookmarks: new Map(),
  effects: new Set(),
  samples: new Map(),
  lastFx: -1000,
  makeContext() {
    if (this.context) return this.context;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      const ctx = new AC(),
        bus = ctx.createGain(),
        meter = ctx.createAnalyser();
      meter.fftSize = 1024;
      bus.gain.value = 0;
      bus.connect(meter);
      meter.connect(ctx.destination);
      this.context = ctx;
      this.bus = bus;
      this.meter = meter;
      this.mixLevel = -1;
      return ctx;
    } catch {
      return null;
    }
  },
  unlock() {
    if (document.hidden || this.leaving) return;
    this.armed = true;
    if (!state.music && !state.effects) return;
    const ctx = this.makeContext();
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  },
  createChannel(id) {
    const audio = new Audio(),
      location = scoreURL('score-' + id + '.mp3');
    const ch = {
      id,
      audio,
      location,
      gain: null,
      node: null,
      level: 0,
      from: 0,
      to: 0,
      since: 0,
      ms: 0,
      ready: false
    };
    audio.preload = 'auto';
    audio.loop = true;
    // Plain unzipped file URLs play natively. Routing an opaque file origin through
    // a MediaElementAudioSourceNode can give silence even when the element is playing.
    if (this.context && (window.location.protocol !== 'file:' || location.owned)) {
      try {
        ch.node = this.context.createMediaElementSource(audio);
        ch.gain = this.context.createGain();
        ch.gain.gain.value = 0;
        ch.node.connect(ch.gain);
        ch.gain.connect(this.bus);
      } catch {
        ch.node?.disconnect();
        ch.node = null;
        ch.gain = null;
      }
    }
    audio.volume = ch.gain ? 1 : 0;
    audio.addEventListener(
      'loadedmetadata',
      () => {
        const at = this.bookmarks.get(id);
        if (this.channels.get(id) === ch && at > 0 && Number.isFinite(audio.duration)) {
          try {
            audio.currentTime = at % audio.duration;
          } catch {}
        }
      },
      { once: true }
    );
    audio.addEventListener('error', () => this.fail(ch));
    audio.src = location.url;
    return ch;
  },
  fail(ch) {
    if (this.channels.get(ch.id) !== ch) return;
    const wanted = this.wanted === ch.id;
    this.release(ch);
    if (wanted) {
      this.failed = ch.id;
      this.wanted = null;
      this.stopTracks();
    }
    refreshMixer();
  },
  release(ch) {
    if (this.channels.get(ch.id) !== ch) return;
    this.channels.delete(ch.id);
    if (ch.audio.currentTime > 0) this.bookmarks.set(ch.id, ch.audio.currentTime);
    ch.audio.pause();
    ch.node?.disconnect();
    ch.gain?.disconnect();
    ch.audio.removeAttribute('src');
    ch.audio.load();
    if (ch.location.owned) URL.revokeObjectURL(ch.location.url);
  },
  stopTracks() {
    this.wanted = null;
    clearTimeout(this.timer);
    this.timer = 0;
    for (const ch of Array.from(this.channels.values())) this.release(ch);
  },
  sync() {
    const cue = currentScoreCue();
    if (!this.armed || !state.music || document.hidden || this.leaving) {
      this.stopTracks();
      this.mix();
      refreshMixer();
      return;
    }
    if (this.failed && this.failed !== cue.id) this.failed = null;
    if (this.wanted === cue.id || this.failed === cue.id) {
      this.mix();
      refreshMixer();
      return;
    }
    this.wanted = cue.id;
    const previous = [...this.channels.values()]
      .filter((ch) => ch.id !== cue.id)
      .sort((a, b) => b.level - a.level);
    const outgoing = previous.find((ch) => ch.ready);
    for (const ch of previous) if (ch !== outgoing) this.release(ch);
    let ch = this.channels.get(cue.id);
    if (ch?.ready) {
      this.crossTo(ch);
      this.mix();
      refreshMixer();
      return;
    }
    try {
      ch = this.createChannel(cue.id);
      this.channels.set(cue.id, ch);
      const active = ch;
      Promise.resolve(ch.audio.play())
        .then(() => {
          if (this.channels.get(active.id) !== active) return;
          if (this.wanted !== active.id || document.hidden || this.leaving || !state.music) {
            this.release(active);
            return;
          }
          active.ready = true;
          this.crossTo(active);
          this.mix();
          refreshMixer();
        })
        .catch(() => this.fail(active));
    } catch {
      if (ch) this.release(ch);
      this.stopTracks();
      this.failed = cue.id;
    }
    this.mix();
    refreshMixer();
  },
  crossTo(ch) {
    const tails = [...this.channels.values()].filter((x) => x !== ch).sort((a, b) => b.level - a.level);
    for (const old of tails.slice(1)) this.release(old);
    const now = performance.now();
    for (const c of this.channels.values()) {
      const target = c === ch ? 1 : 0;
      if (c.to === target && c.ms) continue;
      c.from = c.level;
      c.to = target;
      c.since = now;
      c.ms = this.channels.size > 1 ? 1450 : 680;
    }
    this.tick();
  },
  applyLevel(ch) {
    if (ch.gain) ch.gain.gain.setTargetAtTime(ch.level, this.context.currentTime, 0.012);
    else ch.audio.volume = Math.max(0, Math.min(1, ch.level * this.mixLevel));
  },
  tick() {
    clearTimeout(this.timer);
    this.timer = 0;
    const now = performance.now();
    let pending = false;
    for (const ch of Array.from(this.channels.values())) {
      if (!ch.ready || !ch.ms) continue;
      const p = Math.min(1, (now - ch.since) / ch.ms),
        s = 0.5 - 0.5 * Math.cos(Math.PI * p);
      // Equal-power interpolation in amplitude keeps the middle of the fade audible.
      ch.level = Math.sqrt(ch.from * ch.from * (1 - s) + ch.to * ch.to * s);
      this.applyLevel(ch);
      if (p < 1) pending = true;
      else {
        ch.ms = 0;
        if (!ch.to && ch.id !== this.wanted) this.release(ch);
      }
    }
    if (pending) this.timer = setTimeout(() => this.tick(), 32);
  },
  mix() {
    const evidence = playingAudio(player.audio),
      spoken = playingAudio(activeVoice);
    shore.follow(evidence, spoken);
    const next =
      state.music && !document.hidden && !this.leaving
        ? Math.pow(state.musicVolume / 100, 1.3) * (evidence ? 0 : spoken ? 0.14 : 1)
        : 0;
    if (next !== this.mixLevel) {
      this.mixLevel = next;
      if (this.bus) {
        const param = this.bus.gain,
          t = this.context.currentTime;
        if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(t);
        else {
          const value = param.value;
          param.cancelScheduledValues(t);
          param.setValueAtTime(value, t);
        }
        if (!next) param.setValueAtTime(0, t);
        else param.linearRampToValueAtTime(next, t + (spoken ? 0.1 : 0.48));
      }
      for (const ch of this.channels.values()) if (!ch.gain) this.applyLevel(ch);
    }
    if (evidence || spoken) this.stopEffects();
  },
  stopEffects() {
    for (const src of this.effects) {
      try {
        src.stop();
      } catch {}
    }
    this.effects.clear();
  },
  sleep() {
    this.stopTracks();
    this.stopEffects();
    this.mix();
    if (this.context?.state === 'running') this.context.suspend().catch(() => {});
    refreshMixer();
  },
  wake() {
    if (this.armed && (state.music || state.effects)) {
      this.unlock();
      this.sync();
    }
  }
};

function listenForDucking(audio) {
  const update = () => {
    scoreDesk.mix();
    refreshMixer();
  };
  for (const ev of ['play', 'playing', 'pause', 'ended', 'emptied', 'error'])
    audio.addEventListener(ev, update);
}

function materialSample(kind, ctx) {
  if (scoreDesk.samples.has(kind)) return scoreDesk.samples.get(kind);
  const seconds = { paper: 0.24, slide: 0.22, notch: 0.058, seal: 0.19 }[kind];
  if (!seconds) return null;
  const b = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate),
    y = b.getChannelData(0);
  let seed = { paper: 73, slide: 307, notch: 149, seal: 863 }[kind],
    low = 0,
    previous = 0;
  for (let i = 0; i < y.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const white = seed / 2147483648 - 1,
      t = i / ctx.sampleRate,
      p = t / seconds;
    low += 0.14 * (white - low);
    const edge = white - previous,
      window = Math.sin(Math.PI * p) ** 2;
    if (kind === 'paper') {
      const grain = 0.3 + 0.7 * Math.sin(p * 7.4 + 0.5) ** 2;
      y[i] = (0.11 * edge + 0.24 * low) * window * grain;
    } else if (kind === 'slide') {
      const rub = (0.2 + 0.8 * Math.sin(p * 8.1) ** 6) * window;
      const stop = t > 0.165 ? Math.exp(-95 * (t - 0.165)) : 0;
      y[i] = low * (0.6 * rub + 0.18 * stop);
    } else if (kind === 'notch') {
      const click = Math.min(1, t / 0.0018) * Math.exp(-135 * t);
      const spring = t > 0.010 ? Math.exp(-175 * (t - 0.010)) : 0;
      y[i] = (0.42 * low + 0.10 * edge) * (click + 0.23 * spring);
    } else {
      const attack = Math.min(1, t / 0.004),
        tail = Math.min(1, (seconds - t) / 0.018);
      y[i] =
        attack *
        tail *
        (0.32 * Math.sin(2 * Math.PI * (116 * t - 81 * t * t)) * Math.exp(-32 * t) +
          0.37 * low * Math.exp(-49 * t));
    }
    previous = white;
  }
  scoreDesk.samples.set(kind, b);
  return b;
}

function materialSound(kind) {
  if (
    !state.effects ||
    !scoreDesk.armed ||
    document.hidden ||
    scoreDesk.leaving ||
    playingAudio(player.audio) ||
    playingAudio(activeVoice)
  )
    return;
  const now = performance.now();
  if (now - scoreDesk.lastFx < (kind === 'notch' ? 125 : 80)) return;
  const ctx = scoreDesk.makeContext();
  if (!ctx) return;
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  const buf = materialSample(kind, ctx);
  if (!buf) return;
  scoreDesk.lastFx = now;
  const src = ctx.createBufferSource(),
    level = ctx.createGain();
  src.buffer = buf;
  level.gain.value = { paper: 0.34, slide: 0.29, notch: 0.27, seal: 0.35 }[kind];
  src.connect(level);
  level.connect(ctx.destination);
  scoreDesk.effects.add(src);
  src.onended = () => {
    scoreDesk.effects.delete(src);
    src.disconnect();
    level.disconnect();
  };
  src.start();
}

const onOff = (on) => (on ? '开' : '关');
function scoreStatus() {
  if (!state.music) return '已关闭';
  if (scoreDesk.failed) return '配乐载入失败';
  if (!scoreDesk.armed) return '点击游戏后继续';
  if (document.hidden || scoreDesk.leaving) return '已暂停';
  if (playingAudio(player.audio)) return '证物监听中，配乐暂歇';
  if (playingAudio(activeVoice)) return '档案朗读中，配乐轻奏';
  if (!state.musicVolume) return '音量为零';
  return scoreDesk.channels.get(scoreDesk.wanted)?.ready ? '正在播放' : '正在接入';
}
function mixerControls() {
  const cue = currentScoreCue();
  return (
    '<div class="sound-mixer"><div class="score-now">' +
    icon('music') +
    '<span><small data-score-scene>' +
    cue.scene +
    '</small><b data-score-title>' +
    cue.title +
    '</b></span><em data-score-status>' +
    scoreStatus() +
    '</em></div>' +
    '<div class="mixer-line"><b>原创配乐</b>' +
    button(
      'music',
      null,
      'line-btn',
      onOff(state.music),
      'data-music-toggle aria-label="原创配乐" aria-pressed="' + state.music + '"'
    ) +
    '</div>' +
    '<label class="mixer-volume"><span>配乐音量</span><input type="range" min="0" max="100" step="1" value="' +
    state.musicVolume +
    '" data-score-volume aria-label="配乐音量"><output data-score-level>' +
    state.musicVolume +
    '%</output></label>' +
    '<div class="mixer-line"><b>纸张与机关音</b>' +
    button(
      'effects',
      null,
      'line-btn',
      onOff(state.effects),
      'data-effects-toggle aria-label="纸张与机关音" aria-pressed="' + state.effects + '"'
    ) +
    '</div>' +
    '<div class="mixer-line"><b>港口海浪</b>' +
    button(
      'ambient',
      null,
      'line-btn',
      onOff(state.ambient),
      'data-ambient-toggle aria-label="港口海浪" aria-pressed="' + state.ambient + '"'
    ) +
    '</div>' +
    button(
      'retryMusic',
      null,
      'text-btn',
      '重新接入配乐',
      'data-score-retry ' + (scoreDesk.failed ? '' : 'hidden')
    ) +
    '</div>'
  );
}
function mixerPopover() {
  return (
    '<details class="sound-popover"><summary aria-label="声音设置" title="声音设置">' +
    icon('music') +
    '<span>声音</span></summary><div class="mixer-float">' +
    mixerControls() +
    '</div></details>'
  );
}
function refreshMixer() {
  const setText = (el, value) => {
    if (el.textContent !== value) el.textContent = value;
  };
  const cue = currentScoreCue();
  document.querySelectorAll('[data-score-title]').forEach((el) => setText(el, cue.title));
  document.querySelectorAll('[data-score-scene]').forEach((el) => setText(el, cue.scene));
  document.querySelectorAll('[data-score-status]').forEach((el) => setText(el, scoreStatus()));
  for (const [selector, on] of [
    ['[data-music-toggle]', state.music],
    ['[data-effects-toggle]', state.effects],
    ['[data-ambient-toggle]', state.ambient]
  ]) {
    document.querySelectorAll(selector).forEach((el) => {
      el.setAttribute('aria-pressed', String(on));
      setText(el.querySelector('b') || el, onOff(on));
    });
  }
  document.querySelectorAll('[data-score-level]').forEach((el) => setText(el, state.musicVolume + '%'));
  document.querySelectorAll('[data-score-volume]').forEach((el) => {
    if (Number(el.value) !== state.musicVolume) el.value = state.musicVolume;
    el.setAttribute('aria-valuetext', state.musicVolume + '%');
  });
  document.querySelectorAll('[data-score-retry]').forEach((el) => (el.hidden = !scoreDesk.failed));
}
function toggleScore() {
  state.music = !state.music;
  scoreDesk.failed = null;
  if (state.music) scoreDesk.unlock();
  scoreDesk.sync();
  if (!state.music && !state.effects) scoreDesk.sleep();
  persist();
}
function toggleMaterial() {
  state.effects = !state.effects;
  if (state.effects) {
    scoreDesk.unlock();
  } else {
    scoreDesk.stopEffects();
    if (!state.music) scoreDesk.sleep();
  }
  persist();
  refreshMixer();
}
function openingSound(enabled) {
  state.music = enabled;
  state.effects = enabled;
  scoreDesk.failed = null;
  if (enabled) {
    scoreDesk.unlock();
    scoreDesk.sync();
  } else {
    state.ambient = false;
    shore.stop();
    player.audio?.pause();
    activeVoice?.pause();
    scoreDesk.sleep();
  }
  persist();
  refreshMixer();
}
document.addEventListener('input', (ev) => {
  if (!ev.target.matches?.('[data-score-volume]')) return;
  state.musicVolume = Math.min(100, Math.max(0, Number(ev.target.value) || 0));
  scoreDesk.mix();
  refreshMixer();
  persist();
});
function scoreGesture(ev) {
  if (
    typeof state === 'undefined' ||
    !ev.isTrusted ||
    document.hidden ||
    scoreDesk.leaving ||
    ev.target.closest?.('[data-action="hearOpening"],[data-action="music"],[data-action="effects"]')
  )
    return;
  if (
    !scoreDesk.armed ||
    (scoreDesk.context && scoreDesk.context.state !== 'running' && (state.music || state.effects))
  ) {
    scoreDesk.unlock();
    if (state.music) scoreDesk.sync();
  }
}
document.addEventListener('pointerdown', scoreGesture, { capture: true, passive: true });
document.addEventListener('keydown', scoreGesture, true);
document.addEventListener(
  'click',
  (ev) => {
    const open = document.querySelector('details.sound-popover[open]');
    if (open && !open.contains(ev.target)) open.open = false;
  },
  true
);
document.addEventListener(
  'keydown',
  (ev) => {
    const open = document.querySelector('details.sound-popover[open]');
    if (ev.key === 'Escape' && open) {
      ev.preventDefault();
      ev.stopPropagation();
      open.open = false;
      open.querySelector('summary').focus();
    }
  },
  true
);
document.addEventListener('visibilitychange', () => {
  if (typeof state !== 'undefined') document.hidden ? scoreDesk.sleep() : scoreDesk.wake();
});
window.addEventListener('pagehide', () => {
  if (typeof state !== 'undefined') {
    scoreDesk.leaving = true;
    scoreDesk.sleep();
  }
});
window.addEventListener('pageshow', () => {
  if (typeof state !== 'undefined') {
    scoreDesk.leaving = false;
    scoreDesk.wake();
  }
});
