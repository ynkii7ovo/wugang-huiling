const nightOp = (v, label, on = false, extra = '') =>
  button('nightOp', v, 'work-btn' + (on ? ' chosen' : ''), label, extra);
const NIGHT_RECEIPTS = [
  '祝青替人担过一只碗。制作、经手、领回分别留下三种笔迹，担保人的名字不能自动填入寄件人一栏。',
  '三张不同方向的底片都吻合同一组木片。坡口看似靠在一起的斜钩和油灯，实际隔了一层。',
  '程荻见的是冲印后的纸，阿笙见的是裁掉的黑边。她们记得两件实在的事，流传时却被合成了两次目击。',
  '原退件联无收件人姓名，背印是「留给我」。它申请把更正留在窗口，等写信的人自己来领。'
];
function nightState(n) {
  if (!state.nights[n])
    state.nights[n] = [
      {
        query: '花脚',
        card: -1,
        slots: [-1, -1, -1],
        opened: [],
        folds: [],
        foldCell: -1,
        foldLevel: 0
      },
      { pos: [1, 4, 2], depth: [1, 2, 3], view: 1, prints: [] },
      { speaker: 0, heard: [], line: '', last: '', marks: [-1, -1, -1] },
      {
        room: 0,
        bag: [],
        red: false,
        mesh: false,
        col: 0,
        row: 0,
        back: false,
        stamp: [0, 0, 0],
        note: ''
      }
    ][n];
  return state.nights[n];
}
function nightPage(n) {
  const m = NIGHT_FILES[n],
    g = nightState(n),
    e = current();
  const content =
    g.done && !e.inspect
      ? '<div class="work-receipt"><small>入卷原记</small><p>' +
        NIGHT_RECEIPTS[n] +
        '</p></div>' +
        workRow(
          button('nightInspect', n, 'sub-btn', '再进现场') +
            button('atlas', n, 'gold-btn', '回走访图 ' + icon('arrow'))
        )
      : '<div id="nightPanel"></div>';
  return shell(
    m.title,
    fieldNames[n] + '　/　' + m.place,
    '<p class="work-lead">' + m.intro + '</p>' + content,
    'FIELD INVESTIGATION / 0' + (n + 1)
  );
}
function nightPanel(n) {
  const g = nightState(n),
    m = NIGHT_FILES[n],
    e = current();
  const folding = n === 0 && g.foldReleased && !e.readIndex && (!g.done || e.revisitFold);
  const level = folding ? g.foldHint || 0 : g.hint || 0;
  const tips = folding
    ? [
        '先从哪一边掀，才会让左边的背面留下拇指印？可以退折重试。',
        '折起的先后是左沿、下沿、右沿。方包合上时正面能读。',
        '正确方包左下格，从最上面数第五层，有一枚向外翻的圆孔。'
      ]
    : m.hints;
  return (
    (folding ? foldNight(g) : [indexNight, sightNight, talkNight, postNight][n](g)) +
    (e.message ? '<p class="work-message" role="status">' + e.message + '</p>' : '') +
    (level
      ? '<details class="work-details" open><summary>手记里圈出的地方</summary>' +
        workList(tips.slice(0, level)) +
        '</details>'
      : '') +
    '<div class="work-row work-submit">' +
    (!g.done
      ? button(
          'nightHint',
          null,
          'text-btn',
          icon('light') + ' 调查提示 ' + level + '/3',
          level >= 3 ? 'disabled' : ''
        )
      : '') +
    button('atlas', n, 'text-btn', '收回案卷，留待再查') +
    '</div>'
  );
}
function mountNight(keep = false) {
  const p = document.getElementById('nightPanel'),
    e = current();
  if (!p || e?.type !== 'night') return;
  const scroll = $dialog.scrollTop,
    el = document.activeElement,
    v = el.dataset?.value,
    field = el.dataset?.nightField;
  p.innerHTML = nightPanel(e.n);
  drawIcons(p);
  if (keep) {
    $dialog.scrollTop = scroll;
    const b =
      v !== undefined
        ? p.querySelector('[data-value="' + CSS.escape(v) + '"]')
        : field
          ? p.querySelector('[data-night-field="' + CSS.escape(field) + '"]')
          : null;
    b?.focus({ preventScroll: true });
  }
}
function finishNight(n) {
  const g = nightState(n);
  if (!g.done) materialSound('seal');
  g.done = true;
  current().inspect = false;
  current().message = '';
  persist();
  renderMain();
  renderModal();
  announce(NIGHT_RECEIPTS[n]);
}
function findNightSecret(n) {
  if (!state.hiddenPages.includes(n)) state.hiddenPages.push(n);
  persist();
  renderMain();
  openModal({ type: 'secretPage', n }, true);
}
function secretPage(n) {
  if (n === 4)
    return shell(
      '最后一班人的饭',
      '馆员私夹　/　夜班索引室',
      '<div class="secret-leaf"><span>夜饭账 · 末叶</span><p>这一页没登记物件。头一个人的名字写在米钱栏，第二个人的名字写在柴钱栏，最后一格只写「回得最晚的那个」。有一笔汤钱划了三次，最后大家商量着抹了。锅底被人刮破了一点瓷，后来添了铜钉。</p><p>页脚有个孩子问：要是回来时大家都睡了呢？下面四支不同的铅笔，把同一句答话接着写完了。</p></div>' +
        workRow(button('back', null, 'gold-btn', '收好这页夜饭账 ' + icon('back'))),
      'PRIVATE LEAF'
    );
  const [title, story] = NIGHT_SECRETS[n],
    back = current()?.verso;
  return shell(
    title,
    '馆员私夹　/　' + NIGHT_FILES[n].place,
    '<div class="secret-leaf"><span>' +
      (back ? '夹页背面' : '未编号夹页') +
      '</span><p>' +
      (back
        ? '纸边有 ' +
          ['一', '两', '三', '四'][n] +
          ' 个订孔，只剩一个旧称残字。「' +
          '饭还温着'[n] +
          '」。底下是夜班索引室的收录小章。'
        : story) +
      '</p></div>' +
      workRow(
        button('leafVerso', null, 'text-btn', icon('flip') + (back ? '翻回正面' : '看看纸背')) +
          button('back', null, 'gold-btn', '把它轻轻夹回去 ' + icon('back'))
      ),
    'PRIVATE LEAF'
  );
}
function hiddenJournal() {
  if (!state.hiddenPages.length && !state.foundSupper) return '';
  return (
    '<div class="surface hidden-journal"><h2>未编号夹页</h2>' +
    state.hiddenPages
      .map((n) => button('secretPage', n, 'text-btn', NIGHT_SECRETS[n][0] + ' ↗'))
      .join('') +
    (state.foundSupper ? button('secretPage', 4, 'text-btn', '最后一班人的饭 ↗') : '') +
    '</div>'
  );
}
function secretAfterword() {
  if (!state.foundSupper) return '';
  if (state.hiddenPages.length < 4)
    return '<div class="work-receipt"><small>馆员另附 · 闭馆以后</small><p>你把夜饭账另放进一个干净的信封。等那个来认领旧信的人坐下，你把笔搁到一边，说：「先给你看张纸。」</p></div>';
  return '<div class="work-receipt"><small>馆员另附 · 闭馆以后</small><p>你没有把铜钉、检修孔、缺口的茶杯和抽屉里的身高线写进公示稿。这四样东西有一个很好的去处。等那个来查旧信的人坐下，你把笔搁远一点，说：「给你看几件小东西。」</p></div>';
}
function nSelect(key, label, names, values, val) {
  return (
    '<label class="work-select"><span>' +
    label +
    '</span><select data-night-field="' +
    key +
    '">' +
    names
      .map(
        (x, i) =>
          '<option value="' +
          values[i] +
          '"' +
          (val === values[i] ? ' selected' : '') +
          '>' +
          x +
          '</option>'
      )
      .join('') +
    '</select></label>'
  );
}
function indexHits(q) {
  const k = q.trim().replace(/\s/g, '');
  return k
    ? NIGHT_INDEX.map((x, i) => [x, i]).filter(([x]) => (x.title + ' ' + x.alias).includes(k))
    : [];
}
function indexNight(g) {
  const rows = indexHits(g.query),
    card = NIGHT_INDEX[g.card];
  const lost = g.query.replace(/\s/g, '') === '饭还温着';
  return (
    '<section class="index-terminal"><label for="catalogQuery">夜班寄存索引 · 查旧称</label><form id="catalogForm"><input id="catalogQuery" autocomplete="off" placeholder="写绰号、图案或手艺名" value="' +
    escapeHTML(g.query) +
    '"><button class="sub-btn">翻索引</button></form>' +
    '<div class="catalog-hits">' +
    (lost
      ? nightOp('supper', '目录外　/　夜饭账末叶')
      : rows.length
        ? rows.map(([x, i]) => nightOp('card.' + i, x.title, g.card === i)).join('')
        : workRead('未收此旧称。试一试纸上加了引号的短词。')) +
    '</div></section>' +
    (card
      ? '<article class="archive-leaf"><small>寄存索引 ／ ' +
        String(g.card + 1).padStart(2, '0') +
        '</small><h3>' +
        card.title +
        '</h3><p>' +
        card.text +
        '</p>' +
        (card.secret
          ? button(
              'nightOp',
              'rivet',
              'brass-rivet',
              '<span aria-hidden="true">⏣</span>',
              'aria-label="轻转黄铜纸钉" title="钉尾的半月形纸白"'
            )
          : '') +
        '</article>'
      : '') +
    '<h4>哪一联管哪件事</h4>' +
    workRead('翻到原件后，将它夹进相应的栏位。每一处要能独立回答问题。') +
    ['谁担保送到', '修过什么物件', '何时领回']
      .map((x, i) =>
        workRow(
          '<b>' +
            x +
            '</b>' +
            nightOp(
              'file.' + i,
              g.slots[i] < 0 ? '夹入当前原件' : NIGHT_INDEX[g.slots[i]].title,
              false,
              card ? '' : 'disabled'
            )
        )
      )
      .join('') +
    workRow(nightOp('indexSeal', g.foldReleased ? '回到方纸' : '封存三联，取出旧方纸'))
  );
}
const sightPositions = ['第一刻', '第二刻', '第三刻', '第四刻', '第五刻', '第六刻', '第七刻'];
function shadowStrip(model, view) {
  const heights = [38, 55, 24],
    shape = ['bell', 'hook', 'oil'];
  return (
    '<div class="shadow-strip" role="img" aria-label="' +
    model.pos
      .map((p, i) => SIGHT_NAMES[i] + '位于 ' + (2 * p + 5 + (view - 1) * model.depth[i]) + ' 号尺线')
      .join('、') +
    '">' +
    model.pos
      .map((p, i) => {
        const tick = 2 * p + 5 + (view - 1) * model.depth[i];
        return (
          '<i class="shadow-' +
          shape[i] +
          '" style="left:' +
          (tick * 4.5 + 5) +
          '%;height:' +
          heights[i] +
          '%"></i>'
        );
      })
      .join('') +
    '<div class="sight-scale">' +
    Array.from(
      { length: 21 },
      (_, i) => '<small style="left:' + (i * 4.5 + 5) + '%">' + (i % 2 ? '' : i) + '</small>'
    ).join('') +
    '</div></div>'
  );
}
function sightNight(g) {
  const model = { pos: g.pos, depth: g.depth },
    v = g.view;
  const ctl = SIGHT_NAMES.map(
    (lab, i) =>
      '<div class="sight-slider">' +
      nSelect('pos.' + i, lab + '横位', sightPositions, [0, 1, 2, 3, 4, 5, 6], g.pos[i]) +
      nSelect('depth.' + i, lab + '离窗口', ['远层', '中层', '近层'], [1, 2, 3], g.depth[i]) +
      '</div>'
  ).join('');
  return (
    workRow(VANTAGE.map((v, i) => nightOp('view.' + i, v, g.view === i)).join('')) +
    '<div class="sight-compare"><section><h4>' +
    VANTAGE[v] +
    ' · 当年实拍底片</h4>' +
    shadowStrip(SIGHT_TARGET, v) +
    '</section><section><h4>此刻从相同位置看木模</h4>' +
    shadowStrip(model, v) +
    '</section></div>' +
    workRead('矮圆顶为油灯，平顶为铃筒，高而斜的是吊钩。用正中片辨横位，再看两边的视差定远近。') +
    ctl +
    '<details class="work-details"><summary>摸读两条底边的刻度</summary>' +
    workList(
      [SIGHT_TARGET, model].map(
        (m, k) =>
          (k ? '木模　' : '底片　') +
          m.pos.map((p, i) => SIGHT_NAMES[i] + ' ' + (2 * p + 5 + (v - 1) * m.depth[i])).join(' · ')
      )
    ) +
    '</details>' +
    workRow(
      nightOp('compare', '拓下此窗比对结果') +
        '<b>' +
        g.prints.map((k) => VANTAGE[k]).join(' · ') +
        '</b>'
    ) +
    workRead('木模的下沿磨掉了一小块漆，像有人经常把额头抵在那儿。') +
    button(
      'nightOp',
      'peephole',
      'peephole',
      '◌',
      'aria-label="俯身从下沿检修孔看过去" title="漆面磨白的小孔"'
    )
  );
}
const NIGHT_LINES = [
  /* Each witness hears and recognizes different phrases. */
  {
    key: 'cup',
    who: 0,
    label: '那只凉茶杯是谁的？',
    line: '「问谁拍的照片，就老老实实问照片。」程荻把杯口盖好，却把照片往你手边推了两寸。她的拇指始终没碰纸边。'
  },
  {
    key: 'edge',
    who: 0,
    label: '把照片放平，请她摸一摸纸边',
    line: '「摸这里，硬的朝外，软的朝里。这张我洗过，可拿来时就只这么大。你看，裁口上还沾着一道蓝铅。问拍照片的事，我是不能应的。」她把洗和拍两个字念得很开。'
  },
  {
    key: 'who',
    who: 0,
    label: '是谁说亲眼看过窗前那一刻？',
    line: '「你想把我填在哪一栏？如果是站在暗房那一栏，就给我支笔。若是站在坡上的那一栏，你填进去，我也要拿橡皮擦掉。」'
  },
  {
    key: 'basket',
    who: 1,
    label: '看看他手里的竹篮',
    line: '阿笙把篮子翻过来。「顶上挨着窗沿，底上挨着门槛。照片那晚搁在两个篮底中间，我在门口接的是篮子。不是有人跑进来，把相机朝我手里一拍。」'
  },
  {
    key: 'flash',
    who: 1,
    label: '坡上真的亮过闪光灯吗？',
    line: '「坡上雨大，什么都白。至于那一下白是什么，您让我答，我还是只能答不知道。您想想，一个人在门槛底下换鞋，怎么看见坡顶呢？」'
  },
  {
    key: 'basketA',
    who: 0,
    need: 'basket',
    label: '提一提门槛上的两个篮底',
    line: '「那就对得上了。上面那个篮子是我的，底破了一只眼。我接篮时才把片子抽出来。送来的已经是纸片。」她在你的手绘平面图上圈了后门。',
    token: '篮底'
  },
  {
    key: 'blueB',
    who: 1,
    need: 'edge',
    label: '请他认认纸口的蓝铅',
    line: '阿笙捏了捏指尖：「师父那支铅，总把虎口弄得蓝汪汪。我用过。你要有铅，我能给你描门道，两笔就行。」他放下补到一半的竹篾。'
  },
  {
    key: 'draw',
    who: 1,
    need: 'blueB',
    label: '把蓝铅递过去，让他描裁口',
    line: '他顺纸口轻轻一抹。先落下来的是一条直边，再是一道斜切。「这个角是我剪的。剪掉的是晒相框的黑边，底片可没经我的手。」两根线恰好错开一个指甲尖。',
    token: '纸边'
  },
  {
    key: 'proof',
    who: 0,
    need: 'draw',
    label: '给她看刚描好的两道线',
    line: '「老窄框，才会把纸片冲出这样的边。」她从照片袋的夹层取出一张全幅接触印样。黑边果然还在，原片角下的日期早于门口这番交接。',
    token: '原片'
  },
  {
    key: 'frameB',
    who: 1,
    need: 'proof',
    label: '谁把接触印样留在袋里？',
    line: '「师父说，往后有人来问你，拿得出原片就拿，拿不出也别瞎认亲。」阿笙将新编的竹条折了个弯，门口的雨声一下近了。'
  },
  {
    key: 'home',
    who: 0,
    need: 'proof',
    label: '把茶杯推回她手边',
    line: '程荻把杯子搁回窗台那小块干地方。「写进记录的是你想问的。」她看了看你手里的本子，「那天还有我自己想记住的。」'
  }
];
const TALK_LABELS = ['程荻亲手接到', '阿笙亲手做过', '直接留下画幅'],
  TALK_EVIDENCE = ['篮底', '纸边', '原片'];
