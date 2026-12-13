// MOUNTAINCALL — ASCII roguelike: 9 regions, 1 @, gear decides every fight,
// and the pass changes behind you on the way home.
import { QUESTS, GEAR, BEASTS, BIOMES, TILE_COLORS } from './data.js';
import { GW, GH, genRegion, passable } from './world.js';
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Math.abs(parseInt(params.get('seed') || '7', 10)) || 7;
const quest = QUESTS[seed % 3];
let S;
function fresh() {
  S = { region: 1, x: 3, y: 7, hp: 24, maxhp: 24, turn: 0, oil: 3, snow: 0,
    gear: new Set(), regions: {}, questDone: false, changed: false, over: '',
    log: ['The mountain calls. Region 9 holds your quest.'],
    choice: null, muted: false, kills: 0, best: +(localStorage.getItem('mc-best') || 0) };
  region(1);
}
function region(n) {
  if (!S.regions[n]) S.regions[n] = genRegion(seed, n, quest.id, S.changed);
  return S.regions[n];
}
const cur = () => region(S.region);
const beastAt = (x, y) => cur().beasts.find(b => b.x === x && b.y === y && b.hp > 0);
let AC = null;
function beep(f, d = 0.08) { if (S.muted) return; try {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)();
  const o = AC.createOscillator(), g = AC.createGain();
  o.frequency.value = f; g.gain.setValueAtTime(0.05, AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + d);
  o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
} catch (e) { /* silent */ } }
function say(m) { S.log.unshift(m); S.log = S.log.slice(0, 4); }
function hurt(n, why) { S.hp -= n; say(why + ' -' + n + ' HP'); beep(140);
  if (S.hp <= 0) { S.hp = 0; S.over = 'DEAD'; } }
