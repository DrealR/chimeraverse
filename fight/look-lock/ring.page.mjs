// Who is meant, on the body itself: two thin arcs round them, and a closed ring once you are locked on. No words, nothing that blinks or grows.
//
// Rule: it is there in the picture in which you mean them, and gone in the picture in which you do not. It never flies across from one to the other.
// Rule: 28 to 96 points wide, white with a dark edge, so it can be read on snow, at night, and on a phone.
// Rule: a clean picture (no fight, bare.page.mjs) stays clean, as it does for the dot. Whoever locks on has asked, and sees the ring there too.
// Mass: one element.
export const LEAST=28,MOST=96,BODY=2.4 // points wide at least and at most. Half a body with some air round it, m
// How wide it is for somebody `far` metres off. ty: how much half a picture sees. tall: how tall the picture is, in points.
export const width=(far,ty,tall)=>Math.round(Math.max(LEAST,Math.min(MOST,BODY/Math.max(1,far)/ty*tall)))
const CSS=`.who-ring{position:absolute;left:0;top:0;box-sizing:border-box;border:2.5px solid transparent;border-left-color:#fff;border-right-color:#fff;border-radius:50%;pointer-events:none;opacity:0;filter:drop-shadow(0 0 1px #000c) drop-shadow(0 0 2px #0009)}.who-ring.lock{border-color:#fff}
html.arriving .who-ring,body.outside .who-ring,body.alone .who-ring,body.reins-free .who-ring,body.clear:not(.clear-bars,.clear-powers) .who-ring:not(.lock){opacity:0!important}`
export function makeRing(stage,doc=globalThis.document){
  if(!stage?.append||!doc?.createElement)return {draw(){}}
  const css=doc.createElement('style');css.textContent=CSS;doc.head?.append?.(css);const el=doc.createElement('div');el.className='who-ring';el.setAttribute?.('aria-hidden','true');stage.append(el);let shown=false,shut=null,wide=0
  return {
    // at {x,y} on the glass, or null. far: how far off they are, m.
    draw(at,{far=40,ty=.6,tall=720,across=1280,lock=false}={}){
      const on=!!at&&Number.isFinite(at.x+at.y)&&at.x>0&&at.x<across&&at.y>0&&at.y<tall;if(on!==shown){shown=on;el.style.opacity=on?1:0}if(!on)return
      const w=width(far,ty,tall);if(w!==wide){wide=w;el.style.width=el.style.height=w+'px'}if(lock!==shut){shut=lock;el.classList.toggle('lock',lock)}
      el.style.transform=`translate(${(at.x-w/2).toFixed(1)}px,${(at.y-w/2).toFixed(1)}px)`
    }
  }
}
