// What each one believes in, and what they would never do for it. It fits the line each of them has in folk.mjs.
// A habit (ways.mjs) is what somebody mostly does. A belief is what they do not break, not when it is dear, not when they are losing.
// Rule: every line of `never` is a thing you can see in a fight and a test can count. heads/head.mjs asks it before it moves; nothing in the body or in the law holds them to it. They do.
// Mass: none.
export const NEVER=Object.freeze({
  ground:'gives no ground: does not step back from anybody',
  behind:'does not strike a back: goes round until they are face to face',
  first: 'does not strike first at somebody who has just got up: they get their turn',
  straight:'does not come straight at you: always the long way round',
  last:  'does not spend the last of the light: some of it is for the way home',
  uneven:'does not go on when it has stopped being fair: lowers the hands until you have your breath',
  empty: 'does not strike at somebody who has no light left: waits until they have some',
  draws: 'does not draw a blade on open hands',
  blade: 'never carries a blade',
  feint: 'does not pretend: when the hand goes up, the blow comes',
  keeps: 'does not keep hold of somebody who pulls away',
  chases:'does not run after anybody',
  twice: 'is not caught by the same thing twice running',
  hides: 'does not step aside and does not cover up'
})
const holds=(says,stands,...never)=>Object.freeze({says,stands,never:Object.freeze(never)})
export const HOLDS=Object.freeze({
  chai:  holds('I am going to stand in front of you now. Then I am going to hit back.','for whoever is behind them','ground','behind','blade'),
  mei:   holds('Take my step. I can fly the long way.','for the one who has not had a turn','first','straight','blade'),
  ra:    holds('The first shot. I can spend it lighting the way home.','for what is fair','last','uneven','blade'),
  reemy: holds('Here, take mine. I will find more.','for the light being everybody’s','empty','draws'),
  deji:  holds('Hand me a stone. Give me a second, I will be one.','for what is real','feint','blade'),
  wizard:holds('You can let go whenever you like.','for everybody being free to go','keeps','chases','blade'),
  aster: holds('I will see it coming. I always do.','for paying attention','twice'),
  oro:   holds('Hit me properly this time.','for meaning it','hides')
})
export const NONE=holds('','')
export const holdsOf=kind=>HOLDS[kind]??NONE
