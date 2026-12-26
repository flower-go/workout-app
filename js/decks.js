// Ready-made decks. Each row: [exercise id, sets, what to do, seconds of rest after a set, seconds if it is timed].
const deck = (id, name, rows) => ({
  id, name, ready: true, createdAt: 0, updatedAt: 0, cardIds: rows.map(r => r[0]),
  plan: Object.fromEntries(rows.map(([x, sets, reps, rest, secs]) => [x, { sets, reps, rest, ...(secs ? { secs } : {}) }])),
});
export const READY = [
  // Both train the whole body. No warm-ups, no bar, nothing to tie a band to.
  deck('s-legs', 'Legs and core', [
    [1014, 3, '6–8 per leg', 75], [1008, 3, '10–12', 75], [48, 3, '8 per leg', 60],
    [41, 2, '6–10', 75], [21, 2, '5 per side', 60], [1004, 3, '20 s', 45, 20]]),
  deck('s-arms', 'Arms and back', [
    [1008, 4, '10–12', 75], [41, 3, '6–10', 90], [1010, 3, '6–8 per leg', 60],
    [43, 3, '6', 90], [1009, 2, '10', 45], [1012, 4, '25 s, change sides', 30, 25]]),
  // Daily routines start empty: you choose what goes in. They stay out of the strength rotation.
  { ...deck('daily-1', 'Daily routine 1', []), daily: true },
  { ...deck('daily-2', 'Daily routine 2', []), daily: true },
];
export const START_ROTATION = ['s-legs', 's-arms'];
// Ready-made decks that were dropped. They are taken out of saved data too.
export const RETIRED = ['std-nobar', 'std-a', 'std-b', 'std-legs', 'std-walks', 'std-rope', 'std-stiff'];
