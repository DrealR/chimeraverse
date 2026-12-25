// How each one fights when nobody is at the controls. Change a number here and that person changes, nobody else.
// near: metres they like to stand at. out: how far they go after a phrase, m. circle: how much they go round, 0 to 1.5. pace: how soon they go again, 1 is usual, less is sooner.
// ward: how often they take a blow on their arms. slip: how often they are not there. feint, show, fly: how often. temper: how quickly being hit makes them hot.
// fills: how much light they like to have about them, 0 to 1: with less they let it gather while they look.
// wary: how long they look before they go, s. eye: how late they see, s. run: from this far they run, m. phrases: what they like to do, and how much.
export const PHRASES=Object.freeze({
  poke:   ['q'],
  onetwo: ['q','+q'],
  three:  ['q','+q','+q'],
  lift:   ['q','+q','+H^','+c','+q','+q','+Hv'],     // up, after them, and down again
  send:   ['q','+q','+H>','+c','+q'],                // off they go, and somebody goes after them
  crush:  ['Hv'],
  wound:  ['w>'],                                    // held back for half a second, then all of it
  uppers: ['H^','+c','+q','+q','+Hv'],
  jumpin: ['j','q','+q','+Hv'],
  feint:  ['f','q','+q','+H>'],                      // in, not yet, now
  counter:['g','q','+H>'],
  slip:   ['d/','q','+q','+H^','+c','+q'],
  past:   ['p','q'],                                 // at a run, and by them
  dash:   ['d>','q','+q','+H>'],                    // one long step in
  light:  ['d<','b'],
  beam:   ['b'],
  own:    ['o'],
  hurl:   ['t'],
  well:   ['l'],
  grab:   ['G'],
  // the long rows (fast.mjs)
  flurry: ['q','+q','+q'],                           // fist met fist: again, at once
  rise:   ['q','+q','+H^','+c','+q','+q','+Hv'],     // two that hold, up, after them, two more, and down
  swarm:  ['q','+q','+q','q','+q','+q','q','+q','+Hv'], // three times three, and after them each time
  behind: ['s','q','+q','+H^','+c','+q','+q','+Hv'], // gone, and there at their back
  round:  ['d/','q','+q','+q','q','+q','+H>'],
  dive:   ['j','q','+q','+Hv','q','+q','+H>'],
  blast:  ['q','+q','+H>','b']                       // off they go, and the light goes after them
})
export const way=(o)=>Object.freeze({near:6,out:12,fills:0,circle:.4,pace:1,ward:.3,slip:.25,feint:.1,show:.2,fly:.2,temper:.5,wary:.35,eye:.2,run:16,...o,phrases:Object.freeze(o.phrases)})
export const WAYS=Object.freeze({
  // stands in front of you, takes it on the arms and hits back, seldom and with all of it
  chai:  way({near:4.5,out:4.5,circle:.1,pace:1.15,ward:.72,slip:0,feint:.02,show:.16,fly:0,temper:.35,wary:.5,run:10,phrases:{counter:6,crush:4,wound:4,send:1.5,grab:1,own:1.5}}),
  // always going round, never where the blow is, and down on you out of the air
  mei:   way({near:10,out:17,circle:1.3,pace:.6,ward:0,slip:.74,feint:.14,show:.24,fly:.75,temper:.4,wary:.12,run:9,phrases:{jumpin:6,uppers:4,past:4,slip:3,lift:2,own:1.5}}),
  // far, still and patient. The light does it, and whoever comes close is sent away again
  ra:    way({near:26,out:36,circle:.4,pace:.95,ward:.2,slip:.36,feint:.02,show:.1,fly:.2,temper:.15,wary:.7,run:40,fills:.8,phrases:{beam:6,light:4,send:3,own:4}}),
  // in, and out, and in, never twice the same length
  reemy: way({near:8,out:19,circle:.65,pace:.62,ward:.12,slip:.34,feint:.3,show:.3,fly:.25,temper:.5,wary:.2,run:10,phrases:{feint:4,lift:4,past:4,three:3,dash:4,slip:2,own:1}}),
  // waits, watches, and has the answer, with whatever is in the hand. See deji.mjs
  deji:  way({near:7,out:9,circle:.25,pace:1.25,ward:.42,slip:.3,feint:0,show:.2,fly:.04,temper:.1,wary:.9,eye:.17,run:14,phrases:{hurl:4,counter:3,wound:3,uppers:3,own:3,onetwo:1}}),
  // high, slow, and never quite where the trouble is
  wizard:way({near:20,out:28,circle:.55,pace:1.3,ward:.16,slip:.3,feint:.3,show:.45,fly:.9,temper:.2,wary:.6,run:30,fills:.6,phrases:{well:6,hurl:3,own:4,feint:2,crush:1}}),
  // sees it coming, and cuts once
  aster: way({near:7,out:13,circle:.5,pace:1,ward:.5,slip:.5,feint:.16,show:.1,fly:.2,temper:.25,wary:.45,eye:.17,run:14,phrases:{poke:5,counter:3,dash:4,onetwo:3,slip:3,beam:1,own:1}}),
  // hit me properly this time: straight in, everything, again
  oro:   way({near:4,out:5,circle:.2,pace:.45,ward:0,slip:0,feint:.02,show:.36,fly:.15,temper:.95,wary:.04,run:8,phrases:{three:5,grab:4,crush:3,uppers:3,wound:2,lift:2,own:1.5}})
})
export const PLAIN=way({phrases:{onetwo:3,three:3,send:2,counter:2,slip:2,lift:1}})
export const wayOf=name=>{const k=String(name??'').toLowerCase().replace(/^the /,'').replace(/[’'].*$/,'').trim();return Object.hasOwn(WAYS,k)?{kind:k,way:WAYS[k]}:{kind:'plain',way:PLAIN}}
