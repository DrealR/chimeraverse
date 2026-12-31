// feat-line@1: the glue. It reads a match once a step, keeps the law's state, and draws one short line beside the flier:
// as light on the live page (no box, no panel) and as ink on the stream's picture. It writes nothing back to the match.
import {ID,begin,feed,end,lineOf} from './law.mjs'
import {place,face} from './place.mjs'
import {X,Z} from '../../city.mjs'

const {floor,hypot,min,max}=Math
const STALE=.25   // s of game time a camera's glass is still the glass: a camera that has not drawn for longer sees nothing
const fin=v=>typeof v==='number'&&Number.isFinite(v)
export {ID}

// What the law needs from a match, read and copied: time, a beam clash or a flight between worlds, and for each body its place and whether it is its own.
export function frameOf(g){
  const s=g?.s
  if(!s||!Array.isArray(s.f)||!fin(s.time))return null
  const t=s.time,tick=s.tick,bodies=[]
  for(const f of s.f){
    if(!f||!Number.isInteger(f.i))continue
    const gone=!!f.out||f.within>=0
    const own=!gone&&!(f.down>0||f.knock||(f.flung&&f.flung.until>t)||f.hold||(f.heldBy&&f.heldBy.length))
    bodies.push({i:f.i,x:f.x,here:!gone,own,jumped:Number.isInteger(f.jumped)&&fin(tick)&&tick-f.jumped<=1})
  }
  const clash=!!g.flight||(Array.isArray(s.beams)&&s.beams.length>0)||(Array.isArray(s.seams)&&s.seams.some(q=>q&&!q.gone))||s.f.some(f=>f&&f.seam)
  return {t,clash,bodies}
}

// Names of places, from what the game already knows: the named tower (it has one in each city), and the pier, the long bridge and the ports.
// Anything else has no name and the line leaves the place out.
export function placesOf(grid){
  if(!grid||!grid.district)return ()=>null
  const cell=grid.cell,marks=(Array.isArray(grid.landmarks)?grid.landmarks:[]).filter(l=>l&&typeof l.name==='string'&&l.name&&fin(l.x)&&fin(l.z)&&fin(l.r)&&fin(l.height))
  const docks=grid.docks&&grid.docks.length>=X*Z?grid.docks:null
  return p=>{
    if(!Array.isArray(p)||!fin(p[0])||!fin(p[1])||!fin(p[2]))return null
    for(const l of marks)if(hypot(p[0]-l.x,p[2]-l.z)<=l.r+30&&p[1]<=l.height+30)return l.name
    if(docks&&fin(cell)&&p[1]<40){
      const vx=floor(p[0]/cell)+X/2,vz=floor(p[2]/cell)+Z/2
      if(vx>=0&&vx<X&&vz>=0&&vz<Z&&docks[vx+X*vz])return 'the pier'
    }
    return null
  }
}

const pixels=(q,w,h)=>q&&q.w>.45&&fin(q.x)&&fin(q.y)?[(q.x+1)*w/2,(1-q.y)*h/2]:null
const up=(p,h)=>[p[0],p[1]+h,p[2]]
// The ink: two lines of light, no box. Hidden where the names hide.
export const ink=`
#feat-line{position:absolute;left:0;top:0;z-index:6;pointer-events:none;white-space:nowrap;opacity:0;color:#fff2cb;will-change:transform,opacity;
 text-shadow:0 1px 2px #00121c,0 -1px 2px #00121c,1px 0 2px #00121c,-1px 0 2px #00121c,0 1px 10px #00121cef}
#feat-line b{display:block;font:760 28px/1.05 ui-rounded,system-ui,sans-serif;letter-spacing:.01em}
#feat-line i{display:block;font:600 14px/1.3 ui-rounded,system-ui,sans-serif;font-style:normal;color:#b1ffe9;margin-top:2px}
body:has(.padpage:not([hidden]),#field-edge.covered) #feat-line{visibility:hidden}
@media(max-width:600px),(max-height:510px){#feat-line b{font-size:22px}#feat-line i{font-size:12px}}
`

