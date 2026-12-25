import {keep as keep_} from './kept.mjs'
// An awakening is the rule you already live by. The world learns it.
//
// A life is a list of moments: what opened in front of somebody, and what they did. awaken(life) looks for the
// one rule that tells that list in the fewest words. It has to say more than "that is what anybody does", so it
// is always about them. From then on the world does by itself what their hands always did. Nobody hands out the
// rule and nobody can carry it off: the world reads the path, and finds it there or does not.
//
// It keeps growing. What the first rule cannot tell becomes the second. A rule that was found never changes.
//
// Only + - × ÷ are used on the numbers, so the same path wakes the same way on every machine. No clock, no
// chance, no network. awaken.world.mjs reads paths out of real fights and bends them.
//
// Rule: everything here. Mass: none, this file has no picture.
import {common as measured} from './awaken.common.mjs'
import * as rattle from './awaken-rattle/laws.mjs'
const {max,min,floor,round,imul}=Math

// ---- the words of a life
// What can open in front of somebody. Nothing here is about armour they lost: being hit is not a moment.
export const whens=Object.freeze(['blow','friend','open','landed','missed','turned','low','down','full','quiet','stone','light'])
// What they can do about it.
export const dids=Object.freeze(['guard','strike','beam','well','hurl','step','grab','fling','give','mend','stand','spare','rise','leave','still'])
export const PASS=dids.length // they let it go by. It counts against a habit, and it can never be one.
// When a friend runs low or is down, only these can become a rule or a law. Their fall never feeds a blow.
export const KIND=Object.freeze(['guard','give','mend','stand','spare','leave','still'])
export const allowed=(when,did)=>when!=='low'&&when!=='down'||KIND.includes(did)
// What else was true just then.
export const tags=Object.freeze(['alone','high','fast','few'])
export const says=Object.freeze({
  when:Object.freeze({blow:'a blow comes at you',friend:'a blow comes at {friend}',open:'a foe lies open',landed:'your blow lands',missed:'your blow finds nobody',turned:'you turn a blow away',low:'{friend} runs low',down:'{friend} is down',full:'your light is full',quiet:'it goes quiet',stone:'stone breaks beside you',light:'a foe throws light'}),
  did:Object.freeze({guard:'the push goes back where it came from',strike:'your push goes deeper',beam:'light presses your foe away',well:'everything leans toward you',hurl:'loose stone flies at your foe',step:'the moment is yours before it is theirs',grab:'your foe cannot leave your side',fling:'the push goes on into the next one',give:'your light goes to {friend}',mend:'broken plates go home to {friend}',stand:'the push comes to you instead',spare:'no push passes between you and your foe',rise:'the ground lets go of you',leave:'the push that follows you goes into the ground',still:'everything near you slows to your pace'}),
  hand:Object.freeze({guard:'guard',strike:'strike',beam:'throw light',well:'pull the world in',hurl:'throw the street',step:'slip past',grab:'take hold',fling:'throw them on',give:'give light away',mend:'mend',stand:'step between',spare:'hold the blow back',rise:'climb',leave:'get clear',still:'keep still'}),
  tag:Object.freeze({alone:['you are alone','you are not alone'],high:['you are high up','you are low down'],fast:['you are fast','you are slow'],few:['there are more of them','there are not more of them']})
})
export const LONGEST=100000,FRIENDS=40,MOST=8   // moments in one life, friends in it, rules in one awakening
export const WAKE=20                           // bits a rule has to save before the world believes it (one in a million by luck)
export const LAW=.5                            // the height of every written law, whoever wrote it
export const SELDOM=5                          // done less than once in this many chances, it is no habit
export const PART=8                            // how much of the world one height bends in a minute
export const CHAPTER=8,HALF=40,VOW=24          // moments between two looks, bits that take a rule half way, chances passed up before it counts as given up
const WHO=log2(whens.length*dids.length),T=tags.length*2

