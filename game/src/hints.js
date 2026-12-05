// hints.js — find the best words formable from the current rack.
// Pure functions over (state, lexicon); no DOM.
// Ranking is by EFFECTIVE value: evaluateWord's full value (letters + length,
// mastery, relics, surge, link, storm, rival counter) — so the "BEST WORDS"
// panel shows what a cast will actually do, and a word the rival counters
// ranks below one that lands in full. WATER words rank by how much healing
// the player can still use: at full HP a heal is worth little.
import { WORDS } from './words.js';
import { PLAYER_HP } from './config.js';
import { evaluateWord } from './state.js';

// Can `word` be built from the rack? A wild tile (★) stands for any one
// letter the rack lacks. Each tile is used at most once.
export function formable(rack, word) {
  const tiles = rack.map((t) => (t.ch === '★' ? '★' : t.ch));
  let wilds = 0;
  const counts = {};
  for (const c of tiles) {
    if (c === '★') wilds += 1;
    else counts[c] = (counts[c] || 0) + 1;
  }
  for (const ch of word) {
    if (counts[ch] > 0) counts[ch] -= 1;
    else if (wilds > 0) wilds -= 1;
    else return false;
  }
  return true;
}

function utility(s, ev) {
  if (ev.element === 'WATER') {
    const missing = Math.max(0, PLAYER_HP - s.playerHp);
    // Rank healing by how much of it the player can still use. The 0.15
    // floor is intentional: at full HP a heal is worth little, but the word
    // stays visible in the hints (and still grants mastery XP).
    return ev.value * Math.max(0.15, missing / PLAYER_HP);
  }
  return ev.value;
}

// Top `n` words formable from the rack, best utility first. `value` is the
// true effective effect (damage or heal); the sort key discounts a heal the
// player cannot use. Ties break by raw effective value, then shorter words.
export function topWords(s, n) {
  const rack = s.duel.rack;
  const found = [];
  for (const w of WORDS) {
    if (w.length < 3) continue;
    if (formable(rack, w)) {
      const ev = evaluateWord(s, w);
      found.push({
        word: w,
        element: ev.element,
        value: ev.value,
        surge: ev.surge,
        linked: ev.linked,
        countered: ev.countered,
        rank: utility(s, ev),
      });
    }
  }
  found.sort((a, b) => b.rank - a.rank || b.value - a.value || a.word.length - b.word.length);
  return found.slice(0, n);
}
