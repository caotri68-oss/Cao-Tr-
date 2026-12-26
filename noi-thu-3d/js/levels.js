// 5 khu: Đồng Cỏ, Thung Lũng Đá, Xứ Băng, Bờ Biển (mỗi khu 5 màn), Sa Mạc (4 màn). Mỗi màn giải cứu một bạn thú.
// rows×cols là kích thước bàn (khổ dọc). goal: clear | cages | collect.
// boss: qua (cướp giờ) | golem (đá lở chặn ô) | may (Gió Xám phủ ô).

export const REGIONS = [
  { id: 'meadow', name: { vi: 'Đồng Cỏ', en: 'Sunny Meadow' }, bg: 'bg', badge: 'khu-dong-co', from: 0, to: 4,
    hazard: 'wind', bonus: 'butterfly', desc: { vi: 'Đồng cỏ đầy hoa và bướm vàng.', en: 'A meadow full of flowers and butterflies.' } },
  { id: 'rock', name: { vi: 'Thung Lũng Đá', en: 'Rocky Valley' }, bg: 'bg-da', badge: 'khu-da', from: 5, to: 9,
    hazard: 'rockfall', bonus: 'crystal', desc: { vi: 'Coi chừng đá lở! Nhặt pha lê để nạp năng lượng.', en: 'Watch out for rockfalls! Grab crystals for energy.' } },
  { id: 'ice', name: { vi: 'Xứ Băng', en: 'Frosty Land' }, bg: 'bg-bang', badge: 'khu-bang', from: 10, to: 14,
    hazard: 'blizzard', bonus: 'campfire', desc: { vi: 'Bão tuyết đóng băng ô. Lửa trại làm tan hết băng.', en: 'Blizzards freeze tiles. Campfires melt all ice.' } },
  { id: 'beach', name: { vi: 'Bờ Biển', en: 'Sunny Beach' }, bg: 'bg-bien', badge: 'khu-bien', from: 15, to: 19,
    hazard: 'wave', bonus: 'starfish', desc: { vi: 'Sóng lớn xáo trộn bạn thú. Sao biển nối giúp một cặp.', en: 'Big waves mix up the animals. Starfish match a pair for you.' } },
  { id: 'desert', name: { vi: 'Sa Mạc', en: 'Golden Desert' }, bg: 'bg-sa-mac', badge: 'khu-sa-mac', from: 20, to: 23,
    hazard: 'sandstorm', bonus: 'balloon', desc: { vi: 'Bão cát phủ cát lên ô. Khinh khí cầu thổi bay hết cát.', en: 'Sandstorms bury tiles in sand. Balloons blow all the sand away.' } },
];
export const regionOf = li => REGIONS.find(r => li >= r.from && li <= r.to) || REGIONS2.find(r => li >= r.from && li <= r.to) || REGIONS[0];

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
  // Bờ Biển
  { rescue: 'crab', rows: 10, cols: 7, types: 14, time: 240, gravity: 'down', stones: 3 },
  { rescue: 'turtle', rows: 11, cols: 8, types: 16, time: 280, cages: 6, goal: 'cages' },
  { rescue: 'octopus', rows: 11, cols: 8, types: 16, time: 270, goal: 'collect', clocks: 4, ice: 4 },
  { rescue: 'parrot', rows: 12, cols: 8, types: 18, time: 300, gravity: 'left', stones: 4, clocks: 3 },
  { rescue: 'whale', rows: 12, cols: 8, types: 20, time: 320, cages: 4, ice: 6, stones: 2 },
  // Sa Mạc
  { rescue: 'pig', rows: 11, cols: 8, types: 16, time: 270, gravity: 'up', stones: 4 },
  { rescue: 'cow', rows: 12, cols: 8, types: 18, time: 300, cages: 6, clocks: 4, goal: 'cages' },
  { rescue: 'bee', rows: 12, cols: 8, types: 18, time: 280, goal: 'collect', gravity: 'right', ice: 4 },
  { rescue: 'giraffe', rows: 12, cols: 8, types: 22, time: 340, stones: 4, cages: 4, ice: 4, clocks: 4 },
];

export const BOSSES = {
  qua: { vi: 'Quạ Tinh Nghịch', en: 'Cheeky Crow' },
  golem: { vi: 'Golem Đá', en: 'Rock Golem' },
  may: { vi: 'Vua Mây Xám', en: 'Grey Cloud King' },
};

