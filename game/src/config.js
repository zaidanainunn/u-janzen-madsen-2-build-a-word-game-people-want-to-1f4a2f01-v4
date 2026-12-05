// config.js — all game data: canvas, elements, rivals, storms, relics, rack.
// INK & EMBER v4 "STORM" (readability revision). Mechanics identical to v3.
export const W = 1280;
export const H = 720;

export const VOWELS = 'AEIOU';
export const RARE = 'JQXZK';

// Letter values: vowels 1, common consonants 2, rare JQXZK 4.
export function letterValue(ch) {
  if (VOWELS.includes(ch)) return 1;
  if (RARE.includes(ch)) return 4;
  return 2;
}

// A word's element comes from its FIRST letter only (shown on screen before casting).
export function elementOf(word) {
  const c = word[0];
  if (VOWELS.includes(c)) return 'WATER';
  if (RARE.includes(c)) return 'EMBER';
  return 'STONE';
}

export const ELEMENT_COLOR = { WATER: '#4fa8d8', EMBER: '#ff7a2f', STONE: '#cbb98a' };
export const ELEMENT_VERB = { WATER: 'HEAL', EMBER: 'BURN', STONE: 'HIT' };
export const ELEMENT_DESC = {
  WATER: 'Vowels heal you',
  EMBER: 'J Q X Z K burn the rival',
  STONE: 'Other consonants hit',
};

export const PLAYER_HP = 40;
export const RACK_SIZE = 7;
// Weighted rack bag: common letters appear more often (string of tiles to draw from).
export const BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ' +
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

// Five rivals, one per duel. counter = the element the rival halves.
// cycle = the rival's telegraphed 3-step intent loop (kind + number).
export const RIVALS = [
  {
    name: 'PIP', title: 'the Ink Apprentice', hp: 30, counter: 'STONE',
    color: '#7fa8c9',
    cycle: [
      { kind: 'HIT', n: 7 },
      { kind: 'SHIELD', n: 4 },
      { kind: 'HIT', n: 7 },
    ],
  },
  {
    name: 'MIRA', title: 'the Masked Adept', hp: 38, counter: 'WATER',
    color: '#b48ec9',
    cycle: [
      { kind: 'HIT', n: 9 },
      { kind: 'HEAL', n: 6 },
      { kind: 'BURN', n: 5 },
    ],
  },
  {
    name: 'VOSS', title: 'the Stone Warden', hp: 46, counter: 'EMBER',
    color: '#c9a86a',
    cycle: [
      { kind: 'HIT', n: 11 },
      { kind: 'SHIELD', n: 6 },
      { kind: 'HIT', n: 11 },
    ],
  },
  {
    name: 'ASH', title: 'the Cinder Poet', hp: 54, counter: 'STONE',
    color: '#e07a4f',
    cycle: [
      { kind: 'BURN', n: 6 },
      { kind: 'HIT', n: 13 },
      { kind: 'HEAL', n: 8 },
    ],
  },
  {
    name: 'NYX', title: 'the Night Scribe', hp: 62, counter: 'WATER',
    color: '#8a7fd6',
    cycle: [
      { kind: 'HIT', n: 15 },
      { kind: 'BURN', n: 8 },
      { kind: 'SHIELD', n: 8 },
    ],
  },
];

// One storm per duel, in duel order (telegraphed on the title screen as NEXT STORM).
export const STORMS = [
  { id: 'EMBER_STORM', name: 'EMBER STORM', desc: 'EMBER damage x2' },
  { id: 'DROUGHT', name: 'DROUGHT', desc: 'WATER heal halved' },
  { id: 'WILD_TIDE', name: 'WILD TIDE', desc: '+1 wild rune in the rack' },
  { id: 'FROST', name: 'FROST', desc: 'STONE damage +2' },
  { id: 'INK_FLOOD', name: 'INK FLOOD', desc: 'WATER heals +3' },
];

// 18 relics in 6 sets of 3. Owning 2 of one set activates its SET_BONUS.
export const RELICS = [
  // EMBER set — burn
  { id: 'cinder', name: 'Cinder Charm', set: 'EMBER', desc: '+1 EMBER damage' },
  { id: 'ashbrand', name: 'Ashen Brand', set: 'EMBER', desc: 'Burn lasts +1 turn' },
  { id: 'phoenix', name: 'Phoenix Feather', set: 'EMBER', desc: 'EMBER casts heal you 1' },
  // WATER set — heal
  { id: 'tidepearl', name: 'Tide Pearl', set: 'WATER', desc: 'WATER heals +2' },
  { id: 'coral', name: 'Coral Cup', set: 'WATER', desc: 'WATER casts give +2 shield' },
  { id: 'rainvial', name: 'Rain Vial', set: 'WATER', desc: 'Storms never weaken your heals' },
  // STONE set — damage
  { id: 'granite', name: 'Granite Fist', set: 'STONE', desc: 'STONE damage +2' },
  { id: 'quarry', name: 'Quarry Pick', set: 'STONE', desc: 'STONE words of 5+ letters +2 damage' },
  { id: 'bedrock', name: 'Bedrock Plate', set: 'STONE', desc: 'Start each duel with +4 shield' },
  // SURGE set — chains
  { id: 'coil', name: 'Surge Coil', set: 'SURGE', desc: 'SURGE multiplier starts at x2' },
  { id: 'echo', name: 'Echo Stone', set: 'SURGE', desc: 'SURGE chain survives one off-element cast' },
  { id: 'horn', name: 'Tempest Horn', set: 'SURGE', desc: 'Storm bonuses are +1 stronger' },
  // LINK set — word chains
  { id: 'chainlink', name: 'Chain Link', set: 'LINK', desc: 'LINK bonus +2 becomes +4' },
  { id: 'silver', name: 'Silver Thread', set: 'LINK', desc: 'LINK chain carries across duels' },
  { id: 'knot', name: 'Word Knot', set: 'LINK', desc: 'LINK casts also heal 2' },
  // WILD set — rack
  { id: 'wildseed', name: 'Wild Seed', set: 'WILD', desc: '+1 wild rune in the rack' },
  { id: 'starchart', name: 'Star Chart', set: 'WILD', desc: 'Wild tiles deal +2 damage when used' },
  { id: 'luckydie', name: 'Lucky Die', set: 'WILD', desc: 'First redraw each duel is free' },
];

export const SET_BONUS = {
  EMBER: 'Burn ticks +1',
  WATER: 'Heals +2',
  STONE: '+2 damage',
  SURGE: 'Surge starts at x2',
  LINK: 'LINK +2 extra',
  WILD: '+1 wild rune',
};

// Mastery: this many casts of one element to gain a level (+1 effect per level).
export const MASTERY_PER_LEVEL = 3;

// Score: S needs 950, A needs 800 (shown on the end receipt).
export const GRADE_S = 950;
export const GRADE_A = 800;
export const GRADE_B = 600;
