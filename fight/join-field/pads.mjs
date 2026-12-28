// One controller, one window. When a friend plays in a second window on the same
// computer, the browser shows every controller to both. The window in front when a
// controller is first pressed keeps it, also while the other window is typed in.
// Alone, the page reads its controllers exactly as before.
import {holds,hears} from './pad-rattle/laws.mjs'
const LOST=600, rest={pressed:false,touched:false,value:0}
const resting=p=>({connected:p.connected,mapping:p.mapping,id:p.id,index:p.index,timestamp:p.timestamp,
  vibrationActuator:null,axes:[...p.axes].map(()=>0),buttons:[...p.buttons].map(()=>rest)})
export function pads({nav=globalThis.navigator,win=globalThis,doc=globalThis.document,now=()=>performance.now(),
  line=()=>typeof BroadcastChannel==='function'?new BroadcastChannel('chimera field controllers'):null,
  me=Math.random().toString(36).slice(2)}={}) {
  const owner=new Map(),asked=new Map();let wire=null,front=true,real=null
  const say=m=>{try{wire?.postMessage({...m,me})}catch{/* a closing window says nothing more */}}
  const held=i=>!owner.has(i)?0:owner.get(i)===me?1:2
  const focus=()=>{front=true;say({front:true})}
  function hear({data:m}){
    if(!m||m.me===me)return
    if(m.front)front=false
    if(m.hello)for(const [i,w] of owner)if(w===me)say({take:i})
    if(Number.isInteger(m.take)){asked.delete(m.take);if(held(m.take)!==1||m.me<me)owner.set(m.take,m.me);else say({take:m.take})}
    if(Number.isInteger(m.ask)&&held(m.ask)===1)say({take:m.ask})
    if(m.bye)for(const [i,w] of owner)if(w===m.me)owner.delete(i)
  }
  function read(){
    const list=real?.()??[]
    return Array.from(list,(p,i)=>{
      if(!p)return p
      const press=p.buttons.some(b=>b?.pressed)
      // Alone, only remember whose hand was already on it.
      if(!wire){if(press)owner.set(i,me);return p}
      const was=held(i),next=holds(was,Number(front)+2*Number(press))
      if(next===1&&!was){owner.set(i,me);say({take:i})}
      // A window that vanished cannot answer. Its controller is free again.
      if(next===2&&front&&press){if(!asked.has(i)){asked.set(i,now());say({ask:i})}else if(now()-asked.get(i)>LOST){asked.delete(i);owner.delete(i)}}
      return hears(held(i),Number(front))?p:resting(p)
    })
  }
  try{real=nav.getGamepads?.bind(nav);if(real)Object.defineProperty(nav,'getGamepads',{configurable:true,writable:true,value:read})}catch{real=null}
  return {
    open(){if(wire||!real)return;wire=line();if(!wire)return;wire.onmessage=hear;front=doc.hasFocus?.()!==false
      win.addEventListener?.('focus',focus);if(front)say({front:true});say({hello:true});for(const [i,w] of owner)if(w===me)say({take:i})},
    close(){if(!wire)return;say({bye:true});win.removeEventListener?.('focus',focus);wire.close();wire=null;asked.clear();for(const [i,w] of owner)if(w!==me)owner.delete(i)},
    held
  }
}
