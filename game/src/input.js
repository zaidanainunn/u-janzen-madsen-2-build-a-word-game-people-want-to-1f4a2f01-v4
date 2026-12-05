// input.js — keyboard + mouse. One job: turn events into state calls.
// Pure functions take (state, key) / (state, x, y) so probes can drive the
// game headlessly. No DOM here; main.js attaches the listeners.
import {
  castWord, clearSelection, newCampaign, pickRelic, redrawRack, selectLetter,
  startDuel,
} from './state.js';

export function handleKey(s, key) {
  if (s.screen === 'title') {
    if (key === 'Enter') startDuel(s, 0);
    return;
  }
  if (s.screen === 'end') {
    if (key === 'Enter') {
      const fresh = newCampaign((Date.now() % 2147483647) || 1);
      Object.keys(s).forEach((k) => delete s[k]);
      Object.assign(s, fresh);
    }
    return;
  }
  if (s.screen === 'draft') {
    if (key === '1' || key === '2' || key === '3') pickRelic(s, parseInt(key, 10) - 1);
    return;
  }
  // play screen
  if (key === 'Enter') {
    castWord(s); // it logs its own rejection reasons; nothing to add here
    return;
  }
  if (key === 'Backspace' || key === 'Escape') { clearSelection(s); return; }
  if (key === ' ') { redrawRack(s); return; } // SPACE redraws — 'r' is a letter, it must stay typable.
  if (/^[a-zA-Z]$/.test(key)) selectLetter(s, key.toUpperCase());
}

// Click coordinates are canvas pixels (1280x720). The rack tiles live in a
// known band; draft cards in three columns; everything else starts the duel.
export function handleClick(s, x, y) {
  if (s.screen === 'title') { startDuel(s, 0); return; }
  if (s.screen === 'end') {
    const fresh = newCampaign((Date.now() % 2147483647) || 1);
    Object.keys(s).forEach((k) => delete s[k]);
    Object.assign(s, fresh);
    return;
  }
  if (s.screen === 'draft') {
    if (y >= 240 && y <= 520) {
      if (x >= 100 && x < 460) pickRelic(s, 0);
      else if (x >= 480 && x < 840) pickRelic(s, 1);
      else if (x >= 860 && x < 1220) pickRelic(s, 2);
    }
    return;
  }
  // play screen: click a rack tile to select / deselect it.
  if (!s.duel) return;
  if (y >= 560 && y <= 624) {
    const idx = Math.floor((x - 400) / 64);
    if (idx >= 0 && idx < s.duel.rack.length) {
      const tile = s.duel.rack[idx];
      if (tile.selected) {
        tile.selected = false;
        tile.assigned = null;
        s.duel.picked = s.duel.picked.filter((t) => t !== tile);
      } else if (tile.ch !== '★') {
        selectLetter(s, tile.ch);
      }
      // A wild tile clicked directly does nothing — it takes its letter from typing.
    }
  }
}
