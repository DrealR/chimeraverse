// One game. Whatever the field of thirty can do to a wall, a beam or a body, every other fight can do too.
// A new law of the world is switched on here, once, and the city, the duel and two at one screen all have it.
// one-rule.test.mjs fails when somebody starts a fight without it.
export const RULE=Object.freeze({
  whole:true,grabs:true,might:true, // a body with weight that holds, throws and is thrown
  force:true,wakes:true,dives:true,seas:true, // pull, push, getting up again, the way down, the water
  beamContest:true,braced:true,takeover:3, // two beams lean on each other, and both stand to it
  walls:true,shade:true, // who is flung goes through the wall, and a wall between you takes the beam first
})
