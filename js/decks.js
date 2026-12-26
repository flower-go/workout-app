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
  deck('std-rope', 'Rope and mobility', [
    [7, 1, '8 each way, per foot', 5], [49, 1, '10', 20], [1006, 5, '60 s', 40, 60],
    [14, 1, '10 per side', 15], [18, 2, '30 s', 20, 30], [24, 1, '8', 15], [11, 1, '6 per side', 10]]),
  deck('std-stiff', 'Stiff day', [
    [9, 1, '8', 10], [10, 1, '8 per side', 10], [5, 1, '8 each way', 10], [62, 1, '25 s per side', 15],
    [18, 2, '30 s', 20, 30], [21, 1, '5 per side', 15], [24, 1, '8', 10], [11, 1, '6 per side', 10]]),
];
export const START_ROTATION = ['std-nobar', 'std-rope'];
export const BAR_ROTATION = ['std-a', 'std-rope', 'std-b'];
