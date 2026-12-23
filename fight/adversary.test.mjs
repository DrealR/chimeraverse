// Nine hard questions from a cold reader, each of which once broke the fight.
import test from 'node:test';
import assert from 'node:assert/strict';
const { city } = await import('./city.mjs');
const { arena } = await import('./arena.mjs');
const { read, blade } = await import('./stroke.mjs');
const { body, collide, energyOf, laws } = await import('./clash.mjs');
const { makeGrid, materials, settle } = await import('./law.mjs');

const still = { move: [0, 0, 0], jump: false, fly: false, guard: false, power: null, stroke: null };

function countFloating(grid) {
  const { X, Y, Z, cells, at } = grid;
  const seen = new Uint8Array(cells.length);
  const q = [];
  for (let z = 0; z < Z; z++) {
    for (let x = 0; x < X; x++) {
      const i = at(x, 0, z);
      if (cells[i]) { seen[i] = 1; q.push(x, 0, z); }
    }
  }
  const dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  for (let h = 0; h < q.length; h += 3) {
    const x = q[h], y = q[h + 1], z = q[h + 2];
    for (const [a, b, c] of dirs) {
      const nx = x + a, ny = y + b, nz = z + c;
      if (nx < 0 || nx >= X || ny < 0 || ny >= Y || nz < 0 || nz >= Z) continue;
      const ni = at(nx, ny, nz);
      if (cells[ni] && !seen[ni]) { seen[ni] = 1; q.push(nx, ny, nz); }
    }
  }
  let floating = 0;
  for (let i = 0; i < cells.length; i++) if (cells[i] && !seen[i]) floating++;
  return floating;
}

test('city(1, "four") spawns zero floating blocks disconnected from y=0', () => {
  const g = city(1, 'four');
  const floating = countFloating(g);
  assert.equal(floating, 0, `found ${floating} floating blocks in freshly generated city(1, "four")`);
});

test('release() while s.falling non-empty must not wipe s.cracks and leave severed walls hovering', () => {
  const a = arena({ seed: 2, minds: [false, false], city: 'wall' });
  a.s.f[0].x = [0, 120, -100];
  a.s.f[1].x = [30, 120, -100];
  a.pull(62, 34, 69);
  for (let y = 35; y <= 40; y++) { a.pull(63, y, 69); a.pull(62, y, 70); }
  for (let i = 0; i < 4; i++) a.step([still, still]);
  a.fell(2);
  a.step([still, still]);
  for (let i = 0; i < 1200; i++) a.step([still, still]);
  const floating = countFloating(a.s.grid);
  assert.equal(floating, 0, `${floating} blocks left hovering permanently after fell(2) during active falling queue`);
});

test('same-tick buckle() -> release() must not erase buckled support collapse', () => {
  const a = arena({ seed: 2, minds: [false, false], city: 'wall' });
  a.s.f[0].x = [0, 120, -100];
  a.s.f[1].x = [30, 120, -100];
  a.pull(62, 34, 69);
  for (let y = 35; y <= 40; y++) { a.pull(63, y, 69); a.pull(62, y, 70); }
  for (let x = 62; x <= 81; x++) {
    for (let z = 69; z <= 74; z++) {
      if (!(x === 81 && z >= 73)) a.pull(x, 2, z);
    }
  }
  for (let i = 0; i < 604; i++) a.step([still, still]);
  const floating = countFloating(a.s.grid);
  assert.equal(floating, 0, `${floating} blocks left hovering permanently after same-tick buckle() + release()`);
});

test('rest() must not kick a loose block above grid ceiling Y (missing y+b < Y check)', () => {
  const a = arena({ seed: 1, minds: [false, false], city: 'wall' });
  a.s.grid.set(72, a.s.grid.Y - 1, 72, 6);
  const L = a.s.loose;
  L.n = 1;
  L.id[0] = 6;
  L.home[0] = a.s.grid.at(72, a.s.grid.Y - 1, 72);
  L.x[0] = 1; L.x[1] = 159; L.x[2] = 1;
  L.v.fill(0);
  a.step([still, still]);
  assert.ok(L.v[1] <= 0 && L.x[1] <= 159, `loose block kicked upward out of ceiling: x.y=${L.x[1]}, v.y=${L.v[1]}`);
});

