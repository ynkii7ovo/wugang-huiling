/* Pure rules shared by the workbenches and their displays. Minutes are in-game observations. */
const BENCH_IDS = Object.keys(OBJECTS);
const BENCH_TOTAL = 29;
function slidePlate(order, rail, step) {
  const slots = [0, 1, 2].map((i) => (rail < 3 ? rail * 3 + i : i * 3 + rail - 3)),
    result = order.slice();
  slots.forEach((id, i) => {
    result[slots[(i + step + 3) % 3]] = order[id];
  });
  return result;
}
const benchKeys = (n) => BENCH_IDS.filter((id) => id.charCodeAt(0) - 65 === n);
const sameList = (a, b) => Array.isArray(a) && a.length === b.length && a.every((x, i) => x === b[i]);
const sameSet = (a, b) => Array.isArray(a) && a.length === b.length && b.every((x) => a.includes(x));
const copies = (n, v) => Array.from({ length: n }, () => v);
const minuteLabel = (t) => {
  const day = ((t % 1440) + 1440) % 1440;
  return String(Math.floor(day / 60)).padStart(2, '0') + ':' + String(day % 60).padStart(2, '0');
};
const gridName = (x, y) => String.fromCharCode(65 + x) + (y + 1);
const signed = (x) => (x > 0 ? '+' + x : String(x));
function objectSeed(m) {
  switch (m.kind) {
    case 'clock':
      return { adjust: [0, 0, 0, 0] };
    case 'press':
    case 'mosaic':
      return { order: [...m.order], flip: [...m.flips], held: -1, mark: -1, seams: false };
    case 'tide':
      return { path: [0] };
    case 'grid':
      return { cells: m.rows.map(() => [-1, -1]), pencil: [], axis: 0 };
    case 'raking':
      return { sheet: 0, lamp: 0, spot: -1, prints: [] };
    case 'pipes':
      return { turns: copies(20, 0), lit: false };
    case 'load':
      return { carts: copies(m.cargo.length, -1) };
    case 'overlay':
      return { mirror: 0, turn: 0, dx: 0, dy: 0, mark: -1 };
    case 'relay':
      return { input: 1, section: 0, trials: [], labels: [-1, -1, -1] };
    case 'wave':
      return { factor: 100, offset: 0, pins: [null, null], cursor: 6, needle: 0 };
    case 'chain':
      return { strip: [], reject: [-1, -1] };
    case 'splice':
      return { strip: [], reject: -1 };
    case 'mask':
      return { turn: [0, 0, 0], solo: -1, mark: -1 };
    case 'tree':
      return { links: copies(6, -1), roots: [] };
    case 'balance':
      return { pans: [0, 0, 0, 0], trials: [], labels: [-1, -1] };
  }
}
function boardState(id) {
  let b = state.objects[id];
  if (!b || typeof b !== 'object') b = state.objects[id] = {};
  if (!b.draft || typeof b.draft !== 'object') b.draft = objectSeed(OBJECTS[id]);
  if (!Number.isInteger(b.hint)) b.hint = 0;
  return b;
}
function hearingState(n) {
  let b = state.hearings[n];
  if (!b || typeof b !== 'object')
    b = state.hearings[n] = { count: 0, pair: [], verdict: -1, hints: [0, 0, 0] };
  return b;
}
const benchCount = (n) => benchKeys(n).filter((id) => boardState(id).done === true).length;
const hearingDone = (n) => hearingState(n).count === 3;
function walkRoute(m, path) {
  let t = m.start,
    bag = false;
  const steps = [{ node: 0, t }];
  if (path[0] !== 0) return { ok: false, msg: '路线应从岸线亭出发。', t, bag, steps };
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      z = path[i],
      edge = m.edges.find(([u, v]) => (a === u && z === v) || (a === v && z === u));
    if (!edge) return { ok: false, msg: '两处之间没有直达的路。', t, bag, steps };
    if (edge[4] && bag)
      return { ok: false, msg: '手里托着湿纸，过不了这段梯。可撤回一步再规划。', t, bag, steps };
    const next = t + edge[2];
    if (edge[3] && next >= edge[3])
      return {
        ok: false,
        msg: '这段路要在 ' + minuteLabel(edge[3]) + ' 前走完，按当前路线会碰到落栏。',
        t,
        bag,
        steps
      };
    t = next;
    if (z === m.pickup && !bag) {
      bag = true;
      t++;
    }
    steps.push({ node: z, t });
  }
  return { ok: true, t, bag, steps };
}
function gridRuleWorks(cells, rule) {
  const [type, a, i, b, j, gap] = rule;
  const row = (c, v) => cells.findIndex((x) => x[c] === v);
  const p = row(a, i);
  if (p < 0) return false;
  if (type === 'at') return p === b;
  const q = row(b, j);
  if (q < 0) return false;
  if (type === 'same') return p === q;
  if (type === 'next') return p + 1 === q;
  if (type === 'diff') return p !== q;
  return Math.abs(p - q) === gap;
}
const directions = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0]
];
function pipeStartMasks(m) {
  const codes = copies(20, 0);
  function direction(a, b) {
    return b === a + 1 ? 1 : b === a - 1 ? 3 : b === a + 5 ? 2 : 0;
  }
  for (const route of m.paths)
    route.forEach((cell, i) => {
      const from = i ? direction(cell, route[i - 1]) : 3,
        to = i + 1 < route.length ? direction(cell, route[i + 1]) : 1;
      codes[cell] = (1 << from) | (1 << to);
    });
  return codes.map((code, i) => turnMask(code, m.shift[i]));
}
function turnMask(mask, n) {
  const a = n % 4;
  return ((mask << a) | (mask >> (4 - a))) & 15;
}
function tracePaper(m, turns, channel) {
  const masks = pipeStartMasks(m).map((mask, i) => turnMask(mask, turns[i]));
  let cell = channel ? 15 : 0,
    dir = 3;
  const trail = [];
  while (!trail.includes(cell)) {
    const v = masks[cell];
    if (!(v & (1 << dir))) return { trail, ok: false, stop: cell };
    trail.push(cell);
    const out = [0, 1, 2, 3].find((k) => k !== dir && v & (1 << k));
    if (out === undefined) break;
    const x = (cell % 5) + directions[out][0],
      y = Math.floor(cell / 5) + directions[out][1];
    if (x < 0 || x > 4 || y < 0 || y > 3)
      return {
        trail,
        stop: cell,
        ok: x === 5 && y === (channel ? 2 : 1) && trail.length === 8 && trail.includes(m.check[channel])
      };
    cell = y * 5 + x;
    dir = (out + 2) % 4;
  }
  return { trail, ok: false, stop: cell };
}
function projectPoint(p, g) {
  let [x, y] = p;
  if (g.mirror) x = 6 - x;
  for (let k = 0; k < g.turn; k++) [x, y] = [6 - y, x];
  return [x + g.dx, y + g.dy];
}
function relayTest(layout, input, section) {
  const [start, end] = [
    [0, 2],
    [1, 3],
    [0, 3]
  ][section];
  let a = input;
  for (const op of layout.slice(start, end)) {
    if (op === 0) a = ((a & 1) << 1) | ((a & 2) >> 1);
    if (op === 1 && a & 1) a |= 2;
    if (op === 2) a &= 2;
  }
  return a;
}
const relayLayouts = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0]
];
const lampText = (s) => ['都灭', '仅左灯', '仅右灯', '两灯都亮'][s];
const relayChoices = (trials) =>
  relayLayouts.filter((l) => trials.every((t) => relayTest(l, t.input, t.section) === t.result));
