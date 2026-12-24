// Điều khiển game: màn hình, luật thời gian, điểm, kỹ năng, lưu tiến trình.
import { CONFIG, animalIndex } from './config.js';
import { LEVELS, REGION } from './levels.js';
import { generateLevel, makeRng } from './model.js';
import { t, setLang, getLang, detectLang, ANIMAL_STORY } from './i18n.js';
import { Sound } from './audio.js';

const $ = id => document.getElementById(id);
const SAVE_KEY = 'noithu3d-save-v1';
const ICON = {
  pause: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="2"/><rect x="14" y="4" width="5" height="16" rx="2"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15.5 3.5 7 12l8.5 8.5 2.1-2.1L11.2 12l6.4-6.4z"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7 7 0 0 0-1.7-1L15 3h-4l-.4 2.9a7 7 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7 7 0 0 0 1.7 1L11 21h4l.4-2.9a7 7 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5A3.5 3.5 0 1 1 13 8.5a3.5 3.5 0 0 1 0 7z"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24"><path d="M17 3l4 4-4 4V8h-2.6l-2.2 2.8-1.6-2L13 6h4zM3 6h4.2l9.2 12H17v-3l4 4-4 4v-3h-1.6L6.2 8H3zm0 12h3.2l2.6-3.3 1.6 2L7.2 20H3z"/></svg>',
  star: c => `<svg viewBox="0 0 24 24"><path fill="${c}" stroke="#b87400" stroke-width="1.2" stroke-linejoin="round" d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.2l-5.8 3.2 1.2-6.5L2.6 9.4l6.5-.8z"/></svg>`,
  lock: '<svg class="lock" viewBox="0 0 24 24"><path d="M7 10V8a5 5 0 0 1 10 0v2h1.5v11h-13V10zm2.5 0h5V8a2.5 2.5 0 0 0-5 0z"/></svg>',
};
const GOLD = '#ffd23f', DIM = '#e8e1d2';

// ---------- lưu trữ ----------
const save = (() => {
  const def = { lang: detectLang(), sfx: true, music: true, vib: true, quality: 'auto', stars: [], best: [], story: false, tut: {} };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return s ? { ...def, ...s } : def; } catch (e) { return def; }
})();
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* trình duyệt chặn lưu */ } };

const rescued = () => LEVELS.map((L, i) => (save.stars[i] > 0 ? animalIndex(L.rescue) : -1)).filter(i => i >= 0);
const currentLevel = () => { const i = LEVELS.findIndex((_, k) => !(save.stars[k] > 0)); return i < 0 ? LEVELS.length - 1 : i; };
const skillUnlocked = k => rescued().includes(animalIndex(CONFIG.skills[k].animal));
const regionProgress = () => LEVELS.filter((_, i) => save.stars[i] > 0).length / LEVELS.length;
const animalName = i => CONFIG.animals[i][getLang()] || CONFIG.animals[i].vi;
const faceStyle = i => `background-position:${(i % 6) * 20}% ${Math.floor(i / 6) * 33.333}%`;
const face = (i, cls = 'face') => `<i class="${cls}" style="${faceStyle(i)}"></i>`;
const isTest = location.hash === '#test';

const sound = new Sound();
sound.sfxOn = save.sfx; sound.musicOn = save.music;
let scene = null, screen = 'title', game = null, rand = makeRng(Date.now() & 0xffffffff);

