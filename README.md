# Blendwords

[![Build a Word Game People Want to Play](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Two words walk into the workshop. One word walks out.

**Blendwords** is a small, complete, original word game: each round shows two words and a
clue, and you type the single word they blend into — SMOKE + FOG = SMOG. Eight rounds, three
hearts, 45 seconds a round. A wrong blend costs a heart and reveals a letter; a hint costs 25
points; a first-try blend earns a bonus. Finish all eight rounds to win; lose all three hearts
and the workshop closes.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome — no install, no
network:

```
node serve.ts
# then open http://localhost:8080
```

Type letters or tap the on-screen keys. Enter blends, Backspace erases, H takes a hint,
P pauses.

## Layout

- `game/index.html` — the page shell
- `game/src/style.css` — the workshop look
- `game/src/words.js` — the blend book (42 blends, easy/medium/hard)
- `game/src/config.js` — rounds, hearts, clock and scoring
- `game/src/random.js` — the seeded deal
- `game/src/rules.js` — the game itself: rounds, slots, hearts, hints, clock, score
- `game/src/render.js` — the page, painted from the game's state
- `game/src/input.js` — keyboard and pointer input
- `game/src/shots.js` — the screenshot scenes behind `?shot=`
- `game/src/main.js` — boot and the one loop
- `main.ts` — the hand-in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — the game's own renders (title, mid-game, win, loss)

An entry for the [Build a Word Game People Want to Play](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) bounty on make.fun.
