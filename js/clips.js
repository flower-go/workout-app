// Your own short videos for exercises. They stay on this phone only: they are never in the app's code,
// and they don't go to Google Drive, because sending 10 MB on every change would be slow.
// localStorage holds about 5 MB of text, so files live in IndexedDB, the browser's storage for big things.
import { useEffect, useState } from '../vendor/preact-htm.js';

const open = () => new Promise((ok, no) => {
  setTimeout(() => no(new Error('no answer')), 3000); // some browsers block this storage without saying so
  const r = indexedDB.open('climber-clips', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('clips');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
let db; // opened once, then shared
async function run(mode, fn) {
  const store = (await (db ??= open())).transaction('clips', mode).objectStore('clips'), out = fn(store);
  return new Promise((ok, no) => { store.transaction.oncomplete = () => ok(out?.result); store.transaction.onerror = store.transaction.onabort = () => no(store.transaction.error); });
}

// Which exercises have a clip. Read once at the start, so a screen knows it at once without waiting.
export const have = new Set();
export const ready = run('readonly', s => s.getAllKeys()).then(k => k.forEach(id => have.add(id))).catch(() => { /* no storage: drawings still work */ });

const TYPE = /^data:(video\/(?:mp4|webm));base64,/;
// clips is { exercise id: 'data:video/mp4;base64,...' }. Returns how many were saved.
export async function saveClips(clips) {
  const rows = [];
  for (const [id, url] of Object.entries(clips || {})) {
    const m = typeof url === 'string' && url.match(TYPE); if (!m) continue;
    rows.push([+id, new Blob([Uint8Array.from(atob(url.slice(m[0].length)), c => c.charCodeAt(0))], { type: m[1] })]);
  }
  if (!rows.length) return 0;
  await run('readwrite', s => { rows.forEach(([id, b]) => s.put(b, id)); });
  rows.forEach(([id]) => have.add(id));
  navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear them when space is low
  return rows.length;
}
export const dropClip = id => { if (have.delete(id)) run('readwrite', s => { s.delete(id); }).catch(() => {}); };

// The address of a clip for <video>. It is made when a screen needs it and freed when the screen closes.
export function useClip(id) {
  const [c, set] = useState({});
  useEffect(() => {
    if (!have.has(id)) return;
    let url, gone = false;
    run('readonly', s => s.get(id)).then(b => { if (b && !gone) set({ id, url: url = URL.createObjectURL(b) }); }).catch(() => {});
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [id]);
  return c.id === id ? c.url : null;
}
