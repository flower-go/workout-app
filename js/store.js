// Everything the app remembers. It uses the same storage keys and the same Drive file layout as the
// first version, so old data loads as it is. New things sit in extra fields next to the old ones.
import { BUILT_IN, CATEGORIES } from './exercises.js';
import { READY, START_ROTATION, RETIRED } from './decks.js';

const OLD = ['decks', 'completions', 'customExercises', 'suspendedIds'];
const read = (k, d) => { try { const v = localStorage.getItem('climber:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem('climber:' + k, JSON.stringify(v)); return true; } catch { return false; } };
const blank = () => ({ decks: [], completions: {}, customExercises: [], suspendedIds: [], history: [], rotation: [], deleted: {}, prefsAt: 0, seeded: [], categories: [], catsAt: 0 });

// Categories group the decks on the Decks screen. These three are always there (they can be renamed and moved);
// your own have a random id. The order of the list is the order on the screen; catsAt is when it last changed.
const CATS = [{ id: 'daily', name: 'Daily routines', updatedAt: 0 }, { id: 'mine', name: 'Your decks', updatedAt: 0 }, { id: 'strength', name: 'Strength', updatedAt: 0 }];
export const ownCat = c => !CATS.some(x => x.id === c.id);
// A deck without a category, or with one that was deleted, goes where it was before categories existed. So no deck can get lost.
export const catOf = (d, deck) => (d.categories.some(c => c.id === deck.cat) ? deck.cat : deck.daily ? 'daily' : deck.ready ? 'strength' : 'mine');
// Decks in this category get a button at the top of Today and stay out of the rotation.
export const isDaily = (d, deck) => catOf(d, deck) === 'daily';

// Fill in what is missing and add ready-made decks once. Never touches decks that are already there.
export function normalise(raw) {
  const d = { ...blank(), ...raw };
  for (const k of ['decks', 'customExercises', 'suspendedIds', 'history', 'rotation', 'seeded']) if (!Array.isArray(d[k])) d[k] = [];
  const seen = new Set();
  d.categories = [...(Array.isArray(d.categories) ? d.categories : []), ...CATS].filter(c => c && typeof c.id === 'string' && typeof c.name === 'string' && !seen.has(c.id) && seen.add(c.id));
  d.rotation = d.rotation.filter(id => !RETIRED.includes(id));
  if (RETIRED.includes(d.skipTo)) d.skipTo = null;
  d.decks = d.decks.filter(x => x && x.id && !RETIRED.includes(x.id)).map(x => (x.ready && !x.updatedAt && READY.find(r => r.id === x.id)) || ({ plan: {}, updatedAt: x.createdAt || 0, ...x, cardIds: Array.isArray(x.cardIds) ? x.cardIds : [] }));
  const isNew = !d.seeded.includes(START_ROTATION[0]);
  for (const r of READY) if (!d.seeded.includes(r.id)) {
    d.seeded = [...d.seeded, r.id];
    if (!d.deleted[r.id] && !d.decks.some(x => x.id === r.id)) d.decks = [...d.decks, r];
  }
  if (isNew && !d.rotation.length) d.rotation = START_ROTATION;
  return d;
}

export function loadAll() {
  const old = Object.fromEntries(OLD.map(k => [k, read(k, blank()[k])]));
  const more = read('v2', null);
  if (!more && OLD.some(k => read(k, null)) && !read('backup-v1', null)) {
    write('backup-v1', { ...old, exportedAt: new Date().toISOString() });
  }
  return normalise({ ...old, ...(more || {}) });
}
export function saveAll(d) {
  const { decks, completions, customExercises, suspendedIds, ...more } = d;
  return [write('decks', decks), write('completions', completions), write('customExercises', customExercises),
    write('suspendedIds', suspendedIds), write('v2', more)].every(Boolean);
}
export const session = { load: () => read('session', null), save: s => write('session', s) };
export const flag = { get: k => { try { return localStorage.getItem('climber:' + k); } catch { return null; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem('climber:' + k) : localStorage.setItem('climber:' + k, v); } catch { /* private mode */ } } };

// Join two copies (phone and Drive) so nothing is lost. The newer edit of the same deck or exercise wins.
export function merge(a, b) {
  a = { ...blank(), ...a }; b = { ...blank(), ...b };
  const deleted = { ...a.deleted };
  for (const [k, t] of Object.entries(b.deleted || {})) deleted[k] = Math.max(t, deleted[k] || 0);
  const join = (x, y, prefix) => {
    const m = new Map();
    for (const it of [...(x || []), ...(y || [])]) { const o = m.get(it.id); if (!o || (it.updatedAt || 0) > (o.updatedAt || 0)) m.set(it.id, it); }
    return [...m.values()].filter(it => !(deleted[prefix + it.id] >= (it.updatedAt || 0) && deleted[prefix + it.id]));
  };
  const prefs = (b.prefsAt || 0) > (a.prefsAt || 0) ? b : a, both = (a.prefsAt || 0) === 0 && (b.prefsAt || 0) === 0;
  // A newer copy of a deck may come from a file that knows nothing about categories. Then the deck stays in the one you chose.
  const cats = new Map([...b.decks, ...a.decks].filter(x => x?.cat).map(x => [x.id, x.cat]));
  const [first, second] = (b.catsAt || 0) > (a.catsAt || 0) ? [b, a] : [a, b]; // the side reordered last decides the order
  return normalise({
    ...b, ...a, deleted,
    decks: join(a.decks, b.decks, '').map(x => (x.cat || !cats.has(x.id) ? x : { ...x, cat: cats.get(x.id) })), customExercises: join(a.customExercises, b.customExercises, 'ex-'),
    categories: join(first.categories, second.categories, 'cat-'), catsAt: Math.max(a.catsAt || 0, b.catsAt || 0),
    history: join(a.history, b.history, 'h-').sort((p, q) => p.at - q.at),
    completions: { ...b.completions, ...a.completions },
    suspendedIds: both ? [...new Set([...a.suspendedIds, ...b.suspendedIds])] : prefs.suspendedIds,
    rotation: prefs.rotation?.length ? prefs.rotation : a.rotation, skipTo: prefs.skipTo, prefsAt: Math.max(a.prefsAt || 0, b.prefsAt || 0),
    seeded: [...new Set([...a.seeded, ...b.seeded])],
  });
}

// Put a deck in a new order and change nothing else: sets, reps and name stay. What the new order doesn't mention
// (a rest card, an exercise you added) stays right after the one it follows now. Exercises you removed don't come back.
export function reorder(deck, order) {
  const place = new Map(order.map((id, i) => [id, i])), groups = [{ at: -1, ids: [] }];
  for (const id of deck.cardIds) place.has(id) ? groups.push({ at: place.get(id), ids: [id] }) : groups.at(-1).ids.push(id);
  return { ...deck, cardIds: groups.sort((a, b) => a.at - b.at).flatMap(g => g.ids), updatedAt: Math.max(Date.now(), (deck.updatedAt || 0) + 1) };
}

// Put new exercises into a deck after a given one (or at the end, if that one isn't there) and change nothing else.
// What the deck already has is left alone, so the same file can be imported twice.
export function addCards(deck, { after, cardIds, plan = {} }) {
  const fresh = cardIds.filter(id => !deck.cardIds.includes(id)); if (!fresh.length) return deck;
  const at = deck.cardIds.indexOf(after) + 1 || deck.cardIds.length;
  return { ...deck, cardIds: deck.cardIds.toSpliced(at, 0, ...fresh), updatedAt: Math.max(Date.now(), (deck.updatedAt || 0) + 1),
    plan: { ...deck.plan, ...Object.fromEntries(fresh.filter(id => plan[id]).map(id => [id, plan[id]])) } };
}

// Rest cards: a deck may hold several, so there are 99 of them, each with its own id and its own time in the deck's plan.
// They are not exercises: they are not in the library, not counted, and not saved in the history.
export const RESTS = Array.from({ length: 99 }, (_, i) => ({ id: 900001 + i, name: 'Rest', rest: true }));
export const freeRest = deck => RESTS.find(r => !deck.cardIds.includes(r.id));
export const allExercises = d => [...BUILT_IN, ...d.customExercises];
export const newExerciseId = d => Math.max(100000, ...d.customExercises.map(e => e.id)) + 1;
export const uid = () => Math.random().toString(36).slice(2, 10);

// What one card means in one deck: the deck's own numbers, or a sensible start from the card's dose.
export function itemFor(deck, ex) {
  if (ex.rest) { const secs = deck.plan?.[ex.id]?.secs || 60; return { id: ex.id, sets: 1, reps: `${secs} s`, rest: 0, secs, pause: true }; }
  const p = deck.plan?.[ex.id] || {}, dose = ex.dose || '', m = dose.match(/^(\d+)(?:\s*[–-]\s*\d+)?\s*sec/i), calm = ex.category === 'Warm-Up' || ex.category === 'Mobility';
  const secs = 'secs' in p ? p.secs : p.reps ? 0 : m ? +m[1] : 0;
  return { id: ex.id, sets: p.sets || (calm ? 1 : 3), reps: secs ? `${secs} s` : p.reps || dose.replace(/\s*reps?$/i, '') || 'as many as feels good', rest: p.rest ?? (calm ? 10 : ex.category === 'Strength' ? 90 : 45), secs };
}
export const minutes = items => Math.max(1, Math.round(items.reduce((n, i) => n + i.sets * ((i.secs || 35) + 5 + i.rest), 0) / 60));

// The deck after the last one you did, going round the rotation.
export function nextDeck(d) {
  const has = id => d.decks.some(x => x.id === id && x.cardIds.length && !isDaily(d, x)), rot = d.rotation.filter(has);
  if (d.skipTo && has(d.skipTo)) return d.decks.find(x => x.id === d.skipTo);
  if (!rot.length) return d.decks.find(x => x.cardIds.length && !isDaily(d, x)) || null;
  const last = [...d.history].reverse().find(h => rot.includes(h.deckId));
  return d.decks.find(x => x.id === (last ? rot[(rot.indexOf(last.deckId) + 1) % rot.length] : rot[0]));
}

export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const names = { name: 'name', exercise: 'name', category: 'category', upperbody: 'upper', upper: 'upper', 'upper body': 'upper', legs: 'legs', leg: 'legs', core: 'core', mobility: 'mobility', dose: 'dose', 'reps / time': 'dose', 'reps/time': 'dose', reps: 'dose', cue: 'cue', notes: 'cue', note: 'cue' };
  const head = (rows.shift() || []).map(h => names[h.replace(/^\uFEFF/, '').trim().toLowerCase()]);
  const yes = v => /^(1|true|yes|x|y)$/i.test((v || '').trim());
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] || '']))).filter(o => o.name?.trim()).map(o => ({
    name: o.name.trim(), category: CATEGORIES.includes(o.category) ? o.category : 'Warm-Up', upper: yes(o.upper), legs: yes(o.legs), core: yes(o.core), mobility: yes(o.mobility), dose: (o.dose || '').trim(), cue: (o.cue || '').trim() }));
}
