// Four small rules for a feeling. Every number is a whole one from 0 to 255, and so is every answer.
//   fade: a feeling gets less in every step, and always reaches nothing.
//   grow: something is added. Never more than 255.
//   pass: what somebody beside you feels comes over to you. Never as much as they feel, so it can never go round in a circle and grow.
//   shock: how much a sound of this loudness frightens somebody this many metres away. Further away is never worse.
const {min,max,floor}=Math
export const fade=a=>a-floor((a+47)/48)
export const grow=(a,b)=>min(255,a+max(0,b))
export const LESS=26,SHARE=8 // what is lost on the way from one to the next, and at most this much comes over in one step
export const pass=(mine,theirs)=>theirs<=mine+LESS?mine:mine+min(SHARE,theirs-LESS-mine)
export const shock=(loud,metres)=>{const v=floor(loud*24/(metres+12));return v<7?0:min(255,v)}
