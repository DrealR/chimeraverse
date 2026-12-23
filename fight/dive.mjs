// The long way down. Take hold of somebody, carry them up if you like, and bring them down to the ground with you.
//
// Rule: the fall is the blow. What the two bodies carry when they meet the ground is what the ground gives back, so a higher
//       start and a faster fall hit harder and nothing else does. No button makes it stronger.
// Rule: whoever is held takes most of it and whoever holds takes a part, because both of them hit. Below SOFT nobody is hurt.
// Rule: it can be broken. A hand tires, and it tires faster the harder the other one pulls away.
// A choice, not nature: how much of a held body is free to push (LOOSE), how the hurt is shared (SHARE), and that it ends at TOP blows, so one dive can never end a round.
// Mass: none. The crater is what the shock breaks, in arena.mjs.
export const SOFT=60,SHARE=.25,TOP=3,LONG=6,HIGH=150,LOW=70,START=35,NEAR=25,LOOSE=.4
const {min,max,floor}=Math
// fell: metres a second into the ground. energy: joules of both bodies. bite: joules of one full blow (BITE in arena.mjs).
export function landing({fell,energy,bite}){
  if(!(fell>SOFT)||!(energy>0))return null
  const blows=min(TOP,energy/1.2e7),each=n=>Array.from({length:Math.ceil(n)},(_,i)=>min(1,n-i)*bite)
  return {held:each(blows),holder:each(blows*SHARE),shock:min(3e6,energy*.1),pause:.05+.05*blows/TOP}
}
// What a machine does about it. `m` is its own memory, `r` the fight's own dice.
export function mind({f,o,far,time,m,r,out,foes}){
  if(f.heldBy.length&&foes){ // half a second to understand it, then pull away from the one who holds you, and up
    if(o.hold?.age<.5)return {...out,move:[0,0,0],guard:false,stroke:null,power:null,throw:null,grab:null}
    const a=[f.x[0]-o.x[0],f.x[1]-o.x[1]+3,f.x[2]-o.x[2]],l=Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])||1
    return {...out,move:a.map(v=>v/l),boost:true,guard:false,stroke:null,power:null,throw:null,grab:null}
  }
  if(f.hold?.to>=0&&foes){ // up first when it is low, then the long way down
    m.climb??=f.x[1]<LOW;if(f.x[1]>HIGH||f.hold.age>.3)m.climb=false
    return {...out,move:[0,m.climb?1:-1,0],boost:true,guard:false,stroke:null,power:null,throw:null,grab:null}
  }
  m.climb=undefined;m.dive??=time+3+LONG*r()*.5
  if(time>m.dive&&f.down<=0&&!f.act&&far<NEAR&&f.x[1]>START&&f.handWait<=0){m.dive=time+LONG*(.8+.7*r());return {...out,grab:true,stroke:null,power:null}}
  return out
}
