// Google Drive sync. The app can only see the one file it made itself (scope drive.file).
import { flag, merge } from './store.js';
const CLIENT = '309182102193-a8f9udp1ihuos4muhltfdn0p61v1eeb4.apps.googleusercontent.com';
const FILE = 'climber-training-data.json', BACKUP = 'climber-training-data-backup-before-v2.json';
const API = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files';
let token = null, until = 0, client = null;

const script = () => new Promise((ok, no) => {
  if (window.google?.accounts?.oauth2) return ok();
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok;
  s.onerror = () => { s.remove(); no(new Error("Couldn't reach Google sign-in. Check your connection.")); };
  document.head.append(s);
});
async function signIn(ask) {
  await script();
  if (token && Date.now() < until) return;
  await new Promise((ok, no) => {
    client ??= google.accounts.oauth2.initTokenClient({ client_id: CLIENT, scope: 'https://www.googleapis.com/auth/drive.file', callback() {} });
    client.callback = r => { if (r.error) return no(new Error(r.error)); token = r.access_token; until = Date.now() + (r.expires_in - 60) * 1000; ok(); };
    client.error_callback = e => no(new Error(e.type === 'popup_closed' ? 'Sign-in was closed.' : 'Tap Sync now to sign in to Google.'));
    client.requestAccessToken({ prompt: ask ? 'consent' : '' });
  });
}
async function call(url, o = {}) {
  const r = await fetch(url, { ...o, headers: { ...o.headers, Authorization: `Bearer ${token}` } });
  if (r.status === 401) token = null;
  if (!r.ok) { const e = new Error(`Google Drive answered with error ${r.status}.`); e.status = r.status; throw e; }
  return r;
}
const find = async name => (await (await call(`${API}?q=${encodeURIComponent(`name='${name}' and trashed=false`)}&spaces=drive&fields=files(id)`)).json()).files?.[0]?.id;
async function create(name, text) {
  const b = 'climberboundary', part = t => `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${t}\r\n`;
  const r = await call(`${UP}?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` },
    body: part(JSON.stringify({ name, mimeType: 'application/json' })) + part(text) + `--${b}--` });
  return (await r.json()).id;
}

// Read Drive, join it with this phone, write the result back. Returns the joined data.
// getLocal is a function, so changes made while the download runs are included too.
export async function sync(getLocal, ask) {
  await signIn(ask);
  let id = flag.get('driveFileId') || await find(FILE), text = null;
  if (id) try { text = await (await call(`${API}/${id}?alt=media`)).text(); } catch (e) {
    if (e.status !== 404) throw e;
    id = await find(FILE);
    if (id) text = await (await call(`${API}/${id}?alt=media`)).text();
  }
  let remote = null;
  if (text?.trim()) {
    try { remote = JSON.parse(text); } catch { throw new Error("The file on Drive can't be read, so nothing was changed there."); }
    // The first time, keep an untouched copy of what the old version saved.
    if (!('history' in remote) && !await find(BACKUP)) await create(BACKUP, text);
  }
  const joined = remote ? merge(getLocal(), remote) : getLocal();
  const out = JSON.stringify({ ...joined, exportedAt: new Date().toISOString() });
  if (id) await call(`${UP}/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: out });
  else id = await create(FILE, out);
  flag.set('driveFileId', id);
  return joined;
}
