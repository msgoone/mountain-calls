// MOUNTAINCALL data tables: quests, gear, beasts, biomes.
export const QUESTS = [
  { id: 'relic', name: 'RECOVER THE SUN RELIC', mark: '*',
    clue: 'True clue: gold glints in region 9, past ice that bites bare boots.',
    done: 'Relic in hand. The pass turns behind you — get home.' },
  { id: 'curse', name: 'BREAK THE BELL CURSE', mark: '&',
    clue: 'True clue: a silent bell in region 9; ring it, or bleed for it.',
    done: 'The curse breaks. Snow answers — get home.' },
  { id: 'beast', name: 'DRIVE OUT THE ALPHA', mark: 'A',
    clue: 'True clue: claw marks deepen toward region 9. Bring fire.',
    done: 'The Alpha falls. Its pack owns the way back — get home.' },
];
export const GEAR = {
  rope:     { ch: '%', name: 'ROPE',     use: 'cross chasms, detour past beasts' },
  torch:    { ch: '!', name: 'TORCH',    use: 'scare wolves, costs oil' },
  crampons: { ch: '+', name: 'CRAMPONS', use: 'walk ice without slipping' },
  axe:      { ch: '/', name: 'AXE',      use: '+3 fight, chop fallen pines' },
  lantern:  { ch: 'o', name: 'LANTERN',  use: 'dark regions stop draining you' },
  bell:     { ch: '&', name: 'BELL',     use: 'stun every beast in earshot' },
};
export const GEAR_BY_REGION = { 2: 'rope', 3: 'torch', 4: 'crampons', 5: 'axe', 6: 'lantern', 7: 'bell' };
export const BEASTS = {
  w: { name: 'WOLF',   hp: 6,  dmg: 2, color: '#ff9f43' },
  B: { name: 'BEAR',   hp: 14, dmg: 4, color: '#e17055' },
  W: { name: 'WRAITH', hp: 9,  dmg: 3, color: '#a29bfe' },
  A: { name: 'ALPHA',  hp: 22, dmg: 5, color: '#ff4757' },
};
export const BIOMES = [
  'PINE FOOTHILLS', 'ROPE BRIDGE', 'EMBER HOLLOW', 'ICE STAIRS', 'CHASM HEART',
  'LANTERN DARK', 'BELL RIDGE', 'WRAITH SADDLE', 'SUMMIT SHRINE',
];
export const TILE_COLORS = {
  '^': '#8d9db6', '#': '#636e72', 'T': '#00b894', '~': '#0984e3', '=': '#74b9ff',
  ':': '#636e72', '.': '#3d4a3a', ',': '#57604f', '*': '#fdcb6e', '&': '#fdcb6e',
  '>': '#ffeaa7', 's': '#dfe6e9', 'x': '#b2bec3',
};