// ---------- tiện ích giao diện ----------
function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  screen = id;
}
let toastTimer = 0;
function toast(msg, ms = 1600) {
  const el = $('toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), ms);
}
function floater(text, x, y, cls = '') {
  const el = document.createElement('div'); el.className = 'float ' + cls; el.textContent = text;
  el.style.left = Math.max(90, Math.min(innerWidth - 90, x)) + 'px'; el.style.top = Math.max(60, y) + 'px';
  $('floaters').appendChild(el); setTimeout(() => el.remove(), 1000);
}
function vibrate(ms) { if (save.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* bỏ qua */ } }
function modal(html, onBind) {
  $('modalCard').innerHTML = html; $('modal').hidden = false;
  onBind && onBind($('modalCard'));
  const f = $('modalCard').querySelector('button'); f && f.focus({ preventScroll: true });
}
function paperRain(n) { // pháo giấy rơi phía trên bảng thắng
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = ['#ff5d8f', '#ffd23f', '#3ec1ff', '#6ee27a', '#b26bff', '#ff8a3d'];
  const box = $('paper');
  box.innerHTML = Array.from({ length: n }, () => {
    const d = 2.6 + Math.random() * 2.2;
    return `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${cols[Math.random() * 6 | 0]};animation-duration:${d.toFixed(2)}s;animation-delay:${(Math.random() * 1.6).toFixed(2)}s;--dx:${((Math.random() - 0.5) * 120).toFixed(0)}px;--r:${(540 + Math.random() * 900).toFixed(0)}deg"></i>`;
  }).join('');
  clearTimeout(paperRain.t); paperRain.t = setTimeout(() => { box.innerHTML = ''; }, 6500);
}
function closeModal() { $('modal').hidden = true; $('modalCard').innerHTML = ''; }
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Tranh nền vẽ tay: xám dần → rực rỡ theo tiến trình (dùng 1 hình + bộ lọc)
const bgEl = document.getElementById('bg');
function hookBackground() {
  scene.onMode = painted => bgEl.classList.toggle('off', !painted);
  scene.onColor = t => { bgEl.style.filter = `grayscale(${((1 - t) * 0.9).toFixed(3)}) brightness(${(0.9 + 0.1 * t).toFixed(3)})`; };
}

function applyTexts() {
  const name = CONFIG.name[getLang()];
  const [a, b] = name.split(/ (?=3D$)/);
  $('logo').innerHTML = getLang() === 'vi'
    ? `<img src="assets/ui/logo.webp" alt="${esc(name)}">`
    : esc(a) + (b ? ' <span>' + esc(b) + '</span>' : '');
  document.title = name;
  $('tagline').textContent = CONFIG.tagline[getLang()];
  $('bPlay').textContent = save.stars.some(s => s > 0) ? t('continue') : t('play');
  $('bZoo').textContent = t('zoo');
  $('bSettings').innerHTML = ICON.gear; $('bSettings').setAttribute('aria-label', t('settings'));
  for (const id of ['bMapBack', 'bZooBack']) { $(id).innerHTML = ICON.back; $(id).setAttribute('aria-label', t('back')); }
  $('bPause').innerHTML = ICON.pause; $('bPause').setAttribute('aria-label', t('pause'));
  $('bStorySkip').textContent = t('skip');
  $('zooTitle').textContent = t('zoo');
}

// ---------- khởi động ----------
function loadAtlas() {
  return new Promise((res, rej) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', CONFIG.atlas.src); xhr.responseType = 'blob';
    xhr.onprogress = e => { if (e.lengthComputable) $('loading').textContent = `${t('play')}… ${Math.round(e.loaded / e.total * 100)}%`; };
    xhr.onload = () => {
      if (xhr.status && xhr.status >= 400) return rej(new Error('atlas ' + xhr.status));
      const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = URL.createObjectURL(xhr.response);
    };
    xhr.onerror = () => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = CONFIG.atlas.src; };
    xhr.send();
  });
}
function resolveQuality() {
  if (save.quality !== 'auto') return save.quality;
  return matchMedia('(pointer: coarse)').matches ? 'medium' : 'high';
}

async function boot() {
  setLang(save.lang); applyTexts();
  let img;
  try { img = await loadAtlas(); } catch (e) { fatal('Không tải được hình thú. Kiểm tra mạng rồi mở lại.'); return; }
  try {
    const { Scene3D } = await import('./scene.js');
    scene = new Scene3D($('gl'), img, CONFIG, resolveQuality());
  } catch (e) { console.error(e); fatal(t('noWebgl')); return; }
  hookBackground(); scene.onColor(scene.appliedColor ?? 0.6);
  let slow = 0;
  scene.onFps = fps => {
    if (save.quality !== 'auto' || screen !== 'scrGame') return;
    if (fps < 40) slow++; else slow = 0;
    if (slow >= 2 && scene.quality !== 'low') { scene.setQuality(scene.quality === 'high' ? 'medium' : 'low'); slow = 0; }
  };
  scene.onFrame = onFrame;
  $('loading').hidden = true; $('titleBtns').hidden = false;
  bindInput();
  const h = window.claude && window.claude.hot;
  if (h && h.snapshot) h.snapshot(() => ({ screen, li: game ? game.li : null }));
  const start = d => { if (d && d.screen === 'scrMap') showMap(); else showTitle(); };
  if (h && h.ready) h.ready(start); else start(h && h.data ? h.data : {});
}
function fatal(msg) { $('loading').hidden = true; $('fatalMsg').textContent = msg; $('fatal').hidden = false; }

// ---------- màn chào / câu chuyện / bản đồ / vườn thú ----------
function showTitle() {
  game = null; closeModal(); show('scrTitle'); applyTexts();
  scene.setMode('menu'); scene.setZooAnimals(rescued());
  scene.setColorTarget(0.6 + regionProgress() * 0.4);
}

