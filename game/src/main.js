// main.js — boot: canvas, state, input wiring, event-driven redraw.
// INK & EMBER v4 "STORM". No animation loop: the canvas redraws on events only.
import { newCampaign } from './state.js';
import { render } from './render.js';
import { handleClick, handleKey } from './input.js';
import { stagedState } from './shots.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const seed = parseInt(params.get('seed') || '20261205', 10);
const shot = params.get('shot');

const game = shot ? stagedState(shot) : newCampaign(seed);

function draw() {
  render(ctx, game);
}

window.addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
  handleKey(game, e.key);
  draw();
});

canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (canvas.width / r.width);
  const y = (e.clientY - r.top) * (canvas.height / r.height);
  handleClick(game, x, y);
  draw();
});

draw();

// Debug/test hook (also used by the live playtest probe): exposes the live
// state and a redraw so a test can inspect and steer the game.
window.__game = { state: game, draw };
