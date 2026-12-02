'use strict';
const byId = (id) => document.getElementById(id);
const $main = byId('main'),
  $dialog = byId('viewer'),
  $body = byId('dialogBody');
const { items, chapters, endings, slips } = CASEBOOK;
const getItem = (id) => items.find((x) => x.id === id);
const escapeHTML = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const two = (n) => String(n).padStart(2, '0');
const key = 'tidemark.fogbell.017';
const fresh = () => ({
  stage: 0,
  started: false,
  seen: [],
  pins: [],
  hints: [0, 0, 0, 0],
  drafts: [{}, {}, {}, {}],
  notes: '',
  web: cleanWeb(),
  endings: [],
  ending: '',
  ambient: false,
  music: false,
  musicVolume: 60,
  effects: false,
  reduce: false,
  field: {},
  crosswork: {},
  objects: {},
  hearings: {},
  nights: {},
  hiddenPages: [],
  foundSupper: false,
  activeMs: 0,
  voiceTimes: {}
});
let canSave = true;
function restore() {
  const s = fresh();
  let old;
  try {
    old = JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return s;
  }
  if (!old || typeof old !== 'object') return s;
  s.stage = Math.max(0, Math.min(4, Number.isInteger(old.stage) ? old.stage : 0));
  for (const k of ['seen', 'pins'])
    s[k] = [
      ...new Set((Array.isArray(old[k]) ? old[k] : []).filter((id) => getItem(id)?.chapter <= s.stage))
    ];
  for (const k of ['ambient', 'music', 'effects', 'reduce', 'started']) s[k] = old[k] === true;
  if (Number.isFinite(old.musicVolume))
    s.musicVolume = Math.max(0, Math.min(100, Math.round(old.musicVolume)));
  s.introSeen = old.introSeen === true || s.stage > 0;
  s.notes = typeof old.notes === 'string' ? old.notes : '';
  s.web = cleanWeb(old.web);
  s.hints = s.hints.map((_, i) => Math.max(0, Math.min(3, Number(old.hints?.[i]) || 0)) | 0);
  s.drafts = s.drafts.map((_, i) => {
    const d = old.drafts?.[i];
    return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  });
  s.endings =
    s.stage === 4
      ? [
          ...new Set(
            (Array.isArray(old.endings) ? old.endings : []).filter((id) =>
              endings.some((e) => e.id === id)
            )
          )
        ]
      : [];
  s.ending = s.endings.includes(old.ending) ? old.ending : s.endings.at(-1) || '';
  s.hiddenPages = Array.isArray(old.hiddenPages)
    ? [...new Set(old.hiddenPages.filter((n) => Number.isInteger(n) && n >= 0 && n < 4))]
    : [];
  s.foundSupper = old.foundSupper === true;
  for (const k of ['field', 'crosswork', 'voiceTimes', 'objects', 'hearings', 'nights'])
    if (old[k] && typeof old[k] === 'object' && !Array.isArray(old[k])) s[k] = old[k];
  if (Number.isFinite(old.activeMs) && old.activeMs >= 0) s.activeMs = old.activeMs;
  return s;
}
let state = restore(),
  view = 'desk',
  filter = '全部',
  search = '',
  modalPath = [],
  returnFocus = null,
  toastTimer;
let lastSavedNotes = state.notes;
function persist(replaceNotes = false) {
  try {
    if (!replaceNotes) readSavedCaseNotes();
    localStorage.setItem(key, JSON.stringify(state));
    lastSavedNotes = state.notes;
    canSave = true;
  } catch {
    canSave = false;
  }
  document
    .querySelectorAll('[data-save-text]')
    .forEach((x) => (x.textContent = canSave ? '本机自动存档' : '仅本次会话'));
}
function announce(s) {
  byId('announcer').textContent = s;
}
function toast(s) {
  const t = byId('toast');
  t.textContent = s;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}
const available = () => items.filter((x) => x.chapter <= state.stage);
const button = (action, value, cls, contents, extra = '') =>
  '<button class="' +
  cls +
  '" data-action="' +
  action +
  '"' +
  (value !== null ? ' data-value="' + escapeHTML(value) + '"' : '') +
  ' ' +
  extra +
  '>' +
  contents +
  '</button>';
