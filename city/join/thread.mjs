// The tailor: grows and mends the skin beside the fight, never in its way. Every city has one of its own, so dressing the next city never keeps a hole waiting.
//
// It is told: {do:'city',key,X,Y,Z,cells,look}   a city to dress, whole
//             {do:'mend',key,n,at,to}            blocks of its walls that went (0) or came back (1)
//             {do:'piece',key,n,at}              a lump that came off, with its own skin
//             {do:'far',key,name,look,phone}     the houses and landmarks across the water of the world of that name
// It says:    {key,n,walls,layers,cuts,done} and {key,n,piece:{data,index}} and {key,far:{parts,turning,globe}}
import {makeCloth} from './cloth.mjs'
import {makeFar} from '../skin/scene.mjs'
const MOST=1.5e6 // bytes in one answer, so that no single picture has to take in a whole city
export function makeTailor(say){
  const cities=new Map(),given=l=>l.flatMap(p=>p.data?[p.data.buffer,p.index.buffer]:[p.index.buffer])
  return m=>{
    if(m.do==='city'){
      const c=makeCloth(m),{walls,layers}=c.all();cities.set(m.key,c);let w=[],l=[],bytes=0
      const go=done=>{say({key:m.key,n:0,walls:w,layers:l,cuts:[],done},given([...w,...l]));w=[];l=[];bytes=0}
      for(const [from,to] of [[walls,()=>w],[layers,()=>l]])for(const p of from){to().push(p);bytes+=p.data.length;if(bytes>MOST)go(false)}
      go(true);c.open();return // the workshop for falling pieces is made ready once the city is on its way
    }
    const c=cities.get(m.key);if(!c)throw new Error('no city by that name')
    if(m.do==='far'){const {parts,turning,globe}=makeFar(m.name,m.look,m.phone);say({key:m.key,far:{parts,turning,globe}},given([...parts,...turning]));return}
    if(m.do==='mend'){const {cuts,layers}=c.mend(m.at,m.to);say({key:m.key,n:m.n,walls:[],layers,cuts,done:true},given([...layers,...cuts]));return}
    if(m.do==='piece'){const piece=c.piece(m.at);say({key:m.key,n:m.n,piece},given([piece]));return}
    throw new Error('the tailor does not know how to '+m.do)
  }
}
if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope){const work=makeTailor((m,give)=>postMessage(m,give));onmessage=e=>{try{work(e.data)}catch(bad){postMessage({key:e.data?.key,bad:String(bad?.message??bad)})}}}
