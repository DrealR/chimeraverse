import {test} from 'node:test'
import assert from 'node:assert/strict'
import {interchange,readTicket,reserve} from './interchange.mjs'
import {pageCheck} from './book.mjs'

test('a reserved tournament seat or an occupied workbench always wins over the train',()=>{
  for(const seat of [-1,0,19,29])for(const queued of [false,true])for(const busy of [false,true]){
    assert.equal(reserve({seat,queued},busy),seat<0&&!queued&&!busy)
  }
  assert.equal(reserve(null,false),false)
})
test('the platform offers the last home for this sky without changing the pilot save',()=>{
  const pilot={born:1,day:2},world=JSON.stringify({sky:98,now:{stats:{day:{number:3}}}})
  const data=JSON.stringify({pilot,world,check:pageCheck([98,pilot,world])})
  const storage=()=>({getItem:key=>key==='chimera.two-homes.2.98'?data:null})
  assert.deepEqual(readTicket(98,storage),{side:1,day:3})
  assert.equal(readTicket(2,storage),null)
  for(const raw of ['','{}',data.replace('"born":1','"born":0'),data+'x','x'.repeat(700001)]){
    assert.equal(readTicket(98,()=>({getItem:()=>raw})),null)
  }
  assert.equal(readTicket(98,()=>{throw Error('private window')}),null)
})
// Model the focus of one dialog. Check the second click as well as opening.
test('visiting from Places cannot pick a side or take over an active player',()=>{
  const buttons=new Map(),flights=[]
  let focus,closed=0,openings=0,inside=false
  const add=(parent,name,cls,text)=>({setAttribute(){},append(){},focus(){focus=text}})
  const button=(parent,text,fn)=>{const b={click:fn,focus(){focus=text}};buttons.set(text,b);return b}
  const top={querySelector:()=>({})},sight={},floor={},dlg={open:false},a={seat:-1,queued:false}
  const go=opts=>{flights.push(opts);return true}
  const gate=interchange({go,doc:{},add,button,dlg,top,sight,floor,arena:()=>a,inside:()=>inside,seed:()=>401,
    open:()=>{dlg.open=true;openings++},leave:()=>{closed++;dlg.open=false}})
  gate.show()
  assert.equal(gate.up,false)
  dlg.open=true;inside=true
  gate.show()
  assert.equal(gate.up,false)
  inside=false;gate.show()
  assert.ok(gate.up&&top.inert&&sight.inert&&floor.inert)
  assert.equal(flights.length,0)
  assert.equal(focus,'Watch')
  buttons.get('← Train').click()
  assert.equal(gate.up||top.inert||sight.inert||floor.inert,false)
  assert.equal(focus,'Two Homes')
  for(const [i,name] of ['Watch','Spark City','Lantern Reach'].entries()){
    buttons.get('Two Homes').click()
    a.queued=true;buttons.get(name).click();a.queued=false
    assert.equal(flights.length,i)
    buttons.get(name).click();buttons.get(name).click()
    assert.equal(flights.length,i+1)
    const offer=flights[i]
    assert.deepEqual([offer.side,offer.watch,offer.overview,offer.stay],[i-1,i===0,i===0,true])
    assert.equal(closed,i+1);assert.equal(gate.up,false)
    offer.after()
    assert.equal(openings,i+1);assert.equal(focus,'Two Homes')
  }
})
