// Cinder Field: one world of voyage.mjs's kind, always at war, with its own amber-copper sky and broken ring.
// Pure data and voyage helpers. No drawing, no clock, no randomness.
import {worlds,heart,voyage,height,dip,ease} from '../voyage.mjs'
const {hypot,atan2,min,max,log,exp}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const soft=a=>-1.1+.14*log(1+exp((a+1.1)/.14))

// Placed clear of Spark City, Lantern Reach, Bell Deep, and the Super Atom so every voyage arch stays >60 m
// above every world and well clear of the heart.
const TOP=Object.freeze([-36000,-4500,-12000])
const R=4800
const toHeart=sub(heart.at,TOP),hl=hypot(...toHeart)

export const battleWorld=Object.freeze({
  key:'cinder',
  name:'Cinder Field',
  keeper:'Mei',
  war:true,
  top:TOP,
  R,
  air:780,
  gravity:1.32,
  seed:37,
  city:'cinder',
  sun:Object.freeze(toHeart.map(v=>v/hl)),
  sky:Object.freeze([.56,.20,.14]),
  glow:Object.freeze([1,.68,.22]),
  sea:Object.freeze([.07,.035,.025]),
  land:Object.freeze([.26,.16,.11]),
  cloud:.36,
  ring:1.2,
  at:Object.freeze(sub(TOP,[0,R,0]))
})

// Index of Cinder Field when appended after voyage.mjs's four slots (spark, lantern, bell, postWorld).
// Keeping voyage.mjs's own `worlds` unchanged preserves all existing world-count tests while letting the
// view, daylight, chat, and flight system treat Cinder Field as a full fifth world.
export const BATTLE_SLOT=worlds.length
export const allWorlds=Object.freeze([...worlds,battleWorld])

export const WARNING='Cinder Field — nobody is safe here. Strong things lie in hard places.'
export const APPROACH_WARNING='Descending into Cinder Field. Nobody is safe here.'

// Nearest world across all five worlds (including Cinder Field).
export const nearestAll=p=>allWorlds.reduce((a,w)=>{const h=height(w,p);return h<a.h?{w,h}:a},{h:1/0})

// Voyage arch using voyage.mjs's exact geometry and speed law, resolving A/B/height/tilt against allWorlds.
function voyageAll(from,to,opts){
  const base=voyage(from,to,opts)
  const A=nearestAll(from).w,B=nearestAll(to).w
  return {
    ...base,A,B,
    at(t){
      const q=base.at(t)
      const x=q.x,ha=height(A,x),hb=height(B,x),u=q.u
      const near=(w,h)=>(1-ease((h/w.R-.12)/1.5))
      const wa=near(A,ha)*(1-ease((u-.3)/.25)),wb=near(B,hb)*ease((u-.45)/.25),wm=max(0,1-wa-wb)
      const flat=hypot(B.at[0]-x[0],B.at[2]-x[2]),aim=atan2(B.at[1]+B.R*.5-x[1],max(flat,1)),edge=(w,h)=>.17-dip(w.R,h)*.86
      const tilt=(wa*edge(A,ha)+wb*edge(B,hb)+wm*soft(aim))/(wa+wb+wm)
      return {...q,tilt,height:min(ha,hb),world:ha<hb?A:B}
    }
  }
}

// A voyage arch between any world of `allWorlds` and Cinder Field, built on voyage.mjs's own rule.
export function voyageToBattle(fromWorld=worlds[0],fromLocal=[0,70,0],opts={}){
  const {toLocal=[0,70,0],...rest}=opts
  const from=[fromWorld.top[0]+fromLocal[0],fromWorld.top[1]+fromLocal[1],fromWorld.top[2]+fromLocal[2]]
  const to=[battleWorld.top[0]+toLocal[0],battleWorld.top[1]+toLocal[1],battleWorld.top[2]+toLocal[2]]
  return voyageAll(from,to,{seconds:24,start:60,end:64,side:-1,...rest})
}

export function voyageFromBattle(toWorld=worlds[0],fromLocal=[0,70,0],opts={}){
  const {toLocal=[0,70,0],...rest}=opts
  const from=[battleWorld.top[0]+fromLocal[0],battleWorld.top[1]+fromLocal[1],battleWorld.top[2]+fromLocal[2]]
  const to=[toWorld.top[0]+toLocal[0],toWorld.top[1]+toLocal[1],toWorld.top[2]+toLocal[2]]
  return voyageAll(from,to,{seconds:24,start:60,end:64,side:1,...rest})
}

export const heightOverBattle=p=>height(battleWorld,p)
