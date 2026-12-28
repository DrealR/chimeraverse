// One order of work for the builder, the deck guide and the yard.
// Count ore on its way from the mine. Otherwise a courier picking up the
// ninth block could cause the first six to be spent on the wrong hull.
export const crewPlan=doc=>doc==='ship'||doc==='cradle'
export const strategies=Object.freeze({fly:'solo',ship:'ship',cradle:'cradle',rescue:'balanced'})
export const knownPlan=id=>typeof id==='string'&&Object.hasOwn(strategies,id)
export function cradleNext(s,side,p,c){
  if(s.sides[side].doctrine!=='cradle'&&s.sides[side].shipsBuilt<1)return false
  for(const ship of s.ships)if(!ship.destroyed&&ship.side===side&&ship.hasCradle)return false
  let metal=p.groundMetalKg+p.stockpile.metalKg,stone=p.groundStoneKg+p.stockpile.stoneKg
  if(metal>=c.CRADLE_METAL_KG&&stone>=c.CRADLE_STONE_KG)return true
  for(const f of s.fighters){
    if(f.side!==side||f.state!=='up'||f.zone!=='planet'||f.planet!==p.index)continue
    metal+=f.carry.metalKg;stone+=f.carry.stoneKg
  }
  return metal>=c.CRADLE_METAL_KG&&stone>=c.CRADLE_STONE_KG
}