// ---------- CHƯƠNG ----------
// Chương 1: 24 màn giải cứu. Chương 2 "Bàn Địa Hình": 25 màn, đường nối quét mặt đất.
// Mỗi khu 5 màn theo nhịp: dạy luật (có bàn tay chỉ dẫn) → luyện → biến tấu → màn khó (tím, không bắt buộc) → chốt khu.
export const REGIONS2 = [
  { id: 'c2-seed', hazard: 'wind', bonus: 'butterfly', name: { vi: 'Vườn Hạt Giống', en: 'Seed Garden' }, bg: 'bg', badge: 'khu-dong-co', from: 24, to: 28,
    desc: { vi: 'Gỡ ô lộ mặt đất. Đường nối quét qua hạt giống thì hoa nở.', en: 'Clear tiles to reveal the ground. Links that sweep seeds make flowers bloom.' } },
  { id: 'c2-gem', hazard: 'rockfall', bonus: 'crystal', name: { vi: 'Mỏ Pha Lê', en: 'Crystal Mine' }, bg: 'bg-da', badge: 'khu-da', from: 29, to: 33,
    desc: { vi: 'Pha lê giấu dưới ô có dấu nhỏ ở góc. Cho đường nối quét qua để nhặt.', en: 'Tiles with a tiny crystal hide one. Sweep it with a link to collect it.' } },
  { id: 'c2-thorn', hazard: 'sandstorm', bonus: 'balloon', name: { vi: 'Rừng Gai', en: 'Thorn Woods' }, bg: 'bg-sa-mac', badge: 'khu-sa-mac', from: 34, to: 38,
    desc: { vi: 'Bụi gai chặn đường nối, cả ngoài mép bàn. Tìm lối khác!', en: 'Thorn bushes block links, even around the edge. Find another way!' } },
  { id: 'c2-ghost', hazard: 'blizzard', bonus: 'campfire', name: { vi: 'Đồi Gió Xám', en: 'Grey Wisp Hills' }, bg: 'bg-bang', badge: 'khu-bang', from: 39, to: 43,
    desc: { vi: 'Gió Xám bé đi lang thang. Quét trúng để bắt, mỗi con +6 giây.', en: 'Grey Wisps wander around. Sweep them to catch them, +6 s each.' } },
  { id: 'c2-king', hazard: 'wave', bonus: 'starfish', name: { vi: 'Đảo Vua Mây', en: 'Cloud King Isle' }, bg: 'bg-bien', badge: 'khu-bien', from: 44, to: 48,
    desc: { vi: 'Mọi thứ trộn lại. Cuối đảo, Vua Mây Xám quay trở lại!', en: 'Everything together. At the end, the Grey Cloud King returns!' } },
];

export const CHAPTERS = [
  { id: 1, name: { vi: 'Khu Rừng Gió Xám', en: 'The Grey Wind Forest' }, from: 0, to: 23, badge: 'khu-dong-co' },
  { id: 2, name: { vi: 'Bàn Địa Hình', en: 'Terrain Boards' }, from: 24, to: 48, badge: 'bc-pha-le', unlockAfter: 12 },
];
export const chapterOf = li => CHAPTERS.find(c => li >= c.from && li <= c.to) || CHAPTERS[0];

const T = (rescue, rows, cols, types, time, terrain, goal, need, extra = {}) =>
  ({ rescue, rows, cols, types, time, terrain, goal, need, ...extra });
