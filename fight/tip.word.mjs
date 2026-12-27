// The one word about the dive: said once, to whoever has just dodged at speed and has never dived.
//
// Rule: nobody hears it who knows it already, and nobody hears it twice.
// Mass: the numbers below, chosen by eye.
export const WORD=Object.freeze({fast:90,waits:450,stays:3}) // m/s from which it is worth a word, ms to see whether it was a short press, s it stands there
export const tipText=button=>`Hold ${button} to dive.`
export function tipWord({say,later=(f,ms)=>setTimeout(f,ms)}){
  let knows=false,waits=false
  /** e: what happened. flies, speed: of whoever is yours. button: what its button is called now. */
  return {hear(e,{mine,flies,speed,button}){
    if(!mine||knows)return
    if(e.type==='tip')knows=true
    else if(e.type==='dodge'&&flies&&speed>WORD.fast&&!waits){waits=true;later(()=>{waits=false;if(knows)return;knows=true;say(tipText(button()),WORD.stays)},WORD.waits)}
  }}
}
