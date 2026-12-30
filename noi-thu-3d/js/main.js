// Điều khiển game: màn hình, luật thời gian, điểm, kỹ năng, biến cố, trùm, phần thưởng, Vườn Thú, lưu tiến trình.
import { CONFIG, animalIndex } from './config.js';
import { LEVELS, REGIONS, regionOf, BOSSES, LAB, CHAPTERS, chapterOf, shapeDef } from './levels.js';
import { generateLevel, makeRng, shuffleInPlace, solvable, Board } from './model.js';
import * as store from './store.js';
import { t, setLang, getLang, detectLang, ANIMAL_STORY } from './i18n.js';
import { Sound } from './audio.js';

const $ = id => document.getElementById(id);
await store.init();
let META = store.meta();
let PID = META.active;
const ICON = {
  pause: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="2"/><rect x="14" y="4" width="5" height="16" rx="2"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15.5 3.5 7 12l8.5 8.5 2.1-2.1L11.2 12l6.4-6.4z"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7 7 0 0 0-1.7-1L15 3h-4l-.4 2.9a7 7 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7 7 0 0 0 1.7 1L11 21h4l.4-2.9a7 7 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5A3.5 3.5 0 1 1 13 8.5a3.5 3.5 0 0 1 0 7z"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24"><path d="M17 3l4 4-4 4V8h-2.6l-2.2 2.8-1.6-2L13 6h4zM3 6h4.2l9.2 12H17v-3l4 4-4 4v-3h-1.6L6.2 8H3zm0 12h3.2l2.6-3.3 1.6 2L7.2 20H3z"/></svg>',
  star: c => `<svg viewBox="0 0 24 24"><path fill="${c}" stroke="#b87400" stroke-width="1.2" stroke-linejoin="round" d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.2l-5.8 3.2 1.2-6.5L2.6 9.4l6.5-.8z"/></svg>`,
  lock: '<svg class="lock" viewBox="0 0 24 24"><path d="M7 10V8a5 5 0 0 1 10 0v2h1.5v11h-13V10zm2.5 0h5V8a2.5 2.5 0 0 0-5 0z"/></svg>',
};
const GOLD = '#ffd23f', DIM = '#e8e1d2';
const UI = n => `assets/ui/${n}.webp`;
const img = (n, cls = '') => `<img class="${cls}" src="${UI(n)}" alt="">`;
const coinIco = () => img('dong-xu', 'ico');
const heartIco = () => img('tim', 'ico');

// ---------- lưu trữ ----------
const save = (() => {
  const def = { lang: detectLang(), sfx: true, music: true, vib: true, quality: 'auto', stars: [], best: [], story: false, tut: {},
    coins: 0, hearts: 0, deco: {}, fed: '', streak: 0, daily: {}, chestDay: '', strayDay: '', seenRegion: {}, lab: {}, seenChap: {}, endless: { best: 0, bestScore: 0 }, backupAt: 0, chap: 1, custom: [], duelWins: [0, 0] };
  saveDefaults = () => ({ ...def, tut: {}, daily: {}, deco: {}, seenRegion: {}, lab: {}, seenChap: {}, endless: { best: 0, bestScore: 0 }, custom: [], duelWins: [0, 0], stars: [], best: [] });
  const r = store.readSave(PID); saveRecovered = r.recovered;
  return r.data ? { ...def, ...r.data } : def;
})();
var saveDefaults, saveRecovered = false, saveWarned = false;
const persist = () => {
  save.savedAt = Date.now();
  const ok = store.writeSave(PID, JSON.stringify(save));
  if (!ok && !saveWarned) { saveWarned = true; setTimeout(() => toast(t('noSave'), 5000), 300); }
};
const curProfile = () => META.list.find(p => p.id === PID) || META.list[0];
const PCOLORS = ['#3d9a3d', '#1f7ae0', '#e0701f', '#c2408f', '#7b4bd1', '#c79a00'];
const profName = p => (p && p.name) || t('playerDefault');
function loadProfile(id) {
  PID = id; META.active = id; store.saveMeta(META);
  const r = store.readSave(id);
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, saveDefaults(), r.data || {});
  featInit();
  setLang(save.lang); sound.sfxOn = save.sfx; sound.setMusic(save.music);
}

// ---------- cài lên màn hình chính (iPhone / Android trình duyệt) ----------
const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_STANDALONE = () => !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
const IN_FRAME = (() => { try { return window.top !== window; } catch (e) { return true; } })();
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (screen === 'scrTitle') renderInstall(); });
const canInstall = () => !window.NTApp && !IS_STANDALONE() && !IN_FRAME && (IS_IOS || !!installPrompt);
function renderInstall() {
  const b = $('bInstall'); if (!b) return;
  b.hidden = !canInstall(); b.textContent = '📲 ' + t('installBtn');
}
const SVG_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="#1f6fd1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
const SVG_ADD = '<svg viewBox="0 0 24 24" fill="none" stroke="#1f6fd1" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const SVG_SAFARI = '<svg viewBox="0 0 24 24" fill="none" stroke="#1f6fd1" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="#e0433a" stroke="#e0433a"/></svg>';
const SVG_APP = '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="#f08a24"/><circle cx="9.5" cy="11" r="1.4" fill="#fff"/><circle cx="14.5" cy="11" r="1.4" fill="#fff"/><path d="M9 14.5q3 2.5 6 0" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
function showInstall() {
  if (!IS_IOS && installPrompt) { installPrompt.prompt(); installPrompt.userChoice.finally(() => { installPrompt = null; renderInstall(); }); return; }
  const step = (n, ico, txt) => `<div class="istep"><b class="n">${n}</b>${ico}<p>${txt}</p></div>`;
  modal(`<h3>📲 ${esc(t('installTitle'))}</h3><p class="sub">${esc(t('installSub'))}</p>
    <div class="isteps">${step(1, SVG_SAFARI, esc(t('inst1')))}${step(2, SVG_SHARE, esc(t('inst2')))}${step(3, SVG_ADD, esc(t('inst3')))}${step(4, SVG_APP, esc(t('inst4')))}</div>
    <p class="inote">${esc(t('installNote'))}</p>
    <div class="btns"><button class="btn green" id="iOk" type="button">${esc(t('installOk'))}</button>
    <button class="btn cream" id="iBak" type="button">💾 ${esc(t('installBackup'))}</button></div>`, () => {
    $('iOk').onclick = closeModal; $('iBak').onclick = () => showBackup(showInstall);
  });
}
function maybeInstallHint() {
  if (!canInstall() || !IS_IOS) return;
  if (store.get('noithu3d-install-hint')) { setTimeout(() => toast(t('installToast'), 4500), 800); return; }
  store.set('noithu3d-install-hint', '1'); setTimeout(showInstall, 700);
}
function registerSW() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext || window.NTApp || IN_FRAME || isTest) return;
  navigator.serviceWorker.register('sw.js').catch(() => { /* không có sw.js (bản thử nghiệm) */ });
}

// ---------- hồ sơ người chơi: chọn bằng ảnh, không cần mã PIN ----------
function renderWho() {
  const p = curProfile();
  $('bWho').innerHTML = `${face(p.ava || 0)}<span><b>${esc(profName(p))}</b><small>${esc(t('switchPlayer'))}</small></span>`;
  $('bWho').style.setProperty('--pc', PCOLORS[p.color || 0]);
  if (p.name) $('tagline').textContent = t('hello', { name: p.name, n: currentLevel() + 1 });
}
const profData = id => (id === PID ? save : store.readSave(id).data) || { stars: [] };
const profStats = d => {
  const stars = d.stars || [];
  return { levels: stars.filter(x => x > 0).length, stars: stars.reduce((a, b) => a + (b || 0), 0),
    animals: new Set(LEVELS.map((L, i) => (stars[i] > 0 ? animalIndex(L.rescue) : -1)).filter(i => i >= 0)).size,
    hours: (d.playSec || 0) / 3600, endless: (d.endless && d.endless.best) || 0, duel: (d.duelWins && d.duelWins[0]) || 0,
    streak: (d.days && d.days.cur) || 0, bestStreak: (d.days && d.days.best) || 0 };
};
const fmtHours = h => h < 1 ? t('minutes', { n: Math.round(h * 60) }) : t('hours', { n: h.toFixed(1) });
function touchDay() {
  featInit();
  const today = dayKey(), d = save.days || (save.days = { last: '', cur: 0, best: 0 });
  if (d.last === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  d.cur = d.last === dayKey(y) ? d.cur + 1 : 1; d.best = Math.max(d.best, d.cur); d.last = today; persist();
}
function showProfiles(choosing, then) {
  persist();
  const cards = META.list.map(p => {
    const st = profStats(profData(p.id));
    return `<div class="pcard ${p.id === PID ? 'cur' : ''}" style="--pc:${PCOLORS[p.color || 0]}">
      <button type="button" class="pmain" data-pick="${p.id}">${face(p.ava || 0, 'face pface')}<b>${esc(profName(p))}</b><small>${ICON.star(GOLD)}${st.stars} · ${esc(t('levelsDone', { n: st.levels }))}</small></button>
      <button type="button" class="pedit" data-edit="${p.id}" aria-label="${esc(t('editPlayer'))}">✎</button></div>`;
  }).join('');
  modal(`<h3>${esc(t('whoPlays'))}</h3><p class="sub">${esc(t('whoPlaysSub'))}</p>
    <div class="pgrid">${cards}${META.list.length < 6 ? `<button type="button" class="pcard add" id="pAdd"><span>+</span><b>${esc(t('addPlayer'))}</b></button>` : ''}</div>
    <div class="btns"><button class="btn cream" id="pBoard" type="button">🏆 ${esc(t('familyBoard'))}</button>
    ${choosing ? '' : `<button class="btn cream" id="pClose" type="button">${t('back')}</button>`}</div>`, root => {
    root.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { sound.select(); switchProfile(b.dataset.pick, then); });
    root.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editProfile(b.dataset.edit, () => showProfiles(choosing, then)));
    if ($('pAdd')) $('pAdd').onclick = () => editProfile(null, () => showProfiles(choosing, then));
    $('pBoard').onclick = () => showFamilyBoard(() => showProfiles(choosing, then));
    if ($('pClose')) $('pClose').onclick = () => { closeModal(); then && then(); };
  });
}
function switchProfile(id, then) {
  if (id !== PID) { persist(); loadProfile(id); touchDay(); toast(t('helloShort', { name: profName(curProfile()) }), 2400); }
  closeModal(); showTitle(); scene.setColorTarget(0.6 + regionProgress() * 0.4);
  if (!offerResume(then)) { /* không có ván dở */ }
}
function editProfile(id, back, first) {
  const isNew = !id;
  const p = isNew ? { id: store.newId(META), name: '', ava: (META.list.length * 5) % 24, color: META.list.length % PCOLORS.length } : { ...META.list.find(x => x.id === id) };
  const st = isNew ? null : profStats(profData(p.id));
  modal(`<h3>${esc(first ? t('welcomeName') : isNew ? t('addPlayer') : t('editPlayer'))}</h3>
    <input class="mkname" id="pName" maxlength="14" placeholder="${esc(t('namePh'))}" value="${esc(p.name)}">
    <p class="sub">${esc(t('pickAvatar'))}</p>
    <div class="avgrid">${Array.from({ length: 24 }, (_, i) => `<button type="button" class="av ${i === p.ava ? 'on' : ''}" data-av="${i}">${face(i)}</button>`).join('')}</div>
    <div class="colrow">${PCOLORS.map((c, i) => `<button type="button" class="col ${i === p.color ? 'on' : ''}" data-col="${i}" style="background:${c}" aria-label="màu ${i + 1}"></button>`).join('')}</div>
    ${st ? `<div class="pstats">
      <span><b>${st.levels}</b>${esc(t('st_levels'))}</span><span><b>${st.stars}</b>${esc(t('st_stars'))}</span><span><b>${st.animals}</b>${esc(t('st_animals'))}</span>
      <span><b>${esc(fmtHours(st.hours))}</b>${esc(t('st_time'))}</span><span><b>${st.streak}</b>${esc(t('st_streak'))}</span><span><b>${st.endless}</b>${esc(t('st_endless'))}</span></div>` : ''}
    <div class="btns"><button class="btn green" id="pSave" type="button">${esc(isNew ? t('create') : t('saveBtn'))}</button>
    ${!isNew && !first && META.list.length > 1 ? `<button class="btn cream" id="pDel" type="button">${esc(t('deletePlayer'))}</button>` : ''}
    ${first ? '' : `<button class="btn cream" id="pBack" type="button">${t('back')}</button>`}</div>`, root => {
    root.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { p.ava = +b.dataset.av; root.querySelectorAll('.av').forEach(x => x.classList.toggle('on', x === b)); sound.select(); });
    root.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { p.color = +b.dataset.col; root.querySelectorAll('.col').forEach(x => x.classList.toggle('on', x === b)); sound.select(); });
    $('pSave').onclick = () => {
      p.name = $('pName').value.trim().slice(0, 14);
      if (!p.name) { sound.wrong(); toast(t('needName')); $('pName').focus(); return; }
      if (isNew) {
        META.list.push({ id: p.id, name: p.name, ava: p.ava, color: p.color, created: Date.now() });
        store.writeSave(p.id, JSON.stringify({ ...saveDefaults(), lang: save.lang, story: false, savedAt: Date.now() }));
        store.saveMeta(META); sound.free(); switchProfile(p.id); return;
      }
      Object.assign(META.list.find(x => x.id === p.id), { name: p.name, ava: p.ava, color: p.color }); store.saveMeta(META); sound.free();
      renderWho(); back && back();
    };
    if ($('pDel')) $('pDel').onclick = () => modal(`<h3>${esc(t('deletePlayer'))}</h3><p>${esc(t('deleteAsk', { name: profName(p), n: st ? st.stars : 0 }))}</p>
      <div class="btns"><button class="btn cream" id="dYes" type="button">${esc(t('deleteYes'))}</button><button class="btn green" id="dNo" type="button">${t('cancel')}</button></div>`, () => {
      $('dNo').onclick = () => editProfile(id, back);
      $('dYes').onclick = () => {
        META.list = META.list.filter(x => x.id !== p.id); store.removeProfile(p.id);
        if (PID === p.id) loadProfile(META.list[0].id); else store.saveMeta(META);
        renderWho(); toast(t('deleted')); back && back();
      };
    });
    if ($('pBack')) $('pBack').onclick = back || closeModal;
  });
}
function showFamilyBoard(back) {
  persist();
  const rows = META.list.map(p => ({ p, st: profStats(profData(p.id)) })).sort((a, b) => b.st.stars - a.st.stars || b.st.endless - a.st.endless);
  const medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
  modal(`<h3>🏆 ${esc(t('familyBoard'))}</h3>
    <div class="fboard"><div class="frow fh"><span></span><span></span><span>${ICON.star(GOLD)}</span><span>${esc(t('st_levelsShort'))}</span><span>♾</span><span>⏱</span></div>
    ${rows.map(({ p, st }, i) => `<div class="frow ${p.id === PID ? 'cur' : ''}" style="--pc:${PCOLORS[p.color || 0]}"><span class="md">${medal(i)}</span><span class="fn">${face(p.ava || 0)}<b>${esc(profName(p))}</b></span><span>${st.stars}</span><span>${st.levels}</span><span>${st.endless}</span><span>${esc(fmtHours(st.hours))}</span></div>`).join('')}</div>
    <div class="btns"><button class="btn green" id="fOk" type="button">${t('ok')}</button></div>`, () => { $('fOk').onclick = back || closeModal; });
}

// ---------- tự lưu ván đang chơi (văng app vào lại vẫn chơi tiếp) ----------
function snapRun() {
  const g = game;
  if (!g || g.over || g.lab != null || g.tutorial && !g.board) return;
  const b = g.board, bo = {};
  for (const k of Object.keys(b)) bo[k] = k === 'ground' ? [...b.ground] : b[k];
  const f = {};
  for (const k of ['score', 'time', 'timeMax', 'energy', 'charges', 'shuffles', 'stats', 'elapsed', 'greyTimer', 'evTimer', 'evCount', 'frozen', 'bossHit', 'ghostTimer', 'total', 'cagesTotal', 'duel', 'endless']) f[k] = g[k];
  const data = { v: 1, at: Date.now(), start: { ...g.start, def: g.def }, board: bo, goal: g.goal, f };
  try { store.set(store.runKey(PID), JSON.stringify(data)); } catch (e) { /* bỏ qua */ }
}
function clearRun() { store.del(store.runKey(PID)); }
function readRun() {
  try { const r = JSON.parse(store.get(store.runKey(PID)) || 'null'); if (r && r.v === 1 && r.board && Date.now() - r.at < 14 * 864e5) return r; } catch (e) { /* hỏng thì bỏ */ }
  return null;
}
function restoreBoard(bo) { const nb = new Board(bo.R, bo.C); Object.assign(nb, bo); nb.ground = new Map(bo.ground || []); return nb; }
function runLabel(r) {
  const st = r.start;
  if (st.endless) return t('endlessStage', { n: st.endless.stage });
  if (st.duel) return t('duel');
  if (st.custom) return st.custom.name || t('custom');
  if (st.daily) return t('daily');
  return `${t('level')} ${st.li + 1}`;
}
function offerResume(then) {
  const r = readRun();
  if (!r) { then && then(); return false; }
  modal(`${face(r.start.rescueIdx || 0, 'face big')}<h3>${esc(t('resumeTitle'))}</h3>
    <p>${esc(t('resumeAsk', { name: runLabel(r), time: fmt(r.f.time), score: r.f.score }))}</p>
    <div class="btns"><button class="btn green" id="rsGo" type="button">${esc(t('resumeGo'))}</button><button class="btn cream" id="rsNo" type="button">${esc(t('resumeDrop'))}</button></div>`, () => {
    $('rsGo').onclick = () => { sound.select(); startGame(r.start, r); };
    $('rsNo').onclick = () => { clearRun(); closeModal(); then && then(); };
  });
  return true;
}

