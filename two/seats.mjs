// Hands. Every controller is one, and a keyboard is two: its left half and its right half.
//
// Rule: a hand belongs to whoever pressed first on it, and no hand ever hears another. A press waits HOLD seconds for the
//       next step of the law, so none is lost between two pictures. When the window is left or a cable is pulled, the hand opens.
// Mass: none. Nothing here knows of players, fighters or pictures.
export const HOLD=.33 // s a press waits: as long as a blow can keep somebody from acting, so what they pressed meanwhile still comes
const {hypot,abs,min,max,sign}=Math
// Presses: strike, grab, beam, hurl, step, well, menu. Held: boost, guard, up, down.
export const PRESS=Object.freeze(['strike','grab','beam','hurl','step','well','menu']),HELD=Object.freeze(['boost','guard','up','down'])
export const halves=Object.freeze({
  left:Object.freeze({north:['KeyW'],south:['KeyS'],west:['KeyA'],east:['KeyD'],strike:['KeyF','Space'],grab:['KeyG'],beam:['KeyR'],hurl:['KeyT'],guard:['KeyC'],step:['KeyX'],well:['KeyZ'],up:['KeyE'],down:['KeyQ'],boost:['ShiftLeft'],menu:['Escape']}),
  right:Object.freeze({north:['ArrowUp'],south:['ArrowDown'],west:['ArrowLeft'],east:['ArrowRight'],strike:['KeyL','Enter'],grab:['KeyK'],beam:['KeyO'],hurl:['KeyI'],guard:['KeyJ'],step:['KeyN'],well:['KeyM'],up:['KeyP'],down:['Semicolon'],boost:['ShiftRight','Slash'],menu:['Backspace']})
})
const where=new Map(Object.entries(halves).flatMap(([half,keys])=>Object.entries(keys).flatMap(([what,codes])=>codes.map(c=>[c,['keys:'+half,what]]))))
export const known=code=>where.has(code)
// The buttons of a controller, by the place they have on it.
const onPad={strike:[0],hurl:[1],grab:[2],beam:[3],step:[10],well:[11],menu:[8,9]},heldOnPad={guard:[6],boost:[7],down:[4],up:[5]}
// What each hand calls its buttons. A controller names them by place, since every make prints something else on them.
export const labels=Object.freeze({
  pad:Object.freeze({strike:'A',grab:'X',beam:'Y',hurl:'B',guard:'LT',boost:'RT',up:'RB',down:'LB',step:'LS',well:'RS',menu:'Start',move:'Stick'}),
  sony:Object.freeze({strike:'✕',grab:'□',beam:'△',hurl:'○',guard:'L2',boost:'R2',up:'R1',down:'L1',step:'L3',well:'R3',menu:'Options',move:'Stick'}),
  left:Object.freeze({strike:'F',grab:'G',beam:'R',hurl:'T',guard:'C',boost:'Shift',up:'E',down:'Q',step:'X',well:'Z',menu:'Esc',move:'W A S D'}),
  right:Object.freeze({strike:'L',grab:'K',beam:'O',hurl:'I',guard:'J',boost:'Shift',up:'P',down:';',step:'N',well:'M',menu:'⌫',move:'Arrows'})
})
const num=v=>Number.isFinite(v)?max(-1,min(1,v)):0
const quiet=(x,y,least=.2)=>{const l=hypot(x,y);if(l<least)return [0,0];const k=min(1,(l-least)/(.95-least))/l;return [x*k+0,y*k+0]}
function makeHand(from,kind){
  const wait=new Map,h={from,kind,here:true,stick:[0,0],held:Object.fromEntries(HELD.map(k=>[k,false])),flick:null,labels:labels[kind],last:0,
    press(b,at){wait.set(b,at);h.last=at},
    // The law asks once a step. A press is given once.
    take(b,now){const at=wait.get(b);if(at===undefined)return false;wait.delete(b);return now-at<=HOLD},
    asked(b,now){const at=wait.get(b);return at!==undefined&&now-at<=HOLD},
    open(){h.stick=[0,0];for(const k of HELD)h.held[k]=false;wait.clear();h.flick=null}}
  return h
}
export function makeSeats(){
  const hands=new Map,down=new Set,pads=new Map
  const hand=from=>{let h=hands.get(from);if(!h){h=makeHand(from,from==='keys:left'?'left':from==='keys:right'?'right':'pad');hands.set(from,h)}return h}
  hand('keys:left');hand('keys:right')
  const settle=half=>{const h=hand('keys:'+half),k=halves[half],on=a=>k[a].some(c=>down.has(c)),x=(on('east')?1:0)-(on('west')?1:0),y=(on('north')?1:0)-(on('south')?1:0),l=hypot(x,y)||1;h.stick=[x/l+0,y/l+0];for(const a of HELD)h.held[a]=on(a)}
  function key(code,is,at){
    const w=where.get(code);if(!w)return []
    if(!is){down.delete(code);settle(w[0].slice(5));return []}
    if(down.has(code))return [];down.add(code);const h=hand(w[0]);h.last=at;settle(w[0].slice(5))
    if(PRESS.includes(w[1])){h.flick=null;h.press(w[1],at);return [{from:w[0],button:w[1],at}]}
    return [{from:w[0],button:HELD.includes(w[1])?w[1]:'move',at}]
  }
  function poll(list,at){ // once a picture. Says what was newly pressed, and who is gone
    const all=[...(list??[])],out=[]
    for(const [i,p] of pads)if(!all[i]?.connected){pads.delete(i);const h=hand('pad:'+i);h.open();h.here=false;out.push({from:'pad:'+i,button:'gone',at})}
    all.forEach((g,i)=>{if(!g?.connected)return
      let p=pads.get(i);if(!p){p={was:{},pulls:g.mapping===''?[...(g.axes??[])].flatMap((v,k)=>k>1&&v===-1?[k]:[]):[],flicked:false,leant:false};pads.set(i,p)}
      const h=hand('pad:'+i);h.here=true;if(/054c|playstation|dualsense|dualshock/i.test(g.id??''))h.labels=labels.sony
      const b=k=>!!g.buttons?.[k]&&(g.buttons[k].pressed||g.buttons[k].value>.35),axes=[...(g.axes??[])].filter((_,k)=>!p.pulls.includes(k)),pull=k=>p.pulls.length>k&&num(g.axes[p.pulls[k]])>-.3
      let [x,y]=quiet(num(axes[0]),-num(axes[1]));const cx=(b(15)?1:0)-(b(14)?1:0),cy=(b(12)?1:0)-(b(13)?1:0);if(cx||cy){const l=hypot(cx,cy);x=cx/l;y=cy/l}h.stick=[x,y]
      const now={};for(const a in onPad)now[a]=onPad[a].some(b);for(const a in heldOnPad)now[a]=heldOnPad[a].some(b);if(pull(0))now.guard=true;if(pull(1))now.boost=true
      for(const a of HELD)h.held[a]=now[a]
      const rx=num(axes[2]),ry=-num(axes[3]),far=hypot(rx,ry);if(far>.7&&!p.flicked){p.flicked=true;h.press('strike',at);h.flick=[rx/far+0,ry/far+0];out.push({from:h.from,button:'strike',at})}else if(far<.35)p.flicked=false
      for(const a in now)if(now[a]&&!p.was[a]){if(PRESS.includes(a)){if(a==='strike')h.flick=null;h.press(a,at)}h.last=at;out.push({from:h.from,button:a,at})}
      const leant=hypot(x,y)>.6;if(leant&&!p.leant)out.push({from:h.from,button:'move',at});p.leant=leant?true:hypot(x,y)<.3?false:p.leant;p.was=now
    })
    return out
  }
  return {key,poll,hand,drop(){down.clear();for(const h of hands.values())h.open()},get pads(){return [...pads.keys()]}}
}
