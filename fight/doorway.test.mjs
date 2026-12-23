// The page at the door and the moment after: who has the room, how large the picture is, and what stands where.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openPage} from './fakepage.mjs'
import {makeDoorway,covered,COMES,KEEPS} from './doorway.mjs'
import {opening} from './voyage.mjs'
import {shows} from './ring.mjs'
const css=readFileSync(new URL('./index.html',import.meta.url),'utf8'),near=(a,b,e=1e-6,why='')=>assert.ok(Math.abs(a-b)<=e,`${why} ${a} against ${b}`)
const sizes=[['phone',{touch:true,wide:390,tall:844}],['phone on its side',{touch:true,wide:844,tall:390}],['wide',{wide:1280,tall:720}]];let n=0
async function visit(size,each,seconds=4,calm=false){
  const page=openPage({search:'?hour=0',...size}),was=globalThis.matchMedia;if(calm)globalThis.matchMedia=q=>q.includes('reduced-motion')?Object.assign(new EventTarget(),{matches:true}):was(q)
  await import('./play.mjs?doorway='+n++);const g=globalThis.chimera,draw=g.view.draw;let cam=null;g.view.draw=function(q){cam=q;return draw.call(this,q)}
  try{for(let i=0;i<seconds*60;i++){if(i===30)g.press(true);if(i===30+102)g.press(false);g.pad();g.one(1/60);if(each({t:i/60,cam,g,page,stage:page.get('stage'),sky:page.get('sky'),body:page.doc.body})===false)break}}finally{globalThis.matchMedia=was;page.close()}
}
for(const [name,size] of sizes)test(`${name}: the picture fills the page at the door and keeps that size inside, because the chat lies over it`,async()=>{
  const seen=[],made=[];let ended=0
  await visit(size,({t,cam,g,stage,sky,body})=>{
    const out=body.classList.contains('outside'),w=stage.clientWidth,h=stage.clientHeight,W=sky.clientWidth,H=sky.clientHeight
    if(out)assert.deepEqual([w,h,W,H],[size.wide,size.tall,size.wide,size.tall]);else ended||=t
    assert.ok(W>=w&&H>=h,'no bare ground beside the picture');if(made.at(-1)!==W+' '+H)made.push(W+' '+H);seen.push(w*h)
    // What shows of it is always framed the way that much of a page is framed.
    if(!out)near(Math.tan(cam.fov/2)*h/H,opening(g.shot.wide,w/h).ty/(g.shot.glass??1),.06*Math.tan(cam.fov/2),'framed')
  })
  assert.equal(made.length,1,made.join(', '));assert.equal(new Set(seen).size,1);assert.ok(ended>1)
})
test('with less motion asked for it is the same',async()=>{
  const seen=new Set();await visit(sizes[2][1],({stage})=>{seen.add(stage.clientWidth)},4,true);assert.deepEqual([...seen],[1280])
})
for(const [name,size] of [...sizes,['short phone',{touch:true,wide:390,tall:557}]])test(`${name}: neither of them stands behind the pin or the words while you wait`,async()=>{
  await visit(size,({g,page})=>{
    const s=g.arena.s,under=covered(page.get('stage'),[page.get('place'),page.get('pinbox')]),q=shows(g.shot,{h:s.f[0].x,r:s.f[1].x,solid:()=>false,sun:[0,1,0],aspect:size.wide/size.tall,under})
    assert.equal(under.length,2);assert.ok(under[1][3]<.3,'the pin stays low: '+under[1]);assert.deepEqual(q.who.map(w=>w.open),[1,1],JSON.stringify(q.who));return false
  },1)
})
test('the air is clear at the door and fills up again slowly, never in one step',()=>{
  const body={style:{setProperty(){}},classList:{toggle(){}}},box={clientWidth:10,clientHeight:10},d=makeDoorway({body,stage:box,canvas:box});assert.equal(d.air,KEEPS);d.step(5);assert.equal(d.air,KEEPS,'nothing changes while you wait')
  d.enter();let was=d.air;for(let i=0;i<200;i++){d.step(1/60);assert.ok(d.air>=was&&d.air-was<.03);was=d.air}assert.equal(d.air,1);assert.equal(d.room,1);assert.ok(COMES<1);d.leave();assert.equal(d.room,0)
})
test('Skip can be read whatever is behind it, and is large enough for a thumb',()=>{
  const rule=/#skip\{([^}]*)\}/.exec(css)[1],[,ink]=/--ink:#(\w{6})/.exec(css),[,back,part]=/background:#(\w{6})(\w\w)/.exec(rule),rgb=h=>[0,2,4].map(k=>parseInt(h.slice(k,k+2),16)),line=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},light=c=>.2126*line(c[0])+.7152*line(c[1])+.0722*line(c[2]),a=parseInt(part,16)/255
  assert.match(rule,/color:var\(--ink\)/);assert.ok(Number(/min-height:(\d+)px/.exec(rule)[1])>=44)
  for(const behind of [0,120,255]){const c=rgb(back).map(v=>v*a+behind*(1-a)),x=light(rgb(ink))+.05,y=light(c)+.05;assert.ok(x/y>=4.5,`${behind}: ${(x/y).toFixed(1)} to 1`)}
})
