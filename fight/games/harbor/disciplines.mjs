// The Games Keeper. Opening drills for the full World Circuit.
// Deal by body and temperament, never by seat, pilot name or score.
// Every entrant brings their signature, both roots of their special
// technique, and a fourth technique. The arena still charges each cast.
import {WAYS} from '../ways.mjs'
export function disciplines(actor){
 const {first,body,temper}=actor
 if(!Object.hasOwn(WAYS,first))throw RangeError('Unknown opening technique')
 const forward=first==='cut'||first==='ram'
 const ranged=first==='stone'||first==='beam'
 const bold=temper?.bold??.5,care=temper?.care??.5
 const heavy=body==='heavy'
 const trick=forward?'step':ranged?'well':bold>care?'step':'well'
 const bodyMove=heavy||bold>.8?'ram':'cut'
 const beamMove=care>.65||heavy?'stone':'beam'
 const grip=care>bold||heavy?'push':'hold'
 const roots=trick==='step'?[bodyMove,grip]:[beamMove,grip]
 const follow=trick==='step'?beamMove:bodyMove
 return [...new Set([first,trick,...roots,follow,'push','stone','hold','ram'])].slice(0,4)
}
export function equip(people,grow){
 for(const [i,p] of people.entries()){
   const level=grow.who[i].level
   for(const move of disciplines(p))if(!level[move])level[move]=1
 }
}

// Fly out using a pilot's own opener. The player can use any equipped
// technique immediately, and the local pilot still has ordinary basic moves.
// It starts combining the rest as soon as it has a read on the field.
export const readyAt=p=>1.1+.5*(p.temper?.care??.5)
export function familiar(s,people,grow){
 const first=people.map(p=>[p.first])
 const open=i=>people[i].pilot==='Breakwater'&&!people[i].own&&s.time<readyAt(people[i])
 return {...grow,ways:i=>open(i)?first[i]:grow.ways(i),
   knows:(i,k)=>open(i)&&first[i][0]!==k?0:grow.knows(i,k)}
}
