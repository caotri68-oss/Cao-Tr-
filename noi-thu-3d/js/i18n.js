// Chữ trong game, tiếng Việt và tiếng Anh. Thêm ngôn ngữ: chép khối "en" và dịch.

const STR = {
  vi: {
    play: 'Chơi', continue: 'Chơi tiếp', zoo: 'Vườn Thú', settings: 'Cài đặt', back: 'Quay lại',
    level: 'Màn', score: 'Điểm', time: 'Thời gian', best: 'Kỷ lục',
    pause: 'Tạm dừng', resume: 'Chơi tiếp', restart: 'Chơi lại màn', toMap: 'Về bản đồ',
    next: 'Màn tiếp', retry: 'Thử lại', start: 'Bắt đầu', skip: 'Bỏ qua', ok: 'Đã hiểu',
    shuffle: 'Xáo bàn', locked: 'Chưa mở',
    goalClear: 'Xoá hết bàn', goalCages: 'Phá {n} lồng', goalCollect: 'Nối đủ các cặp',
    tilesLeft: '{n} ô', cagesLeft: '{a}/{b} lồng',
    rescueTitle: 'Đã giải cứu {name}!', rescueSub: 'Bạn ấy đã về Vườn Thú của bạn.',
    skillUnlocked: 'Kỹ năng mới: {skill}',
    loseTime: 'Hết giờ!', loseGrey: 'Gió Xám đã phủ kín bàn!', loseSub: 'Đừng lo, thử lại nhé.',
    combo: 'Combo x{n}', noMoves: 'Hết nước đi — tự xáo bàn', windFree: 'Gió tốt thổi tung lồng!',
    greyCreep: 'Gió Xám đang lan…', clockBonus: '+{n} giây',
    skill_hint: 'Mèo Mun soi đường', skill_water: 'Voi phun nước', skill_time: 'Khỉ ném chuối',
    skillDesc_hint: 'Chỉ ra một cặp nối được.', skillDesc_water: 'Chạm vào đá, băng, lồng hoặc ô xám để phá.',
    skillDesc_time: 'Cộng thêm 15 giây.',
    pickTarget: 'Chạm vào ô muốn phá', noTarget: 'Không có gì để phá',
    energy: 'Năng lượng', energyFull: 'Đầy năng lượng: +1 lượt kỹ năng',
    gravity_down: 'Ô dồn xuống ↓', gravity_up: 'Ô dồn lên ↑', gravity_left: 'Ô dồn trái ←', gravity_right: 'Ô dồn phải →',
    zooEmpty: 'Chưa có bạn thú nào. Qua màn đầu tiên để giải cứu bạn Cáo!', zooCount: '{a}/{b} bạn thú',
    zooHint: 'Chạm vào bạn thú để chơi cùng.',
    lang: 'Ngôn ngữ', sound: 'Âm thanh', music: 'Nhạc nền', vibrate: 'Rung', quality: 'Đồ hoạ',
    qAuto: 'Tự động', qLow: 'Nhẹ', qHigh: 'Đẹp', on: 'Bật', off: 'Tắt',
    replayStory: 'Xem lại câu chuyện', resetProgress: 'Xoá tiến trình', resetConfirm: 'Xoá hết sao và bạn thú đã cứu? Không hoàn tác được.',
    resetYes: 'Xoá', cancel: 'Huỷ', resetDone: 'Đã xoá tiến trình.',
    noWebgl: 'Máy này chưa bật được đồ hoạ 3D (WebGL). Hãy cập nhật trình duyệt Chrome hoặc Safari rồi mở lại.',
    regionDone: 'Khu Rừng đã rực rỡ trở lại!', regionDoneSub: 'Vùng tiếp theo sẽ có trong bản cập nhật.',
    story: [
      'Ngày xưa, Khu Rừng rực rỡ sắc màu, các bạn thú vui đùa khắp nơi.',
      'Một hôm, Gió Xám tràn tới. Nó hút hết màu sắc và nhốt các bạn thú vào những ô xám.',
      'Chỉ có một cách: nối những bạn thú giống nhau. Mỗi cặp được nối là trả lại một chút màu.',
      'Hãy giải cứu các bạn thú và đưa chúng về Vườn Thú của bạn!',
    ],
    tut_basic: 'Chạm 2 bạn thú giống nhau. Đường nối đi qua ô trống hoặc vòng ra mép bàn, gấp khúc tối đa 2 lần.',
    tut_clock: 'Ô có đồng hồ: nối được thì cộng thêm giờ.',
    tut_gravity: 'Màn này bàn bị nghiêng: nối xong, các ô sẽ trượt theo chiều mũi tên.',
    tut_ice: 'Ô đóng băng phải nối 2 lần: lần đầu vỡ băng, lần sau mới biến mất.',
    tut_stone: 'Đá chắn đường và không nối được. Voi phun nước phá được đá.',
    tut_cage: 'Bạn thú trong lồng chưa chạm được. Nối ô ngay cạnh lồng để phá lồng. Phá đủ lồng là thắng!',
    tut_collect: 'Nhiệm vụ: nối đủ số cặp của các bạn thú ghi ở trên cùng.',
    tut_boss: 'Trùm Đám Mây Xám! Cứ vài giây Gió Xám lại phủ xám một ô. Nối ô ngay cạnh để thổi tan. Đừng để kín 12 ô!',
    stars: 'sao',
  },
  en: {
    play: 'Play', continue: 'Continue', zoo: 'My Zoo', settings: 'Settings', back: 'Back',
    level: 'Level', score: 'Score', time: 'Time', best: 'Best',
    pause: 'Paused', resume: 'Resume', restart: 'Restart level', toMap: 'Back to map',
    next: 'Next level', retry: 'Try again', start: 'Start', skip: 'Skip', ok: 'Got it',
    shuffle: 'Shuffle', locked: 'Locked',
    goalClear: 'Clear the board', goalCages: 'Break {n} cages', goalCollect: 'Match the pairs',
    tilesLeft: '{n} tiles', cagesLeft: '{a}/{b} cages',
    rescueTitle: '{name} is free!', rescueSub: 'Your new friend moved into your zoo.',
    skillUnlocked: 'New skill: {skill}',
    loseTime: 'Time is up!', loseGrey: 'The Grey Wind covered the board!', loseSub: 'No worries, try again.',
    combo: 'Combo x{n}', noMoves: 'No moves left — shuffling', windFree: 'A kind breeze opened the cages!',
    greyCreep: 'The Grey Wind is spreading…', clockBonus: '+{n} sec',
    skill_hint: 'Black Cat sees a path', skill_water: 'Elephant water spray', skill_time: 'Monkey banana',
    skillDesc_hint: 'Shows one matching pair.', skillDesc_water: 'Tap a stone, ice, cage or grey tile to break it.',
    skillDesc_time: 'Adds 15 seconds.',
    pickTarget: 'Tap the tile to break', noTarget: 'Nothing to break',
    energy: 'Energy', energyFull: 'Energy full: +1 skill charge',
    gravity_down: 'Tiles slide down ↓', gravity_up: 'Tiles slide up ↑', gravity_left: 'Tiles slide left ←', gravity_right: 'Tiles slide right →',
    zooEmpty: 'No friends yet. Clear the first level to free the Fox!', zooCount: '{a}/{b} friends',
    zooHint: 'Tap a friend to play.',
    lang: 'Language', sound: 'Sound', music: 'Music', vibrate: 'Vibration', quality: 'Graphics',
    qAuto: 'Auto', qLow: 'Light', qHigh: 'Pretty', on: 'On', off: 'Off',
    replayStory: 'Replay the story', resetProgress: 'Reset progress', resetConfirm: 'Erase all stars and rescued friends? This cannot be undone.',
    resetYes: 'Erase', cancel: 'Cancel', resetDone: 'Progress erased.',
    noWebgl: 'This device could not start 3D graphics (WebGL). Update Chrome or Safari and open the game again.',
    regionDone: 'The Forest is full of colour again!', regionDoneSub: 'The next region arrives in an update.',
    story: [
      'Once, the Forest was full of colour and animals played everywhere.',
      'Then the Grey Wind came. It drained every colour and trapped the animals in grey tiles.',
      'There is one way out: match the same animals. Every pair you match brings some colour back.',
      'Free the animals and bring them home to your zoo!',
    ],
    tut_basic: 'Tap two matching animals. The link runs through empty space or around the edge, with at most 2 turns.',
    tut_clock: 'Tiles with a clock give you extra time.',
    tut_gravity: 'This board is tilted: after a match, tiles slide the way the arrow points.',
    tut_ice: 'Frozen tiles need two matches: the first breaks the ice, the second clears them.',
    tut_stone: 'Stones block the way and cannot be matched. The Elephant can break them.',
    tut_cage: 'Caged animals cannot be tapped. Match a tile next to a cage to break it. Break all cages to win!',
    tut_collect: 'Goal: match the pairs shown at the top.',
    tut_boss: 'Boss: the Grey Cloud! Every few seconds a tile turns grey. Match next to it to blow the grey away. Do not let 12 tiles go grey!',
    stars: 'stars',
  },
};

