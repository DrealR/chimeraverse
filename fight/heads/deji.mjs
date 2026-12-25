// The one who reads. Deji's own part of a head, kept in one small file so it can be changed without touching anything else.
// Rule: they remember the last things the other one did, in order. When the same thing comes after the same thing for the third time, they stop being surprised by it:
// from then on they expect it, and have the answer ready before it starts. A habit that is given up is forgotten again.
// No page, no clock, no dice: the same fight read twice says the same.
export const READS=Object.freeze({third:3,most:9,fades:.86,long:2}) // the time they see it for which they have the answer; more than this is not counted; what does not come any more is worth this share each time; and how many things in a row they look at
// What to do about it: against a blow with the hands, not to be there. Against a heavy one, to be first. Against a jump, the uppercut. Against somebody who waits behind their arms, the wound-up one.
export const ANSWERS=Object.freeze({quick:'slip',chain:'counter',heavy:'first',jump:'uppers',guard:'wound',dodge:'wait',power:'slip',back:'past',grab:'first'})
export function reader(){return {last:[],seen:{},expects:null,sure:0,right:0,wrong:0}}
const key=l=>l.join('>')
// `what` is one of the names in ANSWERS. Returns what they now expect next, or null.
export function read(m,what){
  if(m.expects){if(m.expects===what)m.right++;else m.wrong++}
  for(let n=1;n<=READS.long;n++){const k=m.last.slice(-n);if(k.length<n)continue;const row=m.seen[key(k)]??={};for(const q of Object.keys(row))if(q!==what)row[q]*=READS.fades;row[what]=Math.min(READS.most,(row[what]??0)+1)}
  m.last.push(what);while(m.last.length>READS.long)m.last.shift()
  return look(m)
}
// The longest run of things that is a habit decides. It has to have been seen `third` times, less what faded.
export function look(m){
  m.expects=null;m.sure=0
  for(let n=READS.long;n>=1&&!m.expects;n--){const k=m.last.slice(-n);if(k.length<n)continue;const row=m.seen[key(k)];if(!row)continue;let best=null,all=0;for(const [q,v] of Object.entries(row)){all+=v;if(!best||v>row[best])best=q}
    if(best&&row[best]>READS.third-1-.3&&row[best]/all>.55){m.expects=best;m.sure=row[best]/all}}
  return m.expects
}
export const answer=m=>m.expects?ANSWERS[m.expects]??null:null
