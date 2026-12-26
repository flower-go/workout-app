// Draws the little person. A pose says where the hips, hands and feet are;
// solve() works out elbows and knees, so arms and legs always keep their length.
//
// Pose fields: h hips [x,y] · t torso lean in degrees (0 upright, 90 forward)
//   ha hands [near, far] · f ankles [near, far] · e / k fixed elbows / knees (optional)
//   ft foot angle (0 = toes to the right, 90 = toes down) · hd head tilt · bow curve of the back
const TORSO = 40, ARM = 19, LEG = 25;
const rad = d => d * Math.PI / 180;

// Two-bone "inverse kinematics": given both ends of a limb, find the joint in the middle.
function joint(a, b, len, side, straight) {
  let dx = b[0] - a[0], dy = b[1] - a[1];
  const d = Math.hypot(dx, dy) || 0.001;
  dx /= d; dy /= d;
  if (d >= 2 * len || straight) {
    const r = Math.min(d, 2 * len);
    return { mid: [a[0] + dx * r / 2, a[1] + dy * r / 2], end: [a[0] + dx * r, a[1] + dy * r] };
  }
  const out = Math.sqrt(len * len - d * d / 4) * side;
  return { mid: [a[0] + dx * d / 2 + dy * out, a[1] + dy * d / 2 - dx * out], end: b };
}

export function solve(p, front) {
  const s = Math.sin(rad(p.t || 0)), c = -Math.cos(rad(p.t || 0)), T = p.tl ?? TORSO;
  const so = p.so || [0, 0];
  const sh = [p.h[0] + s * T + so[0], p.h[1] + c * T + so[1]];
  const sw = front ? (p.sw ?? 10) : 0, hw = front ? (p.hw ?? 6) : 0;
  const S = [[sh[0] - sw, sh[1]], [sh[0] + sw, sh[1]]], H = [[p.h[0] - hw, p.h[1]], [p.h[0] + hw, p.h[1]]];
  // Seen from the front, elbows always point outwards: that flips when the hands go above the shoulders.
  const out = y => (y < sh[1] ? 1 : -1);
  const eb = p.eb ?? (front ? [out(p.ha[0][1]), -out(p.ha[1][1])] : [-1, -1]), kb = p.kb ?? (front ? [-1, 1] : [1, 1]);
  const arms = [0, 1].map(i => p.e ? { mid: p.e[i], end: p.ha[i] } : joint(S[i], p.ha[i], ARM, eb[i], p.ast));
  const legs = [0, 1].map(i => p.k ? { mid: p.k[i], end: p.f[i] } : joint(H[i], p.f[i], LEG, kb[i], p.lst));
  const ha = rad((p.t || 0) + (p.hd || 0));
  const head = [sh[0] + Math.sin(ha) * 16, sh[1] - Math.cos(ha) * 16];
  return { hip: p.h, sh, S, H, arms, legs, head, ha, bow: [c * (p.bow || 0), -s * (p.bow || 0)],
    ft: Array.isArray(p.ft) ? p.ft : [p.ft || 0, p.ft || 0], hand: p.hand, toe: p.toe, front };
}

const mix = (a, b, u) => a == null ? b : b == null ? a : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], u))
  : typeof a === 'number' ? a + (b - a) * u : a;
const blend = (a, b, u) => { const o = {}; for (const k in { ...a, ...b }) o[k] = mix(a[k], b[k], u); return o; };
const ease = u => u * u * (3 - 2 * u);

// Where the movement is at time t (seconds). seq is a list of [pose, seconds to get there, seconds to stay].
export function poseAt(m, t) {
  if (m.fn) return m.fn((t / (m.sec || 3)) % 1);
  const total = m.seq.reduce((n, s) => n + s[1] + s[2], 0);
  t %= total;
  for (let i = 0; i < m.seq.length; i++) {
    const [pose, move, hold] = m.seq[i], prev = m.seq[(i + m.seq.length - 1) % m.seq.length][0];
    if (t < move) return blend(prev, pose, ease(t / move));
    t -= move;
    if (t < hold) return pose;
    t -= hold;
  }
  return m.seq[0][0];
}