// voice: the desk of games/alive, which may put a spoken line on the same element and the same pen. Without it everything here is as it was.
export function makeFeat({doc=globalThis.document,stage=null,voice=null}={}){
  // `round` is the round's own record, nobody's glass: its fastest flight is the true one, for the end of the round.
  // Each camera (the page, each of the stream's pictures) has its own record, fed what is on its own glass.
  let round=begin(),last=null,places=null,placesFor=null
  const cams=new Map()
  let el=null,big=null,small=null,painted=null,style=null
  function lens(id){
    let c=cams.get(id)
    if(!c){
      // The round has already heard the step that brought this camera
      // into the game. Start from that same trail, with zero distance
      // credited as seen before this picture. feed copies on each step.
      const state=Object.freeze({...begin(),who:round.who})
      c={id,state,seen:new Set(),seenAt:-Infinity,side:null,sideFor:null}
      cams.set(id,c)
    }
    return c
  }
  const fin_=t=>typeof t==='number'&&Number.isFinite(t)
  const cardNow=(t,id='page')=>{const c=cams.get(id)?.state.card;return !last?.result&&!last?.flight&&c&&fin_(t)&&t>=c.t&&t<c.until?c:null}
  // Which bodies are on this camera's glass now. Called by whoever draws, before it asks for the line.
  function look(id,{project,at,w,h}={}){
    try{
      const g=last;if(!g||typeof id!=='string')return null
      const c=lens(id),s=new Set()
      if(typeof project==='function'&&typeof at==='function'&&w>0&&h>0)for(const f of g.s.f){
        if(!f||f.out||f.within>=0)continue
        const p=at(f.i);if(!Array.isArray(p))continue
        const px=pixels(project(p),w,h)
        if(px&&px[0]>=0&&px[0]<=w&&px[1]>=0&&px[1]<=h)s.add(f.i)
      }
      c.seen=s;c.seenAt=g.s.time
      voice?.glass(id,{project,at,w,h,t:g.s.time})
      return c
    }catch{return null}
  }
  function hear(g){
    try{
      if(g?.result||g?.many!==30)return   // a match of thirty, and only while it is being fought
      const fr=frameOf(g);if(!fr)return
      const grid=g.s.grid
      if(placesFor!==grid){places=placesOf(grid);placesFor=grid}
      round=feed(round,fr,places,null).state
      for(const c of cams.values()){
        const fresh=fr.t-c.seenAt<=STALE
        c.state=feed(c.state,voice?.busy(c.id,fr.t)?{...fr,clash:true}:fr,places,fresh?c.seen:null).state
      }
      last=g
    }catch{}
  }
  const fade=(c,t)=>max(0,min(1,(t-c.t)/.25,(c.until-t)/.5))
  // The faces on the glass, for every body in sight: the line keeps off all of them.
  function faces(g,at,project,w,h){
    const out=[]
    for(const f of g.s.f){
      if(!f||f.out||f.within>=0)continue
      const p=at(f.i);if(!Array.isArray(p))continue
      const c=pixels(project(p),w,h),top=pixels(project(up(p,1.23*(f.size??1))),w,h)
      const q=c&&top&&face(c,top);if(q)out.push(q)
    }
    return out
  }
  const boxOf=(c,big_,small_)=>({w:max(c.big.length*big_*.62,c.small.length*small_*.56)+4,h:big_*1.05+small_*1.3+6})
  // The line stands beside its body, which must be on the glass: no body in the picture, no line.
  function stand(cam,c,g,{project,at,w,h,blocks,sizes}){
    const centre=pixels(project(at(c.by)),w,h)
    if(!centre||centre[0]<0||centre[0]>w||centre[1]<0||centre[1]>h)return null
    const box=boxOf(c,sizes[0],sizes[1])
    const p=place({w,h,at:centre,box,faces:faces(g,at,project,w,h),blocks,keep:cam.sideFor===c.t?cam.side:null})
    if(p){cam.side=p.side;cam.sideFor=c.t}
    return p&&{...p,box}
  }
  function make(){
    const root=doc.createElement('div')
    root.id='feat-line';root.setAttribute?.('aria-hidden','true')
    big=doc.createElement('b');small=doc.createElement('i');root.append(big,small)
    style=doc.createElement('style');style.textContent=ink+(voice?.ink??'');doc.head?.append(style)
    ;(stage??doc.getElementById?.('stage'))?.append(root)
    return root
  }
  // Rectangles that are not the world: the names already on the glass, and the controls.
  function blocksOf(host){
    const out=[]
    try{
      const nodes=doc.querySelectorAll?.('#field-names span, #field-edge>*, #games>div.on')??[]
      const o=host.getBoundingClientRect()
      for(const n of nodes){
        if(n.hidden)continue
        const r=n.getBoundingClientRect();if(r.width&&r.height)out.push({left:r.left-o.left,top:r.top-o.top,right:r.right-o.left,bottom:r.bottom-o.top})
      }
    }catch{}
    return out
  }
  // The live page: called where the names are drawn. (view,at) as the names are.
  function draw(view,at){
    try{drawLine(view,at)}catch{}
  }
  function drawLine(view,at){
    if(!doc||!last)return
    const g=last,t=g.s.time
    const host=stage??doc.getElementById?.('stage');if(!host)return
    const picture=view?.old??view
    if(!picture?.project||typeof at!=='function')return
    const w=host.clientWidth,h=host.clientHeight
    if(!(w>0&&h>0))return
    const cam=look('page',{project:picture.project,at,w,h}),v=voice?.card('page',t)??null,c=v??cardNow(t,'page')
    voice?.tell(v)
    if(!cam||!c){if(el&&painted!==0){el.style.opacity='0';painted=0}return}
    if(!el)el=make()
    const phone=w<600||h<510,sizes=phone?[22,12]:[28,14]
    const p=v?voice.stand('page',v,{w,h,blocks:blocksOf(host),faces:()=>faces(g,at,picture.project,w,h),size:voice.sizes[phone?'phone':'page'][0],now:t}):
      stand(cam,c,g,{project:picture.project,at,w,h,blocks:blocksOf(host),sizes})
    if(!p){if(painted!==0){el.style.opacity='0';painted=0}return}
    const key=c.key??String(c.t)
    if(el.dataset.t!==key){big.textContent=c.big;small.textContent=c.small;el.dataset.t=key;if(voice)el.className=v?'voice':''}
    if(v){big.dataset.who=v.name;el.style.setProperty?.('--who',p.tint)}
    el.style.width=p.box.w.toFixed(0)+'px'
    el.style.textAlign=p.side==='middle'?'center':p.side==='left'?'right':'left'
    el.style.transform=`translate3d(${p.left.toFixed(1)}px,${p.top.toFixed(1)}px,0)`
    const o=(p.alpha??fade(c,t)).toFixed(2);if(o!==painted){el.style.opacity=o;painted=o}
  }
  // The stream: the same line as ink on its own 1280 x 720 picture, one record for each of its cameras (id). pen is a 2d context already scaled to that size.
  function paint(pen,{id='stream',project,at,w=1280,h=720,blocks=[],t,quiet=false}={}){
    try{
      if(!pen||!pen.fillText||!last||typeof project!=='function'||typeof at!=='function')return
      const g=last,now=t??g.s.time,cam=look(id,{project,at,w,h}),v=voice?.card(id,now)??null,c=v??cardNow(now,id)
      voice?.quiet(id,quiet,now)
      if(quiet&&!v||!cam||!c)return
      // games/wants puts its patch on the next line, word for word
      const sizes=v?voice.sizes.air:[34,17],p=v?voice.stand(id,v,{project,at,w,h,blocks,faces:faces(g,at,project,w,h),size:sizes[0],now}):stand(cam,c,g,{project,at,w,h,blocks,sizes})
      if(v){if(p)voice.write(pen,v,p);return}
      if(!p)return
      const right=p.side==='left',x=right?p.left+p.box.w:p.left,y=p.top
      pen.save?.()
      try{
        pen.globalAlpha=fade(c,now);pen.textAlign=right?'right':'left';pen.textBaseline='top';pen.lineJoin='round'
        const word=(s,px,wt,color,yy)=>{
          pen.font=wt+' '+px+'px system-ui, sans-serif'
          if(pen.strokeText){pen.strokeStyle='rgba(0,18,28,.92)';pen.lineWidth=5;pen.strokeText(s,x,yy,p.box.w)}
          pen.fillStyle=color;pen.fillText(s,x,yy,p.box.w)
        }
        word(c.big,sizes[0],780,'#fff2cb',y)
        word(c.small,sizes[1],620,'#b1ffe9',y+sizes[0]*1.05+2)
      }finally{pen.restore?.()}
    }catch{}
  }
  return {
    hear:voice?g=>{hear(g);voice.hear(g,id=>{const c=cams.get(id);return c?{card:cardNow(g.s.time,id),last:c.state.last}:null})}:hear,
    look,draw,paint,cardNow,voice,
    // Does a voice stand on this glass, or did it just now? Then the radio story waits its turn.
    speaks:id=>!!voice?.speaks(id),
    leave(){
      el?.remove?.();style?.remove?.();voice?.leave()
      el=style=painted=big=small=null
      cams.clear()
      last=null
    },
    get state(){return round},
    camState:id=>cams.get(id)?.state??null,
    // The end of the round, said once on the page's toast; the stream asks again for the same words without saying them.
    // The round's own fastest, whether or not any camera saw it.
    toast(name){const r=end(round,{name});round=r.state;return r.line},
    line(name){return lineOf(round,{name})},
    close(){el?.remove?.();el=null}
  }
}
