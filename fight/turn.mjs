// Between two rounds, with more people in the room than controllers. Who may go on, who is choosing, and whether the fight waits. No page, no clock of its own.
//
// Rule: a round ends when the law says so and the next one begins when the law says so. A press only lets the time between run faster, step for step the same.
// Rule: who goes back to choosing goes alone. The fight mends on for the other, and stands still at the bell until the one who chooses is there.
// Rule: whoever takes a controller starts with empty hands. What is still pressed belongs to the one before, and counts for nothing until it is let go.
// Rule: "somebody else" is its own job where a controller has one, and otherwise the two jobs that need a friend, which nobody can use between rounds: left and right on the D-pad.
export const AFTER=Object.freeze(['after','join']),BEFORE=Object.freeze(['before','tag'])
export const LOOK=.8,RUSH=8 // s the last blow is left alone, and how many times faster the city mends after a press
export function makeTurns(){
  let since=0,rush=false;const away=new Map(),clean=new Set()
  const forget=()=>{since=0;rush=false;away.clear();clean.clear()}
  return {
    // Once a picture. fight: a round is on. people: [{n, asked: the presses that began in this picture, held: anything still down, list: how many they may choose from, now: which one they are, skip: the one the other has}].
    // Gives back what has happened: [{n, what: 'choose' | 'turn' | 'take' | 'next', at}].
    step(dt,{fight,people}){
      const news=[],free=new Set(people.map(p=>p.n));for(const n of [...away.keys()])if(!free.has(n))away.delete(n);for(const n of [...clean])if(!free.has(n))clean.delete(n)
      since=fight?0:since+dt;if(fight)rush=false;const between=!fight&&since>=LOOK
      for(const p of people){
        if(clean.has(p.n)&&!p.held)clean.delete(p.n)
        const way=AFTER.some(id=>p.asked.includes(id))?1:BEFORE.some(id=>p.asked.includes(id))?-1:0,go=p.asked.includes('jump'),many=Math.max(1,p.list??1)
        if(away.has(p.n)){
          if(way){let k=(away.get(p.n)+way+many)%many;if(k===p.skip&&many>1)k=(k+way+many)%many;away.set(p.n,k);news.push({n:p.n,what:'turn',at:away.get(p.n)})}
          else if(go){news.push({n:p.n,what:'take',at:away.get(p.n)});away.delete(p.n);clean.add(p.n)}
        }else if(between&&way){away.set(p.n,p.now??0);news.push({n:p.n,what:'choose',at:p.now??0})}
        else if(between&&go&&!rush){rush=true;clean.add(p.n);news.push({n:p.n,what:'next'})}
      }
      return news
    },
    forget,choosing:n=>away.has(n),at:n=>away.get(n)??-1,
    // Do this player's hands count now?
    counts:n=>!away.has(n)&&!clean.has(n),
    get rush(){return rush},get between(){return since>=LOOK},holds:fight=>fight&&away.size>0,
  }
}
