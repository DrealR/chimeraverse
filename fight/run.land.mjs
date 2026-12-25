// Coming down to your feet. Who hangs low over the ground and asks for nothing up there is let down onto it: the knees give, and the stick walks.
// Rule: everything here, and it is the only part of running that the fight itself knows. No clock, no dice: the same steps give the same landing.
// Metres and seconds. gap: how far the feet are over the floor. up: the wish to climb, -1 to 1. flat: speed over the ground.
export const LOW=4.2,PACE=34,TAKES=Object.freeze({calm:.32,fight:.9}),NEW=2.6 // less than a body's length; faster than this is flying on purpose; how long it is waited; how long after taking off you may hang low
// Seconds of waiting before the body is let down, or null: it stays in the air.
export function letsDown({gap,wet=false,up=0,rising=0,boost=false,flat=0,since=99,busy=false,limp=false,fight=false,above=0,near=true}){
  if(wet||busy||limp||boost||up>.05||rising>3||!(gap<LOW)||flat>=PACE)return null
  // In a fight the one who has their opponent up there stays up there too.
  if(fight&&near&&above>3)return null
  if(gap<.35)return since>1?TAKES.calm:null // as it always was: feet on the floor
  return since>NEW?(fight?TAKES.fight:TAKES.calm):null
}
// What keeps somebody in the air: a blow, a guard, a light that is being loaded or poured, somebody in the hands or in whose hands they are.
export const busyIn=(f,u)=>!!(f.grip?.piece||u.pull||u.push||u.bear||f.act||f.guard>=0||f.draw||f.seam||f.hold||f.heldBy?.length||f.charging||f.gather||f.step||u.stroke||u.power||u.guard||f.fist&&(f.fist.move||f.fist.dodge||f.fist.rush||f.fist.reel>0||f.fist.phase==='wind'))
