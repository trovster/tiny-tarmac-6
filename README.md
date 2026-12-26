![Tiny Tarmac 6: The Circus](public/assets/img/og-image.jpg)

# Tiny Tarmac 6

> **Trouble at the big top.**

[![Play Tiny Tarmac 6](play-the-game.svg)](https://tiny-tarmac-6.games.trovster.com)
<br>
[Find out more](https://games.trovster.com/tiny-tarmac-6/)

The show must go on. Clowns to the left, cannon to the right. Return the escaped animals to their cages, one at a time: a lion, a heavy and slow elephant and a giraffe that sticks out of the top and wobbles.

Part of the Tiny Tarmac series, after [Tiny Tarmac](https://github.com/trovster/tiny-tarmac), [2](https://github.com/trovster/tiny-tarmac-2) and [3](https://github.com/trovster/tiny-tarmac-3), with the same truck and the same top-down driving.

**Status:** not built yet. The repository, icons, launch images, social card and deployment are set up; the page shows the logo and "Coming soon".

## Develop

```bash
npm install
npm run dev          # http://localhost:5173/
npm test             # the brand files exist and agree
npm run build
npm run artwork      # icons, logo, social card and launch images: see docs/artwork.md
```

TypeScript and Vite. When the game is built it will use three.js, as the others do; copy the engine from [Tiny Tarmac 3](https://github.com/trovster/tiny-tarmac-3).
