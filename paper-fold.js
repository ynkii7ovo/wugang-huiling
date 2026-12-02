/* Each signed square records which face is upward. The last item is the top leaf. */
function creasePaper(moves) {
  let paper = Array.from({ length: 4 }, (_, y) => Array.from({ length: 8 }, (_, x) => [1 + y * 8 + x]));
  for (const side of moves) {
    const h = paper.length,
      w = paper[0].length,
      across = side === 'west' || side === 'east';
    if ((across ? w : h) < 2) continue;
    const newH = across ? h : h / 2,
      newW = across ? w / 2 : w;
    paper = Array.from({ length: newH }, (_, y) =>
      Array.from({ length: newW }, (_, x) => {
        let sx = x,
          sy = y,
          mx = x,
          my = y;
        if (side === 'west') {
          sx = x + newW;
          mx = newW - 1 - x;
        }
        if (side === 'east') {
          mx = w - 1 - x;
        }
        if (side === 'north') {
          sy = y + newH;
          my = newH - 1 - y;
        }
        if (side === 'south') {
          my = h - 1 - y;
        }
        return paper[sy][sx].concat(
          paper[my][mx]
            .slice()
            .reverse()
            .map((v) => -v)
        );
      })
    );
  }
  return paper;
}
const foldedReceipt = creasePaper(['west', 'south', 'east']);
const faceStamps = new Map(foldedReceipt.flat().map((stack, i) => [stack.at(-1), '归还东摊'[i]]));
const pinLeaf = foldedReceipt[1][0].slice().reverse()[4];
const faceGlyph = (v) =>
  faceStamps.get(v) || '禾井贝汀瓦斗蒲石水鸟巷山尺巾桥麦'[Math.abs(v * 7 + (v < 0 ? 3 : 0)) % 16];
function foldReady(paper) {
  return (
    paper.length === 2 &&
    paper[0].length === 2 &&
    paper
      .flat()
      .map((c) => faceGlyph(c.at(-1)))
      .join('') === '归还东摊'
  );
}
function foldNight(g) {
  const p = creasePaper(g.folds),
    w = p[0].length,
    h = p.length,
    stack = p.flat()[g.foldCell],
    leaf = stack?.slice().reverse()[g.foldLevel];
  const record =
    leaf === pinLeaf
      ? '圆孔压住半枚指印，背面有夜班的燕尾。孔缘是向外翻起的，印泥留在递回东摊的那一面。'
      : leaf
        ? '纸纤维平整，可以再挑开下一层。'
        : '先点一格，看看它叠了几层。';
  const grid = p
    .flat()
    .map((s, i) =>
      button(
        'nightOp',
        'leaf.' + i,
        'fold-cell' + (g.foldCell === i ? ' active' : ''),
        '<small>' +
          gridName(i % w, Math.floor(i / w)) +
          '</small><b>' +
          faceGlyph(s.at(-1)) +
          '</b><em>' +
          s.length +
          ' 层</em>',
        'aria-label="查看 ' + gridName(i % w, Math.floor(i / w)) + '，印字 ' + faceGlyph(s.at(-1)) + '"'
      )
    )
    .join('');
  const dirs = [
    ['west', '把左沿折过去'],
    ['east', '把右沿折回来'],
    ['north', '把上沿折下来'],
    ['south', '把下沿折上去']
  ];
  return (
    '<article class="archive-leaf"><small>收回三联后 · 包碗的旧方纸</small><h3>把旧折痕压回去</h3><p>路签留的拇指印在左半张的背面。老栗则说，纸先变成方的，随后沾松脂的下沿才进了缝。领条上那对双燕停在右边，是最后合上的。</p><p>纸要折回四格小方包，封面从左到右是「归还东摊」。在夹层里找到带圆孔的原联，看看究竟哪一面沾着印泥。</p></article>' +
    '<div class="fold-sheet" style="--fold-cols:' +
    w +
    '">' +
    grid +
    '</div>' +
    workRow(
      dirs
        .map(([v, t]) =>
          nightOp(
            'fold.' + v,
            t,
            false,
            g.folds.length >= 3 || (['west', 'east'].includes(v) ? w : h) < 2 ? 'disabled' : ''
          )
        )
        .join('') + nightOp('unfold', '退回一道折痕', false, g.folds.length ? '' : 'disabled')
    ) +
    (stack
      ? workRow(
          '<b>从上数第 ' +
            (g.foldLevel + 1) +
            ' 层 ／ ' +
            stack.length +
            '</b>' +
            nightOp('lift.-1', '向上翻一层', false, g.foldLevel ? '' : 'disabled') +
            nightOp('lift.1', '向下挑一层', false, g.foldLevel + 1 < stack.length ? '' : 'disabled')
        )
      : '') +
    workRead(record) +
    workRow(nightOp('foldSeal', '给原领联取印') + nightOp('toIndex', '回查旧索引'))
  );
}
