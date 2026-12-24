// Cài đặt sản phẩm: đổi tên game, bộ hình, tên thú ở đây — không cần sửa code khác.
// Thêm bộ hình mới: chạy tools/cat-hinh.py để tạo ảnh lưới 6×4, rồi trỏ "atlas.src" tới file đó.

export const CONFIG = {
  name: { vi: 'Nối Thú 3D', en: 'Zoo Link 3D' },
  tagline: {
    vi: 'Nối thú — trả màu cho thế giới',
    en: 'Match the animals, bring the colour back',
  },
  atlas: { src: 'assets/animals.webp', cols: 6, rows: 4 },
  // Thứ tự đúng như trong ảnh lưới: trái → phải, trên → dưới.
  animals: [
    { id: 'fox', vi: 'Cáo', en: 'Fox', color: '#f47b20' },
    { id: 'panda', vi: 'Gấu trúc', en: 'Panda', color: '#3a3a44' },
    { id: 'chick', vi: 'Gà con', en: 'Chick', color: '#ffd21f' },
    { id: 'pig', vi: 'Heo', en: 'Pig', color: '#f7a1b5' },
    { id: 'koala', vi: 'Koala', en: 'Koala', color: '#9aa0ab' },
    { id: 'frog', vi: 'Ếch', en: 'Frog', color: '#76d13d' },
    { id: 'bunny', vi: 'Thỏ', en: 'Bunny', color: '#ffd6e0' },
    { id: 'bear', vi: 'Gấu nâu', en: 'Bear', color: '#9a5a2e' },
    { id: 'lion', vi: 'Sư tử', en: 'Lion', color: '#f39a1e' },
    { id: 'whale', vi: 'Cá voi', en: 'Whale', color: '#2f8be6' },
    { id: 'octopus', vi: 'Bạch tuộc', en: 'Octopus', color: '#a35ee6' },
    { id: 'crab', vi: 'Cua', en: 'Crab', color: '#ee3b2f' },
    { id: 'penguin', vi: 'Chim cánh cụt', en: 'Penguin', color: '#23336e' },
    { id: 'cat', vi: 'Mèo Mun', en: 'Black Cat', color: '#7ed321' },
    { id: 'cow', vi: 'Bò sữa', en: 'Cow', color: '#f2a7b0' },
    { id: 'monkey', vi: 'Khỉ', en: 'Monkey', color: '#b8743c' },
    { id: 'elephant', vi: 'Voi', en: 'Elephant', color: '#7fb2f0' },
    { id: 'giraffe', vi: 'Hươu cao cổ', en: 'Giraffe', color: '#f5bf1f' },
    { id: 'turtle', vi: 'Rùa', en: 'Turtle', color: '#2cc7a6' },
    { id: 'ladybug', vi: 'Bọ rùa', en: 'Ladybug', color: '#e3262c' },
    { id: 'bee', vi: 'Ong', en: 'Bee', color: '#f8c916' },
    { id: 'unicorn', vi: 'Kỳ lân', en: 'Unicorn', color: '#e58be0' },
    { id: 'parrot', vi: 'Vẹt', en: 'Parrot', color: '#e23a2a' },
    { id: 'mouse', vi: 'Chuột', en: 'Mouse', color: '#b7b7c4' },
  ],
  // Kỹ năng gắn với thú — mở khi giải cứu được con đó.
  skills: {
    hint: { animal: 'cat', charges: 2 },
    water: { animal: 'elephant', charges: 1 },
    time: { animal: 'monkey', charges: 1, seconds: 15 },
  },
  shufflesPerLevel: 3,
  comboWindowMs: 3000,
};

export const animalIndex = id => CONFIG.animals.findIndex(a => a.id === id);
