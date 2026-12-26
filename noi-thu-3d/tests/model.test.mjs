// Kiểm tra: mọi màn sinh ra đều giải được, trọng lực và ô đặc biệt hoạt động đúng.
import { Board, generateLevel, solvable, makeRng } from '../js/model.js';
import { LEVELS } from '../js/levels.js';
import { CONFIG, animalIndex } from '../js/config.js';
let fail = 0;
const ok = (cond, msg) => { if (!cond) { fail++; console.log('FAIL', msg); } };
for (let i = 0; i < LEVELS.length; i++) {
  const def = { ...LEVELS[i], include: [animalIndex(LEVELS[i].rescue)] };
  for (let seed = 1; seed <= 6; seed++) {
    const t0 = Date.now();
    const { board, goal } = generateLevel(def, makeRng(seed * 7919 + i));
    const ms = Date.now() - t0;
    ok(solvable(board, makeRng(seed), 16), `level ${i + 1} seed ${seed} not solvable`);
    ok(ms < 1500, `level ${i + 1} generation slow ${ms}ms`);
    const tiles = board.tiles();
    const counts = {};
    tiles.filter(t => !t.stone).forEach(t => counts[t.type] = (counts[t.type] || 0) + 1);
    ok(Object.values(counts).every(n => n % 2 === 0), `level ${i + 1} odd type count`);
    ok(tiles.filter(t => t.cage).length === (def.cages || 0), `level ${i + 1} cages`);
    ok(tiles.filter(t => t.ice).length === (def.ice || 0), `level ${i + 1} ice`);
    if (def.goal === 'collect') ok(goal.items.length === 2, 'collect goal items');
    if (seed === 1) console.log(`L${i + 1} ${def.rows}x${def.cols} tiles=${tiles.length} gen=${ms}ms goal=${goal.kind}`);
  }
}
// Trọng lực: dồn xuống, đá chia đoạn
const b = new Board(4, 1); b.gravity = 'down';
b.place(1, 1, { type: 0 }); b.place(2, 1, { stone: true }); b.place(3, 1, { type: 1 });
b.g[4][1] = null; const mv = b.applyGravity();
ok(b.g[4][1] && b.g[4][1].type === 1 && b.g[1][1].type === 0, 'gravity segments with stone');
ok(mv.length === 1, 'gravity moved count');
// Băng: nối lần 1 chỉ vỡ băng
const c = new Board(1, 2); const x = c.place(1, 1, { type: 3, ice: 1 }); const y = c.place(1, 2, { type: 3 });
let ev = c.apply(x, y); ok(ev.cracked.length === 1 && ev.removed.length === 0, 'ice cracks first');
ev = c.apply(x, y); ok(ev.removed.length === 2, 'ice then removes');
// Lồng: được giải khi ô cạnh bị xoá
const d = new Board(1, 3); const p = d.place(1, 1, { type: 2 }); const q = d.place(1, 2, { type: 2 }); const cg = d.place(1, 3, { type: 5, cage: true });
ok(!d.selectable(cg), 'caged not selectable'); ev = d.apply(p, q); ok(ev.freed.includes(cg) && !cg.cage, 'cage freed by neighbour');
// Đường nối vòng qua mép
const e = new Board(2, 3); const e1 = e.place(1, 1, { type: 1 }); e.place(1, 2, { type: 9 }); const e2 = e.place(1, 3, { type: 1 });
ok(!!e.findPath(e1, e2), 'path around edge');
// Kỹ năng Cầu vồng: xoá cả loại, luôn số chẵn, bỏ qua ô băng/lồng; phá lồng bên cạnh
const rb = new Board(2, 4);
const r1 = rb.place(1, 1, { type: 3 }); rb.place(1, 2, { type: 3 }); rb.place(1, 3, { type: 3, ice: 1 }); const r4 = rb.place(2, 1, { type: 3 });
const rcg = rb.place(2, 2, { type: 5, cage: true, rocky: true });
const set = rb.rainbowSet(3);
ok(set.length === 2 && !set.some(x => x.ice), 'rainbow set even, no ice');
const rev = rb.removeSet(set);
ok(rev.removed.length === 2 && rev.freed.includes(rcg) && !rcg.cage && !rcg.rocky, 'removeSet frees rocky cage');
ok(rb.tiles().length === 3, 'removeSet board count');
// Ô mới có trường bonus/rocky mặc định
ok(r1.bonus === null && r4.rocky === false, 'tile defaults');
// Mọi màn đều có khu
import('../js/levels.js').then(m => { ok(LEVELS.every((_, i) => m.regionOf(i)), 'region for each level'); ok(m.REGIONS.length === 5, '5 regions'); ok(new Set(LEVELS.slice(0, 24).map(l => l.rescue)).size === 24, '24 animals rescued'); ok(LEVELS.length === 99 && m.CHAPTERS[1].to === 48 && m.CHAPTERS[3].to === 98, '4 chapters, 99 levels'); ok(LEVELS.every((_, i) => m.chapterOf(i)), 'chapter for each level'); });
await new Promise(r => setTimeout(r, 50));
console.log(fail ? `${fail} FAILED` : 'ALL PASSED');
process.exit(fail ? 1 : 0);
