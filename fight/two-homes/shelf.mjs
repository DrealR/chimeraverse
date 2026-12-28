import {COUNT,homeSide} from './sky.mjs'
// A private, local day. No network, wall clock, names or permissions from
// the city. Check the last observed value every time two tabs might meet.
import {continueDay,pageCheck} from './book.mjs'
const pilot=i=>Number.isInteger(i)&&i>=0&&i<COUNT
const valid=p=>p&&Number.isSafeInteger(p.day)&&p.day>0&&p.day<1e9&&
 Number.isSafeInteger(p.base)&&[-1,0,1].includes(p.born)&&pilot(p.first)&&
 (p.born===-1||homeSide(p.first)===p.born)&&
 ['ship','fly','cradle','rescue'].includes(p.route)
export function shelf(sky,store=()=>globalThis.localStorage){
 const key='chimera.two-homes.2.'+sky
 let last=null,ok=false,word='',tick=-1
 const fail=why=>{word=why;ok=false;return null}
 function open(make){
   try{
     last=store().getItem(key)
     if(last===null){ok=true;return null}
     if(typeof last!=='string'||last.length>700000)throw Error()
     const {pilot:p,world,check}=JSON.parse(last)
     if(!valid(p)||check!==pageCheck([sky,p,world]))throw Error()
     const match=continueDay(make,world,sky)
     if(p.first>=match.s.fighters.length||match.s.seed!==p.base+p.day-1||match.seat>=0&&homeSide(match.seat)!==p.born)throw Error()
     tick=match.s.tick
     ok=true;word='Resumed here'
     return {match,pilot:p}
   }catch{return fail(last===null?'Saving unavailable':'Earlier save kept · Playing without saving')}
 }
 function keep(m,p,force=false){
   if(!ok)return false
   if(!force&&tick>=0&&!m.result&&m.s.tick>=tick&&m.s.tick-tick<360)return false
   if(!force&&m.s.tick===tick&&m.result)return false
   try{
     if(!valid(p)||m.s.sky!==sky||p.base+p.day-1!==m.s.seed||
       p.first>=m.s.fighters.length||(m.seat>=0&&homeSide(m.seat)!==p.born))throw Error()
     if(store().getItem(key)!==last){
       fail('Another tab saved first · Saving paused')
       return false
     }
     const world=m.book.save()
     const next=JSON.stringify({pilot:p,world,check:pageCheck([sky,p,world])})
     if(next.length>700000)throw Error()
     if(next!==last)store().setItem(key,next)
     last=next;tick=m.s.tick;word='Saved here'
     return true
   }catch{fail('Saving unavailable · Earlier save kept');return false}
 }
 return {open,keep,get status(){return word}}
}
