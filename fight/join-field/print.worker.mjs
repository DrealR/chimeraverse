// Replay only the keeper's sealed orders with the very same field law.
// There is no time source here. The worker cannot accept a new press,
// choose a seat, count a step on its own or open a door.
import '../first.mjs'
import {press} from '../one-world/wire.mjs'
import {bundle} from './parcel.mjs'
import {readField,matchAt,prepare} from './field.mjs'

let field,last,copy
self.onmessage=async({data})=>{
  try {
    if(data.watch){
      // A short solo watch has only a seed, a clock and a public cast.
      // Start at rest, then check the opening against the keeper before
      // applying the first shared order or making a complete reading.
      const {seed,round,shadow,watched,check,...rules}=data.watch
      const g=matchAt(seed,round,shadow?'Kite':null,rules),begin=prepare(g,round)
      for(let i=0;i<watched;i++)g.step()
      field=begin()
      if(field.n!==watched||field.receipt()!==check)throw Error('Another opening')
      last=field.n
    }else if(data.start){
      copy=data.start
      field=readField(copy.world,copy.sum)
      last=field.n
    }else if(data.steps){
      for(const s of data.steps)field.live(s)
      copy=null
      if(field.n-last>=60)self.postMessage({at:last=field.n})
    }else{
      if(data.at!==field.n||data.check!==field.receipt())throw Error('The helper has a different field')
      copy??=field.copy()
      const bytes=await press(bundle({...data.header,...copy}))
      self.postMessage({job:data.job,bytes},[bytes.buffer])
    }
  } catch(e){self.postMessage({why:e.message})}
}
