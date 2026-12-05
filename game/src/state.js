// state.js — pure game logic (no DOM, no canvas). Importable headless in Node.
// INK & EMBER v4 "STORM". Mechanics identical to v3; only log wording/clarity changed.
import { WORD_SET } from './words.js';
import {
  BAG, ELEMENT_VERB, GRADE_A, GRADE_B, GRADE_S, MASTERY_PER_LEVEL, PLAYER_HP, RACK_SIZE,
  RELICS, RIVALS, SET_BONUS, STORMS, elementOf, letterValue,
} from './config.js';

export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hasRelic(s, id) {
  return s.relics.some((r) => r.id === id);
}
export function setCount(s, set) {
  return s.relics.filter((r) => r.set === set).length;
}
export function setActive(s, set) {
  return setCount(s, set) >= 2;
}

function pickLetter(rng) {
  return BAG[Math.floor(rng() * BAG.length)];
}

// A rack tile: { ch: 'A'..'Z' | '★', assigned: null | letter, selected: false }.
// A wild tile (★) takes the letter the player types when that letter has no tile.
export function drawRack(rng, count, wilds) {
  const tiles = [];
  for (let i = 0; i < count; i++) tiles.push({ ch: pickLetter(rng), assigned: null, selected: false });
  // Replace distinct positions with wild tiles (never the same spot twice).
  const spots = new Set();
  while (spots.size < Math.min(wilds, count)) spots.add(Math.floor(rng() * count));
  for (const at of spots) tiles[at] = { ch: '★', assigned: null, selected: false };
  return tiles;
}

export function newCampaign(seed) {
  const rng = makeRng(seed || 1);
  return {
    screen: 'title',
    seed: seed || 1,
    rng,
    playerHp: PLAYER_HP,
    playerShield: 0,
    playerBurn: null,
    relics: [],
    mastery: { WATER: 0, EMBER: 0, STONE: 0 },
    masteryLvl: { WATER: 0, EMBER: 0, STONE: 0 },
    duelsWon: 0,
    duel: null,
    draft: null,
    log: ['Welcome, duelist. Press ENTER to begin.'],
    stats: {
      wordsCast: 0, bestWord: '', bestValue: 0, totalDamage: 0, totalHealed: 0,
      links: 0, longestLink: 0, surgeCasts: 0, burnsApplied: 0, damageTaken: 0,
    },
    result: null, // { won, score, grade } on the end screen
  };
}

function stormFor(duelIndex) {
  return STORMS[duelIndex % STORMS.length];
}

export function startDuel(s, duelIndex) {
  const rival = RIVALS[duelIndex];
  const storm = stormFor(duelIndex);
  const wilds = 1 + (storm.id === 'WILD_TIDE' ? 1 : 0) + (hasRelic(s, 'wildseed') ? 1 : 0) + (setActive(s, 'WILD') ? 1 : 0);
  const shield = hasRelic(s, 'bedrock') ? 4 : 0;
  s.duel = {
    index: duelIndex,
    rival,
    storm,
    rivalHp: rival.hp,
    rivalMaxHp: rival.hp,
    rivalShield: 0,
    rivalBurn: null,
    intentIdx: 0,
    rack: drawRack(s.rng, RACK_SIZE, wilds),
    picked: [],
    lastElement: null,
    lastWord: null,
    surge: 0,
    echoSaved: null,
    linkChain: 0,
    redrawFree: hasRelic(s, 'luckydie'),
    castCount: 0,
  };
  s.playerShield = shield;
  s.screen = 'play';
  log(s, `Duel ${duelIndex + 1}: ${rival.name} — ${rival.title} (${rival.hp} HP)`);
  log(s, `Storm: ${storm.name} — ${storm.desc}`);
  if (shield > 0) log(s, `Bedrock Plate: +${shield} shield.`);
}

export function currentWord(s) {
  if (!s.duel) return '';
  return s.duel.picked.map((t) => (t.ch === '★' ? t.assigned : t.ch)).join('');
}