function showStory(then) {
  show('scrStory');
  scene.setColorTarget(0.02);
  const lines = t('story'); let i = 0;
  const render = () => {
    $('storyText').textContent = lines[i];
    $('storyDots').innerHTML = lines.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
    $('bStoryNext').textContent = i < lines.length - 1 ? '›' : t('start');
    if (i === 2) scene.setColorTarget(0.35);
    if (i === 3) scene.setColorTarget(0.6);
  };
  const done = () => { save.story = true; persist(); then(); };
  $('bStoryNext').onclick = () => { sound.select(); if (i < lines.length - 1) { i++; render(); } else done(); };
  $('bStorySkip').onclick = done;
  render();
}

function showMap() {
  game = null; closeModal(); show('scrMap');
  scene.setMode('menu'); scene.setZooAnimals(rescued());
  scene.setColorTarget(0.6 + regionProgress() * 0.4);
  $('regionName').textContent = REGION.name[getLang()];
  const total = save.stars.reduce((a, b) => a + (b || 0), 0);
  $('starTotal').innerHTML = ICON.star(GOLD) + `${total}/${LEVELS.length * 3}`;
  const cur = currentLevel(), stepY = 112, W = Math.min(420, innerWidth - 32);
  const pts = LEVELS.map((_, i) => ({ x: W / 2 + Math.sin(i * 1.15) * W * 0.3, y: 60 + (LEVELS.length - 1 - i) * stepY }));
  const H = 60 + LEVELS.length * stepY;
  const nodes = LEVELS.map((L, i) => {
    const done = save.stars[i] > 0, locked = i > cur, a = animalIndex(L.rescue);
    const stars = done ? [0, 1, 2].map(k => ICON.star(k < save.stars[i] ? GOLD : DIM)).join('') : '';
    const inner = done ? face(a) : `<span class="num">${i + 1}</span>${locked ? ICON.lock : ''}`;
    return `<button class="node ${locked ? 'locked' : ''} ${i === cur && !done ? 'current' : ''}" data-i="${i}" style="left:${pts[i].x}px;top:${pts[i].y - 40}px" type="button" aria-label="${t('level')} ${i + 1}">
      ${L.boss ? '<span class="boss">BOSS</span>' : ''}<span class="disc">${inner}</span><span class="stars">${stars}</span></button>`;
  }).join('');
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ');
  $('mapPath').style.height = H + 'px';
  $('mapPath').innerHTML = `<svg class="trail" width="${W}" height="${H}"><path d="${d}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 18"/></svg>` + nodes;
  $('mapPath').querySelectorAll('.node').forEach(n => n.onclick = () => {
    const i = +n.dataset.i;
    if (i > cur) { sound.wrong(); toast(t('locked')); return; }
    sound.select(); startLevel(i);
  });
  requestAnimationFrame(() => { const el = $('mapScroll'); el.scrollTop = Math.max(0, pts[cur].y - el.clientHeight / 2); });
}

function showZoo() {
  closeModal(); show('scrZoo');
  const list = rescued();
  scene.setMode('zoo'); scene.setZooAnimals(list);
  requestAnimationFrame(zooInsets);
  scene.setColorTarget(0.6 + regionProgress() * 0.4);
  $('zooCount').textContent = t('zooCount', { a: list.length, b: CONFIG.animals.length });
  $('zooHint').textContent = list.length ? t('zooHint') : t('zooEmpty');
}

function zooInsets() {
  const bar = document.querySelector('#scrZoo .bar'), hint = $('zooHint');
  scene.setInsets(bar.offsetHeight + 4, innerHeight - hint.getBoundingClientRect().top + 8);
}

// ---------- màn chơi ----------
function startLevel(li) {
  closeModal();
  const def = LEVELS[li];
  const rescueIdx = animalIndex(def.rescue);
  const gen = generateLevel({ ...def, include: [rescueIdx] }, rand);
  const charges = {};
  for (const k of Object.keys(CONFIG.skills)) charges[k] = skillUnlocked(k) ? CONFIG.skills[k].charges : 0;
  game = {
    li, def, board: gen.board, goal: gen.goal, rescueIdx, score: 0,
    time: def.time, timeMax: def.time, sel: null, combo: 0, lastMatch: 0, energy: 0, charges,
    shuffles: CONFIG.shufflesPerLevel, targeting: false, greyTimer: 0, over: false, paused: false, busy: false,
    total: gen.board.clearableLeft(), cagesTotal: gen.board.cagesLeft(), tutorial: false,
  };
  show('scrGame');
  scene.buildBoard(game.board);
  scene.setColorTarget(0.15, true);
  renderHud(); renderSkills();
  requestAnimationFrame(() => scene.setInsets($('hudTop').offsetHeight + 6, $('hudBottom').offsetHeight + 8));
  if (def.gravity && def.gravity !== 'none') setTimeout(() => toast(t('gravity_' + def.gravity), 2200), 400);
  const tut = def.tutorial;
  if (tut && !save.tut[tut]) showTutorial(tut, rescueIdx);
}

