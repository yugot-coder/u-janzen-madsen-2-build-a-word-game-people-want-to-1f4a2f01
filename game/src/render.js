// Drawing only — well, painting the DOM: the game's state in, the page's text, slots, keyboard
// and panels out. It never changes the rules; it only shows them. The overlay panels carry the
// how-to-play, the win and the loss, so every screen a screenshot can catch explains the game.
import {
  PHASE_LOST, PHASE_PLAY, PHASE_TITLE, PHASE_WON,
  ROUND_FAILED, ROUND_GUESSING, ROUND_SOLVED, rankTitle,
} from './rules.js';
import { HEARTS, ROUND_SECONDS, ROUNDS_PER_GAME, SCORE } from './config.js';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

const HOW_TO = `
  <h2>HOW TO PLAY</h2>
  <ul>
    <li>Each round shows <b>TWO words</b> and a clue.</li>
    <li>Type the <b>ONE word</b> they blend into. SMOKE + FOG = <b>SMOG</b>.</li>
    <li><b>${ROUNDS_PER_GAME} rounds · ${HEARTS} hearts · ${ROUND_SECONDS} seconds</b> a round.</li>
    <li>A wrong blend costs a heart — and <b>reveals a letter</b>.</li>
    <li>Hint (−${SCORE.hintCost} pts) reveals a letter. First-try blends earn +${SCORE.firstTry}.</li>
  </ul>
  <h2>CONTROLS</h2>
  <ul>
    <li>Type letters or tap the keys · <b>Enter</b> blends · <b>Backspace</b> erases</li>
    <li><b>H</b> hint · <b>P</b> pause</li>
  </ul>`;

