// render.js — canvas drawing only. No game logic, no DOM.
// INK & EMBER v4 "STORM". v4 readability fixes (from the OpenCode browser
// review of live v3) are marked [V4] below:
//  [V4-1] Title HOW TO PLAY: larger type (17px) + looser leading (28px).
//  [V4-2] Title subtitle brightened (#d5dbe8) so it reads on the dark ground.
//  [V4-3] NEXT label is a badge INSIDE the rival card, clear of its top edge.
//  [V4-4] Storm banner text has breathing room (pill sized to the text).
//  [V4-5] HP values sit on dark chips ABOVE their bars; labels never overlap.
//  [V4-6] Footer + event log larger (14px) and brighter (#d5dbe8).
import {
  ELEMENT_COLOR, ELEMENT_DESC, ELEMENT_VERB, GRADE_A, GRADE_S, H, PLAYER_HP,
  RIVALS, STORMS, W,
} from './config.js';
import { currentWord, evaluateWord } from './state.js';
import { topWords } from './hints.js';

const INK = '#10141f';
const PANEL = '#1a2138';
const PANEL2 = '#232c47';
const PARCH = '#f2e8d5';
const PARCH_DIM = '#d5dbe8'; // [V4-2] [V4-6] bright body text on dark ground
const MUTED = '#aab3c5';
const GOLD = '#e8c15a';
const EMBER = '#ff7a2f';
const WATER = '#4fa8d8';
const GREEN = '#57b25e';
const RED = '#e05a4f';
const DARK_CHIP = '#0a0e18';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'normal', family = "Georgia, 'Times New Roman', serif") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

const SANS = "Verdana, 'DejaVu Sans', sans-serif";