// A limb. The 'near' ones get a thin outline in the background colour so they stay visible over the body.
const near = (pts, w, cls) => L(pts, w + 4.5, 'halo') + L(pts, w, cls);
const L = (pts, w, cls) => `<path class="${cls}" stroke-width="${w}" d="M${pts.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L')}"/>`;

function body(j) {
  const foot = i => { const a = rad(j.ft[i]), e = j.legs[i].end, d = j.front ? (i ? 4 : -4) : 10 * Math.cos(a);
    if (j.toe) return L([e, [e[0] + j.toe[i][0], e[1] + j.toe[i][1]]], 7, 'shoe'); // front view: where the toes are, seen from the ankle
    return L([e, [e[0] + d, e[1] + (j.front ? 1 : 10 * Math.sin(a))]], 7, 'shoe'); };
  const leg = i => (i && !j.front ? L : near)([j.H[i], j.legs[i].mid, j.legs[i].end], 11, j.hot === i ? 'leg hot' : i && !j.front ? 'leg far' : 'leg') + foot(i);
  const arm = i => { const a = j.arms[i]; let s = (i && !j.front ? L : near)([j.S[i], a.mid, a.end], 7.5, i && !j.front ? 'skin far' : 'skin');
    if (j.hand) { const q = rad(j.hand[i]); s += L([a.end, [a.end[0] + 8 * Math.cos(q), a.end[1] + 8 * Math.sin(q)]], 6, i && !j.front ? 'skin far' : 'skin'); }
    return s; };
  const m = [(j.hip[0] + j.sh[0]) / 2 + j.bow[0] * 2, (j.hip[1] + j.sh[1]) / 2 + j.bow[1] * 2];
  const p = q => q.map(n => n.toFixed(1)).join(' ');
  const torso = j.front
    ? `<path class="top solid" stroke-width="8" d="M${p(j.S[0])}L${p(j.S[1])}L${p(j.H[1])}L${p(j.H[0])}Z"/>`
    : `<path class="top" stroke-width="17" d="M${p(j.hip)}Q${p(m)} ${p(j.sh)}"/>`;
  const back = [-Math.cos(j.ha), -Math.sin(j.ha)], up = [Math.sin(j.ha), -Math.cos(j.ha)];
  const at = (x, y) => [j.head[0] + back[0] * x + up[0] * y, j.head[1] + back[1] * x + up[1] * y];
  const neck = L([j.sh, j.head], 6, 'skin');
  const head = j.front
    ? `<circle class="hair" cx="${j.head[0]}" cy="${j.head[1] - 1.5}" r="10.5"/>${j.back ? '' : `<circle class="face" cx="${j.head[0]}" cy="${j.head[1] + 1.5}" r="8"/>`}<circle class="hair" cx="${j.head[0]}" cy="${j.head[1] - 13}" r="4.5"/>`
    : `<circle class="hair" cx="${at(2, 1)[0]}" cy="${at(2, 1)[1]}" r="10"/><circle class="face" cx="${at(-2, -1.5)[0]}" cy="${at(-2, -1.5)[1]}" r="8"/><circle class="hair" cx="${at(12, 5)[0]}" cy="${at(12, 5)[1]}" r="4.8"/>`;
  return j.front ? leg(0) + leg(1) + neck + torso + head + arm(0) + arm(1)
    : arm(1) + leg(1) + leg(0) + neck + torso + head + arm(0);
}