const rescued = () => [...new Set(LEVELS.map((L, i) => (save.stars[i] > 0 ? animalIndex(L.rescue) : -1)).filter(i => i >= 0))];
// Chương: mỗi chương có bản đồ riêng. Màn thử thách (tím) không bắt buộc để đi tiếp.
const done = i => save.stars[i] > 0;
// Mở dần tính năng theo số màn đã qua. Người chơi cũ: coi như đã biết những gì đã mở.
const clearedN = () => LEVELS.reduce((n, _, i) => n + (save.stars[i] > 0 ? 1 : 0), 0);
const featOn = k => clearedN() >= CONFIG.features[k];
function featInit() {
  if (save.seenFeat) return;
  save.seenFeat = {}; for (const k of Object.keys(CONFIG.features)) if (featOn(k)) save.seenFeat[k] = 2;
}
const chapOpen = c => !c.unlockAfter || done(c.unlockAfter - 1);
const levelOpen = i => { const c = chapterOf(i); if (!chapOpen(c)) return false; for (let k = c.from; k < i; k++) if (!LEVELS[k].challenge && !done(k)) return false; return true; };
const curOf = c => { for (let k = c.from; k <= c.to; k++) if (!done(k) && !LEVELS[k].challenge) return k; for (let k = c.from; k <= c.to; k++) if (!done(k)) return k; return c.to; };
const curChapter = () => { const c = CHAPTERS.find(x => x.id === save.chap); return c && chapOpen(c) ? c : CHAPTERS[0]; };
const currentLevel = () => curOf(curChapter());
const skillUnlocked = k => rescued().includes(animalIndex(CONFIG.skills[k].animal));
const regionProgress = () => { const c = curChapter(); let n = 0; for (let k = c.from; k <= c.to; k++) n += done(k) ? 1 : 0; return n / (c.to - c.from + 1); };
const animalName = i => CONFIG.animals[i][getLang()] || CONFIG.animals[i].vi;
const faceStyle = i => `background-position:${(i % 6) * 20}% ${Math.floor(i / 6) * 33.333}%`;
const face = (i, cls = 'face') => `<i class="${cls}" style="${faceStyle(i)}"></i>`;
const isTest = location.hash === '#test';
const pad = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };
const nm = o => o[getLang()] || o.vi;

const sound = new Sound();
sound.sfxOn = save.sfx; sound.musicOn = save.music;
let scene = null, screen = 'title', game = null, rand = makeRng(Date.now() & 0xffffffff);

