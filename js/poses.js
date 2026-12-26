// The movement for each exercise id. The floor is at y = 180. People in side view face right.
import { solve } from './figure.js';
const G = 177;
const same = a => [a, a];
const side = o => ({ h: [100, 128], t: 0, ha: [[104, 125], [98, 125]], f: [[102, G], [98, G]], ...o });
const front = o => ({ h: [100, 128], t: 0, ha: [[83, 123], [117, 123]], f: [[93, G], [107, G]], ...o });
const circ = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
const TAU = Math.PI * 2;
const go = (a, b, up = 1, down = 1, hold = 0.35) => [[a, down, hold], [b, up, hold]];

// A straight body leaning on its hands: foot (or knee) fixed, shoulders r away from the hands.
function plank(pivot, hand, r, o = {}) {
  const len = o.knees ? 65 : 90, low = o.knees ? 25 : 50;
  const dx = hand[0] - pivot[0], dy = hand[1] - pivot[1], d = Math.hypot(dx, dy);
  const a = (len * len - r * r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, len * len - a * a)) * (o.under ? -1 : 1);
  const s = o.flip ? -1 : 1;
  const sh = [pivot[0] + (dx * a) / d + s * (dy * h) / d, pivot[1] + (dy * a) / d - s * (dx * h) / d];
  const u = [(sh[0] - pivot[0]) / len, (sh[1] - pivot[1]) / len], hip = [pivot[0] + u[0] * low, pivot[1] + u[1] * low];
  const p = { h: hip, t: Math.atan2(u[0], -u[1]) * 180 / Math.PI, ha: same(hand), f: same(pivot), ft: 80, ...o.p };
  if (o.knees) { p.k = same(pivot); p.f = same([pivot[0] - 22, pivot[1] - 10]); p.ft = 200; }
  return p;
}
const LOW = [22, 76, 140], TALL = [18, 14, 166], ANK = [40, 171], HND = [124, 178];
const up = (o = {}) => plank(ANK, HND, 37, o), dn = (o = {}) => plank(ANK, HND, 13, o);

// Hanging from the bar (y = 50), seen from the front.
const hang = (y = 128, o = {}) => ({ h: [100, y], ha: [[76, 50], [124, 50]], f: [[96, y + 46], [104, y + 46]], ...o });
const top = (o = {}) => hang(98, { f: [[96, 142], [104, 142]], ...o });
const BAR = { front: 1, view: TALL };
const squat = o => side({ h: [80, 152], t: 38, ha: same([140, 118]), f: [[100, G], [97, G]], ...o });
const deep = o => side({ h: [84, 160], t: 22, ha: same([118, 128]), f: [[102, G], [98, G]], ...o });
const deepF = o => front({ h: [100, 160], ha: [[96, 138], [104, 138]], f: [[82, G], [118, G]], k: [[74, 150], [126, 150]], ...o });
const bear = o => ({ h: [72, 148], t: 78, hd: -18, ha: same([112, 178]), f: same([48, 171]), ft: 70, ...o });
const crab = o => ({ h: [92, 156], t: -65, hd: 20, ha: same([46, 178]), f: same([124, G]), eb: [1, 1], ...o });
const kneel = o => ({ h: [86, 152], t: 0, ha: same([90, 148]), k: same([90, 175]), f: same([66, 175]), ft: 180, ...o });
const sitF = o => ({ h: [100, 168], ha: [[72, 177], [128, 177]], f: [[74, G], [126, G]], k: [[82, 150], [118, 150]], ...o });
const LEFT = { k: [[66, 173], [99, 175]], f: [[88, 177], [122, 177]] }, RIGHT = { k: [[101, 175], [134, 173]], f: [[78, 177], [112, 177]] };

// Sitting with straight legs from the side; bear crawl and high plank from the front. hot: the leg to colour.
const sit23 = foot => ({ h: [66, 168], t: -4, ha: [[52, 177], [84, 177]], f: [foot, [115, 170]], ft: -75, lst: 1 });
const bearF = (l, r, lf, rf) => ({ h: [(l + r) / 2, 144], tl: 6, ha: [[l - 12, 178], [r + 12, 178]], f: [[lf - 8, 174], [rf + 8, 174]], k: [[lf - 7, 163], [rf + 7, 163]] });
const plankF = o => ({ h: [100, 146], tl: 10, sw: 13, ha: [[85, 178], [115, 178]], k: [[94, 162], [106, 162]], f: [[92, 173], [108, 173]], e: [[82, 159], [118, 159]], ...o });