function showTutorial(key, animal) {
  game.tutorial = true;
  const el = $('tut');
  const ico = { ice: 'ice', stone: 'rock', cage: 'cage', clock: 'clock', boss: 'cloud' }[key];
  el.innerHTML = `${ico ? `<img class="tico" src="assets/ui/${ico}.webp" alt="">` : face(animal)}<div><p>${esc(t('tut_' + key))}</p><button class="btn green" type="button" id="bTutOk">${t('ok')}</button></div>`;
  el.hidden = false;
  $('bTutOk').onclick = () => { el.hidden = true; game.tutorial = false; save.tut[key] = true; persist(); sound.select(); };
}

function goalProgress() {
  const g = game.goal, b = game.board;
  if (g.kind === 'cages') return 1 - b.cagesLeft() / Math.max(1, game.cagesTotal);
  if (g.kind === 'collect') { const need = g.items.reduce((a, x) => a + x.need, 0); return g.items.reduce((a, x) => a + Math.min(x.need, x.got), 0) / need; }
  return 1 - b.clearableLeft() / Math.max(1, game.total);
}
function goalDone() {
  const g = game.goal;
  if (g.kind === 'cages') return game.board.cagesLeft() === 0;
  if (g.kind === 'collect') return g.items.every(x => x.got >= x.need) || game.board.clearableLeft() === 0;
  return game.board.clearableLeft() === 0;
}

function renderHud() {
  const g = game;
  $('lvChip').innerHTML = `${face(g.rescueIdx)}${t('level')} ${g.li + 1}`;
  $('scoreChip').textContent = g.score.toLocaleString(getLang() === 'vi' ? 'vi-VN' : 'en-US');
  $('timeTxt').textContent = fmt(g.time);
  const f = Math.max(0, Math.min(1, g.time / g.timeMax));
  $('timerBar').style.transform = `scaleX(${f})`;
  $('timer').classList.toggle('low', f < 0.2);
  $('energyBar').style.width = Math.min(100, g.energy) + '%';
  let goalHtml = '';
  if (g.goal.kind === 'clear') goalHtml = `<span class="chip goal">${t('goalClear')} · <b>${t('tilesLeft', { n: g.board.clearableLeft() })}</b></span>`;
  if (g.goal.kind === 'cages') goalHtml = `<span class="chip goal">${t('goalCages', { n: g.cagesTotal })} · <b>${t('cagesLeft', { a: g.cagesTotal - g.board.cagesLeft(), b: g.cagesTotal })}</b></span>`;
  if (g.goal.kind === 'collect') goalHtml = g.goal.items.map(x => `<span class="chip goal">${face(x.type)}<b>${Math.min(x.got, x.need)}/${x.need}</b></span>`).join('');
  if (g.def.boss) goalHtml += `<span class="tag">${t('greyCreep')} ${g.board.greyCount()}/${g.def.boss.max}</span>`;
  if (g.def.gravity && g.def.gravity !== 'none') goalHtml += `<span class="tag grav">${t('gravity_' + g.def.gravity)}</span>`;
  $('goals').innerHTML = goalHtml;
}

function renderSkills() {
  const g = game;
  const html = Object.keys(CONFIG.skills).map(k => {
    const unlocked = skillUnlocked(k), n = g.charges[k], a = animalIndex(CONFIG.skills[k].animal);
    return `<button class="skill ${unlocked ? '' : 'locked'} ${g.targeting && k === 'water' ? 'armed' : ''}" data-k="${k}" type="button" ${unlocked && n > 0 ? '' : 'disabled'} aria-label="${esc(t('skill_' + k))}" title="${esc(t('skill_' + k) + ': ' + t('skillDesc_' + k))}">
      ${face(a)}<span class="badge">${unlocked ? n : '?'}</span></button>`;
  }).join('') + `<button class="skill shuffle" id="bShuffle" type="button" ${g.shuffles > 0 ? '' : 'disabled'} aria-label="${t('shuffle')}" title="${t('shuffle')}">${ICON.shuffle}<span class="badge">${g.shuffles}</span></button>`;
  $('skills').innerHTML = html;
  $('skills').querySelectorAll('[data-k]').forEach(b => b.onclick = () => useSkill(b.dataset.k));
  $('bShuffle').onclick = () => {
    if (!canAct() || g.shuffles <= 0) return;
    g.shuffles--; deselect(); doShuffle(); sound.skill(); renderSkills();
  };
}