// ---------- tiện ích giao diện ----------
function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  screen = id;
}
// ---------- nhịp chữ: thông báo xếp hàng, đủ thời gian đọc, chạm để tắt ----------
const SPEED = { slow: 1.45, mid: 1, fast: 0.72 };
const speedF = () => SPEED[save.textSpeed] || 1;
/** Thời gian đọc một câu: ~55 ms/ký tự, ít nhất 2,5 giây, tối đa 7 giây (nhân hệ số tốc độ chữ). */
const readMs = (msg, min = 2500) => Math.round(Math.min(7000, Math.max(min, 1400 + String(msg).length * 55)) * speedF());
let toastTimer = 0, toastCur = null;
const toastQ = [], msgLog = [];
function toast(msg, ms = 0) {
  if (!msg) return;
  if (toastCur === msg || toastQ.some(q => q.msg === msg)) return;
  msgLog.unshift({ msg, at: Date.now() }); msgLog.length = Math.min(msgLog.length, 12);
  toastQ.push({ msg, ms: Math.max(ms, readMs(msg)) });
  if (toastQ.length > 3) toastQ.splice(0, toastQ.length - 3);
  if (!toastCur) nextToast();
}
function nextToast() {
  const el = $('toast'); const q = toastQ.shift();
  if (!q) { toastCur = null; el.classList.remove('on'); return; }
  toastCur = q.msg; el.textContent = q.msg; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(endToast, q.ms);
}
function endToast() {
  clearTimeout(toastTimer); $('toast').classList.remove('on');
  setTimeout(nextToast, 280); toastCur = toastCur && '…';
}
// Gõ chữ dần như người kể chuyện; chạm để hiện hết. Gọi done() khi xong.
function typeText(el, text, done) {
  clearInterval(el._tw); el.textContent = '';
  const chars = [...String(text)]; let i = 0;
  const step = Math.max(12, 30 * speedF());
  const finish = () => { clearInterval(el._tw); el.textContent = text; el.onclick = null; if (el.isConnected && done) done(); };
  el.onclick = finish;
  el._tw = setInterval(() => { i += 1; el.textContent = chars.slice(0, i).join(''); if (i >= chars.length) finish(); }, step);
}
function floater(text, x, y, cls = '') {
  const el = document.createElement('div'); el.className = 'float ' + cls; el.textContent = text;
  el.style.left = Math.max(90, Math.min(innerWidth - 90, x)) + 'px'; el.style.top = Math.max(60, y) + 'px';
  $('floaters').appendChild(el); setTimeout(() => el.remove(), 1000);
}
// Hình hiệu ứng to bật lên giữa màn hình (kỹ năng)
function fxPop(name) {
  const el = document.createElement('img'); el.className = 'fxpop'; el.src = UI(name); el.alt = '';
  $('floaters').appendChild(el); setTimeout(() => el.remove(), 1700);
}
// Băng rôn biến cố: hình + chữ dưới thanh trên cùng
function eventBanner(name, text) {
  const el = $('evban');
  el.innerHTML = `${name ? img(name) : ''}<span>${esc(text)}</span>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(eventBanner.t); eventBanner.t = setTimeout(() => el.classList.remove('on'), readMs(text, 4000));
  msgLog.unshift({ msg: text, at: Date.now() }); msgLog.length = Math.min(msgLog.length, 12);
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
function addCoins(n) { save.coins = (save.coins || 0) + n; persist(); }

// Tranh nền vẽ tay: xám dần → rực rỡ theo tiến trình; đổi tranh theo khu
const bgEl = document.getElementById('bg');
let bgName = 'bg';
function setBg(name) { if (name === bgName) return; bgName = name; bgEl.style.backgroundImage = `url(${UI(name)})`; }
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
  $('bFeed').innerHTML = img('tim', 'ico') + esc(t('feed'));
  $('bShop').innerHTML = img('cong-hoa', 'ico') + esc(t('shop'));
}

// ---------- khởi động ----------
function loadAtlas() {
  return new Promise((res, rej) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', CONFIG.atlas.src); xhr.responseType = 'blob';
    xhr.onprogress = e => { if (e.lengthComputable) $('loading').textContent = `${t('play')}… ${Math.round(e.loaded / e.total * 100)}%`; };
    xhr.onload = () => {
      if (xhr.status && xhr.status >= 400) return rej(new Error('atlas ' + xhr.status));
      const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(xhr.response);
    };
    xhr.onerror = () => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = CONFIG.atlas.src; };
    xhr.send();
  });
}
function resolveQuality() {
  if (save.quality !== 'auto') return save.quality;
  return matchMedia('(pointer: coarse)').matches ? 'medium' : 'high';
}

async function boot() {
  setLang(save.lang); applyTexts();
  let atlas;
  try { atlas = await loadAtlas(); } catch (e) { fatal('Không tải được hình thú. Kiểm tra mạng rồi mở lại.'); return; }
  try {
    const { Scene3D } = await import('./scene.js');
    scene = new Scene3D($('gl'), atlas, CONFIG, resolveQuality());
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
  const start = d => {
    if (d && d.screen === 'scrMap') { showMap(); return; }
    showTitle(); touchDay();
    if (saveRecovered) setTimeout(() => toast(t('saveRecovered'), 4000), 600);
    const p = curProfile();
    if (META.list.length > 1) showProfiles(true, () => {});
    else if (!p.name) editProfile(p.id, () => { closeModal(); if (!offerResume()) maybeInstallHint(); }, true);
    else if (!offerResume()) maybeInstallHint();
  };
  registerSW();
  if (h && h.ready) h.ready(start); else start(h && h.data ? h.data : {});
}
function fatal(msg) { $('loading').hidden = true; $('fatalMsg').textContent = msg; $('fatal').hidden = false; }

// ---------- màn chào / câu chuyện ----------
function showTitle() {
  if (game && !game.over) clearRun();
  game = null; closeModal(); stopZoo(); show('scrTitle'); applyTexts(); renderWho(); renderInstall();
  $('bZoo').hidden = !featOn('zoo');
  setBg('bg');
  scene.setMode('menu'); scene.setZooAnimals(rescued());
  scene.setColorTarget(0.6 + regionProgress() * 0.4);
}

function showStory(then) {
  show('scrStory');
  scene.setColorTarget(0.02);
  const lines = t('story'); let i = 0;
  const render = () => {
    $('bStoryNext').style.visibility = 'hidden';
    typeText($('storyText'), lines[i], () => { $('bStoryNext').style.visibility = 'visible'; });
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

// ---------- bản đồ 3 khu ----------
function showMap() {
  document.body.classList.remove('duel1', 'duel2');
  if (game && !game.over) clearRun();
  game = null; closeModal(); stopZoo(); show('scrMap');
  const cur = currentLevel(), reg = regionOf(cur), today = dayKey();
  setBg(reg.bg);
  scene.setMode('menu'); scene.setZooAnimals(rescued());
  scene.setColorTarget(0.6 + regionProgress() * 0.4);
  $('regionName').textContent = nm(reg.name);
  const ch = curChapter();
  let total = 0; for (let k = ch.from; k <= ch.to; k++) total += save.stars[k] || 0;
  $('starTotal').innerHTML = ICON.star(GOLD) + `${total}/${(ch.to - ch.from + 1) * 3}`;
  $('coinPill').innerHTML = coinIco() + (save.coins || 0);
  // Nút thử thách ngày + rương mỗi ngày
  const dDone = save.daily[today] > 0, chestOpen = save.chestDay === today;
  const fresh = k => featOn(k) && !save.seenFeat[k];
  const badge = k => featOn(k) && (save.seenFeat[k] || 0) < 2;
  const tool = (k, id, cls, im, label, sub2, tick) => featOn(k) ? `<button class="tool ${cls} ${badge(k) ? 'fresh' : ''}" id="${id}" type="button">${img(im)}<span>${esc(label)}${sub2 ? `<small>${esc(sub2)}</small>` : ''}</span>${tick ? '<b>✓</b>' : badge(k) ? `<b class="new">${esc(t('newTag'))}</b>` : ''}</button>` : '';
  $('mapTools').innerHTML = tool('daily', 'bDaily', dDone ? 'done' : '', 'lich-ngay', t('daily'), t('rule_' + DAILY_RULES[new Date().getDay()].id), dDone)
    + tool('chest', 'bChest', chestOpen ? 'done' : 'glow', chestOpen ? 'ruong-mo' : 'ruong-dong', t('dailyChest'), '', chestOpen)
    + tool('modes', 'bEndless', '', 'bc-loc-xoay', t('moreModes'), t('moreModesSub'))
    + tool('book', 'bBook', '', 'dh-chia-khoa', t('rulebook'), '');
  $('mapTools').hidden = !$('mapTools').children.length;
  const seen = k => { if (save.seenFeat[k] !== 2) { save.seenFeat[k] = 2; persist(); } };
  if ($('bEndless')) $('bEndless').onclick = () => { seen('modes'); sound.select(); showModes(); };
  if ($('bBook')) $('bBook').onclick = () => { seen('book'); sound.select(); showRulebook(); };
  // Thanh chọn chương
  $('chapBar').hidden = !CHAPTERS.some(c => c.id > 1 && chapOpen(c));
  $('chapBar').innerHTML = CHAPTERS.map(c => {
    const open = chapOpen(c); let st = 0, n = 0; for (let k = c.from; k <= c.to; k++) { st += save.stars[k] || 0; n += done(k) ? 1 : 0; }
    const isNew = open && c.id > 1 && n === 0;
    return `<button class="chap ${c.id === ch.id ? 'on' : ''} ${open ? '' : 'locked'}" data-c="${c.id}" type="button">${img(c.badge)}<span><b>${esc(t('chapter', { n: c.id }))}</b><small>${open ? esc(nm(c.name)) + ` · ${n}/${c.to - c.from + 1}` : esc(t('chapLocked', { n: c.unlockAfter }))}</small></span>${open ? '' : ICON.lock}${isNew ? `<b class="new">${esc(t('newTag'))}</b>` : ''}</button>`;
  }).join('');
  $('chapBar').querySelectorAll('.chap').forEach(b => b.onclick = () => {
    const c = CHAPTERS.find(x => x.id === +b.dataset.c);
    if (!chapOpen(c)) { sound.wrong(); toast(t('chapLocked', { n: c.unlockAfter })); return; }
    if (c.id === ch.id) return;
    sound.select(); save.chap = c.id; persist(); showMap();
  });
  sound.setTheme(ch.id);
  if (ch.id > 1 && !save.seenChap[ch.id]) setTimeout(() => showChapterStory(ch), 350);
  if ($('bDaily')) $('bDaily').onclick = () => { seen('daily'); sound.select(); if (dDone) { toast(t('dailyDone')); return; } startDaily(); };
  if ($('bChest')) $('bChest').onclick = () => {
    seen('chest');
    if (chestOpen) { toast(t('dailyDone')); return; }
    save.chestDay = today; addCoins(CONFIG.coins.dailyChest); sound.free();
    modal(`${img('ruong-mo', 'bigimg pop')}<h3>${esc(t('chestTitle'))}</h3><p>${esc(t('dailyChestGot', { n: CONFIG.coins.dailyChest }))}</p>
      <div class="btns"><button class="btn green" id="mOk" type="button">${t('ok')}</button></div>`, () => { $('mOk').onclick = showMap; });
  };

  // Vị trí các nút màn: màn 1 ở dưới cùng, mỗi khu có băng rôn ở chân khu
  const stepY = 112, gap = 92, W = Math.min(420, innerWidth - 32), N = LEVELS.length;
  const pts = new Array(N); const banners = [];
  let y = 70;
  for (let i = ch.to; i >= ch.from; i--) {
    pts[i] = { x: W / 2 + Math.sin(i * 1.15) * W * 0.3, y };
    y += stepY;
    const r = regionOf(i);
    if (i === r.from) { banners.push({ r, y: y - stepY + 62 }); y += gap; }
  }
  const H = y;
  const nodes = LEVELS.map((L, i) => {
    if (i < ch.from || i > ch.to) return '';
    const done = save.stars[i] > 0, locked = !levelOpen(i), a = animalIndex(L.rescue);
    const stars = done ? [0, 1, 2].map(k => ICON.star(k < save.stars[i] ? GOLD : DIM)).join('') : '';
    const inner = done ? face(a) : (L.boss ? img('trum-' + L.boss.id, 'bossimg') : `<span class="num">${i + 1}</span>`) + (locked ? ICON.lock : '');
    return `<button class="node ${locked ? 'locked' : ''} ${i === cur && !done ? 'current' : ''} ${L.boss ? 'isboss' : ''} ${L.challenge ? 'hard' : ''}" data-i="${i}" style="left:${pts[i].x}px;top:${pts[i].y - 40}px" type="button" aria-label="${t('level')} ${i + 1}">
      ${L.boss ? '<span class="boss">BOSS</span>' : L.challenge ? `<span class="boss hardtag">${esc(t('hardTag'))}</span>` : ''}<span class="disc">${inner}</span><span class="stars">${stars}</span></button>`;
  }).join('');
  const bannerHtml = banners.map(({ r, y: by }) => {
    const locked = r.from > cur;
    return `<div class="rbanner ${locked ? 'locked' : ''}" style="top:${by}px">${img(r.badge)}<div><b>${esc(nm(r.name))}</b><span>${t('level')} ${r.from + 1}–${r.to + 1}</span></div></div>`;
  }).join('');
  const d = pts.slice(ch.from, ch.to + 1).map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ');
  // Thú đi lạc: mỗi ngày một bạn đã cứu đi lạc ra bản đồ
  let strayHtml = '';
  const res = rescued();
  if (save.strayDay !== today && res.length >= 2 && featOn('zoo')) {
    const r = makeRng(+today.replace(/-/g, ''));
    const who = res[Math.floor(r() * res.length)], at = ch.from + Math.floor(r() * Math.max(1, Math.min(cur - ch.from, ch.to - ch.from)));
    const sx = pts[at].x + (pts[at].x > W / 2 ? -96 : 96), sy = pts[at].y + 10;
    strayHtml = `<button class="stray" id="bStray" data-a="${who}" style="left:${sx}px;top:${sy}px" type="button" aria-label="${esc(t('strayTitle'))}">${face(who)}<i>?</i></button>`;
  }
  $('mapPath').style.height = H + 'px';
  $('mapPath').innerHTML = `<svg class="trail" width="${W}" height="${H}"><path d="${d}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 18"/></svg>` + bannerHtml + nodes + strayHtml;
  $('mapPath').querySelectorAll('.node').forEach(n => n.onclick = () => {
    const i = +n.dataset.i;
    if (!levelOpen(i)) { sound.wrong(); toast(t('locked')); return; }
    sound.select(); startLevel(i);
  });
  if ($('bStray')) $('bStray').onclick = () => {
    const a = +$('bStray').dataset.a; save.strayDay = today; addCoins(CONFIG.coins.stray); sound.boing();
    modal(`${face(a, 'face bigface')}<h3>${esc(t('strayTitle'))}</h3><p>${esc(t('strayText', { name: animalName(a), n: CONFIG.coins.stray }))}</p>
      <div class="btns"><button class="btn green" id="mOk" type="button">${t('ok')}</button></div>`, () => { $('mOk').onclick = showMap; });
  };
  // Nút Chơi to: màn kế tiếp trong chương đang xem
  let nxt = -1; for (let k = ch.from; k <= ch.to; k++) if (levelOpen(k) && !done(k)) { nxt = k; break; }
  const bp = $('bMapPlay'); bp.hidden = nxt < 0;
  if (nxt >= 0) { bp.innerHTML = `${esc(t('playLevel', { n: nxt + 1 }))}`; bp.onclick = () => { sound.select(); startLevel(nxt); }; }
  const focus = nxt >= 0 ? nxt : cur;
  requestAnimationFrame(() => { const el = $('mapScroll'); el.scrollTop = Math.max(0, pts[focus].y - el.clientHeight / 2); });
  // Giới thiệu tính năng vừa mở: mỗi lần vào bản đồ tối đa 1 thẻ
  const newK = ['book', 'chest', 'daily', 'zoo', 'modes'].find(fresh);
  if (newK && !(ch.id > 1 && !save.seenChap[ch.id])) setTimeout(() => { if (screen === 'scrMap' && $('modal').hidden) featCard(newK); }, 450);
}
function featCard(k) {
  const ico = { book: 'dh-chia-khoa', chest: 'ruong-dong', daily: 'lich-ngay', zoo: 'khu-dong-co', modes: 'bc-loc-xoay' }[k];
  sound.free();
  modal(`${img(ico, 'bigimg pop')}<p class="sub">${esc(t('featNew'))}</p><h3>${esc(t('feat_' + k))}</h3><p class="explain" id="fcTxt"></p>
    <div class="btns"><button class="btn green" id="mOk" type="button" style="visibility:hidden">${esc(t('gotIt'))}</button></div>`, () => {
    typeText($('fcTxt'), t('featDesc_' + k), () => { const b = $('mOk'); if (b) b.style.visibility = 'visible'; });
    $('mOk').onclick = () => { save.seenFeat[k] = k === 'zoo' ? 2 : 1; persist(); closeModal(); if (k === 'zoo') showZoo(); else showMap(); };
  });
}

// ---------- màn chơi ----------
function startLevel(li) {
  const reg = regionOf(li);
  if (li === reg.from && li > 0 && !save.seenRegion[reg.id]) {
    setBg(reg.bg); sound.free();
    modal(`${img(reg.badge, 'bigimg pop')}<p class="sub">${esc(t('newRegion'))}</p><h3>${esc(nm(reg.name))}</h3><p>${esc(nm(reg.desc))}</p>
      <div class="btns"><button class="btn green" id="mGo" type="button">${esc(t('enterRegion'))}</button></div>`, () => {
      $('mGo').onclick = () => { save.seenRegion[reg.id] = true; persist(); startLevel(li); };
    });
    return;
  }
  startGame({ li, def: LEVELS[li], region: reg, rescueIdx: animalIndex(LEVELS[li].rescue) });
}

function dailyDef() {
  const today = dayKey(), seed = (+today.replace(/-/g, '') * 2654435761) >>> 0, r = makeRng(seed);
  const region = REGIONS[Math.floor(r() * REGIONS.length)];
  const pool = rescued().length ? rescued() : [0];
  const rescueIdx = pool[Math.floor(r() * pool.length)];
  const grav = ['none', 'none', 'down', 'left', 'up', 'right'][Math.floor(r() * 6)];
  let def = { rows: 10, cols: 7, types: 12, time: 210, clocks: 2, gravity: grav,
    ice: region.id === 'ice' ? 6 : Math.floor(r() * 3), stones: region.id === 'rock' ? 4 : 0, cages: r() < 0.4 ? 3 : 0 };
  // Mỗi ngày trong tuần một luật: CN kiểu cổ điển, T2–T7 các luật Bàn Địa Hình
  const rule = DAILY_RULES[new Date().getDay()];
  if (rule.terrain) def = { rows: 9, cols: 7, types: 11, time: 200, clocks: 1, terrain: rule.terrain, goal: rule.goal, need: rule.need, tutorial: rule.tut, ice: Math.floor(r() * 3) };
  return { def, region, rescueIdx, seed, rule };
}
const DAILY_RULES = [
  { id: 'classic' },
  { id: 'bloom', tut: 'terrain', terrain: { seeds: 18, seedsOut: 4, thorns: 4 }, goal: 'bloom', need: 14 },
  { id: 'gems', tut: 'gems', terrain: { gems: 10, gemsOut: 2, thorns: 8, holes: 3 }, goal: 'gems', need: 9 },
  { id: 'ghosts', tut: 'ghost', terrain: { ghosts: 5, gems: 4, thorns: 4, holes: 3 }, goal: 'ghosts', need: 5 },
  { id: 'keys', tut: 'key', terrain: { keys: 3, keysOut: 1, gates: 4, gems: 4 }, goal: 'keys', need: 4 },
  { id: 'portal', tut: 'portal', terrain: { portals: 2, gems: 9, thorns: 6 }, goal: 'gems', need: 8 },
  { id: 'mirror', tut: 'mirror', terrain: { mirrors: 5, arrows: 4, gems: 9, holes: 3 }, goal: 'gems', need: 8 },
];
function startDaily() {
  const d = dailyDef(); startGame({ li: -1, daily: true, ...d });
  setTimeout(() => toast(t('dailyRule', { rule: t('rule_' + d.rule.id) }), 2400), 500);
}

// ---------- Phòng thí nghiệm: Bàn địa hình ----------
function showLab() {
  const list = LAB.map((d, i) => {
    const st = save.lab[i] || 0, open = i === 0 || save.lab[i - 1] > 0;
    return `<button class="labitem ${open ? '' : 'locked'}" data-i="${i}" type="button" ${open ? '' : 'disabled'}>
      <b>${i + 1}</b><span>${esc(nm(d.name))}</span><i>${[0, 1, 2].map(k => ICON.star(k < st ? GOLD : '#d9cdb5')).join('')}</i></button>`;
  }).join('');
  modal(`<h3>${esc(t('labTitle'))}</h3><p class="sub">${esc(t('labSub'))}</p><div class="lablist">${list}</div>
    <div class="btns"><button class="btn cream" id="mClose" type="button">${t('back')}</button></div>`, root => {
    root.querySelectorAll('.labitem:not(.locked)').forEach(b => b.onclick = () => startLab(+b.dataset.i));
    $('mClose').onclick = () => { closeModal(); };
  });
}
function startLab(i) {
  const def = LAB[i];
  startGame({ li: -1, lab: i, def, region: REGIONS[0], rescueIdx: animalIndex(def.rescue) });
}
function winLab(g, stars) {
  const first = !(save.lab[g.lab] > 0);
  save.lab[g.lab] = Math.max(save.lab[g.lab] || 0, stars);
  const coins = stars * 3 + (first ? 10 : 0); addCoins(coins);
  scene.setColorTarget(1); scene.celebrate(g.rescueIdx, k => sound.firework(k)); sound.win(); vibrate(40);
  renderHud();
  const more = g.lab < LAB.length - 1;
  setTimeout(() => {
    modal(`<div class="starrow">${[0, 1, 2].map(k => ICON.star(GOLD).replace('<svg', `<svg class="${k < stars ? 'on' : 'off'}" style="animation-delay:${0.25 + k * 0.28}s"`)).join('')}</div>
      <div class="hero"><i class="rays"></i>${face(g.rescueIdx, 'face bigface')}</div>
      <h3>${esc(t('labWin'))}</h3>
      <p class="labstats">${img('bc-pha-le', 'ico')}<b>${g.stats.gems}</b> · ${img('dh-hoa', 'ico')}<b>${g.stats.bloom}</b>${g.stats.ghosts ? ` · ${img('dh-gio', 'ico')}<b>${g.stats.ghosts}</b>` : ''}</p>
      <p class="sub">${t('score')}: <b>${g.score.toLocaleString()}</b></p>
      <p class="coinline">${coinIco()}<b>${esc(t('coinsGot', { n: coins }))}</b></p>
      ${more ? '' : `<p class="sub">${esc(t('labDone'))}</p>`}
      <div class="btns">
        ${more ? `<button class="btn green" id="mNext" type="button">${t('next')}</button>` : ''}
        <button class="btn cream" id="mLab" type="button">${esc(t('lab'))}</button>
        <button class="btn cream" id="mMap" type="button">${t('toMap')}</button>
      </div>`, () => {
      [0, 1, 2].forEach(k => k < stars && setTimeout(() => sound.star(k), 420 + k * 280));
      paperRain(scene.quality === 'low' ? 24 : 48);
      if ($('mNext')) $('mNext').onclick = () => startLab(g.lab + 1);
      $('mLab').onclick = () => { showMap(); showLab(); }; $('mMap').onclick = showMap;
    });
  }, 1400);
}
function sweepPath(path, mid) {
  const g = game, res = g.board.sweep(path);
  const n = res.bloom.length + res.gems.length + res.ghosts.length + res.keys.length;
  if (!n) return;
  for (const [r, c] of res.bloom) scene.burst(scene.cellPos(r, c).setY(0.4).applyEuler(scene.boardGroup.rotation), '#ff8ec7', 8, 0.6);
  for (const [r, c] of res.gems) scene.burst(scene.cellPos(r, c).setY(0.4).applyEuler(scene.boardGroup.rotation), '#b58cff', 10, 0.8);
  for (const x of res.ghosts) scene.burst(scene.cellPos(x.r, x.c).setY(0.5).applyEuler(scene.boardGroup.rotation), '#d8d4ff', 14, 1);
  for (const [r, c] of res.keys) scene.burst(scene.cellPos(r, c).setY(0.4).applyEuler(scene.boardGroup.rotation), '#ffd24a', 14, 1);
  for (const [r, c] of res.gates) scene.burst(scene.cellPos(r, c).setY(0.4).applyEuler(scene.boardGroup.rotation), '#d9a066', 12, 0.8);
  if (g.goal.kind === 'keys') g.goal.got += res.keys.length;
  g.score += res.keys.length * 80; g.energy += res.keys.length * 10;
  if (res.keys.length) { setTimeout(() => sound.gem(3), 60); setTimeout(() => sound.boing(), 260); }
  g.stats.bloom += res.bloom.length; g.stats.gems += res.gems.length; g.stats.ghosts += res.ghosts.length;
  g.score += res.bloom.length * 20 + res.gems.length * 40 + res.ghosts.length * 60;
  g.energy += res.bloom.length * 6 + res.gems.length * 8;
  if (res.ghosts.length) { g.time = Math.min(g.timeMax + 30, g.time + 6 * res.ghosts.length); g.timeMax = Math.max(g.timeMax, g.time); }
  if (g.goal.kind === 'gems') g.goal.got += res.gems.length;
  if (g.goal.kind === 'bloom') g.goal.got += res.bloom.length;
  if (g.goal.kind === 'ghosts') g.goal.got += res.ghosts.length;
  scene.syncGround(g.board);
  if (res.bloom.length) sound.bloom(res.bloom.length);
  if (res.gems.length) setTimeout(() => sound.gem(res.gems.length), 90);
  if (res.ghosts.length) setTimeout(() => sound.ghost(), 160);
  const parts = [];
  if (res.bloom.length) parts.push('🌸+' + res.bloom.length);
  if (res.gems.length) parts.push('💎+' + res.gems.length);
  if (res.keys.length) parts.push(res.gates.length ? t('gateOpened') : '🔑+' + res.keys.length);
  if (res.ghosts.length) parts.push(t('ghostCaught', { n: res.ghosts.length * 6 }));
  floater(parts.join('  '), mid.x, mid.y - 70, 'time');
  if (n >= 3) {
    g.time = Math.min(g.timeMax + 30, g.time + 3); g.timeMax = Math.max(g.timeMax, g.time);
    setTimeout(() => toast(t('goldPath')), 250);
  }
  return n;
}

function startGame(start, snap) {
  closeModal(); stopZoo();
  const { region, rescueIdx, li, daily } = start;
  const def = snap ? start.def : shapeDef(start.def);
  const gen = snap ? { board: restoreBoard(snap.board), goal: snap.goal } : generateLevel({ ...def, include: [rescueIdx] }, start.seed != null ? makeRng(start.seed) : rand);
  const charges = {};
  for (const k of Object.keys(CONFIG.skills)) charges[k] = skillUnlocked(k) ? CONFIG.skills[k].charges : 0;
  game = {
    start, li, def, daily: !!daily, lab: start.lab ?? null, stats: { bloom: 0, gems: 0, ghosts: 0 }, ghostTimer: 0, relax: !!save.relax && !daily, region, board: gen.board, goal: gen.goal, rescueIdx, score: 0,
    time: def.time, timeMax: def.time, sel: null, combo: 0, lastMatch: 0, energy: 0, charges,
    endless: start.endless || null, duel: start.duel ? { turn: 0, scores: [0, 0], left: start.duel.turnTime, turnTime: start.duel.turnTime, size: start.duel.size, names: start.duel.names || [t('player', { n: 1 }), t('player', { n: 2 })] } : null, custom: start.custom || null,
    shuffles: CONFIG.shufflesPerLevel + (start.endless ? start.endless.buffs.shuffle : 0), targeting: null, greyTimer: 0, over: false, paused: false, busy: false,
    total: gen.board.clearableLeft(), cagesTotal: gen.board.cagesLeft(), tutorial: false, tutQueue: [],
    frozen: 0, elapsed: 0, evTimer: 0, evCount: 0, events: daily || (li >= 1 && !def.guide), bossHit: 0,
  };
  if (game.duel) { game.relax = true; for (const k of Object.keys(game.charges)) game.charges[k] = 0; }
  if (start.endless) game.energy = Math.min(90, start.endless.buffs.energy * 30);
  if (snap) { Object.assign(game, snap.f); const c = {}; for (const k of Object.keys(CONFIG.skills)) c[k] = (snap.f.charges && snap.f.charges[k]) || 0; game.charges = c; game.targeting = null; }
  sound.setTheme(start.endless ? 9 : li >= 0 ? chapterOf(li).id : 1);
  setBg(region.bg);
  show('scrGame');
  scene.buildBoard(game.board);
  scene.setColorTarget(game.lab != null || game.board.terrain ? 1 : 0.15, true);
  renderHud(); renderSkills();
  requestAnimationFrame(() => scene.setInsets($('hudTop').offsetHeight + 6, $('hudBottom').offsetHeight + 8));
  if (snap) { game.tutQueue = []; setTimeout(() => { toast(t('resumed'), 2600); pauseGame(); }, 500); snapRun(); return; }
  if (def.gravity && def.gravity !== 'none') setTimeout(() => toast(t('gravity_' + def.gravity), 2200), 400);
  const q = [];
  if (def.tutorial) q.push(def.tutorial);
  if (def.boss && def.boss.id !== 'may') q.push('boss' + def.boss.id);
  if (game.events && !daily && !start.endless) q.push('events');
  game.tutQueue = q.filter(k => !save.tut[k]);
  nextTutorial();
  snapRun();
}

function nextTutorial() {
  const key = game.tutQueue.shift();
  if (!key) { if (game.def.guide && !save.tut['guide' + game.li]) setTimeout(startGuide, 500); return; }
  game.tutorial = true;
  const el = $('tut');
  const ico = { ice: 'ice', stone: 'rock', cage: 'cage', clock: 'clock', boss: 'trum-may', bossqua: 'trum-qua', bossgolem: 'trum-golem', events: 'bc-loc-xoay', gems: 'bc-pha-le', ghost: 'dh-gio', terrain: 'dh-hoa', thorn: 'dh-gai', key: 'dh-chia-khoa', portal: 'e:🌀', mirror: 'e:🪞', arrow: 'e:⬆️' }[key];
  el.innerHTML = `${ico ? (ico.startsWith('e:') ? `<span class="tico emo">${ico.slice(2)}</span>` : `<img class="tico" src="${UI(ico)}" alt="">`) : face(game.rescueIdx)}<div><p id="tutTxt"></p><button class="btn green" type="button" id="bTutOk" style="visibility:hidden">${t('ok')}</button></div>`;
  el.hidden = false;
  typeText($('tutTxt'), t('tut_' + key), () => { const b = $('bTutOk'); if (b) b.style.visibility = 'visible'; });
  $('bTutOk').onclick = () => { el.hidden = true; game.tutorial = false; save.tut[key] = true; persist(); sound.select(); nextTutorial(); };
}

// Bàn tay chỉ dẫn: đường vàng + bàn tay chạm mẫu 2 ô, đến khi người chơi tự nối
function startGuide() {
  const g = game; if (!g || g.over || game.guide) return;
  const b = g.board, ts = b.tiles().filter(t => b.selectable(t));
  let best = null, bv = -1;
  for (let x = 0; x < ts.length; x++) for (let y = x + 1; y < ts.length; y++) {
    if (ts[x].type !== ts[y].type) continue;
    const p = b.findPath(ts[x], ts[y]); if (!p) continue;
    const v = b.pathValue(b.pathCells(p)) * 10 - p.length * 0.01;
    if (v > bv) { bv = v; best = { a: ts[x], b: ts[y], path: p }; }
  }
  if (!best) return;
  g.guide = best;
  scene.showPreview([{ path: best.path, rich: true }]);
  const A = scene.project(best.a.r, best.a.c), B = scene.project(best.b.r, best.b.c);
  const el = document.createElement('div'); el.className = 'guide'; el.id = 'guide';
  el.innerHTML = `<i class="gring" style="left:${A.x}px;top:${A.y}px"></i><i class="gring" style="left:${B.x}px;top:${B.y}px"></i>
    <span class="hand" style="--ax:${A.x}px;--ay:${A.y}px;--bx:${B.x}px;--by:${B.y}px">👆</span><p class="gtip">${esc(t('guideTip'))}</p>`;
  $('floaters').appendChild(el);
}
function endGuide(matched) {
  const g = game; if (!g || !g.guide) return;
  g.guide = null; const el = $('guide'); if (el) el.remove();
  if (matched) { save.tut['guide' + g.li] = true; persist(); }
}

// ---------- Hành trình vô tận ----------
const ENDLESS_AFTER = 24;
const endlessOpen = () => done(ENDLESS_AFTER - 1);
function endlessPool() {
  const pool = ['bloom', 'gems', 'thorn', 'ghosts'];
  if (chapOpen(CHAPTERS[2])) pool.push('keys', 'portal');
  if (chapOpen(CHAPTERS[3])) pool.push('mirror', 'arrow');
  return pool;
}
function endlessDef(stage, buffs, r) {
  const rows = Math.min(10, 7 + Math.floor(stage / 3)), cols = Math.min(8, 6 + Math.floor(stage / 4));
  const types = Math.min(14, 7 + Math.floor(stage * 0.8));
  const time = Math.max(110, 190 - stage * 6) + buffs.time * 15;
  const pool = shuffleInPlace(endlessPool(), r).slice(0, Math.min(3, 1 + Math.floor(stage / 4)));
  const T = { holes: stage > 3 ? 3 : 0 }, k = 1 + stage * 0.08;
  let goal = 'clear', need = 0;
  const set = (g, n) => { if (goal === 'clear') { goal = g; need = n; } };
  for (const x of pool) {
    if (x === 'bloom') { T.seeds = Math.round(12 * k); T.seedsOut = 3; set('bloom', Math.round(9 * k)); }
    if (x === 'gems') { T.gems = Math.round(7 * k); T.gemsOut = 2; set('gems', Math.round(6 * k)); }
    if (x === 'thorn') T.thorns = Math.round(5 * k);
    if (x === 'ghosts') { T.ghosts = Math.min(6, 2 + Math.floor(stage / 3)); set('ghosts', T.ghosts); }
    if (x === 'keys') { T.keys = 3; T.gates = 3; set('keys', 3); }
    if (x === 'portal') T.portals = stage > 6 ? 2 : 1;
    if (x === 'mirror') T.mirrors = 4 + Math.floor(stage / 5);
    if (x === 'arrow') T.arrows = 4 + Math.floor(stage / 5);
  }
  if (!T.gems && !T.seeds && !T.keys) { T.gems = 6; T.gemsOut = 2; if (goal === 'clear') { goal = 'gems'; need = 5; } }
  const def = { rows, cols, types, time, terrain: T, goal, need, ice: stage > 5 ? Math.min(4, stage - 5) : 0, cages: stage > 8 && stage % 2 ? 2 : 0 };
  if (stage % 5 === 0) { def.goal = 'clear'; def.need = 0; def.boss = { id: 'may', every: 11, max: 10 }; def.time += 60; }
  const tut = { bloom: 'terrain', gems: 'gems', thorn: 'thorn', ghosts: 'ghost', keys: 'key', portal: 'portal', mirror: 'mirror', arrow: 'arrow' };
  def.tutorial = pool.map(x => tut[x]).find(x => !save.tut[x]);
  return def;
}
function startEndless(run) {
  const r = makeRng((run.seed + run.stage * 7919) >>> 0);
  const def = endlessDef(run.stage, run.buffs, r);
  const pool = rescued().length ? rescued() : [0];
  const region = REGIONS[run.stage % REGIONS.length];
  startGame({ li: -1, endless: run, def, region, rescueIdx: pool[Math.floor(r() * pool.length)] });
}
const newRun = () => ({ stage: 1, score: 0, seed: (Math.random() * 1e9) >>> 0, buffs: { time: 0, shuffle: 0, energy: 0 } });
function showEndlessIntro() {
  const e = save.endless;
  modal(`${img('bc-loc-xoay', 'bigimg pop')}<h3>${esc(t('endless'))}</h3><p>${esc(t('endlessSub'))}</p>
    <p class="sub">${esc(t('endlessRecord', { n: e.best || 0, s: (e.bestScore || 0).toLocaleString() }))}</p>
    <div class="btns"><button class="btn green" id="mGo" type="button">${esc(t('endlessGo'))}</button><button class="btn cream" id="mClose" type="button">${t('back')}</button></div>`, () => {
    $('mGo').onclick = () => startEndless(newRun());
    $('mClose').onclick = closeModal;
  });
}
function endlessWin(g) {
  const run = g.endless; run.score += g.score;
  const e = save.endless; const rec = run.stage > (e.best || 0);
  e.best = Math.max(e.best || 0, run.stage); e.bestScore = Math.max(e.bestScore || 0, run.score);
  addCoins(2 + Math.floor(run.stage / 2));
  scene.setColorTarget(1); scene.celebrate(g.rescueIdx, k => sound.firework(k)); sound.win(); vibrate(40); renderHud();
  const buffs = [['time', 'clock'], ['shuffle', 'bc-loc-xoay'], ['energy', 'bc-pha-le']];
  setTimeout(() => modal(`<h3>${esc(t('endlessCleared', { n: run.stage }))}</h3>
    <p class="sub">${t('score')}: <b>${run.score.toLocaleString()}</b>${rec ? ` · <b>${esc(t('endlessNew'))}</b>` : ''}</p>
    <p>${esc(t('endlessPick'))}</p>
    <div class="buffs">${buffs.map(([k, ic]) => `<button class="buff" data-k="${k}" type="button"><img src="${UI(ic)}" alt=""><b>${esc(t('buff_' + k))}</b><small>${esc(t('buffDesc_' + k))}</small>${run.buffs[k] ? `<i>×${run.buffs[k]}</i>` : ''}</button>`).join('')}</div>
    <div class="btns"><button class="btn cream" id="mMap" type="button">${t('toMap')}</button></div>`, root => {
    root.querySelectorAll('.buff').forEach(b => b.onclick = () => { sound.select(); run.buffs[b.dataset.k]++; run.stage++; startEndless(run); });
    $('mMap').onclick = showMap;
  }), 1300);
}
function endlessLose(g) {
  const run = g.endless, e = save.endless, reached = run.stage - 1;
  run.score += Math.floor(g.score / 2);
  e.bestScore = Math.max(e.bestScore || 0, run.score); persist();
  setTimeout(() => modal(`${face(g.rescueIdx, 'face bigface')}<h3>${esc(t('endlessOver'))}</h3>
    <p>${esc(t('endlessResult', { n: reached, s: run.score.toLocaleString() }))}</p>
    <p class="sub">${esc(t('endlessRecord', { n: e.best || 0, s: (e.bestScore || 0).toLocaleString() }))}</p>
    <div class="btns"><button class="btn green" id="mRetry" type="button">${esc(t('endlessAgain'))}</button>
    <button class="btn cream" id="mMap" type="button">${t('toMap')}</button></div>`, () => {
    $('mRetry').onclick = () => startEndless(newRun());
    $('mMap').onclick = showMap;
  }), 600);
}

// ---------- Chơi thêm: Vô tận · Đấu đôi · Tự tạo màn ----------
const DUEL_AFTER = 12, MAKER_AFTER = 24;
function showModes() {
  const item = (id, ico, name, sub, open, lockN) => `<button class="mode ${open ? '' : 'locked'}" id="${id}" type="button">${ico}<span><b>${esc(name)}</b><small>${esc(open ? sub : t('chapLocked', { n: lockN }))}</small></span>${open ? '' : ICON.lock}</button>`;
  modal(`<h3>${esc(t('moreModes'))}</h3><div class="modes">
    ${item('mdEnd', img('bc-loc-xoay'), t('endless'), t('endlessBest', { n: save.endless.best || 0 }), endlessOpen(), ENDLESS_AFTER)}
    ${item('mdDuel', '<span class="emo">⚔️</span>', t('duel'), t('duelSub'), done(DUEL_AFTER - 1), DUEL_AFTER)}
    ${item('mdMake', '<span class="emo">🛠</span>', t('maker'), t('makerSub'), done(MAKER_AFTER - 1), MAKER_AFTER)}
  </div><div class="btns"><button class="btn cream" id="mClose" type="button">${t('back')}</button></div>`, root => {
    const go = (id, ok, fn) => { $(id).onclick = () => { if (!ok) { sound.wrong(); toast(t('locked')); return; } sound.select(); fn(); }; };
    go('mdEnd', endlessOpen(), showEndlessIntro);
    go('mdDuel', done(DUEL_AFTER - 1), showDuelSetup);
    go('mdMake', done(MAKER_AFTER - 1), () => showMaker());
    $('mClose').onclick = closeModal;
  });
}

// ---------- Đấu đôi trên 1 máy: thay phiên, ai quét được nhiều hơn thì thắng ----------
const DUEL_SIZES = {
  s: { rows: 8, cols: 6, types: 9, terrain: { seeds: 8, gems: 6, gemsOut: 2, thorns: 4 } },
  m: { rows: 9, cols: 7, types: 11, terrain: { seeds: 10, gems: 8, gemsOut: 2, thorns: 6, keys: 2, gates: 2 } },
  l: { rows: 10, cols: 7, types: 12, terrain: { seeds: 10, gems: 8, gemsOut: 2, thorns: 6, ghosts: 3, portals: 1, holes: 3 } },
};
function showDuelSetup() {
  const w = save.duelWins || [0, 0];
  const others = META.list.filter(p => p.id !== PID);
  let p2 = showDuelSetup.p2 && others.some(o => o.id === showDuelSetup.p2) ? showDuelSetup.p2 : 'guest';
  modal(`<span class="emo big">⚔️</span><h3>${esc(t('duel'))}</h3><p>${esc(t('duelRules'))}</p>
    <p class="sub">${esc(t('duelVs'))}</p>
    <div class="vsrow"><span class="pchip on" style="--pc:${PCOLORS[curProfile().color || 0]}">${face(curProfile().ava || 0)}<b>${esc(profName(curProfile()))}</b></span><i>VS</i>
    <span class="p2pick">${others.map(o => `<button type="button" class="pchip ${p2 === o.id ? 'on' : ''}" data-p2="${o.id}" style="--pc:${PCOLORS[o.color || 0]}">${face(o.ava || 0)}<b>${esc(profName(o))}</b></button>`).join('')}
    <button type="button" class="pchip ${p2 === 'guest' ? 'on' : ''}" data-p2="guest" style="--pc:#888">${face(23)}<b>${esc(t('guest'))}</b></button></span></div>
    <p class="sub">${esc(t('duelTally', { a: w[0], b: w[1] }))}</p>
    <div class="btns">
      <button class="btn green" data-s="s" type="button">${esc(t('duelSize_s'))}</button>
      <button class="btn green" data-s="m" type="button">${esc(t('duelSize_m'))}</button>
      <button class="btn green" data-s="l" type="button">${esc(t('duelSize_l'))}</button>
      <button class="btn cream" id="mClose" type="button">${t('back')}</button></div>`, root => {
    root.querySelectorAll('[data-p2]').forEach(b => b.onclick = () => { showDuelSetup.p2 = b.dataset.p2; sound.select(); showDuelSetup(); });
    root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => startDuel(b.dataset.s));
    $('mClose').onclick = showModes;
  });
}
function startDuel(size) {
  const def = { ...DUEL_SIZES[size], time: 999, goal: 'clear' };
  const tut = { seeds: 'terrain', gems: 'gems', thorns: 'thorn', keys: 'key', ghosts: 'ghost', portals: 'portal' };
  def.tutorial = Object.keys(def.terrain).map(k => tut[k]).find(k => k && !save.tut[k]);
  const pool = rescued().length ? rescued() : [0];
  const o = META.list.find(p => p.id === showDuelSetup.p2);
  const names = [profName(curProfile()), o ? profName(o) : t('guest')];
  startGame({ li: -1, duel: { turnTime: 12, size, names }, def, region: REGIONS[Math.floor(rand() * REGIONS.length)], rescueIdx: pool[Math.floor(rand() * pool.length)] });
  setTimeout(() => toast(t('duelStart', { name: names[0] }), 2600), 400);
}
function duelScored(pts, swept, mid) {
  const d = game.duel; d.scores[d.turn] += pts;
  if (swept >= 3) { d.left = d.turnTime; floater(t('duelExtra'), mid.x, mid.y - 150, 'combo'); renderHud(); return; }
  duelNext();
}
function duelNext() {
  const d = game.duel; deselect(); d.turn = 1 - d.turn; d.left = d.turnTime; sound.boing();
  eventBanner(null, t('duelYourTurn', { name: d.names[d.turn] }));
  renderHud();
}
function duelEnd(g) {
  const [a, b] = g.duel.scores, win = a === b ? -1 : a > b ? 0 : 1;
  if (win >= 0) { save.duelWins = save.duelWins || [0, 0]; save.duelWins[win]++; persist(); }
  $('evban').classList.remove('on');
  document.body.classList.remove('duel1', 'duel2');
  scene.setColorTarget(1); scene.celebrate(g.rescueIdx, k => sound.firework(k)); sound.win();
  setTimeout(() => modal(`<span class="emo big">${win < 0 ? '🤝' : '🏆'}</span><h3>${esc(win < 0 ? t('duelDraw') : t('duelWin', { name: g.duel.names[win] }))}</h3>
    <p class="duelres"><span class="dp p1">${esc(g.duel.names[0])}<b>${a}</b></span><span class="dp p2">${esc(g.duel.names[1])}<b>${b}</b></span></p>
    <p class="sub">${esc(t('duelTally', { a: save.duelWins[0], b: save.duelWins[1] }))}</p>
    <div class="btns"><button class="btn green" id="mAgain" type="button">${esc(t('duelAgain'))}</button><button class="btn cream" id="mMap" type="button">${t('toMap')}</button></div>`, () => {
    $('mAgain').onclick = () => startDuel(g.duel.size); $('mMap').onclick = showMap;
  }), 900);
}

// ---------- Tự tạo màn: chọn công thức bàn, chơi thử, chia sẻ bằng mã ----------
const MAKER_FIELDS = [
  ['rows', 6, 10, 1], ['cols', 5, 8, 1], ['types', 6, 14, 1], ['time', 90, 300, 15],
  ['seeds', 0, 20, 1], ['gems', 0, 14, 1], ['thorns', 0, 14, 1], ['ghosts', 0, 6, 1], ['keys', 0, 4, 1], ['portals', 0, 2, 1], ['mirrors', 0, 8, 1], ['arrows', 0, 8, 1], ['holes', 0, 5, 1], ['ice', 0, 6, 1], ['cages', 0, 4, 1],
];
const MAKER_GOALS = ['clear', 'bloom', 'gems', 'ghosts', 'keys'];
const makerDefault = () => ({ name: '', rows: 8, cols: 6, types: 9, time: 180, seeds: 6, gems: 6, thorns: 4, ghosts: 0, keys: 0, portals: 0, mirrors: 0, arrows: 0, holes: 0, ice: 0, cages: 0, goal: 'gems', need: 5, seed: (Math.random() * 1e6) | 0 });
const goalMax = m => ({ clear: 0, bloom: m.seeds, gems: m.gems, ghosts: m.ghosts, keys: m.keys })[m.goal];
function makerFix(m) {
  for (const [k, lo, hi] of MAKER_FIELDS) m[k] = Math.max(lo, Math.min(hi, Math.round(+m[k] || 0)));
  const cells = m.rows * m.cols;
  m.holes = Math.min(m.holes, Math.max(0, cells - 20));
  const tiles = cells - m.holes;
  m.seeds = Math.min(m.seeds, Math.floor(tiles * 0.4)); m.gems = Math.min(m.gems, Math.floor(tiles * 0.3)); m.keys = Math.min(m.keys, 4);
  m.ice = Math.min(m.ice, Math.floor(tiles / 6)); m.cages = Math.min(m.cages, Math.floor(tiles / 10));
  if (!MAKER_GOALS.includes(m.goal)) m.goal = 'clear';
  if (m.goal !== 'clear' && goalMax(m) === 0) m.goal = 'clear';
  m.need = m.goal === 'clear' ? 0 : Math.max(1, Math.min(goalMax(m), Math.round(+m.need || 1)));
  m.name = String(m.name || '').slice(0, 24);
  return m;
}
function makerDef(m) {
  const T = { seeds: m.seeds, gems: m.gems, thorns: m.thorns, ghosts: m.ghosts, keys: m.keys, gates: m.keys, portals: m.portals, mirrors: m.mirrors, arrows: m.arrows, holes: m.holes };
  const any = Object.values(T).some(v => v > 0);
  const tut = { seeds: 'terrain', gems: 'gems', thorns: 'thorn', ghosts: 'ghost', keys: 'key', portals: 'portal', mirrors: 'mirror', arrows: 'arrow' };
  return { rows: m.rows, cols: m.cols, types: m.types, time: m.time, terrain: any ? T : undefined, goal: m.goal, need: m.need, ice: m.ice, cages: m.cages,
    tutorial: Object.keys(tut).filter(k => T[k] > 0).map(k => tut[k]).find(k => !save.tut[k]) };
}
const KEYS_M = ['rows', 'cols', 'types', 'time', 'seeds', 'gems', 'thorns', 'ghosts', 'keys', 'portals', 'mirrors', 'arrows', 'holes', 'ice', 'cages', 'need', 'seed'];
const makerCode = m => 'NTM1.' + b64u(new TextEncoder().encode(JSON.stringify([m.name, MAKER_GOALS.indexOf(m.goal), ...KEYS_M.map(k => m[k])])));
function makerRead(code) {
  const c = (code || '').replace(/\s+/g, ''), mm = /^NTM1\.([A-Za-z0-9_-]+)$/.exec(c);
  if (!mm) throw new Error('format');
  const a = JSON.parse(new TextDecoder().decode(unb64u(mm[1])));
  if (!Array.isArray(a) || a.length !== KEYS_M.length + 2) throw new Error('data');
  const m = { name: a[0], goal: MAKER_GOALS[a[1]] || 'clear' }; KEYS_M.forEach((k, i) => { m[k] = a[i + 2]; });
  return makerFix(m);
}
function makerCheck(m) {
  const gen = generateLevel(makerDef(m), makeRng(m.seed));
  return gen && solvable(gen.board, makeRng(1), 6);
}
function showMaker(m0) {
  const m = makerFix({ ...makerDefault(), ...(m0 || {}) });
  const stepper = ([k, lo, hi, st]) => `<div class="mrow"><span>${esc(t('mk_' + k))}</span><div class="stp"><button type="button" data-k="${k}" data-d="-${st}">−</button><b id="mv_${k}">${m[k]}</b><button type="button" data-k="${k}" data-d="${st}">+</button></div></div>`;
  modal(`<h3>🛠 ${esc(t('maker'))}</h3>
    <input class="mkname" id="mkName" maxlength="24" placeholder="${esc(t('mkNamePh'))}" value="${esc(m.name)}">
    <div class="mkgrid">${MAKER_FIELDS.map(stepper).join('')}
      <div class="mrow wide"><span>${esc(t('mk_goal'))}</span><div class="seg" id="mkGoal">${MAKER_GOALS.map(gk => `<button type="button" data-v="${gk}" class="${gk === m.goal ? 'on' : ''}">${esc(t('mkGoal_' + gk))}</button>`).join('')}</div></div>
      <div class="mrow" id="needRow" ${m.goal === 'clear' ? 'hidden' : ''}><span>${esc(t('mk_need'))}</span><div class="stp"><button type="button" data-k="need" data-d="-1">−</button><b id="mv_need">${m.need}</b><button type="button" data-k="need" data-d="1">+</button></div></div>
    </div>
    <div class="btns"><button class="btn green" id="mkPlay" type="button">${esc(t('mkPlay'))}</button>
      <button class="btn cream" id="mkShare" type="button">${esc(t('mkShare'))}</button>
      <button class="btn cream" id="mkList" type="button">${esc(t('mkMine'))}</button>
      <button class="btn cream" id="mkBack" type="button">${t('back')}</button></div>`, root => {
    const refresh = () => { makerFix(m); for (const [k] of MAKER_FIELDS) $('mv_' + k).textContent = m[k]; $('mv_need').textContent = m.need; $('needRow').hidden = m.goal === 'clear';
      root.querySelectorAll('#mkGoal button').forEach(b => b.classList.toggle('on', b.dataset.v === m.goal)); };
    root.querySelectorAll('.stp button').forEach(b => b.onclick = () => { m[b.dataset.k] += +b.dataset.d; sound.select(); refresh(); });
    root.querySelectorAll('#mkGoal button').forEach(b => b.onclick = () => { m.goal = b.dataset.v; if (m.goal !== 'clear' && goalMax(m) === 0) toast(t('mkGoalNone')); sound.select(); refresh(); });
    $('mkName').oninput = e => { m.name = e.target.value; };
    $('mkPlay').onclick = () => {
      refresh(); if (!makerCheck(m)) { m.seed = (m.seed + 7) % 1e6; if (!makerCheck(m)) { sound.wrong(); toast(t('mkHard'), 2600); return; } }
      makerSave(m); startCustom(m);
    };
    $('mkShare').onclick = () => { refresh(); makerSave(m); showMakerCode(m); };
    $('mkList').onclick = showMakerList;
    $('mkBack').onclick = showModes;
  });
}
function makerSave(m) {
  const code = makerCode(m), list = save.custom || (save.custom = []);
  const i = list.findIndex(x => x.code === code); if (i >= 0) list.splice(i, 1);
  list.unshift({ name: m.name || t('custom'), code }); list.length = Math.min(list.length, 12); persist();
}
function startCustom(m) {
  const pool = rescued().length ? rescued() : [0];
  startGame({ li: -1, custom: { ...m }, def: makerDef(m), seed: m.seed, region: REGIONS[m.seed % REGIONS.length], rescueIdx: pool[m.seed % pool.length] });
}
function shareText(text) {
  const app = window.NTApp;
  try { if (app && app.share) { app.share(text); return; } if (navigator.share) { navigator.share({ text }).catch(() => {}); return; } } catch (e) { /* thử chép */ }
  copyText(text);
}
async function copyText(text) {
  let ok = false;
  try { if (window.NTApp && window.NTApp.copy) { window.NTApp.copy(text); ok = true; } else { await navigator.clipboard.writeText(text); ok = true; } } catch (e) { /* bỏ qua */ }
  toast(ok ? t('backupCopied') : t('backupSelect'));
  return ok;
}
function showMakerCode(m) {
  const code = makerCode(m);
  modal(`<h3>${esc(t('mkShare'))}</h3><p class="sub">${esc(t('mkShareSub'))}</p><textarea class="codebox" readonly rows="3" id="mkCode">${esc(code)}</textarea>
    <div class="btns"><button class="btn green" id="mkS" type="button">${esc(t('backupShare'))}</button><button class="btn cream" id="mkC" type="button">${esc(t('backupCopy'))}</button>
    <button class="btn cream" id="mkB" type="button">${t('back')}</button></div>`, () => {
    $('mkS').onclick = () => shareText(code);
    $('mkC').onclick = async () => { if (!(await copyText(code))) { $('mkCode').focus(); $('mkCode').select(); } };
    $('mkB').onclick = () => showMaker(m);
  });
}
function showMakerList() {
  const list = save.custom || [];
  modal(`<h3>${esc(t('mkMine'))}</h3>
    <div class="lablist">${list.length ? list.map((x, i) => `<div class="labitem mk"><b>${i + 1}</b><span>${esc(x.name)}</span><button class="btn green sm" data-p="${i}" type="button">▶</button><button class="btn cream sm" data-e="${i}" type="button">✏️</button><button class="btn cream sm" data-d="${i}" type="button">🗑</button></div>`).join('') : `<p class="sub">${esc(t('mkEmpty'))}</p>`}</div>
    <p class="sub">${esc(t('mkImportSub'))}</p><textarea class="codebox" id="mkIn" rows="2" placeholder="NTM1..."></textarea>
    <div class="btns"><button class="btn green" id="mkImp" type="button">${esc(t('mkImport'))}</button><button class="btn cream" id="mkNew" type="button">${esc(t('mkNew'))}</button><button class="btn cream" id="mkB" type="button">${t('back')}</button></div>`, root => {
    const get = i => { try { return makerRead(list[i].code); } catch (e) { toast(t('restoreBad')); return null; } };
    root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const m = get(+b.dataset.p); if (m) startCustom(m); });
    root.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const m = get(+b.dataset.e); if (m) showMaker(m); });
    root.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { list.splice(+b.dataset.d, 1); persist(); showMakerList(); });
    $('mkImp').onclick = () => { let m; try { m = makerRead($('mkIn').value); } catch (e) { sound.wrong(); toast(t('restoreBad'), 2400); return; } makerSave(m); sound.free(); toast(t('mkImported', { name: m.name || t('custom') })); showMakerList(); };
    $('mkNew').onclick = () => showMaker();
    $('mkB').onclick = showModes;
  });
}
function customWin(g, stars) {
  addCoins(stars);
  scene.setColorTarget(1); scene.celebrate(g.rescueIdx, k => sound.firework(k)); sound.win(); vibrate(40); renderHud();
  const m = g.custom;
  setTimeout(() => modal(`<div class="starrow">${[0, 1, 2].map(k => ICON.star(GOLD).replace('<svg', `<svg class="${k < stars ? 'on' : 'off'}"`)).join('')}</div>
    <h3>${esc(t('mkWin', { name: m.name || t('custom') }))}</h3><p class="sub">${t('score')}: <b>${g.score.toLocaleString()}</b></p>
    <div class="btns"><button class="btn green" id="mAgain" type="button">${t('retry')}</button><button class="btn cream" id="mShare" type="button">${esc(t('mkShare'))}</button>
    <button class="btn cream" id="mEdit" type="button">${esc(t('mkEdit'))}</button><button class="btn cream" id="mMap" type="button">${t('toMap')}</button></div>`, () => {
    $('mAgain').onclick = () => startCustom(m); $('mShare').onclick = () => showMakerCode(m); $('mEdit').onclick = () => showMaker(m); $('mMap').onclick = showMap;
  }), 1300);
}

// ---------- Chuyện mở chương ----------
function showChapterStory(ch) {
  save.seenChap[ch.id] = true; persist(); sound.free();
  modal(`${img(ch.badge, 'bigimg pop')}<p class="sub">${esc(t('chapter', { n: ch.id }))}</p><h3>${esc(nm(ch.name))}</h3><p class="explain" id="chTxt"></p>
    <div class="btns"><button class="btn green" id="mOk" type="button" style="visibility:hidden">${esc(t('enterRegion'))}</button></div>`, () => {
    typeText($('chTxt'), t('story_ch' + ch.id), () => { const b = $('mOk'); if (b) b.style.visibility = 'visible'; });
    $('mOk').onclick = closeModal;
  });
}

// ---------- Sao lưu / khôi phục tiến độ ----------
const b64u = bytes => { let s = ''; for (const x of bytes) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = str => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
async function makeBackup() {
  persist();
  const saves = {};
  for (const p of META.list) { const r = store.readSave(p.id); if (r.data) saves[p.id] = r.data; }
  const raw = new TextEncoder().encode(JSON.stringify({ __all: 1, meta: { v: 1, list: META.list }, saves }));
  if (typeof CompressionStream !== 'undefined') return 'NT4.' + b64u(await pipe(raw, new CompressionStream('deflate-raw')));
  return 'NT3.' + b64u(raw);
}
async function readBackup(code) {
  const c = (code || '').replace(/\s+/g, '');
  const m = /^NT([1-4])\.([A-Za-z0-9_-]+)$/.exec(c); if (!m) throw new Error('format');
  let bytes = unb64u(m[2]);
  if (m[1] === '2' || m[1] === '4') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
  const data = JSON.parse(new TextDecoder().decode(bytes));
  if (data && data.__all) {
    if (!data.meta || !Array.isArray(data.meta.list) || !data.meta.list.length || !data.saves) throw new Error('data');
    for (const sv of Object.values(data.saves)) if (!Array.isArray(sv.stars)) throw new Error('data');
    return data;
  }
  if (!data || !Array.isArray(data.stars)) throw new Error('data');
  return data;
}
const starSum = d => d && d.__all ? Object.values(d.saves).reduce((a, s) => a + starSum(s), 0) : ((d && d.stars) || []).reduce((a, b) => a + (b || 0), 0);
function backupNudge(first) {
  if (!first || game.daily) return '';
  const n = save.stars.filter(x => x > 0).length;
  return n >= 10 && n % 10 === 0 && Date.now() - (save.backupAt || 0) > 3 * 864e5 ? `<p class="sub">💾 ${esc(t('backupNudge'))}</p>` : '';
}
async function showBackup(back) {
  const code = await makeBackup();
  save.backupAt = Date.now(); persist();
  const app = window.NTApp;
  modal(`<h3>${esc(t('backupTitle'))}</h3><p class="sub">${esc(t('backupSub'))}</p>
    <textarea class="codebox" id="bCode" readonly rows="5">${esc(code)}</textarea>
    <p class="sub">${esc(t('backupInfo', { n: starSum(save), c: code.length }))}</p>
    <div class="btns"><button class="btn green" id="bFile" type="button">📄 ${esc(t('backupFile'))}</button>
    <button class="btn cream" id="bShare" type="button">${esc(t('backupShare'))}</button>
    <button class="btn cream" id="bCopy" type="button">${esc(t('backupCopy'))}</button>
    <button class="btn cream" id="bBack" type="button">${t('back')}</button></div>`, () => {
    const ta = $('bCode');
    $('bCopy').onclick = async () => {
      let ok = false;
      try { if (app && app.copy) { app.copy(code); ok = true; } else { await navigator.clipboard.writeText(code); ok = true; } } catch (e) { /* tự chọn chữ */ }
      if (!ok) { ta.focus(); ta.select(); }
      toast(ok ? t('backupCopied') : t('backupSelect'));
    };
    $('bFile').onclick = () => {
      const name = `noi-thu-3d-sao-luu-${dayKey()}.txt`;
      if (app && app.saveFile) { window.__fileSaved = ok => toast(ok ? t('fileSaved') : t('fileFail'), 2400); app.saveFile(code, name); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' })); a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(t('fileSaved'));
    };
    $('bShare').onclick = async () => {
      const name = `noi-thu-3d-sao-luu-${dayKey()}.txt`;
      try {
        if (app && app.share) { app.share(code); return; }
        if (navigator.share) { await navigator.share({ title: name, text: code }); return; }
      } catch (e) { return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' })); a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    };
    $('bBack').onclick = back || closeModal;
  });
}
function showRestore(back) {
  modal(`<h3>${esc(t('restoreTitle'))}</h3><p class="sub">${esc(t('restoreSub'))}</p>
    <textarea class="codebox" id="rCode" rows="5" placeholder="NT2..."></textarea>
    <div class="btns"><button class="btn green" id="rGo" type="button">${esc(t('restoreGo'))}</button>
    <button class="btn cream" id="rFile" type="button">📄 ${esc(t('restoreFile'))}</button>
    <button class="btn cream" id="rBack" type="button">${t('back')}</button></div>
    <input type="file" id="rPick" accept=".txt,text/plain" hidden>`, () => {
    $('rBack').onclick = back || closeModal;
    const fill = text => { $('rCode').value = String(text || '').trim(); if ($('rCode').value) $('rGo').click(); };
    $('rFile').onclick = () => {
      const app = window.NTApp;
      if (app && app.openFile) { window.__fileOpened = text => { if (text == null) toast(t('fileFail')); else fill(text); }; app.openFile(); return; }
      $('rPick').click();
    };
    $('rPick').onchange = e => { const f = e.target.files[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => fill(fr.result); fr.readAsText(f); };
    $('rGo').onclick = async () => {
      let data;
      try { data = await readBackup($('rCode').value); } catch (e) { sound.wrong(); toast(t('restoreBad'), 2600); return; }
      modal(`<h3>${esc(t('restoreTitle'))}</h3><p>${esc(data.__all ? t('restoreConfirmAll', { n: data.meta.list.length, names: data.meta.list.map(profName).join(', '), b: starSum(data) }) : t('restoreConfirm', { a: starSum(save), b: starSum(data) }))}</p>
        <div class="btns"><button class="btn green" id="rYes" type="button">${esc(t('restoreGo'))}</button><button class="btn cream" id="rNo" type="button">${t('cancel')}</button></div>`, () => {
        $('rNo').onclick = back || closeModal;
        $('rYes').onclick = () => {
          if (data.__all) {
            const m = data.meta; m.active = m.list.some(p => p.id === PID) ? PID : m.list[0].id;
            for (const [id, sv] of Object.entries(data.saves)) store.writeSave(id, JSON.stringify({ ...sv, backupAt: Date.now(), savedAt: Date.now() }));
            store.saveMeta(m);
          } else if (!store.writeSave(PID, JSON.stringify({ ...data, backupAt: Date.now(), savedAt: Date.now() }))) { toast(t('restoreBad')); return; }
          toast(t('restoreDone')); setTimeout(() => location.reload(), 700);
        };
      });
    };
  });
}

// Sổ tay luật chơi
function showRulebook(back) {
  const rules = [['terrain', 'dh-hoa'], ['gems', 'bc-pha-le'], ['thorn', 'dh-gai'], ['ghost', 'dh-gio'], ['key', 'dh-chia-khoa'], ['portal', 'e:🌀'], ['mirror', 'e:🪞'], ['arrow', 'e:⬆️'], ['ice', 'ice'], ['stone', 'rock'], ['cage', 'cage'], ['clock', 'clock'], ['boss', 'trum-may']];
  modal(`<h3>${esc(t('rulebook'))}</h3><div class="rules">${rules.map(([k, ic]) => `<div class="rule">${ic.startsWith('e:') ? `<span class="emo">${ic.slice(2)}</span>` : `<img src="${UI(ic)}" alt="">`}<p>${esc(t('tut_' + k))}</p></div>`).join('')}</div>
    <div class="btns"><button class="btn green" id="mOk" type="button">${t('ok')}</button></div>`, () => { $('mOk').onclick = back || closeModal; });
}

function goalProgress() {
  const g = game.goal, b = game.board;
  if (g.kind === 'cages') return 1 - b.cagesLeft() / Math.max(1, game.cagesTotal);
  if (g.kind === 'gems' || g.kind === 'bloom' || g.kind === 'ghosts' || g.kind === 'keys') return Math.min(1, g.got / g.need);
  if (g.kind === 'collect') { const need = g.items.reduce((a, x) => a + x.need, 0); return g.items.reduce((a, x) => a + Math.min(x.need, x.got), 0) / need; }
  return 1 - b.clearableLeft() / Math.max(1, game.total);
}
function goalDone() {
  const g = game.goal;
  if (g.kind === 'cages') return game.board.cagesLeft() === 0;
  if (g.kind === 'gems' || g.kind === 'bloom' || g.kind === 'ghosts' || g.kind === 'keys') return g.got >= g.need || game.board.clearableLeft() === 0;
  if (g.kind === 'collect') return g.items.every(x => x.got >= x.need) || game.board.clearableLeft() === 0;
  return game.board.clearableLeft() === 0;
}

function renderHud() {
  const g = game;
  $('lvChip').innerHTML = g.duel ? `⚔️ ${esc(t('duel'))}` : g.custom ? `🛠 ${esc(g.custom.name || t('custom'))}` : g.endless ? `${img('bc-loc-xoay', 'ico')}${esc(t('endlessStage', { n: g.endless.stage }))}` : g.lab != null ? `${img('bc-pha-le', 'ico')}${esc(t('lab'))} ${g.lab + 1}` : g.daily ? `${img('lich-ngay', 'ico')}${esc(t('daily'))}` : `${face(g.rescueIdx)}${t('level')} ${g.li + 1}`;
  $('scoreChip').textContent = g.score.toLocaleString(getLang() === 'vi' ? 'vi-VN' : 'en-US');
  if (g.duel) $('scoreChip').innerHTML = `<span class="dp p1 ${g.duel.turn === 0 ? 'on' : ''}">${g.duel.scores[0]}</span><span class="dp p2 ${g.duel.turn === 1 ? 'on' : ''}">${g.duel.scores[1]}</span>`;
  document.body.classList.toggle('duel1', !!g.duel && g.duel.turn === 0); document.body.classList.toggle('duel2', !!g.duel && g.duel.turn === 1);
  $('timeTxt').textContent = g.duel ? t('duelTurn', { name: g.duel.names[g.duel.turn], s: Math.max(0, Math.ceil(g.duel.left)) }) : g.relax ? t('relaxOn') : fmt(g.time);
  $('timer').classList.toggle('relax', !!g.relax && !g.duel);
  const f = g.duel ? Math.max(0, Math.min(1, g.duel.left / g.duel.turnTime)) : Math.max(0, Math.min(1, g.time / g.timeMax));
  $('timerBar').style.transform = `scaleX(${f})`;
  $('timer').classList.toggle('low', f < 0.2 && !(g.frozen > 0));
  $('timer').classList.toggle('frozen', g.frozen > 0);
  const tg = document.querySelector('#skills .skill.tgt'); if (tg) tg.style.setProperty('--p', Math.min(100, g.energy).toFixed(0));
  let goalHtml = '';
  if (g.def.boss) {
    const b = g.def.boss, hp = Math.max(0, 1 - goalProgress());
    goalHtml += `<span class="bosscard ${g.over && hp === 0 ? 'beat' : ''}">${img('trum-' + b.id + (g.over && hp === 0 ? '-thua' : ''))}<span><b>${esc(nm(BOSSES[b.id]))}</b><span class="hp"><i style="width:${(hp * 100).toFixed(1)}%"></i></span></span></span>`;
  }
  if (g.goal.kind === 'clear') goalHtml += `<span class="chip goal">${t('goalClear')} · <b>${t('tilesLeft', { n: g.board.clearableLeft() })}</b></span>`;
  if (g.goal.kind === 'cages') goalHtml += `<span class="chip goal">${t('goalCages', { n: g.cagesTotal })} · <b>${t('cagesLeft', { a: g.cagesTotal - g.board.cagesLeft(), b: g.cagesTotal })}</b></span>`;
  if (g.goal.kind === 'gems') goalHtml += `<span class="chip goal">${img('bc-pha-le', 'ico')}${t('goalGems')} · <b>${Math.min(g.goal.got, g.goal.need)}/${g.goal.need}</b></span>`;
  if (g.goal.kind === 'bloom') goalHtml += `<span class="chip goal">${img('dh-hoa', 'ico')}${t('goalBloom')} · <b>${Math.min(g.goal.got, g.goal.need)}/${g.goal.need}</b></span>`;
  if (g.goal.kind === 'keys') goalHtml += `<span class="chip goal">${img('dh-chia-khoa', 'ico')}${t('goalKeys')} · <b>${Math.min(g.goal.got, g.goal.need)}/${g.goal.need}</b></span>`;
  if (g.goal.kind === 'ghosts') goalHtml += `<span class="chip goal">${img('dh-gio', 'ico')}${t('goalGhosts')} · <b>${Math.min(g.goal.got, g.goal.need)}/${g.goal.need}</b></span>`;
  if (g.goal.kind === 'collect') goalHtml += g.goal.items.map(x => `<span class="chip goal">${face(x.type)}<b>${Math.min(x.got, x.need)}/${x.need}</b></span>`).join('');
  if (g.def.boss && g.def.boss.id === 'may') goalHtml += `<span class="tag">${t('greyCreep')} ${g.board.greyCount()}/${g.def.boss.max}</span>`;
  if (g.def.gravity && g.def.gravity !== 'none') goalHtml += `<span class="tag grav">${t('gravity_' + g.def.gravity)}</span>`;
  $('goals').innerHTML = goalHtml;
}

// Thanh kỹ năng 4.0: chỉ hiện kỹ năng đã mở + Xáo bàn. Vòng sáng quanh nút = lượt kế tiếp đang nạp.
const openSkills = () => (game && game.duel) ? [] : Object.keys(CONFIG.skills).filter(skillUnlocked);
function skillTarget() { const g = game, o = openSkills(); return o.length ? o.slice().sort((x, y) => g.charges[x] - g.charges[y])[0] : null; }
function renderSkills() {
  const g = game, tg = skillTarget();
  const html = openSkills().map(k => {
    const n = g.charges[k], a = animalIndex(CONFIG.skills[k].animal);
    return `<button class="skill ${k === tg ? 'tgt' : ''}" data-k="${k}" type="button" ${n > 0 ? '' : 'disabled'} aria-label="${esc(t('skill_' + k) + ': ' + t('skillDesc_' + k))}" style="--p:${k === tg ? Math.min(100, g.energy).toFixed(0) : 0}">
      <span class="sk-ic">${face(a)}</span><span class="badge">${n}</span><span class="sk-lb">${esc(t('skShort_' + k))}</span></button>`;
  }).join('') + `<button class="skill shuffle" id="bShuffle" type="button" ${g.shuffles > 0 ? '' : 'disabled'} aria-label="${t('shuffle')}"><span class="sk-ic">${ICON.shuffle}</span><span class="badge">${g.shuffles}</span><span class="sk-lb">${esc(t('skShort_shuffle'))}</span></button>`;
  $('skills').innerHTML = html;
  $('skills').querySelectorAll('[data-k]').forEach(b => b.onclick = () => useSkill(b.dataset.k));
  $('bShuffle').onclick = () => {
    if (!canAct() || g.shuffles <= 0) return;
    g.shuffles--; deselect(); doShuffle(); sound.skill(); renderSkills();
  };
}

const canAct = () => game && !game.over && !game.paused && !game.tutorial && screen === 'scrGame';

function deselect() { clearPreview(); if (game.sel) { scene.setSelected(game.sel, false); game.sel = null; } }
// Bàn địa hình: xem trước đường đi + số vật sẽ quét được
function clearPreview() { scene.clearPreview(); document.querySelectorAll('.pvlabel').forEach(e => e.remove()); }
function showPreviewFor(tile) {
  const g = game, b = g.board; if (!b.terrain) return;
  const items = [];
  for (const o of b.tiles()) {
    if (o === tile || o.type !== tile.type || !b.selectable(o)) continue;
    const path = b.findPath(tile, o); if (!path) continue;
    let gem = 0, seed = 0, gh = 0, key = 0;
    for (const [r, c] of b.pathCells(path)) {
      const k = b.groundAt(r, c); if (k === 'gem') gem++; else if (k === 'seed') seed++; else if (k === 'key') key++;
      if (b.ghosts.some(x => x.r === r && x.c === c)) gh++;
    }
    items.push({ path, rich: gem + seed + gh + key > 0, o, gem, seed, gh, key });
  }
  scene.showPreview(items);
  for (const it of items) if (it.rich) {
    const p = scene.project(it.o.r, it.o.c, 1.1), el = document.createElement('div');
    el.className = 'pvlabel';
    el.innerHTML = [it.key ? `🔑${it.key}` : '', it.gem ? `💎${it.gem}` : '', it.seed ? `🌱${it.seed}` : '', it.gh ? `👻${it.gh}` : ''].filter(Boolean).join(' ');
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    $('floaters').appendChild(el);
  }
}

function onTap(r, c) {
  const g = game; if (!canAct() || g.busy) return;
  const tile = g.board.g[r][c];
  if (!tile) { deselect(); return; }
  if (!g.board.selectable(tile)) { scene.shake(tile); sound.wrong(); vibrate(20); return; }
  if (!g.sel) { g.sel = tile; scene.setSelected(tile, true); sound.select(); showPreviewFor(tile); return; }
  if (g.sel === tile) { deselect(); return; }
  const path = g.board.findPath(g.sel, tile);
  if (!path) {
    if (g.sel.type !== tile.type) { scene.shake(tile); sound.wrong(); }
    else { sound.select(); if (g.board.terrain && g.board.findPath(tile, g.sel)) toast(t('arrowWrong'), 1800); }
    deselect(); g.sel = tile; scene.setSelected(tile, true); showPreviewFor(tile);
    return;
  }
  doMatch(g.sel, tile, path);
}

// Xử lý chung sau khi ô bị xoá (nối thường hoặc kỹ năng)
function afterRemove(ev, mid) {
  const g = game;
  if (ev.removed.length) {
    scene.removeTiles(ev.removed);
    if (g.goal.kind === 'collect') for (let i = 0; i + 1 < ev.removed.length; i += 2) for (const it of g.goal.items) if (it.type === ev.removed[i].type) it.got++;
    for (const x of ev.removed) if (x.bonus) gainBonus(x.bonus, mid);
  }
  if (ev.clocks) {
    g.time = Math.min(g.timeMax, g.time + 10 * ev.clocks); sound.clock();
    floater(t('clockBonus', { n: 10 * ev.clocks }), mid.x, mid.y - 40, 'time');
  }
  setTimeout(() => {
    if (ev.freed.length) { ev.freed.forEach(x => scene.freeCage(x)); sound.free(); }
    if (ev.cleansed.length) { ev.cleansed.forEach(x => scene.cleanse(x)); sound.cleanse(); }
  }, 180);
  if (ev.moved.length) setTimeout(() => scene.moveTiles(ev.moved), 230);
}
function afterChange() {
  const g = game;
  if (!goalDone()) snapRun();
  scene.setColorTarget(g.lab != null || g.board.terrain ? 1 : 0.15 + goalProgress() * 0.8);
  renderHud(); renderSkills();
  if (goalDone()) { g.busy = true; setTimeout(win, 520); return; }
  checkDeadlock();
}

function doMatch(a, b, path) {
  const g = game;
  clearPreview(); endGuide(true);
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
  const pre = g.score;
  const swept = g.board.terrain ? sweepPath(path, mid) || 0 : 0;
  if (ev.cracked.length) {
    for (const t2 of ev.cracked) scene.crack(t2);
    scene.setSelected(a, false); scene.setSelected(b, false);
    sound.crack(); g.score += 5 * g.combo;
  }
  if (ev.removed.length) g.score += 10 * Math.min(6, g.combo) + (g.combo >= 3 ? 5 * g.combo : 0);
  afterRemove(ev, mid);
  if (g.combo >= 2 && !goalDone()) floater(t('combo', { n: g.combo }), mid.x, mid.y, 'combo');
  g.energy += 8 + g.combo * 3;
  if (g.energy >= 100) grantEnergy();
  if (g.duel) duelScored(g.score - pre, swept, mid);
  afterChange();
}

function gainBonus(kind, mid) {
  const g = game;
  sound.free();
  if (kind === 'butterfly') { g.time = Math.min(g.timeMax + 30, g.time + 8); g.timeMax = Math.max(g.timeMax, g.time); }
  if (kind === 'crystal') { g.energy = 100; grantEnergy(); }
  if (kind === 'campfire') for (const x of g.board.tiles()) if (x.ice) { x.ice = 0; scene.crack(x); }
  if (kind === 'balloon') { for (const x of g.board.tiles()) if (x.grey) { x.grey = false; scene.cleanse(x); } sound.cleanse(); }
  if (kind === 'starfish') {
    let tries = 0;
    const help = () => {
      if (game !== g || g.over) return;
      if (g.busy || g.paused) { if (++tries < 12) setTimeout(help, 350); return; }
      const m = g.board.findMove(); if (!m) return;
      deselect(); fxPop('bc-sao-bien'); doMatch(m.a, m.b, m.path);
    };
    setTimeout(help, 650);
  }
  floater('✓', mid.x, mid.y - 70, 'time'); toast(t('got_' + kind));
}

function grantEnergy() {
  const g = game; g.energy = 0;
  const k = skillTarget(), quiet = goalDone();
  if (!k) { g.time = Math.min(g.timeMax, g.time + 5); if (!quiet) toast(t('clockBonus', { n: 5 })); return; }
  g.charges[k]++; if (!quiet) { toast(t('skillCharged', { skill: t('skShort_' + k) })); sound.free(); }
  renderSkills();
  const el = document.querySelector(`#skills [data-k="${k}"]`); if (el) { el.classList.add('charged'); setTimeout(() => el.classList.remove('charged'), 700); }
}

