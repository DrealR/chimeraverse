// The same people when they mean to be seen: nobody looks first, nobody waits, and a blow that is met is no reason to stop.
// Rule: only numbers and choices for the head in head.mjs. The body, the law, the light, the wind-ups and how late they see are the same for them as for everybody.
// press: a blow the other one took on the arms goes on into the next one. after: what they begin right out of a step aside or from behind their arms.
import {way} from './ways.mjs'
const quick=o=>way({near:3.4,out:4.5,circle:.5,pace:.07,wary:0,show:0,run:5,fly:.12,temper:.3,feint:0,eye:.2,press:true,flurry:.86,...o})
export const FAST=Object.freeze({
  // straight in, long rows, up after whoever flies off, round behind them, and light at the end of it
  deji:  quick({ward:.95,slip:.04,eye:.18,after:['rise','send'],phrases:{rise:6,swarm:5,behind:4,blast:3,own:2,onetwo:2}}),
  // the long way round, out of the air, and never where the blow is
  mei:   quick({near:6,out:9,circle:1.3,pace:.06,ward:.86,slip:.13,fly:.4,flurry:.7,after:['round','rise'],phrases:{dive:6,round:5,rise:4,past:2,own:2}}),
  reemy: quick({near:5,out:8,circle:.8,ward:.85,slip:.12,fly:.2,after:['rise','three'],phrases:{dash:4,rise:4,round:4,past:3,own:4}}),
  aster: quick({near:4.5,out:6,circle:.6,ward:.9,slip:.08,eye:.18,after:['send','round'],phrases:{round:5,dash:4,swarm:3,behind:3,blast:2,own:1}}),
  oro:   quick({near:3,out:3.5,circle:.2,pace:.05,ward:.85,slip:.03,temper:.9,flurry:.94,after:['three','crush'],phrases:{swarm:6,rise:3,dive:3,crush:2,grab:1,own:3}}),
  chai:  quick({near:3.4,out:3.4,circle:.1,ward:.6,slip:.05,after:['swarm','crush'],phrases:{swarm:5,rise:3,crush:3,own:3}}),
  ra:    quick({near:7,out:12,circle:.6,ward:.24,slip:.4,after:['blast','send'],phrases:{blast:5,round:3,light:2,behind:3,own:4}}),
  wizard:quick({near:7,out:12,circle:.7,ward:.24,slip:.36,fly:.4,after:['blast','rise'],phrases:{behind:4,dive:4,blast:2,own:4,hurl:1}})
})