export function createRenderer(doc, game) {
  const $ = (id) => doc.getElementById(id);
  const ui = {
    round: $('round-label'),
    timerFill: $('timer-fill'),
    score: $('score'),
    hearts: $('hearts'),
    wordA: $('word-a'),
    wordB: $('word-b'),
    wordOut: $('word-out'),
    clue: $('clue'),
    slots: $('slots'),
    feedback: $('feedback'),
    keyboard: $('keyboard'),
    overlay: $('overlay'),
    panel: $('panel'),
    status: $('status'),
  };

  // The on-screen keyboard is built once; its keys never change.
  for (const row of KEY_ROWS) {
    const rowEl = doc.createElement('div');
    rowEl.className = 'krow';
    for (const letter of row) {
      const key = doc.createElement('button');
      key.className = 'key';
      key.type = 'button';
      key.textContent = letter;
      key.dataset.key = letter;
      rowEl.appendChild(key);
    }
    ui.keyboard.appendChild(rowEl);
  }
  const wideRow = doc.createElement('div');
  wideRow.className = 'krow';
  for (const [label, key] of [['BLEND ⏎', 'Enter'], ['⌫ ERASE', 'Backspace']]) {
    const button = doc.createElement('button');
    button.className = 'key wide';
    button.type = 'button';
    button.textContent = label;
    button.dataset.key = key;
    wideRow.appendChild(button);
  }
  ui.keyboard.appendChild(wideRow);

  let lastSlots = '';
  let lastOverlay = '';

  function drawSlots(state) {
    const signature = state.slots.map((slot, i) => (slot === null ? '-' : slot) + (state.locked[i] ? '!' : '')).join('');
    if (signature === lastSlots) return;
    lastSlots = signature;
    ui.slots.textContent = '';
    for (let index = 0; index < state.slots.length; index += 1) {
      const slot = doc.createElement('div');
      slot.className = 'slot'
        + (state.locked[index] ? ' revealed' : state.slots[index] === null ? '' : ' typed');
      slot.textContent = state.slots[index] ?? '';
      ui.slots.appendChild(slot);
    }
  }

  function titlePanel(best) {
    return `
      <h1>BLEND<span>WORDS</span></h1>
      <p class="tagline">Two words walk into the workshop. One word walks out.</p>
      ${HOW_TO}
      <button type="button" data-action="start">▶ Start blending</button>
      <p class="best-line">Best score: ${best} · Press Space or click to start</p>`;
  }

  function howPanel() {
    return `
      <h1>BLEND<span>WORDS</span></h1>
      ${HOW_TO}
      <button type="button" data-action="resume">Resume</button>`;
  }

  function pausedPanel() {
    return `
      <h1>PAUSED</h1>
      <p class="tagline">The furnace waits for you.</p>
      <button type="button" data-action="resume">Resume</button>`;
  }

  function wonPanel(state, best) {
    return `
      <h1>WORKSHOP <span>COMPLETE!</span></h1>
      <p class="tagline">You blended all ${ROUNDS_PER_GAME} words.</p>
      <p class="big">Score ${state.score}</p>
      <p class="rank">${rankTitle(state.score)}</p>
      <p class="sub">Best score: ${best}</p>
      <button type="button" data-action="start">↻ Blend again</button>`;
  }

  function lostPanel(state, best) {
    const word = game.current();
    return `
      <h1>THE WORKSHOP <span>CLOSES</span></h1>
      <p class="tagline">Out of hearts after ${state.roundIndex + 1} of ${ROUNDS_PER_GAME} rounds.</p>
      <p class="big">Score ${state.score}</p>
      <p class="sub">The blend was <b>${word ? word.blend : ''}</b> · Best score: ${best}</p>
      <button type="button" data-action="start">↻ Try again</button>`;
  }

  /** Paint one frame from the game's state; cheap enough to call every animation frame. */
  function draw(best) {
    const state = game.state;
    ui.score.textContent = `Score ${state.score}`;
    ui.hearts.textContent = '♥'.repeat(state.hearts) + '♡'.repeat(Math.max(0, HEARTS - state.hearts));
    ui.round.textContent = state.order.length > 0
      ? `Round ${Math.min(state.roundIndex + 1, ROUNDS_PER_GAME)} / ${ROUNDS_PER_GAME}`
      : `Round 1 / ${ROUNDS_PER_GAME}`;
    const fraction = Math.max(0, state.timeLeft / ROUND_SECONDS);
    ui.timerFill.style.width = `${Math.round(fraction * 100)}%`;
    ui.timerFill.classList.toggle('low', state.timeLeft <= 10 && state.roundState === ROUND_GUESSING);

    if (state.order.length > 0) {
      const word = game.current();
      ui.wordA.textContent = word.a;
      ui.wordB.textContent = word.b;
      // Once a round ends (solved, timed out, or the game is over) the blend itself shows
      // in the out-ingot; while guessing it stays a question mark.
      ui.wordOut.textContent = state.roundState === ROUND_SOLVED || state.roundState === ROUND_FAILED
        || state.phase === PHASE_WON || state.phase === PHASE_LOST
        ? word.blend : '?';
      ui.clue.textContent = `“${word.clue}”`;
    } else {
      ui.wordA.textContent = 'SMOKE';
      ui.wordB.textContent = 'FOG';
      ui.wordOut.textContent = '?';
      ui.clue.textContent = '“hazy air hanging over a city”';
    }
    drawSlots(state);
    ui.feedback.textContent = state.feedback;
    ui.feedback.className = state.feedbackKind;
    ui.status.textContent = state.feedback;

    let overlay = '';
    if (state.phase === PHASE_TITLE) overlay = `title:${best}`;
    else if (state.phase === PHASE_WON) overlay = `won:${state.score}:${best}`;
    else if (state.phase === PHASE_LOST) overlay = `lost:${state.score}:${state.roundIndex}:${best}`;
    else if (state.showHow) overlay = 'how';
    else if (state.paused) overlay = 'paused';
    if (overlay !== lastOverlay) {
      lastOverlay = overlay;
      if (overlay === '') {
        ui.overlay.classList.add('hidden');
      } else {
        ui.overlay.classList.remove('hidden');
        if (overlay.startsWith('title:')) ui.panel.innerHTML = titlePanel(best);
        else if (overlay === 'how') ui.panel.innerHTML = howPanel();
        else if (overlay === 'paused') ui.panel.innerHTML = pausedPanel();
        else if (overlay.startsWith('won:')) ui.panel.innerHTML = wonPanel(state, best);
        else if (overlay.startsWith('lost:')) ui.panel.innerHTML = lostPanel(state, best);
      }
    }
  }

  return { draw };
}
