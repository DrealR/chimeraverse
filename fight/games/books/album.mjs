// Chai keeps eight small slips of paper on this device. Rebuild the picture
// from allowlisted roles, contacts and small numbers. No arbitrary content,
// chat, screenshots, network requests or other pilots' names enter an album.
import {lineup,signs} from './company.mjs'
import {printCard,keep} from './loom.mjs'
const key='chimera.moons.cards.1'
const who=id=>lineup.find(h=>h.id===id)
const bounded=(i,a,b)=>Number.isSafeInteger(i)&&i>=a&&i<=b
export function slip(c){
 const w=c.silhouette
 return [c.hero,c.partner,c.type,c.round,c.tick,Math.round(c.seconds*10),c.feathers,
    c.lead?1:0,c.action==='Fist clash'?1:0,w?.dir??1,w?.rise??0,w?.meters??0]
}
export function unpack(q){
 if(!Array.isArray(q)||q.length!==12)return null
 const [id,partner,type,round,tick,time,n,lead,fist,dir,rise,meters]=q
 const h=who(id)
 if(!h||partner!==null&&(!who(partner)||id===partner)||typeof type!=='string'||!Object.hasOwn(signs,type))return null
 if(!bounded(round,1,1e7)||!bounded(tick,0,1e8)||!bounded(time,0,1e7)||!bounded(n,1,8)||
    !bounded(lead,0,1)||!bounded(fist,0,1)||fist&&type!=='clash'||dir!==1&&dir!==-1||
    !bounded(rise,-18,18)||!bounded(meters,0,1e7))return null
 const s=signs[type]
 return Object.freeze({hero:id,name:h.name,tint:h.tint,partner,type,round,tick,seconds:time/10,
     feathers:n,moon:n===8,lead:!!lead,action:fist?'Fist clash':s.action,lines:s.lines,silhouette:{dir,rise,meters}})
}
export function album(win){
 let a=[],stored=false
 try{
   const raw=win.localStorage.getItem(key)
   if(raw&&raw.length<5000){
     const data=JSON.parse(raw)
     if(Array.isArray(data))a=data.slice(0,8).map(unpack).filter(Boolean)
   }
   stored=!!a.length
 }catch{}
 function save(c){
   const q=slip(c),copy=unpack(q)
   if(!copy)return false
   const sig=JSON.stringify(q)
   a=[copy,...a.filter(p=>JSON.stringify(slip(p))!==sig)].slice(0,8)
   stored=false
   try{win.localStorage.setItem(key,JSON.stringify(a.map(slip)));stored=true}catch{}
   return true
 }
 return {save,read:i=>a[i]??null,get count(){return a.length},get stored(){return stored}}
}

export function gallery(doc,book,showCount){
 const albumView=album(doc.defaultView)
 const add=(name,txt)=>{const el=doc.createElement(name);if(txt)el.textContent=txt;return el}
 const dialog=add('dialog');dialog.id='moon-cards'
 dialog.setAttribute('aria-label','Kept cards')
 doc.body.append(dialog)
 const art=add('canvas');art.width=1280;art.height=800;art.setAttribute('role','img')
 const info=add('p'),controls=add('div')
 const btn=(txt,fn)=>{const b=add('button',txt);b.type='button';b.onclick=fn;controls.append(b);return b}
 let index=0
 const next=btn('Next card',()=>{index=(index+1)%albumView.count;show()})
 btn('Save PNG',()=>keep(doc,albumView.read(index)))
 btn('Back to legends',()=>dialog.close())
 dialog.append(art,info,controls)
 const stop=e=>e.stopPropagation()
 for(const key of ['pointerdown','pointerup','touchstart','touchend','keydown','keyup','mousedown','mouseup','wheel'])dialog.addEventListener(key,stop)
 const number=()=>showCount(albumView.count)
 function show(){
    const c=albumView.read(index)
    if(!c)return
    const ctx=art.getContext('2d')
    ctx.setTransform(2,0,0,2,0,0)
    printCard(ctx,c)
    art.setAttribute('aria-label',[c.name,c.action,...c.lines,'Round '+c.round,c.seconds+' seconds'].join('. '))
    info.textContent='Card '+(index+1)+' of '+albumView.count+'  ·  '+(albumView.stored?'Eight most recent stay in this browser.':'This page only. Save a PNG to keep it.')
    next.hidden=albumView.count<=1
    if(!dialog.open)dialog.showModal()
 }
 book.addEventListener('close',()=>{if(dialog.open)dialog.close()})
 number()
 return c=>{
   if(c){
     if(!albumView.save(c))return
     number()
   }
   index=0
   show()
 }
}
