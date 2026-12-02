// Boot and the one loop: the clock ticks in fixed steps, the renderer paints what is there.
// The game moves between four phases: title, play, won and lost, with pause and how-to panels
// over play.
//
// ?seed=N fixes the dealt rounds. ?shot=start|play|end|over (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { PHASE_LOST, PHASE_WON, createGame } from './rules.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(createRandom(seed));
const renderer = createRenderer(document, game);
createInput(game);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let best = readBest();

/** Keep the best score once a game ends, and paint with it from then on. */
function refreshBest() {
  if ((game.state.phase === PHASE_WON || game.state.phase === PHASE_LOST)
    && game.state.score > best) {
    best = game.state.score;
    saveBest(best);
  }
}

function runShot(name) {
  stageShot(name, game);
  refreshBest();
  let painted = 0;
  function paint() {
    renderer.draw(best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    game.tick(dt);
    refreshBest();
    renderer.draw(best);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state.phase === 'play' && !game.state.paused) game.togglePause();
  });

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
