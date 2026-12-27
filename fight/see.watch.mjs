// Which move came of a press, and how soon. Pure: it compares how the fighter was when the button went down with how they are now.
//
// Rule: a press that did nothing says why, in the words the game gave. If the game gave none, it says so and guesses nothing.
export const WAIT=.6 // s: a press that has changed nothing by then did nothing
export const SLOW=Object.freeze({beam:1.5,windup:4}) // s: a beam is first drawn and then goes, a wound-up one takes its time
const flat=v=>Math.hypot(v[0],v[2]),newAct=(a,b)=>!!b.act&&b.act!==a.act
const sent=(a,b)=>!!b.wind||!!b.pour||!!b.draw||!!b.seam||b.charge<a.charge-5e6
const TESTS=Object.freeze({
  jump:(a,b)=>b.v[1]-a.v[1]>3||a.onFoot&&!b.onFoot,rise:(a,b)=>b.v[1]-a.v[1]>3,drop:(a,b)=>b.v[1]-a.v[1]<-3,
  dodge:(a,b)=>Math.abs(flat(b.v)-flat(a.v))>6||b.guard>=0&&a.guard<0,out:(a,b)=>b.down<a.down-.05||Math.hypot(...b.v.map((x,i)=>x-a.v[i]))>8,
  boost:(a,b)=>Math.hypot(...b.v)-Math.hypot(...a.v)>4,run:(a,b)=>flat(b.v)-flat(a.v)>3,chase:(a,b)=>Math.hypot(...b.v)-Math.hypot(...a.v)>4,
  charge:(a,b)=>b.charge>a.charge+1e4,beam:(a,b)=>(b.beams??0)>0||sent(a,b),windup:(a,b)=>(b.beams??0)>0||sent(a,b),guard:(a,b)=>b.guard>=0&&a.guard<0,step:(a,b)=>!!b.step&&!a.step
})
// What the law says it did, for the moves whose doing is not seen on the body itself.
const EVENTS=new Set(['guard','grab','throw','lift','fling','swing','reach','rush','mend','dive','mirror','drive','strain','slip','size'])
const UNJUDGED=new Set(['sheet','menu','chat','view','world','wish','lock','before','after','force','give','ask','tag','join'])
const CODES=Object.freeze([[/next round|round is over/i,'round'],[/you are down/i,'down'],[/hand is gone/i,'hand'],[/too little light|not enough (charge|light)|fill up/i,'light'],[/finish this move/i,'busy'],[/too far/i,'far'],[/nothing (near|to throw)/i,'nothing'],[/nothing broken/i,'mend'],[/both hands|hand is full/i,'full'],[/super atoms?/i,'locked']])
export const codeOf=words=>CODES.find(([re])=>re.test(words??''))?.[1]??'none'
const BY_NUMBER=['none','round','down','hand','light','busy','far','nothing','mend']
export const press=(waiting,{move,t,buttons=[],f,words=''})=>[...waiting.filter(p=>p.move!==move),{move,t,buttons,f,said:'',was:words}]
const BLOWS=new Set(['quick','heavy']) // of a bare hand the law says only that it began (`fist`), and the body shows nothing of it
const came=(p,f,events)=>BLOWS.has(p.move)&&events.some(e=>e.type==='fist')||!!(TESTS[p.move]?.(p.f,f))||newAct(p.f,f)||!!f.draw&&!p.f.draw||(!!f.hold!==!!p.f.hold)||events.some(e=>EVENTS.has(e.type))
export function observe(waiting,{t,f,events=[],words='',locked=()=>''}){
  const done=[],still=[]
  for(const p of waiting){
    const ms=Math.max(0,Math.round((t-p.t)*1000)),base={move:p.move,t:p.t,buttons:p.buttons,ms},said=words&&words!==p.was?words:p.said
    const no=events.find(e=>e.type==='force-no'),short=events.find(e=>e.type==='short'),lock=locked(p.move)
    if(UNJUDGED.has(p.move))done.push({...base,came:true,why:'',code:'none'})
    else if(lock)done.push({...base,came:false,why:lock,code:'locked'})
    else if(short)done.push({...base,came:false,why:`Needs ${short.needs} Super Atoms, you have ${short.has}`,code:'locked'})
    else if(no)done.push({...base,came:false,why:words,code:BY_NUMBER[no.code]??'none'})
    else if(came(p,f,events))done.push({...base,came:true,why:'',code:'none'})
    else if(t-p.t>(said?WAIT:SLOW[p.move]??WAIT))done.push({...base,came:false,why:said||(p.f.act?'You were still in another move':'Nothing came of it'),code:said?codeOf(said):p.f.act?'busy':'none'})
    else still.push({...p,said})
  }
  return {waiting:still,done}
}
