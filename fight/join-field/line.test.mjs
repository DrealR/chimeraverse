import test from 'node:test'
import assert from 'node:assert/strict'
import {makePeer, STANDS} from '../one-world/law.mjs'
import {toy} from '../one-world/rig.mjs'

test('a field opens at its own count, a cut hands back at 60 missed steps and replays every missing press once',()=>{
  let t=1, broken=false, copies=0
  const a='north01', b='south02', words=[], steps=[], turns=[]
  const make=(id,other)=>{
    const w=toy(), peer=makePeer({id,birth:'test',bodies:8,world:w,send:m=>{
      if (m.k==='copy') copies++
      if(!broken) words.push([other,m])
    }, silent:65000, live:true, far:1050, goneAfter:61000})
    const turn=()=>{
      const slot=peer.seats()[0], u=[]
      u[slot]={guard:true}
      peer.tick(t,u)
      let s
      while ((s=peer.take())){
        if(id===a && s.line.length===2) turns.push(!!s.hands[1])
        if(id===b) steps.push(s.n)
        w.live(s);peer.lived()
      }
      peer.flush(t)
    }
    return {peer,turn,w}
  }
  const x=make(a,()=>y), y=make(b,()=>x)
  const relay=()=>{for(const [other,m] of words.splice(0))other().peer.hear(m,t)}
  x.peer.share([0],t,a,500)
  assert.equal(x.peer.n(),500)
  y.peer.look(t); relay();relay()
  y.peer.join(y.peer.offers()[0].w,t);relay()
  function run(n){while(n--){t+=1000/120;x.turn();relay();y.turn();relay()}}
  run(10)
  assert.ok(turns.at(-1))
  broken=true;run(1) // the press already queued before the cut
  run(STANDS);assert.ok(turns.at(-1));run(1);assert.equal(turns.at(-1),false)
  run(600-STANDS-2)
  broken=false;run(180)
  assert.equal(copies,1)
  assert.ok(turns.at(-1))
  assert.equal(x.peer.n(),y.peer.n())
  assert.ok(steps.every((n,i)=>i===0||n===steps[i-1]+1))
  assert.equal(x.w.sum(),y.w.sum())
})

test('after 55 seconds out of reach an old hand gets one fresh arrival and no second keeper',()=>{
  const a='keeper01', b='visitor1'
  let t=0,cut=false,copies=0
  const mail=[]
  function open(id,to){
    const w=toy()
    const peer=makePeer({id,birth:'same1',bodies:8,world:w,send(m){
      if(m.k==='copy')copies++
      if(!cut)mail.push([to,m])
    },silent:61000,goneAfter:61000,live:true,far:1050})
    return {w,peer,turn(){
      const u=[]
      u[peer.seats()[0]]={guard:true}
      peer.tick(t,u)
      for(let s;(s=peer.take());){w.live(s);peer.lived()}
      peer.flush(t)
    }}
  }
  const x=open(a,()=>y),y=open(b,()=>x)
  function post(){for(const [to,m] of mail.splice(0))to().peer.hear(m,t)}
  function run(n){while(n--){t+=1000/120;x.turn();post();y.turn();post()}}
  x.peer.share([0],t)
  y.peer.look(t);post();post()
  y.peer.join(y.peer.offers()[0].w,t);post()
  run(30)
  assert.equal(y.peer.seats()[0],1)
  cut=true
  run(55*120)
  assert.equal(y.peer.state(),'in')
  assert.equal(x.peer.line()[1][0],b)
  cut=false
  run(50)
  assert.equal(copies,2)
  assert.equal(x.peer.n(),y.peer.n())
  assert.equal(y.peer.seats()[0],1)
  assert.equal(x.w.sum(),y.w.sum())
})

test('a field spectator hears the count without sending pretend presses or claiming a shut field',async()=>{
  await import('../first.mjs')
  const {openField}=await import('./play.mjs')
  let n=0, letters=0
  const boxes=[], read=[], notices=[]
  const add=(who,owner=false)=>openField({owner,id:who,now:()=>n/120*1000,say:k=>notices.push(k),
    way:{on(f){read[+!owner]=f},close(){read[+!owner]=null},send(m){
      if(m.k==='press')letters++
      boxes.push([+owner,m])
    }}})
  const a=add('keeper1',true),b=add('visitor1')
  function deliver(){for(const [i,m] of boxes.splice(0))read[i]?.(m)}
  function turn(){n++;a.tick();a.flush();deliver();b.tick();b.flush();deliver()}
  for(let j=0;j<15;j++)turn()
  assert.ok(b.ready)
  assert.equal(b.field.n,a.field.n)
  assert.equal(letters,0)
  assert.ok(b.take(8))
  for(let j=0;j<5;j++)turn()
  assert.equal(b.seat,8)
  assert.ok(letters>0)
  a.close();deliver()
  b.tick()
  assert.ok(!b.ready)
  assert.ok(notices.includes('closed'))
  b.close()
})