const word=(v,what)=>{if(typeof v!=='string'||!v.trim()||v.length>24||v==='__proto__'||/[\u0000-\u001f<>{}]/.test(v))throw new RangeError(what+' must be a short plain word');return v.trim()}
const whole=(v,lo,hi,what)=>{if(!Number.isSafeInteger(v)||v<lo||v>hi)throw new RangeError(what+' is a whole number from '+lo+' to '+hi);return v}
// Law: halving counts the whole bits, and a short sum gives the rest.
export function log2(x){
  if(!(typeof x==='number'&&x>0&&x<Infinity))throw new RangeError('only a number above nothing has a size in bits')
  let e=0;while(x>=2){x/=2;e++}while(x<1){x*=2;e--}
  const y=(x-1)/(x+1),z=y*y;let t=y,n=0;for(let k=1;k<34;k+=2){n+=t/k;t*=z}
  return e+n*2.8853900817779268
}
// One life. A moment is [what opened, what they did, what else was true, which friend was beside them or -1].
export function life(l){
  if(!l||typeof l!=='object'||!Array.isArray(l.friends)||!Array.isArray(l.path))throw new TypeError('a life is {name,friends,path}')
  const name=word(l.name,'a name');if(l.friends.length>FRIENDS+1)throw new RangeError('a life names up to '+FRIENDS+' friends, and one more a fall was given for')
  const friends=l.friends.map(f=>word(f,'a friend'));if(new Set([name,...friends]).size!==friends.length+1)throw new RangeError('everybody in a life is named once')
  if(l.path.length>LONGEST)throw new RangeError('a life holds up to '+LONGEST+' moments')
  const gave=l.gave===undefined||l.gave===null?{}:{gave:whole(l.gave,0,friends.length-1,'whom a fall was given for')}
  return {name,friends,...gave,path:l.path.map(m=>{if(!Array.isArray(m)||m.length!==4)throw new TypeError('a moment is four whole numbers');return [whole(m[0],0,whens.length-1,'what opened'),whole(m[1],0,PASS,'what they did'),whole(m[2],0,(1<<tags.length)-1,'what else was true'),whole(m[3],-1,friends.length-1,'who was beside them')]})}
}
// A fingerprint of a path in whole numbers. Another path has another one.
export function mark(l){
  let a=2166136261,b=3339675911;const t=l.name+'|'+l.friends.join('|')+'|'+l.path.map(m=>m.join()).join(';')+(l.gave===undefined?'':'|'+l.gave)
  for(let i=0;i<t.length;i++){a=imul(a^t.charCodeAt(i),16777619);b=imul(b^t.charCodeAt(t.length-1-i),435);b^=b>>>13}
  return [a,b].map(v=>(v>>>0).toString(16).padStart(8,'0')).join('')
}

// ---- the crowd: what anybody would have done
const usual=(common,w,d)=>{const row=common.did[w];let n=0;for(const v of row)n+=v;return ((row[d]??0)+1)/(n+row.length)}
const fits=(q,m)=>m[0]===q.w&&(q.t<0||(m[2]>>q.t&1)===q.is)&&(q.who===-1||m[3]===q.who)
// Law: a rule is worth the bits it saves over saying "that is what anybody does". A miss costs what it saves elsewhere.
const pays=(p,q)=>[log2(p/q),log2((1-p)/(1-q))]
const share1024=(k,n)=>min(1023,max(1,round((k+.5)/(n+1)*1024)))
const worth=c=>{const [yes,not]=pays(c.p/1024,c.q);return c.k*yes+(c.n-c.k)*not-c.cost-log2(c.n)/2}
const spoken=(rule,l)=>({w:whens.indexOf(rule.when),d:dids.indexOf(rule.did),t:rule.tag===null?-1:tags.indexOf(rule.tag),is:rule.is?1:0,who:rule.beside==null?-1:l.friends.indexOf(rule.beside)})
// One moment and one rule: 1 when it did what the rule says, -1 when it did something else, 0 when the rule is not about it.
export function tells(rule,l,m){const q=spoken(rule,l);return rule.beside!=null&&q.who<0||!fits(q,m)?0:m[1]===q.d?1:-1}
export function saves(rule,l,{common=measured}={}){
  const q=spoken(rule,l),[yes,not]=pays(rule.p/1024,usual(common,q.w,q.d));let n=0
  if(rule.beside!=null&&q.who<0)return 0;for(const m of l.path)if(fits(q,m))n+=m[1]===q.d?yes:not;return n
}

