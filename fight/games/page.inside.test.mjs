// You among the thirty, on the real page: as yourself, from the first second, with everything a hand can do while it flies.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
const {hypot}=Math
test('?open&games: you are one of them (ten here, so it runs quickly) from the first second, and a controller does all of it on the wing',async()=>{
  const page=openPage({search:'?open&games=5&many=10',audio:false}),axes=[0,0,0,0],on=new Set();let stamp=0
  const pad=()=>({connected:true,index:0,mapping:'standard',id:'DualSense Wireless Controller',timestamp:++stamp,axes:[...axes],buttons:Array.from({length:18},(_,i)=>({pressed:on.has(i),touched:on.has(i),value:on.has(i)?1:0}))})
  // The page names whose it is, and only then there is a gift of your own: as in index.html.
  const doc=globalThis.document;doc.documentElement??={dataset:{you:'reemy'},style:{setProperty(){}}};Object.defineProperty(doc,'head',{configurable:true,get:()=>new Error().stack.includes('/folk.mjs')?{append(){}}:undefined});doc.createTextNode??=data=>({data,get textContent(){return this.data}});const make=doc.createElement.bind(doc);doc.createElement=t=>{const e=make(t);e.querySelector??=()=>null;return e}
  globalThis.navigator.getGamepads=()=>[pad()]
  try{
    await import('../play.mjs');const c=globalThis.chimera,t=c.thirty,go=n=>{for(let i=0;i<n;i++)page.turn()}
    go(4);assert.ok(t.active);const g=t.match,i=g.own,f=g.s.f[i];assert.ok(i>=0);assert.equal(t.seat,i);assert.equal(t.follow,i);assert.equal(g.people.filter(p=>p.own).length,1);assert.ok(g.people[i].name.length>1)
    for(let k=0;k<400&&g.s.tick<60;k++)go(1);assert.ok(g.s.tick>=60,'it begins')
    // Nobody disturbs the reading: the others are far away, and you are over the houses.
    const apart=()=>{for(const o of g.s.f)if(o.i!==i)Object.assign(o,{x:[Math.cos(o.i)*170,20,Math.sin(o.i)*170],v:[0,0,0],act:null,charge:0});Object.assign(f,{down:0,wait:0});if(f.downed)f.downed.part=0} // whoever is knocked out wakes by the first press, and it is nothing else
    const fresh=()=>{apart();Object.assign(f,{x:[0,130,0],v:[0,0,0],down:0,pause:0,act:null,charge:3e7,step:null,handWait:0,guardWait:0});for(let k=0;k<f.armour.cells.length;k++)if(!f.armour.cells[k]&&k%2)f.armour.cells[k]=f.armour.cells[k]}
    // Two law steps to a picture, and a press is only in the first of them: the tape has every one.
    const said=(buttons,frames,pick)=>{fresh();axes[1]=-1;go(24);let got=false,least=1e9;for(const b of buttons)on.add(b);let row=g.tape.length;for(let k=0;k<frames;k++){if(k<2)apart();go(1);for(const [,seat,u] of g.tape.slice(row))if(seat===i&&u&&pick(u)){got=true;least=Math.min(least,hypot(...(u.move??[0,0,0])))}row=g.tape.length}for(const b of buttons)on.delete(b);go(8);axes[1]=0;go(4);return {got,least}}
    const wants={strike:[[2],6,u=>!!u.stroke],heavy:[[3],20,u=>!!u.stroke],guard:[[4],20,u=>u.guard],beam:[[5],30,u=>u.power==='beam'],hand:[[7],12,u=>u.grab||u.pull],gather:[[6],50,u=>u.gather],boost:[[10],20,u=>u.boost],dodge:[[1],8,u=>!!(u.dodge||u.boost||u.act)]}
    const none=[];for(const [name,[b,n,pick]] of Object.entries(wants)){assert.ok(!f.out);const r=said(b,n,pick);if(!r.got)none.push(name);else if(!(r.least>.3))none.push(name+' stands still')}
    assert.deepEqual(none,[],'what a hand cannot do in there')
    // L2 and R3: two more of you, beside you, while you fly. R3 alone never does that.
    const out=()=>g.s.twins[i].two.some(q=>q.stage>0);fresh();on.add(11);go(3);on.delete(11);go(20);assert.ok(!out(),'the lock is only the lock')
    // A valid lock persists. Start the gift and turn trials unlocked instead of
    // counting on this particular opponent to go out before the next press.
    assert.notEqual(t.stage.lock,null,'R3 locks even here')
    on.add(11);go(3);on.delete(11);go(3)
    assert.equal(t.stage.lock,null,'the paired R3 releases')
    assert.ok(!out(),'neither press makes twins')
    fresh();axes[1]=-1;go(20);const v=hypot(...f.v);on.add(6);go(4);on.add(11);go(4);on.delete(11);on.delete(6);go(40);assert.ok(out(),'two more of you');assert.ok(hypot(...f.v)>v*.6,`${v} m/s before, ${hypot(...f.v)} after`);axes[1]=0;go(4)
    // The camera is the one from the town: the right stick turns it, and forward is where it looks.
    fresh();axes[2]=1;go(50);axes[2]=0;go(4);fresh();const yaw=t.yaw;axes[1]=-1;go(30);const q=[...f.v];axes[1]=0;assert.ok((q[0]*Math.sin(yaw)-q[2]*Math.cos(yaw))/hypot(q[0],q[2])>.8,`looks to ${yaw.toFixed(2)}, flies ${q.map(Math.round)}`)
    // R3 locks on, and nothing else: whoever you are locked on stays the one you mean, wherever you turn. Once more lets go.
    assert.equal(t.stage.lock,null,'the gift never grabbed a lock')
    fresh();const had=out(),y=t.yaw,o=g.s.f.find(e=>e.i!==i&&!e.out),ahead=d=>[Math.sin(y)*d,130,-Math.cos(y)*d];Object.assign(o,{x:ahead(50),v:[0,0,0]});go(3);Object.assign(o,{x:ahead(50),v:[0,0,0]});on.add(11);go(3);on.delete(11);go(3);assert.equal(t.stage.lock,o.i,'locked on the one in front of you')
    axes[0]=1;go(20);axes[0]=0;assert.equal(t.stage.lock,o.i);assert.equal(g.hands[i].target,o.i,'and your hands mean them');assert.equal(out(),had,'nothing else came of it');on.add(11);go(3);on.delete(11);go(3);assert.equal(t.stage.lock,null,'once more lets go')
    // The menu holds the match still, and it goes on where it was.
    // The light page normally omits the controller HUD. Give the real
    // pause menu its mount for this interaction and dispatch Escape there.
    Object.defineProperty(doc,'head',{configurable:true,value:doc.createElement('head')})
    page.get('talk').after??=(...items)=>page.get('stage').append(...items)
    const at=g.s.tick;page.down('Escape','Escape');go(2);page.up('Escape','Escape');const held=g.s.tick;go(20);assert.ok(held-at<=12&&g.s.tick===held,`${at}, ${held}, ${g.s.tick}`);const menu=Array.from(page.get('stage').children).find(e=>e.id==='padmenu')
    assert.ok(menu&&!menu.hidden,'the menu is open')
    menu.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{key:'Escape',code:'Escape'}))
    assert.ok(menu.hidden,'Escape on the focused menu closes it')
    go(1);page.up('Escape','Escape');go(20);assert.ok(g.s.tick>held,'and goes on')
    // Everything you tried is in a list, and it is on the glass when you are out of it. The match goes on for the others.
    assert.ok(t.tries.all.length>=3,`${t.tries.all.length} tries`);assert.equal(t.words.listed,null);g.s.f[i].armour.cells.fill(0);for(let k=0;k<40&&!f.out;k++)go(1);assert.ok(f.out,'no coat left is out');go(2);assert.match(t.words.listed??'',/^What you tried\n.*tried.*landed/);assert.equal(t.seat,-1);assert.ok(!g.result)
    t.enter({watch:true});go(2);assert.equal(t.seat,-1,'who only wants to look is nobody');assert.equal(t.match.own,-1);t.leave();go(3);assert.ok(!t.active)
  }finally{page.close()}
})