// [V4-5] HP block: label + value chip on one row, bar on the next row.
// The value never sits on the bar, and the label never touches it.
function hpBlock(ctx, x, y, w, label, value, max, color) {
  text(ctx, label, x, y + 14, 13, PARCH_DIM, 'left', 'bold', SANS);
  const chipW = 78;
  rr(ctx, x + w - chipW, y, chipW, 20, 6);
  ctx.fillStyle = DARK_CHIP;
  ctx.fill();
  text(ctx, `${value}/${max}`, x + w - chipW / 2, y + 15, 14, '#ffffff', 'center', 'bold', SANS);
  rr(ctx, x, y + 26, w, 14, 7);
  ctx.fillStyle = DARK_CHIP;
  ctx.fill();
  const frac = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  if (frac > 0) {
    rr(ctx, x, y + 26, Math.max(14, w * frac), 14, 7);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function tag(ctx, x, y, str, bg, fg, size = 12) {
  ctx.font = `bold ${size}px ${SANS}`;
  const w = ctx.measureText(str).width + 18;
  rr(ctx, x - w / 2, y, w, 22, 11);
  ctx.fillStyle = bg;
  ctx.fill();
  text(ctx, str, x, y + 15, size, fg, 'center', 'bold', SANS);
  return w;
}

function logLines(log, maxChars = 38) {
  return log.slice(-12).map((line) => (line.length > maxChars ? line.slice(0, maxChars - 1) + '…' : line));
}

// Layered geometric emblem portrait: hood + eyes + one rival mark.
function drawPortrait(ctx, cx, cy, r, rival, idx) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#141a2e';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = rival.color;
  ctx.stroke();
  // Hood: an arc over the top.
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.15, r * 0.62, Math.PI, 0);
  ctx.fillStyle = rival.color;
  ctx.fill();
  // Face: two eyes.
  ctx.fillStyle = PARCH;
  ctx.beginPath();
  ctx.arc(cx - r * 0.24, cy - r * 0.05, r * 0.09, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.24, cy - r * 0.05, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  // Rival mark below the eyes.
  ctx.fillStyle = rival.color;
  if (idx === 0) { // PIP: ink drop
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.55);
    ctx.arc(cx, cy + r * 0.32, r * 0.16, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
  } else if (idx === 1) { // MIRA: mask bar
    rr(ctx, cx - r * 0.42, cy + r * 0.18, r * 0.84, r * 0.16, r * 0.08);
    ctx.fill();
  } else if (idx === 2) { // VOSS: shield
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.55);
    ctx.lineTo(cx + r * 0.3, cy + r * 0.2);
    ctx.lineTo(cx + r * 0.3, cy - r * 0.05);
    ctx.lineTo(cx - r * 0.3, cy - r * 0.05);
    ctx.lineTo(cx - r * 0.3, cy + r * 0.2);
    ctx.closePath();
    ctx.fill();
  } else if (idx === 3) { // ASH: flame
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.1);
    ctx.quadraticCurveTo(cx + r * 0.3, cy + r * 0.25, cx, cy + r * 0.5);
    ctx.quadraticCurveTo(cx - r * 0.3, cy + r * 0.25, cx, cy - r * 0.1);
    ctx.fill();
  } else { // NYX: crescent
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.25, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141a2e';
    ctx.beginPath();
    ctx.arc(cx + r * 0.14, cy + r * 0.18, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function render(ctx, s) {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  if (s.screen === 'title') renderTitle(ctx, s);
  else if (s.screen === 'play') renderPlay(ctx, s);
  else if (s.screen === 'draft') renderDraft(ctx, s);
  else renderEnd(ctx, s);
}

function renderTitle(ctx, s) {
  text(ctx, 'INK & EMBER', W / 2, 66, 58, PARCH, 'center', 'bold');
  // [V4-2] Subtitle brightened so it reads on the dark ground.
  text(ctx, 'A word duel — outwit five rivals, ride the storm', W / 2, 100, 17, PARCH_DIM, 'center', 'normal', SANS);
  // Campaign map: five rival cards in a row.
  const cardW = 216;
  const gap = 16;
  const x0 = (W - (cardW * 5 + gap * 4)) / 2;
  const cardY = 128;
  const cardH = 196;
  RIVALS.forEach((rival, i) => {
    const x = x0 + i * (cardW + gap);
    rr(ctx, x, cardY, cardW, cardH, 12);
    ctx.fillStyle = i === s.duelsWon ? PANEL2 : PANEL;
    ctx.fill();
    ctx.lineWidth = i === s.duelsWon ? 3 : 1;
    ctx.strokeStyle = i === s.duelsWon ? GOLD : '#31405f';
    ctx.stroke();
    drawPortrait(ctx, x + cardW / 2, cardY + 58, 40, rival, i);
    text(ctx, rival.name, x + cardW / 2, cardY + 126, 20, PARCH, 'center', 'bold');
    text(ctx, rival.title, x + cardW / 2, cardY + 146, 12, MUTED, 'center', 'normal', SANS);
    text(ctx, `${rival.hp} HP · COUNTERS ${rival.counter}`, x + cardW / 2, cardY + 166, 12, PARCH_DIM, 'center', 'bold', SANS);
    if (i === s.duelsWon) {
      // [V4-3] NEXT is a badge INSIDE the card, below the portrait, clear
      // of the card's top edge — never touching the card border.
      tag(ctx, x + cardW / 2, cardY + cardH - 30, 'NEXT · DUEL ' + (s.duelsWon + 1), GOLD, '#14161f', 11);
    } else if (i < s.duelsWon) {
      tag(ctx, x + cardW / 2, cardY + cardH - 30, 'DEFEATED', '#31405f', PARCH_DIM, 11);
    }
  });
  // Storm legend.
  const storm = STORMS[s.duelsWon % STORMS.length];
  text(ctx, `NEXT STORM: ${storm.name} — ${storm.desc}`, W / 2, 352, 15, GOLD, 'center', 'bold', SANS);
  // HOW TO PLAY — [V4-1] larger type (17px) + looser leading (28px).
  const hx = 96;
  const hw = W - 2 * hx;
  rr(ctx, hx, 376, hw, 216, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  text(ctx, 'HOW TO PLAY', hx + 24, 408, 20, PARCH, 'left', 'bold');
  const rules = [
    'Type letters to build a word — ENTER casts it.',
    'Vowels are WATER (heal) · J Q X Z K are EMBER (burn) · the rest are STONE (hit). The FIRST letter sets the element.',
    'Same element twice in a row: SURGE x2, x3… A word starting with the last letter of the last word: LINK +2.',
    'Read the rival\u2019s NEXT move — hit, heal, shield or burn — and play around it.',
    'Win a duel to draft a relic. Beat all five rivals. SPACE redraws the rack (the rival strikes).',
  ];
  rules.forEach((rule, i) => {
    text(ctx, `•  ${rule}`, hx + 24, 440 + i * 28, 17, PARCH_DIM, 'left', 'normal', SANS);
  });
  text(ctx, '3,327 WORDS  ·  18 RELICS  ·  5 RIVALS', W / 2, 628, 14, MUTED, 'center', 'bold', SANS);
  text(ctx, 'ENTER — begin the campaign', W / 2, 668, 18, PARCH, 'center', 'bold', SANS);
}

function renderPlay(ctx, s) {
  const d = s.duel;
  const rival = d.rival;
  // Top bar: duel label left, storm banner centre, player HP right.
  text(ctx, `DUEL ${d.index + 1}/5 — ${rival.name}`, 24, 30, 16, PARCH, 'left', 'bold', SANS);
  // [V4-4] Storm banner: pill sized to its text, with breathing room.
  const stormLabel = `STORM: ${d.storm.name} — ${d.storm.desc}`;
  ctx.font = `bold 15px ${SANS}`;
  const bannerW = ctx.measureText(stormLabel).width + 40;
  rr(ctx, W / 2 - bannerW / 2, 10, bannerW, 34, 17);
  ctx.fillStyle = '#3a2f10';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  text(ctx, stormLabel, W / 2, 33, 15, GOLD, 'center', 'bold', SANS);
  // [V4-5] Player HP: label + value chip above the bar, never on it.
  hpBlock(ctx, W - 224, 8, 200, 'YOU', Math.max(0, s.playerHp), PLAYER_HP, GREEN);
  if (s.playerShield > 0) text(ctx, `SHIELD ${s.playerShield}`, W - 224, 66, 12, '#8fb8d8', 'left', 'bold', SANS);
  if (s.playerBurn) text(ctx, `BURN ${s.playerBurn.dmg}/turn (${s.playerBurn.turns} left)`, W - 224, 66, 12, EMBER, 'left', 'bold', SANS);

  // Left column: rival panel (x 24–300). Tall enough to hold the portrait,
  // HP, counter, intent panel and mastery rows inside it.
  const lx = 24;
  const lw = 276;
  rr(ctx, lx, 70, lw, 470, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  drawPortrait(ctx, lx + lw / 2, 130, 46, rival, d.index);
  text(ctx, rival.name, lx + lw / 2, 208, 22, PARCH, 'center', 'bold');
  text(ctx, rival.title, lx + lw / 2, 230, 12, MUTED, 'center', 'normal', SANS);
  // [V4-5] Rival HP: value chip above the bar.
  hpBlock(ctx, lx + 16, 244, lw - 32, 'RIVAL HP', Math.max(0, d.rivalHp), d.rivalMaxHp, RED);
  text(ctx, `COUNTERS ${rival.counter}`, lx + lw / 2, 312, 13, ELEMENT_COLOR[rival.counter], 'center', 'bold', SANS);
  if (d.rivalShield > 0) text(ctx, `SHIELD ${d.rivalShield}`, lx + lw / 2, 334, 12, '#8fb8d8', 'center', 'bold', SANS);
  if (d.rivalBurn) text(ctx, `BURN ${d.rivalBurn.dmg}/turn (${d.rivalBurn.turns} left)`, lx + lw / 2, 334, 12, EMBER, 'center', 'bold', SANS);
  // Intent panel: the rival's telegraphed next move + its 3-step cycle.
  const next = rival.cycle[d.intentIdx % rival.cycle.length];
  text(ctx, `NEXT: ${next.kind} ${next.n}`, lx + lw / 2, 372, 20, GOLD, 'center', 'bold', SANS);
  const cycleText = rival.cycle.map((c) => `${c.kind} ${c.n}`).join(' → ');
  text(ctx, cycleText, lx + lw / 2, 396, 12, PARCH_DIM, 'center', 'normal', SANS);
  // Mastery pips (left column bottom): bars + text kept apart, never overlapping.
  text(ctx, 'MASTERY', lx + 16, 428, 12, MUTED, 'left', 'bold', SANS);
  ['WATER', 'EMBER', 'STONE'].forEach((el, i) => {
    const y = 446 + i * 26;
    text(ctx, el, lx + 16, y + 12, 12, ELEMENT_COLOR[el], 'left', 'bold', SANS);
    rr(ctx, lx + 88, y, 64, 10, 5);
    ctx.fillStyle = DARK_CHIP;
    ctx.fill();
    const frac = (s.mastery[el] % 3) / 3;
    if (frac > 0) {
      rr(ctx, lx + 88, y, Math.max(10, 64 * frac), 10, 5);
      ctx.fillStyle = ELEMENT_COLOR[el];
      ctx.fill();
    }
    text(ctx, `Lv ${s.masteryLvl[el]} (${s.mastery[el] % 3}/3)`, lx + 164, y + 12, 12, PARCH_DIM, 'left', 'normal', SANS);
  });
  // Centre column: word display, rack, hints, LINK meter (x 320–920).
  const cx = 320;
  const cw = 600;
  const word = currentWord(s);
  const ev = word.length >= 1 ? evaluateWord(s, word) : null;
  text(ctx, word || '—', cx + cw / 2, 130, 44, PARCH, 'center', 'bold');
  if (ev && word.length >= 1) {
    const el = ev.element;
    const preview = `${el} · ${ELEMENT_VERB[el]} ${ev.value}${ev.surge >= 2 ? ` · SURGE x${ev.surge}` : ''}${ev.linked ? ` · LINK +${ev.linkBonus}` : ''}`;
    tag(ctx, cx + cw / 2, 150, preview, ELEMENT_COLOR[el], '#14161f', 13);
  } else {
    text(ctx, ELEMENT_DESC.WATER + ' · ' + ELEMENT_DESC.EMBER + ' · ' + ELEMENT_DESC.STONE, cx + cw / 2, 168, 13, MUTED, 'center', 'normal', SANS);
  }
  // LINK meter + word history strip.
  text(ctx, `LINK CHAIN x${d.linkChain}${d.lastWord ? ` — last: ${d.lastWord}` : ''}`, cx + cw / 2, 216, 14, GOLD, 'center', 'bold', SANS);
  // Hints: top formable words with values.
  const hints = topWords(s, 3);
  text(ctx, 'BEST WORDS', cx, 252, 12, MUTED, 'left', 'bold', SANS);
  hints.forEach((h, i) => {
    text(ctx, `${h.word} — ${h.element} ${h.value}`, cx, 276 + i * 22, 14, PARCH_DIM, 'left', 'normal', SANS);
  });
  // Elements reference: the rule the player needs mid-duel, filling the
  // centre column between the hints and the rack.
  rr(ctx, cx, 350, cw, 150, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  text(ctx, 'ELEMENTS — the FIRST letter decides', cx + 20, 376, 13, GOLD, 'left', 'bold', SANS);
  const elementRows = [
    ['WATER', WATER, 'Vowels — heal you'],
    ['EMBER', EMBER, 'J Q X Z K — burn the rival'],
    ['STONE', '#cbb98a', 'The rest — hit the rival'],
  ];
  elementRows.forEach(([name, color, desc], i) => {
    const y = 402 + i * 26;
    ctx.fillStyle = color;
    ctx.fillRect(cx + 20, y - 11, 14, 14);
    text(ctx, name, cx + 44, y + 1, 13, color, 'left', 'bold', SANS);
    text(ctx, desc, cx + 130, y + 1, 13, PARCH_DIM, 'left', 'normal', SANS);
  });
  text(ctx, 'Same element twice: SURGE x2, x3… · Word starts with last letter: LINK +2', cx + 20, 490, 13, PARCH_DIM, 'left', 'normal', SANS);
  // Rack tiles (click band: y 560–624, x 400 + i*64 — keep in sync with input.js).
  d.rack.forEach((tile, i) => {
    const tx = 400 + i * 64;
    const ty = 560;
    rr(ctx, tx, ty, 56, 64, 8);
    ctx.fillStyle = tile.selected ? GOLD : PANEL2;
    ctx.fill();
    ctx.lineWidth = tile.selected ? 3 : 1;
    ctx.strokeStyle = tile.selected ? '#fff2cf' : '#31405f';
    ctx.stroke();
    const shown = tile.ch === '★' ? (tile.assigned || '★') : tile.ch;
    text(ctx, shown, tx + 28, ty + 40, 26, tile.selected ? '#14161f' : PARCH, 'center', 'bold', SANS);
    if (tile.ch === '★') text(ctx, 'WILD', tx + 28, ty + 58, 9, tile.selected ? '#14161f' : MUTED, 'center', 'bold', SANS);
  });
  // Cast feedback: the last log line, large, under the rack.
  const lastLog = s.log[s.log.length - 1] || '';
  text(ctx, lastLog, cx + cw / 2, 668, 15, PARCH_DIM, 'center', 'normal', SANS);
  // Right column: event log + stats (x 940–1256).
  const rx = 940;
  const rw = 316;
  rr(ctx, rx, 70, rw, 330, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  text(ctx, 'EVENT LOG', rx + 16, 96, 13, GOLD, 'left', 'bold', SANS);
  // [V4-6] Event log: larger (14px), brighter text.
  logLines(s.log).forEach((line, i) => {
    text(ctx, line, rx + 16, 122 + i * 20, 14, PARCH_DIM, 'left', 'normal', SANS);
  });
  rr(ctx, rx, 416, rw, 244, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  text(ctx, 'STATS', rx + 16, 442, 13, GOLD, 'left', 'bold', SANS);
  const st = s.stats;
  const statLines = [
    `Duels won ${s.duelsWon}/5`,
    `Words cast ${st.wordsCast}`,
    `Damage dealt ${st.totalDamage}`,
    `Healed ${st.totalHealed}`,
    `Links ${st.links} (best x${st.longestLink})`,
    `Surge casts ${st.surgeCasts}`,
    `Burns ${st.burnsApplied}`,
    `Best word ${st.bestWord || '—'}${st.bestWord ? ` (${st.bestValue})` : ''}`,
    `Relics ${s.relics.length}/18`,
  ];
  statLines.forEach((line, i) => {
    text(ctx, line, rx + 16, 470 + i * 20, 14, PARCH_DIM, 'left', 'normal', SANS);
  });
  // Footer: controls — [V4-6] larger (14px) and brighter.
  text(ctx, 'TYPE letters · ENTER cast · SPACE redraw (rival strikes) · BACKSPACE clear', W / 2, 700, 14, PARCH_DIM, 'center', 'normal', SANS);
}

function renderDraft(ctx, s) {
  text(ctx, 'CHOOSE A RELIC', W / 2, 90, 34, PARCH, 'center', 'bold');
  text(ctx, `Duel ${s.duelsWon + 1} falls — take one relic before the next rival`, W / 2, 124, 15, PARCH_DIM, 'center', 'normal', SANS);
  s.draft.offers.forEach((relic, i) => {
    const x = 100 + i * 380;
    const y = 170;
    const w = 340;
    const h = 320;
    rr(ctx, x, y, w, h, 12);
    ctx.fillStyle = PANEL;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ELEMENT_COLOR[relic.set] || GOLD;
    ctx.stroke();
    tag(ctx, x + w / 2, y + 18, relic.set + ' SET', ELEMENT_COLOR[relic.set] || GOLD, '#14161f', 12);
    text(ctx, relic.name, x + w / 2, y + 90, 24, PARCH, 'center', 'bold');
    text(ctx, relic.desc, x + w / 2, y + 130, 15, PARCH_DIM, 'center', 'normal', SANS);
    const owned = s.relics.filter((r) => r.set === relic.set).length;
    const synergy = owned === 1
      ? `You own 1 ${relic.set} — this makes 2/2!`
      : owned >= 2
        ? `You own ${owned} ${relic.set} — set bonus active.`
        : `First ${relic.set} relic — one more wakes the set.`;
    text(ctx, synergy, x + w / 2, y + 170, 13, GOLD, 'center', 'bold', SANS);
    text(ctx, `Press ${i + 1} or click`, x + w / 2, y + h - 24, 13, MUTED, 'center', 'normal', SANS);
  });
  text(ctx, 'SET BONUS (own 2 of a set): EMBER burn +1 tick · WATER heals +2 · STONE +2 damage · SURGE starts x2 · LINK +2 · WILD +1 wild', W / 2, 560, 13, MUTED, 'center', 'normal', SANS);
}

function renderEnd(ctx, s) {
  const r = s.result;
  const px = 340;
  const pw = 600;
  rr(ctx, px, 70, pw, 560, 14);
  ctx.fillStyle = PANEL;
  ctx.fill();
  text(ctx, r.won ? 'VICTORY' : 'DEFEAT', W / 2, 140, 44, r.won ? GOLD : RED, 'center', 'bold');
  text(ctx, r.won ? 'All five rivals fall. The ink is yours.' : 'The rivals keep the ink — this time.', W / 2, 172, 15, PARCH_DIM, 'center', 'normal', SANS);
  text(ctx, `SCORE ${r.score}`, W / 2, 232, 30, PARCH, 'center', 'bold', SANS);
  text(ctx, `GRADE ${r.grade}`, W / 2, 282, 26, GOLD, 'center', 'bold', SANS);
  const st = s.stats;
  const masteryTotal = s.masteryLvl.WATER + s.masteryLvl.EMBER + s.masteryLvl.STONE;
  const rows = [
    ['Duels won', `${s.duelsWon}/5`],
    ['Words cast', `${st.wordsCast}`],
    ['Best word', st.bestWord ? `${st.bestWord} (${st.bestValue})` : '—'],
    ['Total damage', `${st.totalDamage}`],
    ['Total healed', `${st.totalHealed}`],
    ['Links made', `${st.links}`],
    ['Longest LINK chain', `x${st.longestLink}`],
    ['Surge casts', `${st.surgeCasts}`],
    ['Burns applied', `${st.burnsApplied}`],
    ['Relics owned', `${s.relics.length}/18`],
    ['Mastery levels', `${masteryTotal}`],
    ['HP left', `${Math.max(0, s.playerHp)}/${PLAYER_HP}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 322 + i * 24;
    text(ctx, label, px + 40, y, 15, PARCH_DIM, 'left', 'normal', SANS);
    text(ctx, value, px + pw - 40, y, 15, PARCH, 'right', 'bold', SANS);
  });
  text(ctx, 'ENTER — new campaign', W / 2, 676, 16, PARCH_DIM, 'center', 'bold', SANS);
  void GRADE_A;
  void GRADE_S;
}
