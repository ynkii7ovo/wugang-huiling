function benchShelf(n) {
  const h = hearingState(n),
    count = benchCount(n);
  return (
    '<section class="bench-shelf"><div class="bench-heading"><div><small>RESTORATION ROOM</small><h3>原物复原室</h3></div><b>' +
    count +
    ' / 4</b></div><div class="bench-index">' +
    benchKeys(n)
      .map((id) => {
        const m = OBJECTS[id],
          b = boardState(id);
        return button(
          'workOpen',
          id,
          'bench-link',
          icon(m.icon) +
            '<span><b>' +
            m.title +
            '</b><small>' +
            dossier(id).place +
            ' · ' +
            m.tool +
            '</small></span><em>' +
            (b.done ? '✓' : '↗') +
            '</em>'
        );
      })
      .join('') +
    '</div>' +
    button(
      'nightOpen',
      n,
      'hearing-link',
      '<span><small>' +
        NIGHT_FILES[n].ticket +
        '</small><b>' +
        NIGHT_FILES[n].title +
        '</b></span><em>' +
        (nightState(n).done ? '已入卷' : '进入现场　→') +
        '</em>'
    ) +
    (n === 3
      ? button(
          'hearing',
          n,
          'hearing-link',
          '<span><small>结案前 · 当面质证</small><b>' +
            FINAL_HEARING.title +
            '</b></span><em>' +
            (count < 4 ? '待四张回执' : h.count + ' / 3　→') +
            '</em>',
          count < 4 ? 'disabled' : ''
        )
      : '') +
    '</section>'
  );
}
function workPage(e) {
  const id = e.id,
    m = OBJECTS[id],
    b = boardState(id);
  const exhibit =
    '<div class="bench-ticket"><span>' +
    id +
    '　／　' +
    m.tool +
    '</span><b>' +
    dossier(id).place +
    '</b></div>';
  const receipt = b.done
    ? '<div class="work-receipt"><small>复原回执 · ' + id + '</small><p>' + m.receipt + '</p></div>'
    : '';
  const notes =
    '<section class="exhibit-labels">' +
    m.tags.map(([t, p]) => '<div><h4>' + t + '</h4><p>' + p + '</p></div>').join('') +
    '</section>';
  return shell(
    m.title,
    '原物复原室　/　' + fieldNames[groupOf(dossier(id))],
    exhibit +
      '<p class="work-lead">' +
      m.lead +
      '</p>' +
      notes +
      receipt +
      '<div id="workPanel" class="work-panel"></div>' +
      workActionsFooter(id),
    'RESTORATION / ' + id
  );
}
function workActionsFooter(id) {
  return (
    '<div class="modal-foot work-foot">' +
    button('atlas', groupOf(dossier(id)), 'text-btn', icon('back') + ' 走访图') +
    button('fieldOpen', id, 'text-btn', '同站档案 ' + icon('arrow')) +
    '</div>'
  );
}
function workPanel(e) {
  const m = OBJECTS[e.id],
    b = boardState(e.id);
  if (b.done && !e.inspect)
    return (
      '<div class="work-row">' +
      button('inspectWork', e.id, 'sub-btn', '查看留存的实物状态') +
      nextBenchButton(e.id) +
      '</div>'
    );
  return (
    '<fieldset class="instrument" ' +
    (b.done ? 'disabled' : '') +
    '>' +
    workRenders[m.kind](m, b.draft) +
    '</fieldset>' +
    (e.message ? '<p class="work-message" role="status">' + e.message + '</p>' : '') +
    (b.hint
      ? '<details class="work-details" open><summary>修复员的铅笔批注　' +
        b.hint +
        ' / 3</summary>' +
        workList(m.hints.slice(0, b.hint)) +
        '</details>'
      : '') +
    '<div class="work-row work-submit">' +
    (b.done
      ? nextBenchButton(e.id)
      : button(
          'workHint',
          null,
          'text-btn',
          icon('light') + ' 读一条提示 ' + b.hint + '/3',
          b.hint >= 3 ? 'disabled' : ''
        ) + button('sealWork', null, 'gold-btn', '签发复原回执 ' + icon('check'))) +
    '</div>'
  );
}
function nextBenchButton(id) {
  const n = groupOf(dossier(id)),
    other = benchKeys(n).find((k) => !boardState(k).done);
  if (other)
    return button('workOpen', other, 'gold-btn', '前往' + OBJECTS[other].tool + ' ' + icon('arrow'));
  if (!nightState(n).done)
    return button('nightOpen', n, 'gold-btn', NIGHT_FILES[n].ticket + ' ' + icon('arrow'));
  return n === 3 && !hearingDone(n)
    ? button('hearing', n, 'gold-btn', '前往当面质证 ' + icon('arrow'))
    : button('core', n, 'gold-btn', '进入章末复核 ' + icon('arrow'));
}
function mountWork(keep = false) {
  const p = document.getElementById('workPanel'),
    e = current();
  if (!p || e?.type !== 'work') return;
  const el = document.activeElement,
    old = keep ? $dialog.scrollTop : 0;
  const signature =
    keep && p.contains(el)
      ? el.dataset.value !== undefined
        ? '[data-value="' + CSS.escape(el.dataset.value) + '"]'
        : el.dataset.workSelect
          ? '[data-work-select="' + CSS.escape(el.dataset.workSelect) + '"]'
          : el.hasAttribute('data-work-range')
            ? '[data-work-range]'
            : ''
      : '';
  const details = keep
    ? [...p.querySelectorAll('details')]
        .filter((x) => x.open)
        .map((x) => x.querySelector('summary')?.textContent)
    : [];
  p.innerHTML = workPanel(e);
  drawIcons(p);
  if (e.id === 'C2' && p.querySelector('.photo-mosaic'))
    p.querySelector('.photo-mosaic').style.setProperty(
      '--work-photo',
      'url("' + media('stairs.webp') + '")'
    );
  p.querySelectorAll('details').forEach((x) => {
    if (details.includes(x.querySelector('summary')?.textContent)) x.open = true;
  });
  drawWorkTrace();
  if (keep) {
    $dialog.scrollTop = old;
    if (signature) p.querySelector(signature)?.focus({ preventScroll: true });
  }
}
function workFeedback(e, s) {
  e.message = s;
  announce(s);
}
function hearingPage(n) {
  const m = FINAL_HEARING,
    h = hearingState(n),
    finished = h.count === 3;
  const evidence = benchKeys(n)
    .map((id) => {
      const b = boardState(id);
      return button(
        'hearingPair',
        id,
        'receipt-card' + (h.pair.includes(id) ? ' chosen' : ''),
        '<small>回执 ' +
          id +
          '</small><b>' +
          OBJECTS[id].title +
          '</b><span>' +
          OBJECTS[id].receipt +
          '</span>',
        b.done && !finished ? 'aria-pressed="' + h.pair.includes(id) + '"' : 'disabled'
      );
    })
    .join('');
  const previous = m.cases
    .slice(0, h.count)
    .map(
      (c, i) =>
        '<div class="signed-claim"><small>已签认 ' +
        (i + 1) +
        '</small><p>' +
        c[1][c[2]] +
        '</p><b>' +
        c[3].join(' ＋ ') +
        '</b></div>'
    )
    .join('');
  let content = previous;
  if (!finished) {
    const [q, choices, , pair] = m.cases[h.count],
      level = h.hints[h.count];
    content +=
      '<div class="hearing-claim"><small>异议 ' +
      (h.count + 1) +
      ' / 3</small><h3>' +
      q +
      '</h3></div><h4>哪两件原物能共同作证？</h4><div class="receipt-grid">' +
      evidence +
      '</div><h4>这两张回执允许记录哪项结论？</h4><div class="verdict-list">' +
      choices
        .map((v, i) =>
          button(
            'hearingVerdict',
            i,
            'verdict' + (h.verdict === i ? ' chosen' : ''),
            '<i>' + '甲乙丙'[i] + '</i>' + v,
            'aria-pressed="' + (h.verdict === i) + '"'
          )
        )
        .join('') +
      '</div>';
    if (level)
      content += workRead(
        level === 1
          ? '逐句拆开异议，先找能验证前一个细节的实物，再找独立验证后一个细节的实物。'
          : level === 2
            ? '第一份可用的回执来自' + OBJECTS[pair[0]].tool + '。'
            : '用 ' + pair.join(' 和 ') + ' 对照读，留意证据的时间和适用范围。'
      );
    if (current()?.message)
      content += '<p class="work-message" role="status">' + current().message + '</p>';
    content += workRow(
      button(
        'hearingHint',
        null,
        'text-btn',
        icon('light') + ' 质证提示 ' + level + '/3',
        level >= 3 ? 'disabled' : ''
      ) + button('sealClaim', null, 'gold-btn', '签认这项裁断 ' + icon('check'))
    );
  } else
    content +=
      '<div class="work-receipt"><small>三项异议已签认</small><p>三份裁断已附卷，可以带去章末复核。</p></div>' +
      workRow(
        readyForCore(n)
          ? button('core', n, 'gold-btn', '进入章末复核 ' + icon('arrow'))
          : button('atlas', n, 'gold-btn', '回走访图补齐外勤 ' + icon('arrow'))
      );
  return shell(
    m.title,
    '当面质证　/　' + fieldNames[n],
    '<p class="work-lead">' + m.intro + '</p>' + content,
    'HEARING / ' + String(n + 1).padStart(2, '0')
  );
}
function manipulate(m, g, value, e) {
  const [op, first, second] = value.split('.'),
    i = Number(first),
    j = Number(second);
  switch (op) {
    case 'clock': {
      const next = wrNum(g.adjust[i] + j, -12, 12);
      if (next !== g.adjust[i]) materialSound('notch');
      g.adjust[i] = next;
      break;
    }
    case 'pick': {
      if (m.kind === 'mosaic') {
        g.held = g.held === i ? -1 : i;
        break;
      }
      if (g.held < 0) {
        g.held = i;
        break;
      }
      if (g.held !== i) {
        const a = g.order.indexOf(g.held),
          b = g.order.indexOf(i);
        [g.order[a], g.order[b]] = [g.order[b], g.order[a]];
        materialSound('slide');
      }
      g.held = -1;
      break;
    }
    case 'flip':
      if (g.held >= 0) {
        g.flip[g.held] = 1 - g.flip[g.held];
        materialSound('paper');
      }
      break;
    case 'slide': {
      const rail = g.rail ?? 0;
      g.order = slidePlate(g.order, rail, i);
      materialSound('slide');
      (g.slides ??= []).push([rail, i]);
      break;
    }
    case 'unslide': {
      const last = g.slides?.pop();
      if (last) {
        g.order = slidePlate(g.order, last[0], -last[1]);
        materialSound('slide');
      }
      break;
    }
    case 'packRows':
      g.order = m.order.slice();
      g.slides = [];
      break;
    case 'markpiece':
      if (g.held >= 0) g.mark = g.held;
      break;
    case 'seams':
      g.seams = !g.seams;
      break;
    case 'go': {
      const path = g.path.concat(i),
        r = walkRoute(m, path);
      if (r.ok) g.path = path;
      else workFeedback(e, r.msg);
      break;
    }
    case 'backstep':
      if (g.path.length > 1) g.path.pop();
      break;
    case 'axis':
      g.axis = i;
      g.showPencil = true;
      break;
    case 'pencil':
      g.pencil = g.pencil.includes(i) ? g.pencil.filter((x) => x !== i) : g.pencil.concat(i);
      g.showPencil = true;
      break;
    case 'sheet':
      g.sheet = i;
      g.spot = -1;
      break;
    case 'probe':
      g.spot = i;
      break;
    case 'lamp':
      g.lamp = i;
      break;
    case 'imprint':
      if (!rakingDistance(g, m) && g.lamp === m.sheets[g.sheet][5] && !g.prints.includes(g.sheet))
        g.prints.push(g.sheet);
      break;
    case 'pipe':
      g.turns[i] = (g.turns[i] + 1) % 4;
      break;
    case 'light':
      g.lit = !g.lit;
      break;
    case 'mirror':
      g.mirror = 1 - g.mirror;
      break;
    case 'rotate':
      g.turn = (g.turn + 1) % 4;
      break;
    case 'dx':
    case 'dy':
      g[op] = wrNum(g[op] + i, -3, 3);
      break;
    case 'mark':
      g.mark = i;
      break;
    case 'input':
      g.input = i;
      break;
    case 'port':
      g.section = i;
      break;
    case 'relayrun': {
      const result = relayTest(m.key, g.input, g.section);
      if (!g.trials.some((t) => t.input === g.input && t.section === g.section))
        g.trials.push({ input: g.input, section: g.section, result });
      workFeedback(e, '本次读数：' + lampText(result) + '。');
      break;
    }
    case 'factor':
      g.factor = wrNum(g.factor + i * 5, 55, 140);
      break;
    case 'offset':
      g.offset = wrNum(g.offset + i, -12, 12);
      break;
    case 'nudge':
      g.cursor = wrNum(Math.round(g.cursor * 20 + i) / 20, 0, 12);
      break;
    case 'pin':
      g.pins[i] = g.cursor;
      break;
    case 'add':
      if (!g.strip.includes(i)) g.strip.push(i);
      break;
    case 'remove':
      g.strip = g.strip.filter((x) => x !== i);
      break;
    case 'maskturn':
      g.turn[i] = (g.turn[i] + 1) % 4;
      break;
    case 'solo':
      g.solo = g.solo === i ? -1 : i;
      break;
    case 'root':
      g.roots = g.roots.includes(i) ? g.roots.filter((x) => x !== i) : g.roots.concat(i);
      break;
    case 'weigh': {
      if (g.pans.every((x) => x === 0)) {
        workFeedback(e, '先把一封或几封信放上盘。');
        break;
      }
      const result = weighOutput(m.key, g.pans);
      if (!g.trials.some((t) => sameList(g.pans, t.pans)))
        g.trials.push({ pans: g.pans.slice(), result });
      workFeedback(e, scaleText(result) + '。这次称量已登记。');
      break;
    }
  }
}
function refreshHearing(e, changed = false) {
  e.scroll = changed ? 0 : $dialog.scrollTop;
  if (changed) e.focusValue = undefined;
  else e.focusValue = document.activeElement?.dataset?.value;
  persist();
  renderModal(!changed);
}
function workAction(action, v) {
  const e = current();
  if (action === 'workOpen') {
    const m = OBJECTS[v];
    if (m && groupOf(dossier(v)) <= state.stage)
      openModal({ type: 'work', id: v, message: '' }, e?.type === 'field');
    return true;
  }
  if (action === 'hearing') {
    const n = Number(v);
    if (n === 3 && n <= state.stage && benchCount(n) === 4)
      openModal({ type: 'hearing', n, message: '' });
    return true;
  }
  if (e?.type === 'work') {
    const b = boardState(e.id),
      m = OBJECTS[e.id];
    switch (action) {
      case 'workOp':
        if (!b.done) {
          e.message = '';
          manipulate(m, b.draft, v, e);
          persist();
          mountWork(true);
        }
        return true;
      case 'inspectWork':
        e.inspect = true;
        renderModal();
        return true;
      case 'workHint':
        if (!b.done) {
          b.hint = Math.min(3, b.hint + 1);
          persist();
          mountWork(true);
        }
        return true;
      case 'sealWork': {
        if (b.done) return true;
        const issue = validateObject(m, b.draft);
        if (issue) {
          workFeedback(e, issue);
          mountWork(true);
          return true;
        }
        b.done = true;
        materialSound('seal');
        e.inspect = false;
        e.message = '';
        persist();
        renderMain();
        renderModal();
        announce(m.receipt);
        return true;
      }
    }
  }
  if (e?.type === 'hearing' && /^hearingPair$|^hearingVerdict$|^hearingHint$|^sealClaim$/.test(action)) {
    const h = hearingState(e.n),
      q = FINAL_HEARING.cases[h.count];
    if (!q) return true;
    e.message = '';
    switch (action) {
      case 'hearingPair':
        if (h.pair.includes(v)) h.pair = h.pair.filter((x) => x !== v);
        else if (h.pair.length < 2) h.pair.push(v);
        else workFeedback(e, '已选两张。点一张已选的回执，把它放回桌上。');
        break;
      case 'hearingVerdict':
        h.verdict = Number(v);
        break;
      case 'hearingHint':
        h.hints[h.count] = Math.min(3, h.hints[h.count] + 1);
        break;
      case 'sealClaim':
        if (h.pair.length !== 2 || h.verdict < 0)
          workFeedback(e, '先取两张独立回执，再选能由它们支持的裁断。');
        else if (!sameSet(h.pair, q[3])) workFeedback(e, '这两张回执还没有覆盖异议中的两个具体事实。');
        else if (h.verdict !== q[2]) workFeedback(e, '原物选对了，裁断却超出了回执能证明的范围。');
        else {
          h.count++;
          h.pair = [];
          h.verdict = -1;
          renderMain();
          refreshHearing(e, true);
          announce('裁断已签认。');
          return true;
        }
    }
    refreshHearing(e);
    return true;
  }
  return false;
}
document.addEventListener('change', (evt) => {
  const el = evt.target,
    e = current();
  if (e?.type !== 'work' || !el.dataset.workSelect) return;
  const b = boardState(e.id);
  if (b.done) return;
  const g = b.draft,
    [key, i, j] = el.dataset.workSelect.split('.'),
    v = Number(el.value);
  switch (key) {
    case 'rail':
      g.rail = wrNum(v, 0, 5);
      break;
    case 'cell':
      g.cells[Number(i)][Number(j)] = v;
      break;
    case 'cart':
      g.carts[Number(i)] = v;
      break;
    case 'label':
      g.labels[Number(i)] = v;
      break;
    case 'reject':
      if (i === undefined) g.reject = v;
      else g.reject[Number(i)] = v;
      break;
    case 'link':
      g.links[Number(i)] = v;
      break;
    case 'pan':
      g.pans[Number(i)] = v;
      break;
  }
  e.message = '';
  persist();
  mountWork(true);
});
function setWorkCursor(value) {
  if (current()?.id !== 'C1' || boardState('C1').done) return;
  const g = boardState('C1').draft;
  g.cursor = wrNum(Math.round(value * 20) / 20, 0, 12);
  const range = document.querySelector('[data-work-range]');
  if (range) range.value = g.cursor;
  const out = document.getElementById('needleRead');
  if (out) out.textContent = g.cursor.toFixed(2) + ' 秒';
  drawWorkTrace();
  persist();
}
document.addEventListener('input', (evt) => {
  if (evt.target.hasAttribute?.('data-work-range')) setWorkCursor(Number(evt.target.value));
  const slider = evt.target;
  if (!slider.hasAttribute?.('data-clock-slider') || current()?.type !== 'work' || current().id !== 'A1') return;
  const board = boardState('A1'), i = Number(slider.dataset.clockSlider);
  if (board.done || !Number.isInteger(i) || i < 0 || i >= board.draft.adjust.length) return;
  const value = wrNum(Math.round(Number(slider.value)), -12, 12);
  if (value === board.draft.adjust[i]) return;
  board.draft.adjust[i] = value;
  const face = slider.closest('.clock-face');
  face.querySelector('output').textContent = minuteLabel(OBJECTS.A1.raw[i] + value);
  face.querySelector('b').textContent = signed(value) + ' 分';
  slider.setAttribute('aria-valuetext', signed(value) + ' 分钟');
  current().message = '';
  document.querySelector('#workPanel .work-message')?.remove();
  persist();
});
document.addEventListener('change', (evt) => {
  const slider = evt.target;
  if (slider.hasAttribute?.('data-clock-slider') && slider.dataset.clockStart !== slider.value) {
    slider.dataset.clockStart = slider.value;
    materialSound('notch');
  }
});
document.addEventListener('pointerdown', (evt) => {
  if (evt.target.id === 'silentTrace') {
    const b = evt.target.getBoundingClientRect();
    setWorkCursor(((((evt.clientX - b.left) / b.width) * 840 - 16) * 12) / 808);
  }
});
let lastWorkInput = null,
  lastWorkWrite = 0;
