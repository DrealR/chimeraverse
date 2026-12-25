// The same answers, written before the rule and never read from it.
const IN=0,OUT=1,BESIDE=2,GOES=3,LIGHT=4,HOME=5
export const cases=Object.freeze({
  next(was,facts){
    if(was>HOME||facts>=64)return IN // nothing we know, or no fight to be out in
    const [time,asks,struck,calls,hurt,there]=[1,2,4,8,16,32].map(bit=>(facts&bit)!==0)
    if(was===IN)return asks&&!hurt?OUT:IN
    if(was===LIGHT)return there||time?IN:LIGHT
    if(hurt)return LIGHT
    if(was===HOME)return there||time?IN:HOME
    if(calls)return HOME
    if(was===BESIDE)return struck?GOES:BESIDE
    return time?BESIDE:was
  },
  third:(over,digit)=>over>2?0:Math.floor((over*256+digit)/3),
  left:(over,digit)=>over>2?0:(over*256+digit)%3
})
