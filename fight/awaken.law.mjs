// The last step. Somebody whose last door is open writes one law of the world, in the same words their own rule is
// said in. Others play it. When enough of them keep it, it stays, and it is true for everybody.
//
//   let b=add(empty(),write(life,draft(life)))                       the writer's page goes in the book, on trial
//   const w=world({fighters,laws:onTrial(b)})                         people play in a world where it holds
//   b=play(b,0,{name:'Oro',felt:w.felt[0][1],keep:true})              they felt it, and say if it stays
//
// Law: a law says when, and what the world does. It has no room for a price, a prize or a number, so nobody can
// write one that pays for hurt. How deep it goes is the same sum for every law and every writer.
//
// The book is only ever added to. The host keeps it, and the host knows who somebody really is. This file does not.
//
// Rule: everything here. Mass: none.
import {whens,dids,tags,allowed,life,awaken,door,mark,say} from './awaken.mjs'
import * as rattle from './awaken-rattle/laws.mjs'
export const PAGES=2000,ATONCE=24 // laws in one book, laws in one world
const only=(v,keys,what)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype||Object.keys(v).sort().join()!==[...keys].sort().join())throw new TypeError(what+' says '+keys.join(', ')+' and nothing else');return v}
const text=q=>{ // the words of a law, checked against the words of the world
  only(q,['when','did','tag','is'],'a law')
  if(!whens.includes(q.when))throw new RangeError('nobody knows that moment');if(!dids.includes(q.did))throw new RangeError('the world cannot do that')
  if(!allowed(q.when,q.did))throw new RangeError('a friend’s fall never feeds a blow')
  if(q.tag!==null&&!tags.includes(q.tag))throw new RangeError('nobody can see that');if(typeof q.is!=='boolean'||q.tag===null&&q.is)throw new TypeError('is goes with a tag, yes or no')
  return {when:q.when,did:q.did,tag:q.tag,is:q.is}
}
const name=v=>life({name:v,friends:[],path:[]}).name
// A page as it is kept: the words, who wrote it, and the mark of the life it came out of.
export function card(c){
  only(c,['by','mark','when','did','tag','is'],'a page');if(typeof c.mark!=='string'||!/^[0-9a-f]{16}$/.test(c.mark))throw new RangeError('a page carries the mark of the life it came from')
  return Object.freeze({by:name(c.by),mark:c.mark,...text({when:c.when,did:c.did,tag:c.tag,is:c.is})})
}
// Where a writer starts: the rule they live by, said for everybody.
export function draft(l){const q=awaken(l).rules[0];return q?{when:q.when,did:q.did,tag:q.tag,is:q.is}:null}
export function write(l,q){
  const v=life(l);if(!awaken(v).awake)throw new RangeError('they are asleep: a law is written by somebody whose own rule has woken')
  if(!door(v).open)throw new RangeError('their last door is still shut');return card({by:v.name,mark:mark(v),...text(q)})
}
export const tell=c=>c.by+'’s law. '+say({...c,beside:null})

// ---- the book
export const empty=()=>({laws:[]})
const page=(b,i)=>{if(!Number.isInteger(i)||!b.laws[i])throw new RangeError('there is no such page');return b.laws[i]}
const turn=(b,i,p)=>({laws:b.laws.map((q,j)=>j===i?p:q)})
const same=(a,b)=>['when','did','tag','is'].every(k=>a[k]===b[k])
export function add(b,c){
  const law=card(c);if(b.laws.length>=PAGES)throw new RangeError('the book is full')
  for(const p of b.laws)if(p.state!=='taken'){if(p.state==='trial'&&p.law.by===law.by)throw new RangeError('they have a law on trial already');if(same(p.law,law))throw new RangeError('that law is already in the book')}
  return {laws:[...b.laws,{law,state:'trial',answers:[]}]}
}
// Somebody else played it. One voice each, the last thing they said. Once a law stays, it stays.
export function play(b,i,a){
  const p=page(b,i);only(a,['name','felt','keep'],'an answer');const who=name(a.name)
  if(p.state==='taken')throw new RangeError('that law was taken back');if(who===p.law.by)throw new RangeError('nobody answers for their own law')
  if(!Number.isSafeInteger(a.felt)||a.felt<1)throw new RangeError('they have not felt it yet');if(typeof a.keep!=='boolean')throw new TypeError('keep it, yes or no')
  if(p.state==='stays')return b
  const answers=[...p.answers.filter(q=>q.name!==who),{name:who,keep:a.keep}],n=answers.length,yes=answers.filter(q=>q.keep).length,k=Math.max(1,n/255)
  return turn(b,i,{...p,answers,state:rattle.stays(Math.floor(yes/k),Math.ceil(n/k))?'stays':'trial'})
}
// The writer takes it back while it is on trial. The page stays in the book, so anybody can read what was tried.
export function take(b,i,who){const p=page(b,i);if(p.law.by!==name(who))throw new RangeError('only their own law');if(p.state==='stays')throw new RangeError('it stays: it belongs to everybody now');return turn(b,i,{...p,state:'taken'})}
export const standing=b=>b.laws.filter(p=>p.state==='stays').map(p=>p.law)
export const onTrial=b=>b.laws.filter(p=>p.state==='trial').map(p=>p.law)
