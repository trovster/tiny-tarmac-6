![Tiny Tarmac: At the Circus, a red truck with a giraffe in the cage on its back drives past a red and white big top](public/assets/img/og-image.jpg)

# Tiny Tarmac: At the Circus

> **Trouble at the big top.**

[![Play Tiny Tarmac: At the Circus](play-the-game.svg)](https://tiny-tarmac-circus.games.trovster.com)
<br>
[Find out more](https://games.trovster.com/tiny-tarmac-circus/)

The show must go on. Clowns to the left, cannon to the right. Return the escaped animals to their cages, one at a time: a lion, a heavy and slow elephant and a giraffe that sticks out of the top and wobbles.

Part of the Tiny Tarmac series, after [Tiny Tarmac](https://github.com/trovster/tiny-tarmac), [2](https://github.com/trovster/tiny-tarmac-2) and [3](https://github.com/trovster/tiny-tarmac-3), with the same truck and the same top-down driving.

## How to play

Follow the arrow to the animal that has got out, stop beside it and it climbs into the cage on the back. Then stop in the ring outside its cage to let it off. As soon as one is home, the next is missing.

- **The lion** bolts if you drive up to it fast, twice before it tires. Creep up on it instead. It is easily thrown off.
- **The elephant** doesn't run and is hard to shake off, but it is heavy: slow to get going, and slow to stop.
- **The giraffe** sticks out of the top. Its neck swings as you turn, and a second swerve before it has settled can tip it off: watch the wobble gauge. It is too tall for the bunting across the roads, so go round.

**Clowns to the left, cannon to the right.** The clowns throw custard pies, which cover the windscreen. The human cannonball stops the truck and throws off anything lighter than an elephant. Both aim at where you are heading, so when you see the target on the road, brake or turn.

A hard knock throws the animal off, and you have to go back for it. Whatever you flatten goes on the bill: a cone is £5, an elephant's tub £20, a string of bunting £50, a popcorn cart £150 and a lamppost £250.

There are three stars a show: get everybody home, beat the bot's time, and let nobody fall off. There are five shows, and finishing one opens the next.

| Show | Animals |
| --- | --- |
| Rehearsal | Lion, elephant |
| Matinee | Giraffe, lion, elephant |
| Big Parade | Elephant, giraffe, lion, giraffe, at sunset |
| Night Show | Lion, giraffe, elephant, lion, giraffe, at night |
| Snow Show | Two of each, in the snow |

| | Keyboard | Touch |
| --- | --- | --- |
| Steer | ← → or A D | Pads, bottom left (or a thumbstick, in the pause menu) |
| Drive / brake and reverse | ↑ ↓ or W S | Pedals, bottom right |
| Handbrake | Space | Pedal |
| Horn | H | Tap the screen |
| Lights on or off | L | – |
| Reset to the nearest road | R | Button |
| Pause / mute | P or Escape / M | Buttons |

It plays on iPhones, iPads and desktops, and works offline once it has loaded.

## Develop

```bash
npm install
npm run dev          # http://localhost:5173/
npm test             # the ground, the truck, the animals, the pies and cannon, the traffic and the bot
npm run build
node tests/play.mjs  # the bot works every show and reports its time
```

`?unlock` opens every show, `?shift=3` starts one, and `?touch=1` shows the touch controls on a desktop. While developing, 1, 2 and 3 fetch a lion, an elephant and a giraffe.

Three.js, TypeScript and Vite; every model is built in code. The simulation draws nothing, so the tests replay whole shows:

- `src/world/Lot.ts` is the map, one character for each 10 m tile, with the walls, cages, tents, bunting, lamps, tubs, carts and cones.
- `src/game/Shift.ts` has the shows and the rules, `Animal.ts` the runaways and the giraffe's neck, `Shots.ts` the pies and the cannon, `Traffic.ts` the rest of the circus, and `Bot.ts` the driver who sets the times to beat and plays behind the title.
- `src/world/Scenery.ts`, `Tents.ts` and `Performers.ts` draw the circus, and `src/models.ts` the truck, the animals and the traffic.

Where the animals hide comes from each show's `seed`. After changing a seed, an animal or the map, run `node tests/play.mjs` and set the show's `par` a little above the bot's time.

See `docs/artwork.md` to regenerate the icons, logo and launch images (`npm run artwork`).