export function selectLetter(s, key) {
  if (!s.duel || s.screen !== 'play') return false;
  const k = key.toUpperCase();
  if (!/^[A-Z]$/.test(k)) return false;
  const rack = s.duel.rack;
  let tile = rack.find((t) => !t.selected && t.ch === k);
  if (tile) {
    tile.selected = true;
    s.duel.picked.push(tile);
    return true;
  }
  tile = rack.find((t) => !t.selected && t.ch === '★');
  if (tile) {
    tile.selected = true;
    tile.assigned = k;
    s.duel.picked.push(tile);
    return true;
  }
  return false;
}

export function clearSelection(s) {
  if (!s.duel) return;
  for (const t of s.duel.picked) { t.selected = false; t.assigned = null; }
  s.duel.picked = [];
}

function log(s, line) {
  s.log.push(line);
  if (s.log.length > 40) s.log.shift();
}

// Mastery: +1 effect per level for the element. Levels from casts (3 per level).
function masteryBonus(s, element) {
  return s.masteryLvl[element] || 0;
}

function relicBonus(s, id) {
  return hasRelic(s, id) ? 1 : 0;
}

// Pure evaluation of a word against the current duel state (used by the
// preview line and by hints). Does not mutate.
// Surge preview (pure): what multiplier would casting `element` get right now,
// and which chain branch it takes. castWord uses the branch to advance the
// chain state; evaluateWord uses the multiplier for the effective value.
function surgePreview(s, element) {
  const d = s.duel;
  if (!d) return { mult: 1, n: 1, branch: 'fresh' };
  let n;
  let branch;
  if (element === d.lastElement) { n = d.surge + 1; branch = 'same'; }
  else if (hasRelic(s, 'echo') && d.echoSaved && d.echoSaved.element === element) { n = d.echoSaved.n + 1; branch = 'echo'; }
  else { n = 1; branch = 'fresh'; }
  const mult = Math.max(n, (hasRelic(s, 'coil') || setActive(s, 'SURGE')) ? 2 : 1);
  return { mult, n, branch };
}

// Would forming `word` from the current rack need a wild tile?
function needsWild(s, word) {
  const d = s.duel;
  if (!d) return false;
  const counts = {};
  let wilds = 0;
  for (const t of d.rack) {
    if (t.ch === '★') wilds += 1;
    else counts[t.ch] = (counts[t.ch] || 0) + 1;
  }
  let used = 0;
  for (const ch of word) {
    if (counts[ch] > 0) counts[ch] -= 1;
    else if (wilds > 0) { wilds -= 1; used += 1; }
    else return false;
  }
  return used > 0;
}

// The single source of truth for what casting `word` does right now: the
// EFFECTIVE value after letters + length, mastery, relics, surge, link,
// storm and the rival's counter. Pure — it never mutates state, so the
// preview the player sees (and the hints rank by) is exactly what the cast
// deals or heals. WATER values are the heal; the counter never halves a heal.
export function evaluateWord(s, word) {
  const d = s.duel;
  const element = elementOf(word);
  let value = 0;
  for (const ch of word) value += letterValue(ch);
  value += word.length;
  value += masteryBonus(s, element);
  if (element === 'EMBER') value += relicBonus(s, 'cinder');
  if (element === 'STONE') {
    value += relicBonus(s, 'granite') * 2 + (word.length >= 5 ? relicBonus(s, 'quarry') * 2 : 0);
    if (setActive(s, 'STONE')) value += 2;
  }
  if (needsWild(s, word)) value += relicBonus(s, 'starchart') * 2;
  const sp = surgePreview(s, element);
  value *= sp.mult;
  let linked = false;
  let linkBonus = 0;
  if (d && d.lastWord && word[0] === d.lastWord[d.lastWord.length - 1]) {
    linked = true;
    linkBonus = 2 + relicBonus(s, 'chainlink') * 2 + (setActive(s, 'LINK') ? 2 : 0);
    value += linkBonus;
  }
  if (d) {
    const storm = d.storm;
    const horn = relicBonus(s, 'horn');
    if (storm.id === 'EMBER_STORM' && element === 'EMBER') value *= 2 + horn;
    if (storm.id === 'FROST' && element === 'STONE') value += 2 + horn;
    if (storm.id === 'DROUGHT' && element === 'WATER' && !hasRelic(s, 'rainvial')) value = Math.floor(value / 2);
    if (storm.id === 'INK_FLOOD' && element === 'WATER') value += 3;
  }
  const countered = d ? (element !== 'WATER' && element === d.rival.counter) : false;
  if (countered) value = Math.max(1, Math.floor(value / 2));
  if (element === 'WATER') value += relicBonus(s, 'tidepearl') * 2 + (setActive(s, 'WATER') ? 2 : 0);
  return { element, value, surge: sp.mult, linked, linkBonus, countered };
}

