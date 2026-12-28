// Small building blocks used on every screen.
import { h, html, useEffect, useRef, useState, useMemo } from '../vendor/preact-htm.js';
import { MOVES } from './poses.js';
import { draw, still, boxOf } from './figure.js';
import { have, useClip } from './clips.js';

export const RAINBOW = ['#FF4B3E', '#FF9500', '#F5BE00', '#1FB866', '#2F7BFF', '#9A4DFF'];
export const dayHue = () => hue((new Date().getDay() + 6) % 7); // the one colour of the day, for every screen except the workout
export const hue = i => RAINBOW[((i % 6) + 6) % 6];
// Private exercises bring their own movement (ex.move) from your data instead of poses.js.
// It ends up in the page as SVG, so only numbers and plain lower-case words are let through.
const plain = v => v == null || typeof v === 'boolean' || Number.isFinite(v) || (typeof v === 'string' && /^[a-z]+$/.test(v))
  || (typeof v === 'object' && Object.entries(v).every(([k, x]) => /^\w+$/.test(k) && plain(x)));
const moveOf = ex => MOVES[ex.id] || (Array.isArray(ex.move?.seq) && plain(ex.move) ? ex.move : null);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// The picture of an exercise: your photo, the drawn figure, or its first letter if it has neither.
// solo leaves out the faint second position.
export function Pic({ ex, color = hue(ex.id), moving, solo, cls = '' }) {
  const ref = useRef(), m = moveOf(ex);
  const first = useMemo(() => (m && !ex.photo ? still(solo ? { ...m, ghost: false } : m) : ''), [ex.id, ex.photo, solo]);
  useEffect(() => {
    if (!moving || !m || ex.photo || calm.matches) return;
    let id, last = 0; const t0 = performance.now();
    const step = t => { id = requestAnimationFrame(step); if (t - last < 30) return; last = t; if (ref.current) ref.current.innerHTML = draw(m, Math.max(0, t - t0) / 1000); };
    id = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(id); if (ref.current) ref.current.innerHTML = still(m); };
  }, [ex.id, ex.photo, moving]);
  if (ex.rest) return html`<svg class=${'pic ' + cls} viewBox="-4 0 80 80" aria-hidden="true"><path class="sprig" d="M20 62Q34 44 52 22" /><path class="leaf on" d="M27 53Q26 38 14 34Q14 48 27 53z" /><path class="leaf l1 on" d="M31 48Q46 54 56 45Q44 37 31 48z" /><path class="leaf l2 on" d="M40 37Q40 23 30 18Q28 31 40 37z" /></svg>`;
  if (ex.photo) return html`<img class=${'pic ' + cls} src=${ex.photo} alt="" />`;
  if (!m) return html`<div class=${'pic letter ' + cls} aria-hidden="true" style=${`--c:${color}`}>${ex.name.trim()[0]?.toUpperCase()}</div>`;
  return html`<svg ref=${ref} class=${'pic fig ' + cls} viewBox=${boxOf(m)} style=${`--c:${color}`} aria-hidden="true" dangerouslySetInnerHTML=${{ __html: first }}></svg>`;
}

// The drawing (children). If this exercise has your video, a tap switches between the two. It always starts with the drawing.
export function Show({ ex, off, children }) {
  const [film, set] = useState(false), url = useClip(film ? ex.id : null);
  if (!have.has(ex.id) || off) return children;
  return html`<button class="tap" aria-label=${film ? 'Back to the drawing' : `Show the video: ${ex.name}`} onClick=${() => set(!film)}><span class="stage">
    ${film ? html`<div class="film">${url && html`<video key=${url} src=${url} muted loop playsinline autoplay></video>`}</div>`
      : html`${children}<span class="play"><svg aria-hidden="true" width="12" height="14" viewBox="0 0 12 14"><path d="M0 0l12 7-12 7z" /></svg></span>`}</span></button>`;
}

// The ring. parts: [from, to, colour] with positions from 0 to 1, clockwise from the top.
export function Ring({ parts, children }) {
  const R = 160, L = 2 * Math.PI * R;
  return html`<div class="ring"><svg viewBox="0 0 342 342" aria-hidden="true"><g transform="rotate(-90 171 171)">
    <circle cx="171" cy="171" r=${R} class="track" />
    ${parts.map(([a, b, c], i) => b > a && html`<circle key=${i} cx="171" cy="171" r=${R} stroke=${c} stroke-dasharray=${`${(b - a) * L} ${L}`} stroke-dashoffset=${-a * L} />`)}
  </g></svg><div class="in">${children}</div></div>`;
}

