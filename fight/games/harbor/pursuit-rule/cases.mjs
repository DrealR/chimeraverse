const locals=new Set(Array.from({length:27},(_,n)=>n+3))
export const cases=Object.freeze({may_pursue:(n,other)=>Number(!other&&locals.has(n))})