function checkDeadlock() {
  const g = game;
  if (g.board.findMove()) return;
  g.busy = true;
  setTimeout(() => { if (game !== g || g.over) return; toast(t('noMoves')); doShuffle(); g.busy = false; }, 600);
}
// Gợi ý biết giải thích: bàn địa hình chọn cặp có lợi nhất, kèm lý do ngắn
function bestHint() {
  const b = game.board;
  if (!b.terrain) return b.findMove();
  const ts = b.tiles().filter(t => b.selectable(t)); let best = null, bv = -1;
  for (const a of ts) for (const o of ts) {
    if (a === o || a.type !== o.type) continue;
    const p = b.findPath(a, o); if (!p) continue;
    const v = b.pathValue(b.pathCells(p)) + (p.some(q => q[2]) ? 0.5 : 0);
    if (v > bv) { bv = v; best = { a, b: o, path: p }; }
  }
  return best || b.findMove();
}
function hintReason(m) {
  const b = game.board, parts = [];
  if (b.terrain) {
    let gem = 0, seed = 0, key = 0, gh = 0, mir = 0;
    for (const [r, c] of b.pathCells(m.path)) {
      const k = b.groundAt(r, c) || ''; if (k === 'gem') gem++; else if (k === 'seed') seed++; else if (k === 'key') key++; else if (k.startsWith('mirror')) mir++;
      if (b.ghosts.some(x => x.r === r && x.c === c)) gh++;
    }
    if (key) parts.push(t('hint_key')); if (gem) parts.push(t('hint_gem', { n: gem })); if (seed) parts.push(t('hint_seed', { n: seed }));
    if (gh) parts.push(t('hint_ghost', { n: gh })); if (m.path.some(q => q[2])) parts.push(t('hint_portal')); if (mir) parts.push(t('hint_mirror'));
  }
  const near = (x, f) => DIRS4.some(([dr, dc]) => { const n = b.g[x.r + dr] && b.g[x.r + dr][x.c + dc]; return n && f(n); });
  if (near(m.a, n => n.cage) || near(m.b, n => n.cage)) parts.push(t('hint_cage'));
  if (near(m.a, n => n.grey) || near(m.b, n => n.grey)) parts.push(t('hint_grey'));
  if (m.a.clock || m.b.clock) parts.push(t('hint_clock'));
  return parts.length ? t('hintWhy', { why: parts.join(', ') }) : t('hint_plain');
}
const DIRS4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function doShuffle() {
  const { released } = game.board.shuffle(rand);
  scene.resetTypes(game.board); scene.syncFlags(game.board);
  if (released.length) toast(t('windFree'));
  scene.setHint([]); renderHud();
}

