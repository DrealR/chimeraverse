// Keep the same little skyline through a change of view or a lost card.
// A town and its street map live exactly as long as their grid.
import {touch} from '../outdoors.mjs'
import {look} from '../view.mjs'
import {wear as dress} from '../../city/join/join.mjs'
import {coast} from './coast.mjs'
import {outline} from './outline.mjs'
import {earlyRooms} from './rooms.mjs'
const fronts=new WeakMap()
export function front(town,phone=false){
  if(!town?.near?.stood)return
  const first=outline(town.near,look)
  first.inside=earlyRooms(town.near)
  first.far=coast(town,look,phone)
  fronts.set(town.grid,first)
}
export function restore(view,city,arenas,here){
  for(const [i,a] of arenas.entries()){
    const g=a.s.grid
    if(fronts.has(g))view.dawn(g,i)
    else view.work(g,1e9)
  }
  const i=fronts.has(arenas[here]?.s.grid)?here:0
  return city.ready(arenas[i].s.grid,i)
}
export function wear(view,options){
  const {work,mark}=view,city=dress(view,{...options,fronts})
  // The original builder keeps every chunk on its list in case it is needed
  // again. While this view owns the grid, only daylight and the wall need
  // the changed cells. Other grids (including posts) pass through as before.
  const covered=g=>fronts.has(g)&&!city.off
  view.work=(g,n)=>covered(g)?0:work(g,n)
  view.mark=(g,dirty)=>{
    if(!covered(g))return mark(g,dirty)
    touch(g,dirty)
    city.hear(g,dirty)
    dirty.clear()
  }
  return city
}
