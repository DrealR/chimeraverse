// feat-line@1: where one line stands on the glass, beside the body that made the flight.
// Numbers in, a corner out. The caller reads the glass (face circles, name and button rectangles); nothing here reads a page.
const {hypot,max,min}=Math
const fin=v=>typeof v==='number'&&Number.isFinite(v)
const clamp=(x,a,b)=>max(a,min(x,b))
const GAP=14      // px between the body's face and the line
const EDGE=8      // px kept free at the glass's edge
const PAD=4       // px of air kept round a face or another word

// The circle a face makes on the glass: the same one the names keep clear of.
export function face(centre,head){
  if(!Array.isArray(centre)||!Array.isArray(head)||![...centre,...head].slice(0,4).every(fin)||centre.length<2||head.length<2)return null
  const [cx,cy]=centre,[x,y]=head,r=clamp(hypot(x-cx,y-cy)*.32,5,68)
  return {x:cx+(x-cx)*.64,y:cy+(y-cy)*.64,r}
}
// Does a rectangle {left,top,right,bottom} touch a circle {x,y,r} or another rectangle?
export function hits(rect,circle,other){
  if(circle&&fin(circle.x)&&fin(circle.y)&&fin(circle.r)){
    const dx=circle.x-clamp(circle.x,rect.left,rect.right),dy=circle.y-clamp(circle.y,rect.top,rect.bottom)
    if(hypot(dx,dy)<circle.r+PAD)return true
  }
  if(other&&[other.left,other.top,other.right,other.bottom].every(fin))
    if(rect.left<other.right+PAD&&rect.right>other.left-PAD&&rect.top<other.bottom+PAD&&rect.bottom>other.top-PAD)return true
  return false
}
// {w,h} the glass, at [x,y] the body on it, box {w,h} the line, faces [{x,y,r}], blocks [{left,top,right,bottom}], keep 'left'|'right' the side it had.
// -> {left,top,side} or null. Right of the body first, then left; level with it, then a little up, then a little down.
export function place(arg){
  const {w,h,at,box,faces=[],blocks=[],keep=null}=arg&&typeof arg==='object'?arg:{}
  if(!fin(w)||!fin(h)||!Array.isArray(at)||!fin(at[0])||!fin(at[1])||!box||!fin(box.w)||!fin(box.h))return null
  if(at[0]<0||at[0]>w||at[1]<0||at[1]>h)return null
  if(box.w+2*EDGE>w||box.h+2*EDGE>h)return null
  const fs=Array.isArray(faces)?faces.filter(f=>f&&fin(f.x)&&fin(f.y)&&fin(f.r)):[]
  const bs=Array.isArray(blocks)?blocks.filter(b=>b&&[b.left,b.top,b.right,b.bottom].every(fin)):[]
  // the room the body itself takes: its own face, if it is among the faces, else a guess from the box
  const near=fs.reduce((m,f)=>{const d=hypot(f.x-at[0],f.y-at[1]);return !m||d<m.d?{d,f}:m},null)
  const half=near&&near.d<60?near.f.r+near.d:28
  const sides=keep==='left'?['left','right']:['right','left']
  const lifts=[0,-.8,.8,-1.6,1.6]
  for(const lift of lifts)for(const side of sides){
    const left=side==='right'?at[0]+half+GAP:at[0]-half-GAP-box.w
    const top=at[1]-box.h/2+lift*box.h
    if(left<EDGE||top<EDGE||left+box.w>w-EDGE||top+box.h>h-EDGE)continue
    const r={left,top,right:left+box.w,bottom:top+box.h}
    if(fs.some(f=>hits(r,f))||bs.some(b=>hits(r,null,b)))continue
    return {left,top,side}
  }
  return null
}