export const MOVES = {
  1: { front: 1, view: [22, 40, 156], seq: go(front({ ha: [[84, 124], [116, 124]], f: [[96, G], [104, G]] }), front({ h: [100, 133], ha: [[80, 58], [120, 58]], f: [[74, G], [126, G]] }), .45, .45, .05) },
  2: { seq: [[side({ f: [[110, 160], [97, G]], ha: [[92, 112], [122, 104]] }), .35, .02], [side({ f: [[100, G], [108, 160]], ha: [[122, 104], [92, 112]] }), .35, .02]], ghost: false },
  3: { seq: go(side({ ha: same([112, 122]) }), squat()) },
  4: { sec: 2.6, view: [24, 32, 154], fn: u => { const h = circ([100, 88], 37, u * TAU - 1.2); return side({ ha: [h, h] }); }, props: [['turn', [100, 88], 48]] },
  5: { sec: 2.4, view: [58, 58, 84], fn: u => side({ so: [5 * Math.sin(u * TAU), -5 * Math.cos(u * TAU)] }), props: [['turn', [100, 88], 17]] },
  6: { sec: 2, view: [66, 58, 84], fn: u => side({ ha: [[122, 100], [120, 98]], hand: [u * 360, u * 360 + 40] }), props: [['turn', [122, 100], 16]] },
  7: { sec: 2.2, view: [54, 90, 104], fn: u => side({ f: [[124, 156], [98, G]], ft: [28 * Math.sin(u * TAU) + 5, 0], ha: [[92, 126], [104, 124]] }), props: [['turn', [127, 157], 16]] },
  8: { front: 1, sec: 2.6, fn: u => { const x = 9 * Math.cos(u * TAU), y = 3 * Math.sin(u * TAU); return front({ h: [100 + x, 129 + y], t: -x * 1.3, ha: [[90 + x, 124 + y], [110 + x, 124 + y]], f: [[84, G], [116, G]] }); }, props: [['turn', [100, 129], 30, 9]] },
  9: { view: LOW, key: 1, seq: go({ h: [74, 152], t: 76, bow: -7, hd: -45, ha: same([113, 178]), f: same([49, 175]), ft: 180 }, { h: [74, 152], t: 76, bow: 9, hd: 50, ha: same([113, 178]), f: same([49, 175]), ft: 180 }, 1.4, 1.4) },
  10: { front: 1, key: 1, ghost: false, seq: [-1, 1].map(s => [front({ sw: 6, h: [100, 128], ha: [[100 - 28 + s * 6, 90], [100 + 28 + s * 6, 90]], ast: 1, f: [[86, G], [114, G]] }), 1, .2]).flatMap((x, i) => [x, [front({ sw: 10, ha: [[53, 90], [147, 90]], ast: 1, f: [[86, G], [114, G]] }), 1, 0]]), props: [['turn', [100, 128], 26, 7]] },
  11: { noGround: 1, view: [32, 42, 140], seq: go({ h: [80, 108], t: 90, ha: same([120, 145]), f: same([55, 133]), ft: 180, ast: 1 }, { h: [80, 108], t: 90, ha: [[120, 71], [120, 145]], f: same([55, 133]), ft: 180, ast: 1 }, 1.6, 1.6), props: [['mat', 38, 62, 128, 92]] },
  12: { front: 1, sec: 3.4, at: .14, view: [22, 32, 156], fn: u => { const c = circ([100, 90], 31, u * TAU - 1.57); return front({ ast: 1, ha: [[c[0] - 5, c[1]], [c[0] + 5, c[1]]] }); }, props: [['ball', 9], ['turn', [100, 90], 46]] },
  13: { sec: 2.8, at: .1, view: [24, 32, 154], fn: u => side({ ha: [circ([100, 88], 37, u * TAU - .8), circ([100, 88], 37, -u * TAU - 2.4)] }), props: [['turn', [100, 88], 48]] },
  14: { view: LOW, seq: go({ h: [90, 150], t: 6, ha: same([129, 108]), f: [[118, G], [58, 174]], ft: [0, 60] }, { h: [101, 153], t: 8, ha: same([129, 112]), f: [[118, G], [58, 174]], ft: [0, 60] }), props: [['wall', 131]] },
  15: { view: LOW, seq: go(deep({ ha: same([122, 132]) }), { h: [100, 151], t: 2, ha: same([122, 126]), f: same([86, 169]), ft: 65 }, 1.2, 1.2) },
  16: { key: 0, ghost: false, view: [54, 90, 100], seq: go(side({ h: [97, 128], t: 6, ft: -28 }), side({ h: [97, 128], t: 6, ft: -8 }), .8, .8, 1.4), props: [['arrow', [122, 176], [122, 160]]] },
  17: { key: 1, view: [42, 78, 112], seq: go(side({ ft: -26 }), side({ h: [106, 129], t: 14, ha: same([124, 122]), ft: -26 }), 1.2, 1.2, 1.2), props: [['box', 108, 171, 26, 9]] },
  18: { view: LOW, key: 0, ghost: false, seq: go(deep({ t: 18, ha: same([114, 134]) }), deep({ h: [84, 158], t: 14, ha: same([113, 131]) }), 1.4, 1.4) },
  19: { hot: 1, front: 1, view: LOW, seq: go(deepF(), deepF({ h: [97, 159], k: [[73, 150], [103, 174]], f: [[82, G], [121, 172]] }), 1.1, 1.1) },
  20: { front: 1, view: LOW, seq: go(deepF({ h: [88, 160], k: [[70, 150], [122, 154]] }), deepF({ h: [112, 160], ha: [[108, 138], [116, 138]], k: [[78, 154], [130, 150]] }), 1.3, 1.3), props: [['arrow', [88, 112], [116, 112]]] },
  21: { front: 1, view: [22, 62, 156], key: 0, ghost: 2, seq: [[front({ h: [78, 156], t: -4, ha: [[72, 134], [84, 134]], f: [[69, G], [131, G]] }), 1, .3], [front({ h: [100, 144], ha: [[94, 120], [106, 120]], f: [[69, G], [131, G]] }), 1, 0], [front({ h: [122, 156], t: 4, ha: [[116, 134], [128, 134]], f: [[69, G], [131, G]] }), 1, .3], [front({ h: [100, 144], ha: [[94, 120], [106, 120]], f: [[69, G], [131, G]] }), 1, 0]] },
  22: { view: LOW, seq: go(deep({ t: 40, ha: same([122, 177]) }), side({ h: [88, 131], t: 118, hd: 28, ha: same([122, 178]), f: [[100, G], [97, G]] }), 1.2, 1.2) },
  23: { hot: 0, view: LOW, ghost: 0, key: 1, seq: [[sit23([116, 172]), .5, .3], [sit23([108, 144]), .7, .1], [sit23([112, 188]), .7, .3], [sit23([108, 144]), .7, .1]], props: [['box', 92, 172, 20, 11]] },
  24: { front: 1, view: LOW, key: 0, ghost: false, seq: [[sitF(LEFT), .9, .4], [sitF(), .9, 0], [sitF(RIGHT), .9, .4], [sitF(), .9, 0]] },
  25: { hot: 1, front: 1, view: LOW, seq: go(sitF(LEFT), sitF({ ...LEFT, f: [[88, 177], [122, 160]] })), props: [['arrow', [136, 174], [136, 156]]] },
  26: { ...BAR, key: 0, ghost: false, seq: [[hang(), 1.5, 0], [hang(128, { h: [101.5, 128], f: [[99, 174], [107, 174]] }), 1.5, 0]], props: [['bar', 50]] },
  27: { ...BAR, seq: go(hang(129, { ast: 1 }), hang(121, { ast: 1 }), .8, .8, .8), props: [['bar', 50], ['arrow', [146, 78], [146, 94]], ['arrow', [54, 78], [54, 94]]] },
  28: { ...BAR, seq: go(hang(129, { ast: 1 }), hang(118, { ast: 1 }), .6, .6, .2), props: [['bar', 50], ['arrow', [146, 104], [146, 86]]] },
  29: { ...BAR, seq: go(hang(128, { f: [[98, 172], [102, 172]] }), top({ f: [[98, 142], [102, 142]] })), props: [['bar', 50], ['loop', [100, 50], 'fn']] },
  30: { ...BAR, seq: [[hang(128, { f: [[98, 172], [102, 172]] }), 1, .2], [top({ f: [[98, 142], [102, 142]] }), 1, 1.8]], props: [['bar', 50], ['loop', [100, 50], 'fn']] },
  31: { ...BAR, seq: [[hang(128, { f: [[98, 172], [102, 172]] }), 3.2, .2], [top({ f: [[98, 142], [102, 142]] }), .7, .2]], props: [['bar', 50], ['loop', [100, 50], 'fn'], ['arrow', [152, 78], [152, 118]]] },
  32: { ...BAR, seq: [[hang(), 3.6, .2], [top(), .5, .4]], props: [['bar', 50], ['arrow', [152, 78], [152, 118]]] },
  33: { ...BAR, seq: go(hang(), hang(112)), props: [['bar', 50]] },
  34: { ...BAR, seq: go(hang(), top()), props: [['bar', 50], ['arrow', [152, 118], [152, 78]]] },
  35: { view: TALL, seq: go({ h: [100, 126], t: 0, ha: same([102, 50]), f: [[102, 174], [98, 174]], ft: 60 }, { h: [102, 124], t: -14, ha: same([102, 50]), f: [[126, 134], [122, 136]], ft: 40 }), props: [['dot', [102, 50], 6]] },
  36: { view: [32, 58, 140], seq: go(plank([72, 175], [149, 104], 37, { p: { ft: 25 } }), plank([72, 175], [149, 104], 15, { p: { ft: 25 } })), props: [['wall', 152]] },
  37: { view: [26, 62, 140], seq: go(plank([48, 173], [134, 131], 37, { p: { ft: 50 } }), plank([48, 173], [134, 131], 14, { p: { ft: 50 } })), props: [['box', 122, 134, 40, 46]] },
  38: { view: LOW, seq: go(plank([44, 172], [128, 159], 37, { p: { ft: 65 } }), plank([44, 172], [128, 159], 14, { p: { ft: 65 } })), props: [['box', 114, 162, 40, 18]] },
  39: { view: LOW, seq: go(plank([62, 176], [122, 178], 36, { knees: 1 }), plank([62, 176], [122, 178], 14, { knees: 1 })) },
  40: { view: LOW, seq: [[up(), .6, .3], [dn(), 3.2, .3]], props: [['arrow', [152, 134], [152, 164]]] },
  41: { view: LOW, seq: go(up(), dn(), .9, .9) },
  42: { view: LOW, seq: go(up({ p: { bow: 3 } }), plank(ANK, HND, 29, { p: { ast: 1, bow: -2 } }), .7, .7), props: [['arrow', [106, 116], [106, 100]]] },
  43: { view: [26, 72, 140], seq: go({ h: [90, 126], t: 126, ha: same([143, 178]), f: same([68, 170]), ft: 60 }, { h: [95, 127], t: 140, ha: same([143, 178]), f: same([68, 170]), ft: 65 }) },
  44: { view: LOW, seq: [[up(), .8, .2], [dn(), .9, 1.8]] },
  45: { view: [26, 60, 140], seq: go(side(), side({ h: [92, 149], f: [[104, G], [52, 172]], ft: [0, 65], ha: [[96, 146], [90, 146]] })), props: [['arrow', [84, 100], [62, 100]]] },
  46: { view: [34, 60, 140], seq: go(side({ h: [84, 128], ha: [[88, 125], [82, 125]], f: [[86, G], [80, G]] }), side({ h: [112, 149], f: [[126, G], [74, 172]], ft: [0, 65], ha: [[116, 146], [110, 146]] })), props: [['arrow', [116, 92], [138, 92]]] },
  47: { view: [26, 60, 140], seq: go(side({ h: [93, 134], f: [[114, G], [66, 172]], ft: [0, 60], ha: [[97, 131], [91, 131]] }), side({ h: [93, 151], f: [[114, G], [66, 172]], ft: [0, 65], ha: [[97, 148], [91, 148]] })), props: [['arrow', [146, 100], [146, 124]]] },
  48: { view: [22, 56, 142], seq: go(side(), side({ h: [90, 129], t: 82, hd: -10, ha: same([130, 161]), f: [[92, G], [41, 124]], ft: [0, 95] }), 1.2, 1.2) },
  49: { key: 2, ghost: 0, view: [26, 52, 140], seq: [[squat(), 1, .1], [side(), .8, 0], [side({ h: [102, 119], f: [[102, 168], [98, 168]], ft: 48 }), .4, .5], [side(), .4, 0]] },
  50: { view: [26, 44, 148], seq: [[side({ h: [90, 142], t: 24, ha: [[86, 136], [84, 136]] }), .3, .05], [side({ h: [102, 118], t: 6, ha: same([124, 100]), f: [[100, 166], [96, 166]], ft: 45 }), .3, .02]] },
  51: { view: LOW, seq: go(crab({ h: [92, 162] }), crab({ h: [95, 149], t: -78, ha: [[44, 105], [50, 178]] }), 1, 1), props: [['arrow', [70, 98], [54, 90]]] },
  52: { view: LOW, ghost: false, seq: [[bear({ ha: [[122, 176], [104, 178]], f: [[42, 171], [56, 169]] }), .6, .05], [bear({ h: [76, 148], ha: [[108, 178], [124, 176]], f: [[58, 169], [46, 171]] }), .6, .05]] },
  53: { front: 1, view: LOW, key: 1, ghost: 0, seq: [[bearF(84, 100, 84, 100), .4, .1], [bearF(84, 118, 102, 100), .5, .1], [bearF(102, 118, 102, 118), .5, .1], [bearF(84, 118, 102, 100), 1.2, 0]], props: [['arrow', [82, 100], [118, 100]]] },
  54: { front: 1, view: LOW, key: 1, ghost: 0, seq: [[deepF({ h: [76, 158], t: 20, ha: [[100, 178], [126, 178]], f: [[60, G], [92, G]], k: [[52, 150], [98, 152]] }), .7, .15], [deepF({ h: [104, 132], t: 46, ha: [[100, 178], [126, 178]], f: [[86, 164], [112, 168]], k: [[84, 142], [118, 146]] }), .4, .05], [deepF({ h: [124, 158], t: -4, ha: [[112, 176], [136, 176]], f: [[108, G], [140, G]], k: [[100, 150], [148, 150]] }), .4, .3]], props: [['arrow', [84, 90], [120, 90]]] },
  55: { view: LOW, ghost: false, seq: [[deep({ h: [82, 156], t: 12, ha: same([112, 130]), f: [[108, G], [84, 173]], ft: [0, 40] }), .6, .1], [deep({ h: [86, 156], t: 12, ha: same([116, 130]), f: [[86, 173], [110, G]], ft: [40, 0] }), .6, .1]], props: [['arrow', [126, 104], [148, 104]]] },
  56: { view: LOW, ghost: false, seq: [[crab({ ha: [[40, 178], [54, 176]], f: [[130, G], [116, 172]] }), .6, .05], [crab({ h: [94, 155], ha: [[54, 176], [42, 178]], f: [[116, 172], [130, G]] }), .6, .05]] },
  57: { view: [30, 74, 146], seq: go({ h: [70, 151], t: 62, bow: 3, ha: same([112, 171]), k: same([66, 175]), f: same([42, 175]), ft: 180 }, { h: [87, 162], t: 84, ha: same([162, 171]), k: same([66, 175]), f: same([42, 175]), ft: 180 }, 1.5, 1.2), props: [['dot', 'hn', 8]] },
  58: { hot: 1, view: LOW, seq: go(up(), { ...up(), k: [[60, 163], [103, 163]], f: [ANK, [84, 173]] }), props: [['aim', 'en']] },
  59: { hot: 0, view: LOW, seq: go(up(), { ...up(), k: [[105, 153], [60, 163]], f: [[86, 165], ANK] }), props: [['aim', 'en']] },
  60: { hot: 0, front: 1, view: [40, 90, 120], seq: go(plankF(), plankF({ k: [[66, 150], [106, 162]], f: [[76, 167], [108, 173]] }), .8, .8, .4), props: [['aim', 'en']] },
  61: { view: [18, 72, 144], key: 1, ghost: 0, seq: [[deep({ h: [62, 158], t: 52, ha: same([112, 178]), f: [[78, G], [75, G]] }), .7, .3], [side({ h: [84, 128], t: 124, hd: 10, ha: same([114, 178]), f: [[84, 166], [80, 166]], ft: 40 }), .4, .05], [deep({ h: [92, 158], t: 26, ha: same([116, 172]), f: [[110, G], [106, G]] }), .35, .4]], props: [['arrow', [62, 98], [94, 98]]] },
  62: { front: 1, view: [46, 44, 108], seq: go(front({ e: [[77, 104], [119, 68]], ha: [[94, 114], [103, 82]] }), front({ e: [[77, 101], [121, 70]], ha: [[94, 110], [109, 55]] })), props: [['band', 'hn', 'hf']] },
  63: { front: 1, view: [46, 58, 108], seq: go(front({ e: [[86, 106], [114, 106]], ha: [[95, 108], [105, 108]] }), front({ e: [[86, 106], [114, 106]], ha: [[68, 104], [132, 104]] })), props: [['band', 'hn', 'hf']] },
  64: { view: [32, 44, 142], seq: go(kneel({ h: [86, 152], t: 6, ha: same([113, 84]) }), kneel({ h: [85, 151], t: -4, ha: same([98, 118]) })), props: [['band', [150, 50], 'hn'], ['dot', [150, 50], 5]] },
  65: { view: [26, 60, 140], seq: go(side({ ha: same([108, 124]) }), side({ h: [82, 131], t: 68, hd: -10, ha: same([110, 152]), f: [[98, G], [95, G]] })), props: [['band', 'hn', [104, 179]]] },
  1001: { view: [36, 58, 140], seq: go(side({ h: [92, 131], t: 4, ha: same([132, 99]) }), side({ h: [92, 131], t: -3, ha: same([106, 108]) })), props: [['band', [172, 104], 'hn'], ['dot', 'hn', 5]] },
  1002: { view: [28, 40, 146], seq: go(plank([142, 174], [70, 112], 37, { p: { ft: -60 } }), plank([142, 174], [70, 112], 14, { p: { ft: -60 } })), props: [['line', [70, 0], 'hn'], ['ring', 'hn']] },
  1003: { ...BAR, seq: [[hang(134, { f: [[92, 160], [108, 160]], ha: [[76, 50], [124, 50]] }), 1.6, .3], [top(), .45, .4]], props: [['bar', 50], ['box', 74, 164, 52, 16], ['arrow', [152, 118], [152, 78]]] },
  1004: { view: [12, 74, 146], seq: go({ h: [96, 170], t: -86, hd: 14, ha: same([92, 160]), f: same([116, 176]), ft: 10 }, { h: [96, 171], t: -74, hd: 16, bow: 3, ha: same([26, 148]), f: same([146, 158]), ft: 10 }, 1.2, 1.2, 1.6) },
  1005: { view: LOW, seq: go({ h: [96, 171], t: -92, ha: same([88, 177]), f: same([120, G]) }, { h: [90, 151], t: -123, hd: 32, ha: same([88, 177]), f: same([120, G]) }) },
  1006: { front: 1, sec: .75, at: 0, view: [18, 34, 164], fn: u => { const y = Math.max(0, Math.cos(u * TAU)) * 9; return front({ h: [100, 129 - y], ha: [[74, 118 - y * .4], [126, 118 - y * .4]], f: [[96, G - y], [104, G - y]], ft: 40 }); }, props: [['rope']] },
  1007: { view: TALL, seq: go({ h: [94, 128], t: 0, ha: same([100, 50]), f: same([128, 150]), ft: 35 }, { h: [88, 99], t: 8, ha: same([100, 50]), f: same([126, 128]), ft: 35, k: null }, 1, 1.6), props: [['dot', [100, 50], 6], ['box', 122, 158, 40, 5], ['box', 130, 158, 5, 24], ['box', 153, 158, 5, 24]] },
};
MOVES[1007].seq[1][0] = { h: [92, 98], t: 4, ha: same([100, 50]), f: same([126, 136]), ft: 45 };
