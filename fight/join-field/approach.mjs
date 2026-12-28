// Ring from the loading frames of an invitation. The keeper can send
// the one arrival while the visitor is making the lens. Store the page
// notices until the glass is there. Never advance a fighter without it.
import {fieldDoor} from './invite.mjs'
import {newKey} from '../one-world/door.mjs'
import {openField,birth} from './play.mjs'

export function approach(info,who,Socket,ticket=newKey()) {
  let page=null,room=null
  const notices=[]
  const tell=(key,...args)=>{
    if(page)page[key](...args)
    else notices.push([key,args])
  }
  const door=fieldDoor({...info,who,birth:birth(),Socket,ticket,say(k,v) {
    if(k==='seat'&&!v.first){
      room=openField({id:who,admitted:v.keeper,now:()=>performance.now(),way:door.way(),
        say:(...args)=>tell('say',...args),change:f=>tell('change',f),
        before:f=>page.before(f),after:(f,s)=>page.after(f,s)})
    }
    tell('signal',k,v)
  }})
  return {
    who,door,ticket,get room(){return room},
    attach(next){
      page=next
      for(const [key,args] of notices.splice(0))tell(key,...args)
    }
  }
}
