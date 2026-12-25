// Going round a page with a controller: from the thing you stand on to the next one that way. It works on whatever buttons a page has,
// so a page never has to know that somebody holds a controller.
//
// Rule: a direction goes to what you see there. Straight ahead counts for more than near but off to the side, and at the end you stay.
const mid=r=>[(r.left+r.right)/2,(r.top+r.bottom)/2],WAYS={north:[0,-1],south:[0,1],west:[-1,0],east:[1,0]}
const off=(a0,a1,b0,b1)=>Math.max(0,b0-a1,a0-b1) // how far two stretches miss each other. 0: they overlap
export function next(from,list,way){
  const [dx,dy]=WAYS[way]??[0,0];if(!from||!(dx||dy))return -1
  const [fx,fy]=mid(from);let best=-1,least=Infinity
  list.forEach((r,i)=>{if(r===from)return;const [x,y]=mid(r),ahead=(x-fx)*dx+(y-fy)*dy;if(ahead<=1)return
    const gap=dx?Math.max(0,dx>0?r.left-from.right:from.left-r.right):Math.max(0,dy>0?r.top-from.bottom:from.top-r.bottom),side=dx?off(from.top,from.bottom,r.top,r.bottom):off(from.left,from.right,r.left,r.right)
    const slant=dx?Math.abs(y-fy):Math.abs(x-fx),far=gap+side*3+slant*.25+(side>0?60:0);if(far<least){least=far;best=i}})
  return best
}
const SEL='button,a[href],input,textarea,select,summary,[tabindex="0"]'
const seen=e=>{if(e.disabled||e.closest?.('[inert],[hidden]'))return false;const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.02&&s.pointerEvents!=='none'}
export const things=root=>[...(root?.querySelectorAll?.(SEL)??[])].filter(seen)
// One walker for one part of a page. `root` is asked for each time, because pages change.
export function makeWalk(root,{mark='padat',first=null}={}){
  let at=null
  const show=e=>{if(at&&at!==e)at.classList.remove(mark);at=e;if(!e)return;e.classList.add(mark);e.focus?.({preventScroll:true});e.scrollIntoView?.({block:'nearest',inline:'nearest'})}
  const here=()=>{const r=root();if(at?.isConnected&&r?.contains(at)&&seen(at))return at;const a=document.activeElement;return a&&a!==document.body&&r?.contains(a)&&a!==r&&seen(a)?a:null}
  return {
    get at(){return here()},
    to(e){show(e)},off(){show(null)},
    // Returns the thing you stand on now. The first direction only shows you where you are.
    go(way){const list=things(root()),now=here();if(!list.length)return null;if(!now||now!==at){show(now??(first&&list.find(first))??list[0]);if(!now)return at}
      const k=next(at.getBoundingClientRect(),list.map(e=>e===at?at.getBoundingClientRect():e.getBoundingClientRect()),way);if(k>=0&&list[k]!==at)show(list[k]);return at},
    press(){const e=here();if(!e){const list=things(root());show((first&&list.find(first))??list[0]??null);return null}show(e);e.click();return e}
  }
}
