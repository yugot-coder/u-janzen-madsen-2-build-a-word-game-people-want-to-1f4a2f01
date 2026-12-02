// The screenshot scenes behind ?shot=start|play|end|over. Each one plays the real rules
// forward from a fresh game with the seeded deal, so the frame is what a short game really
// looks like and the same seed always gives the same frame. No scene cheats: every guess goes
// through the same submit() a player’s keypress would.
import { ROUNDS_PER_GAME } from './config.js';

/** Solve the current round by typing its blend and blending it. */
function solveCurrent(game) {
  const word = game.current();
  for (const letter of word.blend) game.typeLetter(letter);
  game.submit();
}

/**
 * Make one wrong guess that cannot be right: type Z into every empty slot. No blend in the
 * book holds a Z, so the joined guess is always wrong, however many letters are revealed.
 */
function wrongGuess(game) {
  const empty = game.state.slots.filter((slot) => slot === null).length;
  for (let index = 0; index < empty; index += 1) game.typeLetter('Z');
  game.submit();
}

/** Type the first `count` letters of the answer into the slots still empty. */
function typeAnswerPrefix(game, count) {
  const word = game.current();
  let typed = 0;
  for (let index = 0; index < word.blend.length && typed < count; index += 1) {
    if (game.state.slots[index] === null) {
      game.typeLetter(word.blend[index]);
      typed += 1;
    }
  }
}

/**
 * Set the game to the named scene (start, play, end or over; any other name is start).
 * start shows the title; play a mid-game round after one solve and one miss; end a won game;
 * over a game lost on three wrong blends.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    game.startGame();
    solveCurrent(game);
    game.confirm();
    wrongGuess(game);
    typeAnswerPrefix(game, 3);
    return;
  }
  if (name === 'end') {
    game.startGame();
    for (let round = 0; round < ROUNDS_PER_GAME; round += 1) {
      solveCurrent(game);
      game.confirm();
    }
    return;
  }
  if (name === 'over') {
    game.startGame();
    for (let miss = 0; miss < 3; miss += 1) wrongGuess(game);
    return;
  }
  // start (or anything else): the title screen, game untouched.
}
