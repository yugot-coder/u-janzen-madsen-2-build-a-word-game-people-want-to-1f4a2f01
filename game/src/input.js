// Keyboard and pointer input. Held keys are not needed here — every press is one action —
// so this layer only translates presses and clicks into calls on the game's rules.
import { PHASE_LOST, PHASE_PLAY, PHASE_TITLE, PHASE_WON, ROUND_GUESSING } from './rules.js';

export function createInput(game) {
  function confirmOrSubmit() {
    const state = game.state;
    if (state.roundState === ROUND_GUESSING) game.submit();
    else game.confirm();
  }

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const state = game.state;
    if (state.phase === PHASE_TITLE || state.phase === PHASE_WON || state.phase === PHASE_LOST) {
      if (event.code === 'Space' || event.code === 'Enter') {
        event.preventDefault();
        game.startGame();
      }
      return;
    }
    if (state.phase !== PHASE_PLAY) return;
    if (event.code === 'KeyP' || event.code === 'Escape') {
      game.togglePause();
      return;
    }
    if (state.paused) return;
    if (event.code === 'Enter') {
      event.preventDefault();
      confirmOrSubmit();
    } else if (event.code === 'Backspace') {
      event.preventDefault();
      game.eraseLetter();
    } else if (event.code === 'KeyH') {
      game.hint();
    } else if (/^Key[A-Z]$/.test(event.code)) {
      game.typeLetter(event.code.slice(3));
    }
  });

  // One delegated click handler for every button the page holds: the on-screen keys carry
  // data-key, the action and panel buttons carry data-action.
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-key],[data-action]');
    if (target === null) return;
    const state = game.state;
    if (target.dataset.key) {
      const key = target.dataset.key;
      if (state.phase !== PHASE_PLAY || state.paused) return;
      if (key === 'Enter') confirmOrSubmit();
      else if (key === 'Backspace') game.eraseLetter();
      else game.typeLetter(key);
      return;
    }
    const action = target.dataset.action;
    if (action === 'start') game.startGame();
    else if (action === 'hint') game.hint();
    else if (action === 'how') game.openHow();
    else if (action === 'new') game.startGame();
    else if (action === 'resume') {
      if (state.showHow) game.closeHow();
      else game.togglePause();
    }
  });
}
