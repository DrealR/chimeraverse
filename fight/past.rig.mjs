// The real fight, without a page: the same arena, minds, paths and laws the page puts together, and two hands that never tire.
import {arena} from './arena.mjs'
import {mind} from './minds.mjs'
import {room} from './room.mjs'
import {paths} from './paths.mjs'
import {told} from './kept.mjs'
export const seeds=[7,11,23,42]
// solo: your hands are off and a trained mind flies for you.
export function fight({seed=7,solo=false,training=false,city='four',laws}={}){
  const wit=mind('hero',{side:0,seed:seed+52}),foe=room('wizard',{side:1,seed:seed+52})
  const a=arena(training?{seed,whole:true,might:true,grabs:true,dives:true,city,fighters:training}:{seed,minds:[wit,foe],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,things:true,city})
  const P=paths({cities:[a]});if(!solo&&!training)a.s.minds[0]=false;if(!solo)P.sit(0,0)
  return {a,s:a.s,P,wit,foe,step:u=>P.step(0,u),roots:()=>[P],now:()=>a.s.tick}
}
// Hands that use everything there is, a little at a time, and always the same way for the same step.
const POWERS=['beam','well','hurl','step',null,'beam'],STROKES=[[[0,0,0],[1,0,.12]],[[1,0,0],[0,0,.12]],[[0,1,0],[0,0,.12]],[[0,0,0],[0,1,.12]],[[0,0,0],[0,0,.3],[1,0,.42]]]
export function hands(t,n=2){
  const k=t/120,out=Array.from({length:n},()=>null),near=Math.sin(k*.7)
  out[0]={move:[Math.sin(k*.9)*.5,near>.8?1:near<-.8?-1:0,Math.cos(k*.4)>0?1:-.4],boost:t%900>700,guard:t%610>540,gather:t%1300>1150,bear:t%1700>1500,
    stroke:t%43===0?STROKES[(t/43|0)%STROKES.length]:null,power:t%340===200?POWERS[(t/340|0)%POWERS.length]:null,grab:t%520>430?true:t%520>400?false:null,throw:t%520===500?true:null,lean:t%240<120?1:null}
  return out
}
// Every number in a fight, with the way to it, so two fights can be laid side by side. A long list is one number: its fingerprint.
export function numbers(roots,{skip}={}){
  const out=[],seen=new Map(),todo=roots.map((r,i)=>[r,'#'+i]).reverse()
  while(todo.length){
    const [v,way]=todo.pop();if(v===null||typeof v!=='object'&&typeof v!=='function'){out.push([way,v]);continue}
    if(skip?.has(v))continue;if(seen.has(v)){out.push([way,'@'+seen.get(v)]);continue}seen.set(v,seen.size)
    const kids=[],h=told(v);h?.forEach((t,k)=>{t.set.forEach((x,i)=>kids.push([x,`${way}~${k}s${i}`]));t.held.forEach((x,i)=>kids.push([x,`${way}~${k}h${i}`]))})
    if(typeof v==='function'){if(!h)out.push([way,'a rule'])}
    else if(ArrayBuffer.isView(v)){let n=2166136261;const b=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);for(let i=0;i<b.length;i++)n=Math.imul(n^b[i],16777619);out.push([way,n>>>0])}
    else if(v instanceof Map){let i=0;for(const [a,b] of v){kids.push([a,`${way}<${i}`],[b,`${way}>${i}`]);i++}out.push([way,v.size])}
    else if(v instanceof Set){let i=0;for(const a of v)kids.push([a,`${way}<${i++}`]);out.push([way,v.size])}
    else for(const k of Object.keys(v)){if(h&&!('value' in Object.getOwnPropertyDescriptor(v,k)))continue;kids.push([v[k],way+'.'+k])}
    for(let i=kids.length-1;i>=0;i--)todo.push(kids[i])
  }
  return out
}
// The first places where two fights are not the same, in plain sight. None is what we want.
export function apart(a,b,most=6){const out=[];if(a.length!==b.length)out.push(`${a.length} numbers against ${b.length}`);for(let i=0;i<Math.min(a.length,b.length)&&out.length<most;i++)if(a[i][0]!==b[i][0]||!Object.is(a[i][1],b[i][1]))out.push(`${a[i][0]}=${String(a[i][1])} against ${b[i][0]}=${String(b[i][1])}`);return out}
