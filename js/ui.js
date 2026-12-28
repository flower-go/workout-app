// Small building blocks used on every screen.
import { h, html, useEffect, useRef, useState, useMemo } from '../vendor/preact-htm.js';
import { MOVES } from './poses.js';
import { draw, still, boxOf } from './figure.js';
import { have, useClip } from './clips.js';

export const RAINBOW = ['#FF4B3E', '#FF9500', '#F5BE00', '#1FB866', '#2F7BFF', '#9A4DFF'];
export const hue = i => RAINBOW[((i % 6) + 6) % 6];
// Private exercises bring their own movement (ex.move) from your data instead of poses.js.
// It ends up in the page as SVG, so only numbers and plain lower-case words are let through.
const plain = v => v == null || typeof v === 'boolean' || Number.isFinite(v) || (typeof v === 'string' && /^[a-z]+$/.test(v))
  || (typeof v === 'object' && Object.entries(v).every(([k, x]) => /^\w+$/.test(k) && plain(x)));
const moveOf = ex => MOVES[ex.id] || (Array.isArray(ex.move?.seq) && plain(ex.move) ? ex.move : null);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// The picture of an exercise: your photo, the drawn figure, or its first letter if it has neither.
export function Pic({ ex, color = hue(ex.id), moving, cls = '' }) {
  const ref = useRef(), m = moveOf(ex);
  const first = useMemo(() => (m && !ex.photo ? still(m) : ''), [ex.id, ex.photo]);
  useEffect(() => {
    if (!moving || !m || ex.photo || calm.matches) return;
    let id, last = 0; const t0 = performance.now();
    const step = t => { id = requestAnimationFrame(step); if (t - last < 30) return; last = t; if (ref.current) ref.current.innerHTML = draw(m, Math.max(0, t - t0) / 1000); };
    id = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(id); if (ref.current) ref.current.innerHTML = still(m); };
  }, [ex.id, ex.photo, moving]);
  if (ex.photo) return html`<img class=${'pic ' + cls} src=${ex.photo} alt="" />`;
  if (!m) return html`<div class=${'pic letter ' + cls} aria-hidden="true" style=${`--c:${color}`}>${ex.name.trim()[0]?.toUpperCase()}</div>`;
  return html`<svg ref=${ref} class=${'pic fig ' + cls} viewBox=${boxOf(m)} style=${`--c:${color}`} aria-hidden="true" dangerouslySetInnerHTML=${{ __html: first }}></svg>`;
}

// Your video if this exercise has one, otherwise (or when you switch) whatever is passed in as children: the drawing.
// The choice between video and drawing is remembered for all exercises.
const saved = () => { try { return localStorage.getItem('climber:show') !== 'drawing'; } catch { return true; } };
export function Show({ ex, off, children }) {
  const [film, set] = useState(saved), url = useClip(ex.id);
  if (!have.has(ex.id) || off) return children;
  const flip = () => { set(!film); try { localStorage.setItem('climber:show', film ? 'drawing' : 'video'); } catch { /* private mode */ } };
  return html`${film ? html`<div class="film">${url && html`<video key=${url} src=${url} muted loop playsinline autoplay=${!calm.matches} controls=${calm.matches} aria-label=${`Video: ${ex.name}`}></video>`}</div>` : children}
    <button class="link flip" onClick=${flip}>${film ? 'Show drawing' : 'Show video'}</button>`;
}

// The ring. parts: [from, to, colour] with positions from 0 to 1, clockwise from the top.
export function Ring({ parts, children }) {
  const R = 160, L = 2 * Math.PI * R;
  return html`<div class="ring"><svg viewBox="0 0 342 342" aria-hidden="true"><g transform="rotate(-90 171 171)">
    <circle cx="171" cy="171" r=${R} class="track" />
    ${parts.map(([a, b, c], i) => b > a && html`<circle key=${i} cx="171" cy="171" r=${R} stroke=${c} stroke-dasharray=${`${(b - a) * L} ${L}`} stroke-dashoffset=${-a * L} />`)}
  </g></svg><div class="in">${children}</div></div>`;
}

const ICONS = { today: 'M4 11l8-7 8 7v9H4z', decks: 'M4 7h12v13H4zM8 7V4h12v13h-4', exercises: 'M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10',
  back: 'M15 4l-8 8 8 8', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', x: 'M5 5l14 14M19 5L5 19', gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4v6M8 14v6', plus: 'M12 4v16M4 12h16', check: 'M4 12l6 6L20 6' };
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
export const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export { h, html, useEffect, useRef, useState, useMemo };
