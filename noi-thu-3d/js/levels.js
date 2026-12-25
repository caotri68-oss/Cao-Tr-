// 3 khu, mỗi khu 5 màn. Mỗi màn giải cứu một bạn thú.
// rows×cols là kích thước bàn (khổ dọc). goal: clear | cages | collect.
// boss: qua (cướp giờ) | golem (đá lở chặn ô) | may (Gió Xám phủ ô).

export const REGIONS = [
  { id: 'meadow', name: { vi: 'Đồng Cỏ', en: 'Sunny Meadow' }, bg: 'bg', badge: 'khu-dong-co', from: 0, to: 4,
    hazard: 'wind', bonus: 'butterfly', desc: { vi: 'Đồng cỏ đầy hoa và bướm vàng.', en: 'A meadow full of flowers and butterflies.' } },
  { id: 'rock', name: { vi: 'Thung Lũng Đá', en: 'Rocky Valley' }, bg: 'bg-da', badge: 'khu-da', from: 5, to: 9,
    hazard: 'rockfall', bonus: 'crystal', desc: { vi: 'Coi chừng đá lở! Nhặt pha lê để nạp năng lượng.', en: 'Watch out for rockfalls! Grab crystals for energy.' } },
  { id: 'ice', name: { vi: 'Xứ Băng', en: 'Frosty Land' }, bg: 'bg-bang', badge: 'khu-bang', from: 10, to: 14,
    hazard: 'blizzard', bonus: 'campfire', desc: { vi: 'Bão tuyết đóng băng ô. Lửa trại làm tan hết băng.', en: 'Blizzards freeze tiles. Campfires melt all ice.' } },
];
export const regionOf = li => REGIONS.find(r => li >= r.from && li <= r.to) || REGIONS[0];

// Giữ tên cũ cho phần còn lại của code
export const REGION = REGIONS[0];

export const LEVELS = [
  { rescue: 'fox', rows: 6, cols: 6, types: 6, time: 180, tutorial: 'basic' },
  { rescue: 'cat', rows: 8, cols: 6, types: 8, time: 200, unlock: 'hint' },
  { rescue: 'bunny', rows: 8, cols: 6, types: 10, time: 190, clocks: 3, tutorial: 'clock' },
  { rescue: 'bear', rows: 8, cols: 7, types: 10, time: 210, gravity: 'down', tutorial: 'gravity', unlock: 'hug' },
  { rescue: 'elephant', rows: 10, cols: 6, types: 12, time: 240, ice: 4, tutorial: 'ice', unlock: 'water', boss: { id: 'qua', every: 16, steal: 5 } },
  { rescue: 'frog', rows: 10, cols: 7, types: 12, time: 240, stones: 4, tutorial: 'stone' },
  { rescue: 'chick', rows: 10, cols: 7, types: 12, time: 180, cages: 4, stones: 2, goal: 'cages', tutorial: 'cage' },
  { rescue: 'koala', rows: 10, cols: 8, types: 14, time: 260, gravity: 'left', clocks: 4, stones: 3 },
  { rescue: 'monkey', rows: 10, cols: 8, types: 14, time: 210, goal: 'collect', tutorial: 'collect', unlock: 'time', stones: 2 },
  { rescue: 'panda', rows: 11, cols: 8, types: 16, time: 290, gravity: 'up', ice: 6, stones: 4, boss: { id: 'golem', every: 13 } },
  { rescue: 'ladybug', rows: 11, cols: 8, types: 16, time: 290, cages: 6, clocks: 4, ice: 4 },
  { rescue: 'penguin', rows: 12, cols: 8, types: 18, time: 300, gravity: 'right', ice: 6, unlock: 'freeze' },
  { rescue: 'mouse', rows: 12, cols: 8, types: 18, time: 300, stones: 6, ice: 6, cages: 4, goal: 'cages' },
  { rescue: 'lion', rows: 12, cols: 8, types: 16, time: 270, gravity: 'down', goal: 'collect', clocks: 4, ice: 4 },
  { rescue: 'unicorn', rows: 12, cols: 8, types: 20, time: 330, ice: 4, boss: { id: 'may', every: 9, max: 12 }, tutorial: 'boss', unlock: 'rainbow' },
];

export const BOSSES = {
  qua: { vi: 'Quạ Tinh Nghịch', en: 'Cheeky Crow' },
  golem: { vi: 'Golem Đá', en: 'Rock Golem' },
  may: { vi: 'Vua Mây Xám', en: 'Grey Cloud King' },
};
