const counts = new Set(Array.from({length:22},(_,i)=>i+3))
export const cases={steady_brake:(k,m)=>Number(!m && counts.has(k))}
