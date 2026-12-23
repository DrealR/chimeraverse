// Sabers of Chimera. The colour is the grade. Light has three primaries, and there is one saber of each, ever.
const NAMES=['red','green','blue']
// * What one grain of each light carries, in electronvolts: 1240 over the wavelength in nanometres (660, 532, 450).
export const GRAIN=Object.freeze({red:1240/660,green:1240/532,blue:1240/450})
export function grade(light){
  if(!Array.isArray(light)||light.length!==3||light.some(v=>!Number.isFinite(v)||v<0))throw new RangeError('A light is red, green and blue')
  const top=Math.max(...light);if(!(top>0))throw new RangeError('A saber that is off has no colour')
  const on=light.map(v=>v/top).filter(v=>v>.02);return on.length===1?1:on.length===2&&Math.min(...on)>.98?2:3
}
export const primary=light=>grade(light)===1?NAMES[light.findIndex(v=>v>0&&v===Math.max(...light))]:null
// Making one. The drawing was lost in three parts, and something you made yourself has to go into it.
export function forge(world,{who,light,drawing=0,work}={}){
  const no=why=>({ok:false,why,world}),first=primary(light)
  if(first&&world.made.some(s=>primary(s.light)===first))return no(`There is one ${first} saber, and somebody holds it.`)
  if(!(drawing>=3))return no('Part of the drawing is still lost.');if(!work)return no('It needs something you made yourself.')
  return {ok:true,world:{...world,made:[...world.made,Object.freeze({who,light:[...light],work})]}}
}
// Joules for each square metre of new surface. * steel and ice are near measured values. The rest are first guesses.
const TOUGH={flesh:5e3,fire:0,water:0,ice:10,stone:100,sand:0,metal:1e5,air:0,light:0,lightning:0,rubber:1e4,wood:1e4},LIMIT={1:Infinity,2:5e4,3:6e3},HEAT=40 // a blade of light burns far more than a crack would need
export function cut({light,body,area,bears=false,meets=null}){
  const g=grade(light),cost=TOUGH[body]*area*HEAT;if(!Number.isFinite(cost))throw new RangeError('Nothing is made of that')
  if(meets){const h=grade(meets);return {through:false,cost:0,hurt:0,pushes:g<h,pushed:g>h}} // blade on blade: they hold, and the higher grade walks forward
  if(bears)return {through:false,cost,hurt:1/(2+g),pushes:false} // the few who can live through it still pay with armour
  return {through:TOUGH[body]<=LIMIT[g],cost,hurt:TOUGH[body]<=LIMIT[g]?1:.1,pushes:false}
}
