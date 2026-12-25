// The same answers, written before the rule and never read from it.
const bits=(n,k)=>Array.from({length:k},(_,i)=>(n>>i&1)===1)
export const cases=Object.freeze({
  slow(was,facts){
    if(was>3||facts>15)return 0
    const [time,asks,pays,over]=bits(facts,4)
    return [()=>asks&&pays&&!over?1:0,()=>over?3:time?2:1,()=>over||time||asks?3:2,()=>time?0:3][was]()
  },
  shake(was,facts){
    if(was>2||facts>7)return 0
    const [time,press,held]=bits(facts,3)
    return [()=>press&&held?1:0,()=>time?2:1,()=>time?0:2][was]()
  },
  again(was,facts){
    if(was>3||facts>15)return 0
    const [time,asks,can,over]=bits(facts,4)
    return [()=>asks&&can&&!over?1:0,()=>over?3:time?2:1,()=>over?3:time?3:2,()=>time?0:3][was]()
  }
})