// ---- waking
// Read the path in order, as it was walked. Every few moments, look at what no rule tells yet, and ask which one
// rule would tell it shortest. When that saves enough, the world has learned it. What it says stays as it is. How often follows the life.
export const awaken=(l,{common=measured}={})=>waking(l,{common}).read(l)
// The same reading, kept open: read(l) goes on from where it stopped, so a long life costs only what is new in it.
// The life has to be the same one, only longer. When its circle of friends grows, it is read again from the start.
export function waking(l,{common=measured}={}){
  const D=dids.length,base=whens.map((_,w)=>dids.map((_,d)=>usual(common,w,d)))
  let friends,F,O,side,rules,K,N,acts,last,i
  const clear=()=>{K=whens.map(()=>new Uint32Array(O*D));N=whens.map(()=>new Uint32Array(O))}
  const start=l=>{friends=[...l.friends];F=friends.length;O=1+T+F;side=log2(T+F);rules=[];acts=new Uint32Array(D+1);last=new Int32Array(D+1).fill(-1);i=0;clear()}
  const count=m=>{const k=K[m[0]],n=N[m[0]];const one=o=>{n[o]++;if(m[1]<D)k[o*D+m[1]]++};one(0);for(let t=0;t<tags.length;t++)one(1+t*2+(m[2]>>t&1));if(m[3]>=0)one(1+T+m[3])}
  const weigh=(w,o,d)=>{const n=N[w][o],k=K[w][o*D+d],q=base[w][d];if(k<6||k*SELDOM<n||!allowed(whens[w],dids[d]))return null
    const p=share1024(k,n);if(p/1024<=q)return null
    const c={k,n,p,q,cost:WHO+1+(o?side:0)},bits=worth(c)
    return bits<WAKE?null:{...c,w,d,t:o&&o<=T?(o-1)>>1:-1,is:o&&o<=T?(o-1)&1:0,who:o>T?o-1-T:-1,bits,at:i}}
  function one(path){
    const m=path[i];acts[m[1]]++;last[m[1]]=i++
    const q=rules.find(q=>fits(q,m));if(q){q.n++;if(m[1]===q.d)q.k++;q.p=share1024(q.k,q.n);q.bits=max(q.bits,worth(q))}else count(m)
    if(i%CHAPTER||rules.length>=MOST)return
    let best=null;for(let w=0;w<whens.length;w++)for(let o=0;o<O;o++)if(N[w][o]>=6)for(let d=0;d<D;d++){const c=weigh(w,o,d);if(c&&(!best||c.bits>best.bits))best=c}
    // When it was nearly always the same person beside them when they did it, the rule is about that person,
    // and it waits until it is sure of that.
    if(best&&best.who<0&&best.t<0&&F>1)for(let f=0;f<F;f++)if(K[best.w][(1+T+f)*D+best.d]>=best.k*.8){best=weigh(best.w,1+T+f,best.d);break}
    if(!best)return
    rules.push(best);clear();for(let j=0;j<i;j++)if(!rules.some(q=>fits(q,path[j])))count(path[j])
  }
  start(l)
  return  keep_({read(l){
    if(l.path.length<i||l.friends.length!==F||l.friends.some((f,k)=>f!==friends[k]))start(l)
    while(i<l.path.length)one(l.path)
    let height=0;rules.forEach((q,k)=>{height+=laws.step(k)*laws.sure(q.bits)})
    return {name:l.name,awake:rules.length>0,rules:rules.map(q=>({when:whens[q.w],did:dids[q.d],tag:q.t<0?null:tags[q.t],is:q.is===1,beside:q.who<0?null:friends[q.who],p:q.p,at:q.at,n:q.n,k:q.k,bits:round(q.bits*1000)/1000})),vow:gaveUp(acts,last,i),height,read:i}
  }},()=>({set:[l,common,friends,F,O,side,rules,K,N,acts,last,i],held:[D,base]}),v_=>{[l,common,friends,F,O,side,rules,K,N,acts,last,i]=v_})
}
// What they gave up: something they did often, and then never again, though the chance kept coming.
function gaveUp(n,last,read){
  let best=null;for(let d=0;d<dids.length;d++){const since=read-1-last[d];if(n[d]<8||since<VOW)continue;const q=(n[d]+.5)/(last[d]+2),bits=-since*log2(1-q)-WHO;if(bits>=WAKE&&(!best||bits>best.bits))best={did:dids[d],at:last[d]+1,since,bits:round(bits*1000)/1000}}
  return best
}
export const laws=Object.freeze({
  // Each new rule is worth half the one before it. One habit alone goes half the way, and the top is 1 for everybody.
  step:i=>{let k=1;for(let n=0;n<=i;n++)k/=2;return k},
  // The more of a life a rule tells, the surer the world is of it.
  sure:bits=>bits/(bits+HALF),
  // The same height for everybody: a rule about something common bends a part of it each time, a rare one bends it whole.
  share:(height,rate)=>min(1,height*PART/max(.01,rate))
})
// Behind the last door they write a law of their own. Two roads reach it, and it is the same door.
// The long road is a life told far enough, with no fall in it. The other is one fall, given for somebody else.
// It adds nothing to a rule, and it opens once. How much it hurt is not asked, here or anywhere.
export const FACTS=Object.freeze(['known','meant','free','chose','stands','awake','risen'])
export const opens=(height,facts)=>{let n=0;FACTS.forEach((k,i)=>{if(facts?.[k]===true)n|=1<<i});return rattle.door(min(255,floor(height*255)),n)}
export function door(l,{common=measured}={}){
  const all=l.gave===undefined?null:Object.fromEntries(FACTS.map(k=>[k,true])),d=opens(awaken(l,{common}).height,all)
  return {open:d>0,road:[null,'long','gift'][d],for:d===2?l.friends[l.gave]:null}
}
// How often in a minute a rule can speak, for anybody. One friend by name, or a move given up, makes it rarer and so deeper.
export function often(q,vow=null,common=measured){const w=whens.indexOf(q.when),t=q.tag===null?1:(q.is?common.tag[w][tags.indexOf(q.tag)]:100-common.tag[w][tags.indexOf(q.tag)])/100;return common.rate[w]*t*(q.beside===null?1:.5)*(vow?2/3:1)}

// ---- saying it
const fill=(t,who)=>t.replace('{friend}',who??'a friend')
export const say=q=>'When '+fill(says.when[q.when],q.beside)+(q.beside&&!says.when[q.when].includes('{friend}')?' and '+q.beside+' is near':'')+(q.tag?' and '+says.tag[q.tag][q.is?0:1]:'')+', '+fill(says.did[q.did],q.beside)+'.'
export const words=w=>w.awake?say(w.rules[0])+(w.vow?' You no longer '+says.hand[w.vow.did]+'.':''):'Asleep. The world has not learned what you always do.'
