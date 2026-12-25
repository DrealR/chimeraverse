# Play, point, pick

If you want to help, start with one thing you can see or hear. A first-time player can find a miss that a hundred tests overlook.

1. **Play.** From this folder run `node serve.mjs`. Open the address it prints. Pick one of the games. If fast movement or bright light bothers you, skip the picture and start with the test below.
2. **Point.** Say what you did, what you expected and what happened. Repeat it. Keep one small example without another person's name or messages.
3. **Pick.** Work on a copy. Change one thing. Play the same moment again, then try the nearest thing that used to work.
4. **Keep the check.** If the change helped, leave a test that fails on the old version and passes on the new one. If the result got worse, put the change aside and keep the example. Write down what a second player should try.

We call a round like this RSI. We improve the game and the way we check it together.

## Try a round without a screen

Run `node --test tests/tables.test.mjs`. Each small rule in it has a description in `src/lib.rt`, a table the game reads in `laws.mjs` and a separate answer in `cases.mjs`. The test asks both answers about every pair of numbers from 0 to 255.

Open `fight/beat/cases.mjs` in a spare copy. In the row for flying, change 15 to 14. Run the same command. The first disagreement tells you which rule and which two numbers to look at. Undo that one edit, then run it once more. You just checked the check.

The test checks each source fingerprint and compares every table entry with a separate answer. It also reads each `ensures` statement and checks every pair of inputs to which the statement applies. It fails if a condition never applies. A match leaves the picture, the original compiler and any formal proof to be checked separately.

## What to bring back

A small example, the result before and after, and one thing you still wonder about. Use original work or material you have permission to share. Keep private details out. Leave every player able to stop, keep the light gentle, and keep the same rules for everyone.
