// Lưu trữ bền: ghi song song localStorage + IndexedDB, đọc lại để kiểm tra, giữ 3 bản dự phòng mỗi hồ sơ.
// Safari/iPhone có thể xoá localStorage của trang web; IndexedDB là bản thứ hai để tự phục hồi.
const META = 'noithu3d-profiles';
const LEGACY = 'noithu3d-save-v1';
export const saveKey = id => (id === 'p1' ? LEGACY : 'noithu3d-save-' + id);
export const runKey = id => 'noithu3d-run-' + id;
const bakKey = (id, i) => `noithu3d-bak-${id}-${i}`;

export const status = { ls: true, idb: false, persisted: false };
let db = null;
const mem = {};

function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { status.ls = false; return null; } }
function lsSet(k, v) {
  try { localStorage.setItem(k, v); if (localStorage.getItem(k) !== v) throw new Error('verify'); return true; } catch (e) { status.ls = false; return false; }
}
function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* bỏ qua */ } }
function lsKeys() { const out = []; try { for (let i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); } catch (e) { /* bỏ qua */ } return out; }

function openDB() {
  return new Promise(res => {
    let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    try {
      const r = indexedDB.open('noithu3d', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { db = r.result; status.idb = true; fin(db); };
      r.onerror = () => fin(null);
      r.onblocked = () => fin(null);
    } catch (e) { fin(null); }
    setTimeout(() => fin(null), 2000);
  });
}
function idbSet(k, v) { if (!db) return; try { db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) { status.idb = false; } }
function idbDel(k) { if (!db) return; try { db.transaction('kv', 'readwrite').objectStore('kv').delete(k); } catch (e) { /* bỏ qua */ } }
function idbAll() {
  return new Promise(res => {
    const out = {}; if (!db) { res(out); return; }
    try {
      const rq = db.transaction('kv').objectStore('kv').openCursor();
      rq.onsuccess = () => { const c = rq.result; if (c) { out[c.key] = c.value; c.continue(); } else res(out); };
      rq.onerror = () => res(out);
    } catch (e) { res(out); }
  });
}
const stamp = s => { try { const o = JSON.parse(s); return (o && (o.savedAt || o.at)) || 0; } catch (e) { return -1; } };

export async function init() {
  await openDB();
  const all = await idbAll();
  for (const [k, v] of Object.entries(all)) {
    if (typeof k !== 'string' || !k.startsWith('noithu3d')) continue;
    mem[k] = v;
    const cur = lsGet(k);
    // localStorage bị xoá hoặc cũ hơn → lấy lại từ IndexedDB
    // Bản trong localStorage không có dấu thời gian = bản của phiên bản cũ (chưa từng ghi IndexedDB) → giữ nguyên
    const sc = cur == null ? null : stamp(cur);
    if (cur == null || sc === -1 || (sc > 0 && stamp(v) > sc)) lsSet(k, v);
    else if (cur !== v) { mem[k] = cur; idbSet(k, cur); }
  }
  for (const k of lsKeys()) if (k && k.startsWith('noithu3d') && !(k in all)) { const v = lsGet(k); mem[k] = v; idbSet(k, v); }
  try { if (navigator.storage && navigator.storage.persist) status.persisted = await navigator.storage.persist(); } catch (e) { /* bỏ qua */ }
}

export function get(k) { const v = lsGet(k); return v != null ? v : (mem[k] ?? null); }
/** Ghi; trả về true nếu ít nhất một nơi lưu được. */
export function set(k, v) { mem[k] = v; const ok = lsSet(k, v); idbSet(k, v); return ok || status.idb; }
export function del(k) { delete mem[k]; lsDel(k); idbDel(k); }

// ---------- hồ sơ người chơi ----------
export function meta() {
  let m = null; try { m = JSON.parse(get(META) || 'null'); } catch (e) { m = null; }
  if (!m || !Array.isArray(m.list) || !m.list.length) {
    m = { v: 1, active: 'p1', list: [{ id: 'p1', name: '', ava: 0, color: 0, created: Date.now() }] };
    set(META, JSON.stringify(m));
  }
  if (!m.list.some(p => p.id === m.active)) m.active = m.list[0].id;
  return m;
}
export function saveMeta(m) { m.savedAt = Date.now(); set(META, JSON.stringify(m)); }
export function newId(m) { let n = 2; while (m.list.some(p => p.id === 'p' + n)) n++; return 'p' + n; }

/** Đọc bản lưu của hồ sơ; hỏng thì thử lần lượt 3 bản dự phòng. */
export function readSave(id) {
  const ok = s => { try { const o = JSON.parse(s); return o && Array.isArray(o.stars) ? o : null; } catch (e) { return null; } };
  const main = get(saveKey(id));
  let o = main != null ? ok(main) : null;
  let recovered = false;
  if (!o) for (let i = 0; i < 3 && !o; i++) { const b = get(bakKey(id, i)); if (b) { o = ok(b); if (o) recovered = main != null; } }
  return { data: o, recovered };
}
let lastBak = {};
export function writeSave(id, json) {
  const ok = set(saveKey(id), json);
  const now = Date.now();
  if (!lastBak[id] || now - lastBak[id] > 10 * 60e3) {
    lastBak[id] = now;
    const b1 = get(bakKey(id, 1)), b0 = get(bakKey(id, 0));
    if (b1) set(bakKey(id, 2), b1);
    if (b0) set(bakKey(id, 1), b0);
    set(bakKey(id, 0), json);
  }
  return ok;
}
export function removeProfile(id) { del(saveKey(id)); del(runKey(id)); for (let i = 0; i < 3; i++) del(bakKey(id, i)); }
