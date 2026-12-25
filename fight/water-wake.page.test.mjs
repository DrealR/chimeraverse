// Water and being down on the real page, in the strict stand-in browser: a number that is no number fails here and not as a black screen.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openPage} from './fakepage.mjs'
import {makeRig} from './flesh/rig.mjs'
import {makePose} from './pose.mjs'
import {makeUndersea} from './undersea.mjs'
let n=0
async function visit(size,run){
  const page=openPage(size);await import('./play.mjs?wake='+n++);const g=globalThis.chimera;g.open()
  try{const s=()=>g.arena.s,me=()=>s().f[g.me],foe=()=>s().f[1-g.me]
    await run({page,g,me,foe,frames(k,each){for(let i=0;i<k;i++){g.pad();g.one(1/60);each?.(i)}},
      put(f,x,v=[0,0,0]){f.x=[...x];f.v=[...v];f.p=v.map(q=>q*f.mass);if(f.sea){f.sea.at=[...x];f.sea.wet=0}f.down=0;f.act=null},
      still(){g.arena.s.minds[1-g.me]=false},
      open(){const S=g.arena.sea(),G=s().grid;for(let r=40;r<260;r+=2)for(let a=0;a<64;a++){const x=Math.cos(a/64*6.283)*r,z=Math.sin(a/64*6.283)*r;let ok=true;for(let u=-7;u<=7;u+=3.5)for(let w=-7;w<=7;w+=3.5){ok&&=S.open(x+u,z+w);for(let y=1;y<44&&ok;y+=2)ok=!G.get(Math.floor((x+u)/2+G.X/2),Math.floor(y/2),Math.floor((z+w)/2+G.Z/2))}if(ok)return [x,z]}throw new Error('no open water')}})
  }finally{page.close()}
}
test('under water near things keep the colour of the water, also where another part clears the mist off them',()=>{
  const s=readFileSync(new URL('./air/pass.mjs',import.meta.url),'utf8'),mark=s.indexOf('if(airEye.y<0.)sea=true;');assert.ok(mark>0)
  for(const m of s.matchAll(/if\(!sea&&/g))assert.ok(m.index>mark,'something decides before it knows it is under water')
})
test('a body that is knocked out has a face and hands: no look the face can take stops the rig',()=>{
  for(const kind of ['aster','oro']){const pose=makePose(kind),rig=makeRig(kind),f={i:0,x:[0,3,0],v:[0,0,0],face:[0,0,1],down:.6,guard:-1,charge:5e6,downed:{part:1,lie:1,t:.2}}
    for(let k=0;k<30;k++){pose.step(f,{dt:1/60,time:k/60});rig.step(pose,f,{dt:1/60,time:k/60})}assert.equal(rig.face.name,'out');assert.ok(rig.bones.every(Number.isFinite))
    Object.defineProperty(rig.face,'name',{get:()=>'a look nobody has drawn'});rig.step(pose,f,{dt:1/60});assert.ok(rig.bones.every(Number.isFinite),'an unknown look has to rest its hands')}
})
test('how low the lens may go is a number, above the water and under it',()=>{
  const u=makeUndersea({out:{}});assert.equal(typeof u.low,'number');assert.ok(Number.isFinite(u.low)&&Number.isFinite(Math.max(u.low,2)))
})
for(const size of [{wide:1440,tall:900},{wide:390,tall:844,touch:true}])test(`${size.wide} wide: into the sea, a fight below, out, slammed, flat, up with a blast, knocked out and awake`,()=>visit(size,({page,g,me,foe,frames,put,still,open})=>{
  still();g.strike(null,null);frames(20);const [x,z]=open(),went=new Set(),seen=()=>{const d=me().downed;if(d.part)went.add(d.cause+' '+d.part)},words=[]
  const listen=()=>{const t=page.get('caption').textContent;if(t&&words.at(-1)!==t)words.push(t);seen()}
  put(foe(),[x*.96,-8,z*.96]);put(me(),[x,14,z],[0,-62,0]);me().down=.8;frames(45,listen);assert.ok(me().sea.wet>.9,'not in the water');g.strike([[0,0,0],[1,-.2,.11]],null);frames(50,listen);assert.ok(me().sea.heat>0||me().sea.dark,'the blade boils nothing')
  put(me(),[x,-9,z]);page.down('Space');frames(120,listen);page.up('Space');assert.ok(me().x[1]>2,'holding up does not bring you out: '+me().x[1])
  g.arena.wake().struck(me(),4e7,1-g.me);frames(6,listen);assert.equal(me().downed.part,1,'not knocked out');for(let k=0;k<840&&me().downed.part;k++)frames(1,listen);assert.equal(me().downed.part,0,'never woke');page.down('KeyW');frames(2);page.up('KeyW') // somebody is still there: after a while without a key the page plays by itself
  frames(230) // for a while after waking nothing puts you out again
  // slammed into the ground, flat for a beat, and up with a blast while Guard is held
  const G=g.arena.s.grid,spot=(()=>{for(let r=0;r<120;r+=2)for(let a=0;a<48;a++){const X=Math.floor((Math.cos(a/48*6.283)*r)/2+G.X/2),Z=Math.floor((Math.sin(a/48*6.283)*r)/2+G.Z/2);let ok=true;for(let u=-2;u<=2;u++)for(let w=-2;w<=2;w++){ok&&=!!G.get(X+u,0,Z+w);for(let y=1;y<16&&ok;y++)ok=!G.get(X+u,y,Z+w)}if(ok)return [(X+.5-G.X/2)*2,(Z+.5-G.Z/2)*2]}throw new Error('no plain ground')})()
  put(foe(),[spot[0]+3,3.5,spot[1]]);put(me(),[spot[0],16,spot[1]],[0,-125,0]);me().down=.8;me().charge=1.2e7;const was=foe().x[0];let low=0;frames(24,()=>{listen();low=Math.max(low,me().downed.lie)});assert.ok(low>.9,'it never lay down: '+low+' '+JSON.stringify(me().downed))
  page.down('KeyF');let blast=null;frames(150,()=>{listen();for(const e of g.arena.s.events)if(e.type==='blast')blast=e});page.up('KeyF');assert.ok(blast||went.has('ground 4'),'no blast '+[...went].join());frames(60,listen);assert.equal(me().downed.part,0);assert.ok(Math.hypot(foe().x[0]-was,foe().x[2]-spot[1],foe().x[1]-3.5)>4,'whoever stood close was not thrown back')
  assert.ok(words.some(t=>/to get up/.test(t)),words.join(' | '));assert.ok(['blow 1','ground 2','ground 4'].every(k=>went.has(k)),[...went].join())
}))
