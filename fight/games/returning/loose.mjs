// Both colours of the core go out when a loose blade cools.
// Three steel cubes and a bronze collar can still be found on the floor.
import {paints} from '../../city.mjs'
export function showLoose(view,t,wheel){
  const at=d=>t.x.map((v,k)=>v+t.d[k]*d)
  if(t.lit===false){
    for(let i=0;i<4;i++)view.cube?.(...at(i*.072),i===3?.108:.082,0,0,0,1,i===3?paints.bronze:paints.steel,0)
    return
  }
  const c=wheel(t.from>=0?t.from:0),tip=at(1.95)
  view.glow(t.x,tip,.145,9,...c.map(v=>v*1.65),.9)
  view.glow(t.x,tip,.046,9,2.35,2.25,2.1,.96)
}
