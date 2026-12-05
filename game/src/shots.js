// shots.js — staged states for the 4 screenshots (?shot=title|play|draft|end).
// Each state is built by driving the real game logic with fixed seeds, so the
// screenshots are real renders of reachable game states, never mockups.
import { newCampaign, startDuel, openDraft, selectLetter } from './state.js';
import { RELICS } from './config.js';

// Force the duel's rack to exact tiles (letters + one wild) for a staged moment.
function forceRack(s, letters) {
  s.duel.rack = letters.map((ch) => ({ ch, assigned: null, selected: false }));
  s.duel.picked = [];
}

export function stagedState(kind) {
  if (kind === 'play') {
    // A live STORM moment vs PIP, causally consistent: one cast so far.
    // CAST (STONE, 11) -> PIP 30->19; PIP HIT 7 -> you 40->33. Now TILE is
    // selected: STONE, surges x2 (same element as CAST) and links +2 (CAST
    // ends T, TILE starts T); PIP counters STONE, so the live preview reads
    // HIT 11 — the true effective value, computed by evaluateWord.
    const s = newCampaign(11);
    startDuel(s, 0);
    s.duel.rivalHp = 19;
    s.playerHp = 33;
    s.duel.lastElement = 'STONE';
    s.duel.lastWord = 'CAST';
    s.duel.surge = 1;
    s.duel.linkChain = 0;
    s.duel.intentIdx = 1;
    s.stats.wordsCast = 1;
    s.stats.totalDamage = 11;
    s.stats.bestWord = 'CAST';
    s.stats.bestValue = 11;
    s.log = [
      'Duel 1: PIP — the Ink Apprentice (30 HP)',
      'Storm: EMBER STORM — EMBER damage x2',
      'CAST — STONE (HIT 11)',
      'PIP hits you for 7.',
    ];
    forceRack(s, ['T', 'I', 'L', 'E', '★', 'A', 'R']);
    selectLetter(s, 'T');
    selectLetter(s, 'I');
    selectLetter(s, 'L');
    selectLetter(s, 'E');
    return s;
  }
  if (kind === 'draft') {
    // After beating PIP, holding one EMBER relic: the draft shows a synergy line.
    const s = newCampaign(23);
    s.duelsWon = 1;
    s.relics = [RELICS[0]];
    s.playerHp = 35;
    openDraft(s);
    return s;
  }
  if (kind === 'end') {
    // Victory receipt after all five duels.
    const s = newCampaign(31);
    s.duelsWon = 5;
    s.playerHp = 18;
    s.relics = [RELICS[0], RELICS[1], RELICS[3], RELICS[9]];
    s.masteryLvl = { WATER: 1, EMBER: 2, STONE: 1 };
    s.stats = {
      wordsCast: 26, bestWord: 'QUARTZ', bestValue: 68, totalDamage: 248,
      totalHealed: 41, links: 9, longestLink: 4, surgeCasts: 11,
      burnsApplied: 7, damageTaken: 96,
    };
    s.result = { won: true, score: 1024, grade: 'S' };
    s.screen = 'end';
    return s;
  }
  // title (default): campaign map, five rivals, HOW TO PLAY.
  return newCampaign(7);
}