function crumb(here) {
  return (
    '<div class="trail"><span class="crumb">' +
    icon('case') +
    '馆藏工作区 <i>/</i> ' +
    here +
    '</span><span class="local-state"><i class="lamp"></i><span data-save-text>' +
    (canSave ? '本机自动存档' : '仅本次会话') +
    '</span></span></div>'
  );
}
function evidenceCard(item) {
  const pinned = state.pins.includes(item.id),
    read = state.seen.includes(item.id);
  return button(
    'evidence',
    item.id,
    'e-card',
    '<span class="img-wrap"><img class="img-' +
      item.img +
      '" src="' +
      media(item.img + '.webp') +
      '" alt=""><span class="e-tag">' +
      icon(item.icon) +
      item.type +
      '</span>' +
      (pinned || read
        ? '<span class="card-flags" aria-label="' +
          (pinned ? '已标记' : '已查阅') +
          '">' +
          icon(pinned ? 'bookmark' : 'check') +
          '</span>'
        : '') +
      '<span class="e-code">EV–' +
      item.id +
      '</span></span><span class="card-copy"><strong>' +
      item.title +
      '</strong><small>' +
      item.short +
      '</small><span class="card-arrow">' +
      icon('upRight') +
      '</span></span>',
    'aria-label="查阅证物 ' + item.id + '，' + item.title + (read ? '，已查阅' : '') + '"'
  );
}
function timeline() {
  const rows = chapters
    .map((c, n) => {
      const active = n === nextAct(),
        done = n < state.stage && readyForCore(n);
      return (
        '<li>' +
        button(
          'chapter',
          n,
          'step-btn ' + (active ? 'active' : done ? 'done' : ''),
          '<span class="step-dot">' +
            (done ? icon('check') : active ? two(n + 1) : icon('lock')) +
            '</span><span class="step-txt">' +
            c.title +
            (active ? '<small>' + acts[n].name + ' · 复原 ' + benchCount(n) + '/4</small>' : '') +
            '</span>' +
            (active ? '<span class="step-go">↗</span>' : ''),
          active || done ? '' : 'disabled'
        ) +
        '</li>'
      );
    })
    .join('');
  return (
    '<aside class="case-side"><div class="side-title"><h2>' +
    icon('route') +
    '调查进度</h2><span class="side-count"><b>' +
    two(totalChecks()) +
    '</b> / ' +
    BENCH_TOTAL +
    '</span></div><div class="segments" aria-hidden="true">' +
    chapters
      .map((_, i) => '<i class="' + (i < state.stage && readyForCore(i) ? 'done' : '') + '"></i>')
      .join('') +
    '</div><ol class="chapter-list">' +
    rows +
    '</ol></aside>'
  );
}
function deskPage() {
  const unlocked = available(),
    stageItems = unlocked.filter((it) => it.chapter === Math.min(state.stage, 3));
  const front = [...stageItems, ...unlocked.filter((it) => !stageItems.includes(it)).reverse()].slice(
    0,
    3
  );
  const cta =
    nextAct() === 4
      ? state.ending
        ? '重阅结案卷'
        : '签发结案卷'
      : state.started
        ? '继续调查'
        : '开始调查';
  return (
    crumb('案件调查') +
    '<section class="hero" aria-label="雾港回铃案件封面"><div class="hero-content"><div class="case-meta"><span class="case-chip"><i></i> CASE 017</span><span class="sep"></span><span>芦岬港 · 档案推理</span></div><h1>雾港回铃</h1><p class="hero-copy"><span>白礁灯塔撤线十二天后，岸台接到了它的来电。</span><span>十八年后，那盘带子又回到了岸上。</span></p><div class="hero-actions">' +
    button('start', null, 'gold-btn', cta + icon('arrow')) +
    button('web', null, 'listen-link', '<span class="play-ring">' + icon('globe') + '</span>上网查线索') +
    '</div></div><span class="hero-caption"><i class="plate-mark"></i> FIG. 01 <span>白礁灯塔 · 撤线前</span></span><i class="corner len1"></i><i class="corner len2"></i></section>' +
    '<div class="desk-grid"><section><div class="section-head"><h2>证物工作台</h2><span class="eng-label">EVIDENCE DESK</span>' +
    button(
      'workOpen',
      benchKeys(Math.min(nextAct(), 3)).find((id) => !boardState(id).done) || 'A1',
      'next-link desk-work-link',
      '复原室'
    ) +
    button('view', 'archive', 'next-link', '查看全部 ' + icon('upRight')) +
    '</div><div class="cards desk-cards">' +
    front.map(evidenceCard).join('') +
    '</div></section>' +
    timeline() +
    '</div>'
  );
}
function archiveMatches() {
  const terms = search.trim().split(/\s+/u).map(catalogueTerm).filter(Boolean);
  return available().filter(
    (x) =>
      (filter === '全部' || (filter === '已标记' ? state.pins.includes(x.id) : x.type === filter)) &&
      (!catalogueSeries || recordSeries(x) === catalogueSeries) &&
      terms.every(q => catalogueTerm([x.title, x.short, x.type, 'EV-' + x.id, recordNumber(x),
        x.accession, x.lead, recordSeries(x)].join(' ')).includes(q))
  );
}
function renderArchiveCards() {
  const list = archiveMatches(),
    grid = byId('archiveResults');
  if (!grid) return;
  grid.innerHTML = list.length ? '<ol class="register-list">' + list.map(catalogueRecord).join('') + '</ol>' :
    '<p class="quiet-box">没有符合条件的证物。可更换档号、题名或系列。</p>';
  byId('archiveCount').textContent = '检得 ' + list.length + ' 件';
  byId('catalogReset').hidden = !search && !catalogueSeries && filter === '全部';
}
function archivePage() {
  const series = [...new Set(available().map(recordSeries))];
  return (
    crumb('证物档案') +
    '<section class="catalogue"><header class="catalog-heading"><span>芦岬港地方声像室</span><h1>证物档案</h1>' +
    '<p>卷 017 <i>／</i> 白礁岸台来铃复核卷</p></header>' +
    '<form id="archiveLookupForm" role="search" aria-label="馆藏检索"><label class="catalog-field" for="search"><span>题名或档号</span>' +
    '<input id="search" name="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="如：值班簿、港声·017·02" value="' +
    escapeHTML(search) + '"></label><label class="catalog-field" for="catalogSeries"><span>档案系列</span><select id="catalogSeries">' +
    '<option value="">全部系列</option>' + series.map(s => '<option' + (s === catalogueSeries ? ' selected' : '') + '>' + s + '</option>').join('') +
    '</select></label><button type="submit" class="catalog-submit">' + icon('search') + '检索</button></form>' +
    '<div class="catalog-limits"><div class="filters" aria-label="证物类型">' +
    ['全部', '录音', '文书', '影像', '物证', '已标记']
      .map((f) => button('filter', f, 'filter', f, 'aria-pressed="' + (filter === f) + '"'))
      .join('') +
    '</div><button type="button" id="catalogReset" data-action="catalogReset" hidden>重置条件</button></div>' +
    '<div class="register-caption" tabindex="-1" id="registerCaption"><h2>卷内目录</h2><span id="archiveCount" role="status"></span></div>' +
    '<div class="register-columns" aria-hidden="true"><span>馆藏档号</span><span>题名与著录</span><span>所属系列</span><span>调阅状态</span></div>' +
    '<div id="archiveResults"></div></section>'
  );
}
function notesPage() {
  const marked = state.pins.map(getItem).filter(Boolean);
  const findings = chapters
    .slice(0, state.stage)
    .map((c, i) => '<div class="finding"><b>' + two(i + 1) + '</b>' + c.finding + '</div>')
    .join('');
  const signed = endings.filter((e) => state.endings.includes(e.id));
  return (
    crumb('调查手记') +
    '<div class="page-heading"><span class="eng-label">CASE 017 / FIELD NOTES</span><h1>调查手记</h1><p>记下你的猜测。每次通过复核，查实的结论会自动夹进手记。</p></div>' +
    activeReport() +
    hiddenJournal() +
    '<div class="notes-grid"><section class="surface"><h2>我的笔记</h2><label class="sr-only" for="notesInput">我的调查笔记</label><textarea id="notesInput" class="notes-area" placeholder="例如，那通电话为什么还挂着旧号牌？">' +
    escapeHTML(state.notes) +
    '</textarea><div class="notes-meta"><span id="noteStatus">' +
    (canSave ? '保存在此浏览器' : '仅保留在当前会话') +
    '</span><span id="noteCount">' +
    caseNoteCount(state.notes) +
    '</span></div><h2 class="notes-foot">标记的证物</h2>' +
    (marked.length
      ? '<div class="compact-items">' +
        marked
          .map((x) => button('evidence', x.id, '', icon('bookmark') + 'EV–' + x.id + '　' + x.title))
          .join('') +
        '</div>'
      : '<p class="empty-text">翻开证物，点「标记证物」即可夹进这里。</p>') +
    '</section>' +
    '<section class="surface"><h2>已证实的发现</h2>' +
    (findings || '<p class="empty-text">第一条发现等着你从值班簿里找出来。</p>') +
    '<h2 class="notes-foot">结案回执</h2>' +
    (signed.length
      ? '<div class="compact-items">' +
        signed.map((e) => button('ending', e.id, '', icon('mail') + e.index + '　' + e.title)).join('') +
        '</div>'
      : '<p class="empty-text">四次复核完成后，可以决定这份记录的归处。</p>') +
    '</section></div>'
  );
}
function refreshHeader() {
  document.querySelectorAll('.main-nav button').forEach((b) => {
    if (b.dataset.value === view) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  refreshMixer();
  document.documentElement.classList.toggle('no-motion', state.reduce);
  drawIcons(document.querySelector('.masthead'));
}
function renderMain() {
  $main.innerHTML =
    view === 'archive'
      ? archivePage()
      : view === 'notes'
        ? notesPage() + webNotesShelf() + expandedNotes()
        : view === 'field'
          ? fullMapPage()
          : deskPage();
  if (view === 'archive') renderArchiveCards();
  if (view === 'field') {
    fillFieldIndex();
    drawHarbour($main);
  }
  refreshHeader();
  drawIcons($main);
  scoreDesk.sync();
}
function changeView(to, writeAddress = true) {
  if (!['desk', 'archive', 'notes', 'field'].includes(to)) return;
  if (writeAddress && location.hash !== '#/' + to) writeGameAddress('#/' + to, 'pushState', null);
  view = to;
  if (view === 'field') mapAct = Math.min(nextAct(), 3);
  renderMain();
  window.scrollTo(0, 0);
  $main.focus({ preventScroll: true });
}
const current = () => modalPath[modalPath.length - 1];
function openModal(entry, nested = false) {
  if (!$dialog.open) returnFocus = document.activeElement;
  if (current()) {
    current().scroll = $dialog.scrollTop;
    current().focusValue = document.activeElement?.dataset?.value;
  }
  if (!nested) modalPath = [];
  modalPath.push(entry);
  if (!$dialog.open) {
    $dialog.showModal();
    document.body.classList.add('has-modal');
  }
  renderModal();
}
function backModal() {
  if (current()?.type === 'web') { rememberWebScroll(); persist(); }
  if (modalPath.length <= 1) {
    closeModal();
    return;
  }
  modalPath.pop();
  renderModal(true);
}
function closeModal(restoreAddress = true) {
  if (current()?.type === 'web') { rememberWebScroll(); persist(); }
  const wasCatalogueRecord = modalPath[0]?.catalogue;
  detachVoice();
  player.stop();
  modalPath = [];
  if ($dialog.open) $dialog.close();
  document.body.classList.remove('has-modal');
  const target = returnFocus?.dataset,
    sel = target?.action
      ? '[data-action="' +
        CSS.escape(target.action) +
        '"]' +
        (target.value !== undefined ? '[data-value="' + CSS.escape(target.value) + '"]' : '')
      : null;
  renderMain();
  const focus = returnFocus?.isConnected ? returnFocus : sel ? document.querySelector(sel) : null;
  if (focus) focus.focus({ preventScroll: true });
  else $main.focus({ preventScroll: true });
  returnFocus = null;
  if (restoreAddress && wasCatalogueRecord) leaveCatalogueRecord();
}
function shell(title, kicker, body, head = 'CASE FILE / 017', extra = '') {
  const back = modalPath.length > 1;
  return (
    '<div class="dialog-top">' +
    (back
      ? button('back', null, 'dialog-back', icon('back') + '返回上一页')
      : '<span class="dialog-label">' + icon('folder') + head + '</span>') +
    '<div class="dialog-tools">' + (current()?.type === 'web' ? '' : button('web',null,'web-tool',icon('globe'), 'aria-label="上网查线索" title="上网查线索"')) +
    '<button type="button" class="notebook-tool" data-open-notebook aria-haspopup="dialog" aria-controls="fieldNotebook" aria-keyshortcuts="Alt+N" title="打开记录本（Alt+N）">' +
    icon('pencil') + '记录本</button>' +
    (current()?.type === 'settings' ? '' : mixerPopover()) +
    button('close', null, 'icon-button', icon('close'), 'aria-label="关闭窗口"') +
    '</div>' +
    '</div>' +
    extra +
    '<div class="dialog-inner"><div class="modal-kicker"><i></i>' +
    kicker +
    '</div><h2 id="dialogTitle" tabindex="-1">' +
    title +
    '</h2>' +
    body +
    '</div>'
  );
}
function fileLinks(ids) {
  return (
    '<div class="file-links" aria-label="本次复核的证物">' +
    ids
      .map((id) => {
        const x = getItem(id);
        return button('evidence', id, '', icon(x.icon) + '<b>' + id + '</b>' + x.title);
      })
      .join('') +
    '</div>'
  );
}
function markStarted() {
  if (!state.started) {
    state.started = true;
    persist();
  }
}
function openEvidence(id, nested = false, play = false, catalogue = false) {
  const x = getItem(id);
  if (!x || x.chapter > state.stage) return;
  markStarted();
  if (!state.seen.includes(id)) {
    state.seen.push(id);
    persist();
  }
  openModal({ type: 'evidence', id, flip: false, track: 'mix', catalogue }, nested);
  if (play) player.play();
}
function ledger() {
  return '<article class="paper"><h3>芦岬港岸台 · 夜班登记</h3><table class="ledger-table"><thead><tr><th>壁钟</th><th>摘录</th></tr></thead><tbody><tr><td>01:50</td><td>西堤涨水。岸灯常明，候潮船停开。</td></tr><tr><td>02:24</td><td>白礁号来铃，接入九号机留带。听见女声。</td></tr><tr><td>02:39</td><td>卫生所借担架一副，未还。</td></tr></tbody></table><p class="signature">11月16日补抄。上列均依室内壁钟，尚未校时。</p></article><p class="footnote" style="margin-top:10px">卷首索引另注「周芹守台，女童在白礁候援」。依据一栏写着「合轨抄件、女童口述」。</p>';
}
function nightPrint() {
  return (
    '<details class="night-print"><summary>' +
    icon('photo') +
    '检视附片 · 石坡上的人影</summary><figure class="night-frame"><img src="' +
    media('stairs.webp') +
    '" alt="西堤雨夜的石阶上，两个重叠的身影靠在一起。"></figure><label class="exposure">暗房曝光 <input data-exposure aria-label="调整石坡附片曝光" type="range" min="0" max="100" value="14"><span data-exposure-value>14%</span></label><p class="print-read" role="status">石阶上的轮廓黏成一团。可以提高曝光，看看阴影里还有什么。</p></details>'
  );
}
function evidenceContent(x, e) {
  switch (x.kind) {
    case 'tape':
      return deckHTML('mix');
    case 'ledger':
      return ledger();
    case 'photo':
      return (
        (e.flip
          ? '<article class="paper flip-body"><h3>相纸背题 · 11 月 15 日晚</h3><p>「报时台念二十二点十一分，抬头看，墙上已经二十二点十八分。夜里照旧记，等我明早来修。」</p><p class="signature">修钟的老顾 · 留给接夜班的人</p></article>'
          : '<figure class="photo-figure"><img src="' +
            media('clockprint.webp') +
            '" alt="旧岸台正面留影，墙上挂钟的短针已经过十，桌边空着一把椅子。"><figcaption>同一晚交班前拍摄 · 相纸背面有铅笔题记</figcaption></figure>') +
        '<div class="action-row">' +
        button('flip', null, 'sub-btn', icon('flip') + (e.flip ? '翻回正面' : '翻看相纸背面')) +
        '</div>'
      );
    case 'workorder':
      return '<article class="paper"><h3>电务割接工票　No. 064</h3><p>十一月四日，白礁灯塔改为自动点灯。塔内电话拆回。机房旧号牌暂不更换，原铜对转作岸线。</p><p>施工识别记号：<b>同一根套管上，两道白环</b>。线尾以配线室当日拓样为准。</p><p>附记：改接终端的送话簧受潮。可受话、可按回铃键，换件待料。</p><p class="signature"><span class="stamp">已割接</span>　芦岬港线路班</p></article>';
    case 'panel':
      return (
        '<article class="paper"><h3>检修拓样 · 三对岸线</h3><table class="ledger-table"><thead><tr><th>端子</th><th>套管拓记</th><th>线尾去处</th></tr></thead><tbody><tr><td>甲排 04</td><td>一道白环　Ⅰ</td><td>东闸巡房</td></tr><tr><td>乙排 06</td><td>两道白环　Ⅱ</td><td>西堤候潮室</td></tr><tr><td>丙排 02</td><td>菱形压痕　◇</td><td>北仓票房</td></tr></tbody></table><p class="signature">11 月 4 日割接后留样 · 用炭笔复拓</p></article>' +
        (state.stage >= 2 ? nightPrint() : '')
      );
    case 'calibrate':
      return '<article class="paper"><h3>九号机 · 双磁头校验卡</h3><p><b>左轨 L</b>　接总机室自己的送话筒。试机时，对着桌上话筒报一遍值班号。</p><p><b>右轨 R</b>　接远端回线。请线尾按动回铃键，录下铜片触铃的短声。</p><p>两轨同时走带。单声道抄件把左右压在一起，抄字时须回母带辨向。</p><p class="signature">机务科 · 1998 年度校验</p></article>';
    case 'split':
      return deckHTML(e.track || 'mix', true);
    case 'tickets':
      return (
        '<div class="paper-stack">' +
        ['report', 'chair', 'scarf']
          .map((id) => {
            const s = slips[id];
            return (
              '<article class="ticket-slip"><b>' +
              s.name +
              '</b><small>NO. ' +
              s.serial +
              '</small><p>' +
              s.text +
              '</p></article>'
            );
          })
          .join('') +
        '</div>'
      );
    case 'letter':
      return (
        deckHTML('witness') +
        '<article class="paper" style="margin-top:12px"><h3>复核授权 · 许小满</h3><p>旧带请留底。我同意公开自己的名字，也同意馆里只刊载经过。如果需要第二个人的笔迹，周阿姨的回邮地址附在内封。</p><p class="signature">许小满　2016 年 11 月 16 日</p></article>'
      );
    default:
      return '';
  }
}
function evidencePage(e) {
  const x = getItem(e.id),
    pinned = state.pins.includes(x.id),
    nested = modalPath.length > 1;
  const taskLabel = state.stage === 4 ? '前往结案' : '回到当前复核';
  return shell(
    x.title,
    'EV–' + x.id + '　/　' + x.label,
    '<dl class="record-description"><div><dt>馆藏档号</dt><dd>' + recordNumber(x) +
      '</dd></div><div><dt>所属系列</dt><dd>' + recordSeries(x) +
      '</dd></div><div><dt>原件著录</dt><dd>' + x.accession + '</dd></div></dl><p class="lede">' +
      x.lead +
      '</p>' +
      evidenceContent(x, e) +
      '<div class="modal-foot">' +
      button(
        'pin',
        x.id,
        'line-btn ' + (pinned ? 'active' : ''),
        icon('bookmark') + (pinned ? '已标记证物' : '标记证物'),
        'aria-pressed="' + pinned + '"'
      ) +
      (e.catalogue ? button('catalogueBack', null, 'sub-btn', '返回卷内目录') : nested
        ? button('back', null, 'sub-btn', '返回复核 ' + icon('arrow'))
        : button('start', null, 'sub-btn', taskLabel + ' ' + icon('arrow'))) +
      '</div>',
    'EVIDENCE / ' + x.id
  );
}
const terminals = [
  ['a', '甲排 04'],
  ['b', '乙排 06'],
  ['c', '丙排 02']
];
const endpoints = [
  ['north', '北仓票房'],
  ['east', '东闸巡房'],
  ['west', '西堤候潮室']
];
const rooms = [
  ['west', '西堤候潮室'],
  ['desk', '岸台总机室']
];
function chooser(n, field, options, port = false) {
  const value = state.drafts[n][field];
  return (
    '<div class="' +
    (port ? 'ports' : 'choices') +
    '">' +
    options
      .map(([id, name]) =>
        button(
          'pick',
          id,
          (port ? 'port' : 'choice') + (value === id ? ' on' : ''),
          (port ? '<i aria-hidden="true"></i>' : '') + name,
          'data-field="' + field + '" aria-pressed="' + (value === id) + '"'
        )
      )
      .join('') +
    '</div>'
  );
}
function ordered() {
  const ids = state.drafts[3].order || [];
  return Array.isArray(ids)
    ? [...new Set(ids.filter((id) => Object.hasOwn(slips, id)))].slice(0, 3)
    : [];
}
function orderPanel() {
  const order = ordered();
  return (
    '<div class="order-slots" aria-label="当前排列">' +
    [0, 1, 2]
      .map((i) => {
        const id = order[i];
        return button(
          'removeSlip',
          i,
          id ? 'filled' : '',
          '<small>' + two(i + 1) + '</small><strong>' + (id ? slips[id].name : '待放入') + '</strong>',
          id ? 'aria-label="取下第 ' + (i + 1) + ' 张，' + slips[id].name + '"' : 'disabled'
        );
      })
      .join('') +
    '</div><div class="order-pool">' +
    ['scarf', 'report', 'chair']
      .map((id) =>
        button(
          'addSlip',
          id,
          'slip-choice',
          '<b>' + slips[id].name + '</b><small>' + slips[id].serial + '</small>',
          order.includes(id) ? 'disabled' : ''
        )
      )
      .join('') +
    '</div><p class="footnote" style="margin-top:7px">依次点选船票。点已放入的票可以取下。</p>'
  );
}
function puzzle(n, e) {
  const d = state.drafts[n],
    q = '<h3 class="puzzle-question">' + chapters[n].question + '</h3>';
  if (n === 0)
    return (
      q +
      '<form id="clockForm" class="form-line"><label class="sr-only" for="timeAnswer">来电标准时间，小时与分钟</label><input id="timeAnswer" inputmode="numeric" autocomplete="off" placeholder="HH:MM" maxlength="12" class="time-input" value="' +
      escapeHTML(typeof d.time === 'string' ? d.time : '') +
      '"><button class="gold-btn" type="submit">核对时间 ' +
      icon('arrow') +
      '</button></form>'
    );
  if (n === 1)
    return (
      q +
      '<div class="console-row"><h4>选择端子</h4>' +
      chooser(n, 'jack', terminals, true) +
      '</div><div class="console-row"><h4>选择线尾</h4>' +
      chooser(n, 'end', endpoints) +
      '</div><div class="route-display">' +
      icon('jack') +
      ' 白礁旧号 <span>→</span> <b>' +
      (terminals.find((x) => x[0] === d.jack)?.[1] || '待接') +
      '</b> <span>→</span> <b>' +
      (endpoints.find((x) => x[0] === d.end)?.[1] || '待接') +
      '</b></div>'
    );
  if (n === 2)
    return (
      q +
      deckHTML(e.track || 'mix', true) +
      '<div class="console-row"><h4>「灯别关」的人声从哪里发出？</h4>' +
      chooser(n, 'voice', rooms) +
      '</div><div class="console-row"><h4>三下金属回铃从哪里发出？</h4>' +
      chooser(n, 'ring', rooms) +
      '</div>'
    );
  const people = [
    ['zhou', '周芹'],
    ['xu', '许小满'],
    ['father', '小满的父亲']
  ];
  return (
    q +
    orderPanel() +
    '<div class="console-row"><h4>留在岸台守灯的是谁？</h4>' +
    chooser(n, 'keeper', people) +
    '</div><div class="console-row"><h4>走下西堤接人的是谁？</h4>' +
    chooser(n, 'rescuer', people) +
    '</div>'
  );
}
function chapterPage(e) {
  const n = e.n,
    c = chapters[n],
    level = state.hints[n];
  const feedback =
    '<p id="feedback" class="feedback" role="status">' + escapeHTML(e.feedback || '') + '</p>';
  return shell(
    c.title,
    'CHAPTER ' + two(n + 1) + ' / 04　·　' + c.kicker,
    '<p class="lede">' +
      c.intro +
      '</p>' +
      fileLinks(c.items) +
      '<section class="puzzle-box" id="puzzle">' +
      puzzle(n, e) +
      feedback +
      '</section>' +
      (level
        ? '<div class="hint-pane"><small>提示 ' + level + ' / 3</small>' + c.hints[level - 1] + '</div>'
        : '') +
      '<div class="modal-foot">' +
      button(
        'hint',
        n,
        'text-btn',
        icon('light') + (level === 3 ? '提示已全部展开' : '查看提示 ' + (level ? level + ' / 3' : '')),
        level === 3 ? 'disabled' : ''
      ) +
      (n === 0
        ? '<span class="footnote">可随时翻阅上方证物</span>'
        : button(
            'verify',
            n,
            'gold-btn',
            ['', '接通线路', '核对声源', '夹入案卷'][n] + ' ' + icon('arrow')
          )) +
      '</div>',
    'INVESTIGATION / ' + two(n + 1)
  );
}
function openChapter(n, nested = false) {
  if (!Number.isInteger(n) || n < 0 || n > 3 || n > state.stage) return;
  markStarted();
  if (!readyForCore(n)) {
    openModal({ type: 'atlas', n }, nested);
    return;
  }
  openModal(
    n < state.stage ? { type: 'result', n } : { type: 'chapter', n, track: 'mix', feedback: '' },
    nested
  );
}
function startCase() {
  markStarted();
  if (!state.introSeen && state.stage === 0) {
    openModal({ type: 'prologue', heard: false });
    return;
  }
  const next = nextAct();
  if (next < 4) {
    openChapter(next);
    return;
  }
  if (state.ending) openModal({ type: 'ending', id: state.ending });
  else openModal({ type: 'disposition' });
}
function prologuePage(e) {
  const scene =
    '<div class="opening-frame"><img src="' +
    media('switchboard.webp') +
    '" alt="旧交换台上的空插孔与回铃指示灯"><div><small>原始索引　1998.11.16</small><b>02:24</b><span><i></i> 白礁专线　来铃</span></div></div>';
  const opening =
    '<p class="reveal-text">闭馆后，收发室送来一只裹得严严实实的铁盒。盒里是一盘带子。你用指甲撬开盖沿，锈屑掉在桌上，细得像晒过的盐。</p><p class="prose-block">盒签写着「白礁来电」。可白礁灯塔的电话，十二天前就已经拆走了。寄件人只夹了一句话：「听到第三下，再写名字。」</p>';
  const follow =
    '<p class="reveal-text">「灯别关。她还在下面。」</p><p class="prose-block">前两声挨得很近。你以为带子已经走空，第三声才从耳机里轻轻碰了一下。磁带转到尽头，桌上的台灯还亮着。</p>' +
    deckHTML('mix') +
    '<div class="modal-foot"><span class="footnote">把来历、时间和声音分开查。</span>' +
    button('enterCase', null, 'gold-btn', '打开第一幕 ' + icon('arrow')) +
    '</div>';
  return shell(
    e.heard ? '第三下' : '闭馆后的铁盒',
    '序幕　/　2016 年 11 月 16 日',
    scene +
      (e.heard
        ? follow
        : opening +
          '<div class="modal-foot">' +
          button('hearOpening', 'silent', 'sub-btn', '静音读听写') +
          button('hearOpening', 'sound', 'gold-btn', icon('music') + '有声进入') +
          '</div>'),
    'CASE 017 / PROLOGUE'
  );
}
function resultPage(n) {
  const c = chapters[n];
  return shell(
    c.resultTitle,
    '已核实　/　' + two(n + 1) + '　' + c.kicker,
    '<p class="reveal-text">' +
      c.result +
      '</p>' +
      (n === 1 ? nightPrint() : '') +
      '<div class="hint-pane"><small>已记入调查手记</small>' +
      c.finding +
      '</div>' +
      '<div class="modal-foot">' +
      button('close', null, 'text-btn', icon('desk') + '回调查台') +
      (n < 3
        ? button('chapter', n + 1, 'gold-btn', '打开下一章 ' + icon('arrow'))
        : button('disposition', null, 'gold-btn', '填写结案卷 ' + icon('arrow'))) +
      '</div>',
    'VERIFIED / ' + two(n + 1)
  );
}
function dispositionPage() {
  return shell(
    '这卷带子，该交给谁？',
    '结案签发　/　卷宗 017',
    '<p class="lede">许小满随信寄来了姓名授权，也留下周芹的地址。你已经核实当夜的经过。现在决定，下一位读到这份记录的人，会看到什么。</p>' +
      '<div class="end-options">' +
      endings
        .map((e) =>
          button(
            'sign',
            e.id,
            'end-option',
            icon(e.icon) +
              '<span><b>' +
              e.action +
              '</b><small>' +
              e.detail +
              '</small></span><em>' +
              (state.endings.includes(e.id) ? '✓' : '→') +
              '</em>'
          )
        )
        .join('') +
      '</div><p class="footnote">签发后可保留调查进度，回看其他归档选择。</p>'
  );
}
function endingPage(id) {
  const e = endings.find((x) => x.id === id);
  return shell(
    e.title,
    '结案回执 ' + e.index + '　/　雾港回铃',
    '<div class="ending-prose">' +
      e.paras.map((p) => '<p>' + p + '</p>').join('') +
      '</div>' +
      '<div class="hint-pane"><small>馆藏状态</small>' +
      e.post +
      '</div>' +
      secretAfterword() +
      activeReport() +
      '<div class="modal-foot">' +
      button('disposition', null, 'sub-btn', icon('flip') + '重选归档方式') +
      button('close', null, 'gold-btn', '收起案卷 ' + icon('check')) +
      '</div>',
    'CASE CLOSED / ' + e.index,
    '<div class="ending-art" aria-hidden="true"></div>'
  );
}
function settingsPage() {
  return shell(
    '值班室设置',
    'PREFERENCES　/　设备与存档',
    mixerControls() +
      '<div class="setting-line"><span><b>减少动态效果</b><small>关闭界面过渡。系统的减弱动态偏好也会生效。</small></span>' +
      button(
        'reduce',
        null,
        'line-btn',
        state.reduce ? '已开启' : '已关闭',
        'aria-pressed="' + state.reduce + '"'
      ) +
      '</div>' +
      '<div class="setting-line"><span><b>本机存档</b><small>' +
      (canSave
        ? '进度、标记与手记自动保存在当前浏览器。'
        : '此浏览器未允许持久存储，进度只在当前页面保留。') +
      '</small></span>' +
      button('resetPrompt', null, 'line-btn danger', '重新开卷') +
      '</div><div class="modal-foot">' +
      button('about', null, 'text-btn', icon('book') + '作品与操作说明') +
      button('close', null, 'sub-btn', '返回游戏') +
      '</div>'
  );
}
function aboutPage() {
  return shell(
    '关于这份卷宗',
    'COLOPHON　/　潮痕档案馆',
    '<div class="prose-block"><h3>雾港回铃</h3><p>一款发生在虚构海港的长篇档案推理游戏。故事、对白、原物和谜题均为本作创作。灯塔和物证画面用 ImageGen 为本案生成，声景与回铃单独合成，角色对白与档案听读采用普通话合成配音。四幕、夹页与结案各有独立创作的配乐，纸张、滑轨与印章也有自己的声音。</p><h3>怎样调查</h3><p>四幕各有四处走访。每站有一件可以亲手复原的实物。四幕依次追索退件条、重建窗口视角、走进证人后屋、在旧邮所找回退件。最后一幕带着回执当面质证。每一幕都有一条网上线索要查。点「上网」翻旧报、读街坊回帖，或带着回执去查件。旁证卷留给想继续问、继续查的人。</p><h3>游玩与存档</h3><p>按初次独立调查设计，完整静音主线预留两至三小时。实际用时随阅读习惯、尝试次数和提示用量变化。声音线索都配有听写、波形或纸面刻度。手记记录实际调查操作之间的有效时间。配乐与海浪可以伴随解谜，点播证物和档案朗读会暂时停计。可随时离开，回来继续手里的那一步。</p><p>支持触屏与键盘。Tab 移动焦点，Enter 或空格操作按钮，Esc 返回。清除浏览器数据会清除本机存档。</p></div>'
  );
}
function renderModal(restorePosition = false) {
  const e = current();
  if (!e) return;
  detachVoice();
  $dialog.classList.toggle('web-wide', e.type === 'web');
  $dialog.classList.toggle(
    'field-wide',
    ['atlas', 'field', 'cross', 'voices', 'work', 'hearing', 'night'].includes(e.type)
  );
  let html = '';
  switch (e.type) {
    case 'web':
      html = browserPage(e);
      break;
    case 'prologue':
      html = prologuePage(e);
      break;
    case 'atlas':
      html = atlasPage(e.n);
      break;
    case 'field':
      html = fieldPage(e);
      break;
    case 'work':
      html = workPage(e);
      break;
    case 'night':
      html = nightPage(e.n);
      break;
    case 'secretPage':
      html = secretPage(e.n);
      break;
    case 'hearing':
      html = hearingPage(e.n);
      break;
    case 'cross':
      html = crossPage(e);
      break;
    case 'voices':
      html = voicePage(e);
      break;
    case 'chapter':
      html = chapterPage(e);
      break;
    case 'result':
      html = resultPage(e.n);
      break;
    case 'evidence':
      html = evidencePage(e);
      break;
    case 'disposition':
      html = dispositionPage();
      break;
    case 'ending':
      html = endingPage(e.id);
      break;
    case 'settings':
      html = settingsPage();
      break;
    case 'about':
      html = aboutPage();
      break;
    case 'reset':
      html = shell(
        '重新打开一份空白卷宗？',
        '本机存档　/　重新开卷',
        '<p class="lede">这会清除本案在当前浏览器里的章节进度、证物标记、调查笔记和结案回执。声音与显示设置会保留。</p><div class="modal-foot">' +
          button('back', null, 'sub-btn', '保留现有存档') +
          button('reset', null, 'line-btn danger', '清除并重新开卷') +
          '</div>'
      );
      break;
  }
  $body.innerHTML = html;
  if (e.type === 'web') refreshNet();
  if (e.type === 'work') mountWork();
  if (e.type === 'night') mountNight();
  drawIcons($body);
  drawHarbour($body);
  player.mount();
  bindVoice();
  scoreDesk.sync();
  $dialog.scrollTop = restorePosition ? e.scroll || 0 : 0;
  const prev =
    restorePosition && e.focusValue !== undefined
      ? $body.querySelector('[data-value="' + CSS.escape(e.focusValue) + '"]')
      : null;
  (prev || byId('dialogTitle'))?.focus({ preventScroll: true });
}
function updatePuzzlePanel(focusTo) {
  const e = current(),
    n = e.n,
    region = byId('puzzle');
  if (!region) return;
  if (n === 2) {
    region.querySelectorAll('[data-field]').forEach((b) => {
      const on = state.drafts[n][b.dataset.field] === b.dataset.value;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    byId('feedback').textContent = e.feedback || '';
    return;
  }
  region.innerHTML =
    puzzle(n, e) +
    '<p id="feedback" class="feedback" role="status">' +
    escapeHTML(e.feedback || '') +
    '</p>';
  drawIcons(region);
  if (focusTo) region.querySelector(focusTo)?.focus({ preventScroll: true });
}
function invalid(msg) {
  const e = current();
  if (!e || e.type !== 'chapter') return;
  e.feedback = msg;
  byId('feedback').textContent = msg;
}
function minutesFrom(input) {
  const s = String(input || '')
    .normalize('NFKC')
    .trim();
  let m = /^(\d{1,2})\s*[:：点时]\s*(\d{1,2})\s*分?$/.exec(s);
  if (!m) m = /^(\d{1,2})(\d{2})$/.exec(s);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}
function verify(n) {
  const e = current();
  if (e?.type !== 'chapter' || e.n !== n || n !== state.stage || !readyForCore(n)) return;
  const d = state.drafts[n];
  if (n === 0) {
    const t = minutesFrom(d.time);
    if (t === null) return invalid('请填入小时和分钟，例如 01:05，也可以连续输入四位数字。');
    if (t !== 137)
      return invalid(
        t === 144
          ? '这是值班簿上的壁钟读数。还需要用相纸背面的题记校时。'
          : t === 151
            ? '校时的方向反了。看一眼两个读数里，哪一只钟走在前面。'
            : '这个时刻和两份原件还对不上。可以把登记时间和相纸背题并排记下来。'
      );
  } else if (n === 1) {
    if (!d.jack || !d.end) return invalid('请分别选一个端子和一处线尾，再试着接通。');
    if (d.jack !== 'b' || d.end !== 'west')
      return invalid(
        d.jack !== 'b'
          ? '这只端子的套管，与割接工票上的记号不同。'
          : '端子找对了，线尾与拓样的最后一列对不上。'
      );
  } else if (n === 2) {
    if (!d.voice || !d.ring) return invalid('给人声和回铃各选一处来向。');
    if (d.voice !== 'desk' || d.ring !== 'west')
      return invalid(
        d.voice === d.ring
          ? '两只磁头各接一边。分别独听左、右轨，或展开各轨的听写。'
          : '方向倒置了。校验卡标有总机话筒接在哪一轨。'
      );
  } else {
    const o = ordered();
    if (o.length !== 3) return invalid('还没有放满三张票。可以先翻看每一张的背面。');
    if (o.join() !== 'chair,scarf,report')
      return invalid(
        o[0] !== 'chair'
          ? '先有一个约定，后来才等到回铃。票号无法给这三张废票排序。'
          : '开头已经接上。留意水退时，父亲已经在哪里。'
      );
    if (!d.keeper || !d.rescuer)
      return invalid('三张票已按时间夹好。再把岸台和西堤上的两个人各自认出来。');
    if (d.keeper !== 'xu' || d.rescuer !== 'zhou')
      return invalid('许小满在口信里承认自己当年把位置说反了。请按票背记下的行为核对名字。');
  }
  state.stage = n + 1;
  persist();
  openModal({ type: 'result', n });
  announce('复核通过。' + chapters[n].finding);
}
function toggleAmbient() {
  state.ambient = !state.ambient;
  if (state.ambient && !shore.start()) {
    state.ambient = false;
    toast('当前浏览器未提供环境音播放接口。');
  }
  if (!state.ambient) shore.stop();
  persist();
  refreshHeader();
}
function togglePin(id, b) {
  const old = state.pins.indexOf(id);
  if (old < 0) state.pins.push(id);
  else state.pins.splice(old, 1);
  persist();
  const on = old < 0;
  b.classList.toggle('active', on);
  b.setAttribute('aria-pressed', String(on));
  b.innerHTML = icon('bookmark') + (on ? '已标记证物' : '标记证物');
  drawIcons(b);
  announce(on ? '证物已夹进调查手记。' : '已移除证物标记。');
}
document.addEventListener('click', (evt) => {
  const b = evt.target.closest?.('[data-action]');
  if (!b || b.disabled) return;
  const { action, value: v } = b.dataset,
    e = current();
  if (action === 'catalogRecord') {
    if (evt.metaKey || evt.ctrlKey || evt.shiftKey || evt.altKey || evt.button > 0) return;
    evt.preventDefault();
    openCatalogueRecord(v, b);
    return;
  }
  if (nightAction(action, v) || workAction(action, v) || fieldActions(action, v, b)) return;
  switch (action) {
    case 'web':
      openHarbourBrowser(Number.isInteger(e?.n) ? e.n : Math.min(state.stage, 3));
      break;
    case 'webLead':
      openHarbourBrowser(Number(v), true);
      break;
    case 'hearOpening':
      if (e?.type === 'prologue') {
        e.heard = true;
        openingSound(v === 'sound');
        renderModal();
        if (v === 'sound') player.play();
        else {
          const t = $body.querySelector('.transcript');
          if (t) t.open = true;
        }
      }
      break;
    case 'enterCase':
      if (e?.type === 'prologue') {
        state.introSeen = true;
        persist();
        openChapter(0);
      }
      break;
    case 'view':
      changeView(v);
      break;
    case 'start':
      startCase();
      break;
    case 'chapter':
      openChapter(Number(v));
      break;
    case 'evidence':
      openEvidence(v, !!e);
      break;
    case 'listen':
      openEvidence(v, false, true);
      break;
    case 'back':
      backModal();
      break;
    case 'close':
    case 'catalogueBack':
      closeModal();
      break;
    case 'filter':
      filter = v;
      b.parentElement
        .querySelectorAll('button')
        .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.value === filter)));
      renderArchiveCards();
      break;
    case 'catalogReset':
      filter = '全部';
      search = '';
      catalogueSeries = '';
      renderMain();
      byId('search').focus();
      break;
    case 'flip':
      if (e?.type === 'evidence') {
        e.flip = !e.flip;
        materialSound('paper');
        renderModal();
        $body.querySelector('[data-action="flip"]')?.focus({ preventScroll: true });
      }
      break;
    case 'pin':
      togglePin(v, b);
      break;
    case 'play':
      player.toggle();
      break;
    case 'track':
      if (e) {
        e.track = v;
        selectTrack(v);
      }
      break;
    case 'pick': {
      if (e?.type !== 'chapter') break;
      const field = b.dataset.field;
      state.drafts[e.n][field] = v;
      e.feedback = '';
      persist();
      updatePuzzlePanel('[data-field="' + field + '"][data-value="' + v + '"]');
      break;
    }
    case 'addSlip':
    case 'removeSlip': {
      if (e?.type !== 'chapter' || e.n !== 3) break;
      const order = ordered();
      let focusTo = '';
      if (action === 'addSlip' && Object.hasOwn(slips, v) && !order.includes(v) && order.length < 3) {
        order.push(v);
        focusTo = '[data-action="removeSlip"][data-value="' + (order.length - 1) + '"]';
      }
      if (action === 'removeSlip') {
        const removed = order.splice(Number(v), 1)[0];
        if (removed) focusTo = '[data-action="addSlip"][data-value="' + removed + '"]';
      }
      state.drafts[3].order = order;
      e.feedback = '';
      persist();
      updatePuzzlePanel(focusTo);
      break;
    }
    case 'verify':
      verify(Number(v));
      break;
    case 'hint':
      if (e?.type === 'chapter') {
        state.hints[e.n] = Math.min(3, state.hints[e.n] + 1);
        persist();
        e.scroll = $dialog.scrollTop;
        renderModal(true);
        byId('dialogBody').querySelector('.hint-pane')?.scrollIntoView({ block: 'nearest' });
        announce(chapters[e.n].hints[state.hints[e.n] - 1]);
      }
      break;
    case 'disposition':
      if (nextAct() === 4) openModal({ type: 'disposition' });
      break;
    case 'sign':
      if (nextAct() === 4 && endings.some((x) => x.id === v)) {
        state.ending = v;
        if (!state.endings.includes(v)) state.endings.push(v);
        persist();
        openModal({ type: 'ending', id: v });
      }
      break;
    case 'ending':
      if (state.endings.includes(v)) openModal({ type: 'ending', id: v });
      break;
    case 'settings':
      openModal({ type: 'settings' });
      break;
    case 'about':
      openModal({ type: 'about' }, !!e);
      break;
    case 'ambient':
      toggleAmbient();
      break;
    case 'music':
      toggleScore();
      break;
    case 'effects':
      toggleMaterial();
      break;
    case 'retryMusic':
      scoreDesk.failed = null;
      scoreDesk.unlock();
      scoreDesk.sync();
      break;
    case 'reduce':
      state.reduce = !state.reduce;
      persist();
      refreshHeader();
      renderModal();
      $body.querySelector('[data-action="reduce"]')?.focus({ preventScroll: true });
      break;
    case 'resetPrompt':
      openModal({ type: 'reset' }, true);
      break;
    case 'reset':
      if (e?.type === 'reset') {
        const keep = {
          ambient: state.ambient,
          music: state.music,
          musicVolume: state.musicVolume,
          effects: state.effects,
          reduce: state.reduce
        };
        state = Object.assign(fresh(), keep);
        persist(true);
        view = 'desk';
        filter = '全部';
        search = '';
        catalogueSeries = '';
        writeGameAddress('#/desk', 'replaceState', null);
        mapAct = 0;
        archiveFieldQuery = '';
        closeModal();
        toast('已重新开卷。');
      }
      break;
  }
});
document.addEventListener('input', (evt) => {
  const t = evt.target;
  fieldInput(t);
  if (t.id === 'search') {
    search = t.value;
    renderArchiveCards();
  }
  if (t.id === 'catalogSeries') {
    catalogueSeries = t.value;
    renderArchiveCards();
  }
  if (t.id === 'notesInput' || t.id === 'notebookText') writeCaseNotes(t);
  if (t.id === 'timeAnswer') {
    state.drafts[0].time = t.value;
    persist();
    if (current()) current().feedback = '';
    if (byId('feedback')) byId('feedback').textContent = '';
  }
  if (t.hasAttribute('data-seek')) player.seek(Number(t.value) / 1000);
  if (t.hasAttribute('data-exposure')) {
    const box = t.closest('.night-print'),
      v = Number(t.value);
    box.style.setProperty('--exposure', String(0.27 + v * 0.012));
    box.style.setProperty('--contrast', String(1.58 - v * 0.0058));
    box.querySelector('[data-exposure-value]').textContent = v + '%';
    box.querySelector('.print-read').textContent =
      v < 35
        ? '石阶上的轮廓黏成一团。可以提高曝光，看看阴影里还有什么。'
        : v < 68
          ? '较低的那级石阶上多出半截裤管，一只鞋从长雨衣的阴影里慢慢显出来。'
          : '暗部里有两个人。一个撑在高一级的石阶上，另一个把胳膊搭在她肩头。传闻里多出来的那张脸，属于被她扶着的人。';
  }
});
document.addEventListener('submit', (evt) => {
  if (evt.target.id === 'archiveLookupForm') {
    evt.preventDefault();
    renderArchiveCards();
    byId('registerCaption').focus();
    return;
  }
  if (evt.target.id === 'clockForm') {
    evt.preventDefault();
    verify(0);
  }
});
$dialog.addEventListener('cancel', (evt) => {
  evt.preventDefault();
  backModal();
});
$dialog.addEventListener('click', (evt) => {
  if (evt.target !== $dialog) return;
  const r = $dialog.getBoundingClientRect();
  if (evt.clientX < r.left || evt.clientX > r.right || evt.clientY < r.top || evt.clientY > r.bottom)
    closeModal();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    shore.stop();
    player.audio?.pause();
    activeVoice?.pause();
  } else if (state.ambient && shore.ctx) shore.start();
});
function resumeSavedAmbience(evt) {
  if (
    state.ambient &&
    !document.hidden &&
    !evt.target.closest?.('[data-action="ambient"],[data-action="hearOpening"][data-value="silent"]')
  )
    shore.start();
}
document.addEventListener('pointerdown', resumeSavedAmbience, { once: true });
document.addEventListener('keydown', resumeSavedAmbience, { once: true });
document.documentElement.style.setProperty('--headland', 'url("' + media('headland.webp') + '")');
persist();
renderMain();
if (location.hash) followGameAddress();
if (history.state?.tidemarkNotebook) openNotebook(null, true);
