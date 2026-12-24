// Vùng 1 — Khu Rừng Xám. Mỗi màn giải cứu một bạn thú.
// rows×cols là kích thước bàn (khổ dọc). goal: clear | cages | collect.

export const REGION = {
  id: 'forest',
  name: { vi: 'Khu Rừng Xám', en: 'The Grey Forest' },
};

export const LEVELS = [
  { rescue: 'fox', rows: 6, cols: 6, types: 6, time: 180, tutorial: 'basic' },
  { rescue: 'cat', rows: 8, cols: 6, types: 8, time: 200, unlock: 'hint' },
  { rescue: 'bunny', rows: 8, cols: 6, types: 10, time: 190, clocks: 3, tutorial: 'clock' },
  { rescue: 'bear', rows: 8, cols: 7, types: 10, time: 210, gravity: 'down', tutorial: 'gravity' },
  { rescue: 'elephant', rows: 10, cols: 6, types: 12, time: 230, ice: 4, tutorial: 'ice', unlock: 'water' },
  { rescue: 'frog', rows: 10, cols: 7, types: 12, time: 240, stones: 4, tutorial: 'stone' },
  { rescue: 'chick', rows: 10, cols: 7, types: 12, time: 170, cages: 4, goal: 'cages', tutorial: 'cage' },
  { rescue: 'koala', rows: 10, cols: 8, types: 14, time: 260, gravity: 'left', clocks: 4 },
  { rescue: 'monkey', rows: 10, cols: 8, types: 14, time: 200, goal: 'collect', tutorial: 'collect', unlock: 'time' },
  { rescue: 'panda', rows: 11, cols: 8, types: 16, time: 280, gravity: 'up', ice: 8, stones: 2 },
  { rescue: 'ladybug', rows: 11, cols: 8, types: 16, time: 290, cages: 6, clocks: 4 },
  { rescue: 'bee', rows: 12, cols: 8, types: 18, time: 300, gravity: 'right', ice: 4 },
  { rescue: 'mouse', rows: 12, cols: 8, types: 18, time: 300, stones: 6, ice: 6, cages: 4, goal: 'cages' },
  { rescue: 'lion', rows: 12, cols: 8, types: 16, time: 260, gravity: 'down', goal: 'collect', clocks: 4 },
  { rescue: 'unicorn', rows: 12, cols: 8, types: 20, time: 330, ice: 4, boss: { every: 9, max: 12 }, tutorial: 'boss' },
];
