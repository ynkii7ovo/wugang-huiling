const FIELD = [];
const sequence = (q, o, s, h, why) => ({ kind: 'sequence', q, o, s, h, why });
const selectSet = (q, o, s, h, why) => ({ kind: 'set', q, o, s, h, why });
const matching = (q, rows, o, s, h, why) => ({ kind: 'match', q, rows, o, s, h, why });
const answer = (q, s, h, why) => ({ kind: 'input', q, s, h, why });
const cite = (q, s, h, why) => ({ kind: 'cite', q, s, h, why });
const route = (q, o, s, h, why) => ({ kind: 'route', q, o, s, h, why });
const acts = [
  {
    name: '雨夜的时间',
    range: '报时站 · 晚报库 · 量水房 · 糖粥铺',
    note: '先把四处钟表放在同一条时间线上，再动值班簿上的铅笔字。'
  },
  {
    name: '没有门牌的岸线',
    range: '配线室 · 工具房 · 晒图室 · 候潮室',
    note: '一条线可以换地方，一座房子也可以换名字。用实物认路。'
  },
  {
    name: '窗与磁头',
    range: '试音间 · 照相馆 · 卫生所 · 转录间',
    note: '分清原物、倒影和抄件。只有知道声音从哪边来，才知道该听谁。'
  },
  {
    name: '两个位置',
    range: '校务室 · 售票房 · 评议室 · 投递处',
    note: '把遗失的名字放回椅子与石坡。替证人核对她真正授权的那句话。'
  }
];
