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
    // Bàn địa hình (chế độ Thử nghiệm): vật trên mặt đất theo ô, kể cả mép ngoài
    this.terrain = false;
    this.ground = new Map(); // key → 'seed' | 'flower' | 'gem' | 'thorn'
    this.ghosts = [];        // Gió Xám bé: {id, r, c}
  }

  key(r, c) { return r * (this.C + 2) + c; }
  groundAt(r, c) { return this.ground.get(this.key(r, c)) || null; }
  blocked(r, c) { const k = this.groundAt(r, c); return !!this.g[r][c] || k === 'thorn' || k === 'gate'; }
  // Chương 3–4: cổng dịch chuyển (portalA↔B, portalC↔D), gương (mirror/ mirror\\), mũi tên một chiều (arrowU/D/L/R)
  get special() { for (const k of this.ground.values()) if (k.startsWith('portal') || k.startsWith('mirror') || k.startsWith('arrow')) return true; return false; }
  portalPartner(kind) {
    const want = { portalA: 'portalB', portalB: 'portalA', portalC: 'portalD', portalD: 'portalC' }[kind];
    for (const [k, v] of this.ground) if (v === want) return [Math.floor(k / (this.C + 2)), k % (this.C + 2)];
    return null;
  }

  /**
   * Tìm mọi đường từ a tới b (đi theo chiều a → b) khi bàn có cổng dịch chuyển / gương / mũi tên.
   * Gấp tối đa 2 lần; gương bẻ góc miễn phí; cổng dịch chuyển giữ hướng, không tính gấp; mũi tên chỉ cho đi đúng chiều.
   * Điểm nhảy cổng đánh dấu [r, c, 'j'].
   */
  specialPath(a, b) {
    const H = this.R + 2, W = this.C + 2;
    const AR = { arrowU: 0, arrowD: 1, arrowL: 2, arrowR: 3 };
    const MIR = { 'mirror/': [3, 2, 1, 0], 'mirror\\': [2, 3, 0, 1] }; // hướng ra theo hướng vào (U,D,L,R)
    let best = null, bestV = -1, bestL = 1e9, steps = 0;
    const visit = (r, c, d, turns, pts, seen, len) => {
      if (++steps > 60000) return;
      const nr = r + DIRS[d][0], nc = c + DIRS[d][1];
      if (nr < 0 || nr >= H || nc < 0 || nc >= W) return;
      if (nr === b.r && nc === b.c) {
        const p = [...pts, [nr, nc]], cells = this.pathCells(p), v = this.pathValue(cells);
        if (v > bestV || (v === bestV && cells.length < bestL)) { best = p; bestV = v; bestL = cells.length; }
        return;
      }
      if (this.blocked(nr, nc) || len > 4 * (H + W)) return;
      const sk = (nr * W + nc) * 4 + d; if (seen.has(sk)) return;
      const kind = this.groundAt(nr, nc) || '';
      const seen2 = new Set(seen); seen2.add(sk);
      if (kind in AR) { if (AR[kind] !== d) return; visit(nr, nc, d, turns, pts, seen2, len + 1); return; }
      if (kind in MIR) { const nd = MIR[kind][d]; visit(nr, nc, nd, turns, [...pts, [nr, nc]], seen2, len + 1); return; }
      if (kind.startsWith('portal')) {
        const q = this.portalPartner(kind);
        if (q && !this.g[q[0]][q[1]]) { visit(q[0], q[1], d, turns, [...pts, [nr, nc], [q[0], q[1], 'j']], seen2, len + 1); return; }
      }
      visit(nr, nc, d, turns, pts, seen2, len + 1);
      if (turns < 2) for (const nd of (d < 2 ? [2, 3] : [0, 1])) visit(nr, nc, nd, turns + 1, [...pts, [nr, nc]], seen2, len + 1);
    };
    for (let d = 0; d < 4; d++) visit(a.r, a.c, d, 0, [[a.r, a.c]], new Set(), 0);
    return best;
  }

  clone() {
    const b = new Board(this.R, this.C);
    b.gravity = this.gravity; b.nextId = this.nextId;
    b.terrain = this.terrain; b.ground = new Map(this.ground); b.ghosts = this.ghosts.map(x => ({ ...x }));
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
    if (this.terrain) return this.special ? this.specialPath(a, b) : this.bestPath(a, b);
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

  /**
   * Bàn địa hình: liệt kê mọi đường gấp tối đa 2 lần giữa a và b (gai chặn đường),
   * chọn đường quét qua nhiều vật nhất, hoà thì chọn đường ngắn nhất.
   */
  bestPath(a, b) {
    const H = this.R + 2, W = this.C + 2;
    const clear = (p, q) => {
      if (p[0] === q[0]) { const s = Math.sign(q[1] - p[1]); for (let c = p[1] + s; c !== q[1]; c += s) if (this.blocked(p[0], c)) return false; return true; }
      if (p[1] === q[1]) { const s = Math.sign(q[0] - p[0]); for (let r = p[0] + s; r !== q[0]; r += s) if (this.blocked(r, p[1])) return false; return true; }
      return false;
    };
    const A = [a.r, a.c], B = [b.r, b.c];
    let best = null, bestV = -1, bestL = 1e9;
    const tryPts = pts => {
      const p = [];
      for (const q of pts) if (!p.length || p[p.length - 1][0] !== q[0] || p[p.length - 1][1] !== q[1]) p.push(q);
      for (let i = 1; i < p.length - 1; i++) if (this.blocked(p[i][0], p[i][1])) return;
      for (let i = 0; i + 1 < p.length; i++) if (!clear(p[i], p[i + 1])) return;
      const cells = this.pathCells(p), v = this.pathValue(cells);
      if (v > bestV || (v === bestV && cells.length < bestL)) { best = p; bestV = v; bestL = cells.length; }
    };
    tryPts([A, B]);
    tryPts([A, [a.r, b.c], B]); tryPts([A, [b.r, a.c], B]);
    for (let x = 0; x < H; x++) tryPts([A, [x, a.c], [x, b.c], B]);
    for (let y = 0; y < W; y++) tryPts([A, [a.r, y], [b.r, y], B]);
    return best;
  }

  /** Các ô đường nối đi qua (không tính hai đầu). */
  pathCells(p) {
    const out = [];
    for (let i = 0; i + 1 < p.length; i++) {
      if (p[i + 1][2] === 'j') { out.push([p[i + 1][0], p[i + 1][1]]); continue; }
      const [r1, c1] = p[i], [r2, c2] = p[i + 1], dr = Math.sign(r2 - r1), dc = Math.sign(c2 - c1);
      let r = r1, c = c1;
      while (r !== r2 || c !== c2) { r += dr; c += dc; out.push([r, c]); }
    }
    out.pop();
    return out;
  }

  pathValue(cells) {
    let v = 0;
    for (const [r, c] of cells) {
      const k = this.groundAt(r, c);
      if (k === 'seed') v += 2; else if (k === 'gem') v += 3; else if (k === 'key') v += 5;
      if (this.ghosts.some(x => x.r === r && x.c === c)) v += 4;
    }
    return v;
  }

  /** Đường nối quét qua mặt đất: hạt nở hoa, nhặt pha lê, bắt Gió Xám bé. */
  sweep(path) {
    const res = { bloom: [], gems: [], ghosts: [], keys: [], gates: [] };
    if (!this.terrain) return res;
    for (const [r, c] of this.pathCells(path)) {
      const k = this.key(r, c), kind = this.ground.get(k);
      if (kind === 'seed') { this.ground.set(k, 'flower'); res.bloom.push([r, c]); }
      else if (kind === 'gem') { this.ground.delete(k); res.gems.push([r, c]); }
      else if (kind === 'key') {
        this.ground.delete(k); res.keys.push([r, c]);
        // mỗi chìa mở cổng gỗ gần nhất
        let gk = null, gd = 1e9;
        for (const [k2, v2] of this.ground) if (v2 === 'gate') { const r2 = Math.floor(k2 / (this.C + 2)), c2 = k2 % (this.C + 2), d = Math.abs(r2 - r) + Math.abs(c2 - c); if (d < gd) { gd = d; gk = k2; } }
        if (gk != null) { this.ground.set(gk, 'gateOpen'); res.gates.push([Math.floor(gk / (this.C + 2)), gk % (this.C + 2)]); }
      }
      const gi = this.ghosts.findIndex(x => x.r === r && x.c === c);
      if (gi >= 0) res.ghosts.push(...this.ghosts.splice(gi, 1));
    }
    return res;
  }

  /** Gió Xám bé đi một bước sang ô trống bên cạnh. */
  moveGhosts(rand) {
    const H = this.R + 2, W = this.C + 2;
    for (const gh of this.ghosts) {
      const opts = DIRS.map(([dr, dc]) => [gh.r + dr, gh.c + dc]).filter(([r, c]) =>
        r >= 0 && r < H && c >= 0 && c < W && !this.blocked(r, c) && !this.ghosts.some(o => o !== gh && o.r === r && o.c === c));
      if (opts.length) { const [r, c] = opts[Math.floor(rand() * opts.length)]; gh.r = r; gh.c = c; }
    }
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
        const back = this.findPath(b, a);
        if (back) return { a: b, b: a, path: back };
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
    let stones = def.stones || 0, holes = (def.terrain && def.terrain.holes) || 0;
    if ((cells.length - stones - holes) % 2) { if (holes) holes++; else stones++; }
    // Đá không đặt ở hàng/cột ngoài cùng để bàn còn đường vòng.
    const inner = cells.filter(([r, c]) => r > 1 && r < def.rows && c > 1 && c < def.cols);
    const stoneCells = inner.slice(0, stones);
    const stoneKey = new Set(stoneCells.map(([r, c]) => r * 100 + c));
    for (const [r, c] of stoneCells) b.place(r, c, { stone: true });
    const holeCells = inner.slice(stones, stones + holes);
    for (const [r, c] of holeCells) stoneKey.add(r * 100 + c);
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

    if (def.terrain) {
      const T = def.terrain; b.terrain = true;
      const under = shuffleInPlace([...placed], rand); let q = 0;
      for (let i = 0; i < (T.seeds || 0) && q < under.length; i++) { const t = under[q++]; b.ground.set(b.key(t.r, t.c), 'seed'); }
      for (let i = 0; i < (T.gems || 0) && q < under.length; i++) { const t = under[q++]; b.ground.set(b.key(t.r, t.c), 'gem'); }
      const ring = [];
      for (let r = 0; r <= def.rows + 1; r++) for (let c = 0; c <= def.cols + 1; c++) if (r === 0 || c === 0 || r === def.rows + 1 || c === def.cols + 1) ring.push([r, c]);
      shuffleInPlace(ring, rand);
      let rp = 0;
      for (let i = 0; i < (T.thorns || 0); i++) { const [r, c] = ring[rp++]; b.ground.set(b.key(r, c), 'thorn'); }
      const spots = shuffleInPlace([...holeCells, ...ring.slice(rp)], rand); let sp = 0;
      for (let i = 0; i < (T.seedsOut || 0); i++) { const [r, c] = spots[sp++]; b.ground.set(b.key(r, c), 'seed'); }
      for (let i = 0; i < (T.gemsOut || 0); i++) { const [r, c] = spots[sp++]; b.ground.set(b.key(r, c), 'gem'); }
      for (let i = 0; i < (T.keys || 0) && q < under.length; i++) { const t = under[q++]; b.ground.set(b.key(t.r, t.c), 'key'); }
      for (let i = 0; i < (T.keysOut || 0); i++) { const [r, c] = spots[sp++]; b.ground.set(b.key(r, c), 'key'); }
      // cổng gỗ: chặn các đường vòng trên mép bàn (mỗi chìa mở 1 cổng)
      const ringFree = ring.slice(rp).filter(([r, c]) => !b.ground.has(b.key(r, c)) && !spots.slice(0, sp).some(([x, y]) => x === r && y === c));
      for (let i = 0; i < (T.gates || 0) && ringFree.length; i++) { const [r, c] = ringFree.pop(); b.ground.set(b.key(r, c), 'gate'); }
      const freeSpot = () => { while (sp < spots.length) { const [r, c] = spots[sp++]; if (!b.ground.has(b.key(r, c))) return [r, c]; } return null; };
      // cổng dịch chuyển: cặp A/B ở hai mép đối diện
      const side = ([r, c]) => (r === 0 ? 0 : r === def.rows + 1 ? 1 : c === 0 ? 2 : c === def.cols + 1 ? 3 : 4);
      for (let i = 0; i < (T.portals || 0); i++) {
        const opts = ring.filter(([r, c]) => !b.ground.has(b.key(r, c)) && side([r, c]) < 4 && !((r === 0 || r === def.rows + 1) && (c === 0 || c === def.cols + 1)));
        const p1 = opts[Math.floor(rand() * opts.length)]; if (!p1) break;
        const opp = { 0: 1, 1: 0, 2: 3, 3: 2 }[side(p1)];
        const o2 = opts.filter(x => side(x) === opp); const p2 = o2[Math.floor(rand() * o2.length)]; if (!p2) break;
        b.ground.set(b.key(...p1), i ? 'portalC' : 'portalA'); b.ground.set(b.key(...p2), i ? 'portalD' : 'portalB');
      }
      for (let i = 0; i < (T.mirrors || 0); i++) { const s2 = freeSpot(); if (s2) b.ground.set(b.key(...s2), rand() < 0.5 ? 'mirror/' : 'mirror\\'); }
      for (let i = 0; i < (T.arrows || 0); i++) { const s2 = freeSpot(); if (s2) b.ground.set(b.key(...s2), ['arrowU', 'arrowD', 'arrowL', 'arrowR'][Math.floor(rand() * 4)]); }
      for (let i = 0; i < (T.ghosts || 0); i++) { const s2 = freeSpot(); if (s2) b.ghosts.push({ id: i + 1, r: s2[0], c: s2[1] }); }
    }

    let goal = { kind: 'clear' };
    if (def.goal === 'keys') goal = { kind: 'keys', need: def.need, got: 0 };
    if (def.goal === 'gems' || def.goal === 'bloom' || def.goal === 'ghosts') goal = { kind: def.goal, need: def.need, got: 0 };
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
