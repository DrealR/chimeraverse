// Only the local match clock can ring the bell. Rendering and background
// throttling never advance a match or approximate its score from wall time.
export function interval(round,world,after,duration,remaining,ready){
 if(round<1||!Number.isSafeInteger(round))return null
 if(after!=null){
    const seconds=Math.max(0,Math.ceil(duration-after))
    return {kind:'break',world,round:round+1,seconds,fraction:Math.max(0,Math.min(1,(duration-after)/duration))}
 }
 if(!ready)return {kind:'load',round}
 if(remaining>0)return {kind:'open',round,seconds:Math.ceil(remaining),fraction:Math.min(1,remaining/3)}
 return null
}
export const nextDash=c=>c?.kind==='break'?(c.flight?'Launch for':'Next    /    R'+c.round)+'     '+c.world+'    ·    '+c.seconds+'s':
 c?.kind==='load'?'Opening the arena':c?.kind==='open'?'Round '+c.round+'    /    '+c.seconds:''
