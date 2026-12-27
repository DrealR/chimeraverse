// Looking closer brings a copy of the engraving to the inside of the lens.
// Its four corners travel from the projected stone to the reading position.
// The camera, and therefore a player's aim, remains entirely in their hands.
import {W,H,fonts} from './enamel.mjs'
import {compose} from './type.mjs'
import {WALLS} from './walls.mjs'
import {limit} from './glass.mjs'

const {sin,PI,floor,ceil,sqrt,round,min,max}=Math
export function frame(w,h,{pane:[x,y,a,b]},{depth:d,fx,fy,across:r,down:s},k){
  // Homogeneous clip coordinates. Divide by w only after bringing the corners in.
  const q=(1-k)/d
  const u=[q*r[0]+2*k*a,q*r[1],q*r[2]],v=[q*s[0],q*s[1]-2*k*b,q*s[2]]
  const top=[fx*q+x*k-(u[0]+v[0])/2,fy*q+y*k-(u[1]+v[1])/2,1-(u[2]+v[2])/2]
  const column=([x,y,z],n)=>[w*(z+x)/(2*n),h*(z-y)/(2*n),0,z/n]
  return [...column(u,W),...column(v,H),0,0,1,0,...column(top,1)]
}

const ease=k=>k*k*(3-2*k)
const alpha=(node,n)=>{
  const value=String(round(1000*n)/1000)
  if(node.style.opacity!==value)node.style.opacity=value
}
const rgb=c=>'rgb('+c.slice(0,3).map(x=>round(255*sqrt(x))).join(',')+')'
function ink(c,row,print){
  if(row.print){
    c.drawImage(print(row.print),row.x,row.y,row.width,row.height)
    return
  }
  c.save()
  c.font=fonts[row.font];c.fontKerning='none';c.fillStyle=rgb(row.ink)
  c.translate(row.x,row.y);c.scale(row.k,row.k/row.stretch)
  c.fillText(row.line,0,0)
  c.restore()
}
function sheet(doc,parent,tag='canvas'){
  const e=doc.createElement(tag)
  Object.assign(e.style,{position:'absolute',left:'0',top:'0',pointerEvents:'none'})
  parent.append(e)
  return e
}

// Only an arriving voice needs fresh ink. Movement, a fade and the journey
// of a gift use the same little set of canvases, never a screen-sized redraw.
export function impression(doc,art,print,calm){
  const stage=doc.getElementById('stage'),page=sheet(doc,stage,'div')
  page.setAttribute('role','img')
  page.hidden=true
  Object.assign(page.style,{width:W+'px',height:H+'px',transformOrigin:'0 0',zIndex:'1'})
  const plate=sheet(doc,page)
  plate.width=W;plate.height=H
  plate.getContext('2d').drawImage(art.image,0,0,W,H,0,0,W,H)
  const lines=Array.from({length:6},()=>({node:sheet(doc,page)}))
  const sparks=[-1,1].map(side=>{
    const e=sheet(doc,page,'div')
    Object.assign(e.style,{font:'52px/72px serif',textAlign:'center',width:'72px',color:'#ffdb88',textShadow:'0 0 14px #fd8434'})
    e.textContent='✦'
    return {e,side}
  })
  let last=null,writes=0,sw,sh,tw,th,previous
  function set(p){
    const {t,wall,button,why,stretch}=p
    const rows=compose(art,wall,[],{impression:true,detail:t,button,why,stretch})
    page.setAttribute('aria-label',rows.filter(r=>r.line).map(r=>r.line).join(' '))
    for(const [j,strip] of lines.entries()){
      const src=rows.filter(r=>r.lineNo===j),c=strip.node
      c.hidden=!src.length
      if(!src.length){strip.born=null;continue}
      strip.born=src[0].born
      const same=strip.src?.length===src.length&&src.every((r,i)=>{
        const b=strip.src[i]
        return r.line===b.line&&r.print===b.print&&r.k===b.k&&r.ink===b.ink&&r.stretch===b.stretch&&r.x===b.x&&r.y===b.y
      })
      if(same)continue
      const top=floor(min(...src.map(r=>r.print?r.y:r.y-51*r.k/r.stretch)))-1
      const bottom=ceil(max(...src.map(r=>r.y+(r.print?r.height:16*r.k/r.stretch))))+1
      c.style.top=top+'px';c.width=W;c.height=bottom-top
      const ctx=c.getContext('2d')
      ctx.translate(0,-top)
      for(const row of src)ink(ctx,row,print)
      strip.src=src;writes++
    }
    last={lines:t.lines,print:t.print,ended:t.ended,wall,button,why,stretch}
  }
  function paint(p){
    const {amount,spot,run,t,tick,hold,travel}=p
    // A sender can see the spark leave at once. Wait for the last face
    // before confirming the crossing, and for this face at the other end.
    const a=t.spark?.arrival
    if(a&&(p.why==='sent'&&a.some(n=>n>tick)||p.why==='carried'&&a[WALLS.indexOf(p.wall)]>tick)){
      p={...p,why:'travelling'}
    }
    if(sw!==spot.W||sh!==spot.H||page.hidden){
      tw=stage.clientWidth||spot.W;th=stage.clientHeight||spot.H
      sw=spot.W;sh=spot.H
    }
    if(last?.lines!==t.lines||last?.print!==t.print||last?.ended!==t.ended||last?.wall!==p.wall||
        last?.button!==p.button||last?.why!==p.why||last?.stretch!==p.stretch)set(p)
    const transform='matrix3d('+frame(tw,th,spot,run,calm?1:amount).join(',')+')'
    if(previous!==transform){page.style.transform=transform;previous=transform}
    alpha(page,calm?amount:ease(limit(amount/.48)))
    const full=ease(limit((amount-.10)/.78))*ease(limit((t.gone-tick)/136))
    for(const {node,born} of lines)if(born!=null)alpha(node,full*ease(limit((tick-born)/52)))
    for(const {e,side} of sparks){
      const moving=travel>=0,light=moving?sin(PI*travel):hold
      alpha(e,full*ease(limit(light/.42)))
      if(!light)continue
      const x=calm?.358:moving?.464*light:.358*(1-hold)
      const y=calm?.804:moving?.915-.815*travel:.804+.114*sin(hold*PI/2)
      e.style.transform='translate('+((.5+side*x)*W-36)+'px,'+(y*H-36)+'px) scale('+(calm?1:.9+.75*light)+')'
    }
    if(page.hidden)page.hidden=false
  }
  return {paint,hide(){if(!page.hidden)page.hidden=true},get writes(){return writes}}
}