function applyDamageToRival(s, amount, what) {
  const d = s.duel;
  let left = amount;
  if (d.rivalShield > 0) {
    const absorbed = Math.min(d.rivalShield, left);
    d.rivalShield -= absorbed;
    left -= absorbed;
    log(s, `SHIELD absorbs ${absorbed}.`);
  }
  if (left > 0) {
    d.rivalHp -= left;
    s.stats.totalDamage += left;
    log(s, `${what} deals ${left}.`);
  }
  return left;
}

function applyDamageToPlayer(s, amount, what) {
  let left = amount;
  if (s.playerShield > 0) {
    const absorbed = Math.min(s.playerShield, left);
    s.playerShield -= absorbed;
    left -= absorbed;
    if (absorbed > 0) log(s, `Your SHIELD absorbs ${absorbed}.`);
  }
  if (left > 0) {
    s.playerHp -= left;
    s.stats.damageTaken += left;
    log(s, `${what} hits you for ${left}.`);
  }
  return left;
}

function healPlayer(s, amount, what) {
  const before = s.playerHp;
  s.playerHp = Math.min(PLAYER_HP, s.playerHp + amount);
  const healed = s.playerHp - before;
  if (healed > 0) {
    s.stats.totalHealed += healed;
    log(s, `${what} heals ${healed}.`);
  }
  return healed;
}

