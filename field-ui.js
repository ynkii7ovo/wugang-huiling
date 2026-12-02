const dossier = (id) => FIELD.find((f) => f.id === id);
const groupOf = (f) => f.id.charCodeAt(0) - 65;
const chapterFiles = (n) => FIELD.filter((f) => groupOf(f) === n);
const fieldNames = ['第一幕', '第二幕', '第三幕', '第四幕'];
const fieldPos = [
  [21, 31],
  [61, 24],
  [41, 71],
  [77, 59]
];
let mapAct = 0,
  archiveFieldQuery = '';
function fieldState(id) {
  let b = state.field[id];
  if (!b || typeof b !== 'object') b = state.field[id] = {};
  if (!Number.isInteger(b.passed) || b.passed < 0 || b.passed > 3) b.passed = 0;
  for (const k of ['read', 'asked', 'hints']) if (!Array.isArray(b[k])) b[k] = [];
  if (!b.draft || typeof b.draft !== 'object') b.draft = {};
  return b;
}
function crossState(n) {
  let d = state.crosswork[n];
  if (!d || typeof d !== 'object') d = state.crosswork[n] = {};
  return d;
}
function groupProgress(n) {
  return chapterFiles(n).reduce((sum, f) => sum + fieldState(f.id).passed, 0);
}
function readyForCore(n) {
  return benchCount(n) === 4 && nightState(n).done === true && webDone(n) && (n !== 3 || hearingDone(3));
}
function nextAct() {
  for (let i = 0; i < 4; i++) if (i >= state.stage || !readyForCore(i)) return i;
  return 4;
}
function totalChecks() {
  return (
    state.stage +
    acts.reduce((count, _, i) => count + benchCount(i) + (nightState(i).done ? 1 : 0), 0) +
    (hearingDone(3) ? 1 : 0) + [0,1,2,3].filter(webDone).length
  );
}
function soundMinutes() {
  return Math.floor(Object.values(VOICES).reduce((n, x) => n + x.duration, 0) / 60);
}
function drawHarbour(root) {
  root.querySelectorAll('.harbour-chart').forEach((c) => {
    const g = c.getContext('2d');
    c.width = 1050;
    c.height = 330;
    g.clearRect(0, 0, 1050, 330);
    g.fillStyle = '#182e2a';
    g.fillRect(0, 0, 1050, 330);
    const coast = [
      [0, 238],
      [92, 209],
      [123, 156],
      [181, 126],
      [240, 138],
      [284, 113],
      [332, 139],
      [393, 122],
      [425, 94],
      [486, 96],
      [532, 116],
      [566, 91],
      [639, 70],
      [696, 93],
      [742, 73],
      [789, 100],
      [845, 89],
      [893, 54],
      [955, 55],
      [1012, 25],
      [1050, 22]
    ];
    for (let j = 7; j >= 0; j--) {
      g.beginPath();
      g.moveTo(0, 0);
      coast.forEach(([x, y], i) => g.lineTo(x, y + j * (12 + Math.sin(i * 0.74) * 3)));
      g.lineTo(1050, 0);
      g.closePath();
      g.fillStyle = j === 0 ? '#34443a' : j % 2 ? '#1c342e' : '#213a32';
      g.fill();
      g.strokeStyle = j === 0 ? '#86957a' : '#4c67584d';
      g.lineWidth = j === 0 ? 2 : 1;
      g.stroke();
    }
    g.strokeStyle = '#93a28b24';
    g.lineWidth = 1;
    for (let x = 0; x <= 1050; x += 52.5) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 330);
      g.stroke();
    }
    for (let y = 0; y <= 330; y += 33) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1050, y);
      g.stroke();
    }
    g.strokeStyle = '#91a48b59';
    g.lineWidth = 2;
    g.setLineDash([5, 7]);
    g.beginPath();
    g.moveTo(90, 257);
    g.bezierCurveTo(290, 155, 470, 280, 633, 185);
    g.bezierCurveTo(760, 110, 895, 197, 1025, 99);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#a9baa28a';
    g.font = '12px Consolas,monospace';
    g.fillText('N', 1007, 26);
    g.beginPath();
    g.moveTo(1011, 34);
    g.lineTo(1005, 54);
    g.lineTo(1011, 50);
    g.lineTo(1017, 54);
    g.closePath();
    g.fill();
    g.font = '16px serif';
    g.fillText('芦 岬 港', 74, 282);
    g.font = '11px Consolas,monospace';
    g.fillText('LUJIA HARBOUR', 74, 302);
  });
}
function mapStrip(n) {
  return (
    '<div class="map-strip"><canvas class="harbour-chart" aria-hidden="true"></canvas>' +
    chapterFiles(n)
      .map((f, i) => {
        const p = fieldPos[i],
          b = fieldState(f.id);
        return (
          '<button class="map-pin ' +
          (b.passed === 3 ? 'pin-done' : '') +
          '" style="--x:' +
          p[0] +
          '%;--y:' +
          p[1] +
          '%" data-action="fieldOpen" data-value="' +
          f.id +
          '"><i>' +
          f.id +
          '</i><span>' +
          f.place +
          '</span></button>'
        );
      })
      .join('') +
    '</div>'
  );
}
function mapTabs(n) {
  return (
    '<div class="map-tabs">' +
    acts
      .map((_, i) =>
        button(
          'mapAct',
          i,
          'filter',
          fieldNames[i] + (i > state.stage ? ' · 未开放' : ''),
          'aria-pressed="' + (i === n) + '" ' + (i > state.stage ? 'disabled' : '')
        )
      )
      .join('') +
    '</div>'
  );
}
function atlasBody(n) {
  const fs = chapterFiles(n),
    done = fs.filter((f) => fieldState(f.id).passed === 3).length,
    cross = crossState(n),
    canCross = n <= state.stage;
  const guide=deskDirection();
  const direction = guide.n===n?'<div class="desk-next"><b>接着查 · '+escapeHTML(guide.title)+'</b>'+
    button('deskGuide',null,'line-btn',escapeHTML(guide.go)+'　→')+'</div>':'';
  return (
    '<p class="lede">' +
    acts[n].note +
    '</p>' +
    direction +
    '<details class="atlas-all"><summary>查看本幕的原物、现场和网上来源</summary>'+
    webCaseLink(n) + benchShelf(n) + '</details>' +
    '<details class="extra-field"><summary>港区走访与旁证卷　·　自由调查</summary>' +
    mapStrip(n) +
    '<div class="sheet-meta"><span>档案、证人和当地核验可按兴趣查阅。</span><span>' +
    done +
    ' / 4 处</span></div><div class="folder-list">' +
    fs
      .map((f) => {
        const b = fieldState(f.id);
        return button(
          'fieldOpen',
          f.id,
          'folder-link',
          '<span class="tile-number">' +
            f.id +
            '</span><span><b>' +
            f.place +
            '</b><small>' +
            f.title +
            '</small></span><em>' +
            b.passed +
            '/3 ' +
            (b.passed === 3 ? '✓' : '↗') +
            '</em>'
        );
      })
      .join('') +
    '</div><div class="relay-row"><span><b>' +
    icon('route') +
    ' 跨站寻档 · ' +
    CROSS[n].title +
    '</b><small>在港区留言板、晚报库和移交簿之间核对一条记录。</small></span>' +
    button(
      'crossOpen',
      n,
      'sub-btn',
      cross.done ? '重读回执' : canCross ? '进入资料网' : '待四处核验',
      canCross ? '' : 'disabled'
    ) +
    '</div>' +
    '</details><div class="modal-foot">' +
    button('voices', null, 'text-btn', icon('volume') + '声档目录') +
    button(
      'core',
      n,
      'gold-btn',
      n < state.stage ? '重读章末复核' : '进入章末复核 ' + icon('arrow'),
      readyForCore(n) ? '' : 'disabled'
    ) +
    '</div>'
  );
}
function atlasPage(n) {
  return shell(
    acts[n].name,
    fieldNames[n] + ' / 港区走访',
    atlasBody(n),
    'FIELD SURVEY / ' + two(n + 1)
  );
}
function fullMapPage() {
  const n = Math.min(mapAct, state.stage, 3);
  return (
    crumb('港区走访') +
    '<div class="page-heading"><span class="eng-label">CASE 017 / HARBOUR SURVEY</span><h1>港区走访</h1><p>十六处现场，四次跨站寻档。现在已完成 ' +
    totalChecks() +
    ' / ' +
    BENCH_TOTAL +
    ' 项核验。</p></div>' +
    mapTabs(n) +
    '<div class="surface map-page"><h2>' +
    fieldNames[n] +
    ' · ' +
    acts[n].name +
    '</h2>' +
    atlasBody(n) +
    '</div>' +
    '<section class="surface full-index"><h2>走访资料索引</h2><label class="searchbox">' +
    icon('search') +
    '<input id="fullIndex" type="search" placeholder="搜索已开放的原件正文与受访者" value="' +
    escapeHTML(archiveFieldQuery) +
    '"></label><div id="fullIndexResult"></div></section>'
  );
}
function fillFieldIndex() {
  const root = byId('fullIndexResult');
  if (!root) return;
  const q = archiveFieldQuery.trim();
  if (!q) {
    root.innerHTML = '<p class="footnote">可输入地点、姓名、物件或一句记得的话。</p>';
    return;
  }
  const all = [];
  for (const f of FIELD.filter((x) => groupOf(x) <= state.stage)) {
    f.docs.forEach(([title, tag, body], i) => {
      if ((f.place + title + tag + body).includes(q)) all.push([f, 'd' + i, title, body]);
    });
    f.talk.forEach(([title, body], i) => {
      if ((f.who + title + body).includes(q)) all.push([f, 't' + i, title, body]);
    });
  }
  root.innerHTML =
    '<p class="sheet-meta">找到 ' +
    all.length +
    ' 条</p>' +
    all
      .map(([f, k, t, body]) => {
        const at = Math.max(0, body.indexOf(q) - 14);
        return button(
          'sourceHit',
          f.id + '|' + k,
          'index-hit',
          '<span>' + f.place + ' · ' + t + '</span><small>' + body.slice(at, at + 46) + '…</small>'
        );
      })
      .join('');
}
function firstTab(f) {
  const b = fieldState(f.id);
  return b.passed === 3 ? 'memo' : b.read.length === 4 && b.asked.length === 3 ? 'test' : 'docs';
}
function fieldOpen(id, tab, k) {
  const f = dossier(id);
  if (!f || groupOf(f) > state.stage) return;
  markStarted();
  const b = fieldState(id),
    t = tab || firstTab(f),
    i = Number.isInteger(k) ? k : 0;
  if (t === 'docs' && !b.read.includes(i)) b.read.push(i);
  if (t === 'talk' && Number.isInteger(k) && !b.asked.includes(i)) b.asked.push(i);
  persist();
  openModal(
    { type: 'field', id, tab: t, i, spoken: tab === 'talk' && Number.isInteger(k), feedback: '' },
    current()?.type === 'atlas'
  );
}
function fieldTab(e, tab, i = 0) {
  const b = fieldState(e.id);
  e.tab = tab;
  e.i = i;
  e.feedback = '';
  e.review = undefined;
  e.spoken = false;
  if (tab === 'docs' && !b.read.includes(i)) b.read.push(i);
  persist();
  renderModal();
}
function storyAudio(id, cue, label) {
  const data = VOICES[id];
  if (!data) return '';
  return (
    '<section class="story-audio" data-story-key="' +
    id +
    '" data-cue="' +
    cue +
    '"><div class="story-player-label"><span>' +
    icon('volume') +
    ' ' +
    label +
    '</span><small>全卷 ' +
    clockTime(Math.round(data.duration)) +
    '</small></div>' +
    '<audio controls preload="metadata" aria-label="' +
    label +
    '" src="' +
    media(data.file) +
    '"></audio><div class="story-buttons">' +
    button('cueVoice', cue, 'text-btn', '从本段听 ' + icon('play')) +
    button('cueVoice', 'resume', 'text-btn', '接上次位置') +
    '</div></section>'
  );
}
let activeVoice = null;
function detachVoice() {
  if (!activeVoice) return;
  const a = activeVoice,
    voiceId = a.closest('[data-story-key]')?.dataset.storyKey;
  if (voiceId && a.currentTime > 0) state.voiceTimes[voiceId] = a.ended ? 0 : a.currentTime;
  a.pause();
  a.removeAttribute('src');
  a.load();
  if (a.dataset.localBlob) URL.revokeObjectURL(a.dataset.localBlob);
  activeVoice = null;
  scoreDesk.mix();
  persist();
}
function bindVoice() {
  const a = $body.querySelector('.story-audio audio');
  if (!a) return;
  activeVoice = a;
  listenForDucking(a);
  const id = a.parentElement.dataset.storyKey,
    record = VOICES[id];
  let last = -1;
  a.addEventListener('play', () => {
    player.audio?.pause();
  });
  a.addEventListener('timeupdate', () => {
    const t = Math.floor(a.currentTime / 5);
    if (a !== activeVoice || !a.currentTime || t === last) return;
    last = t;
    state.voiceTimes[id] = a.currentTime;
    persist();
  });
  a.addEventListener('ended', () => {
    state.voiceTimes[id] = 0;
    persist();
    if (current()?.type === 'voices' && current().continuous) advanceTrack(id);
  });
  a.addEventListener('error', () => {
    if (a !== activeVoice || !a.getAttribute('src')) return;
    announce('声音暂不能播放，完整文字可以直接阅读。');
  });
}
async function cueVoice(cue) {
  const a = activeVoice;
  if (!a) return;
  const id = a.parentElement.dataset.storyKey,
    data = VOICES[id];
  const time = cue === 'resume' ? Number(state.voiceTimes[id]) || 0 : data.cues[cue] || 0;
  const canSeek = a.seekable.length && a.seekable.end(a.seekable.length - 1) >= time;
  if (time > 0 && !canSeek && !a.dataset.localBlob && /^https?:/.test(a.src)) {
    try {
      const response = await fetch(media(data.file));
      if (!response.ok) throw Error('audio');
      const blob = await response.blob();
      if (a !== activeVoice) return;
      a.dataset.localBlob = URL.createObjectURL(blob);
      a.src = a.dataset.localBlob;
    } catch {
      if (a !== activeVoice) return;
    }
  }
  const seek = () => {
    try {
      a.currentTime = Math.min(time, Math.max(0, data.duration - 0.2));
    } catch {}
  };
  if (a.readyState >= 1) seek();
  else a.addEventListener('loadedmetadata', seek, { once: true });
  a.play().catch(() => announce('请使用播放器播放，或阅读同步文字。'));
}
function recordList() {
  const arr = [];
  for (const f of FIELD.filter((f) => groupOf(f) <= state.stage)) {
    arr.push([f.id, f.place + ' · ' + f.title]);
    if (fieldState(f.id).passed === 3) arr.push([f.id + '-after', '回访 · ' + MEMOIRS[f.id][0]]);
    const n = groupOf(f);
    if (f.id.endsWith('4') && groupProgress(n) === 12)
      arr.push(['cross' + n, '跨站 · ' + CROSS[n].title]);
  }
  return arr;
}
function advanceTrack(id) {
  const all = recordList(),
    p = all.findIndex((x) => x[0] === id);
  if (p < 0 || p + 1 >= all.length) return;
  current().voice = all[p + 1][0];
  renderModal();
  cueVoice('intro');
}
function voicePage(e) {
  const all = recordList(),
    chosen = all.find((x) => x[0] === e.voice) || all[0];
  return shell(
    '港区声档',
    '声音馆藏 / 有声内容 ' + soundMinutes() + ' 分钟',
    '<p class="lede">每处走访都有完整材料与问答的有声读本。通过当地核验后可听回访，章内取证完成后可听跨站记录。</p>' +
      storyAudio(chosen[0], 'intro', chosen[1]) +
      '<label class="continuous"><input id="continuous" type="checkbox" ' +
      (e.continuous ? 'checked' : '') +
      '> 播完连续播放下一卷</label><div class="audio-index">' +
      all
        .map(([id, n]) =>
          button(
            'voicePick',
            id,
            'voice-entry ' + (id === chosen[0] ? 'on' : ''),
            '<span>' + n + '</span><small>' + clockTime(Math.round(VOICES[id].duration)) + '</small>'
          )
        )
        .join('') +
      '</div>'
  );
}
function fieldDoc(f, e) {
  const i = e.i || 0,
    [title, tag, body] = f.docs[i],
    b = fieldState(f.id);
  return (
    '<div class="reading-layout"><div class="reading-tabs">' +
    f.docs
      .map(([t], j) =>
        button(
          'docPick',
          j,
          'doc-pick ' + (i === j ? 'on' : ''),
          '<small>' + f.id + '–' + (j + 1) + '</small>' + t + (b.read.includes(j) ? ' ✓' : '')
        )
      )
      .join('') +
    '</div><article class="paper reading-paper"><div class="paper-form">' +
    tag +
    ' / ' +
    f.place +
    '</div><h3>' +
    title +
    '</h3><p>' +
    body +
    '</p></article></div>' +
    (f.id === 'C2' && i === 0 ? nightPrint() : '') +
    storyAudio(f.id, 'd' + i, '档案听读 · ' + title)
  );
}
function fieldTalk(f, e) {
  const b = fieldState(f.id);
  return (
    '<div class="interview"><div class="interview-who">' +
    icon('wave') +
    ' ' +
    f.who +
    '</div><p class="interview-scene">' +
    f.lead +
    '</p><div class="questions">' +
    f.talk
      .map(([q], i) =>
        button(
          'ask',
          i,
          'ask ' + (e.spoken && e.i === i ? 'on' : ''),
          '<span>' + q + '</span><small>' + (b.asked.includes(i) ? '已问' : '追问') + ' ↗</small>'
        )
      )
      .join('') +
    '</div>' +
    (e.spoken ? '<blockquote>' + f.talk[e.i][1] + '</blockquote>' : '') +
    '</div>' +
    storyAudio(
      f.id,
      e.spoken ? 't' + e.i : 'intro',
      e.spoken ? '口述 · ' + f.who : '走访录音 · ' + f.place
    )
  );
}
function taskOptions(f, t) {
  return t.kind === 'cite'
    ? f.docs.map((d) => d[0]).concat(f.talk.map((d) => '口述 · ' + d[0]))
    : t.o || [];
}
function storedList(x) {
  return Array.isArray(x) ? x.map(Number).filter(Number.isInteger) : [];
}
function normalizeAnswer(v) {
  return String(v || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s。]/g, '')
    .replace(/：/g, ':');
}
function correctTask(t, d) {
  if (t.kind === 'input') return t.s.some((a) => normalizeAnswer(a) === normalizeAnswer(d.text));
  const list = storedList(d.picks);
  if (t.kind === 'set' || t.kind === 'cite')
    return list.length === t.s.length && t.s.every((x) => list.includes(x));
  return list.length === t.s.length && t.s.every((x, i) => x === list[i]);
}
function solveText(f, t) {
  const o = taskOptions(f, t);
  if (t.kind === 'input') return t.s[0];
  if (t.kind === 'match') return t.rows.map((r, i) => r + ' → ' + o[t.s[i]]).join(' / ');
  return t.s.map((i) => o[i]).join(t.kind === 'set' || t.kind === 'cite' ? '、' : ' → ');
}
function taskControls(f, t, d) {
  if (t.kind === 'input')
    return (
      '<label class="field-answer"><span>填写核验结果</span><input id="fieldAnswer" maxlength="80" autocomplete="off" value="' +
      escapeHTML(d.text || '') +
      '"></label>'
    );
  const o = taskOptions(f, t),
    sel = storedList(d.picks);
  if (t.kind === 'match')
    return (
      '<div class="match-rows">' +
      t.rows
        .map(
          (r, i) =>
            '<label><span>' +
            r +
            '</span><select data-match="' +
            i +
            '"><option value="">选择对应项</option>' +
            o
              .map(
                (opt, j) =>
                  '<option value="' +
                  j +
                  '" ' +
                  (sel[i] === j ? 'selected' : '') +
                  '>' +
                  opt +
                  '</option>'
              )
              .join('') +
            '</select></label>'
        )
        .join('') +
      '</div>'
    );
  const ordered = t.kind === 'sequence' || t.kind === 'route',
    kind =
      t.kind === 'route'
        ? '沿路线依次点选节点'
        : t.kind === 'sequence'
          ? '按先后依次点选'
          : '选择所有符合的项目';
  return (
    '<p class="footnote">' +
    kind +
    (ordered ? '，可撤回上一步。' : '，再次点选可以取消。') +
    '</p>' +
    (ordered
      ? '<div class="token-trail">' +
        (sel.length ? sel.map((i) => '<span>' + o[i] + '</span>').join('<i>→</i>') : '<em>起点</em>') +
        '</div>'
      : '') +
    '<div class="task-options ' +
    (t.kind === 'route' ? 'route-options' : '') +
    '">' +
    o
      .map((word, i) =>
        button(
          'taskPick',
          i,
          'task-option ' + (sel.includes(i) ? 'on' : ''),
          (ordered ? '<small>' + String.fromCharCode(65 + i) + '</small>' : '<i></i>') + word,
          'aria-pressed="' + sel.includes(i) + '" ' + (ordered && sel.includes(i) ? 'disabled' : '')
        )
      )
      .join('') +
    '</div>' +
    (ordered
      ? button('undoTask', null, 'text-btn', icon('back') + '撤回一步', sel.length ? '' : 'disabled')
      : '')
  );
}
function fieldTests(f, e) {
  const b = fieldState(f.id),
    step = e.review !== undefined ? e.review : b.passed;
  const tabs =
    '<div class="test-steps">' +
    f.tests
      .map((t, i) =>
        button(
          'testPage',
          i,
          'filter',
          i < b.passed ? '✓ 核验 ' + (i + 1) : '核验 ' + (i + 1),
          'aria-pressed="' + (step === i) + '" ' + (i > b.passed ? 'disabled' : '')
        )
      )
      .join('') +
    '</div>';
  if (step >= 3)
    return (
      tabs +
      '<div class="hint-pane"><small>三项勘验均已入卷</small>' +
      f.memo +
      '</div>' +
      button('fieldTab', 'memo', 'sub-btn', '阅读回访手记 ' + icon('arrow'))
    );
  const t = f.tests[step];
  if (step < b.passed)
    return (
      tabs +
      '<div class="puzzle-box"><h3 class="puzzle-question">' +
      t.q +
      '</h3><p class="muted">' +
      solveText(f, t) +
      '</p><div class="hint-pane">' +
      t.why +
      '</div></div>'
    );
  const h = b.hints[step] || 0;
  return (
    tabs +
    '<section class="puzzle-box"><h3 class="puzzle-question">' +
    t.q +
    '</h3><div id="fieldChoices">' +
    taskControls(f, t, b.draft) +
    '</div><p class="feedback" id="fieldFeedback" role="status">' +
    escapeHTML(e.feedback || '') +
    '</p></section>' +
    (h
      ? '<div class="hint-pane"><small>提示 ' +
        h +
        ' / 3</small>' +
        (h === 1 ? t.h : h === 2 ? t.why : solveText(f, t)) +
        '</div>'
      : '') +
    '<div class="action-row">' +
    button('fieldVerify', null, 'gold-btn', '提交核验 ' + icon('arrow')) +
    button(
      'fieldHint',
      null,
      'text-btn',
      icon('light') + '逐级提示 ' + h + '/3',
      h === 3 ? 'disabled' : ''
    ) +
    '</div>'
  );
}
function fieldPage(e) {
  const f = dossier(e.id),
    b = fieldState(e.id);
  const nav =
    '<div class="field-nav">' +
    [
      ['docs', '查原件 ' + b.read.length + '/4'],
      ['talk', '问证人 ' + b.asked.length + '/3'],
      ['test', '核验 ' + b.passed + '/3'],
      ['memo', '回访手记']
    ]
      .map(([k, v]) =>
        button(
          'fieldTab',
          k,
          'filter',
          v,
          'aria-pressed="' + (e.tab === k) + '" ' + (k === 'memo' && b.passed < 3 ? 'disabled' : '')
        )
      )
      .join('') +
    '</div>';
  let body;
  if (e.tab === 'talk') body = fieldTalk(f, e);
  else if (e.tab === 'test') body = fieldTests(f, e);
  else if (e.tab === 'memo' && b.passed === 3) {
    const [title, text] = MEMOIRS[f.id];
    body =
      '<div class="memoir"><h3>' +
      title +
      '</h3><p>' +
      text +
      '</p></div>' +
      storyAudio(f.id + '-after', 'letter', '回访与勘验回顾');
  } else body = fieldDoc(f, e);
  return shell(
    f.title,
    f.id + ' / ' + f.place + '　·　' + fieldNames[groupOf(f)],
    nav +
      button(
        'workOpen',
        f.id,
        'station-work',
        icon(OBJECTS[f.id].icon) +
          '<span><b>' +
          OBJECTS[f.id].tool +
          '</b>　' +
          OBJECTS[f.id].title +
          '</span><em>' +
          (boardState(f.id).done ? '已留回执' : '进入复原') +
          ' ↗</em>'
      ) +
      body +
      '<div class="modal-foot">' +
      button('atlas', groupOf(f), 'text-btn', icon('back') + '港区走访图') +
      (e.tab !== 'test' && b.passed < 3
        ? button('fieldTab', 'test', 'sub-btn', '进行核验 ' + icon('arrow'))
        : '<span class="footnote">' + f.place + '　' + b.passed + '/3 项已核实</span>') +
      '</div>',
    'FIELD RECORD / ' + f.id
  );
}
function crossArticles(e) {
  const c = CROSS[e.n],
    q = (e.query || '').trim(),
    rows = c.articles.map((r, i) => [i, r]).filter(([, r]) => !q || r.join(' ').includes(q));
  return rows.length
    ? rows
        .map(([i, r]) =>
          button(
            'article',
            i,
            'press-hit',
            '<small>' + r[1] + '</small><b>' + r[0] + '</b><span>调出剪存 ↗</span>'
          )
        )
        .join('')
    : '<p class="footnote">没有查到这组词。可以回留言板问问发帖人，或缩短关键词。</p>';
}
function crossPage(e) {
  const n = e.n,
    c = CROSS[n],
    d = crossState(n),
    site = e.site || 'board';
  const nav =
    '<div class="network-tabs">' +
    [
      ['board', '留言板'],
      ['press', '晚报库'],
      ['registry', '移交簿']
    ]
      .map(([k, v]) => button('networkSite', k, 'filter', v, 'aria-pressed="' + (site === k) + '"'))
      .join('') +
    '</div>';
  let panel = '';
  if (site === 'board') {
    panel =
      '<section class="forum-page"><div class="net-address">潮声留言板 / 旧港问答</div><h3>' +
      c.board +
      '</h3><div class="post"><b>' +
      c.who +
      '</b><small>楼主</small><p>' +
      c.post +
      '</p></div>' +
      (d.reply
        ? '<div class="post reply"><b>' +
          c.replyWho +
          '</b><small>值夜回帖</small><p>' +
          c.reply +
          '</p></div>'
        : button('askBoard', null, 'sub-btn', '展开当年的回帖 ' + icon('arrow'))) +
      '</section>';
  } else if (site === 'press') {
    const r = c.articles[e.article];
    panel =
      '<section class="press-page"><div class="net-address">芦岬晚报 / 地方剪存索引</div><h3>芦岬晚报</h3>' +
      '<label class="searchbox">' +
      icon('search') +
      '<input id="pressSearch" type="search" value="' +
      escapeHTML(e.query || '') +
      '" placeholder="按词检索当期剪存" aria-label="检索晚报原件"></label><div id="pressRows">' +
      crossArticles(e) +
      '</div>' +
      (r
        ? '<article class="clipping"><small>' +
          r[1] +
          '　馆号 ' +
          r[2] +
          '</small><h4>' +
          r[0] +
          '</h4><p>' +
          r[3] +
          '</p>' +
          button(
            'attach',
            e.article,
            'sub-btn',
            d.attached === e.article ? '已夹入移交簿 ✓' : '将这份剪存夹入移交簿'
          ) +
          '</article>'
        : '') +
      '</section>';
  } else {
    const clip = c.articles[d.attached];
    panel =
      '<section class="registry-page"><div class="net-address">港务馆 / 交叉取证回执</div><h3>馆内移交簿</h3><p>' +
      c.registry +
      '</p><div class="attached-proof">' +
      icon('file') +
      ' 随卷剪存　' +
      (clip ? clip[2] + ' · ' + clip[0] : '尚未夹入') +
      '</div><div class="choices">' +
      c.opts
        .map((s, i) =>
          button(
            'crossPick',
            i,
            'choice ' + (d.choice === i ? 'on' : ''),
            s,
            'aria-pressed="' + (d.choice === i) + '"'
          )
        )
        .join('') +
      '</div>' +
      button('crossVerify', null, 'gold-btn', '签认凭证 ' + icon('arrow')) +
      '<p class="feedback" id="crossFeedback" role="status">' +
      escapeHTML(e.feedback || '') +
      '</p></section>';
  }
  return shell(
    c.title,
    '港内资料网 / ' + fieldNames[n],
    '<p class="lede">' +
      c.question +
      '</p>' +
      nav +
      panel +
      (d.done
        ? '<div class="hint-pane"><small>寻档回执已入卷</small>' +
          c.code +
          ' · ' +
          c.opts[c.correct] +
          '</div>'
        : '') +
      (d.hint
        ? '<div class="hint-pane"><small>检索提示</small>' +
          (d.hint === 1
            ? '先展开留言板的回帖，留意作者提到的器物和区别特征。'
            : d.hint === 2
              ? '用「' + c.word + '」检索晚报，对照两份相近的剪存，看实物特征。'
              : '应附 ' + c.code + '，在移交簿选择「' + c.opts[c.correct] + '」。') +
          '</div>'
        : '') +
      '<div class="modal-foot">' +
      button(
        'crossHint',
        null,
        'text-btn',
        icon('light') + '查档提示 ' + (d.hint || 0) + '/3',
        (d.hint || 0) >= 3 ? 'disabled' : ''
      ) +
      (d.done
        ? readyForCore(n)
          ? button('core', n, 'gold-btn', '进入章末复核 ' + icon('arrow'))
          : button('atlas', n, 'gold-btn', '返回走访图继续取证 ' + icon('arrow'))
        : button('atlas', n, 'sub-btn', '走访图')) +
      '</div>' +
      storyAudio(
        'cross' + n,
        site === 'board'
          ? d.reply
            ? 'reply'
            : 'post'
          : site === 'press' && Number.isInteger(e.article)
            ? 'a' + e.article
            : 'registry',
        '港内资料网听读'
      ),
    'PORT INTRANET / ' + two(n + 1)
  );
}
function redrawFieldChoices(e) {
  const f = dossier(e.id),
    b = fieldState(f.id),
    s = f.tests[b.passed];
  if (!s) return;
  const el = byId('fieldChoices');
  el.innerHTML = taskControls(f, s, b.draft);
  drawIcons(el);
  byId('fieldFeedback').textContent = '';
}
function fieldActions(action, v, b) {
  const e = current();
  switch (action) {
    case 'atlas': {
      const n = Number(v);
      if (n <= state.stage && n < 4) openModal({ type: 'atlas', n });
      return true;
    }
    case 'mapAct':
      mapAct = Math.min(Number(v), state.stage, 3);
      renderMain();
      return true;
    case 'fieldOpen':
      fieldOpen(v);
      return true;
    case 'sourceHit': {
      const [id, k] = v.split('|');
      fieldOpen(id, k[0] === 'd' ? 'docs' : 'talk', Number(k.slice(1)));
      return true;
    }
    case 'core': {
      const n = Number(v);
      if (readyForCore(n)) openChapter(n);
      return true;
    }
    case 'fieldTab':
      if (e?.type === 'field') fieldTab(e, v);
      return true;
    case 'docPick':
      if (e?.type === 'field') fieldTab(e, 'docs', Number(v));
      return true;
    case 'ask':
      if (e?.type === 'field') {
        const s = fieldState(e.id),
          i = Number(v);
        e.i = i;
        e.spoken = true;
        if (!s.asked.includes(i)) s.asked.push(i);
        persist();
        renderModal();
        $body.querySelector('blockquote')?.scrollIntoView({ block: 'nearest' });
      }
      return true;
    case 'testPage':
      if (e?.type === 'field') {
        e.review = Number(v);
        e.feedback = '';
        renderModal();
      }
      return true;
    case 'taskPick':
    case 'undoTask':
      if (e?.type === 'field') {
        const s = fieldState(e.id),
          t = dossier(e.id).tests[s.passed];
        if (!t) return true;
        let p = storedList(s.draft.picks);
        const i = Number(v);
        if (action === 'undoTask') p.pop();
        else if (t.kind === 'set' || t.kind === 'cite')
          p = p.includes(i) ? p.filter((x) => x !== i) : [...p, i];
        else if (!p.includes(i)) p.push(i);
        s.draft.picks = p;
        e.feedback = '';
        persist();
        redrawFieldChoices(e);
      }
      return true;
    case 'fieldHint':
      if (e?.type === 'field') {
        const s = fieldState(e.id);
        s.hints[s.passed] = Math.min(3, (s.hints[s.passed] || 0) + 1);
        persist();
        renderModal();
        $body.querySelector('.hint-pane')?.scrollIntoView({ block: 'nearest' });
      }
      return true;
    case 'fieldVerify':
      if (e?.type === 'field') {
        const f = dossier(e.id),
          s = fieldState(e.id),
          t = f.tests[s.passed];
        if (!t) return true;
        if (!correctTask(t, s.draft)) {
          e.feedback = '这些记录还对不上。查一查原件的时间、来源或题目要求的先后，也可以展开本题提示。';
          byId('fieldFeedback').textContent = e.feedback;
          return true;
        }
        const old = s.passed;
        s.passed++;
        s.draft = {};
        e.review = old;
        e.feedback = '';
        persist();
        renderModal();
        announce('已核实：' + t.why);
        const el = $body.querySelector('.puzzle-box');
        if (el) {
          el.insertAdjacentHTML(
            'afterend',
            '<div class="action-row">' +
              (s.passed === 3
                ? button('fieldTab', 'memo', 'gold-btn', '打开回访手记 ' + icon('arrow'))
                : button('testPage', s.passed, 'gold-btn', '下一项核验 ' + icon('arrow'))) +
              '</div>'
          );
          drawIcons(el.parentElement);
          el.scrollIntoView({ block: 'nearest' });
        }
      }
      return true;
    case 'crossOpen': {
      const n = Number(v);
      if (n <= state.stage && n >= 0 && n < 4) {
        const d = crossState(n);
        openModal(
          {
            type: 'cross',
            n,
            site: d.done ? 'registry' : 'board',
            query: d.query || '',
            article: d.attached,
            feedback: ''
          },
          e?.type === 'atlas'
        );
      }
      return true;
    }
    case 'networkSite':
      if (e?.type === 'cross') {
        e.site = v;
        e.feedback = '';
        renderModal();
      }
      return true;
    case 'askBoard':
      if (e?.type === 'cross') {
        crossState(e.n).reply = true;
        persist();
        renderModal();
      }
      return true;
    case 'article':
      if (e?.type === 'cross') {
        e.article = Number(v);
        renderModal();
        $body.querySelector('.clipping')?.scrollIntoView({ block: 'nearest' });
      }
      return true;
    case 'attach':
      if (e?.type === 'cross') {
        crossState(e.n).attached = Number(v);
        persist();
        e.site = 'registry';
        renderModal();
      }
      return true;
    case 'crossPick':
      if (e?.type === 'cross') {
        crossState(e.n).choice = Number(v);
        persist();
        e.feedback = '';
        renderModal();
      }
      return true;
    case 'crossHint':
      if (e?.type === 'cross') {
        const d = crossState(e.n);
        d.hint = Math.min(3, (d.hint || 0) + 1);
        persist();
        renderModal();
      }
      return true;
    case 'crossVerify':
      if (e?.type === 'cross') {
        const d = crossState(e.n),
          c = CROSS[e.n];
        if (c.articles[d.attached]?.[2] !== c.code || d.choice !== c.correct) {
          e.feedback = !Number.isInteger(d.attached)
            ? '请先在晚报库找到原件，并夹入移交簿。'
            : c.articles[d.attached]?.[2] !== c.code
              ? '这份剪存的实物细节与回帖不符。'
              : '剪存正确，再核对移交簿里有凭据的那条结论。';
          byId('crossFeedback').textContent = e.feedback;
        } else {
          d.done = true;
          e.feedback = '';
          persist();
          renderModal();
          announce('查档回执已入卷。');
        }
      }
      return true;
    case 'voices':
      openModal({ type: 'voices', continuous: false }, !!e);
      return true;
    case 'voicePick':
      if (e?.type === 'voices') {
        e.voice = v;
        renderModal();
        cueVoice('intro');
      }
      return true;
    case 'cueVoice':
      cueVoice(v);
      return true;
    default:
      return false;
  }
}
function fieldInput(t) {
  const e = current();
  if (t.id === 'fullIndex') {
    archiveFieldQuery = t.value;
    fillFieldIndex();
  }
  if (t.id === 'fieldAnswer' && e?.type === 'field') {
    fieldState(e.id).draft.text = t.value;
    persist();
  }
  if (t.hasAttribute('data-match') && e?.type === 'field') {
    const draft = fieldState(e.id).draft,
      idx = Number(t.dataset.match);
    if (!Array.isArray(draft.picks)) draft.picks = [];
    while (draft.picks.length <= idx) draft.picks.push(-1);
    draft.picks[idx] = t.value === '' ? -1 : Number(t.value);
    persist();
  }
  if (t.id === 'pressSearch' && e?.type === 'cross') {
    e.query = t.value;
    crossState(e.n).query = t.value;
    persist();
    byId('pressRows').innerHTML = crossArticles(e);
  }
  if (t.id === 'continuous' && e?.type === 'voices') e.continuous = t.checked;
}
function expandedNotes() {
  const done = FIELD.filter((f) => fieldState(f.id).passed === 3),
    cross = CROSS.filter((_, i) => crossState(i).done).length;
  return (
    '<section class="surface notes-foot"><div class="section-head"><h2>走访勘验条</h2><span class="eng-label">' +
    done.length +
    '/16 · 寻档 ' +
    cross +
    '/4</span></div>' +
    (done.length
      ? '<div class="collected-notes">' +
        done
          .map((f) =>
            button(
              'fieldOpen',
              f.id,
              'index-hit',
              '<span>' + f.id + ' · ' + f.place + '</span><small>' + f.memo + '</small>'
            )
          )
          .join('') +
        '</div>'
      : '<p class="empty-text">在一处现场完成三项核验，它的结论和回访口述会夹进这里。</p>') +
    '</section>'
  );
}
