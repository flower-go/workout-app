// Workout mode: one exercise at a time, a ring for the sets, a countdown for rests and holds.
import { html, useEffect, useRef, useState, Pic, Ring, Wreath, Show, Digits, hue, clock, RAINBOW } from './ui.js';
import { MOVES } from './poses.js';

let audio;
const unlock = () => { try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* no sound */ } };
function beep(f = 880, n = 2) {
  try { navigator.vibrate?.(n > 1 ? [180, 90, 180] : 60); } catch { /* not allowed */ }
  if (!audio) return;
  for (let i = 0; i < n; i++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.22; o.frequency.value = f; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.2); }
}

// s is the running workout: { items, i: which exercise, done: sets finished for each one, phase }
// An item with pause is a rest card from the deck: it starts by itself and then goes on to the next item.
// phase is null (your turn) or { k: 'rest' | 'ready' | 'hold', end: time in ms, total: seconds }.
export function Workout({ s, setS, exOf, onLeave, onFinish }) {
  const [now, tick] = useState(Date.now()), handled = useRef(0);
  const it = s.items[s.i], ex = exOf(it.id), done = s.done[s.i], ph = s.phase;
  const real = s.items.filter(x => !x.pause).length, nth = Math.max(1, s.items.slice(0, s.i + 1).filter(x => !x.pause).length), c = hue(nth - 1); // rest cards don't count
  const left = ph ? Math.max(0, Math.ceil((ph.end - now) / 1000)) : it.secs || 0;
  const phase = (k, total) => ({ k, total, end: Date.now() + total * 1000 });

  function setDone() {
    unlock();
    const d = s.done.map((n, k) => (k === s.i ? n + 1 : n)), last = d[s.i] >= it.sets;
    if (last && s.i === s.items.length - 1) return onFinish({ ...s, done: d, phase: null });
    setS({ ...s, done: d, i: last ? s.i + 1 : s.i, phase: it.rest && !(last && s.items[s.i + 1].pause) ? phase('rest', it.rest) : null });
  }
  const endRest = () => (it.pause ? setDone() : setS({ ...s, phase: null }));
  function move(by) { const i = s.i + by; if (i < 0) return; if (i >= s.items.length) return onFinish({ ...s, phase: null }); setS({ ...s, i, phase: null }); }

  useEffect(() => { if (it.pause && !ph) setS({ ...s, phase: phase('rest', it.secs) }); }, [s.i, ph]);
  useEffect(() => { if (!ph) return; tick(Date.now()); const t = setInterval(() => tick(Date.now()), 200); return () => clearInterval(t); }, [ph?.end]);
  useEffect(() => {
    if (!ph || now < ph.end || handled.current === ph.end) return;
    handled.current = ph.end;
    if (ph.k === 'rest') { beep(); endRest(); }
    if (ph.k === 'ready') { beep(1100, 1); setS({ ...s, phase: phase('hold', it.secs) }); }
    if (ph.k === 'hold') { beep(660); setDone(); }
  }, [now]);
  useEffect(() => { // keep the screen on
    let lock; const get = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {}); };
    get(); document.addEventListener('visibilitychange', get);
    return () => { document.removeEventListener('visibilitychange', get); lock?.release?.(); };
  }, []);

  const resting = it.pause || ph?.k === 'rest', share = ph ? Math.max(0, Math.min(1, (ph.end - now) / 1000 / ph.total)) : 1;
  const next = it.pause ? s.items[s.i + 1] : it; // what comes after this rest
  const gap = it.sets > 1 ? 0.006 : 0;
  const parts = ph && ph.k !== 'ready' ? [[0, share, c]] : Array.from({ length: Math.min(done, it.sets) }, (_, k) => [k / it.sets + gap, (k + 1) / it.sets - gap, c]);
  const say = x => (/^[\d–-]+$/.test(x.reps) ? `${x.reps} reps` : x.reps), reps = say(it);
  const setNo = Math.min(done + 1, it.sets);
  return html`<main class="work">
    <div class="bar"><span>Exercise ${nth} of ${real}</span><button class="link" onClick=${onLeave}>Leave</button></div>
    <div class="strip">${Array.from({ length: real }, (_, k) => html`<i key=${k} style=${k < nth ? `background:${hue(k)}` : ''}></i>`)}</div>
    <${Show} key=${ex.id} ex=${ex} off=${!!ph}>${resting ? html`<${Wreath} key="rest" grown=${1 - share}><div class="count" role="timer"><b><${Digits} t=${left < 60 ? left : clock(left)} /></b></div><//>` : html`<${Ring} key="work" parts=${parts}>${ph?.k === 'ready'
      ? html`<div class="count" role="timer"><b><${Digits} t=${left} /></b><span>Get ready</span></div>`
      : html`<${Pic} key=${ex.id} ex=${ex} color=${c} cls=${ph?.k === 'hold' ? 'up' : ''} moving />${ph?.k === 'hold' && html`<div class="secs" role="timer"><${Digits} t=${left} /></div>`}`}<//>`}<//>
    ${resting ? html`<div class="what"><h1>Rest</h1>${next && html`<p class="sub">Next: ${exOf(next.id).name}</p><p class="sub">${next.sets > 1 ? `Set ${next === it ? setNo : 1} of ${next.sets}, ` : ''}${say(next)}</p>`}</div>`
      : html`<div class="what"><h1>${ex.name}</h1><p class="dose">${reps}</p>${it.sets > 1 && html`<p class="sub">Set ${setNo} of ${it.sets}</p>`}
        <details key=${ex.id}><summary>How to do it</summary>${ex.how ? html`<ol>${ex.how.map(t => html`<li>${t}</li>`)}</ol>` : ''}${ex.cue && html`<p>${ex.cue}</p>`}</details></div>`}
    <div class="foot">${resting
      ? html`<div class="two"><button class="soft" onClick=${() => setS({ ...s, phase: { ...ph, end: ph.end + 30000, total: ph.total + 30 } })}>+30 s</button><button class="go" onClick=${endRest}>Skip rest</button></div>`
      : ph ? html`<button class="go" onClick=${() => setS({ ...s, phase: null })}>Stop</button>`
      : it.secs ? html`<button class="go" onClick=${() => { unlock(); setS({ ...s, phase: phase('ready', 4) }); }}>Start ${it.secs} s</button>`
      : html`<button class="go" onClick=${setDone}>${it.sets > 1 ? 'Set done' : 'Done'}</button>`}
      <div class="ends"><button class="link" disabled=${!s.i} onClick=${() => move(-1)}>Previous</button><button class="link" onClick=${() => move(1)}>${s.i === s.items.length - 1 ? 'Finish here' : 'Skip exercise'}</button></div></div>
  </main>`;
}

// The card before the first exercise: a reminder to start the training on your watch.
// It belongs to the running workout (s.watch), not to the deck, so it is not an exercise and is not in the history.
// The time of the workout is counted from the tap.
export function Watch({ s, setS, onLeave }) {
  return html`<main class="work">
    <div class="bar"><span>${s.name}</span><button class="link" onClick=${onLeave}>Leave</button></div>
    <div class="strip">${s.items.filter(x => !x.pause).map((_, k) => html`<i key=${k}></i>`)}</div>
    <${Ring} parts=${[]}><svg class="pic watch" viewBox="0 0 120 120" aria-hidden="true"><path d="M44 31L48 8H72L76 31M44 89L48 112H72L76 89M92 53V67" /><rect x="30" y="30" width="60" height="60" rx="17" /><path class="start" d="M53 48L73 60L53 72z" /></svg><//>
    <div class="what"><h1>Start your watch</h1><p class="sub">Switch on the training on your watch first.</p></div>
    <div class="foot"><button class="go" onClick=${() => { unlock(); setS({ ...s, watch: false, at: Date.now() }); }}>Watch is on</button></div>
  </main>`;
}

export function Done({ entry, week, children, onClose }) {
  const n = entry.items.filter(x => x[1] > 0).length, nth = week.filter(Boolean).length;
  const pic = [...entry.items].reverse().find(x => x[1] > 0 && MOVES[x[0]]);
  return html`<main class="work mid"><h1 class="big">Done.</h1>
    <${Ring} parts=${RAINBOW.map((c, i) => [i / 6, (i + 1) / 6 + 0.001, c])}><${Pic} ex=${{ id: pic ? pic[0] : 34, name: '' }} color="var(--ink)" moving /><//>
    <p class="dose">${n} ${n === 1 ? 'exercise' : 'exercises'} in ${entry.mins} min. ${nth > 1 ? `You trained on ${nth} days this week.` : 'First workout this week.'}</p>
    ${children}<div class="foot"><button class="go" onClick=${onClose}>Close</button></div></main>`;
}
