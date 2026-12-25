// A controller and the sheet. Pure: it is told what is pressed, and says what the sheet should do and what the game may hear.
//
// Rule: while the sheet is open the cross, ✕ and ○ belong to it, and the sticks and triggers stay with the game.
// Rule: a button that closed the sheet says nothing to the game until it is let go. So ✕ on Build never makes anybody jump.
export const TAKEN=Object.freeze([0,1,9,12,13,14,15])
const UP=Object.freeze({pressed:false,touched:false,value:0}),down=(p,b)=>{const q=p?.buttons?.[b];return !!q&&(q.pressed===true||q.value>.5)}
export function makePads(){
  const was=new Map(),stale=new Set
  return {
    step(list,open){const out=[];for(const p of list??[]){if(!p?.connected)continue;const old=was.get(p.index),is=new Set(TAKEN.filter(b=>down(p,b))),fresh=b=>is.has(b)&&!!old&&!old.has(b);was.set(p.index,is);if(!open)continue
      if(fresh(13)||fresh(15))out.push('next');if(fresh(12)||fresh(14))out.push('back');if(fresh(0))out.push('press');if(fresh(1)||fresh(9))out.push('shut')}return out},
    mask(list,open){if(!open&&!stale.size)return list;const all=[...list??[]];for(const p of all)if(p)for(const b of TAKEN){const k=p.index*64+b;if(!down(p,b))stale.delete(k);else if(open)stale.add(k)}
      return all.map(p=>{if(!p)return p;const hush=TAKEN.filter(b=>open||stale.has(p.index*64+b));if(!hush.length)return p;const buttons=[...p.buttons].map((q,b)=>hush.includes(b)?UP:q);return new Proxy(p,{get(t,k){if(k==='buttons')return buttons;const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v}})})}
  }
}