test('finite extreme stroke must not yield speed NaN or permanently lock a fighter', () => {
  const bad = [[-1e308, 0, 0], [1e308, 0, 1]];
  const r = read(bad);
  assert.ok(Number.isFinite(r.speed), `read() returned non-finite speed: ${r.speed}`);
  assert.ok(Number.isFinite(blade(r).energy), `blade() returned non-finite energy`);
  const a = arena({ seed: 1, minds: [false, false], city: 'wall' });
  a.step([{ ...still, stroke: bad }, still]);
  for (let i = 0; i < 120; i++) a.step([{ ...still, guard: true }, still]);
  assert.equal(a.s.f[0].act, null, 'fighter act slot permanently stuck with NaN ready/tip');
});

test('collide() must normalize or reject non-unit normal instead of creating energy (loose < 0)', () => {
  const a = body({ mass: 400, v: [100, 0, 0] });
  const b = body({ mass: 400, v: [-100, 0, 0] });
  let res;
  try {
    res = collide(a, b, [2, 0, 0], 0.5);
  } catch {
    return; // rejecting non-unit normal is also valid
  }
  assert.ok(res.loose >= -1e-6, `collide() created energy with loose=${res.loose}`);
});

test('finite overflow & boundary inputs must stay finite and monotone (never 0 on huge push or NaN)', () => {
  assert.ok(laws.speed(1e158, 400) > 1199, `laws.speed(1e158, 400) collapsed to ${laws.speed(1e158, 400)}`);
  assert.ok(Number.isFinite(energyOf({ mass: 400, p: [1e155, 0, 0] })), 'energyOf returned NaN on finite large momentum');
  assert.ok(Number.isFinite(laws.push(0, 0, 10, 0.5)), 'laws.push(0, 0, ...) returned NaN');
  assert.ok(Number.isFinite(laws.hold(-100)), 'laws.hold(-100) returned NaN');
  let bAtC;
  try {
    bAtC = body({ mass: 400, v: [1200, 0, 0] });
  } catch {
    return; // throwing on |v| >= C is valid
  }
  assert.ok(bAtC.p.every(Number.isFinite), `body at |v|=C produced non-finite momentum ${bAtC.p}`);
});

test('settle() must ignore out-of-bounds broken coords rather than aliasing into unrelated in-bounds cells', () => {
  const g = makeGrid(4, 4, 4);
  g.set(0, 0, 1, materials.stone.id);
  g.set(0, 1, 1, materials.stone.id);
  g.set(0, 2, 1, materials.stone.id);
  const res = settle(g, [{ x: 4, y: 0, z: 0 }]);
  assert.equal(res.fallen, 0, `out-of-bounds break (4,0,0) aliased into (0,0,1) and felled ${res.fallen} blocks`);
  assert.equal(g.get(0, 2, 1), materials.stone.id);
});

test('reflected close-range beam must re-target original shooter instead of ghosting past with stale o', () => {
  const a = arena({ seed: 1, minds: [false, false], city: 'wall' });
  a.s.f[0].x = [0, 90, 0];
  a.s.f[1].x = [5, 90, 0];
  a.s.f[0].charge = 4e7;
  a.s.f[1].charge = 4e7;
  a.s.f[1].guard = 0;
  for (let t = 0; t < 5; t++) {
    a.step([{ ...still, power: t === 0 ? 'beam' : null }, { ...still, guard: true }]);
  }
  const beam = a.s.beams[0];
  assert.ok(beam && beam.by === 1, 'beam must reflect back from f[1]');
  assert.ok(beam.done > 0, `reflected beam at dist=5 ghosted straight through f[0] (head=${beam.head.toFixed(1)}, done=${beam.done})`);
});
