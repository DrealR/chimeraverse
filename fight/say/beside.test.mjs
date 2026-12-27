// A page without work.json misses Wick at the starting spot. Give the
// street the same local list. Walk to the listener with ordinary controls.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {visit} from '../twohands.mjs'
import {AT} from '../padmap.mjs'
import {gap} from './paths.mjs'

const jobs=JSON.parse(readFileSync(new URL('../work.json',import.meta.url)))
const find=(e,where)=>where(e)?e:(e.kids??[]).map(n=>find(n,where)).find(Boolean)
const press=b=>b.dispatchEvent(new Event('click'))
test('the first neighbour and my own words share one street',async t=>visit('?open',async p=>{
  const {g}=p,F=g.folks,s=g.arena.s,doc=document,get=id=>doc.getElementById(id)
  F.build(jobs)
  p.hold(60)
  const people=F.life.S,privateLine=()=>people.chats[g.me]
  const say=text=>{get('line').value=text;get('talk').dispatchEvent(new Event('submit',{cancelable:true}));p.hold(3)}
  const beside=()=>F.life.ask.near(g.me)
  const byWick=()=>{const c=beside();return !!c&&F.life.ask.name(c)==='Wick'}
  assert.ok(byWick())
  const oro=s.f.find(f=>f.name==='Oro')
  const metres=()=>gap(s.f[g.me].x,oro.x)
  function approach(){
    // Oro walks during loading and while I open the line. Leave him
    // room to take another step. The last step gives the keys the line.
    if(metres()>30){
      for(let i=0;i<120&&metres()>29;i++)p.hold(1,['stick'])
      p.key('KeyW')
    }
    assert.ok(metres()<=30,'walk within 30 m of Oro')
  }
  // The stand-in only parses ids and data attributes. Supply the stock
  // placeholder and the focus change made by the browser's input.
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  const line=get('line'),usual=line.placeholder=html.match(/<input id="line"[^>]*placeholder="([^"]+)"/)[1]
  line.focus=()=>{doc.activeElement=line}
  line.blur=()=>{if(doc.activeElement===line)doc.activeElement=doc.body}
  const talking=()=>doc.body.classList.contains('talk')
  const face=()=>get('chat').classList.contains('asks')
  const look=()=>{
    assert.ok(talking()&&!face()&&!privateLine(),'the ordinary line must be visible')
    assert.equal(get('line').placeholder,usual)
    assert.equal(doc.body.classList.contains('asking'),false)
  }
  const close=()=>{say('');p.hold(29)}
  await t.test('a tap from the local conversation opens Word help with my draft still mine',()=>{
    approach()
    p.key('KeyT')
    assert.ok(privateLine()&&face())
    say('who is here')
    assert.match(people.said.at(-1).text,/of us are out here/)
    const help=find(get('talk'),b=>b.tag==='button'&&b.textContent==='Word help')
    assert.ok(help,'a way out beside Say anything')
    assert.equal(help.type,'button')
    get('line').value='save this for Wick'
    press(help)
    look()
    assert.equal(get('line').value,'save this for Wick')
    assert.match(get('log').lastChild.textContent,/Make your own/)
    assert.equal(s.say?.paid??0,0)
    assert.ok(metres()<=30,'Oro is close enough for the lesson')
    say('velora')
    assert.match(get('log').lastChild.textContent,/Oro.*velora/)
    say('it means seed grow')
    assert.match(get('log').lastChild.textContent,/Oro.*remember.*seed grow/)
    assert.doesNotMatch(globalThis.localStorage.getItem('chimera.said')??'',/velora|save this/)
  })
  close()
  await t.test('my words after the first thread opens its page, even when T found Wick',()=>{
    g.send('thread call')
    p.hold(14)
    const price=s.say.paid
    assert.equal(s.say.voices[g.me].last.key,'thread call')
    p.key('KeyT')
    assert.ok(privateLine()&&face())
    say('my words')
    look()
    assert.match(get('log').lastChild.textContent,/My words.*thread call/i)
    assert.equal(s.say.paid,price)
    assert.doesNotMatch(globalThis.localStorage.getItem('chimera.said')??'',/my words/i)
  })
  close()
  await t.test('a typed /say from a conversation goes to the game and reconnects the next reply',()=>{
    p.key('KeyT')
    assert.ok(privateLine()&&face())
    p.hold(30)
    say('/say')
    look()
    assert.match(get('log').lastChild.textContent,/Make your own/)
    const paid=s.say?.paid??0
    say('water split')
    assert.equal(s.say.voices[g.me].last.key,'water split')
    assert.ok(s.say.paid>paid)
    assert.doesNotMatch(globalThis.localStorage.getItem('chimera.said')??'',/water split/)
  })
  close()
  await t.test('a little breath prefixed with /say leaves me free to answer Oro, including no',()=>{
    approach()
    p.key('KeyT')
    assert.ok(privateLine()&&face())
    assert.ok(metres()<=30,'Oro is close enough to ask about sorami')
    say('/say sorami')
    look()
    assert.match(get('log').lastChild.textContent,/Oro.*sorami/)
    const paid=s.say.paid
    say('no')
    assert.equal(s.say.paid,paid)
    assert.ok(!s.say.air.some(q=>q.by===g.me))
    assert.doesNotMatch(globalThis.localStorage.getItem('chimera.said')??'',/sorami/)
  })
  close()
  await t.test('Touchpad keeps the three choices. Options then Chat reaches my own words beside Wick',()=>{
    const tap=k=>{p.hold(4,[k]);p.hold(6)}
    // The walk can put another neighbour closer than Wick.
    for(let i=0;i<28&&!byWick();i++)p.key('KeyS')
    assert.ok(byWick(),'back beside Wick')
    tap(AT.touch)
    assert.ok(privateLine()&&!talking())
    assert.equal(F.life.ask.picks(g.me).length,3)
    tap(AT.circle)
    assert.ok(!privateLine())
    p.hold(30)
    const wind=get('tries').children[0]
    wind.getBoundingClientRect=()=>({height:44})
    wind.focus=()=>{doc.activeElement=wind}
    const paid=s.say?.paid??0
    tap(AT.options)
    const chat=find(get('stage'),b=>b.dataset?.item==='chat')
    assert.ok(chat)
    chat.onclick()
    look()
    assert.ok(doc.activeElement===wind,'Wind push has focus')
    assert.equal(s.say?.paid??0,paid)
    press(wind);p.hold(3)
    assert.equal(s.say.voices[g.me].last.key,'wind push')
    assert.ok(s.say.paid>paid)
  })
  await t.test('the Cross that chooses Chat cannot also buy a word, even while held',()=>{
    const tap=k=>{p.hold(4,[k]);p.hold(6)}
    tap(AT.circle)
    p.hold(36)
    tap(AT.touch)
    assert.ok(privateLine())
    tap(AT.options)
    const menu=find(get('stage'),b=>b.id==='padmenu'),chat=get('chat'),wind=get('tries').children[0]
    assert.ok(menu&&!menu.hidden)
    const old=globalThis.getComputedStyle
    function place(root,buttons){
      root.querySelectorAll=()=>buttons
      root.contains=b=>buttons.includes(b)
      for(const [i,b] of buttons.entries()){
        b.isConnected=true
        b.getBoundingClientRect=()=>({left:8,right:180,top:12+i*50,bottom:56+i*50,width:172,height:44})
        b.focus=()=>{doc.activeElement=b}
        b.click=()=>b.onclick?b.onclick():press(b)
      }
    }
    try{
      globalThis.getComputedStyle=()=>({visibility:'visible',display:'block',opacity:'1'})
      const items=menu.lastChild.className==='list'?menu.lastChild:menu.children.findLast(b=>b.className==='list')
      const rows=items.children
      place(menu,rows)
      place(chat,[wind])
      rows[0].focus()
      const price=s.say.paid
      for(let i=0;i<rows.length&&doc.activeElement.dataset?.item!=='chat';i++)tap(AT.down)
      assert.equal(doc.activeElement.dataset?.item,'chat')
      p.hold(40,[AT.cross]);p.hold(5)
      look()
      assert.equal(s.say.paid,price)
      assert.ok(doc.activeElement===wind)
      tap(AT.cross)
      assert.ok(s.say.paid>price)
    }finally{
      if(old)globalThis.getComputedStyle=old
      else delete globalThis.getComputedStyle
    }
  })
},{at:[0,-1],pages:true,wait:12}))

