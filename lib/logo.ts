/**
 * The MazraRobo logo as shapes, redrawn from the owner's picture.
 * Used by the site (components/site/Mark.tsx) and by studio/brand.mjs, which makes the icons and sharing pictures.
 */
export const MARK_BOX = '52 36 1724 1044';
export const WORD_BOX = '20 30 2060 254';

/** sprout: two leaves on two stems, the middle of the M */
export const LEAVES = [
  'M913 905V385C800 380 712 268 717 146Q718 136 728 136C850 136 960 224 960 352V905z',
  'M981 905V292C981 130 1112 28 1308 46Q1320 48 1320 60C1320 230 1195 372 1028 367V905z',
];
/** channels: three on the left, two on the right */
export const CHANNELS = [
  'M105 847H625C790 847 913 706 913 545H930V740L913 715C855 822 750 895 640 895H105z',
  'M77 937H655C760 937 848 878 913 774H930V880L913 858C855 938 765 986 660 986H73z',
  'M70 1024H690C765 1024 830 975 900 942L920 990C845 1026 775 1073 690 1073H68z',
  'M1030 908C1100 872 1150 847 1215 847H1722V896H1215C1155 896 1105 926 1035 957z',
  'M915 1000C950 1040 985 1055 1020 1055C1090 1055 1135 986 1235 986H1740L1744 935H1215C1125 935 1085 994 1020 1004z',
];
export const SAND = [
  'M316 519L385 435Q425 388 482 388H650Q685 388 715 405L895 513Q890 572 860 626L700 535Q668 519 640 519z',
  'M194 664L284 550Q294 538 310 538H635Q665 538 695 554L850 645Q822 698 778 736L690 682Q658 664 625 664z',
  'M70 812L166 696Q176 685 192 685H622Q652 685 680 700L757 751Q698 806 625 812z',
];
export const COPPER = [
  'M1049 500L1180 425Q1240 388 1290 388H1350Q1410 388 1450 435L1526 524H1245Q1215 524 1190 540L1049 633z',
  'M1049 655L1195 562Q1225 541 1255 541H1541L1642 665H1245Q1215 665 1190 681L1049 778z',
  'M1049 802L1195 710Q1228 685 1258 685H1661L1764 811H1200Q1130 811 1049 846z',
];
/** sensor nodes: x, y, outer and inner radius */
export const NODES = [
  [105, 879, 47, 27],
  [1723, 877, 47, 26],
  [973, 941, 84, 45],
];

/** MAZRAROBO. Drawn 6 units small and outlined with 12, which gives the soft corners. */
const A = (x: number) => `M${291 + x} 270L${390 + x} 42H${430 + x}L${523 + x} 270H${477 + x}L${457 + x} 221H${358 + x}L${338 + x} 270zM${409 + x} 100L${376 + x} 180H${442 + x}z`;
const R = (x: number) =>
  `M${743 + x} 42H${832 + x}C${885 + x} 42 ${917 + x} 70 ${917 + x} 113C${917 + x} 146 ${898 + x} 170 ${866 + x} 182L${922 + x} 270H${870 + x}L${819 + x} 188H${789 + x}V270H${743 + x}zM${789 + x} 80V149H${829 + x}C${855 + x} 149 ${868 + x} 136 ${868 + x} 114C${868 + x} 93 ${855 + x} 80 ${829 + x} 80z`;
const O = (x: number, rx: number) => {
  const e = (a: number, b: number) => `M${x - a} 156.5A${a} ${b} 0 1 0 ${x + a} 156.5A${a} ${b} 0 1 0 ${x - a} 156.5z`;
  return e(rx - 6, 118) + e(68, 75);
};
export const WORD = [
  'M29 42H74L153 161L232 42H275V270H229V128L168 221H140L75 128V270H29z',
  A(0),
  'M541 42H707V72L600 229H708V270H541V234L639 82H541z',
  R(0),
  A(643),
  R(443),
  O(1495.5, 122.5),
  'M1645 42H1745C1793 42 1815 68 1815 100C1815 125 1805 143 1783 152C1810 160 1824 178 1824 205C1824 245 1797 270 1750 270H1645zM1689 78V137H1739C1759 137 1769 126 1769 107C1769 89 1759 78 1739 78zM1689 173V236H1742C1764 236 1775 225 1775 204C1775 184 1764 173 1742 173z',
  O(1956, 120),
].join('');

export const COLOURS = { green: '#3d9046', sand: '#ccac83', copper: ['#8f4f2a', '#f3b077', '#a9623a', '#8f4f2a'], node: ['#eba56c', '#b8693a'] };

/** The mark as SVG text, for pictures and icons. */
export function markSvg(id: string, green: string = COLOURS.green) {
  const c = COLOURS.copper;
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="1049" y1="0" x2="1764" y2="0"><stop offset="0" stop-color="${c[0]}"/><stop offset=".38" stop-color="${c[1]}"/><stop offset=".72" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/></linearGradient><linearGradient id="${id}n" x2="1" y2="1"><stop stop-color="${COLOURS.node[0]}"/><stop offset="1" stop-color="${COLOURS.node[1]}"/></linearGradient></defs>
<path fill="${COLOURS.sand}" d="${SAND.join('')}"/><path fill="url(#${id})" d="${COPPER.join('')}"/><path fill="${green}" d="${LEAVES.join('')}${CHANNELS.join('')}"/>${NODES.map(([x, y, o, i]) => `<circle cx="${x}" cy="${y}" r="${o}" fill="url(#${id}n)"/><circle cx="${x}" cy="${y}" r="${i}" fill="${green}"/>`).join('')}`;
}
export const wordSvg = (fill: string = COLOURS.green) => `<path fill="${fill}" stroke="${fill}" stroke-width="12" stroke-linejoin="round" fill-rule="evenodd" d="${WORD}"/>`;
