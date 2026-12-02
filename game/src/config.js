// Every tuning number in one place: the shape of a game, its clock and its scoring. Nothing
// here depends on the screen size or on any one round.
export const ROUNDS_PER_GAME = 8;
export const HEARTS = 3;
export const ROUND_SECONDS = 45;

/** How many blends of each difficulty a game deals, in that order: easy first, hard last. */
export const PICK = { easy: 3, medium: 3, hard: 2 };

export const SCORE = {
  /** Points for any correct blend. */
  base: 100,
  /** Extra points per letter of the blend. */
  perLetter: 5,
  /** Extra points per second left on the clock when the blend lands. */
  perSecond: 2,
  /** Bonus for solving a round on the first try. */
  firstTry: 50,
  /** What one hint costs, taken from the score (never below zero). */
  hintCost: 25,
};

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'blendwords.best';
