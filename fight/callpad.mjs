// The two arrows on a controller that mean one thing when pressed and another when kept down, in the open world.
// Rule: down, short: you call for light. Down, kept .7 s: all your powers; once you have them all there is nothing to wait for, and down is the call for as long as you hold it.
//       Right, short: become one with a friend. Right, kept .45 s: the fight, or the end of it. Whatever was kept down is not also a short press.
//       A short call stays up by itself, until you press down again, strike, push the stick anew, are struck, or STAYS is over: then it is sent, as when a key is let go.
// Mass: every body has its own memory of its own arrow. Two controllers never share one.
export const KEEP=Object.freeze({ask:.7,join:.45}),STAYS=3.5,WAITS=.4,PULSE=.1 // s. STAYS: the shortest call of a machine fighter
const NONE=Object.freeze({arrow:null,at:0,done:true,call:null,pulse:-1})
// x: arrow ('ask', 'join' or null), time, all (every power is yours), calling (the law has your call), busy (the hands do something else), push (the stick is pushed).
// Gives back what the fight hears (act) and what the open world hears (press), and the memory for the next step.
export function arrows(q,x){
  q??=NONE;let act=null,press=null,{arrow,at,done,call,pulse}=q;const {time}=x
  if(call&&(x.busy||time-call.at>STAYS||call.up&&!x.calling||!call.up&&!x.calling&&time-call.at>WAITS||call.still&&x.push))call=null
  if(x.arrow!==arrow){
    if(!done&&time-at<=KEEP[arrow]){if(arrow==='join')pulse=time+PULSE;else if(!x.busy)call={at:time,up:false,still:!x.push}}
    arrow=x.arrow;at=time;done=!arrow;if(arrow&&call){call=null;done=true} // the second press sends it, and is nothing else
  }
  if(arrow==='ask'&&!done&&x.all)act='ask'
  else if(arrow&&!done&&time-at>KEEP[arrow]){done=true;press=arrow==='ask'?'all':'fight'}
  if(call){call={at:call.at,up:call.up||x.calling,still:call.still||!x.push};act='ask'}
  if(time<pulse&&!act)act='join'
  return {act,press,memory:{arrow,at,done,call,pulse}}
}
