// Slow work, done a little at a time, so that no picture ever waits for it.
//
// Rule: a job that can pause works from a copy of the city taken when it began. Whatever broke in the meantime is told to it when it ends,
// so the answer is the one it would have given in one go. A job is a generator: every `yield` is a place where the fight may go on.
export const whole=job=>{let o;while(!(o=job.next()).done);return o.value}
const clock=()=>globalThis.performance?.now()??0
// Jobs in a row. Each has a name, what it is about, and what to do with the answer. `heard` is what broke while it worked.
export function makeJobs(){
  const list=[]
  const end=(j,made)=>{list.splice(list.indexOf(j),1);j.done(made,j.heard)}
  return {
    get length(){return list.length},has:(name,of)=>list.some(j=>j.name===name&&j.of===of),
    add(name,of,job,done){list.push({name,of,job,done,heard:new Set()})},
    hear(of,dirty){for(const j of list)if(j.of===of)for(const i of dirty)j.heard.add(i)},
    drop(){list.length=0},
    // Work for so many milliseconds, and always at least one step: what the first picture and every picture needs, then the rest.
    // A job may yield true: there is nothing to do but wait for somebody else. Then the next one goes on.
    spend(ms,first){const t=clock(),idle=new Set();for(;;){const free=list.filter(j=>!idle.has(j)),j=free.find(j=>j.of===null||j.of===first)??free[0];if(!j)return
      const o=j.job.next();if(o.done)end(j,o.value);else if(o.value===true){idle.add(j);continue}if(clock()-t>=ms)return}},
    // All of it now, or all that is about one thing.
    finish(of){for(const j of [...list])if((of===undefined||j.of===of)&&list.includes(j))end(j,whole(j.job))}
  }
}