// Câu chuyện ngắn của từng bạn thú (hiện khi giải cứu).
export const ANIMAL_STORY = {
  vi: {
    fox: 'Bé Cáo bị lạc mẹ khi Gió Xám tới. Giờ bé đã tìm được đường về.',
    cat: 'Mèo Mun nhìn rõ trong bóng tối. Bé sẽ soi đường giúp bạn.',
    bunny: 'Thỏ con thích nhảy theo nhịp đồng hồ. Tích tắc, tích tắc!',
    bear: 'Gấu Nâu ngủ quên trong hang. Tỉnh dậy, cả rừng đã xám xịt.',
    elephant: 'Voi con có cái vòi phun nước mạnh nhất rừng. Đá cũng phải vỡ!',
    frog: 'Ếch Xanh nhớ cái hồ của mình. Màu xanh đang dần quay lại.',
    chick: 'Gà con nở ra đúng lúc Gió Xám tới. Đây là lần đầu bé thấy màu vàng.',
    koala: 'Koala ôm chặt cành cây suốt cơn gió. Giờ bé đã buông ra được rồi.',
    monkey: 'Khỉ con giấu cả kho chuối. Bé sẽ chia cho bạn khi cần thêm giờ.',
    panda: 'Gấu Trúc vốn chỉ có đen và trắng, nên bé không sợ Gió Xám chút nào.',
    ladybug: 'Bọ Rùa đếm lại từng chấm đen trên lưng. Đủ cả, không mất chấm nào!',
    bee: 'Ong Vàng đã lại thấy hoa. Rừng sắp có mật ngọt rồi.',
    mouse: 'Chuột Xám trốn trong lồng kín nhất. Cảm ơn bạn đã tìm ra bé.',
    lion: 'Sư Tử gầm một tiếng thật to. Gió Xám run rẩy lùi lại.',
    unicorn: 'Kỳ Lân mang cầu vồng trở lại. Khu Rừng đã rực rỡ như xưa!',
  },
  en: {
    fox: 'Little Fox got lost when the Grey Wind came. Now she has found her way home.',
    cat: 'Black Cat sees in the dark. She will light the way for you.',
    bunny: 'Bunny loves hopping to the beat of a clock. Tick, tock!',
    bear: 'Bear fell asleep in his cave and woke up to a grey forest.',
    elephant: 'Baby Elephant has the strongest water spray in the forest. Even stones break!',
    frog: 'Frog misses his pond. The green is slowly coming back.',
    chick: 'Chick hatched just as the Grey Wind arrived. Today she sees yellow for the first time.',
    koala: 'Koala held on to a branch through the whole storm. Now she can let go.',
    monkey: 'Monkey hid a whole stash of bananas. He shares them when you need more time.',
    panda: 'Panda is only black and white, so he was never afraid of the Grey Wind.',
    ladybug: 'Ladybug counts the dots on her back again. All there!',
    bee: 'Bee can see flowers again. Honey is on its way.',
    mouse: 'Mouse hid in the tightest cage of all. Thank you for finding her.',
    lion: 'Lion roars, and the Grey Wind trembles and backs away.',
    unicorn: 'Unicorn brings the rainbow back. The Forest shines like before!',
  },
};

let lang = 'vi';
export function setLang(l) { lang = STR[l] ? l : 'vi'; document.documentElement.lang = lang; }
export function getLang() { return lang; }
export function detectLang() {
  const n = (navigator.language || 'vi').toLowerCase();
  return n.startsWith('vi') ? 'vi' : 'en';
}
export function t(key, vars) {
  let s = STR[lang][key];
  if (s === undefined) s = STR.vi[key];
  if (s === undefined) return key;
  if (vars && typeof s === 'string') for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
}
