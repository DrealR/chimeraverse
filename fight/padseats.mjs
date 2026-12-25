// Who holds which controller on this computer. The first player's is the fight's own (`own` in play.mjs); this keeps everybody else's.
// Rule: a body belongs to a person, not to a place in the browser's list. A controller that drops out (Bluetooth does that) leaves its owner's body
//       waiting for them, and the next controller somebody presses is theirs, wherever the browser lists it now.
// Rule: when more than one is gone they come back in order: the first player first, then the second. All of the same make look alike, so the page says who is next.
export const full=p=>!!p?.connected&&(p.buttons?.length??0)>=12&&(p.axes?.length??0)>=4 // two sticks and enough buttons for the whole layout. A smaller one keeps the simple way in (enter.mjs)
const pressed=p=>[...(p?.buttons??[])].some(b=>b?.pressed)||[...(p?.axes??[])].slice(0,2).some(v=>Math.abs(v)>.6)
export function makeSeats({seatOf,move}){
  const list=[],name=i=>'pad '+i
  return {
    list,
    // Before anybody's buttons are read. own: the first player's place in the list, or -1. first: the first player's own controller is gone too, so the next press is theirs.
    roll(all,{own=-1,first=false}={}){
      const came=[],left=[]
      for(const q of [...list]){
        if(seatOf(q.who)===null){list.splice(list.indexOf(q),1);left.push(q);continue}
        if(q.at>=0&&!all[q.at]?.connected&&move(q.who,'away '+q.n)){q.who='away '+q.n;q.at=-1;q.lost=true}
      }
      if(!first)for(let i=0;i<all.length;i++){
        if(i===own||!full(all[i])||seatOf(name(i))!==null||!pressed(all[i]))continue
        const q=list.find(q=>q.lost);if(!q)break;if(move(q.who,name(i))){q.who=name(i);q.at=i;q.lost=false;came.push(q)}
      }
      return {came,left}
    },
    // After the door has let people in: whoever sits here now with a whole controller and is not known yet. The lowest number that is free is theirs.
    meet(all,own=-1){
      const met=[]
      for(let i=0;i<all.length;i++){if(i===own||!full(all[i])||seatOf(name(i))===null||list.some(q=>q.at===i))continue
        let n=2;while(list.some(q=>q.n===n))n++;const q={n,who:name(i),at:i,lost:false};list.push(q);list.sort((a,b)=>a.n-b.n);met.push(q)}
      return met
    },
  }
}
