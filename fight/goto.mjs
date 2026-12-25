// Where you can go from the city. One list, for the page Places and for whoever builds a real way there.
import {address,kinds} from './folk.mjs'
// you: who you are now, and you stay that. city: whether you stand in it. top: that page has a front of its own, so it takes the whole window.
export const places=({you=null,city=true}={})=>[
  {id:'two',name:'Two players',line:'Or press any button on a second controller',to:'../two/index.html'},
  {id:'side',name:'The Chimera Games: side by side',line:'Reemy and Deji against the Wizard',to:address({way:'side',you})},
  {id:'ten',name:'The Chimera Games: everybody',line:'Each for themselves',to:address({way:'ten',you})},
  {id:'who',name:'Choose who you are',line:'And who you will meet',to:'who.html'+(you?'?you='+you:'')},
  {id:'practice',name:'Practice',line:'With a controller',to:'index.html?pad=check'},
  ...(city?[]:[{id:'city',name:'Back to the city',line:'',to:null}]),
]
// me: which body you have. go(place): takes you there. home(): the way back to the city. back(): to the page before this one.
export const rows=({me=0,city=true,home,back,go=travel})=>[...places({you:kinds?.[me]??null,city}).map(p=>[p.id,p.name,p.line,()=>p.to?go(p):home()]),['back','Back to Options','',back]]
export function travel(p){const at=new URL(p.to,location.href).href;let w=globalThis;try{if(p.top&&parent.location.href)w=parent}catch{/* somebody else's page is around this one */}w.location.href=at}
