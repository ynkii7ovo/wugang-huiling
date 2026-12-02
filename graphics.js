const media = (file) => (window.PACKED_MEDIA && window.PACKED_MEDIA[file]) || 'assets/' + file;
const icon = (name) =>
  '<canvas data-icon="' + name + '" width="48" height="48" aria-hidden="true"></canvas>';
const iconPaths = {
  globe: ['M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0z M3 12h18 M12 3c5 4 5 14 0 18-5-4-5-14 0-18z'],
  pencil: ['M5 18.8l1.1-4.9L16.7 3.3a1.5 1.5 0 0 1 2.1 0l1.9 1.9a1.5 1.5 0 0 1 0 2.1L10.1 17.9z M15.1 4.9l4 4 M6.1 13.9l4 4 M4 21h15.4'],
  lighthouse: [
    'M7.7 15.6 9.5 8.7h5l1.8 6.9 M8.4 8.6h7.2 M9.6 8.5V5.5h4.8v3 M8.8 5.3 12 2.6l3.2 2.7z M12 2.5v-1 M11.5 12.4h1 M2 17.7q2.5-2.1 5 0t5 0t5 0t5 0 M2 21q2.5-2.1 5 0t5 0t5 0t5 0 M2 7.7 6.7 6.4 M17.3 6.4 22 7.7 M3 4.3l3.5.5 M17.5 4.8l3.5-.5'
  ],
  desk: ['M3 3.5h7v7H3z M14 3.5h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
  folder: ['M2.5 7.5V5.8q0-1.4 1.4-1.4h5l2.1 2.5h8.6q1.6 0 1.6 1.5v2 M3 9h18.4l-1.9 10.3H4.4z'],
  note: ['M6 3.3h13v17.4H6z M3.5 6.2h4 M3.5 10.1h4 M3.5 14h4 M3.5 17.9h4 M11 8h5 M11 11.5h5 M11 15h3.4'],
  settings: [
    'M9.7 3.2h4.6l.6 2.3 2 .9 2-.8 2.2 3.8-1.6 1.6v2.1l1.6 1.6-2.2 3.8-2-.8-2 .9-.6 2.2H9.7l-.6-2.2-2-.9-2 .8-2.2-3.8 1.6-1.6V11L2.9 9.4l2.2-3.8 2 .8 2-.9z',
    'M15.2 12a3.2 3.2 0 1 0-6.4 0 3.2 3.2 0 1 0 6.4 0'
  ],
  wave: ['M2 11v2 M5.4 7.5v9 M8.7 4v16 M12 8v8 M15.3 2.5v19 M18.6 6v12 M22 10v4'],
  music: [
    'M9 16V6l11-2v10 M9 9l11-2 M9 16c0 2-2 3.2-4 3.2-1.5 0-2.3-.8-2.3-1.8 0-2 2.3-3.2 4.2-3.2 1.3 0 2.1.6 2.1 1.8 M20 14c0 1.9-1.9 3.1-4 3.1-1.3 0-2.2-.6-2.2-1.7 0-1.9 2.2-3 4.1-3 1.3 0 2.1.5 2.1 1.6'
  ],
  tape: [
    'M3 5h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V6q0-1 1-1z M6 19l1.4-4h9.2l1.4 4 M7 8a2 2 0 1 1 0 4 2 2 0 1 1 0-4 M17 8a2 2 0 1 1 0 4 2 2 0 1 1 0-4 M9 10h6'
  ],
  book: ['M3 4h7q2 0 2 2v15q0-2-3-2H3z M21 4h-7q-2 0-2 2v15q0-2 3-2h6z M5.5 8h3.6 M14.9 8h3.6'],
  photo: ['M3 4.5h18v15H3z M4 17l5-5 3.2 3.2 2.7-3.2 5 5 M14 8.4a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0'],
  file: ['M5 2.8h9.2L19 7.6v13.5H5z M14 3v5h5 M8 11.5h8 M8 15h8 M8 18.3h5'],
  jack: ['M6 3v5 M11 3v5 M4 8h9v2q0 4-4.5 4T4 10z M8.5 14v2q0 4 4.5 4h1q4.5 0 4.5-4v-3 M17 9h3v4h-3z'],
  ticket: ['M2.5 6.3h19v4.1q-3 .1-3 2t3 2v4.1h-19v-4.1q3-.1 3-2t-3-2z M14 6.6v2 M14 11.2v2 M14 15.8v2'],
  mail: ['M2.5 5.5h19v13h-19z M3 6l9 7 9-7'],
  play: ['M8 4.5 19 12 8 19.5z'],
  pause: ['M7 5h3v14H7z M14 5h3v14h-3z'],
  arrow: ['M3 12h17 M14 6l6 6-6 6'],
  upRight: ['M6 18 18 6 M7 6h11v11'],
  back: ['M20 12H4 M10 6l-6 6 6 6'],
  close: ['M5 5l14 14 M19 5 5 19'],
  check: ['M3.5 12.5 9.2 18 20.5 6'],
  lock: ['M5.5 10.3h13v10h-13z M8 10.3V7a4 4 0 1 1 8 0v3.3 M12 14v2.5'],
  bookmark: ['M6 3h12v18l-6-4.2L6 21z'],
  route: [
    'M5 6h8q5 0 5 4t-5 4H9 M5 3.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4 M6 11l-3 3 3 3 M9 14H3 M17 18.5h4'
  ],
  search: ['M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0 M15.2 15.2l5.6 5.6'],
  light: ['M7.5 14.2a6.7 6.7 0 1 1 9 0q-1.7 1.5-1.7 3.1H9.2q0-1.6-1.7-3.1z M9.5 20h5'],
  flip: [
    'M3.5 9q1.6-6 8.2-6Q18.5 3 21 9 M16.5 8.8H21V4.3 M20.5 15q-1.6 6-8.2 6Q5.5 21 3 15 M7.5 15.2H3v4.5'
  ],
  volume: ['M3 9h4l5-4v14l-5-4H3z M15 8q4 4 0 8 M18 5q6 7 0 14'],
  flag: ['M5 21V3 M5 4q4-2 8 0t7 0v9q-3 2-7 0t-8 0'],
  case: ['M3 6h18v14H3z M8 6V3.5h8V6 M3 11h18 M10 11v2h4v-2']
};
function drawIcons(root = document) {
  root.querySelectorAll('canvas[data-icon]').forEach((c) => {
    const name = c.dataset.icon,
      paths = iconPaths[name];
    if (!paths) return;
    c.width = 80;
    c.height = 80;
    const g = c.getContext('2d');
    g.scale(80 / 24, 80 / 24);
    g.strokeStyle = getComputedStyle(c).color;
    g.fillStyle = g.strokeStyle;
    g.lineWidth = name === 'lighthouse' ? 1.22 : 1.55;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    paths.forEach((d) => {
      const p = new Path2D(d);
      if (name === 'play' || name === 'pause') g.fill(p);
      else g.stroke(p);
    });
  });
}
function miniWave() {
  const bars = [3, 5, 11, 6, 15, 9, 19, 12, 7, 13, 17, 8, 12, 6, 9, 3];
  return (
    '<span class="mini-wave" aria-hidden="true">' +
    bars.map((v) => '<i style="--w:' + v + 'px"></i>').join('') +
    '</span>'
  );
}