function skillSays(k) {
  const first = !save.tut['sk_' + k];
  if (first) { save.tut['sk_' + k] = 1; persist(); }
  if (k !== 'hint') toast(first ? `${t('skill_' + k)}: ${t('skillDesc_' + k)}` : t('skill_' + k));
}
// Phá cặp: chọn cặp có lợi nhất (gỡ lồng, ô xám, đồng hồ, thú cần gom, đường quét vật phẩm)
function smartPair() {
  const g = game, b = g.board;
  if (b.terrain) return bestHint();
  const near = (x, f) => DIRS4.some(([dr, dc]) => { const n = b.g[x.r + dr] && b.g[x.r + dr][x.c + dc]; return n && f(n); });
  const want = g.goal.kind === 'collect' ? new Set(g.goal.items.filter(i => i.got < i.need).map(i => i.type)) : new Set();
  const ts = b.tiles().filter(x => b.selectable(x)); let best = null, bv = -1;
  for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
    const p = ts[i], q = ts[j]; if (p.type !== q.type) continue;
    const path = b.findPath(p, q); if (!path) continue;
    let v = 0;
    for (const x of [p, q]) { if (near(x, n => n.cage)) v += 3; if (near(x, n => n.grey)) v += 1; if (x.clock) v += 2; if (x.bonus) v += 2; if (x.ice) v += 1; }
    if (want.has(p.type)) v += 2;
    if (v > bv) { bv = v; best = { a: p, b: q, path }; }
  }
  return best || b.findMove();
}
function useSkill(k) {
  const g = game; if (!canAct() || g.busy || g.charges[k] <= 0) return;
  skillSays(k);
  if (k === 'hint') {
    const m = bestHint(); if (!m) return;
    g.charges.hint--; scene.setHint([m.a, m.b]); sound.skill(); fxPop(CONFIG.skillArt.hint);
    if (g.board.terrain) scene.showPreview([{ path: m.path, rich: true }]);
    toast(hintReason(m), 3200);
  }
  if (k === 'hug') {
    const m = smartPair(); if (!m) { toast(t('noMoves')); return; }
    g.charges.hug--; deselect(); sound.skill(); fxPop(CONFIG.skillArt.hug);
    renderSkills();
    doMatch(m.a, m.b, m.path);
    return;
  }
  renderSkills(); renderHud();
}
// ---------- biến cố trong màn ----------
function eventCandidates() {
  const g = game;
  return shuffleInPlace(g.board.tiles().filter(x => g.board.selectable(x) && !x.ice && !x.bonus && !x.clock && x !== g.sel), rand);
}
function fireEvent(kind) {
  const g = game, reg = g.region, type = kind === 'bonus' ? reg.bonus : reg.hazard;
  const cand = eventCandidates();
  if (cand.length < 4) return;
  const art = { wind: 'bc-loc-xoay', rockfall: 'rock', blizzard: 'bc-bong-tuyet', butterfly: 'bc-buom', crystal: 'bc-pha-le', campfire: 'bc-lua-trai',
    wave: 'drop', sandstorm: 'bc-loc-xoay', starfish: 'bc-sao-bien', balloon: 'bc-khinh-khi-cau' }[type];
  if (kind === 'bonus') {
    const x = cand[0]; x.bonus = type; x.bonusUntil = g.elapsed + CONFIG.events.bonusLife; scene.setBonus(x, type);
  } else if (type === 'wind' || type === 'wave') {
    const list = cand.slice(0, 6), types = shuffleInPlace(list.map(x => x.type), rand);
    list.forEach((x, i) => { x.type = types[i]; });
    if (list.includes(g.sel)) deselect();
    scene.resetTypes(g.board, list); scene.setHint([]);
  } else if (type === 'rockfall') {
    rockOn(cand.slice(0, 2));
  } else if (type === 'sandstorm') {
    for (const x of cand.slice(0, 3)) { x.grey = true; scene.setGrey(x); }
  } else if (type === 'blizzard') {
    for (const x of cand.slice(0, 3)) { x.ice = 1; scene.setIce(x); }
    sound.crack();
  }
  sound.grey();
  renderHud();
  if (!save.tut['ev_' + type] && !g.duel) {
    save.tut['ev_' + type] = 1; persist();
    explainCard(art, t('evNew'), t('ev_' + type));
  } else eventBanner(art, t('ev_' + type));
  if (!g.board.findMove()) checkDeadlock();
}
function rockOn(list) {
  for (const x of list) { if (game.sel === x) deselect(); x.cage = true; x.rocky = true; scene.setCage(x, true); }
  game.cagesTotal = Math.max(game.cagesTotal, game.board.cagesLeft());
  sound.crack(); vibrate(25);
}
// Lần đầu gặp điều mới: dừng đồng hồ, giải thích rõ, chờ người chơi bấm "Hiểu rồi"
function explainCard(art, title, text) {
  const g = game; if (!g || g.over) return;
  g.paused = true; deselect();
  modal(`${img(art, 'bigimg pop')}<p class="sub">${esc(title)}</p><p class="explain" id="exTxt"></p><p class="sub paused">${esc(t('clockPaused'))}</p>
    <div class="btns"><button class="btn green" id="exOk" type="button" style="visibility:hidden">${esc(t('gotIt'))}</button></div>`, () => {
    typeText($('exTxt'), text, () => { const b = $('exOk'); if (b) b.style.visibility = 'visible'; });
    $('exOk').onclick = () => { closeModal(); g.paused = false; sound.select(); };
  });
  msgLog.unshift({ msg: text, at: Date.now() });
}
function bossAttack() {
  const g = game, b = g.def.boss;
  g.bossHit = 0.6;
  if (b.id === 'may') {
    const cand = g.board.tiles().filter(x => g.board.selectable(x) && x !== g.sel && !x.ice);
    if (cand.length > 2) {
      const x = cand[Math.floor(rand() * cand.length)]; x.grey = true; scene.setGrey(x); sound.grey();
      if (g.board.greyCount() >= b.max) { lose('grey'); return; }
    }
  } else if (b.id === 'qua') {
    if (g.relax) { renderHud(); return; }
    g.time = Math.max(1, g.time - b.steal); sound.grey(); vibrate(25);
    floater('-' + b.steal + 's', innerWidth / 2, $('hudTop').offsetHeight + 40, 'steal');
    if (!save.tut.bossAtk_qua) { save.tut.bossAtk_qua = 1; persist(); explainCard('trum-qua', t('bossNew'), t('boss_qua', { n: b.steal }) + ' ' + t('tut_bossqua')); }
    else eventBanner('trum-qua', t('boss_qua', { n: b.steal }));
  } else if (b.id === 'golem') {
    const cand = eventCandidates();
    if (cand.length > 4) {
      rockOn(cand.slice(0, 1));
      if (!save.tut.bossAtk_golem) { save.tut.bossAtk_golem = 1; persist(); explainCard('trum-golem', t('bossNew'), t('boss_golem') + ' ' + t('tut_bossgolem')); }
      else eventBanner('trum-golem', t('boss_golem'));
    }
  }
  renderHud();
  const card = document.querySelector('.bosscard'); if (card) { card.classList.remove('hit'); void card.offsetWidth; card.classList.add('hit'); }
  if (!g.board.findMove()) checkDeadlock();
}

