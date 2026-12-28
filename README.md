# Climber Training

A workout app: it picks the next deck, tells you what to do one exercise at a time, and shows a moving picture for each one.
There is no build step. The files here are what the browser runs, so you can edit one, reload, and see the change.

Try it on a computer: `python3 -m http.server` in this folder, then open http://localhost:8000.

## How the code is split

| File | What it does |
| --- | --- |
| `js/app.js` | The screens and every change to the data. Start reading here. |
| `js/workout.js` | Workout mode: sets, rest timer, holds, sound |
| `js/store.js` | What is saved, where, and how two copies are joined |
| `js/drive.js` | Google Drive sync |
| `js/exercises.js` | The built-in exercises and their instructions |
| `js/decks.js` | The ready-made decks |
| `js/poses.js`, `js/figure.js` | The pictures: poses as numbers, and the code that draws them |
| `js/ui.js`, `css/style.css` | Shared pieces and the look |

## Five ideas worth knowing

1. **State down, changes up.** `App` holds all data in `d`. A screen gets `d` and calls `change(...)`. It never edits data itself, so there is one place that saves and syncs. This is the core idea of React; the app uses Preact, a tiny version with the same way of writing components.
2. **Data and drawing are separate.** A pose only says where hips, hands and feet are. `solve()` works out elbows and knees from the length of the bones (two-bone inverse kinematics). To add a movement, write two poses in `poses.js` under the exercise's id.
3. **Sync is a merge.** Phone and Drive are joined by id and the newer edit wins. Deleted things leave a note in `deleted`, otherwise they would come back from the other copy.
4. **Missing means default.** A deck keeps its category in `cat`. If it has none, or the category was deleted, `catOf()` puts it where it was before categories existed. So old data needs no conversion and no deck can disappear.
5. **Ids never change.** Decks point to exercises by id: 1–65 original, from 1001 newer built-in, from 100001 your own (older ones of yours keep their number).

## Libraries

Preact with htm (`vendor/`, Apache-2.0 and MIT) and the Zen Kaku Gothic New typeface (`fonts/`, SIL Open Font License; cut down to Latin letters, with the missing Czech letters added and renamed Zen Kaku Climber).

## Videos

An import file can carry short clips: `"clips": { "<exercise id>": "data:video/mp4;base64,…" }`. They are kept in the browser's IndexedDB on that one device (`js/clips.js`), are not sent to Google Drive and are not part of an export, so keep the file.