test('a field lets a long arrival finish, but still asks again for one that never came',()=>{
  const letters=[]
  const p=makePeer({id:'visitor1',birth:'match',bodies:8,live:true,send:m=>letters.push(m),world:toy()})
  p.look(0)
  p.hear({k:'here',w:'wkeeper1',id:'keeper1',r:1,n:5000,b:1,birth:'match',line:[['keeper1',0]]},5)
  assert.equal(p.join('wkeeper1',10),true)
  const asked=()=>letters.filter(m=>m.k==='ask').length
  assert.equal(asked(),1)
  for(let n=20;n<=1800;n+=10)p.tick(n,[])
  assert.equal(asked(),1)
  p.tick(2200,[])
  assert.equal(asked(),2)
})

test('a hidden keeper only has a first-picture rest for an empty watch, bounded even without a reply',async()=>{
  await import('../first.mjs')
  const {openField,birth}=await import('./play.mjs')
  function meet(){
    let t=0,hear
    const id='keeper1', w='w'+id
    const p=openField({id,owner:true,now:()=>t,way:{on:f=>{hear=f},send(){},close(){}}})
    function knock(who){
      hear({id:who,k:'ask',birth:birth(),w})
      p.flush()
    }
    function seen(who){hear({id:who,k:'alive',n:p.field.n,w})}
    return {p,knock,seen,set:n=>{t=n}}
  }
  {
    const {p,knock,set}=meet()
    knock('visitor1')
    assert.ok(p.welcoming)
    set(1500)
    assert.ok(!p.welcoming)
    p.tick()
    assert.equal(p.field.n,1)
    p.close()
  }
  {
    const {p,knock,set,seen}=meet()
    knock('visitor1')
    seen('visitor2')
    assert.ok(p.welcoming)
    seen('visitor1')
    assert.ok(!p.welcoming)
    p.tick()
    set(90)
    knock('visitor2')
    assert.ok(!p.welcoming)
    p.close()
  }
  {
    const {p,knock}=meet()
    p.take(3)
    p.tick()
    knock('visitor1')
    assert.ok(!p.welcoming)
    p.close()
  }
})

test('a lone watcher can frame the first picture briefly only after the guest has caught up',async()=>{
  await import('../first.mjs')
  const {openField}=await import('./play.mjs')
  const mail=[], methods=[]
  let now=0
  const make=(id,owner=false)=>openField({id,now:()=>now,owner,way:{
    on:f=>{methods[Number(!owner)]=f},send:m=>mail.push([Number(owner),m]),close(){}}})
  const deliver=()=>{while(mail.length){const [to,m]=mail.shift();methods[to](m)}}
  const a=make('host101',true),b=make('guest22')
  deliver();a.flush();deliver()
  assert.ok(b.ready)
  for(let i=0;i<16;i++){
    now+=10;a.tick();a.flush();deliver();b.tick();b.flush();deliver()
    assert.equal(a.framing,false,'while loading, both clocks can move freely')
  }
  assert.equal(b.field.n,16)
  b.frame()
  assert.ok(!b.framed)
  deliver()
  assert.ok(a.framing)
  assert.ok(b.framed)
  assert.equal(b.field.n,a.field.n)
  now+=120
  assert.ok(!a.framing,'a lost reply cannot keep a picture still')
  b.frame();deliver()
  assert.ok(!a.framing,'a second hello does not stop the clock')
  a.take(3)
  a.tick();a.flush();deliver()
  assert.ok(a.seat===3)
  b.seen();deliver()
  assert.ok(!a.framing)
  b.close();a.close()
})

test('the picture waits for the actual count in the room even after a slow first reply',async()=>{
  await import('../first.mjs')
  const {openField}=await import('./play.mjs')
  const mail=[], listen=[]
  let t=0
  const add=(id,owner=false)=>openField({id,owner,now:()=>t,way:{
    on:f=>listen[Number(!owner)]=f,send:m=>mail.push([+owner,m]),close(){}}})
  const deliver=()=>{while(mail.length){const [to,m]=mail.shift();listen[to](m)}}
  const a=add('keeper0',true),b=add('visitor0')
  deliver();a.flush();deliver()
  t=400
  b.frame()
  a.tick();a.flush()
  t=680
  assert.ok(!b.framed)
  deliver()
  assert.ok(!b.framed)
  b.tick()
  assert.ok(b.framed)
  b.close();a.close()
})

test('a keeper that answers hello but never sends the fight cannot strand a visitor at the entrance',async()=>{
  await import('../first.mjs')
  const {openField,birth}=await import('./play.mjs')
  let hear,now=0,closed=0
  const sent=[],notices=[]
  const a=openField({id:'visitor1',now:()=>now,way:{on:f=>{hear=f},send:m=>sent.push(m),close(){closed++}},
    say:k=>notices.push(k)})
  const here={k:'here',id:'keeper1',w:'wkeeper1',n:4800,r:1,b:4800,line:[['keeper1',0]],birth:birth()}
  hear(here)
  assert.equal(a.peer.state(),'ask')
  for(now=100;now<=8200;now+=100){
    if(now%500===0)hear(here)
    a.tick()
  }
  assert.equal(a.ready,false)
  assert.ok(sent.filter(m=>m.k==='ask').length>=2,'retry a lost arrival')
  assert.equal(closed,1)
  assert.ok(notices.includes('nobody'))
  assert.equal(a.field,null)
  assert.ok(!a.take(2))
  a.close()
  assert.equal(closed,1)
})