let lastWall = performance.now();
function onFrame() {
  const now = performance.now(), dt = Math.min(0.25, (now - lastWall) / 1000); lastWall = now;
  const g = game;
  if (!g || g.over || g.paused || g.tutorial || screen !== 'scrGame') return;
  g.elapsed += dt; save.playSec = (save.playSec || 0) + dt;
  if (g.frozen > 0) { g.frozen = Math.max(0, g.frozen - dt); if (!g.frozen) renderHud(); }
  else if (!g.relax) g.time -= dt;
  if (g.duel && !g.busy) {
    const d = g.duel; d.left -= dt;
    if (d.left <= 0) { deselect(); toast(t('duelTimeUp', { name: d.names[d.turn] }), 2200); duelNext(); }
    if (((d.left * 4) | 0) !== d._hud) { d._hud = (d.left * 4) | 0; renderHud(); }
  }
  if (g.def.boss) {
    g.greyTimer += dt;
    if (g.greyTimer >= g.def.boss.every) { g.greyTimer = 0; bossAttack(); if (g.over) return; }
  }
  if (g.events && !g.busy) {
    g.evTimer += dt;
    if (g.evTimer >= (g.evCount ? CONFIG.events.every : CONFIG.events.first)) { g.evTimer = 0; g.evCount++; fireEvent(g.evCount % 2 ? 'bonus' : 'hazard'); }
  }
  for (const x of g.board.tiles()) if (x.bonus && x.bonusUntil < g.elapsed) { x.bonus = null; scene.clearBonus(x); }
  if (g.board.terrain && g.board.ghosts.length) {
    g.ghostTimer += dt;
    if (g.ghostTimer >= 1.6 / (g.def.ghostSpeed || 1)) { g.ghostTimer = 0; g.board.moveGhosts(rand); scene.syncGround(g.board); if (g.sel) showPreviewFor(g.sel); }
  }
  if (g.time <= 0) { g.time = 0; lose('time'); return; }
  if (((g.time * 4) | 0) !== g._lastHud) { g._lastHud = (g.time * 4) | 0; renderHud(); }
}