function pressEnds(m, g, index) {
  const row = m.strips[index];
  return g.flip[index] ? [row[1], row[0]] : [row[0], row[1]];
}
const hSeams = ['窗沿', '白雾', '石脊', '雨檐', '衣褶', '阶棱'];
const vSeams = ['灯丝', '细雨', '砂点', '影线', '水痕', '暗砖'];
function tileSeams(tile, flipped) {
  const x = tile % 3,
    y = Math.floor(tile / 3);
  const s = [
    y ? vSeams[(y - 1) * 3 + x] : '北框',
    x < 2 ? hSeams[y * 2 + x] : '东框',
    y < 2 ? vSeams[y * 3 + x] : '南框',
    x ? hSeams[y * 2 + x - 1] : '西框'
  ];
  return flipped ? [s[2], s[3], s[0], s[1]] : s;
}
function maskCounts(m, turns, solo = -1) {
  const count = copies(25, 0);
  m.layers.forEach((layer, i) => {
    if (solo >= 0 && solo !== i) return;
    for (const p of layer) {
      let [x, y] = p;
      for (let r = 0; r < turns[i]; r++) [x, y] = [4 - y, x];
      count[5 * y + x]++;
    }
  });
  return count;
}
function weighOutput(layout, pans) {
  const side = (i) => (pans[i] === 1 ? 1 : pans[i] === 2 ? -1 : 0);
  return Math.sign(side(layout[0]) - side(layout[1]));
}
const weightsPossible = (trials) =>
  [0, 1, 2, 3]
    .flatMap((h) => [0, 1, 2, 3].filter((l) => l !== h).map((l) => [h, l]))
    .filter((p) => trials.every((t) => weighOutput(p, t.pans) === t.result));
