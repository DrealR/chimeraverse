// Chai. A silhouette is a set of targets for Harbor's existing springs,
// joint solver and foot contacts. It never changes a collision or moves
// the point of a blade across a hand. Grounded bodies do not grow jets.
const {max,min,hypot,sin,cos}=Math
const clamp=(v,l,h)=>max(l,min(v,h))
// shoulder lead, pitch, crosswind response, knee fold, arm reach, cadence
const way={
 counter:[ .48,.32,.58,.31,.19,1.8], throw:[-.78,.27,.61,.24,.26,1.7],
 study:  [ .16,.41,.48,.25,.23,2.5], drive:[ .41,.86,.73,.13,.28,3.7],
 catch:  [ .09,.56,.47,.34,.54,2.3], pass:[-.63,.46,1.26,.17,.35,2.8],
 brace:  [-.24,.19,.27,.54,.09,1.5], edge:[ .90,.61,1.06,.34,.13,3.6],
 wheel:  [-.64,.45,1.02,.48,.37,2.7],shield:[ .77,.25,.53,.46,.11,1.9],
 circle: [-.55,.36,1.30,.39,.32,3.1],perch:[-.12,.16,.65,.68,.14,1.6],
 dive:   [ .33,.91,.84,.12,.23,3.8], leap:[ .81,.41,1.15,.55,.33,3.2],
 climb:  [ .15,.44,.68,.48,.17,3.2]
}
const ground=new Set(['run','climb','vault','fall','tumble','glide','land','swim','carried','aboard','jump'])
export const onOwnFeet=f=>ground.has(f?.motion)
export function manner(f,b,calm=false){
 if(!f.motion||f.out||f.heldBy?.length||f.within>=0||f.hold||f.draw||f.seam||f.step||
    f.act?.live||f.knock||f.down>0||b.reach>.1||b.brace>.1||b.hit>.1||b.load>.6)return null
 const mode=f.motion
 if(['run','swim','carried','aboard','land'].includes(mode))return null
 const v=way[mode]??way.study,i=f.i,j=(i%5-2)/9
 const r=clamp(hypot(b.vx,b.vy,b.vz)/40,0,1),k=calm?.28:1
 const phase=b.t*(v[5]+j)+.88*i,sign=i%2?-1:1
 const pos=clamp(b.vy/24,-1,1)
 let [side,lean,bank,fold,reach]=v
 let roll=0,gait=sin(phase)
 if(mode==='tumble'){
   // A throw keeps the hands and knees close. There is no steering.
   side=-.17*sign;lean=-.28;bank=0;roll=sign*.29;fold=.84;reach=.09;gait=0
 }else if(mode==='fall'||mode==='glide'){
   side=.28*sign;lean=mode==='glide'?.65:.07;bank=.25;roll=sign*.08
   fold=mode==='glide'?.2:.39;reach=.52
 }else if(mode==='jump'||mode==='vault'){
   side=.86*sign;lean=.44+.15*pos;fold=.52+.21*pos;reach=.38;gait=pos
 }else if(mode==='climb'){
   side=sin(phase*3);lean=.14;roll=side*.13;fold=.78;reach=.64;gait=side
 }else{
   // Long arcs bank in the crosswind. Lookouts hang under their hips.
   lean+=.083*j;bank+=j*.3
   roll=(mode==='circle'||mode==='pass'?gait*sign*.21:0)
   fold=clamp(fold+.09*gait+.15*max(0,-pos),0,.93)
 }
 return {side:clamp(side+j*.1,-1,1),lean,bank,roll,fold,reach,wave:gait,strength:k*r}
}
