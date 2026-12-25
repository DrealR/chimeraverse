// The air carries you like water carries a swimmer. Fast, it holds you hard. Slow, it lets you run on. And at the very end you do come to rest.
// v in m/s, back comes m/s². Real drag has a part that grows with the square of the speed, and a part that grows with the speed itself.
export const WATER=Object.freeze({rest:26,along:.9,square:.012,start:135,close:12,open:48}) // m/s², per s, per m, m/s² you gather way with, m and m: near somebody you fight it is all grip, this far off all glide
const ease=k=>(k=Math.max(0,Math.min(1,k)),k*k*(3-2*k))
export const drag=v=>WATER.rest+WATER.along*v+WATER.square*v*v
export const grip=(fighting,far)=>fighting?1-ease((far-WATER.close)/(WATER.open-WATER.close)):0 // 1 beside the one you fight, 0 in the open
export const rest=(v,g,quick)=>{const soft=Math.min(quick,drag(v));return soft+(quick-soft)*g} // never harder than the quick brake
export const way=(g,quick)=>{const soft=Math.min(quick,WATER.start);return soft+(quick-soft)*g}
