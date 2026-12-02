// The game's rules and state, with no drawing and no browser in it: the dealt rounds, the
// letter slots, hearts, hints, the clock and the score. The renderer paints this state and the
// input layer calls these functions; nothing here knows about screens or keys.
import { BLENDS } from './words.js';
import { HEARTS, PICK, ROUND_SECONDS, ROUNDS_PER_GAME, SCORE } from './config.js';
import { shuffle } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_WON = 'won';
export const PHASE_LOST = 'lost';

export const ROUND_GUESSING = 'guessing';
export const ROUND_SOLVED = 'solved';
export const ROUND_FAILED = 'failed';

/** The rank a winning score earns, shown on the win screen. */
export function rankTitle(score) {
  if (score >= 1800) return 'Master Blendsmith';
  if (score >= 1400) return 'Senior Smelter';
  if (score >= 1000) return 'Journeyman Blender';
  return 'Apprentice Blender';
}

export function createGame(random) {
  const state = {
    phase: PHASE_TITLE,
    roundState: ROUND_GUESSING,
    roundIndex: 0,
    order: [],
    hearts: HEARTS,
    score: 0,
    streak: 0,
    /** One slot per letter of the blend: a letter, or null while empty. */
    slots: [],
    /** Revealed letters sit locked in their slots and cannot be erased. */
    locked: [],
    wrongInRound: 0,
    hintsUsed: 0,
    timeLeft: ROUND_SECONDS,
    feedback: '',
    /** 'info', 'good' or 'bad': how the feedback line is coloured. */
    feedbackKind: 'info',
    pointsEarned: 0,
    paused: false,
    /** True while the how-to-play panel is open over a paused game. */
    showHow: false,
  };

  function current() {
    return BLENDS[state.order[state.roundIndex]];
  }

  /** Deal a game: the picked blends of each tier, shuffled inside the tier, easy first. */
  function pickOrder() {
    const byTier = { easy: [], medium: [], hard: [] };
    for (let index = 0; index < BLENDS.length; index += 1) byTier[BLENDS[index].tier].push(index);
    const order = [];
    for (const tier of ['easy', 'medium', 'hard']) {
      shuffle(byTier[tier], random);
      order.push(...byTier[tier].slice(0, PICK[tier]));
    }
    return order;
  }

  function dealRound() {
    const word = current();
    state.slots = new Array(word.blend.length).fill(null);
    state.locked = new Array(word.blend.length).fill(false);
    state.wrongInRound = 0;
    state.hintsUsed = 0;
    state.timeLeft = ROUND_SECONDS;
    state.roundState = ROUND_GUESSING;
    state.feedback = 'Type the blend — the one word these two become.';
    state.feedbackKind = 'info';
  }

  function startGame() {
    state.order = pickOrder();
    state.roundIndex = 0;
    state.hearts = HEARTS;
    state.score = 0;
    state.streak = 0;
    state.phase = PHASE_PLAY;
    state.paused = false;
    state.showHow = false;
    dealRound();
  }

  function toTitle() {
    state.phase = PHASE_TITLE;
    state.paused = false;
    state.showHow = false;
    state.order = [];
    state.roundIndex = 0;
    state.slots = [];
    state.locked = [];
    state.feedback = '';
  }

  /** Reveal the leftmost letter still hidden; false when every letter already shows. */
  function revealNext() {
    const word = current();
    for (let index = 0; index < word.blend.length; index += 1) {
      if (!state.locked[index]) {
        state.locked[index] = true;
        state.slots[index] = word.blend[index];
        return true;
      }
    }
    return false;
  }

  function revealAll() {
    const word = current();
    for (let index = 0; index < word.blend.length; index += 1) {
      state.locked[index] = true;
      state.slots[index] = word.blend[index];
    }
  }

  /** Clear every typed (unlocked) letter, leaving revealed ones where they are. */
  function clearTyped() {
    for (let index = 0; index < state.slots.length; index += 1) {
      if (!state.locked[index]) state.slots[index] = null;
    }
  }

  function typeLetter(ch) {
    if (state.phase !== PHASE_PLAY || state.roundState !== ROUND_GUESSING || state.paused) return;
    const letter = String(ch).toUpperCase();
    if (!/^[A-Z]$/.test(letter)) return;
    for (let index = 0; index < state.slots.length; index += 1) {
      if (state.slots[index] === null) {
        state.slots[index] = letter;
        return;
      }
    }
  }

  function eraseLetter() {
    if (state.phase !== PHASE_PLAY || state.roundState !== ROUND_GUESSING || state.paused) return;
    for (let index = state.slots.length - 1; index >= 0; index -= 1) {
      if (state.slots[index] !== null && !state.locked[index]) {
        state.slots[index] = null;
        return;
      }
    }
  }

  /** How many letters of `guess` already sit in the right spot of `answer`. */
  function matchesInPlace(guess, answer) {
    let count = 0;
    for (let index = 0; index < answer.length; index += 1) {
      if (guess[index] === answer[index]) count += 1;
    }
    return count;
  }

  /** Blend the typed letters: right, and the round is solved; wrong, and a heart goes. */
  function submit() {
    if (state.phase !== PHASE_PLAY || state.roundState !== ROUND_GUESSING || state.paused) return;
    const word = current();
    if (state.slots.some((slot) => slot === null)) {
      state.feedback = `Fill every letter first — the blend is ${word.blend.length} letters long.`;
      state.feedbackKind = 'info';
      return;
    }
    const guess = state.slots.join('');
    if (guess === word.blend) {
      const secondsLeft = Math.ceil(state.timeLeft);
      const points = SCORE.base + SCORE.perLetter * word.blend.length
        + SCORE.perSecond * secondsLeft + (state.wrongInRound === 0 ? SCORE.firstTry : 0);
      state.score += points;
      state.pointsEarned = points;
      state.streak += 1;
      state.roundState = ROUND_SOLVED;
      state.feedback = `Correct! ${word.blend} — +${points} points`
        + `${state.wrongInRound === 0 ? ' (first try!)' : ''}. Press Enter for the next blend.`;
      state.feedbackKind = 'good';
      return;
    }
    state.wrongInRound += 1;
    state.hearts -= 1;
    state.streak = 0;
    clearTyped();
    if (state.hearts <= 0) {
      state.hearts = 0;
      revealAll();
      state.phase = PHASE_LOST;
      state.feedback = `The blend was ${word.blend}. The workshop closes.`;
      state.feedbackKind = 'bad';
      return;
    }
    const placed = matchesInPlace(guess, word.blend);
    revealNext();
    state.feedback = `Not the blend — ${placed} letter${placed === 1 ? '' : 's'} in the right spot.`
      + ' One letter is revealed; a heart is lost.';
    state.feedbackKind = 'bad';
  }

  /** Reveal one letter for points; never below a zero score. */
  function hint() {
    if (state.phase !== PHASE_PLAY || state.roundState !== ROUND_GUESSING || state.paused) return;
    if (!revealNext()) {
      state.feedback = 'Every letter is already showing — just type the blend!';
      state.feedbackKind = 'info';
      return;
    }
    state.score = Math.max(0, state.score - SCORE.hintCost);
    state.hintsUsed += 1;
    state.feedback = `Hint: a letter appears (−${SCORE.hintCost} pts).`;
    state.feedbackKind = 'info';
  }

  /** Step on from a solved or failed round: the next blend, or the win screen. */
  function confirm() {
    if (state.phase !== PHASE_PLAY) return;
    if (state.roundState !== ROUND_SOLVED && state.roundState !== ROUND_FAILED) return;
    state.roundIndex += 1;
    if (state.roundIndex >= ROUNDS_PER_GAME) {
      state.phase = PHASE_WON;
      return;
    }
    dealRound();
  }

  /** Run the round clock down; at zero the round is failed and the answer is shown. */
  function tick(dt) {
    if (state.phase !== PHASE_PLAY || state.roundState !== ROUND_GUESSING || state.paused) return;
    state.timeLeft -= dt;
    if (state.timeLeft > 0) return;
    state.timeLeft = 0;
    state.hearts -= 1;
    state.streak = 0;
    revealAll();
    const word = current();
    if (state.hearts <= 0) {
      state.hearts = 0;
      state.phase = PHASE_LOST;
      state.feedback = `Time! The blend was ${word.blend}. The workshop closes.`;
    } else {
      state.roundState = ROUND_FAILED;
      state.feedback = `Time! The blend was ${word.blend}. Press Enter for the next blend.`;
    }
    state.feedbackKind = 'bad';
  }

  function togglePause() {
    if (state.phase !== PHASE_PLAY || state.showHow) return;
    state.paused = !state.paused;
  }

  function openHow() {
    if (state.phase !== PHASE_PLAY) return;
    state.paused = true;
    state.showHow = true;
  }

  function closeHow() {
    state.showHow = false;
    state.paused = false;
  }

  return {
    state, current, startGame, toTitle, typeLetter, eraseLetter, submit, hint, confirm, tick,
    togglePause, openHow, closeHow,
  };
}
