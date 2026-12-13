// Seeded region generation for the nine-region mountain pass.
import { GEAR_BY_REGION } from './data.js';
export const GW = 26, GH = 15;
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const key = (x, y) => x + ',' + y;
export function genRegion(seed, region, questId, changed) {
  const r = rng(seed * 7919 + region * 104729 + (changed ? 555 : 0));
  const col = (region - 1) % 3, row = Math.floor((region - 1) / 3);
  const grid = [];
  for (let y = 0; y < GH; y++) { grid.push([]); for (let x = 0; x < GW; x++) {
    let ch = r() < 0.5 ? '.' : ',';
    const roll = r();
    if (row === 0 && roll < 0.16) ch = 'T';
    else if (row === 1 && roll < 0.10) ch = '#';
    else if (row === 2 && roll < 0.14) ch = '^';
    if (region === 4 && x > 8 && x < 19 && r() < 0.75) ch = '=';      // ice stairs
    if (region === 2 && y === 7 && x > 3 && x < 22) ch = '~';          // river
    if (region === 5 && x === 13 && y !== 7) ch = ':';                 // chasm, one bridge
    if (changed && r() < 0.20) ch = 's';                               // return snow
    if (changed && r() < 0.05) ch = 'x';                               // rockfall
    grid[y].push(ch);
  } }
  // Border mountains with exit gaps toward real neighbours.
  for (let x = 0; x < GW; x++) { grid[0][x] = '^'; grid[GH - 1][x] = '^'; }
  for (let y = 0; y < GH; y++) { grid[y][0] = '^'; grid[y][GW - 1] = '^'; }
  const exits = {};
  if (col < 2) { grid[7][GW - 1] = '>'; exits.east = [GW - 1, 7]; }
  if (col > 0) { grid[7][0] = '>'; exits.west = [0, 7]; }
  if (row < 2) { grid[GH - 1][13] = '>'; exits.south = [13, GH - 1]; }
  if (row > 0) { grid[0][13] = '>'; exits.north = [13, 0]; }
  if (region === 1) { grid[7][0] = '>'; exits.home = [0, 7]; }
  // Carve guaranteed paths centre -> every exit so no seed is a dead end.
  const carve = (x1, y1) => { let x = 13, y = 7;
    while (x !== x1) { if (!':=~'.includes(grid[y][x])) grid[y][x] = '.'; x += Math.sign(x1 - x); }
    while (y !== y1) { if (!':=~'.includes(grid[y][x])) grid[y][x] = '.'; y += Math.sign(y1 - y); } };
  Object.values(exits).forEach(([x, y]) => carve(x, y));
  if (region === 5) grid[7][13] = '.'; // the bridge itself
  const free = [];
  for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++)
    if (grid[y][x] === '.' || grid[y][x] === ',') free.push([x, y]);
  const pick = () => free.splice(Math.floor(r() * free.length), 1)[0];
  const items = [];
  if (GEAR_BY_REGION[region]) { const [x, y] = pick(); items.push({ x, y, gear: GEAR_BY_REGION[region] }); }
  for (let i = 0; i < 2; i++) { const [x, y] = pick(); items.push({ x, y, food: true }); }
  const beasts = [];
  const kinds = region >= 8 ? ['W', 'B'] : region >= 5 ? ['B', 'w'] : ['w', 'w'];
  const count = region === 1 ? 1 : 2 + (changed ? 1 : 0);
  for (let i = 0; i < count; i++) { const [x, y] = pick(); const k = kinds[i % kinds.length];
    beasts.push({ x, y, kind: k, hp: { w: 6, B: 14, W: 9 }[k], stun: 0 }); }
  let shrine = null;
  if (region === 9) {
    shrine = { x: 20, y: 3 };
    for (let y = 2; y <= 4; y++) for (let x = 19; x <= 21; x++) grid[y][x] = '.';
    if (questId === 'beast') beasts.push({ x: 19, y: 3, kind: 'A', hp: 22, stun: 0 });
  }
  return { grid, exits, items, beasts, shrine, seen: new Set([key(13, 7)]) };
}
export const passable = (ch) => !'^#T'.includes(ch);
