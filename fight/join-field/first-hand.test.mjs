// A player promised the next round can get a seat before the first picture.
// They must be able to let go, share, and watch the same moving fighters.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {makeGames} from '../games/page.mjs'
import {worlds} from '../voyage.mjs'
import {openField} from './play.mjs'
import {invitation,windows} from './invite.mjs'
import {beginnings} from './hands.mjs'

test('an immediate first hand can be given back, then shared with the whole original letter',async t=>{
 const screen=openPage({audio:false,byHand:true,search:'?open&field=30'})
 const nothing=()=>{},glass={mark:nothing}
 const a=makeGames({calm:true,phone:false,touch:false,route:worlds.slice(0,3),districts:[],
   own:()=>'Only here',plays:nothing,stand:nothing,start:nothing,release:nothing,town:{},
   hands:()=>({move:[.1,0,0]}),aspect:()=>1.6,view:()=>glass})
 let b
 t.after(()=>{b?.close();a.leave();screen.close()})
 a.enter({watch:false})
 assert.equal(a.seat,2)
 assert.equal(a.match.s.tick,1)
 assert.ok(!beginnings.has(a.match.step),'a promise must not be a step ahead of the letter')
 a.run(.1)
 a.rise()
 assert.equal(a.seat,-1)
 const {key}=invitation(await a.share())
 b=openField({id:'visitor1',way:windows(key),now:()=>performance.now()})
 const turn=()=>new Promise(r=>setImmediate(r))
 for(let i=0;i<45;i++){
   a.run(1/120)
   await turn()
   b.tick();b.flush()
   await turn()
   if(b.ready&&b.field.n===a.sharing.step)break
 }
 assert.ok(b.ready)
 assert.equal(a.sharedSum(),b.field.fingerprint())
 assert.equal(b.seat,-1)
 assert.equal(b.field.match.people[2].name,'Kite')
 assert.equal(b.field.match.tape.length,0)
})
