import {DWELL,HOLD} from './reader.mjs'
import {atlas} from './enamel.mjs'
import {press} from './etch.mjs'
import {WALLS,intact} from './walls.mjs'
import {read} from './law.mjs'
import {compose} from './type.mjs'
import {setting,place,limit} from './glass.mjs'
import {impression} from './lens.mjs'
import {lamp} from './lamp.mjs'
import {paper} from './paper.mjs'

const {abs,sqrt,min,max}=Math
// One projection for the stone, the moving impression and the fast rejection
// of a wall entirely to one side of the picture (including oblique views).
function project({VP:v,off},w){
  const [a,b]=w.face,x=w.at[0]+off[0],y=w.at[1]+off[1],z=w.at[2]+off[2]
  const d=x*x+y*y+z*z
  if(a*x+b*z>=-.5||d>=230*230)return null
  const c=j=>v[j]*x+v[4+j]*y+v[8+j]*z+v[12+j]
  const r=j=>w.width*(b*v[j]-a*v[8+j]),s=j=>-w.height*v[4+j]
  const depth=c(3),fx=c(0),fy=c(1),rw=r(3),sw=s(3)
  if(depth+(.5*(abs(rw)+abs(sw)))<=0)return null
  for(let axis=0;axis<2;axis++){
    const u=axis?fy:fx,i=r(axis),j=s(axis)
    if(u-depth>.5*(abs(i-rw)+abs(j-sw))||-u-depth>.5*(abs(i+rw)+abs(j+sw)))return null
  }
  const m=new Float32Array(16)
  for(let i=0;i<4;i++){
    m[i]=r(i);m[4+i]=s(i);m[12+i]=c(i)-.5*(m[i]+m[4+i])
  }
  return {m,depth,fx,fy,across:[m[0],m[1],rw],down:[m[4],m[5],sw],fade:min(1,(230-sqrt(d))/40)}
}

const ease=k=>k*k*(3-2*k)
function opened(page,q,i,tick,list){
  const r=q.reading?.wall===i?q.reading:null
  const pick=r?list.findIndex(t=>t.id===r.id):-1
  const t=pick>=0&&r.open!=null?list[pick]:null
  if(t){
    page.closing=null
    page.opening=limit((tick-r.open)/42)
  }else if(page.opening>0){
    page.closing??={tick:page.tick??tick,from:page.opening}
    page.opening=page.closing.from*limit(1-(tick-page.closing.tick)/27)
  }
  const amount=ease(page.opening||0)
  const target=t??(amount?page.detail:null)
  return {amount,target,pick:pick+1,focus:r?limit((tick-r.since)/DWELL):0,
    hold:r?.hold!=null?limit((tick-r.hold)/HOLD):0,why:t?r.why:page.why}
}


function same(list,b){
  return !!b&&list.length===b.length&&list.every((t,i)=>t.print===b[i].print&&t.id===b[i].id&&
    t.spark===b[i].spark&&t.lines[0]===b[i].lines[0])
}

export function makePicture(doc,{calm=false,gl}={}){
  const pages=WALLS.map(()=>({})),rack=paper(doc)
  let model,art,lens,owner,last,cutter
  const stats={draws:0,prints:0,prepared:0,writes:0,get ink(){return lens?.writes??0}}
  function print(p){
    if(last?.p===p)return last.image
    last={p,image:cutter.draw(p,rack.get(p))}
    return last.image
  }
  const stamp=p=>rack.get(p)?.data??print(p)
  const hide=()=>lens?.hide()
  function lost(){model=null;hide()}
  function prepare(g){
    if(owner!==g){
      owner?.canvas?.removeEventListener?.('webglcontextlost',lost)
      owner=g
      g.canvas?.addEventListener?.('webglcontextlost',lost)
    }
    art??=atlas(doc)
    cutter??=press(doc)
    model=lamp(g,art,pages)
  }
  if(gl)prepare(gl)
  function draw(bag,state,tick,grid,button='V'){
    const {gl, gain, W,H}=bag
    if(gl.isContextLost?.()){hide();return null}
    rack.prepare(state.topics)
    let drawing=false,reader=null
    for(let i=0;i<WALLS.length;i++){
      const wall=WALLS[i],run=project(bag,wall)
      if(!run||!intact(grid,wall))continue
      if(!model||owner!==gl)prepare(gl)
      const page=pages[i],list=read(state,i,tick)
      if(tick<page.tick){page.list=null;page.opening=0;page.before=null;page.change=null}
      const e=opened(page,state,i,tick,list),{amount,target:t}=e
      const arrival=(t??list[0])?.spark?.arrival[i]
      const age=arrival==null?-1:(tick-arrival)/130
      const travel=age>=0&&age<1?age:-1
      if(amount&&run.depth>0&&t){
        const spot=place(W,H,run.fx/run.depth,run.fy/run.depth)
        const opts={t,wall,button,why:e.why,stretch:setting(W,H),tick,run,spot,amount,hold:e.hold,travel}
        reader={spot,amount,paint(){
          lens??=impression(doc,art,print,calm)
          lens.paint(opts);stats.draws++
        }}
      }
      page.detail=t;page.why=e.why
      // While a print fills the lens, there is no second copy underneath.
      // Set fresh street lettering when the reader starts to put it back.
      const fade=run.fade*(1-(calm?amount:ease(limit((amount-.26)/.74))))
      if(fade<.001){
        if(!same(list,page.list)){page.list=null;page.before=null;page.change=null}
        page.tick=tick
        continue
      }
      // Let a fresh impression dry for at most the first tenth of a
      // second of its fade. A slow or missing press still gets full ink.
      const drying=a=>!a.spark&&tick-a.born<12&&rack.get(a.print)===null
      const changed=!same(list,page.list)&&(!page.list||!list.some(a=>!a.spark&&tick-a.born<2||drying(a)))
      if(changed&&page.list&&tick-page.tick<60){
        page.before=true;page.change=tick
      }
      page.tick=tick
      const mix=page.change==null?1:ease(limit((tick-page.change)/39))
      if(mix===1){page.before=null;page.change=null}
      if(changed){
        if(!drawing){drawing=true;gl.activeTexture(gl.TEXTURE0)}
        // On first sight there is no previous plate to keep. Set just
        // the words while the cut dries, leaving its place in the sheet.
        const ink=!page.list&&list.some(drying)?list.map(a=>drying(a)?{...a,print:null}:a):list
        model.write(page,compose(art,wall,ink),ink,stamp,stats)
        page.list=ink
      }
      if(!drawing){drawing=true;gl.activeTexture(gl.TEXTURE0)}
      model.draw(page,run.m,[tick,fade/max(.001,gain),fade,mix],[e.pick,e.focus,travel,+calm])
      stats.draws++
    }
    if(drawing){gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)}
    if(!reader)hide()
    return reader
  }
  return {stats,draw,hide,close:rack.close}
}
