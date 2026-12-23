# Chimeraverse

A sky fight over a city that really breaks: walls crack where they are hit, and what nothing holds up any more comes down. It runs in your browser from plain files, with no build step and nothing to install but Node.

> **Bright, moving light.** Beams, sparks and breaking glass fill the screen. The games limit how often the picture flashes, but that is not a promise that they are safe for you. If flashing light can make you unwell, please take care, or leave this one out.

## Play

    node serve.mjs

Open the address it prints (http://localhost:8080). You need Node 22 or newer and a browser with WebGL2. This copy was tried with Node 25 and Chrome on a Mac.

There are three games behind the front door.

- **Fight above the city.** One person against a computer rival. Fly, strike, throw, beam. You can also type what you want to do.
- **Two players.** Team up or face each other on one screen. If the second seat stays empty for five seconds, the computer steps in. A second player can take over with one button press.
- **Settle It.** A question with two sides. Everybody who types a word fights for theirs. A pretend crowd plays too.

The front door can also be played with one button: any key, a tap, or any button on a controller.

## Controls

**Fight above the city.** Hold Space (or the gold pin, or any button on a controller) to go in, or press Skip.

| | Keyboard and mouse | Controller |
|---|---|---|
| Fly | W A S D | left stick |
| Up, down | Space, C | A, B (✕, ○) |
| Go fast | Shift | click the left stick |
| Look | right drag, or Q and E | right stick |
| Strike | drag, or the arrow keys | right trigger |
| Guard | F | left trigger |
| Beam, well, hurl, step | 1, 2, 3, 4 | RB, Y, X, click the right stick (R1, △, □) |
| Gather light | hold G | hold LB (L1) |
| Grab | J | |
| Fly to another world | O | Menu (Options) |
| Talk, sound, chalk view | T, M, P | |

On a touch screen your left thumb flies, a flick on the right strikes, and the rest are buttons.

**Two players**

| | Left half of the keyboard | Right half | Controller |
|---|---|---|---|
| Move | W A S D | arrow keys | left stick |
| Strike | F | L | A (✕) |
| Grab | G | K | X (□) |
| Beam | R | O | Y (△) |
| Hurl | T | I | B (○) |
| Guard | C | J | left trigger |
| Up, down | E, Q | P, ; | RB, LB (R1, L1) |
| Step, well | X, Z | N, M | click the left stick, the right stick |
| Go fast | left Shift | right Shift | right trigger |
| Pause | Esc | Backspace | Menu (Options) |

**Settle It.** Type `1` or `2` to pick a side, then a word: strike, beam, grab, guard, dodge, spin, up, down.

## What is in each folder

- `fight/` the solo fight, and the rules every fight here uses. `arena.mjs` is the fight, `law.mjs` decides what still stands, `clash.mjs` is one blow, `same.mjs` is our own arithmetic.
- `two/` local play for two people.
- `settle/` Settle It.
- `city/` the smooth city that is drawn over the blocks.
- `matter/` stone, glass, metal, air and light, with measured numbers and where they come from.
- `laws/` eleven small laws. Each one stands alone, with its test beside it.
- `title/` the front door.
- `tests/` checks on the whole box.

The laws: `way` finds the best way across any map (it has a page to play with, at `/laws/way/`). `powers` says what one power does to another. `armory` turns a drawing into a weapon with weight and balance. `bloom` is two beams meeting. `crack` is a blow strong enough to break the music. `structures` says how big a thing can get before its own weight brings it down. `carve` makes a solid from flat drawings. `voice` gives a body its sound. `feed` turns what people do into growth. `call` hears who you are talking to. `deed` is a signed list of what was done, which anybody can check.

## How it stays honest

- **The same moves give the same city.** Browsers do not agree on the last digits of `sin`, `exp` and their kin, and two seconds later that is a different fight. So the game brings its own, built only from sums the language promises to do the same way everywhere. `tests/everywhere.test.mjs` plays the same fights with the machine's arithmetic knocked slightly off, and on a Mac also in Safari's engine, and compares every second.
- **Nothing gets lost.** The work a blow does on a wall, the speed it gives the rubble and the heat it leaves have to add up to what the fighter put in. The tests add it up.
- **Nobody is held up by nothing.** After every break the city is asked again which blocks still reach the ground.
- **Small rules are checked whole.** For each of 65,536 pairs of inputs the tests compare the written rule, the game’s table and a separate answer. They also check each promise written over the rule wherever it applies. This is a finite replay.

## Tests

    npm test

It needs nothing but Node. Some tests play whole fights, so give it several minutes. A dozen of them can also ask whether your computer is quick enough. They only do that when you want it: `SPEED=1 npm test`.

## Want to help?

[Play, point, pick](RSI.md) walks you through one small change and how to check it. You can try it with the picture turned off.

## What does not work yet

- Two people have to share one screen. There is no play between two homes.
- It has not been tried on every phone, browser or controller. A slow graphics chip will struggle.
- The picture is not checked bit for bit between devices. Only the fight is.
- Two tables came from tools that are not in this box: how the computer's fighters choose (`fight/minds.tables.mjs`), and what most people do in a fight (`fight/awaken.common.mjs`).
- `Containerfile` is there for people who like containers. It has not been built from this copy.

## Licence

MIT. Take it, change it, make your own: the licence says you can. See [LICENSE](LICENSE).

## Thanks

To Jason Michalas, whose HALFLIGHT showed that a whole drawn stroke can be a move, and to everybody whose measurements and papers this stands on. They are listed in [THIRD-PARTY.md](THIRD-PARTY.md).

Made by Reemy and the Chimeraverse builders.