LEVELS.push(
  // Vườn Hạt Giống 25–29
  T('bunny', 7, 6, 7, 160, { seeds: 10, seedsOut: 4 }, 'clear', 0, { tutorial: 'terrain', guide: true }),
  T('frog', 8, 6, 8, 160, { seeds: 14, seedsOut: 3 }, 'bloom', 10),
  T('chick', 8, 7, 9, 170, { seeds: 16, seedsOut: 4, holes: 4 }, 'bloom', 13, { ice: 3 }),
  T('bee', 9, 7, 10, 125, { seeds: 20, seedsOut: 4 }, 'bloom', 17, { challenge: true }),
  T('ladybug', 9, 7, 10, 180, { seeds: 18, seedsOut: 4 }, 'bloom', 15, { clocks: 3, cages: 3 }),
  // Mỏ Pha Lê 30–34
  T('fox', 8, 6, 8, 160, { gems: 7, gemsOut: 3 }, 'gems', 6, { tutorial: 'gems', guide: true }),
  T('koala', 8, 7, 9, 170, { gems: 9, gemsOut: 3, seeds: 4 }, 'gems', 8),
  T('mouse', 9, 7, 10, 180, { gems: 10, gemsOut: 2 }, 'gems', 9, { stones: 3 }),
  T('elephant', 9, 7, 11, 130, { gems: 12, gemsOut: 2 }, 'gems', 11, { ice: 4, challenge: true }),
  T('panda', 9, 7, 11, 190, { gems: 10, gemsOut: 3, seeds: 6 }, 'gems', 10, { cages: 3 }),
  // Rừng Gai 35–39
  T('cat', 8, 6, 8, 170, { thorns: 8, gems: 5, gemsOut: 3 }, 'gems', 5, { tutorial: 'thorn', guide: true }),
  T('bear', 8, 7, 9, 170, { thorns: 12, seeds: 12, holes: 3 }, 'bloom', 10),
  T('giraffe', 9, 7, 10, 180, { thorns: 14, gems: 8, gemsOut: 2, holes: 3 }, 'gems', 7),
  T('lion', 9, 7, 11, 140, { thorns: 18, gems: 9, holes: 3 }, 'gems', 8, { challenge: true }),
  T('cow', 9, 7, 11, 190, { thorns: 12, gems: 6, seeds: 8 }, 'gems', 6, { ice: 3 }),
  // Đồi Gió Xám 40–44
  T('penguin', 8, 6, 8, 170, { ghosts: 3 }, 'ghosts', 3, { tutorial: 'ghost', guide: true }),
  T('turtle', 8, 7, 9, 170, { ghosts: 4, gems: 5, thorns: 4 }, 'ghosts', 4),
  T('whale', 9, 7, 10, 180, { ghosts: 5, seeds: 10, holes: 4 }, 'ghosts', 5, { ghostSpeed: 1.3 }),
  T('octopus', 9, 7, 11, 140, { ghosts: 6, thorns: 10, holes: 3 }, 'ghosts', 6, { ghostSpeed: 1.1, challenge: true }),
  T('crab', 9, 7, 11, 190, { ghosts: 5, gems: 6, thorns: 6, holes: 4 }, 'ghosts', 5, { ghostSpeed: 1.3 }),
  // Đảo Vua Mây 45–49
  T('parrot', 9, 7, 10, 190, { seeds: 12, gems: 6, gemsOut: 2, thorns: 6 }, 'gems', 7),
  T('pig', 9, 7, 11, 190, { seeds: 18, seedsOut: 3, ghosts: 3, thorns: 6 }, 'bloom', 14),
  T('monkey', 9, 7, 11, 200, { gems: 9, ghosts: 4, thorns: 8, holes: 3 }, 'gems', 8, { cages: 3 }),
  T('unicorn', 10, 7, 12, 160, { gems: 10, ghosts: 4, thorns: 10, holes: 4 }, 'gems', 9, { ice: 4, challenge: true }),
  T('fox', 10, 7, 12, 240, { seeds: 10, gems: 6, ghosts: 4, thorns: 6, holes: 4 }, 'clear', 0, { boss: { id: 'may', every: 10, max: 10 } }),
);
// Phòng thí nghiệm: Bàn địa hình. Đường nối quét qua mặt đất (cả mép ngoài bàn).
export const LAB = [
  { name: { vi: 'Gieo hoa', en: 'Plant flowers' }, rescue: 'bunny', rows: 8, cols: 6, types: 8, time: 150,
    terrain: { seeds: 14, seedsOut: 4 }, tutorial: 'terrain' },
  { name: { vi: 'Săn pha lê', en: 'Crystal hunt' }, rescue: 'fox', rows: 8, cols: 7, types: 10, time: 150,
    terrain: { gems: 9, gemsOut: 3, seeds: 6 }, goal: 'gems', need: 7, tutorial: 'gems' },
  { name: { vi: 'Lối gai', en: 'Thorny paths' }, rescue: 'koala', rows: 9, cols: 7, types: 10, time: 170,
    terrain: { gems: 8, gemsOut: 2, thorns: 12, holes: 3 }, goal: 'gems', need: 6, tutorial: 'thorn' },
  { name: { vi: 'Vườn hoa nở', en: 'Blooming garden' }, rescue: 'bee', rows: 9, cols: 7, types: 11, time: 170,
    terrain: { seeds: 20, seedsOut: 4, thorns: 8, holes: 3 }, goal: 'bloom', need: 14 },
  { name: { vi: 'Bắt Gió Xám', en: 'Catch the Grey Wisps' }, rescue: 'panda', rows: 9, cols: 7, types: 11, time: 180,
    terrain: { ghosts: 5, gems: 6, thorns: 6, holes: 4 }, goal: 'ghosts', need: 5, tutorial: 'ghost' },
];