const canAct = () => game && !game.over && !game.paused && !game.tutorial && screen === 'scrGame';

function deselect() { if (game.sel) { scene.setSelected(game.sel, false); game.sel = null; } }

function onTap(r, c) {
  const g = game; if (!canAct() || g.busy) return;
  const tile = g.board.g[r][c];
  if (g.targeting) { g.targeting = false; renderSkills(); if (tile) waterOn(tile); else toast(t('noTarget')); return; }
  if (!tile) { deselect(); return; }
  if (!g.board.selectable(tile)) { scene.shake(tile); sound.wrong(); vibrate(20); return; }
  if (!g.sel) { g.sel = tile; scene.setSelected(tile, true); sound.select(); return; }
  if (g.sel === tile) { deselect(); return; }
  const path = g.board.findPath(g.sel, tile);
  if (!path) {
    if (g.sel.type !== tile.type) { scene.shake(tile); sound.wrong(); }
    else sound.select();
    deselect(); g.sel = tile; scene.setSelected(tile, true);
    return;
  }
  doMatch(g.sel, tile, path);
}

function doMatch(a, b, path) {
  const g = game;
  g.sel = null;
  scene.setSelected(b, true);
  scene.setHint([]);
  scene.showPath(path);
  const now = performance.now();
  g.combo = now - g.lastMatch < CONFIG.comboWindowMs ? g.combo + 1 : 1;
  g.lastMatch = now;
  const ev = g.board.apply(a, b);
  sound.match(g.combo); vibrate(12);
  const mid = scene.project(...path[Math.floor(path.length / 2)]);
  if (ev.cracked.length) {
    for (const t2 of ev.cracked) scene.crack(t2);
    scene.setSelected(a, false); scene.setSelected(b, false);
    sound.crack(); g.score += 5 * g.combo;
  }
  if (ev.removed.length) {
    scene.removeTiles(ev.removed);
    g.score += 10 * Math.min(6, g.combo) + (g.combo >= 3 ? 5 * g.combo : 0);
    if (g.goal.kind === 'collect') for (const it of g.goal.items) if (it.type === ev.removed[0].type) it.got++;
  }
  if (ev.clocks) {
    g.time = Math.min(g.timeMax, g.time + 10 * ev.clocks); sound.clock();
    floater(t('clockBonus', { n: 10 * ev.clocks }), mid.x, mid.y - 40, 'time');
  }
  if (g.combo >= 2 && !goalDone()) floater(t('combo', { n: g.combo }), mid.x, mid.y, 'combo');
  setTimeout(() => {
    if (ev.freed.length) { ev.freed.forEach(x => scene.freeCage(x)); sound.free(); }
    if (ev.cleansed.length) { ev.cleansed.forEach(x => scene.cleanse(x)); sound.cleanse(); }
  }, 180);
  if (ev.moved.length) setTimeout(() => scene.moveTiles(ev.moved), 230);
  g.energy += 8 + g.combo * 3;
  if (g.energy >= 100) grantEnergy();
  scene.setColorTarget(0.15 + goalProgress() * 0.8);
  renderHud();
  if (goalDone()) { g.busy = true; setTimeout(win, 520); return; }
  checkDeadlock();
}

function grantEnergy() {
  const g = game; g.energy = 0;
  const open = Object.keys(CONFIG.skills).filter(skillUnlocked);
  const quiet = goalDone();
  if (!open.length) { g.time = Math.min(g.timeMax, g.time + 5); if (!quiet) toast(t('clockBonus', { n: 5 })); return; }
  open.sort((x, y) => g.charges[x] - g.charges[y]);
  g.charges[open[0]]++; if (!quiet) { toast(t('energyFull')); sound.free(); } renderSkills();
}

function checkDeadlock() {
  const g = game;
  if (g.board.findMove()) return;
  g.busy = true;
  setTimeout(() => { toast(t('noMoves')); doShuffle(); g.busy = false; }, 600);
}
function doShuffle() {
  const { released } = game.board.shuffle(rand);
  scene.resetTypes(game.board); scene.syncFlags(game.board);
  if (released.length) toast(t('windFree'));
  scene.setHint([]); renderHud();
}