function breakActiveSpan() {
  lastWorkInput = null;
}
function activeLabel() {
  const seconds = Math.floor(state.activeMs / 1000),
    m = Math.floor(seconds / 60);
  return m >= 60
    ? Math.floor(m / 60) + ' 小时 ' + (m % 60) + ' 分'
    : m
      ? m + ' 分 ' + (seconds % 60) + ' 秒'
      : seconds + ' 秒';
}
function activeReport() {
  return (
    '<div class="active-report"><span><small>动手调查时间</small><b data-active-total>' +
    activeLabel() +
    '</b></span><details><summary>怎样计时</summary><p>只累加前台调查中相隔不超过 75 秒的操作间隔。可以一边听配乐或海浪一边解谜。点播证物、听档案朗读、切到后台或长时间没有操作都会断开记录。安静读一篇长信可能少计。进度由案卷证据决定。</p></details></div>'
  );
}
function countWorkInput(event) {
  if (!event.isTrusted) return;
  const e = current(),
    area = e
      ? [
          'prologue',
          'web',
          'work',
          'night',
          'secretPage',
          'hearing',
          'field',
          'cross',
          'chapter',
          'evidence',
          'atlas',
          'disposition',
          'result'
        ].includes(e.type)
      : state.started && ['desk', 'field', 'archive', 'notes'].includes(view);
  if (
    !area ||
    document.hidden ||
    !document.hasFocus() ||
    event.target?.closest?.(
      '.sound-mixer,.sound-popover,[data-action="music"],[data-action="ambient"],[data-action="effects"]'
    ) ||
    (player.audio && !player.audio.paused) ||
    (activeVoice && !activeVoice.paused)
  ) {
    breakActiveSpan();
    return;
  }
  const now = performance.now(),
    gap = lastWorkInput === null ? 0 : now - lastWorkInput;
  if (gap > 0 && gap <= 75000) {
    state.activeMs += gap;
    if (now - lastWorkWrite > 1500) {
      persist();
      lastWorkWrite = now;
    }
    document.querySelectorAll('[data-active-total]').forEach((t) => (t.textContent = activeLabel()));
  }
  lastWorkInput = now;
}
for (const ev of ['pointerdown', 'keydown', 'wheel', 'input'])
  document.addEventListener(ev, countWorkInput, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => {
  breakActiveSpan();
  if (document.hidden) persist();
});
window.addEventListener('blur', breakActiveSpan);
window.addEventListener('pagehide', () => {
  breakActiveSpan();
  persist();
});
document.addEventListener('play', breakActiveSpan, true);
