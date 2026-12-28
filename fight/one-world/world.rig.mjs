// The real law of the open world, without a page: the four towns, the air between them, both paths and both trained minds, put
// together as the page does it (play.mjs), and two hands that never tire.
import '../first.mjs'
import {arena} from '../arena.mjs'
import {makeTown} from '../town.mjs'
import {worlds as all} from '../voyage.mjs'
import {landmarks} from '../skyline.mjs'
const worlds=all.filter(w=>Object.hasOwn(landmarks,w.key)) // the town made of posts is on the map, but it is built in its own place
import {mind} from '../minds.mjs'
import {room} from '../room.mjs'
import {paths} from '../paths.mjs'
import {told,writers} from '../kept.mjs'
import {hands} from '../past.rig.mjs'
import {makeWhole} from './whole.mjs'
import {TABLES} from './tables.mjs'
export const W=makeWhole({told,hidden:writers})
const SCHOOLS=[['hero','wizard'],['mei','ra'],['chai','hero']]
// shelf: what this device kept, as the page would find it. Every window may have another one.
export function real({towns=worlds.length,shelf=null}={}){
  const wits=worlds.slice(0,towns).map((w,k)=>mind(SCHOOLS[k%3][0],{side:0,seed:w.seed+52})),foe=room('wizard',{side:1,seed:worlds[0].seed+52}),grounds=[],cities=[]
  for(let k=0;k<towns;k++){const w=worlds[k],t=makeTown(w,{phone:false,calm:false});grounds.push(t);cities.push(arena({seed:w.seed,climb:{home:k,worlds:all},minds:[wits[k],foe],pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true,tempo:true,city:t.grid}))}
  const air=arena({seed:77,pours:true,climb:{},minds:[true,true],city:'sky',force:true,whole:true,might:true,grabs:true,drops:true,wakes:true,tempo:true})
  const P=paths({cities:[...cities,air],store:{later:true,get:()=>shelf,set(){},drop(){}}}),roots=[P,...cities,air,...wits,foe,...TABLES];for(const c of [...cities,air])c.s.minds[0]=false
  let f=performance.now();foe.ready(SCHOOLS.map(q=>q[1]));const minds=performance.now()-f;f=performance.now();const B=W.births(roots),took=performance.now()-f;P.open();P.sit(0,0)
  const it={P,cities,air,roots,B,took,minds,foe,here:0,s:cities[0].s,sum:turn=>W.sum(roots,turn),
    live(u){P.step(it.here,u);grounds[it.here].tick(cities[it.here].s);cities[it.here].s.dirty.clear();P.news(it.here)},
    // both flown by hand, or the second one by its own mind
    play(k,{solo=false}={}){const t=it.s.tick+k,u=hands(t,2);if(!solo)u[1]=hands(t+777,2)[0];it.live(u)}}
  return it
}