function useSkill(k) {
  const g = game; if (!canAct() || g.charges[k] <= 0) return;
  if (k === 'hint') {
    const m = g.board.findMove(); if (!m) return;
    g.charges.hint--; scene.setHint([m.a, m.b]); sound.skill();
  }
  if (k === 'time') {
    g.charges.time--; g.time += CONFIG.skills.time.seconds; sound.skill();
    floater(t('clockBonus', { n: CONFIG.skills.time.seconds }), innerWidth / 2, innerHeight * 0.45, 'time');
  }
  if (k === 'water') {
    const hasTarget = g.board.tiles().some(x => x.stone || x.ice || x.cage || x.grey);
    if (!hasTarget) { toast(t('noTarget')); return; }
    g.targeting = !g.targeting; deselect();
    if (g.targeting) toast(t('pickTarget'), 2400);
  }
  renderSkills(); renderHud();
}
function waterOn(tile) {
  const g = game;
  if (!(tile.stone || tile.ice || tile.cage || tile.grey)) { toast(t('noTarget')); return; }
  g.charges.water--; sound.splash(); scene.splash(tile);
  setTimeout(() => {
    if (tile.stone) {
      g.board.g[tile.r][tile.c] = null; scene.breakStone(tile);
      const moved = g.board.applyGravity(); if (moved.length) scene.moveTiles(moved);
    } else if (tile.ice) { tile.ice = 0; scene.crack(tile); }
    else if (tile.cage) { tile.cage = false; scene.freeCage(tile); sound.free(); }
    else if (tile.grey) { tile.grey = false; scene.cleanse(tile); }
    renderSkills(); renderHud();
    scene.setColorTarget(0.15 + goalProgress() * 0.8);
    if (goalDone()) { g.busy = true; setTimeout(win, 400); } else checkDeadlock();
  }, 380);
}

let lastWall = performance.now();
function onFrame() {
  const now = performance.now(), dt = Math.min(0.25, (now - lastWall) / 1000); lastWall = now;
  const g = game;
  if (!g || g.over || g.paused || g.tutorial || screen !== 'scrGame') return;
  g.time -= dt;
  if (g.def.boss) {
    g.greyTimer += dt;
    if (g.greyTimer >= g.def.boss.every) {
      g.greyTimer = 0;
      const cand = g.board.tiles().filter(x => g.board.selectable(x) && x !== g.sel && !x.ice);
      if (cand.length > 2) {
        const x = cand[Math.floor(rand() * cand.length)]; x.grey = true; scene.setGrey(x); sound.grey();
        if (g.board.greyCount() >= g.def.boss.max) { lose('grey'); return; }
        if (!g.board.findMove()) checkDeadlock();
      }
    }
  }
  if (g.time <= 0) { g.time = 0; lose('time'); return; }
  if (((g.time * 4) | 0) !== g._lastHud) { g._lastHud = (g.time * 4) | 0; renderHud(); }
}

function starsFor(g) { const f = g.time / g.timeMax; return f >= 0.45 ? 3 : f >= 0.2 ? 2 : 1; }

function win() {
  const g = game; if (g.over) return;
  g.over = true; deselect();
  const bonus = Math.ceil(g.time) * 5; g.score += bonus;
  const stars = starsFor(g);
  const first = !(save.stars[g.li] > 0);
  const unlock = first && g.def.unlock ? g.def.unlock : null;
  save.stars[g.li] = Math.max(save.stars[g.li] || 0, stars);
  save.best[g.li] = Math.max(save.best[g.li] || 0, g.score);
  persist();
  scene.setColorTarget(1); scene.celebrate(g.rescueIdx, k => sound.firework(k)); sound.win(); vibrate(40);
  renderHud();
  const story = ANIMAL_STORY[getLang()][g.def.rescue] || '';
  const last = g.li === LEVELS.length - 1;
  setTimeout(() => {
    const unlockHtml = unlock ? `<div class="unlock">${face(animalIndex(CONFIG.skills[unlock].animal))}<div><b>${esc(t('skillUnlocked', { skill: t('skill_' + unlock) }))}</b><span>${esc(t('skillDesc_' + unlock))}</span></div></div>` : '';
    const regionHtml = last && first ? `<p><b>${esc(t('regionDone'))}</b></p><p class="sub">${esc(t('regionDoneSub'))}</p>` : '';
    modal(`<div class="starrow">${[0, 1, 2].map(k => ICON.star(GOLD).replace('<svg', `<svg class="${k < stars ? 'on' : 'off'}" style="animation-delay:${0.25 + k * 0.28}s"`)).join('')}</div>
      <div class="hero"><i class="rays"></i>${face(g.rescueIdx, 'face bigface')}</div>
      <h3>${esc(t('rescueTitle', { name: animalName(g.rescueIdx) }))}</h3>
      <p>${esc(story)}</p>
      <p class="sub">${t('score')}: <b>${g.score.toLocaleString()}</b> · ${t('best')}: ${(save.best[g.li] || 0).toLocaleString()}</p>
      ${unlockHtml}${regionHtml}
      <div class="btns">
        ${last ? '' : `<button class="btn green" id="mNext" type="button">${t('next')}</button>`}
        <button class="btn cream" id="mZoo" type="button">${t('zoo')}</button>
        <button class="btn cream" id="mMap" type="button">${t('toMap')}</button>
      </div>`, () => {
      [0, 1, 2].forEach(k => k < stars && setTimeout(() => sound.star(k), 420 + k * 280));
      paperRain(scene.quality === 'low' ? 24 : 48);
      if ($('mNext')) $('mNext').onclick = () => startLevel(g.li + 1);
      $('mZoo').onclick = showZoo; $('mMap').onclick = showMap;
    });
  }, 1400);
}

