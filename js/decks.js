// Ready-made decks. Each row: [exercise id, sets, what to do, seconds of rest after a set, seconds if it is timed].
const deck = (id, name, rows) => ({
  id, name, ready: true, createdAt: 0, updatedAt: 0, cardIds: rows.map(r => r[0]),
  plan: Object.fromEntries(rows.map(([x, sets, reps, rest, secs]) => [x, { sets, reps, rest, ...(secs ? { secs } : {}) }])),
});
export const READY = [
  deck('std-nobar', 'No bar yet', [
    [1, 1, '30 s', 10, 30], [4, 1, '10 each way', 10],
    [1001, 4, '10–12', 90], [64, 3, '8–10', 90], [41, 3, '6–10', 90], [47, 3, '8 per leg', 60], [1004, 3, '20 s', 45, 20]]),
  deck('std-a', 'Strength A', [
    [1, 1, '30 s', 10, 30], [4, 1, '10 each way', 10], [28, 1, '6', 60],
    [29, 5, '2–3', 120], [32, 3, '2, 5 s down', 120], [41, 3, '6–10', 90], [47, 3, '8 per leg', 60], [1004, 3, '20 s', 45, 20]]),
  deck('std-b', 'Strength B', [
    [1, 1, '30 s', 10, 30], [4, 1, '10 each way', 10], [42, 1, '8', 45],
    [1003, 4, '4, slow down', 120], [1002, 3, '8', 90], [28, 3, '6', 60], [43, 3, '6', 90], [1005, 3, '12', 60]]),
];
export const START_ROTATION = ['std-nobar'];
export const BAR_ROTATION = ['std-a', 'std-b'];
// Ready-made decks that were dropped. They are taken out of saved data too.
export const RETIRED = ['std-rope', 'std-stiff'];
