// The one short line over somebody you could talk to: which button it is, and whom it is for. Where it stands is decided here, so that it never lies on another word.
//
//   signOf('Wick','T',false) → ['T','Talk to Wick']      on glass, where the button itself is called Talk: ['Talk','to Wick']
//   placed({x,y,wide,tall},taken,W,H,bodies) → {x,y} or null    y is the lower edge. taken: [left,top,right,bottom] of everything that already stands there. bodies: the same for whoever plays
//
// Rule: over their head if there is room, else just above or below whatever is in the way. Where somebody who plays stands before them it steps to the nearer side of that body. If there is no room near them, it is not there at all.
// Pure: numbers in, one place out.
const {min,max,abs}=Math
export const EDGE=8,AWAY=96,GAP=4 // px: to the rim of the picture, so far from the head it still belongs to somebody, between two lines
export const signOf=(name,press,touch=false)=>[String(press),touch?`to ${name}`:`Talk to ${name}`]
export function placed({x,y,wide,tall},taken=[],W=1280,H=720,bodies=[]){
  if(![x,y,wide,tall].every(Number.isFinite)||wide+2*EDGE>W)return null
  const inside=v=>max(wide/2+EDGE,min(W-wide/2-EDGE,v)),home=inside(x),on=(X,Y)=>bodies.some(r=>X+wide/2+GAP>r[0]&&X-wide/2-GAP<r[2]&&Y+GAP>r[1]&&Y-tall-GAP<r[3])
  const ways=[home,...bodies.flatMap(r=>[r[0]-wide/2-GAP-1,r[2]+wide/2+GAP+1]).filter(v=>v===inside(v)).sort((a,b)=>abs(a-x)-abs(b-x)||a-b)]
  for(const X of ways){if(on(X,y))continue;const p=upright(X,y,wide,tall,taken,H);if(p&&!on(p.x,p.y))return p}
  return null
}
// At one x: where it stands already, or the nearest free height.
function upright(X,y,wide,tall,taken,H){
  const fits=y=>y-tall>=EDGE&&y<=H-EDGE,hit=y=>taken.find(r=>X+wide/2+GAP>r[0]&&X-wide/2-GAP<r[2]&&y+GAP>r[1]&&y-tall-GAP<r[3])
  const seek=go=>{let at=y;for(let k=0;k<=taken.length;k++){if(abs(at-y)>AWAY||!fits(at))return null;const r=hit(at);if(!r)return at;at=go(r)}return null}
  const up=seek(r=>r[1]-GAP-1),down=seek(r=>r[3]+tall+GAP+1);if(up===null&&down===null)return null
  return {x:X,y:down===null||up!==null&&abs(up-y)<=abs(down-y)?up:down}
}
// For words somebody speaks: the free height nearest to where they stand, or null. y is the lower edge.
export const clear=({x,y,wide,tall},taken,H)=>[x,y,wide,tall].every(Number.isFinite)?upright(x,y,wide,tall,taken,H)?.y??null:null
// The lines to choose from are the answer to a press, so they are always there. y is the lower edge. They stand over the head if that is free, else at the nearest free place, else where they cover the least. was: where they stand now, so that they do not jump to and fro.
export function beside({x,y,wide,tall},taken,{W,H,top=EDGE,low=H-EDGE,was=null}){
  if(![x,y,wide,tall].every(Number.isFinite))return null
  const cx=v=>max(wide/2+EDGE,min(W-wide/2-EDGE,v)),cy=v=>max(top+tall,min(low,v)),X=cx(x),Y=cy(y)
  const covers=(a,b)=>{let n=0;for(const r of taken){const w=min(a+wide/2+GAP,r[2])-max(a-wide/2-GAP,r[0]),h=min(b+GAP,r[3])-max(b-tall-GAP,r[1]);if(w>0&&h>0)n+=w*h}return n}
  let most=covers(X,Y),best={x:X,y:Y},far=0;if(!most)return best
  const xs=[X,...taken.flatMap(r=>[r[0]-wide/2-GAP-1,r[2]+wide/2+GAP+1])].filter(v=>v===cx(v)),ys=[Y,...taken.flatMap(r=>[r[1]-GAP-1,r[3]+tall+GAP+1])].filter(v=>v===cy(v))
  for(const a of xs)for(const b of ys){const n=covers(a,b),d=abs(a-X)+abs(b-Y)-(was&&abs(a-was.x)+abs(b-was.y)<16?40:0);if(n<most||n===most&&d<far){most=n;far=d;best={x:a,y:b}}}
  return best
}
// The places of everything the page itself says just now, seen from the left upper corner of `stage`. list: what to look for. Nothing that is there and cannot be seen counts.
export function said(doc,stage,list){
  const o=stage?.getBoundingClientRect?.(),out=[];if(!o)return out
  for(const q of list)for(const e of doc.querySelectorAll?.(q)??[]){if(e.checkVisibility&&!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;const r=e.getBoundingClientRect?.();if(r&&r.width>1&&r.height>1&&(e.textContent??'').trim())out.push([r.left-o.left,r.top-o.top,r.right-o.left,r.bottom-o.top])}
  return out
}
export const WORDS=Object.freeze(['#names>div','#clearline.on','#caption.on','#crier','#whisper','#hints2','#giftcard','#padcall','.reins-words','.reins-row button','.reins-sheet','.seebar','#top','#top2','#mode','#gauge','#mark','#stray','#free','#acts button','#util button','.padbar','#chat.asks #talk'])
