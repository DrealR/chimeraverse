// Metres, seconds, kilograms and joules, as in the rest of the fight.
import {energyOf,laws,C} from '../clash.mjs'
import {Same as M} from '../same.mjs'
import {sizeOf} from '../size.mjs'
import {power,lands} from '../../laws/powers/powers.mjs'
import {SEA} from '../sea.mjs'
import {materials} from '../law.mjs'
const {min,max,sqrt,hypot}=M
export const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
export const sub=(a,b)=>add(a,b,-1)
export const len=a=>hypot(...a)
export const unit=a=>{const l=len(a);return l>1e-9?a.map(x=>x/l):[0,0,1]}
export const mouth=f=>add(add(f.x,[0,1.28,0],sizeOf(f)),f.face,.23*sizeOf(f))
export function price(f,form){
  if(!form||!Number.isFinite(f?.charge)||f.charge<2000)return 0
  if(form.tiny)return min(8000,f.charge*.02)
  return min(6e6,f.charge*.16)*(form.marks.includes('soft')?.62:1)
}

// An impulse cannot buy a running body more motion than the light in it.
// Solve E(p+nJ) <= E(p)+budget, using the fight's speed of light.
// Cap the push from rest too, so a head-on encounter never grants a free stop.
export function impulse(f,n,budget,limit=Infinity){
  const before=energyOf(f),p=f.p,along=p[0]*n[0]+p[1]*n[1]+p[2]*n[2]
  const rest=budget*(2*f.mass+budget/(C*C)),more=rest+2*budget*before/(C*C)
  const push=min(limit,sqrt(rest),sqrt(more+along*along)-along)
  const next=add(p,n,push),gain=energyOf({mass:f.mass,p:next})-before
  return {p:next,work:max(0,min(gain,budget)),lost:max(0,-gain),push}
}
export const recoil=(f,n,E)=>impulse(f,n.map(v=>-v),E*.06,laws.beam(E))

// The skin, delivery and coupling of a power all come from the world's tables.
// Speeds and how much of the medium one MJ carries are choices for this street.
const medium={
  //        way      body     m/s    kg/MJ                     width
  fire:   ['heat',  'fire',   56,    .18,                       .93],
  water:  ['push',  'water',  41,    SEA.density*.00038,       1.12],
  stone:  ['push',  'stone',  29,    materials.stone.density*.0014, .76],
  wind:   ['push',  'air',    49,    .27,                      1.18],
  light:  ['light', 'light',  94,    1e6/(C*C),                 .68],
  dark:   ['pull',  'sand',   36,    1.2,                      1.36],
  sound:  ['wave',  'air',    75,    .36,                      1.45],
  time:   ['pull',  'light',  32,    .94,                      1.04],
  thread: ['cut',   'metal',  51,    .43,                       .63],
  seed:   ['push',  'wood',   33,    materials.cedar.density*.002, .86],
  breath: ['push',  'air',    12,    .1,                       1]
}
// Shape, travel, initial width, seconds. A wall unfolds where it comes to rest.
const motion={
  push:['beam',1,1,2.3], hold:['wall',.76,1.32,3.4],
  grow:['burst',.68,.81,3], split:['pair',1.08,.96,2.1],
  carry:['home',.93,1.11,3.5], hide:['wall',.54,1.63,3.8],
  mend:['home',.61,.92,4], call:['storm',.89,1.19,2.8]
}
const coat=Object.fromEntries(Object.entries(medium).map(([root,[way,body]])=>[root,
  Object.fromEntries(Object.entries(motion).map(([v,[shape]])=>[v,power({way,body,shape})]))]))
export function shape(form,J){
  const {root,second,verb,marks,tiny}=form,has=m=>marks.includes(m)
  const [, ,speed,kg,width]=medium[root],other=medium[second]??medium[root]
  const [,pace,waist,life]=motion[verb],skin=coat[root][verb],touch=coat[second??root][verb]
  const slow=has('slow'),soft=has('soft'),sharp=has('sharp'),wide=has('wide')
  return {
    power:skin,touch,
    speed:(speed*.75+other[2]*.25)*pace*(slow?.54:1)*(soft?.86:1)*(sharp?1.23:1),
    mass:J*kg/1e6,
    radius:tiny?.28*sqrt(J/8000):sqrt(J/1e6)*width*waist*(wide?1.65:1)*(sharp?.68:1)*(soft?1.13:1),
    life:tiny?.82:life*(has('last')?1.8:1)*(slow?1.27:1),
    count:1+(verb==='split'?2:0)+(has('many')?2:0),
    span:(wide?.34:.15)*(sharp?.68:1),
    gain:(soft?.48:1)*(sharp?1.15:1)*(wide?.82:1),
    range:skin.reach*(wide?1.24:1)*(has('last')?1.38:1)
  }
}
// Echoes lose useful light as heat. A new combination, or a rest, gives the voice room again.
export function thinning(last,form,time){
  const key=[form.root,form.second,form.verb,...form.marks].filter(Boolean).join(' ')
  const repeats=last?.key===key&&time-last.time<8?min(5,last.repeats+1):0
  return {key,time,repeats,keep:1/(1+.72*repeats)}
}
export const coupling=(q,body)=>min(1,q.gain*(lands(q.power,{body})+2*lands(q.touch,{body}))/3)
// From powers.mjs, 2.6 MJ/kg to heat the water and turn it into steam.
export function steam(heat,mass){
  const joules=min(heat,mass*2.6e6)
  return {joules,kilos:joules/2.6e6}
}
// a and b in the result are joules spent by each. The remainder keeps flying.
export function meeting(a,b){
  if(a.form.root==='water'&&b.form.root==='fire'){
    const m=meeting(b,a)
    return {...m,a:m.b,b:m.a}
  }
  if(a.form.root==='fire'&&b.form.root==='water'){
    const heat=a.energy*.82,boil=steam(heat,b.mass)
    return {...boil,steam:true,a:boil.joules>=heat?a.energy:boil.joules/.82,
      b:boil.joules>=b.mass*2.6e6?b.energy:b.energy*(boil.kilos/b.mass)}
  }
  const u=a.energy*coupling(a,b.power.body),v=b.energy*coupling(b,a.power.body)
  return {a:u>v?a.energy*(v/u):a.energy,b:v>u?b.energy*(u/v):b.energy,steam:false}
}
