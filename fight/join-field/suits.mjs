// Only for sharing. Ordinary distant meshes and loose threads at rest,
// made here from the local game. The bell can put a different pilot
// right beside the lens before the first turn of the next district.
// No room message supplies a shape. The normal stage still chooses
// the fighter, works the bones and makes the finer suits as needed.
import {keepBody,slots,SLOTS} from '../flesh/body.mjs'
import {comb} from '../flesh/threads.mjs'
import {open} from '../one-world/wire.mjs'
import {cloth,pilotCloth,cityCloth} from './cloth.mjs'
import {bytes} from './bytes.mjs'

export async function dress({pilot=false,city=false}={}){
  const rolls=[cloth]
  if(pilot)rolls.push(pilotCloth)
  if(city)rolls.push(cityCloth)
  const suits=(await Promise.all(rolls.map(k=>open(bytes(k))))).flat()
  for(const {body,threads} of suits){
    const kind=body.kind
    if(!['aster','oro','deji','chai','mei','ra','wizard'].includes(kind)||body.level!==2||body.bones!==slots(kind)||
       threads.length!==(body.bones-SLOTS.threads)*3)continue
    keepBody(body)
    comb(kind,threads)
  }
  return suits
}
