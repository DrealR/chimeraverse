import {keep as keep_} from './kept.mjs'
// Every way of being down, as one state with a cause: knocked out by a blow, slammed into the ground or a wall, limp in the sea.
// Nothing here draws and nothing here reads a clock. Off unless an arena is opened with {wakes:true}. The rule itself is wake-rattle/src/lib.rt.
//
//   0 up   1 limp: flies as far as the blow sent them   2 on the floor   3 getting up   4 winding up the blast away
//
// Rule: what decides is the energy that reached the body and the coherence it had left. 5.3 MJ puts out somebody whole, 2.2 MJ somebody with nothing left.
// Rule: every fresh press shortens it. After LONG seconds they get up, whatever hits them meanwhile: two seconds at most, and TOTAL if they choose to hold a blast that long.
// Rule: you fly because you push. Out in the air the pushing stops and nothing else changes: no brake, only the planet, until they meet something. A press after a moment is a hand on yourself, and you fly again. What a machine flies does not press on the way down.
// Rule: on the floor you choose. Get up plainly, or hold your guard and wind up a blast. The longer you hold the wider it goes, it costs light, everybody sees it coming, and it misses whoever steps back.
// Rule: one blow lands on somebody who is down. After that the armour rings and the rest only scratch, until they are up. Then they cannot be put out again for GRACE seconds.
// Rule: held under water you have the same choice. Hold your guard and wind it up: the hands that hold you let go when it bursts.
// Law: the blast is a push. What the bodies gain comes out of the light it cost, and never more than HALF of it. Water passes on more of it than air.
import {next,out} from './wake-rattle/laws.mjs'
export const LONG=1.7,LEAST=.8,PRESS=.18,LIE=.95,SHORT=.5,NUDGE=.12,RISE=.3,GRACE=3.5,WALL=.8,TOTAL=2.3 // seconds
export const SLAM=55,INTO=70                                        // m/s into the ground, and into a wall, before it floors somebody who is already off their feet
export const WIND=.8,READY=.3,PAY=3e6,MORE=3e6,NEAR=9,WIDE=6,HALF=.5 // s, s, J, J more for all of it, m, m more, and the share that becomes motion
export const PARTS=Object.freeze(['up','limp','floor','rise','wind'])
export const FALL=9.8*1.7,FAR=7,HARD=12,REST=.7 // m/s2, the longest fall in s, m/s that count as a crash at the end of one, and how long whoever is beaten lies there before the city mends
const AWAKE=4.5 // seconds of the player's clock, across the whole knockout in open flight
const {hypot,min,max,floor,exp,sqrt}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),byte=v=>max(0,min(255,floor(v)))
// Seconds a blow puts somebody out for. reached: joules, left: 0 to 1 of the plates.
export const knocked=(reached,left)=>out(byte(reached/1e5),byte(left*255))/100
// How far a blast goes, and what it costs, after winding for t seconds.
export const reachOf=t=>NEAR+WIDE*max(0,min(1,(t-READY)/(WIND-READY)))
export const billOf=t=>PAY+MORE*max(0,min(1,(t-READY)/(WIND-READY)))
// The speed one body gets from it: this many joules, `far` of `wide` metres off, already going `away`.
export const thrown=(joules,far,wide,mass,away=0)=>{const E=far<wide?joules*HALF*(1-far/wide):0;return E>0?sqrt((away>0?away*away:0)+2*E/mass)-(away>0?away:0):0}
const clean=()=>({part:0,cause:'',by:-1,t:0,need:0,lost:0,free:0,held:false,hard:false,rest:-99,lie:0,presses:0,pressed:-99,blows:0,plan:0,next:0,step:0})
const KEYS=['guard','gather','bear','boost','grab','call','let','wake']
export function makeDowned({s,left,say,dice:r,step:STEP,velocity,dent=()=>{},shock=()=>{},still,wet=()=>0,charge=f=>f.charge}){
  for(const f of s.f){f.downed=clean();f.downed.was={}}
  const T={out:0,floored:0,blasts:0,caught:0,longest:0}
  const open=f=>s.phase==='fight'&&!f.out&&!(f.within>=0)&&!f.joined&&!f.step
  const enter=(f,part,need)=>{const d=f.downed;d.part=part;d.t=0;d.need=need;f.down=max(f.down,.2)}
  const rests=f=>(s.tick-f.downed.rest)*STEP<.25,loose=f=>(f.downed.part===1||f.out)&&!(f.within>=0)&&!f.heldBy?.length&&!(wet(f)>.2),
    falls=f=>loose(f)&&!s.aloft&&!rests(f)&&!(s.climb&&f.downed.rest>=0), // bouncing clear cannot start the same fall again
    late=(f,t)=>t>=FAR&&!(t<FAR+3&&f.v[1]<0&&f.x[1]<f.v[1]*-2.5) // long enough, unless they are about to meet the ground
  function fall(f,part,need,cause,by){
    const d=f.downed;Object.assign(d,{cause,by,began:s.tick,lost:0,air:false,held:false,hard:false,rest:-99,presses:0,pressed:s.tick,blows:0,plan:0,next:0});enter(f,part,need);f.act=null;f.guard=-1;f.draw=null;f.combo=0;f.braced=min(f.braced??0,s.time)
  }
  function up(f){
    const d=f.downed;T.longest=max(T.longest,d.lost);say('wake',f.x,{by:f.i,cause:d.cause,seconds:d.lost,presses:d.presses});Object.assign(d,{part:0,t:0,need:0,held:false,hard:false,free:s.tick+GRACE/STEP})
    f.down=0;f.braced=max(f.braced??0,s.time+.6);f.guardWait=max(f.guardWait,.12)
  }
  function blast(f){
    const d=f.downed,E=min(f.charge,billOf(d.t)),R=reachOf(d.t)*(1-.3*wet(f)),hits=[];f.charge-=E;let given=0
    for(const o of s.f){
      if(o===f||o.side===f.side||o.out||o.within>=0||o.step)continue
      const n=sub(o.x,f.x),l=len(n);if(l>=R)continue
      const way=l>1e-6?n.map(v=>v/l):[0,1,0];way[1]=max(way[1],.25);const w=len(way),u=way.map(v=>v/w),v=velocity(o),fresh=o.guard>=0&&o.guard<=.1,keep=fresh?.1:o.guard>=0?.35:1
      const dv=thrown(E*keep*(1+.5*wet(o)),l,R,o.mass,v[0]*u[0]+v[1]*u[1]+v[2]*u[2]);o.p=add(o.p,u,o.mass*dv);o.v=velocity(o);given+=dv*dv*o.mass/2;hits.push(o.i);T.caught++
      if(keep===1){o.act=null;o.down=max(o.down,.45);o.hurtBy=f.i}
    }
    T.blasts++;f.wait=max(f.wait,.35);shock(f.x,E*.04,f.i);say('blast',f.x,{by:f.i,energy:E,radius:R,hits,given});return hits
  }
  return  keep_({
    total:T,at:f=>f.downed.part,loose,falls,
    // Somebody was beaten, and the round waits for the end of their fall.
    drops:()=>!s.aloft&&s.f.some(f=>f.out&&!(f.within>=0)),settled:()=>!!s.aloft||s.f.every(f=>!f.out||f.within>=0||f.downed.lay>=REST||late(f,f.downed.fell)),open:f=>f.downed.part===0&&s.tick>=f.downed.free&&open(f),
    // A blow landed. joules: what reached the body.
    struck(f,joules,by=-1){
      const d=f.downed
      if(d.part){if(++d.blows>=1)f.braced=max(f.braced??0,s.time+LONG+1);return false}
      if(!open(f)||s.tick<d.free)return false
      const n=knocked(joules,left(f));if(!n)return false
      T.out++;fall(f,1,n,wet(f)>.5?'sea':'blow',by);f.braced=max(f.braced,s.time+.12);say('knockout',f.x,{by,to:f.i,seconds:n,energy:joules,cause:d.cause});return true
    },
    // Somebody off their feet met something. way: 1 for the ground under them, 0 for a wall. Any soft touch of the ground is where they rest.
    met(f,way,speed,mat=6,by=-1){
      const d=f.downed;if(way===1&&(d.part||f.down>0))d.rest=s.tick
      if(f.out){if(way===1)d.rest=s.tick;if(!(speed>(way===1?HARD:INTO))||way===1&&d.hard||s.phase==='mend')return false;if(way===1)d.hard=true;dent(f,speed,mat,way);say('floored',f.x,{by,to:f.i,cause:way===1?'ground':'wall',speed,mat,last:true});return true}
      if(!(speed>(way===1?d.part===1&&d.air?HARD:SLAM:INTO))||!(f.down>0)||!open(f))return false
      const cause=way===1?'ground':'wall'
      if(d.part===1){if(d.cause===cause||d.hard)return false;d.cause=cause;if(way===1)d.hard=true}
      else if(d.part||s.tick<d.free)return false
      else{T.floored++;fall(f,way===1?2:1,way===1?LIE:WALL,cause,by);if(way===1)d.rest=s.tick}
      if(way===1&&f.p[1]>f.mass*4)f.p=[f.p[0],f.mass*4,f.p[2]] // the ground has them now: what would have thrown them up again goes into it
      dent(f,speed,mat,way);say('floored',f.x,{by,to:f.i,cause,speed,mat});return true
    },
    // Before the fight reads what everybody asks for. Somebody who is down asks for nothing but to get up.
    hands(u,mine=()=>false){
      for(const f of s.f){const d=f.downed,q=u[f.i];if(!q)continue
        if(!d.part){d.was=q
          if(f.heldBy?.length&&wet(f)>.5&&f.charge>=PAY&&open(f)&&s.tick>=d.free){if(mine(f)?(d.gasp=(d.gasp??0)+STEP)>.9&&r()<.015:q.guard===true&&(d.gasp=(d.gasp??0)+STEP)>.12){d.gasp=0;fall(f,4,0,'held',f.heldBy[0]);d.was=q;d.held=true;say('winding',f.x,{by:f.i,held:true});u[f.i]={...still};continue}}else d.gasp=0
          if(mine(f)&&!(f.down>0)){ // a machine that sees a blast coming steps back from it, if it saw it in time
            const o=s.f.find(o=>o.downed.part===4&&o.side!==f.side&&len(sub(o.x,f.x))<NEAR+WIDE+3);if(!o)d.step=0
            else{d.step||=r()<.6?1:-1;if(d.step>0&&o.downed.t>.18){const a=sub(f.x,o.x),l=len(a)||1;u[f.i]={...q,move:a.map((v,k)=>k===1?max(v/l,.3):v/l),boost:true,stroke:null,grab:null,power:null}}}}
          continue}
        let fresh=false
        if(mine(f)){
          if(d.part===1&&falls(f))d.next=s.time+.2
          else if(s.time>=d.next){fresh=d.next>0;d.next=s.time+.2+.25*r()}
          if(d.part>=2&&!d.plan){const near=s.f.some(o=>o.side!==f.side&&!o.out&&len(sub(o.x,f.x))<NEAR+3);d.plan=near&&f.charge>PAY*1.5&&r()<.65?1:-1}
          d.held=d.part===4?d.t<READY+.3:d.plan>0
        }else{
          const w=d.was;fresh=KEYS.some(k=>q[k]&&!w[k])||!!q.stroke&&!w.stroke||!!q.power&&!w.power||!!q.act&&!w.act||len(q.move)>.4&&(len(w.move??[0,0,0])<.2)
          d.held=q.guard===true
        }
        d.was=q
        if(fresh&&(s.tick-d.pressed)*STEP>.06){d.pressed=s.tick;d.presses++;if(d.part===1)d.need=max(min(d.need,LEAST),d.need-PRESS);else if(d.part===2)d.need=max(SHORT,d.need-NUDGE)}
        u[f.i]={...still}
      }
    },
    step(dt){
      for(const f of s.f){
        if(f.out&&!(f.within>=0)){const d=f.downed,on=rests(f);f.down=max(f.down,.2);d.part=0;d.fell=(d.fell??0)+dt;d.lay=on||wet(f)>.2?(d.lay??0)+dt:0
          if(on){const k=exp(-dt*3.2);f.p=[f.p[0]*k,f.p[1],f.p[2]*k];f.v=velocity(f)}d.lie+=((on&&len(f.v)<18?1:0)-d.lie)*(1-exp(-dt*13));continue}
        if(f.downed.fell)Object.assign(f.downed,{fell:0,lay:0,hard:false})
        const d=f.downed;if(!d.part){d.lie=max(0,d.lie-dt*5);continue}
        // Landing can restart the short recovery clock. It cannot postpone control forever.
        if(s.climb&&(s.tick-d.began)*STEP>=AWAKE&&open(f)){
          if(d.part===4&&d.t>=READY)blast(f)
          up(f);continue
        }
        d.t+=dt;d.lost+=STEP;const air=falls(f)&&!late(f,d.lost)&&!d.presses;if(air)d.air=true;else if(d.air&&!falls(f)){d.air=false;d.lost=min(d.lost,LONG-1);d.need=max(d.need,d.t+.6)} // the fall is over: what comes now is counted from here
        const over=!open(f),lies=(s.tick-d.rest)*STEP<.25
        const limit=d.part===3?RISE:d.part===4?min(WIND,max(READY,TOTAL-(d.lost-d.t))):d.need,held=d.held||d.part===4&&d.t<READY
        const to=next(d.part,(d.t>=limit&&!air?1:0)|(held?2:0)|(f.charge>=PAY?4:0)|(d.hard?8:0)|(d.lost>=LONG&&!air?16:0)|(over?32:0)|(lies?64:0))
        if(over){d.part=0;d.lie=0;d.held=false;continue} // the round has its own way of ending
        if(d.part===1&&to===2){T.floored++;d.hard=false;enter(f,2,LIE)}
        else if(to!==d.part){if(d.part===4)blast(f);if(to===0)up(f);else{enter(f,to,0);say(to===4?'winding':'rising',f.x,{by:f.i})}}
        if(d.part){f.down=max(f.down,.2);if(d.part===2&&d.t<.1&&f.p[1]>f.mass*4)f.p=[f.p[0],f.mass*4,f.p[2]]
          if(lies&&!f.knock?.ground){const k=exp(-dt*3.2);f.p=[f.p[0]*k,f.p[1],f.p[2]*k];f.v=velocity(f)} // they skid, and come to rest
        }
        const goal=d.part===2?(d.t>d.need-.22?.72:1):d.part===3?.72*max(0,1-d.t/RISE):d.part===4?.3:d.part===1&&lies&&len(f.v)<18?1:0
        d.lie+=(goal-d.lie)*(1-exp(-dt*(d.part===3?22:13)))
      }
    },
    clear(){for(const f of s.f){if(f.downed.part)f.down=0;f.downed=clean();f.downed.was={}}},
    print(mix,h){for(const f of s.f)h=mix(mix(h,f.downed.part),Math.round(f.downed.t*1e3));return h}
  },()=>({set:[s,left,say,r,STEP,velocity,dent,shock,still,wet,charge],held:[T]}),v_=>{[s,left,say,r,STEP,velocity,dent,shock,still,wet,charge]=v_})
}
