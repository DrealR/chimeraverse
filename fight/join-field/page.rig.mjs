// The real play.mjs in two separate JS worlds. The game's own test page
// stands in for the screen. The windows talk by native BroadcastChannel.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {performance} from 'node:perf_hooks'
if(!isMainThread && workerData?.field)await inside(workerData)
async function inside({link,phone,pad,calm,port,tab}) {
  await import('../first.mjs')
  const {openPage}=await import('../fakepage.mjs')
  const url=new URL(link),page=openPage({search:url.search,wide:phone?390:1280,tall:phone?844:720,touch:!!phone,audio:false,byHand:true})
  // The supplied test page omits the <html> element. The game's
  // controller hints read its 'arriving' class on their first picture.
  page.doc.documentElement??=page.doc.createElement('html')
  let home=null
  Object.assign(globalThis.location,{href:link,hash:url.hash,
    replace:to=>{home=new URL(to,url).href}})
  if(port)(await import('./server.rig.mjs')).browser(port,url)
  // Only the refresh tests provide history and a tab shelf. A fresh
  // page gets new modules, a new clock and a new connection.
  const shelf=new Map(tab?.entries)
  if(tab){
    globalThis.history={state:tab.state??null,replaceState(state,title,href){
      this.state=structuredClone(state)
      if(href)Object.assign(location,{href:new URL(href,url).href,hash:new URL(href,url).hash})
    }}
    globalThis.sessionStorage={
      getItem:k=>shelf.get(k)??null,setItem:(k,v)=>shelf.set(k,String(v)),removeItem:k=>shelf.delete(k)
    }
    const records=performance.getEntriesByType.bind(performance)
    Object.defineProperty(performance,'getEntriesByType',{configurable:true,
      value:k=>k==='navigation'?[{type:tab.type??'navigate'}]:records(k)})
  }
  if(process.env.FIELD_HELPERS==='1')globalThis.Worker=(await import('./helper.rig.mjs')).Helper
  if(calm){
    const media=globalThis.matchMedia
    globalThis.matchMedia=q=>Object.assign(media(q),q.includes('prefers-reduced-motion')?{matches:true}:{})
  }
  let stamp=0
  const pressed=new Set()
  if(pad)globalThis.navigator.getGamepads=()=>[{connected:true,index:0,mapping:'standard',
    id:'DualSense Wireless Controller',timestamp:++stamp,axes:[0,0,0,0],buttons:Array.from({length:18},(_,i)=>
      ({pressed:pressed.has(i),touched:pressed.has(i),value:Number(pressed.has(i))}))}]
  const Channel=globalThis.BroadcastChannel
  let channels=0
  globalThis.BroadcastChannel=class extends Channel {
    constructor(n){super(n);if(n.startsWith('chimera.field.'))channels++}
  }
  // Wake the game's loading frames, then leave no timer behind to slip
  // an unrequested frame between the two windows' readings.
  const loading=setInterval(page.turn,1)
  try {await import('../play.mjs')} finally {clearInterval(loading)}
  const c=globalThis.chimera,g=c.thirty
  if(!c.door.inside)c.open()
  const frames=n=>{for(let j=0;j<n;j++)page.turn()}
  frames(6)
  if(globalThis.chimeraClear?.off)throw Error('The controller hints could not start')
  const edge=()=>page.doc.body.kids.find(e=>e.id==='field-edge')
  const buttons=e=>!e||e.hidden?[]:e.tag==='button'?[e]:e.kids.flatMap(buttons)
  const words=()=>buttons(edge()).map(b=>b.textContent)
  const view=()=>({channels,home,active:g.active,follow:g.follow,round:g.round,seat:g.seat,tick:g.match?.s.tick,
    many:g.match?.s.f.length,own:g.match?.own,name:g.match?.people[g.seat]?.name,shared:g.sharing,
    guard:g.match?.hands[g.seat]?.guard,tape:g.match?.tape.length,buttons:words(),
    covered:edge()?.classList.contains('covered'),caption:edge()?.kids[2].textContent,tier:c.view.flesh?.tier})
  async function doIt({action,n,code}){
    switch(action){
      case 'see': return view()
      case 'words': {
        const [now,how,who]=page.doc.body.kids.find(e=>e.id==='games').kids
        const text=q=>/ on$/.test(q.className)?q.textContent:''
        return {now:text(now),how:text(how),who:text(who)}
      }
      case 'tab':case 'unload':{
        if(action==='unload')page.world.dispatchEvent(Object.assign(new Event('pagehide'),{persisted:false}))
        return {href:location.href,state:history.state,entries:[...shelf]}
      }
      case 'town':return c.cities.map(a=>a.s.tick)
      case 'paths':return c.cities.map(a=>!!a.s.climb)
      case 'walls':return c.view.stats
      case 'forget':{
        const shelf=new Map([['chimera.path','home']])
        Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
          getItem:k=>shelf.get(k),setItem:(k,v)=>shelf.set(k,v),removeItem:k=>shelf.delete(k)
        }})
        c.paths.forget()
        return shelf.get('chimera.path')
      }
      case 'bell': return {round:g.round,tick:g.match.s.tick,seed:g.match.seed,end:g.match.result}
      case 'share': return g.share()
      case 'frame': frames(n);break
      case 'key':page.down(code);frames(n);page.up(code);frames(2);break
      case 'pad':pressed.add(code);frames(n);pressed.delete(code);frames(3);break
      case 'holdPad':pressed.add(code);frames(n);break
      case 'liftPad':pressed.delete(code);frames(n);break
      case 'hide':page.doc.hidden=n;page.doc.dispatchEvent(new Event('visibilitychange'));break
      case 'tap':{
        const q=buttons(edge()).find(e=>e.textContent===code)
        if(!q)throw Error('No '+code+' among '+words())
        page.click(q)
        frames(n)
        break
      }
      case 'link':return edge().kids[1].value
      case 'run':c.run(n);break
      case 'read':return g.sharedSum()
      case 'sides':return g.match.s.f.map(f=>f.side)
      case 'glass':{
        const root=page.doc.getElementById('stage').kids.find(e=>e.id==='field-names')
        const strokes=root?.kids.map(q=>({name:q.textContent,opacity:Number(q.style.opacity),at:q.style.transform,away:q.classList.contains('away'),mine:q.classList.contains('mine')}))??[]
        return {friend:g.stage.lens?.friend,strokes,labels:strokes.filter(q=>q.opacity>.2).map(q=>q.name)}
      }
      case 'scene':case 'players':case 'night':{
        const {sight}=await import('./sight.rig.mjs')
        return sight(c,page,action,view)
      }
      case 'close':g.leave();page.close();return true
      case 'pick':g.to(n);break
      default: throw Error('Unknown action')
    }
    return view()
  }
  parentPort.on('message',async m=>{
    try{parentPort.postMessage({value:await doIt(m)})}catch(e){parentPort.postMessage({error:e.stack})}
  })
  parentPort.postMessage({value:view()})
}

export async function windowAt(t,link='http://localhost/fight/?open&field=30&watch',more={}){
  const start=performance.now()
  const opts=more.worker??more
  const w=new Worker(new URL(import.meta.url),{workerData:{field:true,link,...opts},transferList:opts.port?[opts.port]:[]})
  t.after(()=>w.terminate())
  const reply=()=>new Promise((resolve,reject)=>{
    const fail=e=>{w.off('message',read);reject(e)}
    function read(m){w.off('error',fail);if(m.error)reject(Error(m.error));else resolve(m.value)}
    w.once('error',fail);w.once('message',read)
  })
  const run=async(action='see',n,code)=>{const p=reply();w.postMessage({action,n,code});return p}
  run.initial=await reply()
  run.elapsed=()=>performance.now()-start
  return run
}
