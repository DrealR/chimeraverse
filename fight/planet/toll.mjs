// What a planet that breaks does to everybody and everything on it and near it. The clock of the planet is crack.mjs, the light that broke it breaker.mjs.
//
// Law: the light that went into the planet comes out again when it breaks, all of it and no more. It leaves the whole ball at once, so at a distance d from the middle
//      it is as thin as the ball it has spread over: (R/d)², and never more than 1 on the skin. Ten seconds are the way out: at twice the radius a quarter is left.
// Rule: each body meets the same part of that light, whoever broke it. A fifth of what it meets becomes speed, away from the middle, the rest goes into the armour. A guard lets less than half through.
// Rule: nobody goes under. However hard it is, a little life stays.
// Rule: the first blow of the beam is felt at once, round the place where it goes in.
// Book: q.wave = {Q, speed, armour, town, sea, flown}. When it is over, Q is their sum, to the joule.
const {min,max,sqrt,hypot,sin,cos,ceil,PI}=Math
export const TOLL=Object.freeze({
  own:11.6e6,kicks:.35, // J a body on the skin meets, out of the planet itself, and how much of that throws it. A front is not shared: thirty people each meet all of it
  town:.23,sea:.06,    // what the houses and the water under it get
  speed:.2,            // of what a body meets becomes speed
  life:9.4e6,          // J in the armour are one whole life
  guard:.45,           // a raised guard lets this much through
  wait:.9,pace:6000,hurry:.3, // s after the white begins to fall, m/s near the planet, and faster the further out, so nobody waits long: 9 km half a second, 50 km two and a half
  shut:12,             // s after that everything that was going to be hit has been
  first:2e6,near:150,  // J a body meets beside the place where the beam goes in, and m: from there it gets thinner with the square of the way
  least:2e4})          // J: less than this nobody feels
export const thin=(d,R)=>d<=R?1:Math.pow((R/d),2)
export const arrives=(d,R)=>{const x=max(0,d-R);return TOLL.wait+x/(TOLL.pace+TOLL.hurry*x)} // s after the break
export const front=t=>{const k=t-TOLL.wait;return k<=0?0:TOLL.pace*k/max(.02,1-TOLL.hurry*k)} // the other way round: m from the skin
export const speedOf=(J,m)=>sqrt(2*max(0,J)/m)
// The town shakes from the hole outward: where, when (s after the break) and which part of the houses' share. hole: the way from the middle to it.
export const TOWN=100,BLOWS=10
export function blows(hole,R){
  const l=hypot(hole[0],hole[2]),out=min(TOWN,l*R),at=l>1e-9?[hole[0]/l*out,hole[2]/l*out]:[0,0],list=[]
  for(let i=0;i<BLOWS;i++){const a=i*2.399963,r=TOWN*sqrt((i+.5)/BLOWS),x=cos(a)*r,z=sin(a)*r;list.push({x,z,at:TOLL.wait+hypot(x-at[0],z-at[1])/343,part:1/BLOWS})}
  return list.sort((a,b)=>a.at-b.at)
}

