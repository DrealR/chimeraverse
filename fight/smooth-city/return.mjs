// A stone arrives before the worker's reply. Borrow just its original
// triangles, keeping the same paint, position, shadow and reflection. There
// is one short index list per affected wall, even for a whole returning floor.
import {home,patch} from './law.mjs'

export function arriving(c,i,back){
  const {X,Z}=c.grid
  const k=patch(i%X,Math.floor(i/c.ny),Math.floor(i/X)%Z)
  const p=c.list.get(k)
  // A sill can have both a face on the canal and one in the room.
  // A floor between two rooms may have no face outdoors at all.
  const front=borrow(c,p?.wall,k,i,back),inner=borrow(c,p?.inside,k,i,back)
  if(back&&!front&&!inner)c.back.add(i)
  else c.back.delete(i)
}

function borrow(c,m,k,i,back){
  if(!m?.homes||!back&&!m.arriving?.has(i))return false
  const j=home(m.homes,i)
  if(j<0)return false
  m.arriving??=new Map()
  if(back)m.arriving.set(i,j)
  else m.arriving.delete(i)
  c.returning.set(m,k)
  return true
}

export function mendFaces(gl,c,stats,shadeBox){
  for(const [m,k] of c.returning){
    const {arriving,original,homes}=m
    shadeBox(c,k)
    c.homeFaces+=arriving.size-(m.homeCount??0)
    m.homeCount=arriving.size
    if(!arriving.size){m.extra=0;continue}
    let size=0
    for(const j of arriving.values())size+=(homes[j+2]??original.length)-homes[j]
    const index=new original.constructor(size)
    let pos=0
    for(const j of arriving.values()){
      const start=homes[j],end=homes[j+2]??original.length
      index.set(original.subarray(start,end),pos);pos+=end-start
    }
    m.extra=size
    m.trim??=gl.createBuffer()
    gl.bindVertexArray(null)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.trim)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.DYNAMIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null)
    stats.sent+=index.byteLength
  }
  c.returning.clear()
  stats.homeFaces=c.homeFaces
}
export function showFaces(gl,m){
  gl.bindVertexArray(m.vao)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.trim)
  gl.drawElements(gl.TRIANGLES,m.extra,m.type,0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib)
  return m.extra/3
}