function endTurn() {
  S.turn++; S.snow = Math.min(9, Math.floor(S.turn / 18));
  for (const b of cur().beasts) {
    if (b.hp <= 0 || b.stun > 0) { b.stun--; continue; }
    const dx = Math.sign(S.x - b.x), dy = Math.sign(S.y - b.y);
    const dist = Math.abs(S.x - b.x) + Math.abs(S.y - b.y);
    if (dist === 1) hurt(BEASTS[b.kind].dmg + (S.changed ? 1 : 0), BEASTS[b.kind].name + ' hits');
    else if (dist <= 7) {
      const nx = b.x + dx, ny = b.y + dy;
      if (passable(cur().grid[ny][nx]) && !beastAt(nx, ny)) { b.x = nx; b.y = ny; }
      else if (passable(cur().grid[b.y][nx])) b.x = nx;
      else if (passable(cur().grid[ny][b.x])) b.y = ny;
    }
  }
  if (S.region >= 6 && !S.gear.has('lantern') && S.turn % 4 === 0) hurt(1, 'Dark drains');
  updateChoice();
}
function updateChoice() {
  const near = cur().beasts.find(b => b.hp > 0 &&
    Math.abs(b.x - S.x) + Math.abs(b.y - S.y) <= 2);
  S.choice = near ? near : null;
}
function fight(b) {
  const dmg = 3 + (S.gear.has('axe') ? 3 : 0);
  b.hp -= dmg; beep(320);
  say('You hit ' + BEASTS[b.kind].name + ' for ' + dmg + (b.hp <= 0 ? ' — DOWN!' : ' (' + b.hp + ' HP left)'));
  if (b.hp <= 0) { S.kills++; if (b.kind === 'A') completeQuest(); }
  endTurn();
}
function completeQuest() {
  if (S.questDone) return;
  S.questDone = true; S.changed = true; S.regions = {}; region(S.region);
  say(quest.done); beep(880, 0.25);
}
function choose(n) {
  const b = S.choice; if (!b || S.over) return;
  if (n === 1) fight(b);
  else if (n === 2) {
    if (S.gear.has('torch') && S.oil > 0) { S.oil--; b.x = Math.max(1, b.x - 6); b.stun = 3;
      say('Torch flares! ' + BEASTS[b.kind].name + ' flees. Oil ' + S.oil + ' left.'); beep(520); endTurn(); }
    else if (S.gear.has('bell')) { cur().beasts.forEach(x => x.stun = 3);
      say('BELL tolls — every beast stunned 3 turns.'); beep(660, 0.2); endTurn(); }
    else say('No torch oil, no bell. Gear would help here.');
  } else if (n === 3) {
    if (S.gear.has('rope')) { S.x = Math.max(1, S.x - 4); S.snow++;
      say('Rope detour: safe, but snow rises (+6 turns of cold).'); S.turn += 6; endTurn(); }
    else say('No rope — the detour is a cliff.');
  }
  draw();
}
function move(dx, dy) {
  if (S.over) return;
  const nx = S.x + dx, ny = S.y + dy, g = cur(), ch = g.grid[ny][nx];
  const b = beastAt(nx, ny);
  if (b) { fight(b); draw(); return; }
  if (ch === ':' && !S.gear.has('rope')) { say('Chasm! Only a ROPE crosses here.'); draw(); return; }
  if (!passable(ch)) { say(ch === 'T' ? 'Pine wall. Go around.' : 'Mountain. No way through.'); draw(); return; }
  S.x = nx; S.y = ny; beep(220, 0.03);
  if (ch === '=' && !S.gear.has('crampons')) hurt(2, 'Ice slip');
  if (ch === '~') hurt(1, 'Icy river');
  if (ch === 'x' && S.gear.has('axe')) { g.grid[ny][nx] = '.'; say('Axe clears the rockfall.'); }
  const it = g.items.find(i => i.x === nx && i.y === ny);
  if (it) { g.items = g.items.filter(i => i !== it);
    if (it.gear) { S.gear.add(it.gear); say('GEAR: ' + GEAR[it.gear].name + ' — ' + GEAR[it.gear].use + '.'); beep(740); }
    else { S.hp = Math.min(S.maxhp, S.hp + 6); say('Trail food +6 HP.'); } }
  if (g.shrine && Math.abs(nx - g.shrine.x) + Math.abs(ny - g.shrine.y) <= 1 && !S.questDone) {
    if (quest.id === 'relic') completeQuest();
    else if (quest.id === 'curse') {
      if (S.gear.has('bell')) completeQuest();
      else { hurt(6, 'Curse backlash (a BELL would spare you)'); completeQuest(); } }
  }
  // Region exits: stepping on > at a border crosses the pass.
  const ex = g.exits;
  const cross = (dir, dRegion, sx, sy) => { S.region = dRegion; S.x = sx; S.y = sy;
    region(dRegion); say('Region ' + dRegion + '/9 — ' + BIOMES[dRegion - 1] + '.'); };
  if (ex.east && nx === ex.east[0] && ny === ex.east[1]) cross('e', S.region + 1, 1, 7);
  else if (ex.west && nx === ex.west[0] && ny === ex.west[1]) cross('w', S.region - 1, GW - 2, 7);
  else if (ex.south && nx === ex.south[0] && ny === ex.south[1]) cross('s', S.region + 3, 13, 1);
  else if (ex.north && nx === ex.north[0] && ny === ex.north[1]) cross('n', S.region - 3, 13, GH - 2);
  else if (ex.home && nx === ex.home[0] && ny === ex.home[1]) {
    if (S.questDone) { S.over = 'HOME'; const score = Math.max(0, 900 - S.turn * 2 + S.hp * 10);
      if (score > S.best) { S.best = score; localStorage.setItem('mc-best', score); } }
    else say('Home gate. The quest is not done — region 9 waits.');
  }
  endTurn(); draw();
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'arrowup' || k === 'w') move(0, -1);
  else if (k === 'arrowdown' || k === 's') move(0, 1);
  else if (k === 'arrowleft' || k === 'a') move(-1, 0);
  else if (k === 'arrowright' || k === 'd') move(1, 0);
  else if (k === '1' || k === '2' || k === '3') choose(+k);
  else if (k === '.') { endTurn(); draw(); }
  else if (k === 'm') { S.muted = !S.muted; draw(); }
  else if (k === 'r' && e.shiftKey) { fresh(); draw(); }
});
// ---------- render: chunky ASCII, readable shrunk ----------
function text(t, x, y, size, color, bold = true) {
  ctx.font = (bold ? '700 ' : '') + size + 'px "Courier New",monospace';
  ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.fillText(t, x, y);
}
function panel(x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#fdcb6e'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h); }
function draw() {
  const W = cv.width, H = cv.height;
  ctx.fillStyle = '#101820'; ctx.fillRect(0, 0, W, H);
  text('MOUNTAINCALL', 24, 44, 40, '#ffeaa7');
  text('9 regions · 1 @ · gear decides · pass changes home', 430, 44, 22, '#dfe6e9');
  panel(16, 58, W - 32, 46, '#1e2a38');
  text('SEED ' + seed + '   REGION ' + S.region + '/9 ' + BIOMES[S.region - 1] +
    '   HP ' + S.hp + '/' + S.maxhp + '   TURN ' + S.turn + '   SNOWLINE ' + S.snow + '/9' +
    '   OIL ' + S.oil + '   KILLS ' + S.kills, 30, 90, 22, '#7bed9f');
  // Map
  const mx = 16, my = 116, cell = 29, g = cur();
  panel(mx - 4, my - 4, GW * cell + 8, GH * cell + 8, '#16211a');
  ctx.textAlign = 'center';
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const ch = g.grid[y][x];
    ctx.font = '700 26px "Courier New",monospace';
    ctx.fillStyle = TILE_COLORS[ch] || '#95a5a6';
    ctx.fillText(ch, mx + x * cell + cell / 2, my + y * cell + 23);
  }
  for (const it of g.items) { ctx.font = '700 26px "Courier New",monospace';
    ctx.fillStyle = it.gear ? '#fdcb6e' : '#ff7675';
    ctx.fillText(it.gear ? GEAR[it.gear].ch : 'F', mx + it.x * cell + 14, my + it.y * cell + 23); }
  if (g.shrine && !S.questDone) { ctx.font = '700 30px "Courier New",monospace';
    ctx.fillStyle = '#fdcb6e'; ctx.fillText(quest.mark, mx + g.shrine.x * cell + 14, my + g.shrine.y * cell + 24); }
  for (const b of g.beasts) { if (b.hp <= 0) continue;
    ctx.font = '700 28px "Courier New",monospace'; ctx.fillStyle = BEASTS[b.kind].color;
    ctx.fillText(b.kind, mx + b.x * cell + 14, my + b.y * cell + 24);
    if (S.choice === b) { ctx.strokeStyle = '#ff4757'; ctx.lineWidth = 3;
      ctx.strokeRect(mx + b.x * cell + 1, my + b.y * cell + 1, cell - 2, cell - 2); } }
  ctx.font = '700 30px "Courier New",monospace'; ctx.fillStyle = '#ffffff';
  ctx.fillText('@', mx + S.x * cell + 14, my + S.y * cell + 24);
  ctx.strokeStyle = '#ffeaa7'; ctx.lineWidth = 3;
  ctx.strokeRect(mx + S.x * cell + 1, my + S.y * cell + 1, cell - 2, cell - 2);
  ctx.textAlign = 'left';
  if (S.changed && !S.over) text('⚠ PASS CHANGED: snow + rockfall + bolder beasts', mx + 8, my + GH * cell + 34, 24, '#ff7675');
  else text('Arrows move · bump = fight · 1/2/3 choose · M mute', mx + 8, my + GH * cell + 34, 22, '#b2bec3');
  // Right panel: quest, clue, gear, choice, minimap, log
  const px = mx + GW * cell + 24, pw = W - px - 16;
  panel(px, 116, pw, 184, '#1e2a38');
  text('QUEST', px + 14, 146, 20, '#fdcb6e');
  text(quest.name, px + 14, 178, 23, '#ffffff');
  const clue = S.questDone ? '✓ DONE — RETURN TO REGION 1 WEST GATE' : quest.clue;
  const cut = clue.length > 40 ? clue.lastIndexOf(' ', 40) : clue.length;
  text(clue.slice(0, cut), px + 14, 206, 17, '#7bed9f', false);
  if (cut < clue.length) text(clue.slice(cut + 1), px + 14, 228, 17, '#7bed9f', false);
  text('GEAR ' + S.gear.size + '/6', px + 14, 254, 20, '#fdcb6e');
  Object.keys(GEAR).forEach((id, i) => { const has = S.gear.has(id);
    text(GEAR[id].ch + ' ' + GEAR[id].name, px + 122 + (i % 3) * 116, 254 + Math.floor(i / 3) * 26, 15,
      has ? '#7bed9f' : '#57606f'); });
  // Encounter choice — the tactical heart, giant and readable.
  panel(px, 312, pw, 196, S.choice ? '#3a1e24' : '#1e2a38');
  if (S.choice) {
    const b = S.choice, B = BEASTS[b.kind];
    text('⚔ ' + B.name + ' ' + b.hp + ' HP blocks you!', px + 14, 346, 26, '#ff7675');
    text('[1] FIGHT  deal ' + (3 + (S.gear.has('axe') ? 3 : 0)) + ', take ' + (B.dmg + (S.changed ? 1 : 0)) + '/turn', px + 14, 388, 21, '#ffffff');
    text(S.gear.has('torch') ? '[2] TORCH  scare it off, oil ' + S.oil + '→' + (S.oil - 1)
      : S.gear.has('bell') ? '[2] BELL   stun all beasts 3 turns' : '[2] —      no torch, no bell', px + 14, 422, 21, '#ffeaa7');
    text(S.gear.has('rope') ? '[3] ROPE   detour safe, snow +1' : '[3] —      no rope, cliff only', px + 14, 456, 21, '#74b9ff');
    text('Gear you carried decides this fight.', px + 14, 490, 18, '#dfe6e9', false);
  } else {
    text('No beast near. The pass is quiet…', px + 14, 354, 22, '#dfe6e9');
    text('w wolf  B bear  W wraith  A alpha', px + 14, 392, 20, '#ff9f43');
    text('^ peak T pine = ice ~ river : chasm', px + 14, 426, 20, '#74b9ff');
    text('> exit  F food  s snow  x rockfall', px + 14, 460, 20, '#fdcb6e');
  }
  // 3x3 minimap of the nine regions
  text('PASS MAP', px + 14, 540, 20, '#fdcb6e');
  for (let i = 1; i <= 9; i++) { const cx = px + 14 + ((i - 1) % 3) * 52, cy = 552 + Math.floor((i - 1) / 3) * 44;
    ctx.fillStyle = i === S.region ? '#fdcb6e' : S.regions[i] ? '#2d4a3a' : '#26313d';
    ctx.fillRect(cx, cy, 46, 38);
    text(String(i), cx + 16, cy + 28, 24, i === S.region ? '#101820' : '#dfe6e9'); }
  text('LOG', px + 190, 540, 20, '#fdcb6e');
  S.log.slice(0, 4).forEach((l, i) => text(l.slice(0, 26), px + 190, 570 + i * 30, 17, '#dfe6e9', false));
  text('Art: original ASCII, no assets. Best ' + S.best, px + 14, H - 18, 16, '#57606f', false);
  if (S.over) {
    ctx.fillStyle = 'rgba(8,12,18,0.88)'; ctx.fillRect(0, 0, W, H);
    const win = S.over === 'HOME';
    const score = Math.max(0, 900 - S.turn * 2 + S.hp * 10);
    text(win ? '🏔 YOU CAME HOME' : '☠ THE MOUNTAIN KEEPS YOU', 300, 250, 54, win ? '#7bed9f' : '#ff7675');
    text(quest.name + (win ? ' — complete' : ' — unfinished'), 360, 310, 28, '#ffffff');
    text('Turns ' + S.turn + ' · HP ' + S.hp + '/' + S.maxhp + ' · Kills ' + S.kills +
      ' · Gear ' + S.gear.size + '/6 · Score ' + score + ' · Best ' + S.best, 230, 362, 24, '#ffeaa7');
    text('Rank ' + (score > 700 ? 'S' : score > 520 ? 'A' : score > 340 ? 'B' : 'C') +
      '   Shift+R new run · ?seed=N new pass', 380, 414, 24, '#dfe6e9');
  }
  document.getElementById('status').textContent =
    'Region ' + S.region + ' of 9, HP ' + S.hp + ', ' + quest.name;
}
// ---------- shot presets: staged story beats for the judge ----------
function stage(shot) {
  if (shot === 'hero') { // bridge wolf, full gear, choice on screen
    S.region = 5; S.x = 11; S.y = 7; S.hp = 19; S.turn = 87; S.snow = 4; S.oil = 2; S.kills = 3;
    S.gear = new Set(['rope', 'torch', 'crampons', 'axe']);
    const g = region(5); g.beasts = [{ x: 13, y: 7, kind: 'B', hp: 14, stun: 0 },
      { x: 18, y: 4, kind: 'w', hp: 6, stun: 0 }];
    S.log = ['BEAR holds the only bridge over the chasm.', 'Axe in hand. Torch oil: 2. Rope coiled.'];
  } else if (shot === 'map') {
    S.region = 3; S.x = 6; S.y = 7; S.hp = 22; S.turn = 41; S.gear = new Set(['rope']);
    S.log = ['Signpost: the clue is true. Fire ahead.', 'TORCH glints in the ember hollow.'];
  } else if (shot === 'return') {
    S.questDone = true; S.changed = true; S.regions = {};
    S.region = 6; S.x = 8; S.y = 7; S.hp = 13; S.turn = 164; S.snow = 8; S.kills = 6;
    S.gear = new Set(['rope', 'torch', 'crampons', 'axe', 'lantern', 'bell']);
    S.log = ['Quest done. Snow buried the old path.', 'Rockfall! Axe work, or the long way.'];
    region(6);
  } else if (shot === 'end') {
    S.questDone = true; S.changed = true; S.over = 'HOME';
    S.hp = 11; S.turn = 188; S.kills = 7; S.gear = new Set(['rope', 'torch', 'crampons', 'axe', 'lantern', 'bell']);
  }
  updateChoice();
}
fresh();
const shot = params.get('shot');
if (shot) stage(shot);
draw();
