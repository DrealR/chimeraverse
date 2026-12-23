// The chat hangs in the air beside whoever you fly. Take it by its name and pull it out: it stays where you leave it. Take it
// back to them, or close it.
//
// Law: it hangs on the side where nobody stands, changes sides only when it would cover somebody, keeps clear of the bars, and is never outside the window. While you read, it
//      holds still: it only follows once they have moved further than an arm from it, and then it slides and never jumps.
// Rule: where it hangs is a place beside a head. A flat page gives it as pixels here; a pair of glasses can give it as metres.
// Mass: none. It is the same chat, with the same words.
export const GAP=120,ARM=90,HOME=6,WIDE=760,TALL=520 // px from the head, how far they may drift before it follows, how near is there, and the smallest window it hangs in
const {max,min,abs,exp}=Math,clamp=(v,a,b)=>max(a,min(max(a,b),v)),fine=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),SHELF='chimera.chat'
export const hangs=({W,H})=>W>=WIDE&&H>=TALL
// Kept inside: top is where the bars end, low is what stands at the bottom.
export const inside=(p,{w,h,W,H,top=92,low=16,edge=14})=>({x:clamp(p.x,edge,W-w-edge),y:clamp(p.y,top,H-h-low)})
const under=(q,p,{w,h},m=30)=>fine(q)&&q.x>p.x-m&&q.x<p.x+w+m&&q.y>p.y-m&&q.y<p.y+h+m
export function beside({at,foe,size,side=0}){
  const place=k=>({side:k,...inside({x:k>0?at.x+GAP:at.x-GAP-size.w,y:at.y-size.h*.38},size)}),on=k=>under(at,place(k),size,GAP/3),hid=k=>under(foe,place(k),size)
  const first=side||(fine(foe)&&foe.x>at.x?-1:1),other=-first // away from the one they face, and then there until the other one would be under it
  return place((on(first)||hid(first))&&!on(other)&&!hid(other)||on(first)&&!on(other)?other:first)
}
export function makePanel({store=null}={}){
  let spot=null,side=0,going=false,pulled=null
  try{const v=JSON.parse(store?.getItem(SHELF)??'null');if(v&&v.u>=0&&v.u<=1&&v.v>=0&&v.v<=1)pulled={u:v.u,v:v.v}}catch{} // a share of the room there is, so it is the same place in another window
  const keep=()=>{try{pulled?store?.setItem(SHELF,JSON.stringify(pulled)):store?.removeItem?.(SHELF)}catch{}}
  const room=q=>({x:max(1,q.W-q.w-28),y:max(1,q.H-q.h-108)}),put=(p,q)=>({x:14+p.u*room(q).x,y:92+p.v*room(q).y})
  return {
    get spot(){return spot},get pulled(){return !!pulled},get side(){return side},
    shut(){spot=null;side=0;going=false},
    // Pulled by its name, in pixels.
    pull(dx,dy,size){if(!spot||![dx,dy].every(Number.isFinite))return spot;const p=inside({x:spot.x+dx,y:spot.y+dy},size),r=room(size);pulled={u:clamp((p.x-14)/r.x,0,1),v:clamp((p.y-92)/r.y,0,1)};spot=p;keep();return spot},
    home(){pulled=null;going=true;keep()},
    step(dt,{at,foe=null,size,calm=false}){
      if(!size||!hangs(size))return null
      if(pulled)return spot=inside(put(pulled,size),size)
      const here=fine(at)?at:{x:size.W/2,y:size.H/2},to=beside({at:here,foe,size,side});if(!spot){side=to.side;return spot={x:to.x,y:to.y}}
      if(calm&&!going)return spot=inside(spot,size) // with less motion it stays where it opened
      const far=max(abs(to.x-spot.x),abs(to.y-spot.y));if(far>ARM)going=true;if(!going)return spot=inside(spot,size)
      side=to.side;const k=1-exp(-min(.1,max(0,dt||0))*4.5);spot=inside({x:spot.x+(to.x-spot.x)*k,y:spot.y+(to.y-spot.y)*k},size);if(far<HOME)going=false;return spot
    },
  }
}