function talkNight(g) {
  const who = ['程荻', '阿笙'][g.speaker],
    tokens = NIGHT_LINES.filter((x) => x.token && g.heard.includes(x.key)).map((x) => x.token);
  return (
    '<div class="interview-scene"><span class="tea-cup"></span><span class="tea-cup"></span><span class="tea-cup chipped"></span><b>照相馆 · 雨还在下</b></div>' +
    workRow(
      [0, 1]
        .map((i) => nightOp('speak.' + i, '坐到' + ['程荻', '阿笙'][i] + '身边', g.speaker === i))
        .join('')
    ) +
    '<blockquote class="witness-line">' +
    (g.line || (g.speaker ? '「您先坐。我这篮子还差个底。」' : '「别用手摁照片，轻轻拿纸边就行。」')) +
    '</blockquote><div class="dialog-topics">' +
    NIGHT_LINES.filter((x) => x.who === g.speaker && (!x.need || g.heard.includes(x.need)))
      .map((x) => nightOp('say.' + x.key, x.label, g.heard.includes(x.key)))
      .join('') +
    '</div>' +
    (tokens.length
      ? '<h4>桌上留下的三份记录</h4>' +
        workRow(tokens.map((v) => '<b>' + v + '</b>').join('')) +
        TALK_LABELS.map((label, i) =>
          nSelect(
            'note.' + i,
            label,
            ['留空', ...tokens],
            [-1, ...tokens.map((t) => TALK_EVIDENCE.indexOf(t))],
            g.marks[i]
          )
        ).join('') +
        workRow(nightOp('talkSeal', '请两人分别签认'))
      : '') +
    '<div class="close-notebook">' +
    nightOp('notebook', '暂时合上记录本') +
    '</div>'
  );
}
const POST_ROOMS = ['借物柜台', '晾纸间', '退件格', '窗边印台'],
  POST_COLS = ['松', '榆', '槐', '柏'],
  POST_ROWS = ['一', '二', '三', '四'],
  FACES = ['我', '给', '取', '留', '还'];