const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,1,0]}
// real(f): where somebody is, measured straight from the town (layers.mjs). inside(f): on the level sheet of the town's own world. full(i): plates of a whole armour.
// A world of somebody else's (guests, {name, at, R}) holds: a light that meets it ends there and is told so. Nothing there breaks by our hand.
export function meetsGuest(line,guests,zero,pierce){
  let best=null;for(const g of guests){const at=[g.at[0]-zero[0],g.at[1]-zero[1],g.at[2]-zero[2]],p=pierce(line.from,line.dir,at,g.R);if(p&&p[1]>30&&(!best||p[0]<best.d))best={d:p[0],at,g}}
  return best
}
export function makeToll({s,say,chip,shock,full,real=f=>f.x,inside=()=>false,white=10,sore=70}){
  const plates=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0),LIFE=.66 // the rest of the armour is under the bar (arena.mjs, brokenArmour)
  // So many plates off, to the plate (where one is too hard to give way it is the other side that pays): big bites first, and the last ones small, so that the same light costs the same wherever somebody stands.
  function opens(f,goal,from){
    const sore_=f.sore;let n=0,each=5e3,turn=0;for(let k=0,b=0,E=0;k<120&&n<goal&&turn<9;k++){f.sore=0;E=min(3e5,(goal-n)*each*(goal-n>40?1:.4));b=chip(f,E,turn?add(f.x,[sin(turn*2.4),.3-turn*.1,cos(turn*2.4)],6):from,-1,'light');if(b){n+=b;each=max(500,min(each*1.5,E/b))}else if(E>=3e5)turn++;else each*=2.5}
    f.sore=max(sore_,min(sore,sore_+n));return n
  }
  // J joules meet somebody, going the way n. Gives what became speed and what went into the armour. No more than J, and the rest goes by.
  // Nobody has to answer for a planet: `by` is only for the line on screen, so a friend beside you meets it like everybody else.
  function meets(f,J,n,by,why,kicks=TOLL.speed){
    const g=f.guard>=0,E=J*(g?TOLL.guard:1),K=E*kicks,v=speedOf(K,f.mass),all=full(f.i),one=TOLL.life/(LIFE*all),part=(E-K)/TOLL.life*LIFE
    f.p=add(f.p,n,f.mass*v);f.down=max(f.down,g?.15:min(.9,E/6e6));if(!g){f.act=null;f.draw=null}
    const was=f.safe,had=plates(f);f.safe=s.time+1;if(part*all>=1)opens(f,Math.round(part*all),add(f.x,n,-6));f.safe=was;const lost=had-plates(f),armour=min(lost*one,E-K)
    say('world-hits',f.x,{by,to:f.i,energy:K+armour,speed:v,plates:lost,life:lost/(LIFE*all),guard:g,dir:n,...why});return {speed:K,armour}
  }
  return {
    // The beam goes into the ground at `at`, or into the skin of a planet in space. Gives the joules that took.
    first(e,at,k){let J=0;for(const f of s.f){if(f.out||f.within>=0||f.last?.phase==='sends')continue;const d=sub(f.x,at),l=len(d),E=min(e.energy*.05,TOLL.first)*thin(l,TOLL.near);if(E<TOLL.least)continue;const r=meets(f,E,l>1?unit(add(d,[0,1,0],l*.35)):[0,1,0],e.by,{first:true,world:k,far:l,share:E/TOLL.first});J+=r.speed+r.armour}return J},
    // What a landing gives to everybody near it. J is shared, so all of them together never get more than there is. Gives the joules that took.
    round(J,at,k,by,first=true){
      const near=s.f.filter(f=>!f.out&&!(f.within>=0)&&len(sub(f.x,at))<TOLL.near*8);let took=0
      for(const f of near){const d=sub(f.x,at),l=len(d),E=min(J/near.length,TOLL.first)*thin(l,TOLL.near);if(E<TOLL.least)continue;const r=meets(f,E,l>1?unit(add(d,[0,1,0],l*.35)):[0,1,0],by,{first:true,world:k,far:l,share:E/TOLL.first});took+=r.speed+r.armour}
      return took
    },
    breaks(q,{here,R}){q.wave={Q:q.J??0,left:q.J??0,speed:0,armour:0,own:0,town:0,sea:0,flown:0,hit:[],blows:here?blows(q.hole,R):[],open:true}},
    // One step after the break. at: the middle of the planet from here.
    step(q,k,at,R,here){
      const w=q.wave;if(!w?.open)return;const t=q.age-white,take=(J,on)=>{J=min(J,w.left);w.left-=J;w[on]+=J;return J}
      for(const f of s.f){
        if(f.out||f.within>=0||w.hit.includes(f.i))continue
        const home=here&&inside(f),x=home?f.x:real(f),off=home?null:sub(x,at),d=home?R+max(0,f.x[1]):len(off);if(t<arrives(d,R))continue
        w.hit.push(f.i);const share=thin(d,R),J=TOLL.own*share,n=home?unit([q.hole[0]*-.25,1,q.hole[2]*-.25]):inside(f)?unit(sub(f.x,sub(at,sub(x,f.x)))):unit(off)
        if(J<TOLL.least){say('world-hits',f.x,{by:q.by,to:f.i,energy:0,speed:0,plates:0,life:0,guard:false,dir:n,world:k,far:max(0,d-R),share,here});continue}
        const r=meets(f,J,n,q.by,{world:k,far:max(0,d-R),share,here},TOLL.kicks);w.own+=r.speed+r.armour // the planet pays this one, not the beam
      }
      while(w.blows.length&&t>=w.blows[0].at){const b=w.blows.shift();shock([b.x,0,b.z],take(w.Q*TOLL.town*b.part,'town'),-1);if(!w.blows.length)shock([0,-3,0],take(w.Q*TOLL.sea,'sea'),-1)}
      if(t>TOLL.shut)this.shut(q)
    },
    shut(q){const w=q.wave;if(!w?.open)return;w.flown+=w.left;w.left=0;w.open=false}
  }
}
