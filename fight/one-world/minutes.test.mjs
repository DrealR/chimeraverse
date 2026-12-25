// Three minutes of the real fight in several windows, over the order of things (law.mjs), with a way between them that loses and mixes up
// messages. No page and no browser: every window here is the whole law of the four towns. It runs where the game is, after the block is laid.
import test from 'node:test'
import assert from 'node:assert/strict'
import {real,W} from './world.rig.mjs'
import {room} from './rig.mjs'
import {hands} from '../past.rig.mjs'
import {copy,back} from '../kept.mjs'
import {whens,dids,PASS} from '../awaken.mjs'
const at=k=>whens.indexOf(k),does=k=>dids.indexOf(k)
// Two devices kept two different paths, and one of them a law.
const guards={name:'',friends:[],path:Array.from({length:180},(_,k)=>k%2?[at('blow'),does('guard'),1,-1]:[at('light'),k%4?does('step'):PASS,1,-1])}
function window_({shelf=null,wit}={}){
  const w=real({shelf}),law=()=>w.s
  return {w,live(s){const m=law().minds;for(let b=0;b<2;b++)m[b]=s.line.some(q=>q[1]===b)?false:b?w.foe:wit(w);w.live(s.hands)},
    copy(){const p=W.pack(w.roots,w.B);return p&&{world:structuredClone({rows:p.rows}),sum:w.sum()}},
    put(c,sum){let plan;try{plan=W.check(c,w.roots,w.B)}catch{return false}const was=copy(w.roots);W.put(plan);if(w.sum()===sum)return true;back(was);return false},
    sum(){return w.sum()},spoil(){w.s.f[1].charge+=.001}}
}
const wit=w=>w.roots[1+w.cities.length+1],busy=k=>t=>hands(t+k,2)[0]
test('three minutes, one fight: a newcomer, lost messages, one who only watches, and a keeper who leaves',()=>{
  const names=real({towns:1}).s.f.map(f=>f.name),kept=[null,JSON.stringify({v:1,lives:[{...guards,name:names[0]},{...guards,name:names[1]}],laws:[{by:names[0],mark:'0123456789abcdef',when:'blow',did:'guard',tag:null,is:false}]}),JSON.stringify({v:1,lives:[{...guards,name:names[0],path:guards.path.slice(9)}],laws:[]})]
  const r=room({every:60,seed:5,late:[1,60],lose:.02,twice:.02}),t0=performance.now(),open=(id,k)=>r.open(id,{press:busy(k*1777),world:window_({shelf:kept[k],wit})})
  const a=open('aaaaaa1',0),b=open('bbbbbb2',1)
  assert.notEqual(a.world.sum(),b.world.sum(),'two devices, two worlds')
  a.peer.share([0],r.net.now());r.go(20);assert.ok(r.join(b,3),'in');assert.deepEqual(b.peer.seats(),[1]);r.go(40);assert.equal(r.even().wrong,0);assert.ok(r.agree())
  const c=open('cccccc3',2);assert.ok(r.join(c,3));assert.deepEqual(c.peer.seats(),[],'both places are taken');r.go(20);assert.ok(r.agree())
  const n=b.peer.n();a.close();r.go(30);assert.equal(b.peer.state(),'keeper');assert.ok(b.peer.n()>n+3000,'nothing stood still');assert.equal(r.even().wrong,0)
  c.peer.sit(r.net.now());r.go(10);assert.deepEqual(c.peer.seats(),[0]);b.close(true);r.go(20);assert.equal(c.peer.state(),'keeper','and gone without a word');const d=open('dddddd4',0);assert.ok(r.join(d,3));r.go(40)
  assert.equal(r.even().wrong,0);assert.ok(r.agree());assert.ok(c.peer.n()>=180*120,'three minutes '+c.peer.n()/120)
  console.log('steps',c.peer.n(),'numbers of the whole world compared at',r.truth.size,'steps; messages',r.net.count,'in',((performance.now()-t0)/1000).toFixed(0),'s',c.world.w.s.f.map(f=>f.name+' '+f.down.toFixed(1)))
})
