/* All controls on the restoration tables also work without an audio device. */
const workBtn = (op, label, on = false, extra = '') =>
  button('workOp', op, 'work-btn' + (on ? ' chosen' : ''), label, extra);
const workRow = (body) => '<div class="work-row">' + body + '</div>';
const workRead = (s) => '<p class="work-read">' + s + '</p>';
const workList = (items) =>
  '<ol class="work-log">' + items.map((t) => '<li>' + t + '</li>').join('') + '</ol>';
const workSelect = (field, label, names, value, allowEmpty = true) =>
  '<label class="work-select"><span>' +
  label +
  '</span><select data-work-select="' +
  field +
  '">' +
  (allowEmpty ? '<option value="-1">待辨认</option>' : '') +
  names
    .map(
      (x, i) => '<option value="' + i + '"' + (i === value ? ' selected' : '') + '>' + x + '</option>'
    )
    .join('') +
  '</select></label>';
const wrNum = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
function clockTable(m, g) {
  return (
    '<div class="clock-bank">' +
    m.labels
      .map(
        (lab, i) =>
          '<div class="clock-face"><small>' +
          lab +
          '　原 ' +
          minuteLabel(m.raw[i]) +
          '</small><output>' +
          minuteLabel(m.raw[i] + g.adjust[i]) +
          '</output><div>' +
          workBtn('clock.' + i + '.-1', '−', '', 'aria-label="' + lab + '减一分钟"') +
          '<b>' +
          signed(g.adjust[i]) +
          ' 分</b>' +
          workBtn('clock.' + i + '.1', '＋', '', 'aria-label="' + lab + '加一分钟"') +
          '</div><input class="clock-slider" data-clock-slider="' + i + '" data-clock-start="' + g.adjust[i] +
          '" type="range" min="-12" max="12" step="1" value="' + g.adjust[i] +
          '" aria-label="' + lab + '调校分钟" aria-valuetext="' + signed(g.adjust[i]) + ' 分钟"></div>'
      )
      .join('') +
    '</div>'
  );
}
function pieceTools(m, g) {
  const photo = m.kind === 'mosaic',
    held = g.held;
  const pieces = g.order
    .map((id, slot) => {
      const flipped = g.flip[id],
        mark = g.mark === id;
      if (photo) {
        const alt = tileSeams(id, flipped).join('、');
        return button(
          'workOp',
          'pick.' + id,
          'photo-piece' + (held === id ? ' chosen' : ''),
          '<span class="tile-image" style="background-position:' +
            (id % 3) * 50 +
            '% ' +
            Math.floor(id / 3) * 50 +
            '%;transform:rotate(' +
            (flipped ? 180 : 0) +
            'deg)"></span><b>' +
            gridName(slot % 3, Math.floor(slot / 3)) +
            (mark ? ' ◆' : '') +
            '</b>' +
            (g.seams ? '<small>' + alt + '</small>' : ''),
          'aria-label="格 ' +
            gridName(slot % 3, Math.floor(slot / 3)) +
            '，北东南西边为 ' +
            alt +
            (mark ? '，已取印' : '') +
            '" aria-pressed="' +
            (held === id) +
            '"'
        );
      }
      const ends = pressEnds(m, g, id),
        piece = m.strips[id];
      return button(
        'workOp',
        'pick.' + id,
        'type-strip' + (held === id ? ' chosen' : ''),
        '<small>' +
          String(slot + 1).padStart(2, '0') +
          '　' +
          ends[0] +
          '　→　' +
          ends[1] +
          '</small><b>' +
          piece[2] +
          (mark ? ' ◆' : '') +
          '</b><span>' +
          piece[3] +
          '</span><em>' +
          (flipped ? '背向' : '正向') +
          '</em>',
        'aria-pressed="' + (held === id) + '"'
      );
    })
    .join('');
  const heldName =
    held < 0 ? '尚未选择' : photo ? '所选第 ' + (g.order.indexOf(held) + 1) + ' 格' : m.strips[held][2];
  return (
    workRead(
      photo
        ? '点选暗部碎片可翻面或作记号。换滑轨可移动一整排或一整列。'
        : '点一件可翻转或取印，再点另一件会交换位置。'
    ) +
    '<div class="' +
    (photo ? 'photo-mosaic' : 'type-bed') +
    '">' +
    pieces +
    '</div>' +
    workRow(
      '<b>' +
        heldName +
        '</b>' +
        workBtn('flip', '翻转所选', false, held < 0 ? 'disabled' : '') +
        workBtn('markpiece', photo ? '标记拖鞋' : '在此取印', false, held < 0 ? 'disabled' : '') +
        (photo ? workBtn('seams', g.seams ? '收起接缝' : '显示接缝', g.seams) : '')
    ) +
    (photo
      ? workSelect(
          'rail',
          '拨动哪根滑轨',
          ['顶排', '中排', '底排', 'A 列', 'B 列', 'C 列'],
          g.rail ?? 0,
          false
        ) +
        workRow(
          workBtn('slide.-1', (g.rail ?? 0) < 3 ? '← 左拨' : '↑ 上拨') +
            workBtn('slide.1', (g.rail ?? 0) < 3 ? '右拨 →' : '下拨 ↓') +
            workBtn('unslide', '退拨一步', false, g.slides?.length ? '' : 'disabled') +
            workBtn('packRows', '按原匣装回行列')
        )
      : '')
  );
}
function tideTable(m, g) {
  const r = walkRoute(m, g.path),
    tail = g.path.at(-1);
  const lines = m.edges
    .map(([a, b, c]) => {
      const [x, y] = m.pos[a],
        [u, v] = m.pos[b];
      return (
        '<line x1="' +
        x +
        '" y1="' +
        y +
        '" x2="' +
        u +
        '" y2="' +
        v +
        '"/><text x="' +
        (x + u) / 2 +
        '" y="' +
        ((y + v) / 2 - 2) +
        '">' +
        c +
        '</text>'
      );
    })
    .join('');
  const nodes = m.names
    .map(
      (name, i) =>
        '<button class="route-node' +
        (i === tail ? ' here' : g.path.includes(i) ? ' visited' : '') +
        '" data-action="workOp" data-value="go.' +
        i +
        '" style="left:' +
        m.pos[i][0] +
        '%;top:' +
        m.pos[i][1] +
        '%">' +
        name +
        '</button>'
    )
    .join('');
  return (
    '<div class="route-map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    lines +
    '</svg>' +
    nodes +
    '</div>' +
    workRow(
      '<b>' +
        minuteLabel(r.t) +
        '　' +
        (r.bag ? '托着湿尺条' : '空手') +
        '</b>' +
        workBtn('backstep', '撤回一步', false, g.path.length < 2 ? 'disabled' : '')
    ) +
    workRead(r.steps.map((s) => m.names[s.node] + ' ' + minuteLabel(s.t)).join(' → ')) +
    '<details class="work-details"><summary>路程与落栏时刻</summary>' +
    workList(
      m.edges.map(
        ([a, b, c, k, l]) =>
          m.names[a] +
          '至' +
          m.names[b] +
          '　' +
          c +
          ' 分' +
          (k ? '，' + minuteLabel(k) + ' 落栏' : '') +
          (l ? '，直梯' : '供托板通行')
      )
    ) +
    '</details>'
  );
}
function ledgerTable(m, g) {
  const data = m.rows
    .map(
      (name, i) =>
        '<tr><th scope="row">' +
        name +
        '</th>' +
        m.axes
          .map(
            (ax, j) =>
              '<td>' +
              workSelect('cell.' + i + '.' + j, name + ' · ' + ax, m.choices[j], g.cells[i][j]) +
              '</td>'
          )
          .join('') +
        '</tr>'
    )
    .join('');
  const ax = g.axis,
    marks = m.rows
      .map(
        (name, i) =>
          '<tr><th scope="row">' +
          name +
          '</th>' +
          m.choices[ax]
            .map((v, j) => {
              const id = ax * 16 + i * 4 + j,
                has = g.pencil.includes(id);
              return (
                '<td>' +
                workBtn(
                  'pencil.' + id,
                  has ? '×' : '·',
                  has,
                  'aria-label="' + name + ' ' + v + (has ? ' 已排除' : ' 可划除') + '"'
                ) +
                '</td>'
              );
            })
            .join('') +
          '</tr>'
      )
      .join('');
  return (
    '<table class="work-table ledger"><thead><tr><th>原档顺位</th>' +
    m.axes.map((x) => '<th>' + x + '</th>').join('') +
    '</tr></thead><tbody>' +
    data +
    '</tbody></table><details class="work-details" data-matrix' +
    (g.showPencil ? ' open' : '') +
    '><summary>展开铅笔排除表</summary>' +
    workRow(m.axes.map((a, i) => workBtn('axis.' + i, a, ax === i)).join('')) +
    '<table class="work-table"><thead><tr><th>划掉不合项</th>' +
    m.choices[ax].map((x) => '<th>' + x + '</th>').join('') +
    '</tr></thead><tbody>' +
    marks +
    '</tbody></table></details>'
  );
}
function pipeTable(m, g) {
  const masks = pipeStartMasks(m).map((v, i) => turnMask(v, g.turns[i])),
    a = tracePaper(m, g.turns, 0),
    b = tracePaper(m, g.turns, 1);
  const tiles = masks
    .map((v, i) => {
      const color = g.lit && (a.trail.includes(i) ? ' warm' : b.trail.includes(i) ? ' cold' : '');
      const name = gridName(i % 5, Math.floor(i / 5)),
        arms = [0, 1, 2, 3].filter((x) => v & (1 << x));
      return button(
        'workOp',
        'pipe.' + i,
        'pipe-cell' + (color || ''),
        arms.map((d) => '<i class="arm arm-' + d + '"></i>').join('') +
          '<small>' +
          name +
          (m.check.includes(i) ? ' ◆' : '') +
          '</small>',
        v
          ? 'aria-label="' +
              name +
              '，通向' +
              arms.map((d) => '北东南西'[d]).join('和') +
              '，顺时针旋转"'
          : 'disabled aria-label="' + name + ' 封板"'
      );
    })
    .join('');
  return (
    workRead('上路从 A1 西侧进、E2 东侧出；下路从 A4 西侧进、E3 东侧出。◆ 为验线印。') +
    '<div class="pipe-mat">' +
    tiles +
    '</div>' +
    workRow(workBtn('light', g.lit ? '收起验线光' : '两路送光', g.lit)) +
    (g.lit
      ? workRead(
          '上路亮过 ' +
            a.trail.length +
            ' 格' +
            (a.ok ? '，到达线尾' : '') +
            '　/　下路亮过 ' +
            b.trail.length +
            ' 格' +
            (b.ok ? '，到达线尾' : '')
        )
      : '')
  );
}
function loadTable(m, g) {
  const loads = m.carts
    .map((lab, i) => {
      const used = m.cargo.map((_, k) => k).filter((k) => g.carts[k] === i),
        n = used.reduce((s, k) => s + m.weight[k], 0);
      return (
        '<div class="wagon"><small>' +
        lab +
        '</small><b>' +
        n +
        ' / ' +
        m.cap[i] +
        ' 斤</b><meter min="0" max="' +
        m.cap[i] +
        '" value="' +
        n +
        '"></meter><span>' +
        used.map((k) => m.cargo[k]).join('、') +
        '</span></div>'
      );
    })
    .join('');
  return (
    '<div class="wagon-line">' +
    loads +
    '</div><div class="work-form">' +
    m.cargo
      .map((v, i) => workSelect('cart.' + i, v + '　' + m.weight[i] + ' 斤', m.carts, g.carts[i]))
      .join('') +
    '</div>'
  );
}
function overlayTable(m, g) {
  const names = ['水塔', '钟楼', '海关'],
    pts = m.points.map((p) => projectPoint(p, g)),
    hole = projectPoint(m.window, g);
  const plot = Array.from({ length: 49 }, (_, i) => {
    const x = i % 7,
      y = Math.floor(i / 7),
      has = (p) => p[0] === x && p[1] === y,
      base = m.target.findIndex(has),
      paper = pts.findIndex(has),
      windowHere = has(hole);
    const title =
      gridName(x, y) +
      (base >= 0 ? ' 底图' + names[base] : '') +
      (paper >= 0 ? ' 油纸' + names[paper] : '') +
      (windowHere ? ' 方孔' : '');
    return button(
      'workOp',
      'mark.' + i,
      'chart-cell' + (g.mark === i ? ' chosen' : ''),
      '<small>' +
        gridName(x, y) +
        '</small><b>' +
        (base >= 0 ? '✚' : '') +
        (paper >= 0 ? '●' : '') +
        (windowHere ? '□' : '') +
        '</b>',
      'aria-label="' + title + '"'
    );
  }).join('');
  const loc = (p) => (p.every((x) => x >= 0 && x < 7) ? gridName(...p) : '图外');
  return (
    '<div class="chart-window" tabindex="0" role="region" aria-label="七列叠图坐标盘"><p class="chart-pan-tip">左右滑动可看全七列。</p><div class="overlay-grid">' +
    plot +
    '</div></div>' +
    workRow(
      workBtn('mirror', '左右翻面', !!g.mirror) +
        workBtn('rotate', '顺时针转 90°') +
        workBtn('dx.-1', '← 左移') +
        workBtn('dx.1', '右移 →') +
        workBtn('dy.-1', '↑ 上移') +
        workBtn('dy.1', '下移 ↓')
    ) +
    workRead(
      (g.mirror ? '背面' : '正面') +
        '　' +
        90 * g.turn +
        '°　横移 ' +
        signed(g.dx) +
        '　纵移 ' +
        signed(g.dy)
    ) +
    workRead(
      '● 油纸　' +
        names.map((n, i) => n + ' ' + loc(pts[i])).join(' · ') +
        '　□ 方孔 ' +
        loc(hole) +
        '。点击目标格落钉。'
    )
  );
}
const pairContacts = ['前两匣', '后两匣', '整排'];
function relayTable(m, g) {
  const last = g.trials.at(-1),
    lights = last ? last.result : 0;
  return (
    '<div class="lamp-rig"><span class="lamp ' +
    (lights & 1 ? 'lit' : '') +
    '"></span><b>左　／　右</b><span class="lamp ' +
    (lights & 2 ? 'lit' : '') +
    '"></span></div>' +
    workRow(
      '<b>送入</b>' + [1, 2, 3].map((k) => workBtn('input.' + k, lampText(k), g.input === k)).join('')
    ) +
    workRow(
      '<b>接点</b>' +
        pairContacts.map((x, i) => workBtn('port.' + i, x, g.section === i)).join('') +
        workBtn('relayrun', '通电记录')
    ) +
    workRead('余下 ' + relayChoices(g.trials).length + ' 种排列') +
    (last
      ? workList(
          g.trials.map(
            (t) => pairContacts[t.section] + '　' + lampText(t.input) + ' → ' + lampText(t.result)
          )
        )
      : '') +
    '<div class="work-form">' +
    ['第一匣', '第二匣', '第三匣']
      .map((lab, i) => workSelect('label.' + i, lab, m.names, g.labels[i]))
      .join('') +
    '</div>'
  );
}
function waveTable(m, g) {
  const knob = (axis, label, val, unit) =>
    workRow(
      '<b>' +
        label +
        '</b>' +
        workBtn(axis + '.-1', '−', false, 'aria-label="减小' + label + '"') +
        '<output>' +
        val +
        unit +
        '</output>' +
        workBtn(axis + '.1', '＋', false, 'aria-label="增大' + label + '"')
    );
  return (
    '<div class="wave-paper"><canvas id="silentTrace" width="840" height="195" aria-label="右轨波形与校验钉。下方提供纸格读数。"></canvas></div><div class="calibration">' +
    knob('factor', '纸速比例', g.factor, '%') +
    knob('offset', '零点偏移', (g.offset * 0.2).toFixed(2), ' 秒') +
    '</div>' +
    workRead(
      '标准母带上的校验钉为 2.00 和 6.00 秒。当前两钉在 ' +
        (g.factor / 100 + g.offset * 0.2).toFixed(2) +
        ' 和 ' +
        ((6 * g.factor) / 100 + g.offset * 0.2).toFixed(2) +
        ' 秒。'
    ) +
    '<label class="trace-ruler">移测量针 <input data-work-range type="range" min="0" max="12" step="0.05" value="' +
    g.cursor +
    '"><output id="needleRead">' +
    g.cursor.toFixed(2) +
    ' 秒</output></label>' +
    workRow(
      workBtn('nudge.-1', '− 0.05 s') +
        workBtn('nudge.1', '＋ 0.05 s') +
        [0, 1]
          .map((i) =>
            workBtn(
              'pin.' + i,
              '标第' +
                ['二', '三'][i] +
                '响　' +
                (g.pins[i] === null ? '—' : g.pins[i].toFixed(2) + ' s')
            )
          )
          .join('')
    ) +
    '<details class="work-details"><summary>摸读走纸原格（无障碍刻度）</summary>' +
    workRead('纸边三枚突起的格位为 7.55、8.18、10.06。根据校验钉换算到标准秒，再移动测量针。') +
    '</details>'
  );
}
function drawWorkTrace() {
  const c = document.getElementById('silentTrace');
  if (!c) return;
  const g = boardState('C1').draft,
    ctx = c.getContext('2d'),
    w = c.width,
    h = c.height,
    span = w - 32,
    px = (t) => 16 + (t * span) / 12;
  ctx.clearRect(0, 0, w, h);
  ctx.font = '13px monospace';
  function stroke(x, lo, hi, color, width = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, lo);
    ctx.lineTo(x, hi);
    ctx.stroke();
  }
  for (let i = 0; i <= 12; i++) {
    stroke(px(i), 12, h - 30, '#426066');
    ctx.fillStyle = '#c3cebb';
    ctx.fillText(String(i), px(i) - 4, h - 7);
  }
  for (let i = 0; i < TRACE_LINE.length; i++) {
    const orig = i * 0.02,
      raw = (orig - 1.2) / 0.8,
      t = (raw * g.factor) / 100 + g.offset * 0.2;
    if (t < 0 || t > 12) continue;
    const ht = 1 + TRACE_LINE[i] * 0.59;
    stroke(px(t), 103 - ht, 103 + ht, '#a8c8bc', 1.6);
  }
  for (const raw of [1, 6]) {
    const t = (raw * g.factor) / 100 + g.offset * 0.2;
    stroke(px(t), 17, 43, '#dbaf5b', 3);
  }
  g.pins.forEach((v, i) => {
    if (v !== null) {
      stroke(px(v), 12, h - 27, '#7ed1cd', 2);
      ctx.fillStyle = '#b6ece0';
      ctx.fillText(i ? '3' : '2', px(v) + 4, 30);
    }
  });
  stroke(px(g.cursor), 5, h - 25, '#ffce78', 2);
}
function custodyTable(m, g) {
  const splice = m.kind === 'splice',
    data = splice ? m.clips : m.cards;
  const tile = (id, used) => {
    const c = data[id];
    let detail = splice
      ? c[2] - c[1] + ' 秒　' + c[3] + ' → ' + c[4]
      : c[3] + '　' + c[1] + ' → ' + c[2];
    const wave = splice
      ? '<span class="mini-trace" aria-hidden="true">' +
        Array.from({ length: 25 }, (_, i) => {
          const t = c[1] + ((c[2] - c[1]) * i) / 24;
          const bins = WAVE_DATA.mix.bins;
          const ht =
            id === m.intruder
              ? Math.sin((i * Math.PI) / 24) * 75 + 6
              : 4 +
                Math.min(
                  90,
                  (bins[Math.min(bins.length - 1, Math.round((t * bins.length) / 12))] || 0) * 0.35
                );
          return '<i style="height:' + ht + '%"></i>';
        }).join('') +
        '</span>'
      : '';
    return button(
      'workOp',
      (used ? 'remove.' : 'add.') + id,
      'paper-chip' + (used ? ' filed' : ''),
      '<b>' +
        c[0] +
        '</b>' +
        wave +
        '<small>' +
        detail +
        '</small>' +
        (!splice ? '<span>' + c[4] + '</span>' : ''),
      'aria-label="' + (used ? '移出' : '加入') + c[0] + '"'
    );
  };
  const spare = m.tray.filter((i) => !g.strip.includes(i)),
    names = data.map((x) => x[0]);
  return (
    '<h4>' +
    (splice ? '剪接台' : '入柜链') +
    '</h4>' +
    (g.strip.length
      ? '<div class="sequence-tray">' + g.strip.map((i) => tile(i, true)).join('') + '</div>'
      : workRead('此处尚空，从下方散件架选取第一件。')) +
    (splice
      ? workRead('已接 ' + g.strip.reduce((s, i) => s + data[i][2] - data[i][1], 0) + ' 秒')
      : '') +
    '<h4>散件架</h4><div class="chip-rack">' +
    spare.map((i) => tile(i, false)).join('') +
    '</div>' +
    workRead('点击已接上的散件可将它退回，再按顺序加入。') +
    '<div class="work-form">' +
    (splice
      ? workSelect('reject', '后配效果声', names, g.reject)
      : ['同刻另一袋', '较晚重抄']
          .map((v, i) => workSelect('reject.' + i, v, names, g.reject[i]))
          .join('')) +
    '</div>'
  );
}
function maskTable(m, g) {
  const left = maskCounts(m, g.turn, g.solo),
    right = maskCounts(m, m.key);
  function grid(data, fixed) {
    return (
      '<div class="perforations">' +
      data
        .map((n, i) => {
          const coord = gridName(i % 5, Math.floor(i / 5)),
            mark = ['·', '○', '◎', '◉'][n];
          return fixed
            ? button(
                'workOp',
                'mark.' + i,
                'hole' + (g.mark === i ? ' chosen' : ''),
                mark,
                'aria-label="在 ' + coord + ' 落钉，留票 ' + n + ' 孔"'
              )
            : '<span class="hole" title="' + coord + ' ' + n + ' 孔">' + mark + '</span>';
        })
        .join('') +
      '</div>'
    );
  }
  return (
    '<div class="mask-pair"><section><h4>' +
    (g.solo < 0 ? '透光叠影' : '单层透光 · ' + '甲乙丙'[g.solo]) +
    '</h4>' +
    grid(left, false) +
    '</section><section><h4>留票原孔 · 点格取印</h4>' +
    grid(right, true) +
    '</section></div>' +
    [0, 1, 2]
      .map((i) =>
        workRow(
          workBtn('solo.' + i, '单看' + '甲乙丙'[i] + '层', g.solo === i) +
            '<b>' +
            g.turn[i] * 90 +
            '°</b>' +
            workBtn('maskturn.' + i, '顺时针转' + '甲乙丙'[i] + '层')
        )
      )
      .join('') +
    workRead('格号从左至右 A–E，从上至下 1–5。○ 为单孔，◎ 为双孔。')
  );
}
function treeTable(m, g) {
  const names = m.nodes.map((v) => v[0]),
    children = [3, 4, 5, 6, 7, 7],
    ages = [1, 1, 1, 2, 3, 4, 2, 5];
  return (
    '<div class="source-docs">' +
    m.nodes
      .map(
        (x, i) =>
          '<details class="work-details"><summary>' +
          x[0] +
          '　<small>' +
          x[1] +
          '</small></summary><p>' +
          x[2] +
          '</p></details>'
      )
      .join('') +
    '</div><div class="work-form">' +
    children
      .map((id, i) => {
        const lab = names[id] + (id === 7 ? (i === 4 ? ' 前半' : ' 后半') : '');
        return (
          '<label class="work-select"><span>' +
          lab +
          ' 的直接母本</span><select data-work-select="link.' +
          i +
          '"><option value="-1">待连线</option>' +
          names
            .map((n, k) =>
              ages[k] < ages[id]
                ? '<option value="' +
                  k +
                  '"' +
                  (g.links[i] === k ? ' selected' : '') +
                  '>' +
                  n +
                  '</option>'
                : ''
            )
            .join('') +
          '</select></label>'
        );
      })
      .join('') +
    '</div>' +
    workRow(
      '<b>合抄实际采用的独立原件</b>' +
        names
          .slice(0, 3)
          .map((n, i) => workBtn('root.' + i, n, g.roots.includes(i)))
          .join('')
    ) +
    (g.links.some((x) => x >= 0)
      ? workList(
          g.links
            .map((x, i) =>
              x >= 0
                ? names[x] + ' → ' + names[children[i]] + (i > 3 ? (i === 4 ? ' 前半' : ' 后半') : '')
                : ''
            )
            .filter(Boolean)
        )
      : '')
  );
}
function balanceTable(m, g) {
  const last = g.trials.at(-1),
    tilt = last ? last.result : 0;
  const side = (p, w) =>
    m.labels
      .filter((_, i) => p[i] === w)
      .map((x) => x.split('·')[0])
      .join('、') || '空';
  return (
    '<div class="scale-drawing" aria-hidden="true"><span class="scale-pivot"></span><i style="transform:rotate(' +
    -tilt * 7 +
    'deg)"><b></b><b></b></i></div>' +
    workRead(last ? '上一次　' + scaleText(tilt) : '空盘已去皮。包封的正常重量也已逐封去皮。') +
    '<div class="work-form">' +
    m.labels
      .map(
        (v, i) =>
          '<label class="work-select"><span>' +
          v +
          '</span><select data-work-select="pan.' +
          i +
          '">' +
          ['架上', '左盘', '右盘']
            .map(
              (n, k) =>
                '<option value="' +
                k +
                '"' +
                (g.pans[i] === k ? ' selected' : '') +
                '>' +
                n +
                '</option>'
            )
            .join('') +
          '</select></label>'
      )
      .join('') +
    '</div>' +
    workRow(
      workBtn('weigh', '释放横梁并记录') + '<b>余下 ' + weightsPossible(g.trials).length + ' 种偏差</b>'
    ) +
    (last
      ? workList(
          g.trials.map(
            (v) => '左　' + side(v.pans, 1) + '　／　右　' + side(v.pans, 2) + '　' + scaleText(v.result)
          )
        )
      : '') +
    '<div class="work-form">' +
    ['多一枚的封', '少一枚的封']
      .map((v, i) => workSelect('label.' + i, v, m.labels, g.labels[i]))
      .join('') +
    '</div>'
  );
}
const workRenders = {
  clock: clockTable,
  press: pieceTools,
  tide: tideTable,
  grid: ledgerTable,
  pipes: pipeTable,
  load: loadTable,
  overlay: overlayTable,
  relay: relayTable,
  wave: waveTable,
  mosaic: pieceTools,
  chain: custodyTable,
  splice: custodyTable,
  mask: maskTable,
  tree: treeTable,
  balance: balanceTable
};
function rakingDistance(g, m) {
  if (g.spot < 0) return 12;
  const target = m.sheets[g.sheet][4];
  return (
    Math.abs((target % 6) - (g.spot % 6)) + Math.abs(Math.floor(target / 6) - Math.floor(g.spot / 6))
  );
}
workRenders.raking = (m, g) => {
  const sheet = m.sheets[g.sheet],
    dist = rakingDistance(g, m),
    sharp = dist === 0 && g.lamp === sheet[5];
  const read = sharp
    ? sheet[1] + '　' + sheet[3]
    : dist === 0
      ? '纸脊正在脚下，转灯到另一侧看阴影。'
      : dist === 1
        ? '硌手的脊线就在相邻一格。'
        : dist < 4
          ? '附近的纸毛微微翘起。'
          : '纸面平整，四周没有起伏。';
  const mat = Array.from({ length: 24 }, (_, i) =>
    button(
      'workOp',
      'probe.' + i,
      'probe' + (i === g.spot ? ' chosen' : ''),
      '<small>' +
        gridName(i % 6, Math.floor(i / 6)) +
        '</small><b>' +
        (i === g.spot && sharp ? sheet[2] : i === sheet[4] ? '⸒' : '·') +
        '</b>',
      'aria-label="查看 ' + gridName(i % 6, Math.floor(i / 6)) + ' 的纸面"'
    )
  ).join('');
  return (
    workRow(
      m.sheets
        .map((s, i) => workBtn('sheet.' + i, s[0] + (g.prints.includes(i) ? ' ✓' : ''), g.sheet === i))
        .join('')
    ) +
    '<div class="raking-paper" style="--light-angle:' +
    g.lamp * 90 +
    'deg">' +
    mat +
    '</div>' +
    workRow(
      ['上灯', '右灯', '下灯', '左灯'].map((s, i) => workBtn('lamp.' + i, s, g.lamp === i)).join('')
    ) +
    workRead(g.spot >= 0 ? read : '把一张纸送到灯下，从纤维折起的地方找。') +
    workRow(
      workBtn('imprint', '取下这处拓印', false, !sharp || g.prints.includes(g.sheet) ? 'disabled' : '')
    )
  );
};