// A gust and its recoil change the distance to the next listener.
// Keep the doorstep trial on a fresh street, away from the lesson.
test('the line names who hears my wish and passes only the whole saying to the air',()=>visit('?open',p=>{
  const {g}=p,s=g.arena.s,get=id=>document.getElementById(id)
  g.folks.build(jobs)
  p.hold(60)
  const line=get('line'),usual=line.placeholder='Speak here'
  const privateLine=()=>g.folks.life.S.chats[g.me],face=()=>get('chat').classList.contains('asks')
  const say=text=>{line.value=text;get('talk').dispatchEvent(new Event('submit',{cancelable:true}));p.hold(3)}
  const look=()=>{
    assert.ok(document.body.classList.contains('talk')&&!face()&&!privateLine())
    assert.equal(line.placeholder,usual)
    assert.equal(document.body.classList.contains('asking'),false)
  }
  p.key('KeyT')
  assert.ok(privateLine()&&face())
  assert.match(line.placeholder,/Wick/)
  const paid=s.say?.paid??0
  say('can you make wind push brighter')
  assert.equal(s.say?.paid??0,paid)
  assert.ok(privateLine()&&face())
  say('wind push')
  look()
  assert.equal(s.say.voices[g.me].last.key,'wind push')
  assert.ok(s.say.paid>paid)
  assert.doesNotMatch(globalThis.localStorage.getItem('chimera.said')??'',/"words":"wind push"/)
  assert.match(globalThis.localStorage.getItem('chimera.said')??'',/can you make wind push brighter/)
},{at:[0,-1],pages:true,wait:12}))
