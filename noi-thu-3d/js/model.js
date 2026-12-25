// Luật chơi thuần (không phụ thuộc 3D) — dùng chung cho game, bộ tự giải và bài kiểm tra.
// Lưới (R+2)x(C+2): hàng/cột 0 và R+1/C+1 là mép trống để đường nối vòng ra ngoài.

export const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function makeRng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function shuffleInPlace(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class Board {
  constructor(R, C) {
    this.R = R; this.C = C;
    this.g = Array.from({ length: R + 2 }, () => Array(C + 2).fill(null));
    this.nextId = 1;
    this.gravity = 'none';
  }

  clone() {
    const b = new Board(this.R, this.C);
    b.gravity = this.gravity; b.nextId = this.nextId;
    for (let r = 1; r <= this.R; r++) for (let c = 1; c <= this.C; c++) {
      const t = this.g[r][c];
      if (t) b.g[r][c] = { ...t };
    }
    return b;
  }

  place(r, c, props) {
    const t = { id: this.nextId++, type: -1, r, c, ice: 0, cage: false, stone: false, clock: false, grey: false, bonus: null, rocky: false, ...props };
    this.g[r][c] = t;
    return t;
  }

  tiles() {
    const out = [];
    for (let r = 1; r <= this.R; r++) for (let c = 1; c <= this.C; c++) if (this.g[r][c]) out.push(this.g[r][c]);
    return out;
  }

  byId(id) { return this.tiles().find(t => t.id === id) || null; }

  selectable(t) { return !!t && !t.stone && !t.cage && !t.grey; }

  /** Đường nối gấp khúc tối đa 2 lần. Trả về danh sách điểm gấp [[r,c],...] hoặc null. */
  findPath(a, b) {
    if (!a || !b || a === b || a.type !== b.type) return null;
    const H = this.R + 2, W = this.C + 2, g = this.g;
    const seen = new Set([a.r * W + a.c]);
    let frontier = [{ r: a.r, c: a.c, path: [[a.r, a.c]] }];
    for (let turns = 0; turns < 3; turns++) {
      const next = [];
      for (const s of frontier) for (const [dr, dc] of DIRS) {
        let r = s.r + dr, c = s.c + dc;
        while (r >= 0 && r < H && c >= 0 && c < W) {
          if (r === b.r && c === b.c) return [...s.path, [r, c]];
          if (g[r][c]) break;
          const k = r * W + c;
          if (!seen.has(k)) { seen.add(k); next.push({ r, c, path: [...s.path, [r, c]] }); }
          r += dr; c += dc;
        }
      }
      frontier = next;
    }
    return null;
  }

  /** Tìm một cặp nối được. rand có thì chọn ngẫu nhiên (cho bộ tự giải). */
  findMove(rand) {
    const groups = new Map();
    for (const t of this.tiles()) if (this.selectable(t)) {
      if (!groups.has(t.type)) groups.set(t.type, []);
      groups.get(t.type).push(t);
    }
    const keys = [...groups.keys()];
    if (rand) shuffleInPlace(keys, rand);
    for (const k of keys) {
      const list = groups.get(k);
      if (list.length < 2) continue;
      const pairs = [];
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) pairs.push([list[i], list[j]]);
      if (rand) shuffleInPlace(pairs, rand);
      for (const [a, b] of pairs) {
        const path = this.findPath(a, b);
        if (path) return { a, b, path };
      }
    }
    return null;
  }

  /** Nối a-b (đã kiểm tra đường). Trả về các sự kiện để phần hiển thị diễn lại. */
  apply(a, b) {
    const ev = { removed: [], cracked: [], freed: [], cleansed: [], moved: [], clocks: 0 };
    if (a.ice || b.ice) {
      for (const t of [a, b]) if (t.ice) { t.ice--; ev.cracked.push(t); }
      return ev;
    }
    for (const t of [a, b]) {
      this.g[t.r][t.c] = null;
      ev.removed.push(t);
      if (t.clock) ev.clocks++;
    }
    for (const t of ev.removed) for (const [dr, dc] of DIRS) {
      const n = this.g[t.r + dr] && this.g[t.r + dr][t.c + dc];
      if (!n) continue;
      if (n.cage) { n.cage = false; n.rocky = false; ev.freed.push(n); }
      if (n.grey) { n.grey = false; ev.cleansed.push(n); }
    }
    ev.moved = this.applyGravity();
    return ev;
  }

  /** Xoá một nhóm ô bất kỳ (kỹ năng Cầu vồng). Trả về sự kiện giống apply(). */
  removeSet(list) {
    const ev = { removed: [], cracked: [], freed: [], cleansed: [], moved: [], clocks: 0 };
    for (const t of list) {
      if (this.g[t.r][t.c] !== t) continue;
      this.g[t.r][t.c] = null; ev.removed.push(t);
      if (t.clock) ev.clocks++;
    }
    for (const t of ev.removed) for (const [dr, dc] of DIRS) {
      const n = this.g[t.r + dr] && this.g[t.r + dr][t.c + dc];
      if (!n) continue;
      if (n.cage) { n.cage = false; n.rocky = false; ev.freed.push(n); }
      if (n.grey) { n.grey = false; ev.cleansed.push(n); }
    }
    ev.moved = this.applyGravity();
    return ev;
  }

  /** Các ô cùng loại có thể xoá ngay (không băng/lồng/xám), luôn lấy số chẵn. */
  rainbowSet(type) {
    const list = this.tiles().filter(t => t.type === type && this.selectable(t) && !t.ice);
    if (list.length % 2) list.pop();
    return list;
  }

  /** Dồn ô theo hướng trọng lực; đá đứng yên và chia cột/hàng thành từng đoạn. */
  applyGravity() {
    const moved = [];
    const dir = this.gravity;
    if (dir === 'none') return moved;
    const vertical = dir === 'down' || dir === 'up';
    const lines = vertical ? this.C : this.R;
    const len = vertical ? this.R : this.C;
    for (let L = 1; L <= lines; L++) {
      const get = i => vertical ? this.g[i][L] : this.g[L][i];
      const set = (i, t) => { if (vertical) this.g[i][L] = t; else this.g[L][i] = t; };
      let start = 1;
      for (let i = 1; i <= len + 1; i++) {
        const cell = i <= len ? get(i) : null;
        if (i === len + 1 || (cell && cell.stone)) {
          const end = i - 1;
          if (end >= start) {
            const seg = [];
            for (let k = start; k <= end; k++) { const t = get(k); if (t) seg.push(t); set(k, null); }
            const toEnd = dir === 'down' || dir === 'right';
            seg.forEach((t, idx) => {
              const pos = toEnd ? end - seg.length + 1 + idx : start + idx;
              const from = [t.r, t.c];
              if (vertical) t.r = pos; else t.c = pos;
              set(pos, t);
              if (from[0] !== t.r || from[1] !== t.c) moved.push({ tile: t, from, to: [t.r, t.c] });
            });
          }
          start = i + 1;
        }
      }
    }
    return moved;
  }

  clearableLeft() { return this.tiles().filter(t => !t.stone).length; }
  cagesLeft() { return this.tiles().filter(t => t.cage).length; }
  greyCount() { return this.tiles().filter(t => t.grey).length; }

  /** Xáo lại loại thú của các ô (giữ băng/lồng/đá). Đảm bảo có nước đi nếu làm được. */
  shuffle(rand) {
    const list = this.tiles().filter(t => !t.stone);
    let tries = 0;
    do {
      const types = shuffleInPlace(list.map(t => t.type), rand);
      list.forEach((t, i) => { t.type = types[i]; });
      tries++;
    } while (!this.findMove() && tries < 40);
    const released = [];
    if (!this.findMove()) {
      // Bế tắc vì lồng/ô xám: Gió tốt thổi tung chúng ra.
      for (const t of list) if (t.cage || t.grey) { t.cage = false; t.rocky = false; t.grey = false; released.push(t); }
    }
    return { released };
  }
}

