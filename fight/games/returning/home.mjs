// A rival can crowd a pilot for a whole fight. Wait for an opening first.
// After three seconds a pilot can ask for their own loose blade under pressure.
// The arena still decides reach, cost, injury, capture and whether a hand is free.
export const PATIENCE=3
export function callBack(D,f,seat){
  if(f.i===seat||f.out)return false
  if(f.arms.calls>=0)return true
  if(D.armed(f))return false
  if(D.wants(f))return true
  const t=D.things[f.i]
  if(t?.kind!=='saber'||t.owner!==f.i||t.by>=0||!(t.age>=PATIENCE)||!D.may(f,t))return false
  return t.n // zero is a real blade number
}
