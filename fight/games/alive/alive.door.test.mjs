// alive@1 through the game's own door: the real page (a fake screen), the switches of games/page.mjs:111, a round of the circuit as the stream plays
// it. Somebody falls into the sea in a real match, and their own line stands beside them. With ?alive=0 nothing is there and the match has the same digits.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../../fakepage.mjs'
import {LINES} from './voices.mjs'
import {OLD,SHOW,SILENCE,lasts} from './law.mjs'

// Round, seat and second of a fall, counted with the match itself. If the law of the match changes, the fall moves: count again and write it here.
const [ROUND,SEAT,AT]=(process.env.ALIVE_WHERE??'1,29,16.089155612454558').split(',').map(Number),line=LINES.find(l=>l.seat===SEAT)
const before=1.2,seconds=before+OLD+SHOW+.8 // from a little before the fall until the line is over
let digits=null

async function watch(search,tag){
  const page=openPage({search:'?open&field&watch&circuit'+search,audio:false}),store=new Map([['chimera.harbor.return.1',JSON.stringify({seed:ROUND,round:ROUND,at:Date.now()})]])
  const old=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage'),doc=globalThis.document
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}})
  try{
    await import('../../play.mjs?'+tag)
    const t=globalThis.chimera.thirty,out=[];for(let k=0;k<400&&!t.match;k++)page.turn()
    const g=t.match;assert.ok(g,'the round is there');assert.equal(t.round,ROUND);assert.equal(g.seed,ROUND);assert.equal(g.many,30);assert.equal(t.seat,-1)
    while(g.s.time<AT-before-1/240)t.run(Math.min(1,AT-before-g.s.time))
    assert.ok(!g.result&&!g.s.f[SEAT].out,'still in it');t.to(SEAT)
    for(let k=0;k<seconds*60;k++){
      page.turn();const el=page.get('stage').kids.find(e=>e.id==='feat-line'),said=doc.getElementById('voice-said')??page.get('stage').kids.find(e=>e.id==='voice-said')
      out.push({t:g.s.time,follow:t.follow,shown:+(el?.style.opacity??0),voice:el?.className==='voice',words:el?.kids.map(e=>e.textContent)??[],heard:said?.textContent??''})
    }
    return {out,g,print:g.s.tick+' '+g.a.print()}
  }finally{if(old)Object.defineProperty(globalThis,'sessionStorage',old);else delete globalThis.sessionStorage;page.close()}
}

test('on the real page somebody falls into the sea, and their own line stands beside them, once',async()=>{
  const {out,g,print}=await watch('','alive');digits=print
  assert.ok(line,'one of the five');assert.equal(g.feat.voice?.fault,null,'nothing went wrong unseen')
  const up=out.filter(f=>f.voice&&f.shown>0);assert.ok(up.length>60,'pictures with the line: '+up.length)
  for(const f of up){assert.equal(f.words.join(' '),line.say);assert.equal(f.heard,line.name+': '+line.say)}
  assert.ok(up.some(f=>f.shown===1),'and it is there in full');assert.ok(up[0].t>=AT&&up[0].t<=AT+OLD+.2,'after the fall: '+up[0].t);assert.ok(up.at(-1).t-up[0].t<=lasts(line.say)+.05)
  assert.ok(out.at(-1).shown===0&&out.at(-1).heard==='','then it is gone')
  // Nothing of the same kind stands on this glass while it is there or right after it.
  assert.ok(!out.some(f=>f.t>=up[0].t&&f.t<up[0].t+SHOW+SILENCE&&f.shown>0&&!f.voice))
  console.log('# '+line.id+' round '+ROUND+' at '+up[0].t.toFixed(2)+' s, '+up.length+' pictures, digits '+print)
})

test('?alive=0: no voice, not a word, and the same match to the last digit',async()=>{
  const {out,g,print}=await watch('&alive=0','silent')
  assert.ok(g.feat,'the flight line of today is still there');assert.equal(g.feat.voice,null);assert.ok(!out.some(f=>f.voice||f.heard))
  console.log('# silent, digits '+print);if(digits)assert.equal(print,digits)
})