function lose(reason) {
  const g = game; if (g.over) return;
  g.over = true; deselect(); sound.lose(); vibrate([30, 40, 30]);
  renderHud();
  setTimeout(() => modal(`${face(g.rescueIdx, 'face bigface')}
    <h3>${esc(reason === 'grey' ? t('loseGrey') : t('loseTime'))}</h3><p class="sub">${esc(t('loseSub'))}</p>
    <div class="btns"><button class="btn green" id="mRetry" type="button">${t('retry')}</button>
    <button class="btn cream" id="mMap" type="button">${t('toMap')}</button></div>`, () => {
    $('mRetry').onclick = () => startLevel(g.li); $('mMap').onclick = showMap;
  }), 600);
}

function pauseGame() {
  const g = game; if (!g || g.over || g.paused) return;
  g.paused = true; sound.select();
  modal(`<h3>${t('pause')}</h3><p class="sub">${t('level')} ${g.li + 1} · ${t('score')} ${g.score} · ${fmt(g.time)}</p>
    <div class="btns"><button class="btn green" id="mResume" type="button">${t('resume')}</button>
    <button class="btn cream" id="mRestart" type="button">${t('restart')}</button>
    <button class="btn cream" id="mSet" type="button">${t('settings')}</button>
    <button class="btn cream" id="mMap" type="button">${t('toMap')}</button></div>`, () => {
    $('mResume').onclick = () => { closeModal(); g.paused = false; };
    $('mRestart').onclick = () => startLevel(g.li);
    $('mSet').onclick = () => showSettings(() => { g.paused = false; pauseGame(); g.paused = true; });
    $('mMap').onclick = showMap;
  });
}

// ---------- cài đặt ----------
function showSettings(onClose) {
  const seg = (id, opts, val) => `<div class="seg" id="${id}">${opts.map(([v, label]) => `<button type="button" data-v="${v}" class="${String(v) === String(val) ? 'on' : ''}">${label}</button>`).join('')}</div>`;
  const onOff = (id, val) => seg(id, [[true, t('on')], [false, t('off')]], val);
  modal(`<h3>${t('settings')}</h3>
    <div class="setrow">${t('lang')}${seg('sLang', [['vi', 'Tiếng Việt'], ['en', 'English']], getLang())}</div>
    <div class="setrow">${t('sound')}${onOff('sSfx', save.sfx)}</div>
    <div class="setrow">${t('music')}${onOff('sMusic', save.music)}</div>
    <div class="setrow">${t('vibrate')}${onOff('sVib', save.vib)}</div>
    <div class="setrow">${t('quality')}${seg('sQ', [['auto', t('qAuto')], ['low', t('qLow')], ['high', t('qHigh')]], save.quality)}</div>
    <div class="btns">
      <button class="btn cream" id="sStory" type="button">${t('replayStory')}</button>
      <button class="btn cream danger" id="sReset" type="button">${t('resetProgress')}</button>
      <button class="btn green" id="sClose" type="button">${t('ok')}</button>
    </div>`, root => {
    const bindSeg = (id, fn) => root.querySelectorAll('#' + id + ' button').forEach(b => b.onclick = () => {
      root.querySelectorAll('#' + id + ' button').forEach(x => x.classList.toggle('on', x === b));
      const v = b.dataset.v; fn(v === 'true' ? true : v === 'false' ? false : v); sound.select();
    });
    bindSeg('sLang', v => { save.lang = v; setLang(v); persist(); applyTexts(); showSettings(onClose); });
    bindSeg('sSfx', v => { save.sfx = v; sound.sfxOn = v; persist(); });
    bindSeg('sMusic', v => { save.music = v; sound.setMusic(v); persist(); });
    bindSeg('sVib', v => { save.vib = v; persist(); });
    bindSeg('sQ', v => { save.quality = v; persist(); scene.setQuality(resolveQuality()); });
    $('sStory').onclick = () => { closeModal(); showStory(() => (game ? (game.paused = false, show('scrGame')) : showTitle())); };
    $('sReset').onclick = () => modal(`<h3>${t('resetProgress')}</h3><p>${t('resetConfirm')}</p><div class="btns">
        <button class="btn cream danger" id="rYes" type="button">${t('resetYes')}</button>
        <button class="btn green" id="rNo" type="button">${t('cancel')}</button></div>`, () => {
      $('rYes').onclick = () => { save.stars = []; save.best = []; save.tut = {}; save.story = false; persist(); toast(t('resetDone')); showTitle(); };
      $('rNo').onclick = () => showSettings(onClose);
    });
    $('sClose').onclick = () => { closeModal(); onClose && onClose(); };
  });
}

