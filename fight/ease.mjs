// The kind rival. After it beats someone it eases off until that person wins a round,
// then it is back at full strength.
// It must still look like it is trying. So it thinks slower and shows more. It never aims worse.
export const PACE=4   // times as long between one move and the next, and as slow to raise its guard
export const TELL=2   // times as long to wind up a blade or to gather a beam in its hands
export const HOLD=1   // s it leaves you alone after you were down
export const LULL=20  // s it puts its beam away after each one. A beam costs a newcomer more than all its blades do

// Law: a round a person loses eases the rival. A round a person wins ends it. Any other round changes nothing.
// `was` is 0 or 1. `end` is 0 when only machines met, 1 when a person's side won and 2 when a person lost.
// Anything it does not know is full strength.
export const ease=(was,end)=>end===0?+(was===1):+(end===2)
// How a round ended, in those words. A person is a seat no machine is minding.
export const ending=(s,side)=>s.f.some(f=>!s.minds[f.i]&&f.side===side)?1:s.f.some(f=>!s.minds[f.i])?2:0
// Law: only a machine eases, and only while a person stands against it.
// A friend who came in flies a body that keeps its machine for later. While their hands move it (`flown`), it is a person.
export const mild=(s,i)=>s.easy===1&&!!s.minds[i]&&!s.flown?.[i]&&s.f.some(f=>!s.minds[f.i]&&f.side!==s.f[i].side)
