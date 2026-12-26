// Ready-made decks. Each row: [exercise id, sets, what to do, seconds of rest after a set, seconds if it is timed].
const deck = (id, name, rows) => ({
  id, name, ready: true, createdAt: 0, updatedAt: 0, cardIds: rows.map(r => r[0]),
  plan: Object.fromEntries(rows.map(([x, sets, reps, rest, secs]) => [x, { sets, reps, rest, ...(secs ? { secs } : {}) }])),
});
export const READY = [
  // No bar and nothing to tie a band to: the band is only stood on or held.
  deck('std-nobar', 'Upper body, no bar', [
    [1, 1, '30 s', 10, 30], [4, 1, '10 each way', 10], [42, 1, '10', 30],
    [1008, 4, '10–12', 90], [41, 3, '6–10', 90], [1009, 3, '10', 60], [43, 3, '6', 90], [63, 2, '12', 45], [1004, 3, '20 s', 45, 20]]),
  deck('std-legs', 'Legs for climbing', [
    [2, 1, '40 s', 10, 40], [8, 1, '8 each way', 10], [7, 1, '8 each way, per foot', 10],
    [1010, 3, '6–8 per leg', 75], [21, 3, '5 per side', 60], [48, 3, '8 per leg', 60], [1013, 3, '8 per leg', 45], [1011, 3, '12 per leg', 45], [1012, 4, '25 s, change sides', 30, 25]]),
  deck('std-walks', 'Animal walks', [
    [6, 1, '10 each way', 5], [3, 1, '10', 15],
    [52, 3, '30 s', 30, 30], [54, 3, '30 s', 30, 30], [56, 3, '30 s', 30, 30], [55, 3, '20 s', 30, 20], [61, 3, '5', 45], [50, 2, '20 s', 40, 20], [53, 2, '30 s', 30, 30], [51, 2, '5 per side', 30], [18, 1, '40 s', 10, 40]]),
  deck('std-a', 'Strength A', [
    [1, 1, '30 s', 10, 30], [4, 1, '10 each way', 10], [28, 1, '6', 60],
    [29, 5, '2–3', 120], [32, 3, '2, 5 s down', 120], [41, 3, '6–10', 90], [47, 3, '8 per leg', 60], [1004, 3, '20 s', 45, 20]]),
  deck('std-b', 'Strength B', [
    [1, 1, '30 s', 10, 30], [4, 1, '10 each way', 10], [42, 1, '8', 45],
    [1003, 4, '4, slow down', 120], [1002, 3, '8', 90], [28, 3, '6', 60], [43, 3, '6', 90], [35, 3, '6–8', 60], [1005, 3, '12', 60]]),
];
export const START_ROTATION = ['std-nobar', 'std-legs', 'std-walks'];
export const BAR_ROTATION = ['std-a', 'std-legs', 'std-b', 'std-walks'];
// Ready-made decks that were dropped. They are taken out of saved data too.
export const RETIRED = ['std-rope', 'std-stiff'];
