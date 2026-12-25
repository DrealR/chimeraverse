// The one you fight reads the fight. It wants it even: the more it is hit without an answer the quicker, braver and more careful it gets,
// and when it lands too much it gives you room. Nobody gets stronger or faster by this. It only decides sooner or later.
// gave, took: blows it landed and blows it took, lately (they fade). mild: you lost, so the next one is gentle (ease.mjs).
const clamp=k=>Math.max(0,Math.min(1,k)),mix=(a,b,k)=>a+(b-a)*k
export const FADE=9 // s: after this long a blow counts about a third
export const keen=(gave,took,mild=false)=>{const k=clamp(.42+.85*(took-gave)/(took+gave+2.5));return mild?Math.min(k,.2):k}
export const rest=(k,r)=>mix(1.9,.38,k)+mix(1.1,.3,k)*r // s until it tries again
export const plan=(k,r)=>r<mix(.5,.12,k)?0:r<mix(.85,.4,k)?1:r<mix(1,.8,k)?2:3 // how many more blows it means to add when the first one lands
export const cover=k=>mix(.05,.4,k) // how often it sees a blow coming and lifts its arms
export const answer=k=>mix(.8,.1,k) // s after it was hit before it hits back
export const fade=dt=>1-dt/FADE
