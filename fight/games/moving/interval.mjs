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
export function banner(q,g,ink,slate){
 const t=q.bell
 if(!t)return
 const color=q.accent,white='#fffaf0'
 if(t.kind==='break'){
    const gold='#ffcf72',silver='#bdd1da'
    // Turn the eye from the photograph to the winners, then the next bout.
    // Leave the middle of the picture open even on a phone.
    slate(45,527,1190,117,gold)
    g.fillStyle='#08121d88';g.fillRect(780,528,435,114)
    g.fillStyle='#adcce338';g.fillRect(779,545,2,78)
    if(q.result.winners){
       g.fillStyle=gold
       for(const pts of [[[79,587],[70,560],[93,578],[98,595]],[[87,555],[106,570],[121,552],[104,592]],[[118,581],[138,562],[129,589],[111,597]]]){
          g.beginPath();g.moveTo(...pts[0]);for(const xy of pts.slice(1))g.lineTo(...xy);g.closePath();g.fill()
       }
       g.fillRect(82,602,46,4)
    }
    const x=q.result.winners?164:76
    ink(q.result.label.toUpperCase()+'    /    R'+q.round,x,550,17,gold,805,550)
    ink(q.result.winners||'No champion this round',x-1,584,34,white,820,588)
    ink(q.result.detail,x,617,17,silver,590,579)
    ink(t.flight?'FLIGHT TO':'NEXT    /    R'+t.round,810,565,17,color,800,260)
    ink(t.world,809,601,27,white,785,246)
    ink(t.seconds+'s',1091,584,46,white,775,104)
    g.fillStyle='#819bb958';g.fillRect(810,624,381,3)
    g.fillStyle=color;g.fillRect(810,624,381*t.fraction,3)
    // A spectator can begin a separate game. The crown and countdown stay in view.
    slate(45,650,524,42,color)
    g.fillStyle=color
    g.fillRect(69,669,18,5);g.fillRect(75.5,662.5,5,18)
    g.fillRect(95,671,5,5);g.fillRect(102,664,5,5)
    ink(q.round%2===0?'Juega tu propia ronda':'Play your own round',122,670,19,white,655,200)
    ink('chimeraverse.org',339,669,23,color,820,198)
 }else{
    slate(469,126,342,70)
    ink(t.kind==='load'?'OPENING THE ARENA':'ROUND '+t.round+'   /   READY',491,158,19,color,805,234)
    if(t.kind==='open'){
       ink(String(t.seconds),744,158,39,white,855,43)
       g.fillStyle=color;g.fillRect(491,184,281*t.fraction,3)
    }
 }
}