export function castWord(s) {
  const d = s.duel;
  if (!d || s.screen !== 'play') return { ok: false, reason: 'Not in a duel.' };
  const word = currentWord(s);
  if (word.length < 3) {
    log(s, 'Word too short — 3 letters or more.');
    return { ok: false, reason: 'Word too short.' };
  }
  if (!WORD_SET.has(word)) {
    log(s, `${word} is not in the lexicon.`);
    return { ok: false, reason: `${word} is not in the lexicon.` };
  }
  const ev = evaluateWord(s, word);
  // Mastery XP for the element.
  s.mastery[ev.element] += 1;
  if (s.mastery[ev.element] >= (s.masteryLvl[ev.element] + 1) * MASTERY_PER_LEVEL) {
    s.masteryLvl[ev.element] += 1;
    log(s, `${ev.element} mastery up — Lv ${s.masteryLvl[ev.element]}!`);
  }
  // Surge chain: same element as the last cast grows it; a different element
  // starts a fresh chain — unless Echo Stone saved the old one for a return.
  // evaluateWord already previewed this cast's multiplier (ev.surge); here
  // the chain state itself advances.
  const sp = surgePreview(s, ev.element);
  if (sp.branch === 'fresh') {
    if (hasRelic(s, 'echo') && d.lastElement !== null && d.surge >= 2) {
      d.echoSaved = { element: d.lastElement, n: d.surge };
    }
  } else {
    d.echoSaved = null;
  }
  d.surge = sp.n;
  const mult = ev.surge;
  // The effective value is ev.value (letters + length + mastery + relics,
  // surge, link, storm, counter — all in evaluateWord, the single source).
  const value = ev.value;
  let linkText = '';
  if (ev.linked) {
    d.linkChain += 1;
    s.stats.links += 1;
    s.stats.longestLink = Math.max(s.stats.longestLink, d.linkChain);
    if (hasRelic(s, 'knot')) healPlayer(s, 2, 'Word Knot');
    linkText = ` LINK x${d.linkChain} (+${ev.linkBonus})`;
  } else {
    d.linkChain = 0;
  }
  if (mult >= 2) s.stats.surgeCasts += 1;
  const countered = ev.countered;
  let dealt = 0;
  if (ev.element === 'WATER') {
    healPlayer(s, value, `${word} (${ELEMENT_VERB.WATER})`);
    if (hasRelic(s, 'coral')) { s.playerShield += 2; log(s, 'Coral Cup: +2 shield.'); }
  } else if (ev.element === 'EMBER') {
    dealt = applyDamageToRival(s, value, `${word} (${ELEMENT_VERB.EMBER})`);
    const ticks = 2 + relicBonus(s, 'ashbrand') + (setActive(s, 'EMBER') ? 1 : 0);
    d.rivalBurn = { dmg: 2, turns: ticks };
    s.stats.burnsApplied += 1;
    log(s, `BURN on ${d.rival.name}: 2/turn, ${ticks} turns.`);
    if (hasRelic(s, 'phoenix')) healPlayer(s, 1, 'Phoenix Feather');
    if (countered) log(s, 'COUNTERED — damage halved.');
  } else {
    dealt = applyDamageToRival(s, value, `${word} (${ELEMENT_VERB.STONE})`);
    if (countered) log(s, 'COUNTERED — damage halved.');
  }
  s.stats.wordsCast += 1;
  if (value > s.stats.bestValue) { s.stats.bestValue = value; s.stats.bestWord = word; }
  log(s, `${word} — ${ev.element} ${mult >= 2 ? `SURGE x${mult} ` : ''}${linkText} (${ELEMENT_VERB[ev.element]} ${ev.element === 'WATER' ? value : dealt})`);
  d.lastElement = ev.element;
  d.lastWord = word;
  d.castCount += 1;
  clearSelection(s);
  refillRack(s);
  if (d.rivalHp <= 0) { winDuel(s); return { ok: true, word, element: ev.element, value, dealt }; }
  rivalTurn(s);
  return { ok: true, word, element: ev.element, value, dealt };
}

export function refillRack(s) {
  const d = s.duel;
  // The cast's tiles are spent; draw a fresh rack of full size, keeping the
  // wild count the storm and relics grant.
  const wantWilds = 1 + (d.storm.id === 'WILD_TIDE' ? 1 : 0) + (hasRelic(s, 'wildseed') ? 1 : 0) + (setActive(s, 'WILD') ? 1 : 0);
  d.rack = drawRack(s.rng, RACK_SIZE, wantWilds);
  d.picked = [];
}

