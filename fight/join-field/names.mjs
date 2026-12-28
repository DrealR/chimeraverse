// The stage has already projected the actual walls, tilted horizon and
// bodies. Hang one small stroke of light from each name to that same coat.
import {clear} from '../games/harbor/angles.mjs'

const {abs,min,max,hypot,atan2}=Math
const clamp=(x,a,b)=>max(a,min(x,b))
const up=(p,h)=>[p[0],p[1]+h,p[2]]
const pixels=(q,w,h)=>q&&q.w>.45&&Number.isFinite(q.x+q.y)?
  [(q.x+1)*w/2,(1-q.y)*h/2]:null
// A local understudy and a district fighter may both be Kite. Number
// only the colliding captions. The roster and the two hands never change.
export function named(people){
  if(people.length<2)return people
  return people.map(p=>people.some(q=>p.i!==q.i&&p.name===q.name)?
    {...p,name:p.name+' · '+(p.i+1)}:p)
}
export function crowns({people,bodies,at,harbor,eye,width:w,height:h,project,blocked,keepOut=[]}) {
  if(!people.length||!(w>0&&h>0)||!project)return []
  const faces=[],tips=[],names=[],list=named(people)
  const small=w<600||h<510
  // Only the bending, already posed chassis knows the tyres' height.
  for(const f of bodies){
    const i=f.i
    if(f.out||f.within>=0||!at[i])continue
    const machine=harbor?.find(q=>q.i===i&&(q.pivot!=null||q.rush))
    const p=machine?.x??at[i],body=project(p),centre=pixels(body,w,h)
    if(!centre||centre[0]<0||centre[0]>w||centre[1]<0||centre[1]>h)continue
    // The shoulder pivot sits below the helmet on an upright machine.
    // Folded down, follow the roof at its suspension height.
    const rise=machine?.rig?max(.94,machine.pivot*1.2):machine?.rush?2.35:1.23*(f.size??1)
    const head=up(p,rise),top=pixels(project(head),w,h)
    if(!top)continue
    const [cx,cy]=centre,[x,y]=top
    const r=clamp(hypot(x-cx,y-cy)*.32,5,68)
    faces.push({x:cx+(x-cx)*.64,y:cy+(y-cy)*.64,r,cx,cy,depth:body.w})
    const person=list.find(q=>q.i===i)
    if(!person||!clear(head,eye,blocked,.45))continue
    // Looking down on a fighter shortens the projected head. Keep the
    // ink out of the helmet, even on a straight overhead view.
    const wide=min(w-10,12+person.name.length*(small?8.4:9.4))
    tips.push({depth:body.w,mark:{...person,width:wide,tip:[x,min(cy-6,y-2)]}})
  }
  // Resolve crossings in seat order. Try higher light first, then the
  // two shoulders. Never let two words blot each other out or sit on a face.
  for(const {mark,depth} of tips){
    const {tip:[tx,ty],width}=mark
    const edge=width/2+5
    // A tall foreground coat can cross a more distant name well below
    // the helmet. Carry the thread out to the nearer shoulder if needed.
    const coats=faces.filter(p=>p.r>12&&p.depth<depth*.8&&abs(tx-p.cx)<3*edge+2*p.r+16)
    const shifts=coats.length?[0,-1,1,-2,2]:[0,-1,1]
    let placed=false
    for(let line=0;line<5&&!placed;line++){
      const y=ty-19-21*line
      if(y<14)break
      for(const shift of shifts){
        const x=clamp(tx+shift*(edge+8),edge,w-edge)
        if(keepOut.some(b=>x+width/2>=b.left-3&&x-width/2<=b.right+3&&y+11>=b.top&&y-11<=b.bottom))continue
        if(names.some(p=>abs(p.x-x)<(width+p.width)/2+4&&abs(p.y-y)<20))continue
        if(faces.some(p=>abs(p.x-x)<width/2+p.r+2&&abs(p.y-y)<11+p.r))continue
        if(coats.some(p=>abs(p.cx-x)<width/2+p.r*1.35+2&&y>=min(p.y,p.cy)-p.r-11&&y<=max(p.y,p.cy)+p.r+11))continue
        names.push({...mark,x,y})
        placed=true
        break
      }
    }
  }
  return names
}

