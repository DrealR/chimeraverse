// The voice above the fight. The fight is faster than a mouth, so it says one true thing at a time and lets the rest go.
const L=(id,weight,say)=>Object.freeze({id,weight,say})
export const LINES=Object.freeze([L('start',9,'Two of them. One city. Go!'),L('charge',2,'Charging up!'),L('big',6,'Here comes the big one!'),L('back',2,'Backing off!'),L('chase',3,'No, you don’t!'),
  L('grab',4,'Got a hold!'),L('throw',5,'And thrown!'),L('wall',5,'Right through the wall!'),L('dive',5,'Straight down!'),L('hot',6,'Coming in hot!'),L('clash',7,'Beam on beam!'),L('lean',5,'It’s leaning!'),
  L('tag',6,'Switch!'),L('friend',7,'Here comes a friend!'),L('two',7,'Two on one!'),L('open',4,'The guard is gone!'),L('lost',6,'There goes the saber!'),L('caught',5,'It came back to the hand!'),
  L('low',6,'One more and it’s over!'),L('turn',8,'Not done yet!'),L('close',4,'Oh, that was close!'),L('end',9,'And that is the fight!')])
export const LATE=.7,AGAIN=9,OVER=3 // * seconds an old thing is still worth saying, seconds before a line may return, and how much bigger it must be to talk over himself
const by=new Map(LINES.map(l=>[l.id,l]))
export const quiet=()=>Object.freeze({now:null,until:0,said:Object.freeze({})})
// seen: [{id,at,who}]. long(id): how many seconds that line takes to say.
export function hear(s,seen,t,long=()=>1.2){for(const e of seen)if(!by.has(e.id))throw new RangeError('He has no line for that')
  const free=t>=s.until,loud=free?-OVER:by.get(s.now).weight,can=seen.filter(e=>t>=e.at&&t-e.at<=LATE&&t-(s.said[e.id]??-1/0)>=AGAIN&&by.get(e.id).weight>=loud+OVER).sort((a,b)=>by.get(b.id).weight-by.get(a.id).weight||b.at-a.at)[0]
  if(!can)return {s,say:null};const line=by.get(can.id);return {s:Object.freeze({now:line.id,until:t+long(line.id),said:Object.freeze({...s.said,[line.id]:t})}),say:{...line,who:can.who}}}

const AWAY=40,FOR=.6,FILL=.5 // * m/s of his own away from the other, for this long; and this long filling up
export const still=()=>Object.freeze([0,1].map(()=>Object.freeze({away:0,fill:0,charge:0})))
// Bodies: {x,v,charge 0..1,gather,thrown}. What nobody announces by an event: backing off, filling up, being full.
export function watch(m,two,dt){const seen=[],next=two.map((f,i)=>{const o=two[1-i],d=f.x.map((v,j)=>v-o.x[j]),far=Math.hypot(...d)||1,out=d.reduce((n,v,j)=>n+v/far*f.v[j],0),w=m[i]
    const away=!f.thrown&&out>AWAY?w.away+dt:0,fill=f.gather?w.fill+dt:0;if(away>=FOR&&w.away<FOR)seen.push({id:'back',who:i});if(fill>=FILL&&w.fill<FILL)seen.push({id:'charge',who:i});if(f.charge>=.98&&w.charge<.98&&w.charge>0)seen.push({id:'big',who:i})
    return Object.freeze({away,fill,charge:f.charge})});return {m:Object.freeze(next),seen}}

const ONE=.35 // * touches closer than this are one blow to the eye
// What a blow took, as a share of the whole body out of a hundred. Bigger takes, bigger number.
export function tally(list,{who,lost,whole,t,at=null}){if(![lost,whole,t].every(Number.isFinite)||lost<0||whole<=0)throw new RangeError('A blow takes a number from a body');const l=list.at(-1),same=l&&l.who===who&&t-l.t<=ONE,took=(same?l.took:0)+lost/whole,shows=Math.round(took*100)
  if(shows<1)return list;const mark=Object.freeze({who,took,shows,t,at,size:1+2*Math.sqrt(Math.min(1,took))});return same?[...list.slice(0,-1),mark]:[...list,mark]}
