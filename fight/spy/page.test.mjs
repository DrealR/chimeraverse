// The glass on the page. It runs in the fitted copy (fight/spy/): it reads the look-lock's law next door.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeSpy,around,first,DOING,SISTERS} from './page.mjs'
const El=()=>{const cls=new Set;return {style:{},kids:[],className:'',textContent:'',append(...k){this.kids.push(...k)},setAttribute(){},classList:{toggle:(c,on)=>on?cls.add(c):cls.delete(c)},cls}}
const page=()=>{const stage=El(),doc={createElement:El,head:El()};return {stage,doc,spy:makeSpy(stage,{doc})}}
const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},F=[0,0,-1],R=[1,0,0],near=(a,b,e=1e-6)=>a.every((v,i)=>Math.abs(v-b[i])<e)
const settle=(spy,o={})=>{let f=F;for(let i=0;i<90;i++)f=spy.step(1/60,{f:F,r:R,...o});return f}
const lines=stage=>stage.kids[0].kids.filter(k=>k.className==='line'),shown=stage=>lines(stage).filter(l=>l.style.visibility==='visible').map(l=>l.kids.map(k=>k.textContent))
// A plain camera at the origin, looking along -z.
const see=(W,H,ty,f=F)=>p=>{const w=-p[2];return w<.5?null:{x:W/2+p[0]/w/ty*H/2,y:H/2-p[1]/w/ty*H/2}}