export const ink=`
#field-names{position:absolute;inset:0;z-index:5;pointer-events:none;overflow:hidden;contain:strict}
body:has(.padpage:not([hidden]),#golive-panel,#field-edge.covered) #field-names{visibility:hidden}

#field-names::after{content:"";position:absolute;inset:0;opacity:var(--shade,0);background:#0b1621}
#field-names span{position:absolute;left:0;top:0;white-space:nowrap;color:#b1ffe9;font:650 15px/1.2 ui-rounded,system-ui,sans-serif;letter-spacing:.025em;
 text-shadow:0 1px 2px #00121c,0 -1px 2px #00121c,1px 0 2px #00121c,-1px 0 2px #00121c,0 1px 8px #00121cef;
 transition:color .32s ease;will-change:transform}
#field-names span::after{content:"";position:absolute;left:50%;top:calc(50% + 9px);width:1px;height:var(--thread);transform-origin:top;transform:rotate(var(--turn));background:linear-gradient(currentColor,transparent);filter:drop-shadow(0 0 2px #192930)}
#field-names .mine{color:#fff2cb}
#field-names .away{color:#ffd69a}
@media(max-width:600px),(max-height:510px){#field-names span{font-size:13px}}
`

export function letters(stage,doc=document){
  const root=doc.createElement('div'),lit=new Map()
  root.id='field-names'
  root.setAttribute('aria-hidden','true') // The rail already speaks these names.
  stage.append(root)
  // Read the glass before moving the strokes. Hidden controls have no
  // area. Reuse the actual CSS rectangles, including a phone's safe area.
  function margins(){
    const blocks=doc.querySelectorAll?.('#field-edge>*, #games>div.on, #golive-bar')??[]
    if(!blocks.length)return []
    const {left:x,top:y}=stage.getBoundingClientRect(),avoid=[]
    for(const el of blocks){
      if(el.hidden)continue
      const {left,top,right,bottom,width,height}=el.getBoundingClientRect()
      if(width&&height)avoid.push({left:left-x,top:top-y,right:right-x,bottom:bottom-y})
    }
    return avoid
  }
  let shade=0
  function draw(frame,dt){
    if((frame.shade??0)!==shade)root.style.setProperty('--shade',String(shade=frame.shade??0))
    if(!frame.people.length&&!lit.size)return
    // Fading coats still move. A wall, a passenger or a turn away,
    // however, leaves no surface to write on at the old position.
    let people=frame.people
    for(const [i,m] of lit)if(!people.some(p=>p.i===i)){
      if(people===frame.people)people=people.slice()
      people.push({...m.person,leaving:true})
    }
    const placed=crowns({...frame,people,keepOut:frame.keepOut??margins()})
    for(const p of placed){
      if(!lit.has(p.i)){
        const node=doc.createElement('span')
        node.dataset.seat=String(p.i)
        root.append(node)
        lit.set(p.i,{node,light:0})
      }
      const m=lit.get(p.i),{node}=m
      m.seen=true
      m.person={i:p.i,me:p.me,away:p.away,name:p.name}
      m.leaving=p.leaving
      if(node.textContent!==p.name){node.textContent=p.name;m.light=0;m.painted=false}
      if(p.away!==m.away)node.classList.toggle('away',!!(m.away=p.away))
      if(p.me!==m.me)node.classList.toggle('mine',!!(m.me=p.me))
      const x=p.x.toFixed(1),y=p.y.toFixed(1)
      const dx=p.tip[0]-p.x,dy=p.tip[1]-p.y-9
      const length=hypot(dx,dy).toFixed(1),turn=atan2(-dx,dy).toFixed(3)
      if(x!==m.x||y!==m.y){
        node.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'
        m.x=x;m.y=y
      }
      if(length!==m.length)node.style.setProperty('--thread',(m.length=length)+'px')
      if(turn!==m.turn)node.style.setProperty('--turn',(m.turn=turn)+'rad')
    }
    for(const [i,m] of lit){
      const before=m.light
      m.light=clamp(before+(m.leaving?-5:4)*dt,0,1)
      if(!m.seen||m.leaving&&!m.light){m.node.remove();lit.delete(i);continue}
      if(!m.painted||before!==m.light){
        m.node.style.opacity=String(m.light*m.light*(3-2*m.light))
        m.painted=true
      }
      m.seen=false
    }
  }
  return {draw,close(){lit.clear();root.remove()}}
}
