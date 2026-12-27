// Why somebody is their own size again without having asked for it. A size is only held by somebody who is free: down, held, inside another or in deep water it goes.
export const why=(f,wet=0)=>f.out?'out':f.down>0?'down':f.heldBy?.length?'held':f.within>=0||f.joined?'inside':wet>.5?'wet':'over'
const LINES=Object.freeze({down:'Knocked down: back to your own size.',held:'Held: back to your own size.',inside:'In here you are your own size.',wet:'Deep water: back to your own size.'})
export const lostLine=e=>LINES[e?.why]??''
