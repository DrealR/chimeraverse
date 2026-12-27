// What is on the glass, and when. No page and no clock in here.
//
// Rule: nobody fights and you play with keys or a controller: nothing but the world.
// Rule: whatever leaves the glass stays in reach: while L2 or its key is held, in Options, on Every move, and for Tab and a screen reader where it always was.
// Rule: one line of help at a time, only for something you have never done. Once you did it, it is gone for good.
// Mass: none.
export const DONE='chimera.done',SHOW='chimera.buttons'

// city: the open world and no check of the controller. touch: a finger plays. buttons: the switch, null while nobody chose. held: L2 or its key.
// powers, bars: what may be seen now. thumbs: the buttons a finger cannot play without.
export function shows({city,touch=false,buttons=null,held=false,fight=false}){
  if(!city||(buttons??touch))return {clear:false,powers:true,bars:true,thumbs:false}
  return {clear:true,powers:!!held&&!touch,bars:!!fight,thumbs:!!touch}
}

// The lines, in the order in which they come. A line without words for what you play with is not for you.
const line=(id,keys,pad,touch,more={})=>Object.freeze({id,keys,pad,touch,fight:false,when:()=>true,...more})
export const LINES=Object.freeze([
  line('hit',()=>'Arrow keys to strike',q=>`${q.n.strike} to strike`,()=>'Tap on the right to strike',{fight:true}),
  line('guard',()=>'Hold F to guard',q=>`Hold ${q.n.guard} to guard`,()=>'Hold Guard to guard',{fight:true}),
  line('walk',()=>'W A S D to walk',()=>'Left stick to walk',()=>'Left thumb to walk',{when:q=>q.afoot!==false}),
  line('look',()=>'Drag to look around',()=>'Right stick to look around',()=>'Drag on the right to look around'),
  line('fly',()=>'Hold Shift and run. You will lift off',q=>`Run, and hold ${q.n.jump}. You will lift off`,()=>'Push the stick all the way and run. You will lift off',{when:q=>q.canFly}),
  line('powers',()=>'Hold G to see your powers',q=>`Hold ${q.n.all} to see your powers`,null),
  line('options',()=>'Esc for places to go, fights and everything else',q=>`${q.n.options} for places to go, fights and everything else`,()=>'Pause for places to go, fights and everything else'),
  line('pad',q=>q.calling,null,null,{when:q=>!!q.calling}), // last: whoever plays with keys may have none
])
export const FIRST=2.5,GAP=6,REST=25,VISITS=3 // s before the first line, between two, and until a line you leave alone rests for this visit; visits after which it does not come back
const text=(l,q)=>{const f=l[q.device];return f&&l.fight===!!q.fight&&l.when(q)?f(q)||null:null}

// store: {done:[ids], seen:{id:times}} from the last visit. keep: called with the same shape when it changes.
export function makeHelp({store=null,keep=()=>{}}={}){
  let done=new Set(Array.isArray(store?.done)?store.done.filter(k=>typeof k==='string'):[]),seen={...Object.fromEntries(Object.entries(store?.seen??{}).filter(([,n])=>Number.isFinite(n)))}
  let now=null,for_=0,quiet=FIRST,here=0,rested=new Set()
  const save=()=>keep({done:[...done],seen:{...seen}}),may=id=>!done.has(id)&&(seen[id]??0)<VISITS
  return {
    get done(){return [...done]},get line(){return now},
    did(ids){let news=false;for(const id of ids)if(!done.has(id)){done.add(id);news=true}if(news){if(now&&done.has(now)){now=null;quiet=GAP}save()}return news},
    // A small word that comes with a thing, such as what the lamp you stand at is for. true: say it. It counts the same way, and never in your first moments here.
    hint(id){if(!may(id)||here<FIRST+GAP)return false;seen={...seen,[id]:(seen[id]??0)+1};save();return true},
    again(){done=new Set;seen={};rested=new Set;now=null;quiet=FIRST;save()},
    // q: {device:'keys'|'pad'|'touch', fight, afoot: false when there is no ground under you, canFly, calling, n:names, hush: somebody speaks, a page is open, or the powers are on the glass}
    step(dt,q){
      here+=dt;if(q.hush)return null
      const l=LINES.find(k=>k.id===now),t=l?text(l,q):null
      if(t){for_+=dt;if(for_<REST)return t;rested.add(now);now=null;quiet=GAP;return null}
      now=null;quiet-=dt;const next=LINES.find(k=>may(k.id)&&!rested.has(k.id)&&text(k,q));if(!next||quiet>0&&!(q.fight&&next.fight&&quiet<GAP-1))return null
      now=next.id;for_=0;seen={...seen,[now]:(seen[now]??0)+1};save();return text(next,q)
    },
  }
}

// What you have done, from what this picture knows. codes: keys pressed since the last one. asked: moves a controller asked for.
export function did({codes=[],asked=[],moving=false,looking=false,air=false,held=false,page=null,device='keys',struck=false}){
  const key=(...k)=>k.some(c=>codes.includes(c)),out=[]
  if(moving)out.push('walk');if(looking||key('KeyQ','KeyE'))out.push('look');if(air)out.push('fly');if(held)out.push('powers');if(page)out.push('options');if(device==='pad')out.push('pad')
  if(struck||key('ArrowUp','ArrowDown','ArrowLeft','ArrowRight')||asked.includes('quick')||asked.includes('heavy'))out.push('hit');if(key('KeyF')||asked.includes('guard'))out.push('guard')
  return out
}

// The buttons beside the picture, and the line in Options that does the same already. A button nobody has heard of gets a line of its own.
export const LISTED=Object.freeze({talkto:'chat',fold:'chat',broad:'camera',sound:'sound',rules:'chalk',crisp:'crisp',rain:'rain',nextworld:'world',placesgo:'places',pausebutton:'on',shout:'announcer',share:'share',join:'join'})
export const missing=(buttons,menu)=>buttons.filter(b=>b.name&&!b.off&&!b.hidden&&!menu.includes(LISTED[b.id]))
