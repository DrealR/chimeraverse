import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createMatch} from './law.mjs'
import {flyLanterns} from './lantern.mjs'
function spiral(){
 const s=createMatch({sky:405,seed:405,forever:true}).s
 const p=s.planets[0],d=s.stats.day,a=d.arks[0],f=s.fighters[1]
 Object.assign(a,{built:true,stoneKg:108,metalKg:156,mended:true,charge:26e6,lightIn:26e6,carryingBody:f.i,target:f.i})
 Object.assign(f,{state:'carried',carriedBy:-2})
 Object.assign(p,{heartAlive:false,heartHp:0,heartLightJ:0});p.stockpile.lightJ=0
 d.number=3;d.phase='Morning';s.time=1255;s.tick=1255*120
 let back=0,drawn=0,rescues=0
 const move=()=>flyLanterns(s,1/120,()=>{},k=>back+=k,()=>{rescues++;return {ok:true}},k=>{drawn+=k;return k})
 return {s,p,a,move,read:()=>[back,drawn,rescues]}
}
test('after a second siege an intact lamp can pay for one new heart at dawn and put its passenger down',()=>{
 const {s,p,a,move,read}=spiral()
 move()
 assert.equal(p.heartAlive,true)
 assert.equal(a.carryingBody,-1)
 assert.equal(read()[0],8e6)
 assert.equal(read()[2],1)
 assert.equal(a.mendDay,3)
 p.heartAlive=false;p.heartHp=0;a.charge=26e6;a.lightIn=a.charge+a.outJ
 for(let i=0;i<120;i++)move()
 assert.equal(p.heartAlive,false)
 assert.equal(read()[0],8e6)
 const x=spiral()
 x.p.broken=true
 x.move()
 assert.deepEqual(x.read(),[0,0,0])
 const y=spiral()
 y.a.charge=y.a.lightIn=0
 for(let i=0;i<120;i++)y.move()
 assert.ok(y.a.charge>0&&y.a.charge<=400001)
 assert.equal(y.read()[1],y.a.charge)
 assert.equal(y.read()[2],0)
})
