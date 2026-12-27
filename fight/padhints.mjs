// Which few buttons matter now. Pure: it is told how you stand, and gives at most four of them, and the lock. While L2 is down it gives everything that comes out of L2.
//
// Rule: show what is about to be useful, never the whole list. Somebody who has played for a while and stands well sees only the lock.
// Rule: a button is never written here, only the name of a move. Which button that is, padmap.mjs knows.
import {move,buttonsOf,wearing,KEY} from './padmap.mjs'
export const LEARN=45 // s with a controller in your hands before the first moves are no longer shown
const h=(keys,word)=>({keys:[].concat(keys),word}),of=(id,word)=>h(buttonsOf(id),word)
// What comes out of L2, your three powers first. A power card shows its own name (q.cards, from the block that has them).
const ORDER=['r3','square','triangle','cross','r1','r2','down','right'],WORD={view:'Camera'} // the arrow up is the old way to the blade: every move shows it, this row shows the short one
const loaded=q=>ORDER.map(k=>[KEY.indexOf(k),wearing().load[k]]).filter(([,id])=>id&&!q.soon?.includes(id)&&(id!=='own'||q.gift?.ready)).map(([b,id])=>h(b,id==='own'?q.gift.name:q.cards?.[id]??(id==='home'?(q.loose?'Tap: your blade flies to you':'Tap: blade. Hold: long hand'):WORD[id]??move(id).name)))
export function hints(q){
  if(!q||q.page)return []
  if(q.trip)return q.fresh<LEARN?[h('rs','Look round')]:[]
  if(q.down>0)return [of('out','Break out'),...(q.wakes?[of('guard','Hold: blast them away')]:[])]
  if(q.held)return [of('out',q.escape>0?'Breaking free · '+Math.min(99,Math.floor(q.escape*10)*10)+'%':'Hold: break free')]
  if(q.reels)return [of('out','Break out')]
  if(q.holding)return [of('grab','Let go: throw them where you lean'),of('quick','Hit them'),of('heavy','Slam them down'),of('jump','Leap with them'),...(q.holding==='leg'?[]:[of('drop','Hold: take them down with you')])]
  if(q.lifts)return [of('grab','Let go: throw it')]
  if(q.seam)return [of('beam','Hold to push, let go to cool')]
  if(q.drawing)return [q.force?of('windup','Let go to send it'):of('beam','Hold: it keeps pouring')]
  if(q.force)return loaded(q)
  if(q.sent)return [of('chase','Push and click: chase them up')]
  const out=[]
  if(q.loose)out.push(of('home','Tap: your blade flies to you'))
  if(q.charge<q.low)out.push(of('charge','Hold: charge'))
  if(q.gift?.ready&&(q.gift.out||q.fresh>=9&&q.fresh<LEARN*4))out.push(of('own',q.gift.name))
  if(q.fresh<LEARN){
    if(q.fresh<9)out.push(h('ls','Move'),of('jump','Jump. Hold: rise'),of('quick','Attack'),of('menu','Every move'))
    else if(q.far<q.reach)out.push(of('quick','Quick'),of('heavy','Heavy'),of('grab','Grab'),of('guard','Block'))
    else out.push(of('boost','Push and click: boost'),...(q.alone?[]:[of('beam','Blast')]),of('charge','Hold: light, and your powers'))
  }
  const lock=q.locked?[of('lock','Let go')]:q.near?[of('lock','Lock on')]:[] // always there: nobody finds a click on a stick by themselves
  return [...out.filter((h,i)=>out.findIndex(o=>o.word===h.word)===i).slice(0,4),...lock]
}
// The one small line at the lower edge of a page that waits for its first press. A browser says nothing about a controller before that.
export const waiting=({open,busy,here,left,away})=>open&&!busy&&!here&&left>0?(away?'Click the game first. ':'')+'Press any button on your controller':''