export function rivalTurn(s) {
  const d = s.duel;
  if (!d || s.screen !== 'play') return;
  // Burn ticks first (both sides).
  if (d.rivalBurn && d.rivalBurn.turns > 0) {
    d.rivalHp -= d.rivalBurn.dmg;
    d.rivalBurn.turns -= 1;
    log(s, `BURN ticks: ${d.rival.name} takes ${d.rivalBurn.dmg} (${d.rivalBurn.turns} left).`);
    if (d.rivalBurn.turns <= 0) d.rivalBurn = null;
    if (d.rivalHp <= 0) { winDuel(s); return; }
  }
  if (s.playerBurn && s.playerBurn.turns > 0) {
    applyDamageToPlayer(s, s.playerBurn.dmg, 'BURN');
    s.playerBurn.turns -= 1;
    if (s.playerBurn.turns <= 0) s.playerBurn = null;
    if (s.playerHp <= 0) { loseGame(s); return; }
  }
  // The rival's telegraphed intent.
  const intent = d.rival.cycle[d.intentIdx % d.rival.cycle.length];
  d.intentIdx += 1;
  if (intent.kind === 'HIT') {
    applyDamageToPlayer(s, intent.n, d.rival.name);
  } else if (intent.kind === 'HEAL') {
    d.rivalHp = Math.min(d.rivalMaxHp, d.rivalHp + intent.n);
    log(s, `${d.rival.name} heals ${intent.n}.`);
  } else if (intent.kind === 'SHIELD') {
    d.rivalShield += intent.n;
    log(s, `${d.rival.name} gains ${intent.n} shield.`);
  } else if (intent.kind === 'BURN') {
    s.playerBurn = { dmg: intent.n, turns: 1 };
    log(s, `${d.rival.name} burns you (${intent.n} next turn).`);
  }
  if (s.playerHp <= 0) loseGame(s);
}

export function redrawRack(s) {
  const d = s.duel;
  if (!d || s.screen !== 'play') return;
  if (d.redrawFree) {
    d.redrawFree = false;
    log(s, 'Lucky Die: free redraw.');
  } else {
    log(s, 'Redrew the rack — the rival strikes!');
    rivalTurn(s);
    if (s.screen !== 'play') return;
  }
  d.rack = drawRack(s.rng, RACK_SIZE, 1 + (d.storm.id === 'WILD_TIDE' ? 1 : 0) + (hasRelic(s, 'wildseed') ? 1 : 0) + (setActive(s, 'WILD') ? 1 : 0));
  d.picked = [];
}

function winDuel(s) {
  const d = s.duel;
  s.duelsWon += 1;
  log(s, `${d.rival.name} defeated!`);
  if (s.duelsWon >= RIVALS.length) { endGame(s, true); return; }
  openDraft(s);
}

export function openDraft(s) {
  const owned = new Set(s.relics.map((r) => r.id));
  const pool = RELICS.filter((r) => !owned.has(r.id));
  const offers = [];
  while (offers.length < 3 && pool.length > 0) {
    const at = Math.floor(s.rng() * pool.length);
    offers.push(pool.splice(at, 1)[0]);
  }
  s.draft = { offers };
  s.screen = 'draft';
}

export function pickRelic(s, i) {
  if (!s.draft || s.screen !== 'draft') return;
  const relic = s.draft.offers[i];
  if (!relic) return;
  const before = setCount(s, relic.set);
  s.relics.push(relic);
  if (before === 1) log(s, `SET BONUS: ${relic.set} 2/2 — ${SET_BONUS[relic.set]}!`);
  else log(s, `Took ${relic.name} — you own ${before + 1} ${relic.set}.`);
  s.draft = null;
  startDuel(s, s.duelsWon);
}

function scoreTotal(s) {
  const st = s.stats;
  const masteryTotal = (s.masteryLvl.WATER || 0) + (s.masteryLvl.EMBER || 0) + (s.masteryLvl.STONE || 0);
  return (
    60 * s.duelsWon +
    st.totalDamage +
    8 * st.wordsCast +
    15 * st.links +
    12 * st.surgeCasts +
    3 * Math.max(0, s.playerHp) +
    10 * s.relics.length +
    20 * masteryTotal
  );
}

export function gradeFor(score) {
  if (score >= GRADE_S) return 'S';
  if (score >= GRADE_A) return 'A';
  if (score >= GRADE_B) return 'B';
  return 'C';
}

function endGame(s, won) {
  const score = scoreTotal(s);
  s.result = { won, score, grade: gradeFor(score) };
  s.screen = 'end';
  log(s, won ? `Victory! Score ${score} — grade ${s.result.grade}.` : `Defeated. Score ${score} — grade ${s.result.grade}.`);
}

function loseGame(s) {
  endGame(s, false);
}

export { scoreTotal };
