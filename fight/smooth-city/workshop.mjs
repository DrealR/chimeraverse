// Only a city that promises to keep its walls uses this workshop. The old
// view and a city that can step down still have their original route.
import {districts} from './district.mjs'
import {shelf} from './lanterns.mjs'
import {horizon} from './horizon.mjs'
import {askEdge,finishEdge} from './edge.mjs'
import {waiting,changes,distanceShare,notice} from './law.mjs'
import {arriving,mendFaces,showFaces} from './return.mjs'
import {makeUploads} from './upload.mjs'

export function workshop(gl,card,town){
  const {give,mesh,free,hold,plain,stats,now}=card
  const {fronts,grids,cities,cityOf,wears,spawn,look,stop,askFar,place,cut,shadeBox,letGo,ticket,phone}=town
  const islands=horizon(gl,{mesh,give,fronts,grids,cityOf,wears,cities})
  const goods=shelf(gl,{wares:town.wares,mesh,free,give,keeps:true})
  const uploads=makeUploads(gl,{mesh,free,now,stats})
  Object.assign(stats,{maskBytes:0,meshBytes:0,maxMeshBytes:0,uploadMs:0,maxUploadMs:0,instances:0})
  // Keep a single light skyline per grid on this card. On phones a visit
  // to another world can release the detailed wall and keep that skyline.
  const parked=new Map()
  let ending=false
  function beforeFlight(firstOf){
    stats.originalBytes=0
    if(fronts)for(const [world,g] of grids.entries())if(fronts.has(g)){
      const c=cityOf(g,world)
      if(c){firstOf(c);stats.originalBytes+=g.cells.byteLength}
    }
  }
  // A sleeping phone still hears the actual grid, including Mend. Retain
  // only differences from the standing plan. A window changing colour
  // while nobody is here has the same occupancy and costs no entry.
  function away(grid,dirty){
    const book=parked.get(grid)?.book
    if(book)for(const i of dirty){
      if(!!grid.cells[i]===!!book.standing[i])book.changed.delete(i)
      else book.changed.add(i)
    }
  }
  function start(c,first){
    const {grid,key,mine}=c,{X,Y,Z,cells}=grid
    const mask=changes(grid),front=fronts?.get(grid)
    Object.assign(c,{mask,holes:mask.holes,missing:0,wait:waiting(grid),returning:new Map(),homeFaces:0})
    if(front){
      if(front.districts)c.district=districts()
      const bed=parked.get(grid)
      if(bed){Object.assign(c,bed);parked.delete(grid)}
      else{
        c.front=mesh(front.data,front.index)
        if(front.inside)c.firstRoom=mesh(front.inside.data,front.inside.index)
        if(front.far)islands.put(c,front.far)
      }
      c.show=1
      c.detail=0
    }
    let late
    if(c.book){
      mine.set(c.book.standing)
      late=c.book.changed
    }else{
      late=new Set()
      for(let i=0;i<first.length;i++){
        if(first[i])mine[i]=1
        if(!first[i]!==!cells[i])late.add(i)
      }
      if(phone&&front)c.book={standing:mine.slice(),changed:late}
    }
    c.live=mine.slice()
    // The workshop opens only for a city we are looking at. Its plan is
    // immutable, so changes before the first visit go straight to the queue.
    c.wake=()=>{
      c.wake=null
      try{
        const thread=c.tailor=spawn()
        thread.onmessage=({data})=>{
          if(thread!==c.tailor||data.key!==key)return
          if(data.bad)lost(c,data.bad)
          else c.inbox.push(data)
        }
        thread.onerror=e=>{
          e.preventDefault?.()
          if(thread===c.tailor)lost(c,'its thread failed: '+(e.message??''))
        }
        if(front)askFar(c)
        const copy=first.slice()
        thread.postMessage({do:'city',key,keeps:true,X,Y,Z,cells:copy,look,shore:c.far?.request},[copy.buffer])
      }catch(error){lost(c,'no second thread here: '+error.message)}
    }
    if(late.size)hear(c,first,late)
    return c
  }
  function empty(c){
    for(const m of c.inbox)uploads.drop(m)
    c.inbox.length=0
  }
  function drop(c){
    empty(c)
    for(const p of c.list.values())if(p.inside)free(p.inside)
    if(c.front&&!ending){
      parked.set(c.grid,{front:c.front,firstRoom:c.firstRoom,far:c.far?.parts?c.far:null,first:c.first,book:c.book})
      c.far=c.front=c.first=null
    }else if(c.front){
      free(c.front)
      if(c.firstRoom)free(c.firstRoom)
    }
    c.tailor?.terminate()
    c.tailor=null
  }
  function lost(c,why){
    if(!c.front)return stop(why)
    empty(c)
    c.tailor?.terminate()
    c.tailor=null
    c.quiet=true
    stats.why=why
    c.flying.clear()
    c.sent.clear()
    c.wait=waiting(c.grid)
    c.group=c.out=0
  }
  function hear(c,first,dirty){
    const t=now()
    notice(c,first,dirty,arriving)
    c.heard=(c.heard??0)+now()-t
  }
  function mend(c,eye){
    if(c.tailor&&c.dressed&&c.out<2&&(c.wait.size||c.group))askEdge(c,eye,ticket(),now,stats)
  }
  function sendMask(c){
    const {X,Y,Z}=c.grid,T=gl.TEXTURE_3D
    c.district?.paint(c.mask,c.wait.size||c.out||c.group)
    stats.districts=c.district?.count??0
    stats.maskBytes=0
    if(!c.gone||c.mask.dirty){
      if(!c.gone){
        c.gone=gl.createTexture()
        hold(1,T,c.gone)
        gl.texStorage3D(T,1,gl.RGBA8,X,Y,Z)
        plain(T,gl.LINEAR)
        gl.texParameteri(T,gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE)
      }else hold(1,T,c.gone)
      stats.maskBytes=c.mask.flush((x,y,z,w,h,d,data)=>gl.texSubImage3D(T,0,x,y,z,w,h,d,gl.RGBA,gl.UNSIGNED_BYTE,data))
      stats.sent+=stats.maskBytes
    }
    mendFaces(gl,c,stats,shadeBox)
  }
  function put(c,which,{k,data,index,staged,homes}){
    const p=place(c,k)
    if(p[which])free(p[which])
    const m=p[which]=index.length?staged??mesh(data,index):null
    if(m&&homes)Object.assign(m,{homes,original:index})
    if(c.dressed)shadeBox(c,k)
  }
  function accept(c,m){
    if(m.piece){
      const s=[...c.slabs.values()].find(v=>v.n===m.n)
      if(!s){uploads.drop(m);return}
      if(s.mesh)free(s.mesh)
      s.mesh=m.piece.staged??mesh(m.piece.data,m.piece.index)
      s.asked=false
      letGo(c,s)
      return
    }
    if(m.far){islands.put(c,m.far,m.upgrade);return}
    for(const p of m.walls)put(c,'wall',p)
    for(const p of m.layers)put(c,p.inside?'inside':'torn',p)
    for(const p of m.cuts){cut(c,p);shadeBox(c,p.k)}
    if(m.n)finishEdge(c,m,now,stats)
    else if(m.done){
      c.dressed=true
      c.batch=m.batch??1
      askFar(c)
      if(c.shade)c.shade.dirty=[-1,-1,1,1]
    }
  }
  function take(c){
    c.received=now()
    c.wake?.()
    uploads.begin()
    while(c.inbox.length&&uploads.open()){
      const m=c.inbox[0]
      if(!uploads.stage(m))break
      c.inbox.shift()
      accept(c,m)
    }
    uploads.end()
  }
  function finish(c,whole){
    if(c.far?.rise<1)c.far.rise=Math.min(1,c.far.rise+1/36)
    if(c.front&&whole)c.detail=Math.min(1,c.detail+1/36)
    stats.missing=c.missing
    stats.wallMs=(c.heard??0)+now()-c.received
    c.heard=0
    if(c.dressed&&c.show>=1)stats.maxWallMs=Math.max(stats.maxWallMs??0,stats.wallMs)
  }
  function skyline(c,o,at,b,flip,fine,both){
    const altitude=c.front?distanceShare(at.map(x=>-x),b):0
    const high=!c.district&&(c.missing||c.wait.size||c.out)?0:altitude
    const local=high&&c.district?.count&&c.detail?c.district:null
    const share=c.front?Math.max(1-c.detail,high):0
    let triangles=0
    if(share>0){
      if(local)give(o,{uDistrict:[1,1-c.detail]})
      give(o,{uShow:share,uOther:0,uWait:c.missing?1:0,uHigh:high>0?1:0,uFine:high>0?0:flip?0:fine})
      triangles+=both({wall:c.front})
      if(c.missing&&c.detail<1&&c.firstRoom){
        give(o,{uWait:3})
        triangles+=both({wall:c.firstRoom})
      }
      if(local)give(o,{uDistrict:[-1,1-c.detail]})
      give(o,{uShow:1,uOther:share,uWait:0,uHigh:local&&high===1?1:0,uFine:flip?0:fine})
    }
    if(!flip)stats.outline=share
    return {share,altitude,triangles,local}
  }
  function across(o,VP,from,low,{share,altitude,local}){
    if(local)give(o,{uDistrict:[0,0],uHigh:0})
    if(share>0)give(o,{uOther:0})
    const n=islands.draw(o,VP,from,low,altitude)
    return [n,goods.draw(o,from,altitude,stats)]
  }
  function rooms(o,holes){
    give(o,{uWait:3})
    let n=0
    for(const {inside:m} of holes)if(m){
      gl.bindVertexArray(m.vao)
      gl.drawElements(gl.TRIANGLES,m.n,m.type,0)
      n+=m.n/3
    }
    give(o,{uWait:0})
    return n
  }
  return {beforeFlight,start,drop,hear,away,sendMask,mend,take,finish,skyline,across,goods,rooms,
    far:islands.far,extra:m=>showFaces(gl,m),
    begin(){stats.instances=0;islands.begin();goods.begin()},
    end(){
      ending=true
      goods.end()
      for(const {front,far,firstRoom,first} of parked.values()){
        if(first)gl.deleteTexture(first)
        free(front)
        if(firstRoom)free(firstRoom)
        for(const p of far?.parts??[])free(p.m)
      }
      parked.clear()
    }}
}