// ---------- nhập liệu ----------
function bindInput() {
  const unlock = () => sound.unlock();
  addEventListener('pointerdown', unlock, { capture: true });
  $('gl').addEventListener('pointerdown', e => {
    if (screen === 'scrGame' && game) { const cell = scene.pickCell(e.clientX, e.clientY); if (cell) onTap(cell.r, cell.c); else if (game.sel) deselect(); }
    else if (screen === 'scrZoo') { const a = scene.pickZoo(e.clientX, e.clientY); if (a !== null) { sound.boing(); floater(animalName(a), e.clientX, e.clientY - 60); } }
  });
  $('bPlay').onclick = () => { sound.select(); if (!save.story) showStory(showMap); else showMap(); };
  $('bZoo').onclick = () => { sound.select(); showZoo(); };
  $('bSettings').onclick = () => { sound.select(); showSettings(); };
  $('bMapBack').onclick = () => { sound.select(); showTitle(); };
  $('bZooBack').onclick = () => { sound.select(); showTitle(); };
  $('bPause').onclick = pauseGame;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { sound.suspend(); if (game && !game.over) pauseGame(); }
    else sound.resume();
  });
  addEventListener('resize', () => { if (screen === 'scrGame') scene.setInsets($('hudTop').offsetHeight + 6, $('hudBottom').offsetHeight + 8); if (screen === 'scrMap') showMap(); if (screen === 'scrZoo') zooInsets(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && screen === 'scrGame') { if (game && game.paused) { closeModal(); game.paused = false; } else pauseGame(); } });
  // Bầu trời CSS khử màu theo thế giới
  let lastSat = -1;
  setInterval(() => { if (!scene) return; const s = 0.15 + scene.color * 0.85; if (Math.abs(s - lastSat) > 0.01) { lastSat = s; $('sky').style.filter = `saturate(${s.toFixed(2)}) brightness(${(0.92 + scene.color * 0.08).toFixed(2)})`; } }, 120);
}

// ---------- cầu nối với vỏ app Android ----------
// Vỏ APK gọi các hàm này khi app bị đưa xuống nền, quay lại, hoặc bấm nút Back.
window.__appPause = () => { sound.suspend(); if (game && !game.over && screen === 'scrGame') pauseGame(); };
window.__appResume = () => { sound.resume(); };
window.__appBack = () => {
  if (!$('fatal').hidden) return false;
  if (!$('modal').hidden) {
    if (game && game.paused && !game.over) { closeModal(); game.paused = false; return true; }
    if (game && game.over) { showMap(); return true; }
    closeModal(); return true;
  }
  if (screen === 'scrGame') { pauseGame(); return true; }
  if (screen === 'scrMap' || screen === 'scrZoo' || screen === 'scrStory') { showTitle(); return true; }
  return false; // đang ở màn chào → cho app thoát
};

// ---------- công cụ kiểm thử tự động (chỉ khi mở với #test) ----------
if (isTest) {
  window.__nt = {
    state: () => game && { li: game.li, over: game.over, left: game.board.clearableLeft(), score: game.score, time: game.time, goal: game.goal.kind, screen },
    step() {
      if (!game || game.over || game.busy) return false;
      if (game.tutorial) { $('bTutOk').click(); return true; }
      const m = game.board.findMove(); if (!m) return false;
      const ca = scene.project(m.a.r, m.a.c), cb = scene.project(m.b.r, m.b.c);
      return { a: ca, b: cb };
    },
    start: li => startLevel(li), map: () => showMap(), zoo: () => showZoo(), save: () => save,
    unlockAll: () => { LEVELS.forEach((_, i) => { save.stars[i] = save.stars[i] || 1; }); persist(); },
  };
}

boot();
