// The app itself: which screen is open, what the data is, and how it changes.
import { render } from '../vendor/preact-htm.js';
import { html, useEffect, useRef, useState, useMemo, Pic, Show, Icon, Back, Sure, Step, Ring, hue, dayHue } from './ui.js';
import { CATEGORIES, TRAINS } from './exercises.js';
import * as st from './store.js';
import { sync } from './drive.js';
import { Workout, Watch, Done } from './workout.js';
import { ready, saveClips, dropClip } from './clips.js';

const real = items => items.filter(i => !i.pause); // without the rest cards
const count = n => `${n} ${n === 1 ? 'exercise' : 'exercises'}`, dayKey = t => new Date(t).toDateString();
const monday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
const go = to => { location.hash = to; };

function useRoute() {
  const [r, set] = useState(location.hash.slice(1) || 'today');
  useEffect(() => { const f = () => { set(location.hash.slice(1) || 'today'); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
}

function App() {
  const route = useRoute(), [d, setD] = useState(st.loadAll), [s, setSess] = useState(st.session.load), [entry, setEntry] = useState(null);
  const [toast, setToast] = useState(''), [drive, setDrive] = useState({ on: !!st.flag.get('driveFileId'), dirty: !!st.flag.get('dirty'), busy: false, err: '' });
  const ref = useRef(d); ref.current = d;
  const busy = useRef(false);
  const wait = useRef(), timer = useRef(); // kept between renders, so a new message always cancels the old one's timer
  const say = t => { setToast(t); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 2600); };
  const put = next => { ref.current = next; setD(next); if (!st.saveAll(next)) say('This phone has no space left for the app. Remove some photos.'); };

  // Every change goes through here: save on the phone, then try Drive.
  function change(fn, prefs) {
    const next = { ...ref.current, ...fn(ref.current) };
    if (prefs) next.prefsAt = Date.now();
    put(next);
    if (st.flag.get('driveFileId')) { st.flag.set('dirty', '1'); setDrive(x => ({ ...x, dirty: true })); clearTimeout(wait.current); wait.current = setTimeout(() => runSync(false, true), 1200); }
  }
  async function runSync(ask, quiet) {
    if (busy.current) return; busy.current = true; setDrive(x => ({ ...x, busy: true, err: '' }));
    try {
      const joined = await sync(() => ref.current, ask), before = ref.current;
      put(st.merge(before, joined)); st.flag.set('dirty', null); setDrive({ on: true, dirty: false, busy: false, err: '' });
      if (!quiet) say('Synced with Google Drive');
    } catch (e) { setDrive(x => ({ ...x, busy: false, err: quiet ? '' : e.message })); }
    busy.current = false;
  }

  // Read a file made by this app (or for it) and add it to what is here.
  async function importFile(f) {
    say('Importing…');
    let x, clips, order, add;
    try { ({ clips, order, add, ...x } = JSON.parse(await f.text())); if (!['decks', 'customExercises', 'history'].some(k => Array.isArray(x[k])) && !order) throw 0; }
    catch { return say("That isn't data from this app"); }
    // Merging keeps the newer copy of a deck. But an empty deck here must never win over a full one from the file.
    const empty = new Set(ref.current.decks.filter(k => !k.cardIds.length).map(k => k.id));
    if (Array.isArray(x.decks)) x.decks = x.decks.map(k => (empty.has(k?.id) && k.cardIds?.length ? { ...k, updatedAt: Date.now() } : k));
    change(o => st.merge(o, x)); // exercises first, so they are safe even if the videos fail
    // order is { deck id: [exercise ids] }. It only moves exercises, so it works also when the deck was edited here later than the file was made.
    const sorted = ref.current.decks.filter(k => Array.isArray(order?.[k.id]) && k.cardIds.length);
    if (sorted.length) change(o => ({ decks: o.decks.map(k => (sorted.some(q => q.id === k.id) ? st.reorder(k, order[k.id]) : k)) }));
    // add is { deck id: { after, cardIds, plan } }: new exercises for a deck that is already here, again without touching the rest of it.
    const grown = ref.current.decks.filter(k => Array.isArray(add?.[k.id]?.cardIds));
    if (grown.length) change(o => ({ decks: o.decks.map(k => (grown.some(q => q.id === k.id) ? st.addCards(k, add[k.id]) : k)) }));
    let n = 0, full = false; try { n = await saveClips(clips); } catch { full = true; }
    go('today'); say(full ? "Imported, but the videos couldn't be saved here" : add && !grown.length ? "The deck for these exercises isn't here. You find them in Exercises" : grown.length ? `Added to ${grown[0].name}` : order && !sorted.length ? "The deck for this order isn't here" : sorted.length && !n ? `New order in ${sorted[0].name}` : n ? `Imported with ${n} videos` : 'Imported and joined with what you had');
  }
  const exs = useMemo(() => st.allExercises(d), [d.customExercises]), byId = useMemo(() => new Map([...exs, ...st.RESTS].map(e => [e.id, e])), [exs]);
  const itemsOf = deck => deck.cardIds.map(id => byId.get(id)).filter(Boolean).map(e => st.itemFor(deck, e));
  const setS = x => { st.session.save(x); setSess(x); };
  const saveDeck = deck => change(x => ({ decks: x.decks.some(k => k.id === deck.id) ? x.decks.map(k => (k.id === deck.id ? { ...deck, updatedAt: Date.now() } : k)) : [...x.decks, { ...deck, updatedAt: Date.now() }] }));

  function start(deck, mode = 'full') {
    let items = itemsOf(deck);
    if (mode === 'easy') items = items.map(i => ({ ...i, sets: Math.min(i.sets, 2) }));
    if (mode === 'one') items = [items.find(i => !['Warm-Up'].includes(byId.get(i.id).category) && i.sets > 1) || real(items)[0]];
    setS({ deckId: deck.id, name: deck.name, mode, items, i: 0, done: items.map(() => 0), phase: null, watch: true, at: Date.now() }); go('workout');
  }
  function finish(x) {
    setS(null);
    if (!x.done.some((n, k) => n && !x.items[k].pause)) { say('Nothing done, so nothing was saved'); return go('today'); }
    const e = { id: st.uid(), deckId: x.deckId, name: x.name, mode: x.mode, at: Date.now(), mins: Math.max(1, Math.round((Date.now() - x.at) / 60000)), items: x.items.map((i, k) => [i.id, x.done[k]]).filter((_, k) => !x.items[k].pause) };
    change(o => ({ history: [...o.history, e], skipTo: null }), true); setEntry(e); go('done');
  }
  const days = new Set(d.history.map(x => dayKey(x.at))), m = monday();
  const week = [0, 1, 2, 3, 4, 5, 6].map(i => { const t = new Date(m); t.setDate(t.getDate() + i); return days.has(t.toDateString()); });
  const ctx = { d, change, say, exs, byId, itemsOf, saveDeck, start, week, drive, runSync, importFile, put, setS, session: s };

  const [name, arg] = [route.split('-')[0], route.slice(route.indexOf('-') + 1)];
  if (!['today', 'ex'].includes(name)) listOpen = false;
  if (name === 'workout' && s?.watch) return html`<${Watch} s=${s} setS=${setS} onLeave=${() => go('today')} />`;
  if (name === 'workout' && s && s.items.every(i => byId.has(i.id))) return html`<${Workout} s=${s} setS=${setS} exOf=${id => byId.get(id)} onLeave=${() => go('today')} onFinish=${finish} /><${Toast} t=${toast} />`;
  if (name === 'done' && entry) return html`<${Done} entry=${entry} week=${week} onClose=${() => go('today')}><${Week} week=${week} /><//>`;
  const page = { decks: Decks, deck: Deck, pick: Pick, exercises: Exercises, ex: Exercise, edit: EditExercise, cats: Categories, history: History, setup: Setup }[name] || Today;
  const tab = { decks: 1, deck: 1, pick: 1, cats: 1, exercises: 2, ex: 2, edit: 2 }[name] || 0;
  return html`<main key=${route}><${page} ...${ctx} arg=${arg} /></main>
    <nav class="tabs">${['Today', 'Decks', 'Exercises'].map((t, i) => html`<a key=${t} href=${'#' + t.toLowerCase()} aria-current=${i === tab ? 'page' : null}><span>${t}</span></a>`)}</nav><${Toast} t=${toast} />`;
}
const Toast = ({ t }) => html`<div class=${'toast' + (t ? ' on' : '')} role="status">${t}</div>`;
const Week = ({ week }) => html`<div class="week" aria-label=${`Trained on ${week.filter(Boolean).length} days this week`}>${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((n, i) => html`<div key=${i} class=${i === (new Date().getDay() + 6) % 7 ? 'now' : ''}><i style=${week[i] ? `background:${hue(i)}` : ''}></i>${n}</div>`)}</div>`;
const Row = ({ ex, right, sub, href, onClick }) => { const T = href ? 'a' : 'button'; return html`<${T} class="row" href=${href} onClick=${onClick}><${Pic} ex=${ex} color=${dayHue()} /><span class="n">${ex.name}${sub && html`<small>${sub}</small>`}</span><span class="r">${right}</span><//>`; };

// The list of exercises on Today is closed until you ask for it. It stays open only while you look at an exercise and come back.
let listOpen = false;
function Today({ d, change, itemsOf, byId, start, week, session, setS }) {
  const deck = st.nextDeck(d), [mode, setMode] = useState('full'), [list, setList] = useState(listOpen), [swap, setSwap] = useState(false);
  if (session) return html`<div class="mid today"><h1 class="big">Still going</h1><p class="sub">${session.name}: ${session.watch ? 'not started yet' : `exercise ${session.i + 1} of ${session.items.length}`}</p>
    <div class="actions"><button class="go" onClick=${() => go('workout')}>Continue workout</button><${Sure} label="Throw it away" sure="Tap again to throw it away" onYes=${() => setS(null)} /></div></div>`;
  if (!deck) return html`<div class="mid today"><h1 class="big">Pick a deck</h1><p class="sub">You have no deck with exercises yet.</p><a class="go" href="#decks">Go to decks</a></div>`;
  const all = itemsOf(deck), items = mode === 'easy' ? all.map(i => ({ ...i, sets: Math.min(i.sets, 2) })) : mode === 'one' ? [all.find(i => byId.get(i.id).category !== 'Warm-Up' && i.sets > 1) || real(all)[0]].filter(Boolean) : all, first = real(items)[0];
  const daily = d.decks.filter(x => st.isDaily(d, x)), isDaily = new Set(daily.map(x => x.id)), did = id => d.history.some(h => h.deckId === id && dayKey(h.at) === dayKey(Date.now()));
  const last = d.history.filter(h => !isDaily.has(h.deckId)).at(-1), today = last && dayKey(last.at) === dayKey(Date.now());
  const flipList = () => { listOpen = !list; setList(listOpen); };
  return html`<a class="corner" href="#setup" aria-label="Settings"><${Icon} n="gear" s=${26} /></a><div class=${'mid today' + (list ? ' open' : '')}>
    ${!list && first && html`<${Ring} parts=${[]}><${Pic} key=${first.id} ex=${byId.get(first.id)} color=${dayHue()} solo /><//>`}
    ${today && html`<p class="note"><${Icon} n="check" s=${18} /> ${last.name} done today. Next up:</p>`}
    <h1 class="big">${deck.name}</h1>
    <button class="more" aria-expanded=${list} onClick=${flipList}>${count(real(items).length)}, about ${st.minutes(items)} min <${Icon} n="more" s=${18} /></button>
    <div class="seg" role="group" aria-label="How much today">${[['full', 'Full'], ['easy', 'Easy day'], ['one', 'Just one']].map(([k, t]) => html`<button key=${k} aria-pressed=${mode === k} onClick=${() => setMode(k)}><span>${t}</span></button>`)}</div>
    ${list && html`<div class="rows">${items.map(it => html`<${Row} key=${it.id} ex=${byId.get(it.id)} href=${it.pause ? null : '#ex-' + it.id} right=${it.sets > 1 ? `${it.sets} × ${it.reps}` : it.reps} />`)}</div>`}
    <div class="dock"><button class="go" disabled=${!first} onClick=${() => start(deck, mode)}>Start workout</button></div>
    <button class="link" aria-expanded=${swap} onClick=${() => setSwap(!swap)}>Swap deck</button>
    ${swap && html`<div class="swap">${d.decks.filter(x => x.cardIds.length && !isDaily.has(x.id) && x.id !== deck.id).map(x => html`<button key=${x.id} onClick=${() => { change(() => ({ skipTo: x.id }), true); setSwap(false); }}>${x.name}</button>`)}</div>`}
    ${daily.length > 0 && html`<div class="daily">${daily.map(x => html`<button key=${x.id} onClick=${() => (x.cardIds.length ? start(x) : go('deck-' + x.id))}>${x.name}<small>${did(x.id) && html`<${Icon} n="check" s=${15} />`}${!x.cardIds.length ? 'Choose exercises' : did(x.id) ? 'Done today' : `Start, ${st.minutes(itemsOf(x))} min`}</small></button>`)}</div>`}
    <a class="weeklink" href="#history" aria-label="History"><${Week} week=${week} /></a></div>`;
}

function Decks({ d, change, itemsOf, byId, saveDeck }) {
  const rot = d.rotation.map(id => d.decks.find(x => x.id === id)).filter(x => x && !st.isDaily(d, x)), next = st.nextDeck(d); // the coloured dot marks the deck that is next
  const move = (i, by) => change(() => { const r = rot.map(x => x.id), [x] = r.splice(i, 1); r.splice(i + by, 0, x); return { rotation: r }; }, true);
  const list = l => html`<div class="rows">${l.map(x => { const its = itemsOf(x); return html`<a key=${x.id} class="row deck" href=${'#deck-' + x.id}><span class="n">${x.name}<small>${its.length ? `${count(real(its).length)}, about ${st.minutes(its)} min` : 'Empty. Open it to add exercises.'}</small></span><span class="mini">${its.filter(i => i.sets > 1).concat(real(its)).slice(0, 3).map((i, k) => html`<${Pic} key=${k} ex=${byId.get(i.id)} color=${dayHue()} />`)}</span></a>`; })}</div>`;
  const add = () => { const x = { id: st.uid(), name: 'New deck', cardIds: [], plan: {}, createdAt: Date.now() }; saveDeck(x); go('deck-' + x.id); };
  return html`<h1 class="title">Decks</h1>
    <h2>Rotation</h2><p class="sub">Today always shows the next deck in this order.</p>
    <div class="rows">${rot.map((x, i) => html`<div key=${x.id} class="row"><span class="dotc" style=${x.id === next?.id ? `background:${dayHue()}` : ''}></span><a class="n" href=${'#deck-' + x.id}>${x.name}</a>
      <button class="ico" aria-label=${`Move ${x.name} up`} disabled=${!i} onClick=${() => move(i, -1)}><${Icon} n="up" /></button><button class="ico" aria-label=${`Take ${x.name} out of rotation`} onClick=${() => change(o => ({ rotation: o.rotation.filter(r => r !== x.id) }), true)}><${Icon} n="x" /></button></div>`)}
      ${!rot.length && html`<p class="empty">Nothing here yet. Open a deck and add it to the rotation.</p>`}</div>
    ${d.categories.map(c => { const l = d.decks.filter(x => st.catOf(d, x) === c.id); return (l.length > 0 || st.ownCat(c)) && html`<section key=${c.id}><h2>${c.name}</h2>${l.length ? list(l) : html`<p class="sub">No decks here yet. Open a deck to move it here.</p>`}</section>`; })}
    <button class="go gap" onClick=${add}>New deck</button><a class="soft wide" href="#cats">Edit categories</a>`;
}

function Categories({ d, change, say }) {
  const [fresh, setFresh] = useState(null), l = d.categories, stamp = Date.now;
  const move = (i, by) => change(() => { const c = [...l], [x] = c.splice(i, 1); c.splice(i + by, 0, x); return { categories: c, catsAt: stamp() }; });
  const rename = (c, input) => { const name = input.value.replace(/\s+/g, ' ').trim(); input.value = name || c.name; if (name && name !== c.name) change(o => ({ categories: o.categories.map(x => (x.id === c.id ? { ...x, name, updatedAt: stamp() } : x)) })); };
  const add = () => { const c = { id: st.uid(), name: 'New category', updatedAt: stamp() }; change(o => ({ categories: [...o.categories, c], catsAt: stamp() })); setFresh(c.id); };
  const remove = c => { change(o => ({ categories: o.categories.filter(x => x.id !== c.id), catsAt: stamp(), deleted: { ...o.deleted, ['cat-' + c.id]: stamp() } })); say('Category deleted. Your decks are safe'); };
  useEffect(() => { if (fresh) document.getElementById('cat-' + fresh)?.select(); }, [fresh]); // ready to type its name
  return html`<${Back} to="#decks" title="Decks" /><h1 class="title">Categories</h1><p class="sub">Tap a name to change it. To move a deck, open the deck and choose its category.</p>
    <div class="rows">${l.map((c, i) => { const n = d.decks.filter(x => st.catOf(d, x) === c.id).length; return html`<div key=${c.id} class="row cat"><div class="n"><input id=${'cat-' + c.id} aria-label="Category name" value=${c.name} onKeyDown=${e => e.key === 'Enter' && e.target.blur()} onChange=${e => rename(c, e.target)} />
      <small>${n ? `${n} ${n === 1 ? 'deck' : 'decks'}` : 'No decks'}${c.id === 'daily' && ', with a button on Today'}${st.ownCat(c) && html`<${Sure} label="Delete" sure="Tap again to delete" onYes=${() => remove(c)} />`}</small></div>
      <button class="ico" aria-label=${`Move ${c.name} up`} disabled=${!i} onClick=${() => move(i, -1)}><${Icon} n="up" /></button><button class="ico" aria-label=${`Move ${c.name} down`} disabled=${i === l.length - 1} onClick=${() => move(i, 1)}><${Icon} n="down" /></button></div>`; })}</div>
    <button class="go gap" onClick=${add}>New category</button>`;
}

function Deck({ d, arg, change, itemsOf, byId, saveDeck, start, say, importFile }) {
  const deck = d.decks.find(x => x.id === arg), [open, setOpen] = useState(null);
  if (!deck) return html`<${Back} to="#decks" title="Decks" /><p class="empty">This deck is gone.</p>`;
  const items = itemsOf(deck), ids = items.map(i => i.id), inRot = d.rotation.includes(deck.id), daily = st.isDaily(d, deck);
  // A daily routine can't be in the rotation as well, so moving a deck there takes it out.
  const setCat = cat => { saveDeck({ ...deck, cat }); if (cat === 'daily' && inRot) change(o => ({ rotation: o.rotation.filter(r => r !== deck.id) }), true); };
  const plan = (id, o) => { const it = items.find(i => i.id === id); saveDeck({ ...deck, plan: { ...deck.plan, [id]: { sets: it.sets, reps: it.reps, rest: it.rest, secs: it.secs, ...o } } }); };
  const move = (i, by) => { const c = [...ids], [x] = c.splice(i, 1); c.splice(i + by, 0, x); saveDeck({ ...deck, cardIds: c }); };
  const addRest = at => { const r = st.freeRest(deck); if (!r) return; const c = [...ids]; c.splice(at, 0, r.id); saveDeck({ ...deck, cardIds: c, plan: { ...deck.plan, [r.id]: { sets: 1, reps: '60 s', rest: 0, secs: 60 } } }); setOpen(r.id); };
  return html`<${Back} to="#decks" title="Decks" />
    <textarea class="title name" id="deck-name" rows="1" aria-label="Deck name" value=${deck.name} onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }} onChange=${e => { const name = e.target.value.replace(/\s+/g, ' ').trim(); if (name) saveDeck({ ...deck, name }); }}></textarea>
    <p class="sub">${items.length ? `${count(real(items).length)}, about ${st.minutes(items)} min. Tap one to change it, or to add a rest after it.` : 'This deck is empty. Add the exercises you want.'}</p>
    <div class="rows">${items.map((it, i) => html`<div key=${it.id}><${Row} ex=${byId.get(it.id)} right=${it.sets > 1 ? `${it.sets} × ${it.reps}` : it.reps} onClick=${() => setOpen(open === it.id ? null : it.id)} />
      ${open === it.id && html`<div class="editor">${it.pause ? html`<${Step} label="Time" value=${it.secs} show=${it.secs < 60 ? `${it.secs} s` : `${Math.floor(it.secs / 60)}:${String(it.secs % 60).padStart(2, '0')}`} step=${15} min=${15} max=${600} onChange=${v => plan(it.id, { secs: v, reps: `${v} s` })} />` : html`<${Step} label="Sets" value=${it.sets} min=${1} max=${10} onChange=${v => plan(it.id, { sets: v })} />
        ${it.secs ? html`<${Step} label="Hold" value=${it.secs} show=${`${it.secs} s`} step=${5} min=${5} max=${600} onChange=${v => plan(it.id, { secs: v, reps: `${v} s` })} />` : html`<label class="step"><span>Reps</span><input id=${'reps-' + it.id} value=${it.reps} onChange=${e => plan(it.id, { reps: e.target.value.trim() || it.reps })} /></label>`}
        <${Step} label="Rest" value=${it.rest} show=${`${it.rest} s`} step=${15} max=${300} onChange=${v => plan(it.id, { rest: v })} />`}
        <div class="tools"><button class="ico" aria-label="Move up" disabled=${!i} onClick=${() => move(i, -1)}><${Icon} n="up" /></button><button class="ico" aria-label="Move down" disabled=${i === items.length - 1} onClick=${() => move(i, 1)}><${Icon} n="down" /></button>
        ${!it.pause && html`<button class="link" onClick=${() => plan(it.id, it.secs ? { secs: 0, reps: '10' } : { secs: 30, reps: '30 s' })}>${it.secs ? 'Count reps' : 'Use a timer'}</button><a class="link" href=${'#ex-' + it.id}>How to</a><button class="link" onClick=${() => addRest(i + 1)}>Add rest after</button>`}<button class="link" onClick=${() => { setOpen(null); saveDeck({ ...deck, cardIds: ids.filter(x => x !== it.id) }); }}>Remove</button></div></div>`}</div>`)}</div>
    ${daily && !items.length && html`<${ImportButton} load=${importFile} label="Import a routine from a file" />`}
    <a class="soft wide" href=${'#pick-' + deck.id}>Add or remove exercises</a>${items.length > 0 && html`<button class="soft wide" onClick=${() => addRest(items.length)}>Add a rest</button>`}
    ${!daily && html`<button class="soft wide" onClick=${() => change(o => ({ rotation: inRot ? o.rotation.filter(r => r !== deck.id) : [...o.rotation, deck.id] }), true)}>${inRot ? 'Take out of rotation' : 'Add to rotation'}</button>`}
    <label class="step gap"><span>Category</span><select id="deck-cat" value=${st.catOf(d, deck)} onChange=${e => setCat(e.target.value)}>${d.categories.map(c => html`<option key=${c.id} value=${c.id}>${c.name}</option>`)}</select></label>
    ${daily && html`<p class="sub">Daily routines have their own button on Today and stay out of the rotation.</p>`}
    <div class="tools"><button class="plain" onClick=${() => { const c = { ...deck, cat: st.catOf(d, deck), id: st.uid(), name: deck.name + ' copy', ready: false, createdAt: Date.now() }; saveDeck(c); go('deck-' + c.id); }}>Copy this deck</button>
    <${Sure} label="Delete deck" sure="Tap again to delete" onYes=${() => { change(o => ({ decks: o.decks.filter(x => x.id !== deck.id), rotation: o.rotation.filter(x => x !== deck.id), skipTo: o.skipTo === deck.id ? null : o.skipTo, deleted: { ...o.deleted, [deck.id]: Date.now() } }), true); say('Deck deleted'); go('decks'); }} /></div>
    <div class="dock"><button class="go" disabled=${!real(items).length} onClick=${() => start(deck)}>Start workout</button></div>`;
}

const kept = { q: '', cat: 'All', train: '', hidden: false };
function Library({ d, exs, tile }) {
  const [f, setF] = useState(kept), set = o => setF(x => Object.assign(kept, { ...x, ...o }) && { ...kept });
  const q = f.q.trim().toLowerCase(), hid = new Set(d.suspendedIds);
  const list = exs.filter(e => hid.has(e.id) === f.hidden && (f.cat === 'All' || e.category === f.cat) && (!f.train || e[f.train]) && (!q || (e.name + ' ' + (e.cue || '')).toLowerCase().includes(q)));
  return html`<input class="search" id="search" type="search" placeholder="Search exercises" aria-label="Search exercises" value=${f.q} onInput=${e => set({ q: e.target.value })} />
    <div class="chips">${['All', ...CATEGORIES].map(c => html`<button key=${c} aria-pressed=${f.cat === c} onClick=${() => set({ cat: c })}>${c === 'Movement & Control' ? 'Movement' : c === 'Warm-Up' ? 'Warm-up' : c}</button>`)}</div>
    <div class="chips small">${TRAINS.map(([k, t]) => html`<button key=${k} aria-pressed=${f.train === k} onClick=${() => set({ train: f.train === k ? '' : k })}>${t}</button>`)}${(hid.size > 0 || f.hidden) && html`<button aria-pressed=${f.hidden} onClick=${() => set({ hidden: !f.hidden })}>Hidden (${hid.size})</button>`}</div>
    <div class="grid">${list.map((e, i) => tile(e, i))}</div>${!list.length && html`<p class="empty">No exercise matches. Try another word or filter.</p>`}`;
}
function Exercises(p) {
  return html`<h1 class="title">Exercises</h1><${Library} ...${p} tile=${(e, i) => html`<a key=${e.id} class="tile" href=${'#ex-' + e.id}><${Pic} ex=${e} color=${dayHue()} /><span>${e.name}</span></a>`} /><a class="go gap" href="#edit-new">Add your own exercise</a>`;
}
function Pick(p) {
  const deck = p.d.decks.find(x => x.id === p.arg);
  if (!deck) return html`<p class="empty">This deck is gone.</p>`;
  const flip = id => p.saveDeck({ ...deck, cardIds: deck.cardIds.includes(id) ? deck.cardIds.filter(x => x !== id) : [...deck.cardIds, id] });
  return html`<${Back} to=${'#deck-' + deck.id} title=${deck.name} /><h1 class="title">Choose exercises</h1><${Library} ...${p} tile=${(e, i) => { const n = deck.cardIds.indexOf(e.id); return html`<button key=${e.id} class=${'tile' + (n >= 0 ? ' on' : '')} aria-pressed=${n >= 0} onClick=${() => flip(e.id)}><${Pic} ex=${e} color=${dayHue()} /><span>${e.name}</span>${n >= 0 && html`<b class="tick"><${Icon} n="check" s=${18} /></b>`}</button>`; }} />
    <div class="dock"><a class="go" href=${'#deck-' + deck.id}>Done, ${deck.cardIds.filter(id => !p.byId.get(id)?.rest).length} in deck</a></div>`;
}

function Exercise({ d, arg, byId, change, saveDeck, say }) {
  const e = byId.get(+arg);
  if (!e) return html`<${Back} to="#exercises" title="Exercises" /><p class="empty">This exercise is gone.</p>`;
  const own = d.customExercises.some(x => x.id === e.id), hid = d.suspendedIds.includes(e.id);
  const trains = TRAINS.filter(([k]) => e[k]).map(x => x[1].toLowerCase()).join(', ');
  return html`<button class="back" onClick=${() => (history.length > 1 ? history.back() : go('exercises'))}><${Icon} n="back" /> Back</button>
    <${Show} ex=${e}><${Pic} ex=${e} color=${dayHue()} moving cls="hero" /><//>
    <h1 class="title">${e.name}</h1><p class="dose">${e.dose}</p><p class="sub">${e.category}${trains && `, trains ${trains}`}</p>
    ${e.how?.length > 0 && html`<h2>How to do it</h2><ol class="how">${e.how.map(t => html`<li>${t}</li>`)}</ol>`}
    ${e.cue && html`<h2>Keep in mind</h2><ul class="how">${e.cue.split(';').map(t => t.trim()).filter(Boolean).map(t => html`<li>${t[0].toUpperCase() + t.slice(1)}</li>`)}</ul>`}
    <h2>Not sure?</h2><div class="tools">${e.link && html`<a class="plain" href=${e.link} target="_blank" rel="noopener">See it on ${new URL(e.link).hostname.replace(/^(www|au|library)\./, '')}</a>`}<a class="plain" href=${'https://www.youtube.com/results?search_query=' + encodeURIComponent(e.name.replace(/→/g, 'to') + ' exercise')} target="_blank" rel="noopener">Find a video</a></div>
    <h2>In your decks</h2><div class="chips wrap">${d.decks.map(x => { const on = x.cardIds.includes(e.id); return html`<button key=${x.id} aria-pressed=${on} onClick=${() => saveDeck({ ...x, cardIds: on ? x.cardIds.filter(c => c !== e.id) : [...x.cardIds, e.id] })}>${x.name}</button>`; })}</div>
    <div class="tools gap">${own && html`<a class="plain" href=${'#edit-' + e.id}>Edit</a>`}<button class="plain" onClick=${() => { change(o => ({ suspendedIds: hid ? o.suspendedIds.filter(x => x !== e.id) : [...o.suspendedIds, e.id] }), true); say(hid ? 'Shown again' : 'Hidden from the list'); }}>${hid ? 'Show again' : 'Hide from list'}</button>
    ${own && html`<${Sure} label="Delete" sure="Tap again to delete" onYes=${() => { change(o => ({ customExercises: o.customExercises.filter(x => x.id !== e.id), decks: o.decks.map(k => (k.cardIds.includes(e.id) ? { ...k, cardIds: k.cardIds.filter(c => c !== e.id), updatedAt: Date.now() } : k)), deleted: { ...o.deleted, ['ex-' + e.id]: Date.now() } })); dropClip(e.id); say('Exercise deleted'); go('exercises'); }} />`}</div>`;
}

// Photos are made small before saving, because the phone keeps only about 5 MB for the whole app.
async function shrink(file) {
  const bmp = await createImageBitmap(file), s = Math.min(bmp.width, bmp.height), c = document.createElement('canvas');
  c.width = c.height = 420; c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 420, 420);
  return c.toDataURL('image/jpeg', 0.7);
}
function EditExercise({ d, arg, change, say }) {
  const old = d.customExercises.find(x => x.id === +arg);
  const [e, set] = useState(old || { name: '', category: 'Strength', upper: false, legs: false, core: false, mobility: false, dose: '', cue: '' }), up = o => set(x => ({ ...x, ...o }));
  const save = ev => { ev.preventDefault(); const name = e.name.trim(); if (!name) return; const x = { ...e, name, id: old ? old.id : st.newExerciseId(d), updatedAt: Date.now() };
    change(o => ({ customExercises: old ? o.customExercises.map(k => (k.id === x.id ? x : k)) : [...o.customExercises, x] })); say('Exercise saved'); go('ex-' + x.id); };
  const csv = async f => { const l = st.parseCsv(await f.text()); if (!l.length) return say('No exercises found in that file'); let id = st.newExerciseId(d); change(o => ({ customExercises: [...o.customExercises, ...l.map(x => ({ ...x, id: id++, updatedAt: Date.now() }))] })); say(`${count(l.length)} added`); go('exercises'); };
  return html`<${Back} to=${old ? '#ex-' + old.id : '#exercises'} title="Back" /><h1 class="title">${old ? 'Edit exercise' : 'New exercise'}</h1><form class="form" onSubmit=${save}>
    <label>Name<input id="f-name" required value=${e.name} onInput=${x => up({ name: x.target.value })} /></label>
    <label>Reps or time<input id="f-dose" placeholder="8–12 reps, or 30 sec" value=${e.dose} onInput=${x => up({ dose: x.target.value })} /></label>
    <label>How to do it<textarea id="f-cue" rows="3" value=${e.cue} onInput=${x => up({ cue: x.target.value })}></textarea></label>
    <div>Type<div class="chips wrap">${CATEGORIES.map(c => html`<button type="button" key=${c} aria-pressed=${e.category === c} onClick=${() => up({ category: c })}>${c}</button>`)}</div></div>
    <div>Trains<div class="chips wrap">${TRAINS.map(([k, t]) => html`<button type="button" key=${k} aria-pressed=${!!e[k]} onClick=${() => up({ [k]: !e[k] })}>${t}</button>`)}</div></div>
    <div>Picture${e.photo && html`<img class="photo" src=${e.photo} alt="" />`}<div class="tools"><label class="soft file">${e.photo ? 'Change photo' : 'Add a photo'}<input id="f-photo" type="file" accept="image/*" onChange=${async x => { try { up({ photo: await shrink(x.target.files[0]) }); } catch { say("This picture can't be opened"); } }} /></label>${e.photo && html`<button type="button" class="plain" onClick=${() => up({ photo: undefined })}>Remove</button>`}</div></div>
    <button class="go">Save exercise</button></form>
    ${!old && html`<h2>Many at once</h2><p class="sub">A CSV file with columns name, category, upper, legs, core, mobility, dose, cue.</p><label class="soft wide file">Import CSV<input id="f-csv" type="file" accept=".csv,text/csv" onChange=${x => x.target.files[0] && csv(x.target.files[0])} /></label>`}`;
}

function History({ d, week, change }) {
  const l = [...d.history].reverse();
  return html`<${Back} to="#today" title="Today" /><h1 class="title">History</h1><${Week} week=${week} />
    <div class="rows gap">${l.map(x => html`<div key=${x.id} class="row"><span class="dotc" style=${`background:${hue((new Date(x.at).getDay() + 6) % 7)}`}></span><span class="n">${x.name}<small>${new Date(x.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, ${x.mins} min, ${x.items.reduce((n, i) => n + i[1], 0)} sets</small></span>
      <${Sure} label="Delete" sure="Sure?" onYes=${() => change(o => ({ history: o.history.filter(h => h.id !== x.id), deleted: { ...o.deleted, ['h-' + x.id]: Date.now() } }))} /></div>`)}</div>${!l.length && html`<p class="empty">Your finished workouts will be listed here.</p>`}`;
}

const ImportButton = ({ load, label = 'Import' }) => html`<label class="soft wide file">${label}<input id="f-json" type="file" accept="application/json,.json" onChange=${e => { const input = e.target, f = input.files[0]; if (f) load(f).then(() => { input.value = ''; }); }} /></label>`;
function Setup({ d, drive, runSync, importFile }) {
  const save = (data, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const backup = st.flag.get('backup-v1');
  return html`<${Back} to="#today" title="Today" /><h1 class="title">Settings</h1>
    <h2>Google Drive</h2><p class="sub">${drive.busy ? 'Syncing…' : drive.err || (!drive.on ? 'Not connected. Connect it to keep your data safe and share it between devices.' : drive.dirty ? 'There are changes that are not on Drive yet.' : 'Connected. Everything is saved.')}</p>
    <button class="go" disabled=${drive.busy} onClick=${() => runSync(!drive.on)}>${drive.on ? 'Sync now' : 'Connect Google Drive'}</button>
    <h2>Your data as a file</h2><p class="sub">Importing adds to what you have. It doesn't replace it.</p>
    <button class="soft wide" onClick=${() => save({ ...d, exportedAt: new Date().toISOString() }, 'climber-training-data.json')}>Export</button>
    <${ImportButton} load=${importFile} />
    ${backup && html`<h2>Old version</h2><p class="sub">A copy of your data from before the redesign.</p><button class="soft wide" onClick=${() => save(JSON.parse(backup), 'climber-training-before-redesign.json')}>Download the copy</button>`}`;
}

ready.then(() => render(html`<${App} />`, document.getElementById('root')));
if ('serviceWorker' in navigator && location.hostname.endsWith('github.io')) navigator.serviceWorker.register('./sw.js').catch(() => {});