/** Bộ tự giải: chơi thử ngẫu nhiên vài lần, xoá được hết bàn là giải được. */
export function solvable(board, rand, tries = 4) {
  for (let k = 0; k < tries; k++) {
    const s = board.clone();
    let guard = 0;
    while (guard++ < 2000) {
      if (s.clearableLeft() === 0) return true;
      const m = s.findMove(rand);
      if (!m) break;
      s.apply(m.a, m.b);
    }
  }
  return false;
}

/**
 * Sinh bàn cho một màn. def: {rows, cols, types, gravity, stones, ice, cages, clocks, goal, include}
 * Trả về {board, goal, animals}
 */
export function generateLevel(def, rand, animalCount = 24) {
  let last = null;
  for (let attempt = 0; attempt < 200; attempt++) {
    const b = new Board(def.rows, def.cols);
    b.gravity = def.gravity || 'none';
    const cells = [];
    for (let r = 1; r <= def.rows; r++) for (let c = 1; c <= def.cols; c++) cells.push([r, c]);
    shuffleInPlace(cells, rand);
    let stones = def.stones || 0;
    if ((cells.length - stones) % 2) stones++;
    // Đá không đặt ở hàng/cột ngoài cùng để bàn còn đường vòng.
    const inner = cells.filter(([r, c]) => r > 1 && r < def.rows && c > 1 && c < def.cols);
    const stoneCells = inner.slice(0, stones);
    const stoneKey = new Set(stoneCells.map(([r, c]) => r * 100 + c));
    for (const [r, c] of stoneCells) b.place(r, c, { stone: true });
    const free = cells.filter(([r, c]) => !stoneKey.has(r * 100 + c));
    const nPairs = free.length / 2;

    const pool = shuffleInPlace([...Array(animalCount).keys()].filter(i => !(def.include || []).includes(i)), rand);
    const types = [...(def.include || []), ...pool].slice(0, def.types);
    const pairsOf = new Map(types.map(t => [t, 1]));
    let extra = nPairs - types.length;
    const order = shuffleInPlace([...types], rand);
    for (let i = 0; extra > 0; i = (i + 1) % order.length, extra--) pairsOf.set(order[i], pairsOf.get(order[i]) + 1);
    const deck = [];
    for (const [t, n] of pairsOf) for (let i = 0; i < n * 2; i++) deck.push(t);
    shuffleInPlace(deck, rand);
    const placed = free.map(([r, c], i) => b.place(r, c, { type: deck[i] }));

    const pick = shuffleInPlace([...placed], rand);
    let p = 0;
    for (let i = 0; i < (def.ice || 0); i++) pick[p++].ice = 1;
    for (let i = 0; i < (def.cages || 0); i++) pick[p++].cage = true;
    for (let i = 0; i < (def.clocks || 0); i++) pick[p++].clock = true;

    let goal = { kind: 'clear' };
    if (def.goal === 'cages') goal = { kind: 'cages', need: def.cages };
    if (def.goal === 'collect') {
      const rich = [...pairsOf].filter(([, n]) => n >= 3).map(([t]) => t);
      const chosen = shuffleInPlace(rich.length >= 2 ? rich : [...pairsOf.keys()], rand).slice(0, 2);
      goal = { kind: 'collect', items: chosen.map(t => ({ type: t, need: Math.min(3, pairsOf.get(t)), got: 0 })) };
    }
    last = { board: b, goal, animals: types };
    if (b.findMove() && solvable(b, rand, 6)) return last;
  }
  return last;
}