function starsFor(g) { if (g.relax) return 1; const f = g.time / g.timeMax; return f >= 0.45 ? 3 : f >= 0.2 ? 2 : 1; }

function win() {
  const g = game; if (g.over) return;
  clearRun();
  g.over = true; deselect();
  const bonus = g.relax ? 0 : Math.ceil(g.time) * 5; g.score += bonus;
  const stars = starsFor(g);
  if (g.lab != null) { winLab(g, stars); return; }
  if (g.endless) { endlessWin(g); return; }
  if (g.duel) { duelEnd(g); return; }
  if (g.custom) { customWin(g, stars); return; }
  let first = false, coins = 0, unlock = null;
  if (g.daily) {
    const k = dayKey(); first = !(save.daily[k] > 0);
    save.daily[k] = Math.max(save.daily[k] || 0, stars);
    coins = first ? CONFIG.coins.daily : stars * 2;
  } else {
    first = !(save.stars[g.li] > 0);
    unlock = first && g.def.unlock ? g.def.unlock : null;
    save.stars[g.li] = Math.max(save.stars[g.li] || 0, stars);
    save.best[g.li] = Math.max(save.best[g.li] || 0, g.score);
    coins = stars * CONFIG.coins.perStar + (first ? CONFIG.coins.firstClear : 0);
  }
  addCoins(coins);
  scene.setColorTarget(1); scene.celebrate(g.rescueIdx, k => sound.firework(k)); sound.win(); vibrate(40);
  renderHud();
  const chest = !g.daily && first && g.def.boss;
  const chap = g.daily ? null : chapterOf(g.li);
  const last = !g.daily && g.li === CHAPTERS[0].to;
  const chapEnd = !g.daily && chap && chap.id > 1 && g.li === chap.to;
  const hasNext = !g.daily && chap && g.li < chap.to && levelOpen(g.li + 1);
  const story = g.daily || g.li > CHAPTERS[0].to ? '' : (ANIMAL_STORY[getLang()][g.def.rescue] || '');
  setTimeout(() => {
    const unlockHtml = unlock ? `<div class="unlock">${img(CONFIG.skillArt[unlock], 'uimg')}<div><b>${esc(t('skillUnlocked', { skill: t('skill_' + unlock) }))}</b><span>${esc(t('skillDesc_' + unlock))}</span></div></div>` : '';
    const regionHtml = last && first ? `<p><b>${esc(t('regionDone'))}</b></p><p class="sub">${esc(t('regionDoneSub'))}</p>${chapOpen(CHAPTERS[1]) ? `<p class="sub">${esc(t('chap2Hint'))}</p>` : ''}` : chapEnd && first ? `<p><b>${esc(t('chap' + chap.id + 'Done'))}</b></p>` : '';
    const newChap = !g.daily && first ? CHAPTERS.find(c => c.unlockAfter === g.li + 1) : null;
    const chapUnlockHtml = newChap ? `<p class="unlockchap">${img(newChap.badge, 'ico')}<b>${esc(t('chapUnlocked', { n: newChap.id, name: nm(newChap.name) }))}</b></p>` : '';
    const bossHtml = g.def.boss ? `<p class="bossbeat">${img('trum-' + g.def.boss.id + '-thua')}<b>${esc(t('bossBeat', { name: nm(BOSSES[g.def.boss.id]) }))}</b></p>` : '';
    const title = g.daily ? t('dailyWin') : g.li > CHAPTERS[0].to ? t('chapWin', { n: g.li + 1 }) : t('rescueTitle', { name: animalName(g.rescueIdx) });
    modal(`<div class="starrow">${[0, 1, 2].map(k => ICON.star(GOLD).replace('<svg', `<svg class="${k < stars ? 'on' : 'off'}" style="animation-delay:${0.25 + k * 0.28}s"`)).join('')}</div>
      <div class="hero"><i class="rays"></i>${face(g.rescueIdx, 'face bigface')}</div>
      <h3>${esc(title)}</h3>
      ${bossHtml}
      ${story ? `<p>${esc(story)}</p>` : ''}
      <p class="sub">${t('score')}: <b>${g.score.toLocaleString()}</b>${g.daily ? '' : ` · ${t('best')}: ${(save.best[g.li] || 0).toLocaleString()}`}</p>
      <p class="coinline">${coinIco()}<b>${esc(t('coinsGot', { n: coins }))}</b></p>
      ${unlockHtml}${regionHtml}${chapUnlockHtml}${backupNudge(first)}
      <div class="btns">
        ${chest ? `<button class="btn" id="mChest" type="button">${img('ruong-dong', 'ico')}${esc(t('openChest'))}</button>` : ''}
        ${!hasNext || chest ? '' : `<button class="btn green" id="mNext" type="button">${t('next')}</button>`}
        <button class="btn cream" id="mZoo" type="button">${t('zoo')}</button>
        <button class="btn cream" id="mMap" type="button">${t('toMap')}</button>
      </div>`, () => {
      [0, 1, 2].forEach(k => k < stars && setTimeout(() => sound.star(k), 420 + k * 280));
      paperRain(scene.quality === 'low' ? 24 : 48);
      if ($('mNext')) $('mNext').onclick = () => startLevel(g.li + 1);
      if ($('mChest')) $('mChest').onclick = () => showMemory(g);
      $('mZoo').onclick = showZoo; $('mMap').onclick = showMap;
    });
  }, 1400);
}

function lose(reason) {
  const g = game; if (g.over) return;
  clearRun();
  g.over = true; deselect(); sound.lose(); vibrate([30, 40, 30]);
  renderHud();
  if (g.endless) { endlessLose(g, reason); return; }
  if (g.duel) { duelEnd(g); return; }
  setTimeout(() => modal(`${face(g.rescueIdx, 'face bigface')}
    <h3>${esc(reason === 'grey' ? t('loseGrey') : t('loseTime'))}</h3><p class="sub">${esc(t('loseSub'))}</p>
    <div class="btns"><button class="btn green" id="mRetry" type="button">${t('retry')}</button>
    <button class="btn cream" id="mMap" type="button">${t('toMap')}</button></div>`, () => {
    $('mRetry').onclick = () => startGame(g.start); $('mMap').onclick = showMap;
  }), 600);
}

