// What a blow does to the controller in your hands: two motors, a heavy one and a light one, for a short moment.
//
// Rule: how hard it shakes is read from the joules the fight itself wrote down, never from what was pressed. No blow, no shake.
// Rule: a harder one takes over from a softer one, never the other way round. The hum of held light steps aside for a blow.
// Off means off, and somebody who asked their computer for less motion is never shaken.
const {min,max,log10,round}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v))
const LEAST=2e5,MOST=5e7 // J: the lightest blow you feel, and the heaviest there is (a full beam that burns, 34 to 51 million)
export const level=J=>Number.isFinite(J)&&J>LEAST?clamp(log10(J/LEAST)/log10(MOST/LEAST)):0
const moving=(v,mass)=>.5*(Number.isFinite(mass)&&mass>0?mass:400)*Math.pow((Number.isFinite(v)?v:0),2) // a body weighs about 400 here, a thrown thing what it says it does
// The heavy motor is for weight: a body, a wall, the ground. The light one is for what has none: spray, one blade on another, light that gathers.
// k says how much of a blow reaches your hands: all of what hits you, half of what you hit with. Both last longer the more there was in it.
const thud=(J,k=1,edge=.12)=>{const l=level(J)*k;return l<=0?null:{strong:clamp(.14+.86*l),weak:clamp(edge+.25*l),ms:round(44+(LONGEST-44)*l*l)}}
const spray=(J,k=1)=>{const l=level(J)*k;return l<=0?null:{strong:clamp(.3*l*l),weak:clamp(.2+.7*l),ms:round(60+200*l)}}
const edge=(J,k=1)=>{const l=level(J)*k;return l<=0?null:{strong:clamp(.08+.3*l),weak:clamp(.5+.5*l),ms:round(34+90*l)}}
const tick=(weak,ms=34,strong=0)=>({strong,weak,ms})
export const LONGEST=340 // ms: the heaviest there is. Nothing is ever asked for longer, so nothing can be left running
// One thing that happened, for the one who holds the controller. null: nothing to feel.
// weigh: another block's word for what it really weighed, in joules (README, "Shaking"). Where it says nothing, what the fight wrote down is taken.
// two: only two are fighting. Then the fight names only the one who struck, and the other one is whoever was struck.
const STRUCK=new Set(['hit','burn','clash','spring','sunder','mirror','soak','fling','pair','release','seam-burst','grab','ink'])
export function feel(e,me,weigh=null,two=false){
  if(!e||me<0)return null
  const by=e.by===me,to=((e.type==='ink'&&e.to<0?null:e.to)??(two&&STRUCK.has(e.type)&&(e.by===0||e.by===1)?1-e.by:-1))===me;if(!by&&!to)return null
  let J=null;try{J=weigh?.(e)??null}catch{} // a scale that breaks weighs nothing, and the fight goes on
  const E=Number.isFinite(J)?J:e.energy,M=Number.isFinite(J)?J:moving(e.speed,e.mass)
  const brought=!Number.isFinite(J)&&e.rush>0?moving(e.speed):0 // somebody came in at speed (weight.mjs): the weight of a body that fast is in the blow, and whoever brought it is stopped by it too
  switch(e.type){
    case'hit':case'dive':case'burn':return brought?thud(max(E||0,brought),to?1:.75,.25):thud(E,to?1:.5,.25)
    case'slam':return thud(M,to?1:.55)
    case'drive':return to?thud(M,.9):null
    case'crash':return by?thud(M,.8):null
    case'splash':return by?spray(M):null
    case'clash':case'spring':case'sunder':case'mirror':return edge(E)
    case'soak':return brought?thud(brought*.2,to?.8:.5):spray(E,.6) // a guard lets a fifth of it through
    case'fling':return thud(E,to?.9:.6)
    case'beam':return by?spray(E,.75):null // whoever it is meant for feels it when it burns
    case'pair':case'release':case'seam-burst':return spray(E,by?.75:.9)
    case'hurl':return thud(E,.6)
    case'clash-press':return by?tick(.5,46,.3):null // it moved
    case'clash-step':return {strong:.3+.15*e.step,weak:.4+.15*e.step,ms:90+40*e.step} // both feel it
    case'clash-blast':return {strong:1,weak:1,ms:320}
    case'well':case'collapse':return by?thud(E,.45):null
    case'well-pull':return by&&e.pull>0?{strong:.10+.55*clamp(e.pull/1100),weak:.05+.25*clamp(e.pull/1100),ms:130}:null // as long as you are pulled, and as hard
    case'sonic':return by?{strong:.35,weak:.6,ms:110}:null
    case'pelt':return to?tick(.35,34,.1):null
    case'grab':return tick(.45,44,.25)
    case'step':case'arrive':return by?tick(.35,30):null
    case'saber-back':case'saber-taken':case'hand-back':case'give':case'tag':case'join':return tick(.45,44,.08)
    case'win':return by?{strong:.4,weak:.6,ms:200}:null
    case'ink':return to?{strong:1,weak:.6,ms:150,twice:true}:{strong:.8,weak:.5,ms:150,twice:true} // the hit that decides: two beats, and time stands still between them
    case'brink':case'loaded':return by?{...tick(.7,70,.3),twice:true}:null // full: your body, or both hands. There is nothing more to wait for
    case'full':return by?tick(.7,60,.3):null // a heavy blow wound up as far as it goes
    case'lap':return by?{...tick(.65,110,.35),...(e.n>1?null:{twice:true})}:null // round the world, and the first time twice
    case'opened':return by?tick(.6,55,.2):null // the next gear is there: click
    case'early':return by?{...tick(.28,40),twice:true}:null // you clicked before it was
  }
  return null
}
const weight=q=>q?q.strong*1.5+q.weak:0
export const hardest=(list,me,weigh,two)=>{let best=null;for(const e of list??[]){const q=feel(e,me,weigh,two);if(weight(q)>weight(best))best=q}return best}
// Light you hold: it starts as a whisper and rises for as long as it grows. grown: 0 just begun, 1 all there is.
export const hum=grown=>{const g=clamp(Number.isFinite(grown)?grown:0);return {strong:.02+.2*g*g,weak:.08+.42*g,ms:140}}
const PAUSE=70 // ms between the two halves of a double knock
const STEP=100 // ms between two breaths of the hum. Each lasts a little longer than that, so it does not stutter.
const actuator=g=>g?.vibrationActuator??null
export const canShake=g=>{const a=actuator(g);return !!a?.playEffect&&(!a.effects||[...a.effects].includes('dual-rumble'))}
export function makeBuzz({calm=false,on=true}={}){
  let want=on,until=-1e9,strength=0,next=0,humming=false,failed=0,second=null // second: the other half of a double knock, and when it is due
  const send=(g,q)=>{try{Promise.resolve(actuator(g).playEffect('dual-rumble',{startDelay:0,duration:q.ms,strongMagnitude:q.strong,weakMagnitude:q.weak})).catch(()=>{failed++})}catch{failed++}} // a controller that will not shake is still a controller
  return {
    get on(){return want&&!calm},get calm(){return calm},get wanted(){return want},get failed(){return failed},
    set(v,g){want=!!v;if(!want)this.rest(g);return this.on},
    hear(list,me,g,now,weigh,two){if(!this.on||!canShake(g))return null;const q=hardest(list,me,weigh,two);if(!q||(now<until||second)&&weight(q)<=strength)return null;until=now+q.ms;strength=weight(q);humming=false;second=q.twice?{at:until+PAUSE,q}:null;send(g,q);return q},
    // Once a picture: how much light is held, or null for none.
    hold(grown,g,now){if(!this.on||!canShake(g))return null;if(second&&now>=second.at){const {q}=second;second=null;until=now+q.ms;strength=weight(q);humming=false;send(g,q);return q}
      if(grown===null){if(humming&&now>=until)this.rest(g);humming=false;return null}if(now<until||now<next)return null;next=now+STEP;humming=true;const q=hum(grown);send(g,q);return q},
    // Something to feel on purpose, for the check.
    knock(g){if(!canShake(g))return false;send(g,{strong:.75,weak:.6,ms:LONGEST});return true},
    rest(g){humming=false;until=-1e9;strength=0;second=null;try{actuator(g)?.reset?.()?.catch?.(()=>{failed++})}catch{failed++}}
  }
}