test('a press goes closer in a tenth of a second, never jumps, and the fourth press is the plain picture again',()=>{
  const {spy}=page();assert.equal(spy.zoom,1);let was=1
  for(const want of [2,4,8]){spy.press();for(let i=0;i<40;i++){spy.step(1/60,{f:F,r:R});assert.ok(spy.zoom>=was-1e-9&&spy.zoom/was<1.3,'no leap');was=spy.zoom}assert.equal(spy.zoom,want)}
  spy.press();settle(spy);assert.equal(spy.zoom,1);assert.equal(spy.on,false)
})
test('with less motion wanted it is there at once; away puts it away and says whether it was up',()=>{
  const {spy}=page();spy.press();spy.step(1/60,{f:F,r:R,calm:true});assert.equal(spy.zoom,2);assert.equal(spy.away(),true);assert.equal(spy.away(),false);spy.step(1/60,{f:F,r:R,calm:true});assert.equal(spy.zoom,1)
})
test('where there is nothing to look at it goes away by itself',()=>{const {spy}=page();spy.press();settle(spy);assert.equal(spy.zoom,2);settle(spy,{may:false});assert.equal(spy.zoom,1);assert.equal(spy.on,false)})
test('without a press the picture is the same to the last digit',()=>{const {spy}=page(),f=spy.step(1/60,{f:F,r:R,up:.2});assert.equal(f,F);assert.equal(spy.dot(.31),.31);assert.equal(spy.close,false)})
test('the dot becomes the middle of the glass',()=>{
  const {spy}=page(),up=Math.tan(.14);spy.press();const f=settle(spy,{up});assert.ok(near(f,unit([0,up,-1])));assert.equal(spy.dot(.4),0);assert.ok(near([Math.hypot(...f)],[1]));assert.equal(spy.close,true)
})
const people=(...l)=>({people:l,skins:l.map(p=>({x:p.x,y:0,z:p.z})),work:[{i:0,id:'w1'}],jobs:[{id:'w1',what:'the beam'}]})
test('everybody there is comes in once: not you, not who is out, not who is indoors, not who is not drawn',()=>{
  const s={f:[{i:0,v:[0,0,0],charge:5e6,mass:80,guard:-1,down:0},{i:1,v:[0,0,0],charge:9e6,mass:90,guard:-1,down:0},{i:2,out:true},{i:3,v:[0,0,0],charge:0,mass:80,guard:0,down:0},{i:4,v:[0,0,0],charge:0,mass:80,guard:-1,down:2}]}
  const folks=people({name:'Wick',x:1,z:-9,act:'wave'},{name:'Ina',x:2,z:-9,act:'stand',inside:true},{name:'Odd',x:3,z:-9,act:'nothing known'}),l=around({s,me:0,who:['Reemy','Oro','Gone','Aster','Deji'],at:i=>[i,4,-20],folks,sisters:[[0,3,-8],null,[2,3,-8]],dragon:{x:[0,9,-30],act:'sleep'},about:j=>'My work: '+j.what+'. The rest.'})
  assert.deepEqual(l.map(q=>q.id),['f1','f3','f4','p0','p2','s0','s2','dragon']);const by=Object.fromEntries(l.map(q=>[q.id,q]))
  assert.equal(by.f1.name,'Oro');assert.equal(by.f3.doing,'blocking');assert.equal(by.f4.doing,'knocked out');assert.equal(by.p0.doing,DOING.wave);assert.equal(by.p0.more,'My work: the beam. The rest.');assert.equal(by.p2.doing,'');assert.equal(by.s2.name,SISTERS[2]);assert.equal(by.dragon.doing,'asleep')
  assert.deepEqual(around({s:null,me:0}),[])
})
test('standing is having something under your feet',()=>{
  const s={f:[{i:0},{i:1,v:[0,0,0],guard:-1,down:0}]},on=h=>around({s,me:0,at:()=>[0,h,0],solid:p=>p[1]<0})[0].air;assert.equal(on(4.2),false);assert.equal(on(9),true)
})
const crowd=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'N'+i,kind:'person',x:[(i-n/2)*1.4,0,-40-i],doing:'waving',half:.35,more:'My work: the beam goes where you look. The hard part comes later.'}))
const draw=(spy,o={})=>spy.draw({dt:1/60,now:1,eye:[0,0,0],f:F,see:see(1280,720,.3/spy.zoom),W:1280,H:720,ty:.3/spy.zoom,you:{x:[0,0,-2],light:8e6,mass:80,speed:0},...o})
test('it says who, what and how far: at most four, the one nearest the middle first, and only the first sentence of their work',()=>{
  const {spy,stage}=page();assert.equal(stage.kids.length,0,'nothing is built before it is asked for');spy.press();spy.press();settle(spy);for(let i=0;i<9;i++)draw(spy,{list:()=>crowd(9)})
  const l=shown(stage);assert.ok(l.length>0&&l.length<=4);for(const q of l){assert.match(q[0],/^N\d$/);assert.match(q[1],/^Waving · 4\d m$/);assert.equal(q[2],'My work: the beam goes where you look.')}assert.ok(lines(stage)[0].cls.has('first'))
})
test('a fighter is weighed against you',()=>{
  const {spy,stage}=page(),oro={id:'f1',name:'Oro',kind:'fighter',x:[0,0,-50],v:[0,0,9],light:16e6,mass:80,doing:''};spy.press();settle(spy);for(let i=0;i<3;i++)draw(spy,{list:()=>[oro]})
  const [q]=shown(stage);assert.equal(q[0],'Oro');assert.match(q[1],/toward you · 50 m · 32 km\/h/);assert.match(q[2],/^16(\.0)? MJ, 2(\.0)? times as strong as you$/)
})
test('nobody is seen through a wall, and they are there again when it is gone',()=>{
  const {spy,stage}=page(),list=()=>[crowd(1)[0]];spy.press();settle(spy);let wall=true,now=1;const solid=p=>wall&&p[2]<-20&&p[2]>-24;for(let i=0;i<30;i++)draw(spy,{list,solid,now:now+=1/60});assert.equal(shown(stage).length,0);wall=false;for(let i=0;i<30;i++)draw(spy,{list,solid,now:now+=1/60});assert.equal(shown(stage).length,1)
})
test('how fast somebody walks is read from where they are drawn, and a world laid out anew is not a run',()=>{
  const {spy,stage}=page();spy.press();settle(spy);let t=0,x=[0,0,-40];const list=()=>[{id:'p0',name:'Ina',kind:'person',x:[...x],doing:'',half:.35,more:''}],go=(n,v)=>{for(let i=0;i<n;i++){t+=1/60;x[2]+=v/60;draw(spy,{list,now:t})}}
  go(60,3);assert.match(shown(stage)[0][1],/toward you · 3\d m · 1[01] km\/h/);x[2]=-90;go(1,0);go(16,0);assert.doesNotMatch(shown(stage)[0]?.[1]??'',/\d{3,} km\/h/)
})
test('put away, nothing of it is left on the page to see',()=>{
  const {spy,stage}=page();spy.press();settle(spy);for(let i=0;i<3;i++)draw(spy,{list:()=>crowd(4)});spy.away();settle(spy);draw(spy,{list:()=>crowd(4)});assert.equal(shown(stage).length,0);assert.equal(+stage.kids[0].style.opacity,0);assert.deepEqual(spy.cards,[])
})
test('the line of help below makes room for it, and comes back',()=>{
  const {spy,doc}=page(),cls=new Set;doc.body={classList:{add:c=>cls.add(c),remove:c=>cls.delete(c)}};spy.press();settle(spy);draw(spy,{});assert.ok(cls.has('spying'));assert.match(doc.head.kids[0].textContent,/body\.spying #clearline/);spy.away();settle(spy);draw(spy,{});assert.ok(!cls.has('spying'))
})
test('five hundred in one street, no page at all, and a broken place do not stop it',()=>{
  const {spy}=page();spy.press();settle(spy);draw(spy,{list:()=>crowd(700)});const bare=makeSpy(null,{doc:null});bare.press();bare.step(1/60,{f:F,r:R});bare.draw({});assert.ok(around({s:{f:[{i:1}]},me:0,at:()=>[NaN,0,0]}).length===0)
})
test('the first sentence is the first sentence',()=>{assert.equal(first('Done: it works. Go and try it!'),'Done: it works.');assert.equal(first('no stop here'),'no stop here');assert.equal(first(undefined),'')})

const src=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8')
test('in the game: L1 held and the arrow down is the glass and calls nobody; the right stick is the lock, with L1 held as well',async()=>{
  const {makePad,padNames}=await import('../pad.mjs'),g=(...d)=>({connected:true,id:'DualSense Wireless Controller',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},(_,i)=>({pressed:d.includes(i),value:d.includes(i)?1:0}))})
  const run=(...frames)=>{const p=makePad();p.read([g()],true);return frames.map(d=>p.read([g(...d)],true))},many=(n,...d)=>Array(n).fill(d)
  const both=run(...many(6,4),...many(20,4,13));assert.equal(both.filter(o=>o.glass).length,1);assert.equal(both.filter(o=>o.lock).length,0);const held=run(...many(6,4),...many(20,4,11));assert.equal(held.filter(o=>o.glass).length,0);assert.equal(held.filter(o=>o.lock).length,1);const one=run(...many(20,11));assert.equal(one.filter(o=>o.glass).length,0);assert.equal(one.filter(o=>o.lock).length,1);const load=run(...many(6,6),...many(20,6,11));assert.equal(load.filter(o=>o.glass).length,0)
  const n=padNames('DualSense');assert.equal(n.guard+' + ↓','L1 + ↓')
})
test('in the game: both openings are as many times narrower, the hand turns as many times slower, and your body is left out of both drawings but not out of the water',()=>{
  const play=src('play.mjs'),reins=src('reins.mjs'),draw_=src('flesh/draw.mjs'),weave=src('../matter/weave.mjs'),mesh=src('../matter/weave/mesh.mjs')
  assert.equal(play.split('/spy.zoom*doorway.over').length,3);assert.match(play,/reins\.near\(spy\.zoom,spy\.dot\)/);assert.match(reins,/spin\.map\(v=>v\/near_\)/);assert.match(draw_,/if\(!mirror&&flesh\.aside&&/);assert.match(weave,/meshes\.aside=flip\?null:aside/);assert.match(mesh,/const o=self\.aside/)
})