function postNight(g) {
  const tab = workRow(POST_ROOMS.map((s, i) => nightOp('room.' + i, s, g.room === i)).join('')),
    bag = workRead('手边　' + (g.bag.join('　／　') || '一张空白调查条'));
  let pane = '';
  if (g.room === 0)
    pane =
      '<article class="archive-leaf"><small>失物借用簿</small><h3>值班员的两张薄片</h3><p>方眼片给账房齐行用，红胶片用来看有两个底色的废邮票。老夏在盒底写：「两张不要分开借，总有人只看见旧地址。」</p></article>' +
      workRow(
        nightOp('take.red', g.bag.includes('红胶片') ? '红胶片在手边' : '借红胶片') +
          nightOp('take.mesh', g.bag.includes('方眼片') ? '方眼片在手边' : '借方眼片')
      );
  if (g.room === 1) {
    const chars = ['柏', '松', '二', '榆', '四', '槐', '一', '三', '松', '榆', '柏', '二'];
    pane =
      '<div class="post-sheet' +
      (g.red ? ' filtered' : '') +
      (g.mesh ? ' squared' : '') +
      '">' +
      chars
        .map(
          (x, i) =>
            '<i class="' +
            ([5, 7].includes(i) ? 'cell-stamp' : '') +
            '"><s>' +
            '松四柏二'[i % 4] +
            '</s><b>' +
            x +
            '</b></i>'
        )
        .join('') +
      '</div>' +
      workRow(
        nightOp('film.red', '覆红胶片', g.red, g.bag.includes('红胶片') ? '' : 'disabled') +
          nightOp('film.mesh', '覆方眼片', g.mesh, g.bag.includes('方眼片') ? '' : 'disabled')
      ) +
      workRead(
        g.red && g.mesh
          ? '红墨褪下，基准孔圈出两字，自左向右读是「槐　三」。'
          : g.mesh
            ? '方眼定了格，红蓝两行仍压在一起。'
            : g.red
              ? '蓝墨共十二字，边缘留有两个基准孔。'
              : '账纸压着几层颜色，看得懂的反倒像废字。'
      );
  }
  if (g.room === 2)
    pane =
      '<div class="post-drawers">' +
      Array.from({ length: 16 }, (_, k) =>
        nightOp(
          'drawer.' + k,
          POST_COLS[k % 4] + POST_ROWS[Math.floor(k / 4)],
          g.col === k % 4 && g.row === Math.floor(k / 4)
        )
      ).join('') +
      '</div>' +
      workRead(g.note || '十六个退件格有深有浅。每个把手都能拉开，找到当年那一格，也得有办法认出它。') +
      (g.bag.includes('退件联')
        ? button(
            'nightOp',
            'lining',
            'drawer-lining',
            '<span>⌞</span>',
            'aria-label="抬起抽屉底纸，看看磨低的里壁" title="底纸有一角折得比别处低"'
          )
        : '');
  if (g.room === 3)
    pane = g.bag.includes('退件联')
      ? '<article class="post-glass ' +
        (g.back ? 'back' : '') +
        '"><small>压在玻璃上的背印</small><b>留　给　我</b></article>' +
        workRow(nightOp('turnPost', '贴窗翻面', g.back)) +
        workRead(
          g.back
            ? '透光后看清三个铅字正面。从左至右排回印台，让这封信在原格等候。'
            : '纸上铅字是反的。窗台边还留着三格活动字模。'
        ) +
        '<div class="post-stamp">' +
        g.stamp
          .map((v, i) =>
            nightOp(
              'stamp.' + i,
              FACES[v],
              false,
              'aria-label="轮换第 ' + (i + 1) + ' 枚铅字，当前 ' + FACES[v] + '"'
            )
          )
          .join('') +
        '</div>' +
        workRow(nightOp('postSeal', '压印，归回原格'))
      : workRead('窗台上有块玻璃和三格铅字。先找回那张退件联。');
  return tab + bag + '<section class="post-work">' + pane + '</section>';
}
function nightAction(action, v) {
  const e = current();
  if (action === 'secretPage') {
    if (state.hiddenPages.includes(Number(v)) || (Number(v) === 4 && state.foundSupper))
      openModal({ type: 'secretPage', n: Number(v) }, true);
    return true;
  }
  if (action === 'leafVerso' && e?.type === 'secretPage') {
    e.verso = !e.verso;
    renderModal();
    return true;
  }
  if (action === 'nightOpen') {
    const n = Number(v);
    if (Number.isInteger(n) && n >= 0 && n < 4 && n <= state.stage)
      openModal({ type: 'night', n, message: '' });
    return true;
  }
  if (e?.type !== 'night') return false;
  const n = e.n,
    g = nightState(n);
  if (action === 'nightInspect') {
    e.inspect = true;
    e.message = '';
    renderModal();
    return true;
  }
  if (action === 'nightHint') {
    const counter = n === 0 && g.foldReleased && !e.readIndex && !g.done ? 'foldHint' : 'hint';
    g[counter] = Math.min(3, (g[counter] || 0) + 1);
    persist();
    mountNight(true);
    return true;
  }
  if (action !== 'nightOp') return false;
  const [op, a] = v.split('.'),
    i = Number(a),
    msg = (s) => {
      e.message = s;
      announce(s);
    };
  e.message = '';
  if (n === 0) {
    switch (op) {
      case 'card':
        g.card = i;
        if (!g.opened.includes(i)) g.opened.push(i);
        break;
      case 'rivet':
        if (g.card === 7) {
          findNightSecret(n);
          return true;
        }
        break;
      case 'supper':
        if (g.query.replace(/\s/g, '') === '饭还温着') {
          state.foundSupper = true;
          persist();
          renderMain();
          openModal({ type: 'secretPage', n: 4 }, true);
          return true;
        }
        break;
      case 'file':
        if (g.card >= 0) g.slots[i] = g.card;
        break;
      case 'toIndex':
        e.readIndex = true;
        break;
      case 'fold': {
        if (!g.foldReleased || g.folds.length >= 3) break;
        const p = creasePaper(g.folds);
        if (
          !['west', 'east', 'north', 'south'].includes(a) ||
          (['west', 'east'].includes(a) ? p[0].length : p.length) < 2
        )
          break;
        g.folds.push(a);
        materialSound('paper');
        g.foldCell = -1;
        g.foldLevel = 0;
        break;
      }
      case 'unfold':
        if (g.folds.length) materialSound('paper');
        g.folds.pop();
        g.foldCell = -1;
        g.foldLevel = 0;
        break;
      case 'leaf':
        g.foldCell = i;
        g.foldLevel = 0;
        break;
      case 'lift': {
        const stack = creasePaper(g.folds).flat()[g.foldCell];
        if (stack) g.foldLevel = wrNum(g.foldLevel + i, 0, stack.length - 1);
        break;
      }
      case 'foldSeal': {
        const paper = creasePaper(g.folds),
          stack = paper.flat()[g.foldCell];
        if (!foldReady(paper)) msg('方纸还没有叠出东摊的原封。检查折痕从哪一边吃进去。');
        else if (stack?.slice().reverse()[g.foldLevel] !== pinLeaf)
          msg('封面合上了，夹层里的原领联仍待取印。可以翻开每格的纸层。');
        else {
          finishNight(n);
          return true;
        }
        break;
      }
      case 'indexSeal': {
        const fail = g.slots.findIndex((t, k) => NIGHT_INDEX[t]?.role !== k);
        if (fail >= 0)
          msg(
            [
              '担保栏需要当夜经手人亲自留下的路签。',
              '修补栏需要能对上两颗锔钉的实物账。',
              '时间栏要看真正盖章领回的一联。'
            ][fail]
          );
        else {
          if (!g.foldReleased) {
            g.foldReleased = true;
            g.folds = [];
            g.foldCell = -1;
            g.foldLevel = 0;
          }
          e.readIndex = false;
          e.revisitFold = true;
          persist();
          renderModal();
          return true;
        }
        break;
      }
    }
  }
  if (n === 1) {
    switch (op) {
      case 'view':
        g.view = i;
        break;
      case 'peephole':
        if (g.prints.length === 0)
          msg('小孔只透进一线灰光。可先把离窗最近的木片摆回原处，试拓一张对齐的观测片。');
        else {
          findNightSecret(n);
          return true;
        }
        break;
      case 'compare': {
        const diff = g.pos.findIndex(
          (p, k) =>
            2 * p + (g.view - 1) * g.depth[k] !==
            2 * SIGHT_TARGET.pos[k] + (g.view - 1) * SIGHT_TARGET.depth[k]
        );
        if (diff >= 0) msg(SIGHT_NAMES[diff] + '的边缘还没有重叠。换个窗口看看，错在横位还是远近。');
        else {
          if (!g.prints.includes(g.view)) g.prints.push(g.view);
          if (g.prints.length === 3) {
            finishNight(n);
            return true;
          }
          msg('这扇窗的底边刻度完全吻合，已留下拓片。');
        }
        break;
      }
    }
  }
  if (n === 2) {
    switch (op) {
      case 'speak':
        g.speaker = i;
        g.line = '';
        g.last = '';
        break;
      case 'say': {
        const t = NIGHT_LINES.find(
          (x) => x.key === a && x.who === g.speaker && (!x.need || g.heard.includes(x.need))
        );
        if (!t) break;
        g.line = t.line;
        g.last = t.key;
        if (!g.heard.includes(a)) g.heard.push(a);
        break;
      }
      case 'notebook':
        if (g.speaker === 0 && g.last === 'home') {
          findNightSecret(n);
          return true;
        } else {
          g.line = g.speaker
            ? '阿笙继续编篮子。过了一会儿，他把散在你脚边的竹篾拢到一边。'
            : '程荻给你添了半杯水。有些闲话，要等该问的事都问完才说。';
        }
        break;
      case 'talkSeal':
        if (
          !['basketA', 'draw', 'proof'].every((k) => g.heard.includes(k)) ||
          !sameList(g.marks, [0, 1, 2])
        )
          msg('每份记录都要落回实际经手的人或物。可以拿刚听到的词去另一张椅子旁追问。');
        else {
          finishNight(n);
          return true;
        }
        break;
    }
  }
  if (n === 3) {
    const take = (s) => {
      if (!g.bag.includes(s)) g.bag.push(s);
    };
    switch (op) {
      case 'room':
        g.room = i;
        break;
      case 'take':
        take(a === 'red' ? '红胶片' : '方眼片');
        break;
      case 'film':
        if (a === 'red' && g.bag.includes('红胶片')) g.red = !g.red;
        if (a === 'mesh' && g.bag.includes('方眼片')) g.mesh = !g.mesh;
        break;
      case 'drawer':
        if (g.col !== i % 4 || g.row !== Math.floor(i / 4) || !g.note) materialSound('slide');
        g.col = i % 4;
        g.row = Math.floor(i / 4);
        if (i === 10 && g.mesh && g.red) {
          take('退件联');
          g.note = '槐三的纸带从铜把手里滑出来。背印反着，抽屉底纸有一角折得比别处低。';
        } else if (i === 10)
          g.note = '格里叠着好几张退件联。得先用晾纸间那份账纸核对行列，才认得该取哪张。';
        else
          g.note = [
            '里头剩下一只空火柴盒，盒上写着渡班的日期。',
            '木屉有淡淡樟脑味，一张空票沿着木纹卷起来。',
            '留在这里的是空的汇单夹，细绳还在。'
          ][i % 3];
        break;
      case 'lining':
        if (g.bag.includes('退件联') && g.col === 2 && g.row === 2) {
          findNightSecret(n);
          return true;
        } else msg('这格的底纸贴得很牢。');
        break;
      case 'turnPost':
        g.back = !g.back;
        break;
      case 'stamp':
        g.stamp[i] = (g.stamp[i] + 1) % FACES.length;
        break;
      case 'postSeal':
        if (!g.bag.includes('退件联') || !g.back || !sameList(g.stamp, [3, 1, 0]))
          msg('字模还印不出玻璃窗上那句正读的嘱咐。');
        else {
          finishNight(n);
          return true;
        }
        break;
    }
  }
  persist();
  mountNight(true);
  return true;
}
document.addEventListener('submit', (ev) => {
  if (ev.target.id !== 'catalogForm') return;
  ev.preventDefault();
  const g = nightState(0);
  g.query = document.getElementById('catalogQuery').value.trim().slice(0, 40);
  g.card = -1;
  current().message = '';
  persist();
  mountNight(true);
  document.getElementById('catalogQuery')?.focus({ preventScroll: true });
});
document.addEventListener('change', (ev) => {
  const f = ev.target.dataset?.nightField,
    e = current();
  if (!f || e?.type !== 'night') return;
  const g = nightState(e.n),
    [k, i] = f.split('.'),
    v = Number(ev.target.value);
  if (e.n === 1 && (k === 'pos' || k === 'depth')) {
    g[k][Number(i)] = v;
    g.prints = [];
  }
  if (e.n === 2 && k === 'note') g.marks[Number(i)] = v;
  e.message = '';
  persist();
  mountNight(true);
});