// The rest timer: a wreath that grows from the top while you rest. grown goes from 0 to 1.
// Every leaf is [place on the circle 0–1, angle to the stem, length, shade]; the small irregularities are fixed, so it always looks the same.
const LEAVES = Array.from({ length: 38 }, (_, i) => [(i + 0.6) / 38, (i % 2 ? 1 : -1) * (34 + 9 * Math.sin(i * 2.3)), 23 + 5 * Math.sin(i * 1.7), i * 7 % 3]);
const FLOWERS = [[0.115, 9, 0], [0.3, -10, 1], [0.475, 10, 5], [0.69, -9, 2], [0.885, 9, 4]]; // [place, distance from the stem, rainbow colour]
export function Wreath({ grown, children }) {
  const R = 142, L = 2 * Math.PI * R, on = at => (at <= grown ? 'on' : '');
  return html`<div class="ring wreath"><svg viewBox="0 0 342 342" aria-hidden="true"><g transform="translate(171 171)">
    <g transform="rotate(-90)"><circle r=${R} class="track" /><circle r=${R} class="stem" stroke-dasharray=${`${grown * L} ${L}`} /></g>
    ${LEAVES.map(([at, turn, len, shade], i) => html`<g key=${i} transform=${`rotate(${at * 360}) translate(0 ${-R}) rotate(${turn})`}><path class=${`leaf l${shade} ${on(at)}`} d=${`M0 0Q${len * 0.42} ${-len * 0.3} ${len} 0Q${len * 0.42} ${len * 0.3} 0 0z`} /></g>`)}
    ${FLOWERS.map(([at, off, c]) => html`<g key=${'f' + c} transform=${`rotate(${at * 360}) translate(0 ${-R - off})`}><g class=${'flower ' + on(at)} style=${`fill:${RAINBOW[c]}`}>${[0, 72, 144, 216, 288].map(a => html`<ellipse key=${a} cy="-5" rx="3.7" ry="4.7" transform=${`rotate(${a})`} />`)}<circle class="heart" r="2.2" /></g></g>`)}
  </g></svg><div class="in">${children}</div></div>`;
}

const ICONS = { today: 'M4 11l8-7 8 7v9H4z', decks: 'M4 7h12v13H4zM8 7V4h12v13h-4', exercises: 'M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10',
  back: 'M15 4l-8 8 8 8', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', x: 'M5 5l14 14M19 5L5 19', more: 'M6 9l6 6 6-6', gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4v6M8 14v6', plus: 'M12 4v16M4 12h16', check: 'M4 12l6 6L20 6' };
export const Icon = ({ n, s = 22 }) => html`<svg class="icon" aria-hidden="true" width=${s} height=${s} viewBox="0 0 24 24"><path d=${ICONS[n]} /></svg>`;

export const Back = ({ to, title }) => html`<a class="back" href=${to}><${Icon} n="back" /> ${title}</a>`;

// Two taps for anything that deletes: the first tap changes the words, the second one does it.
export function Sure({ label, sure, onYes }) {
  const [on, set] = useState(false);
  useEffect(() => { if (on) { const t = setTimeout(() => set(false), 3500); return () => clearTimeout(t); } }, [on]);
  return html`<button class=${'plain' + (on ? ' warn' : '')} onClick=${() => (on ? onYes() : set(true))}>${on ? sure : label}</button>`;
}
export const Step = ({ label, value, show, onChange, step = 1, min = 0, max = 99 }) => html`<div class="step"><span>${label}</span>
  <button aria-label=${`Less: ${label}`} disabled=${value <= min} onClick=${() => onChange(Math.max(min, value - step))}>−</button><b>${show ?? value}</b>
  <button aria-label=${`More: ${label}`} disabled=${value >= max} onClick=${() => onChange(Math.min(max, value + step))}>+</button></div>`;
// Every digit gets the same width, so a countdown doesn't jump from side to side.
export const Digits = ({ t }) => [...String(t)].map((x, i) => (x === ':' ? x : html`<span key=${i} class="d">${x}</span>`));
export const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export { h, html, useEffect, useRef, useState, useMemo };