function prop(o, j, p, u) {
  const at = r => Array.isArray(r) ? r : { hn: j.arms[0].end, hf: j.arms[1].end, sh: j.sh, hip: j.hip, kn: j.legs[0].mid,
    fn: j.legs[0].end, ff: j.legs[1].end, en: j.arms[0].mid, ef: j.arms[1].mid }[r];
  const [k, a, b, c, d] = o;
  switch (k) {
    case 'bar': return L([[48, a], [152, a]], 6, 'gear');
    case 'dot': { const q = at(a); return `<circle class="gearf" cx="${q[0]}" cy="${q[1]}" r="${b || 5}"/>`; }
    case 'box': return `<rect class="gearf" x="${a}" y="${b}" width="${c}" height="${d}" rx="3"/>`;
    case 'block': { const [x, y] = p.bk; return `<rect class="gearf" x="${x - a / 2}" y="${y - b / 2}" width="${a}" height="${b}" rx="2.5" transform="rotate(${p.ba || 0} ${x} ${y})"/>`; } // a yoga block that moves: bk is its centre, ba its angle
    case 'wall': return `<rect class="gearf" x="${a}" y="0" width="60" height="180"/>`;
    case 'line': return L([at(a), at(b)], 2.5, 'gear');
    case 'band': return L([at(a), at(b)], 3.5, 'band');
    case 'loop': { const q = at(b); return L([[a[0] - 5, a[1]], q, [a[0] + 5, a[1]]], 3.5, 'band'); }
    case 'ring': { const q = at(a); return `<circle class="gear" stroke-width="4" cx="${q[0]}" cy="${q[1]}" r="7"/>`; }
    case 'ball': { const x = (j.arms[0].end[0] + j.arms[1].end[0]) / 2, y = (j.arms[0].end[1] + j.arms[1].end[1]) / 2; return `<circle class="bandf" cx="${x}" cy="${y}" r="${a}"/>`; }
    case 'aim': { const q = at(a); return `<circle class="band" stroke-width="3" cx="${q[0]}" cy="${q[1]}" r="9"/>`; }
    case 'rope': { const s = j.arms[0].end, e = j.arms[1].end, y = 105 - 175 * Math.cos(2 * Math.PI * (u || 0)); return `<path class="band" stroke-width="3" d="M${s.join(' ')}C${s[0] - 34} ${y} ${e[0] + 34} ${y} ${e.join(' ')}"/>`; }
    case 'turn': { const q = at(a), r = b, ry = c || b; return `<path class="arrow" stroke-width="2.6" d="M${q[0] + r} ${q[1]}A${r} ${ry} 0 1 1 ${q[0]} ${q[1] - ry}"/><path class="arrowf" d="M${q[0]} ${q[1] - ry - 5}l8 5l-8 5z"/>`; }
    case 'arrow': { const [x, y] = a, [X, Y] = b, g = Math.atan2(Y - y, X - x) * 180 / Math.PI; return L([a, b], 2.6, 'arrow') + `<path class="arrowf" transform="translate(${X} ${Y}) rotate(${g})" d="M-1-5L8 0L-1 5z"/>`; }
    case 'mat': return `<rect class="gearf faint" x="${a}" y="${b}" width="${c}" height="${d}" rx="10"/>`;
  }
  return '';
}

const BEHIND = new Set(['bar', 'box', 'wall', 'mat', 'loop', 'line']);
export function draw(m, t) {
  const p = poseAt(m, t), j = Object.assign(solve(p, m.front), { hot: m.hot, back: m.back }), u = (t / (m.sec || 3)) % 1, pr = m.props || [];
  const render = list => list.map(o => prop(o, j, p, u)).join('');
  return (m.noGround ? '' : '<rect class="floor" x="-100" y="180" width="400" height="200"/>')
    + render(pr.filter(o => BEHIND.has(o[0]))) + body(j) + render(pr.filter(o => !BEHIND.has(o[0])));
}
// A still picture: faint starting position behind the main position.
export function still(m) {
  if (m.fn) return draw(m, (m.at ?? 0.12) * (m.sec || 3));
  const main = m.seq[m.key ?? 1], other = m.seq[m.ghost || 0][0];
  const one = { ...m, seq: [[main[0], 0, 1]] };
  const g = m.ghost === false || m.seq.length < 2 ? '' : `<g class="ghost">${body(Object.assign(solve(other, m.front), { back: m.back }))}</g>`;
  const s = draw(one, 0), cut = m.noGround ? 0 : s.indexOf('/>') + 2;
  return s.slice(0, cut) + g + s.slice(cut);
}
export const boxOf = m => (m.view || [30, 58, 140]).slice(0, 2).concat(m.view?.[2] || 140, m.view?.[2] || 140).join(' ');