function pauseGame() {
  const g = game; if (!g || g.over || g.paused) return;
  snapRun();
  g.paused = true; sound.select();
  modal(`<h3>${t('pause')}</h3><p class="sub">${g.duel ? esc(t('duel')) : g.custom ? esc(g.custom.name || t('custom')) : g.endless ? esc(t('endlessStage', { n: g.endless.stage })) : g.lab != null ? esc(t('lab')) + ' ' + (g.lab + 1) : g.daily ? esc(t('daily')) : `${t('level')} ${g.li + 1}`} · ${t('score')} ${g.score} · ${fmt(g.time)}</p>
    ${msgLog.length ? `<details class="mlog"><summary>${esc(t('msgLog'))} (${msgLog.length})</summary>${msgLog.map(m => `<p>${esc(m.msg)}</p>`).join('')}</details>` : ''}
    <div class="btns"><button class="btn green" id="mResume" type="button">${t('resume')}</button>
    <button class="btn cream" id="mRestart" type="button">${t('restart')}</button>
    <button class="btn cream" id="mSet" type="button">${t('settings')}</button>
    <button class="btn cream" id="mBook" type="button">${esc(t('rulebook'))}</button>
    <button class="btn cream" id="mMap" type="button">${t('toMap')}</button></div>`, () => {
    $('mBook').onclick = () => showRulebook(() => { g.paused = false; pauseGame(); });
    $('mResume').onclick = () => { closeModal(); g.paused = false; };
    $('mRestart').onclick = () => startGame(g.start);
    $('mSet').onclick = () => showSettings(() => { g.paused = false; pauseGame(); g.paused = true; });
    $('mMap').onclick = showMap;
  });
}

// ---------- game nhỏ Lật thẻ → rương báu ----------
function showMemory(g) {
  const pool = shuffleInPlace([...Array(CONFIG.animals.length).keys()], rand).slice(0, 6);
  const cards = shuffleInPlace([...pool, ...pool], rand);
  let open = [], found = 0, moves = 0, lock = false;
  modal(`<h3>${esc(t('memoryTitle'))}</h3><p class="sub">${esc(t('memorySub'))}</p>
    <div class="mem" id="mem">${cards.map((a, i) => `<button class="mcard" data-i="${i}" type="button" aria-label="?"><span class="back">${img('the-up')}</span><span class="front">${face(a)}</span></button>`).join('')}</div>
    <p class="sub" id="memMoves">${esc(t('memoryMoves', { n: 0 }))}</p>`, root => {
    root.querySelectorAll('.mcard').forEach(b => b.onclick = () => {
      if (lock || b.classList.contains('up')) return;
      b.classList.add('up'); sound.select(); open.push(b);
      if (open.length < 2) return;
      moves++; $('memMoves').textContent = t('memoryMoves', { n: moves });
      const [x, y] = open; open = [];
      if (cards[x.dataset.i] === cards[y.dataset.i]) {
        found++; sound.match(found); x.classList.add('ok'); y.classList.add('ok');
        if (found === pool.length) setTimeout(() => openChest(g), 500);
      } else {
        lock = true; sound.wrong();
        setTimeout(() => { x.classList.remove('up'); y.classList.remove('up'); lock = false; }, 750);
      }
    });
  });
}
function openChest(g) {
  const n = CONFIG.coins.chest; addCoins(n); sound.win(); paperRain(30);
  const last = !(g.li < chapterOf(g.li).to && levelOpen(g.li + 1));
  modal(`${img('ruong-mo', 'bigimg pop')}<h3>${esc(t('chestTitle'))}</h3><p class="coinline">${coinIco()}<b>${esc(t('coinsGot', { n }))}</b></p>
    <div class="btns">${last ? '' : `<button class="btn green" id="mNext" type="button">${t('next')}</button>`}
    <button class="btn cream" id="mZoo" type="button">${t('zoo')}</button>
    <button class="btn cream" id="mMap" type="button">${t('toMap')}</button></div>`, () => {
    if ($('mNext')) $('mNext').onclick = () => startLevel(g.li + 1);
    $('mZoo').onclick = showZoo; $('mMap').onclick = showMap;
  });
}

// ---------- Vườn Thú tranh vẽ ----------
// Toạ độ theo tỉ lệ tranh bg-zoo (841×1870): bãi cỏ hình bầu dục giữa hàng rào
const ZOO = { iw: 841, ih: 1870, posY: 0.55, cx: 0.5, cy: 0.548, rx: 0.39, ry: 0.088 };
let zoo = null;
function inYard(x, y) { const dx = (x - ZOO.cx) / ZOO.rx, dy = (y - ZOO.cy) / ZOO.ry; return dx * dx + dy * dy <= 1; }
function yardPoint() {
  for (let k = 0; k < 40; k++) { const x = ZOO.cx + (Math.random() * 2 - 1) * ZOO.rx, y = ZOO.cy + (Math.random() * 2 - 1) * ZOO.ry; if (inYard(x, y)) return [x, y]; }
  return [ZOO.cx, ZOO.cy];
}
function layoutZoo() {
  const W = innerWidth, H = innerHeight, s = Math.max(W / ZOO.iw, H / ZOO.ih), w = ZOO.iw * s, h = ZOO.ih * s;
  const el = $('zooWorld');
  Object.assign(el.style, { width: w + 'px', height: h + 'px', left: (W - w) / 2 + 'px', top: (H - h) * ZOO.posY + 'px' });
}
function showZoo() {
  closeModal(); show('scrZoo');
  game = null;
  scene.setMode('menu');
  bgEl.classList.add('off');
  layoutZoo();
  const list = rescued();
  const world = $('zooWorld');
  const decoHtml = CONFIG.deco.filter(d => save.deco[d.id]).map(d => `<img class="deco" src="${UI(d.id)}" alt="${esc(nm(d))}" style="left:${d.x * 100}%;top:${d.y * 100}%;width:${d.w * 100}%;z-index:${Math.round(d.y * 1000)}">`).join('');
  world.innerHTML = decoHtml + list.map((a, i) => `<button class="za" data-a="${a}" type="button" aria-label="${esc(animalName(a))}"><i class="sh"></i>${face(a)}</button>`).join('');
  const els = [...world.querySelectorAll('.za')];
  zoo = { animals: els.map(el => { const [x, y] = yardPoint(); return { el, x, y, tx: x, ty: y, wait: Math.random() * 2, a: +el.dataset.a }; }), last: performance.now(), raf: 0 };
  els.forEach(el => el.onclick = e => { sound.boing(); floater(animalName(+el.dataset.a), e.clientX, e.clientY - 60); jump(el); });
  renderZooPanel();
  const tick = now => {
    if (!zoo || screen !== 'scrZoo') return;
    const dt = Math.min(0.1, (now - zoo.last) / 1000); zoo.last = now;
    for (const z of zoo.animals) {
      const dx = z.tx - z.x, dy = z.ty - z.y, d = Math.hypot(dx / ZOO.rx, dy / ZOO.ry);
      if (d < 0.02) { z.wait -= dt; z.el.classList.remove('walk'); if (z.wait <= 0) { [z.tx, z.ty] = yardPoint(); z.wait = 1 + Math.random() * 3; } }
      else {
        const sp = 0.22 * dt; z.x += dx / d * sp; z.y += dy / d * sp;
        z.el.classList.add('walk'); z.el.classList.toggle('flip', dx < 0);
      }
      const depth = (z.y - (ZOO.cy - ZOO.ry)) / (2 * ZOO.ry);
      z.el.style.left = (z.x * 100).toFixed(2) + '%'; z.el.style.top = (z.y * 100).toFixed(2) + '%';
      z.el.style.width = ((0.09 + 0.05 * depth) * 100).toFixed(2) + '%'; z.el.style.zIndex = Math.round(z.y * 1000);
    }
    zoo.raf = requestAnimationFrame(tick);
  };
  zoo.raf = requestAnimationFrame(tick);
}
function stopZoo() { if (zoo) { cancelAnimationFrame(zoo.raf); zoo = null; } bgEl.classList.remove('off'); }
function jump(el) { el.classList.remove('jump'); void el.offsetWidth; el.classList.add('jump'); }
function renderZooPanel() {
  const list = rescued(), today = dayKey();
  $('zooCount').textContent = t('zooCount', { a: list.length, b: CONFIG.animals.length });
  $('zooHint').textContent = list.length ? t('zooHintNew') : t('zooEmpty');
  $('zooStats').innerHTML = `<span>${coinIco()}${save.coins || 0}</span><span>${heartIco()}${save.hearts || 0}</span>${save.streak ? `<span>${esc(t('feedStreak', { n: save.streak }))}</span>` : ''}`;
  $('bFeed').disabled = save.fed === today || !list.length;
}
function feedAnimals() {
  const list = rescued(), today = dayKey();
  if (!list.length) { toast(t('zooEmpty')); return; }
  if (save.fed === today) { toast(t('fedToday')); return; }
  save.streak = save.fed === yesterday() ? (save.streak || 0) + 1 : 1;
  save.fed = today; save.hearts = (save.hearts || 0) + list.length; persist();
  sound.free();
  if (zoo) zoo.animals.forEach((z, i) => setTimeout(() => {
    jump(z.el);
    const r = z.el.getBoundingClientRect(), h = document.createElement('img');
    h.src = UI('tim'); h.className = 'heartfly'; h.style.left = (r.left + r.width / 2) + 'px'; h.style.top = r.top + 'px';
    $('floaters').appendChild(h); setTimeout(() => h.remove(), 1200);
  }, i * 90));
  toast(t('feedDone', { n: list.length }), 2200);
  renderZooPanel();
}
function showShop() {
  sound.select();
  const html = CONFIG.deco.map(d => {
    const own = save.deco[d.id];
    return `<div class="shopitem ${own ? 'own' : ''}">${img(d.id)}<b>${esc(nm(d))}</b>
      <button class="btn ${own ? 'cream' : 'green'} small" data-id="${d.id}" type="button" ${own ? 'disabled' : ''}>${own ? esc(t('owned')) : `${coinIco()}${d.price}`}</button></div>`;
  }).join('');
  modal(`<h3>${esc(t('shopTitle'))}</h3><p class="coinline">${coinIco()}<b>${save.coins || 0}</b></p><div class="shop">${html}</div>
    <div class="btns"><button class="btn cream" id="mClose" type="button">${t('back')}</button></div>`, root => {
    root.querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
      const d = CONFIG.deco.find(x => x.id === b.dataset.id);
      if ((save.coins || 0) < d.price) { sound.wrong(); toast(t('notEnough')); return; }
      save.coins -= d.price; save.deco[d.id] = true; persist(); sound.win();
      toast(t('bought', { name: nm(d) }), 2000);
      showZoo(); showShop();
    });
    $('mClose').onclick = () => { closeModal(); renderZooPanel(); };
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
    <div class="setrow">${esc(t('textSpeed'))}${seg('sTxt', [['slow', t('ts_slow')], ['mid', t('ts_mid')], ['fast', t('ts_fast')]], save.textSpeed || 'mid')}</div>
    <div class="setrow">${t('vibrate')}${onOff('sVib', save.vib)}</div>
    <div class="setrow"><span>${t('relax')}<small class="sub" style="display:block;font-weight:600">${t('relaxSub')}</small></span>${onOff('sRelax', !!save.relax)}</div>
    <div class="setrow">${t('quality')}${seg('sQ', [['auto', t('qAuto')], ['low', t('qLow')], ['high', t('qHigh')]], save.quality)}</div>
    <div class="btns">
      <button class="btn cream" id="sBackup" type="button">💾 ${esc(t('backupTitle'))}</button>
      <button class="btn cream" id="sRestore" type="button">${esc(t('restoreTitle'))}</button>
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
    bindSeg('sTxt', v => { save.textSpeed = v; persist(); toast(t('textSpeedDemo')); });
    bindSeg('sVib', v => { save.vib = v; persist(); });
    bindSeg('sRelax', v => { save.relax = v; persist(); if (game) { game.relax = v && !game.daily; renderHud(); } });
    bindSeg('sQ', v => { save.quality = v; persist(); scene.setQuality(resolveQuality()); });
    $('sBackup').onclick = () => showBackup(() => showSettings(onClose));
    $('sRestore').onclick = () => showRestore(() => showSettings(onClose));
    $('sStory').onclick = () => { closeModal(); showStory(() => (game ? (game.paused = false, show('scrGame')) : showTitle())); };
    $('sReset').onclick = () => modal(`<h3>${t('resetProgress')}</h3><p>${t('resetConfirm')}</p><div class="btns">
        <button class="btn cream danger" id="rYes" type="button">${t('resetYes')}</button>
        <button class="btn green" id="rNo" type="button">${t('cancel')}</button></div>`, () => {
      $('rYes').onclick = () => {
        Object.assign(save, { stars: [], best: [], tut: {}, story: false, coins: 0, hearts: 0, deco: {}, fed: '', streak: 0, daily: {}, chestDay: '', strayDay: '', seenRegion: {}, lab: {}, seenChap: {}, endless: { best: 0, bestScore: 0 }, chap: 1, custom: [], duelWins: [0, 0] });
        persist(); toast(t('resetDone')); showTitle();
      };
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
  });
  $('bPlay').onclick = () => { sound.select(); if (!save.story) showStory(showMap); else showMap(); };
  $('bZoo').onclick = () => { sound.select(); showZoo(); };
  $('bSettings').onclick = () => { sound.select(); showSettings(); };
  $('bWho').onclick = () => { sound.select(); showProfiles(false); };
  $('bInstall').onclick = () => { sound.select(); showInstall(); };
  $('bMapBack').onclick = () => { sound.select(); showTitle(); };
  $('bZooBack').onclick = () => { sound.select(); showTitle(); };
  $('bFeed').onclick = feedAnimals;
  $('bShop').onclick = showShop;
  $('bPause').onclick = pauseGame;
  $('toast').onclick = endToast;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { sound.suspend(); if (game && !game.over) { snapRun(); pauseGame(); } persist(); }
    else sound.resume();
  });
  addEventListener('pagehide', () => { if (game && !game.over) snapRun(); persist(); });
  setInterval(() => { if (game && !game.over && !game.paused && screen === 'scrGame') snapRun(); }, 4000);
  addEventListener('resize', () => { if (screen === 'scrGame') scene.setInsets($('hudTop').offsetHeight + 6, $('hudBottom').offsetHeight + 8); if (screen === 'scrMap') showMap(); if (screen === 'scrZoo') layoutZoo(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && screen === 'scrGame') { if (game && game.paused) { closeModal(); game.paused = false; } else pauseGame(); } });
  // Bầu trời CSS khử màu theo thế giới
  let lastSat = -1;
  setInterval(() => { if (!scene) return; const s = 0.15 + scene.color * 0.85; if (Math.abs(s - lastSat) > 0.01) { lastSat = s; $('sky').style.filter = `saturate(${s.toFixed(2)}) brightness(${(0.92 + scene.color * 0.08).toFixed(2)})`; } }, 120);
}

// ---------- cầu nối với vỏ app Android ----------
// Vỏ APK gọi các hàm này khi app bị đưa xuống nền, quay lại, hoặc bấm nút Back.
window.__appPause = () => { sound.suspend(); if (game && !game.over && screen === 'scrGame') { snapRun(); pauseGame(); } persist(); };
window.__appResume = () => { sound.resume(); };
window.__appBack = () => {
  if (!$('fatal').hidden) return false;
  if (!$('modal').hidden) {
    if (game && game.paused && !game.over) { closeModal(); game.paused = false; return true; }
    if (game && game.over) { showMap(); return true; }
    closeModal(); if (screen === 'scrZoo') renderZooPanel(); return true;
  }
  if (screen === 'scrGame') { pauseGame(); return true; }
  if (screen === 'scrMap' || screen === 'scrZoo' || screen === 'scrStory') { showTitle(); return true; }
  return false; // đang ở màn chào → cho app thoát
};

// ---------- công cụ kiểm thử tự động (chỉ khi mở với #test) ----------
if (isTest) {
  window.__nt = { scene: () => scene,
    game: () => game,
    lab: i => startLab(i), chap: c => { save.chap = c; showMap(); }, guide: () => game && game.guide, cellXY: (r, c) => scene.project(r, c),
    state: () => game && { li: game.li, over: game.over, left: game.board.clearableLeft(), score: game.score, time: game.time, goal: game.goal.kind, screen, daily: game.daily },
    step() {
      if (!game || game.over || game.busy) return false;
      if (game.tutorial) { $('bTutOk').click(); return true; }
      const m = game.board.findMove(); if (!m) return false;
      const ca = scene.project(m.a.r, m.a.c), cb = scene.project(m.b.r, m.b.c);
      return { a: ca, b: cb };
    },
    start: li => startLevel(li), settings: () => showSettings(), daily: () => startDaily(), endless: st => startEndless({ ...newRun(), stage: st || 1, seed: 5 }), backup: () => makeBackup(), restoreCode: c => readBackup(c), duel: s => startDuel(s || 's'), maker: m => showMaker(m), makerCode: m => makerCode(makerFix({ ...makerDefault(), ...m })), makerRead: c => makerRead(c), custom: m => startCustom(makerFix({ ...makerDefault(), ...m })), modes: () => showModes(), map: () => showMap(), zoo: () => showZoo(), save: () => save,
    event: kind => fireEvent(kind), boss: () => bossAttack(), skill: k => { game.charges[k] = 3; useSkill(k); }, tap: (r, c) => onTap(r, c),
    unlockAll: () => { LEVELS.forEach((_, i) => { save.stars[i] = save.stars[i] || 1; }); persist(); },
    give: n => addCoins(n), memory: () => showMemory({ li: 4 }),
  };
}

boot();
