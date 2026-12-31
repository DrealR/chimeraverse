// A machine looks round before it fills up.
//
// The pilots chose to fill by the one foe they are after. The others could stand at their shoulder, and the models
// that fly them complained about exactly that, more often than about anything else.
// Rule: whoever fills needs a moment alone. A foe on their feet within ROOM ends it, whoever that foe is after, and it
// does not begin again until nobody is within AGAIN. The gap between the two keeps it from flickering on and off.
// A person decides for themselves: their hands are never changed here.
export const ROOM=26,AGAIN=34 // m
const hypot=Math.hypot
export function company(s,f,near){
  for(const o of s.f){
    if(o===f||o.side===f.side||o.out||o.down>0||o.within>=0)continue
    if(hypot(o.x[0]-f.x[0],o.x[1]-f.x[1],o.x[2]-f.x[2])<near)return true
  }
  return false
}
/** Takes the wish to fill out of the inputs of machines that have company. Gives back the same array. */
export function lookRound(s,u,person=()=>false){
  for(let i=0;i<u.length;i++){
    const f=s.f[i];if(!u[i]?.gather||f.out||f.scene||person(i))continue
    if(company(s,f,f.gather?ROOM:AGAIN))u[i]={...u[i],gather:false}
  }
  return u
}