const scaleText = (x) => (x === 0 ? '天平持平' : x > 0 ? '左盘偏重' : '右盘偏重');
function validateObject(m, g) {
  switch (m.kind) {
    case 'clock': {
      const [a, b, c, d] = g.adjust;
      if (6 + a !== 0) return '校时灯的标准零点还没有扣住锅炉房的第一枚孔。';
      if (19 + a !== 16 + c) return '第一趟共同拉铃，锅炉钟和票窗仍落在不同分钟。';
      if (29 + c !== 22 + b) return '第二趟交接的票窗与卸车钟还不一致。';
      if (1432 + b !== 1429 + d) return '午夜前的同一把钥匙在两只钟上仍留下两个时刻。';
      break;
    }
    case 'press': {
      const edges = g.order.map((id) => pressEnds(m, g, id));
      if (edges[0][0] !== '首钉' || edges[5][1] !== '尾钉')
        return '先把左右框边安好。首钉和尾钉必须朝外。';
      const joint = edges.findIndex((v, i) => i < 5 && v[1] !== edges[i + 1][0]);
      if (joint >= 0) return '第 ' + (joint + 1) + '、' + (joint + 2) + ' 条之间的断口没有对上。';
      if (g.order.indexOf(2) > g.order.indexOf(3)) return '纸口虽然接上了，待字与返签的工序却倒了。';
      if (g.mark !== 3) return '纸样能合框。还需在第一次把「塔」写入标题的那一条取印。';
      break;
    }
    case 'tide': {
      const r = walkRoute(m, g.path);
      if (!r.ok) return r.msg;
      if (!r.bag) return '先到尺棚领出湿尺条。';
      if (g.path.at(-1) !== m.end) return '托板还没有交到收条窗。';
      if (r.t > m.deadline) return '送到时已过 02:16 的清点。撤回到分岔处改走另一条路。';
      break;
    }
    case 'grid': {
      if (g.cells.some((row) => row.includes(-1))) return '还有空格。可以先用划除矩阵留下排除项。';
      if ([0, 1].some((axis) => new Set(g.cells.map((row) => row[axis])).size !== 4))
        return '同一栏出现了两次相同的物件或地点。';
      if (!m.rules.every((rule) => gridRuleWorks(g.cells, rule)))
        return '这套归位与证签里的前后位置或同物关系相冲突。逐条对照，可在矩阵打叉。';
      break;
    }
    case 'raking':
      if (![0, 2].every((x) => g.prints.includes(x)))
        return '门卫与家中的两张原印尚未取全。找到凸起的纸痕，沿合适的光向取印。';
      break;
    case 'pipes':
      if (!tracePaper(m, g.turns, 0).ok || !tracePaper(m, g.turns, 1).ok)
        return '两路还没分别穿过验线印抵达指定线尾。试着送光，看最后亮在哪一格。';
      break;
    case 'load': {
      if (g.carts.includes(-1)) return '仍有器材没有装车。';
      for (let i = 0; i < 3; i++) {
        const ids = g.carts.map((c, k) => (c === i ? k : -1)).filter((k) => k >= 0);
        if (ids.length !== 2 || ids.reduce((s, k) => s + m.weight[k], 0) > m.cap[i])
          return m.carts[i] + ' 的凹槽数或载重不合。';
      }
      if (g.carts[0] !== 0 || g.carts[4] !== 2) return '首车的工具包与迟回库的热水壶有各自的交付时刻。';
      if (g.carts[1] !== g.carts[5] || g.carts[3] === g.carts[4])
        return '玻璃要有垫绳，粉笔要避开热水。';
      break;
    }
    case 'overlay': {
      const matches = m.points.filter((p, i) => sameList(projectPoint(p, g), m.target[i])).length;
      if (matches !== 3) return '三个永久点只合上 ' + matches + ' 个。留意翻面与旋转的次序。';
      if (g.mark !== m.answer[1] * 7 + m.answer[0]) return '方位已经对准。再把图钉落在七号窗的空方框。';
      break;
    }
    case 'relay': {
      const possible = relayChoices(g.trials);
      if (possible.length > 1)
        return '现有试验还容许 ' + possible.length + ' 种排列。换一个输入或接点进一步区分。';
      if (!sameList(g.labels, possible[0])) return '记录已经可以定案，但匣上的标签与这些灯向不一致。';
      break;
    }
    case 'wave':
      if (g.factor !== 80 || g.offset !== 6)
        return '两枚校准钉还没同时对上 2 秒与 6 秒。偏移每格为 0.20 秒。';
      if (g.pins.some((v) => v === null)) return '请在校正后的第二、第三个尖峰分别落针。';
      if (Math.abs(g.pins[0] - 7.74) > 0.105 || Math.abs(g.pins[1] - 9.25) > 0.105)
        return '针尖偏到了底噪或衰减尾巴。请对准两次短声的起音。';
      break;
    case 'mosaic': {
      for (let i = 0; i < 9; i++) {
        const edge = tileSeams(g.order[i], g.flip[g.order[i]]),
          x = i % 3,
          y = Math.floor(i / 3);
        if (
          (!x && edge[3] !== '西框') ||
          (!y && edge[0] !== '北框') ||
          (x === 2 && edge[1] !== '东框') ||
          (y === 2 && edge[2] !== '南框')
        )
          return '外框没有闭合。检查边片和倒片，必要时显示接缝。';
        if (x < 2 && edge[1] !== tileSeams(g.order[i + 1], g.flip[g.order[i + 1]])[3])
          return '第 ' + (y + 1) + ' 行的相邻画面断开了。';
        if (y < 2 && edge[2] !== tileSeams(g.order[i + 3], g.flip[g.order[i + 3]])[0])
          return '第 ' + (x + 1) + ' 列的上下接缝没有合拢。';
      }
      if (g.mark !== m.answer) return '原幅已拼好。请在较低石阶上标出后方那只拖着的鞋。';
      break;
    }
    case 'chain': {
      if (g.strip.length !== 5) return '交接链要有五张连续的原件。';
      const a = g.strip.map((i) => m.cards[i]);
      if (a[0][1] !== '起签' || a[4][2] !== '入柜') return '起签和入柜的位置仍不完整。';
      for (let i = 1; i < 5; i++)
        if (a[i - 1][2] !== a[i][1] || a[i - 1][3] >= a[i][3])
          return '第 ' + i + '、' + (i + 1) + ' 联的封印或时间无法接续。';
      if (!sameList(g.reject, [5, 6])) return '主链已接住。再分别辨明同刻另一袋与迟到的重抄件。';
      break;
    }
    case 'splice': {
      if (!g.strip.length) return '先从散带架取一段作起点。';
      const a = g.strip.map((i) => m.clips[i]);
      if (a[0][1] !== 2) return '切入点须落在母带第 2 秒。';
      for (let i = 1; i < a.length; i++)
        if (a[i - 1][4] !== a[i][3]) return '第 ' + i + ' 个接头的两端铅笔痕没有接上。';
      if (a.at(-1)[2] !== 10 || a.reduce((n, c) => n + c[2] - c[1], 0) !== 8)
        return '成品应为连续八秒，并保住第三响收尾。';
      if (g.reject !== m.intruder) return '八秒片头已接好。把后来才有的效果声挂进旁证格。';
      break;
    }
    case 'mask': {
      const target = maskCounts(m, m.key);
      if (!sameList(maskCounts(m, g.turn), target))
        return '留票的单孔与重孔还没同时重合。可暂时只看一层，找压在空白处的孔。';
      if (g.mark !== target.findIndex((v) => v > 1))
        return '三层方向正确。还需标出最靠上、同排最靠左的重孔。';
      break;
    }
    case 'tree':
      if (!sameList(g.links, m.key)) return '有一份衍生页继承不了母本的全部记号，或缺了它独有的增注。';
      if (!sameSet(g.roots, m.roots)) return '直接母本已接好，沿两条支路回到实际被采用的独立原件。';
      break;
    case 'balance': {
      const possible = weightsPossible(g.trials);
      if (possible.length !== 1)
        return '称量记录还能解释为 ' + possible.length + ' 种偏差。选能区分它们的一次上盘。';
      if (!sameList(g.labels, possible[0])) return '差重方向与称量记录冲突，复查多出和缺少的两封。';
      break;
    }
    default:
      return '未识别的原物。';
  }
  return '';
}
