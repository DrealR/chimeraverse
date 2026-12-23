// The join itself, on a card that is only pretended: what it asks the tailor for, what it lays down, and that without the switch nothing at all is different.
import test from 'node:test'
import assert from 'node:assert/strict'
import {fakeGL} from '../../fight/fakepage.mjs'
import {near as town} from '../../fight/skyline.mjs'
import {worlds} from '../../fight/voyage.mjs'
import {look} from '../../fight/view.mjs'
import {makeTown} from '../../fight/town.mjs'
import {reach} from './light.mjs'
import {wear,makeJoin,sunCamera,pose,nearest,lumpOf,rootOf,cellOf} from './join.mjs'
import {makeTailor} from './thread.mjs'
const {hypot,abs,floor,PI}=Math
const cells=k=>{const w=worlds[k],g=town(w.key,w.seed).grid;return {...g,cells:g.cells.slice()}}
// A tailor on the same thread that answers when told to.
// The town across the water is answered at once with nothing, unless a test wants it.
const tailor=far=>{const said=[],box={onmessage:null,terminate(){box.dead=true},postMessage(m){if(m.do==='far'&&!far)box.onmessage({data:{key:m.key,far:{parts:[],turning:[],globe:[144,144,1e4]}}});else said.push(structuredClone(m))}},work=makeTailor(m=>box.onmessage({data:m}));return {box,said,run(){const n=said.length;for(const m of said.splice(0))work(m);return n}}}
const eye=[0,40,120],VP=[1,0,0,0,0,1,0,0,0,0,-1,-1,0,0,-.7,0],bag={uT:1,uLamp:new Float32Array(32),uLampC:new Float32Array(24),uSee:new Float32Array(8),uSeeC:new Float32Array(6)}
const rig=(g,{far=false,...o}={})=>{const t=tailor(far),{gl}=fakeGL(),calls=[],masks=[];const log=new Proxy(gl,{get:(q,k)=>{const v=q[k];return typeof v==='function'?(...a)=>{calls.push(k);if(k==='texSubImage3D')masks.push(a);return v(...a)}:v}});let clock=0
  const j=makeJoin(log,{look,spawn:()=>t.box,now:()=>clock,...o}),frame={grid:g,world:0,eye,VP,off:eye.map(v=>-v),a:1,b:1,bag,mat:{},from:eye.map(v=>-v),tint:new Array(12).fill(1),apart:false,day(){}};return {t,j,calls,masks,frame,later(ms){clock+=ms},picture(){j.begin();const on=j.prepare(frame);const worn=on&&j.draw('main',frame);if(on)j.moving(frame);return worn}}}

test('the first city is dressed once, and then the smooth walls stand in for the blocks',()=>{
  const g=cells(0),r=rig(g);assert.equal(r.picture(),false);assert.equal(r.t.said.length,1);assert.equal(r.t.said[0].do,'city');r.t.run();let n=0;while(!r.picture()&&n++<200);assert.ok(n<120,n+' pictures');assert.ok(r.calls.includes('drawElements'));assert.equal(r.j.off,'')
  r.picture();assert.equal(r.t.said.length,0,'a quiet city asks for nothing')
})
test('a hit asks only for the blocks that changed, shows a hole at once, and closes it when the skin is there',()=>{
  const g=cells(0),r=rig(g);r.picture();r.t.run();while(!r.picture());const X=g.X,Z=g.Z;let at=-1;for(let i=X*Z*8;i<g.cells.length;i++)if(g.cells[i]&&g.cells[i+1]&&g.cells[i+X]){at=i;break}
  const hit=[at,at+1,at+X],dirty=new Set(hit);for(const i of hit)g.cells[i]=0;r.j.hear(g,dirty);const sent=r.j.stats.sent;r.calls.length=0;r.picture();assert.ok(r.calls.includes('texSubImage3D')||r.calls.includes('texImage3D'),'the hole goes to the card in the same picture')
  const m=r.t.said[0];assert.equal(m.do,'mend');assert.deepEqual([...m.at].sort((a,b)=>a-b),hit);assert.deepEqual(m.to,[0,0,0]);assert.equal(r.j.busy(g),true);r.t.run();r.picture();assert.equal(r.j.busy(g),false);assert.ok(r.j.stats.sent-sent<2e6,'only the patches near it are sent')
})
test('no more than two mends are on the way, and nothing said meanwhile is lost',()=>{
  const g=cells(0),r=rig(g);r.picture();r.t.run();while(!r.picture());const some=[];for(let i=g.X*g.Z*6;some.length<9;i+=2711)if(g.cells[i])some.push(i)
  for(const i of some){g.cells[i]=0;r.j.hear(g,new Set([i]));r.picture()}assert.ok(r.t.said.length<=2);let n=0;while(r.j.busy(g)&&n++<40){r.t.run();r.picture()}assert.equal(r.j.busy(g),false)
  // A block that comes back before anybody mended the wall leaves no hole.
  const i=some[0];g.cells[i]=6;r.j.hear(g,new Set([i]));g.cells[i]=0;r.j.hear(g,new Set([i]));r.picture();assert.equal(r.t.said.length,0)
})
test('a block that lands or comes home is a lump until the skin has it, and windows that change ask for nothing',()=>{
  const g=cells(0),r=rig(g);r.picture();r.t.run();while(!r.picture());const i=g.cells.findIndex((v,n)=>v===9&&n>g.X*g.Z*10);g.cells[i]=17;r.j.hear(g,new Set([i]));r.picture();assert.equal(r.t.said.length,0)
  let k=g.X*g.Z;while(g.cells[k]||!g.cells[k-g.X*g.Z])k++;g.cells[k]=5;r.j.hear(g,new Set([k]));r.picture();assert.equal(r.j.stats.lumps,1);assert.deepEqual(r.t.said[0].to,[1]);r.t.run();r.picture();r.picture();assert.equal(r.j.stats.lumps,0);assert.equal(r.j.busy(g),false)
})
test('a city that was already broken is planned as it was built, and then broken again',()=>{
  const g=cells(0),r=rig(g,{grids:[g]}),i=g.cells.findIndex((v,n)=>v&&n>g.X*g.Z*10);g.cells[i]=0;r.picture();assert.ok(r.t.said[0].cells[i]>0);r.t.run();while(!r.picture());assert.deepEqual([r.t.said[0].at,r.t.said[0].to],[[i],[0]])
})
test('a piece knows where it stood, also when a fallen block lies on it',()=>{
  const g={X:144,Y:80,Z:144},at=(x,y,z)=>x+144*(z+144*y),want=[[30,12,40],[31,12,40],[30,13,40],[30,14,41]],o=want.map(p=>[(p[0]-30.5)*2,(p[1]-12.25)*2,(p[2]-40)*2]),blocks=want.map((p,k)=>({id:1,home:k?at(...p):at(90,3,70),o:o[k]})),root=rootOf(blocks,g);assert.deepEqual(blocks.map(b=>cellOf(b,root,g)),want.map(p=>at(...p)))
})
test('every picture starts with no lumps, and armour chips stay with the blocks',()=>{
  const {gl}=fakeGL();let begun=0,cubes=0;const view={gl,look,begin(){begun++},cube(){cubes++}};const g=cells(0),t=tailor(),had=globalThis.Worker;globalThis.Worker=class{constructor(){return t.box}};try{wear(view,{phone:true,calm:false,grids:[g]})
  const o={grid:g,world:0,eye,VP,off:eye.map(v=>-v),a:1,b:1,bag,mat:{},from:eye.map(v=>-v),tint:new Array(12).fill(1),apart:false,day(){}};view.smooth.prepare(o);t.run();let n=0;while(!view.smooth.draw('main',o)&&n++<200)view.smooth.prepare(o);assert.ok(n<150)
  for(let k=0;k<3;k++){view.begin();view.smooth.prepare(o);for(let i=0;i<7;i++)view.cube(i,20,0,1.97,0,0,0,1,6,0,9,3);view.cube(0,20,0,.23,0,0,0,1,6,0,9,1);view.smooth.moving(o);assert.equal(view.smooth.stats.lumps,7)}assert.equal(begun,3);assert.equal(cubes,3)}finally{globalThis.Worker=had}
})
test('a falling tower is worn from the first picture on, and gets its own skin',()=>{
  const g=cells(0),r=rig(g);r.picture();r.t.run();while(!r.picture());const X=g.X,Z=g.Z,blocks=[];let c=-1;for(let i=X*Z*20;i<g.cells.length;i++)if(g.cells[i]){c=i;break}const cx=c%X,cz=floor(c/X)%Z,cy=floor(c/(X*Z)),dirty=new Set()
  for(let y=cy;y<cy+5;y++)for(let z=cz;z<cz+6;z++)for(let x=cx;x<cx+6;x++){const i=x+X*(z+Z*y);if(!g.cells[i])continue;blocks.push({id:g.cells[i],home:i,o:[(x-cx)*2,(y-cy)*2,(z-cz)*2]});g.cells[i]=0;dirty.add(i)}
  const q={at:[(cx+.5)*2-144,(cy+.5)*2,(cz+.5)*2-144],v:[0,0,0],way:[1,0,0],axis:[0,0,-1],angle:0,spin:0,blocks,full:blocks.length};r.j.hear(g,dirty);assert.equal(r.j.slab(g,q,0,[0,0,0]),true);r.picture();assert.ok(r.t.said.some(m=>m.do==='piece'&&m.at.length===blocks.length))
  r.calls.length=0;r.t.run();r.j.slab(g,q,0,[0,0,0]);r.picture();r.j.slab(g,q,0,[0,0,0]);r.picture();assert.equal(r.j.busy(g),false);for(let n=0;n<5;n++)r.picture();assert.equal(r.j.off,'')
})
test('a piece stands where the fight says every one of its blocks stands',()=>{
  const q={at:[10,50,-20],v:[3,-9,1],way:[.6,0,.8],axis:[.8,0,-.6],angle:.7,spin:.4},back=-.004,p=pose(q,back,[1,2,3]),g=q.angle+q.spin*back,c=Math.cos(g),d=Math.sin(g)
  for(const o of [[0,0,0],[2,0,0],[0,6,0],[-4,8,2]]){const out=o[0]*q.way[0]+o[2]*q.way[2],side=o[0]*q.axis[0]+o[2]*q.axis[2],flat=out*c+o[1]*d,want=[q.at[0]+1+q.v[0]*back+q.way[0]*flat+q.axis[0]*side,q.at[1]+2+q.v[1]*back+o[1]*c-out*d,q.at[2]+3+q.v[2]*back+q.way[2]*flat+q.axis[2]*side],m=p.spin,got=[0,1,2].map(k=>m[k]*o[0]+m[3+k]*o[1]+m[6+k]*o[2]+p.at[k]);for(let k=0;k<3;k++)assert.ok(abs(got[k]-want[k])<1e-9)}
})
test('the sun looks at the whole city',()=>{const m=sunCamera([.5,.4,.76].map(v=>v/hypot(.5,.4,.76)));for(const x of [-144,144])for(const y of [-3,160])for(const z of [-144,144])for(let i=0;i<3;i++)assert.ok(abs(m[i]*x+m[4+i]*y+m[8+i]*z+m[12+i])<=1)})
test('the hole nearest the eye is mended first, with what lies beside it',()=>{const g={X:144,Z:144},at=(x,y,z)=>x+144*(z+144*y),w=new Map([[at(10,5,10),0],[at(100,5,100),0],[at(102,6,100),0]]);assert.deepEqual(nearest(w,g,[60,10,60]),[at(100,5,100),at(102,6,100)]);assert.deepEqual(nearest(new Map(),g,[0,0,0]),[])})
test('a stone is closed, smaller than the block it was, many shapes of it, and no longer than the block was from corner to corner',()=>{
  const l=lumpOf(),e=new Map(),near=new Set();for(let i=0;i<l.solid;i+=3)for(let q=0;q<3;q++){const k=j=>[0,1,2].map(c=>l.data[(i+j%3)*4+c].toFixed(3)).join();const n=k(q)+'|'+k(q+1);e.set(n,(e.get(n)??0)+1)}for(const [p,n] of e){const [a,b]=p.split('|');assert.equal(e.get(b+'|'+a),n)}
  for(let seed=0;seed<258;seed++){let v=0;for(let i=0;i<l.solid;i+=3){const [a,b,c]=[0,1,2].map(j=>{const q=[...l.data.subarray((i+j)*4,(i+j)*4+3)],t=reach(q,seed),p=q.map(x=>x*t);assert.ok(Math.hypot(...p)<.92,`${seed} reaches ${Math.hypot(...p)}`);return p});v+=(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6}assert.ok(v>.28&&v<.9,`${seed} is ${v}`);near.add(v.toFixed(3))}assert.ok(near.size>60,`${near.size} different stones`)
})
test('a machine that cannot keep up loses the fine parts first, and then gets its blocks back',()=>{
  const g=cells(0),r=rig(g);r.picture();r.t.run();while(!r.picture());assert.equal(r.j.fine,2);const late=()=>{for(let i=0;i<90;i++)r.j.step(.05)};late();assert.equal(r.j.fine,1);late();assert.equal(r.j.fine,0);assert.equal(r.j.off,'');late();let n=0;while(!r.j.off&&n++<60)assert.equal(r.picture(),false,'the blocks are drawn too while it fades');assert.match(r.j.off,/slow/);assert.equal(r.picture(),false);assert.equal(r.t.box.dead,true)
  for(let i=0;i<9;i++)r.j.step(.9) // a nap is not a slow picture
})
test('no thread, no smooth city, and the blocks stay',()=>{const g=cells(0),r=rig(g,{spawn(){throw new Error('none')}});assert.equal(r.picture(),false);assert.match(r.j.off,/thread/)})
test('the town, told the way the fight tells it: what hangs has a shape, what stands across the water has a skin once it is made, and until then both are the cubes they were',()=>{
  for(const k of [0,1,2]){const w=worlds[k],T=makeTown(w,{calm:true});while(T.sky.left)T.sky.work(50);const told=[],view={gl:null,look,begin(){},cube:(...a)=>told.push(a),glow(){}},r=rig(T.grid,{far:true})
    const o={eye:[30,40,60],f:null,fov:1.1,aspect:1.7,time:40,bodies:[]};const all=T.draw(view,o),before=told.splice(0).length;assert.ok(before>200,'cubes '+before)
    view.smooth=r.j;view.cube=(...a)=>{if(!r.j.lump(...a))told.push(a)};r.frame.world=k;r.picture();T.draw(view,o);assert.equal(told.splice(0).length,before,'nothing is taken over before the city is dressed')
    while(r.t.run())for(let i=0;i<20;i++)r.picture();let n=0;while(!r.picture()&&n++<200);assert.equal(r.j.off,'');r.j.begin();const now=T.draw(view,o);assert.ok(r.j.prepare(r.frame));r.j.draw('main',r.frame);r.j.moving(r.frame)
    assert.ok(r.j.stats.wares>10,worlds[k].key+' hangs '+r.j.stats.wares);assert.ok(r.j.stats.across>5e3,'triangles across the water '+r.j.stats.across);assert.equal(now.life,all.life,'the streets are as full as they were');assert.equal(now.glows,all.glows,'and as bright');const left=told.splice(0);assert.ok(left.every(q=>hypot(q[0],q[2])<140&&q[3]<=2),'no house and no landmark over there is told in cubes');assert.ok(left.length>40&&left.length<600,left.length+' of '+before)}
})
test('coming to another world, its blocks across the water stay until its own skin is all there, and the town fades in as one',()=>{
  const g=[cells(0),cells(1)],r=rig(g[0],{far:true});let n=0;const see=k=>{r.frame.grid=g[k];r.frame.world=k;r.j.begin();const hid=r.j.far(worlds[k].key,[0,0,0],()=>0),on=r.j.prepare(r.frame);const worn=on&&r.j.draw('main',r.frame);if(on)r.j.moving(r.frame);return {hid,on,worn,across:on?r.j.stats.across:0}}
  for(const q of [0,1]){r.frame.grid=g[q];see(q);let held=0,before=false;for(let n=0;n<900;n++){const m=r.t.said.shift();if(m){const rest=r.t.said.splice(0);if(m.do==='far')for(let i=0;i<60;i++){assert.equal(see(q).on,false,'nothing shows before the town across the water is there');held++}
      r.t.said.unshift(m);r.t.run();r.t.said.push(...rest)}const v=see(q);if(before)assert.ok(v.across>5e3,'and then it all comes together');before=v.on; // the very first picture is one part skin in forty-five, with every block behind it
      assert.equal(v.hid&&!v.worn,false);if(v.hid)break;assert.ok(n<899,'worn in time')}assert.equal(held,60)}
  assert.equal(r.j.off,'');assert.equal(see(0).hid,true,'a city that was worn is worn when you come back');assert.equal(r.j.far(worlds[2].key,[0,0,0],()=>0),false,'a world that has no skin yet keeps its blocks')
})
test('a machine that is too slow gets its blocks back before the skin goes, over there as well',()=>{
  const g=cells(0),r=rig(g,{far:true}),see=()=>{r.j.begin();const hid=r.j.far(worlds[0].key,[0,0,0],()=>0),on=r.j.prepare(r.frame);const worn=on&&r.j.draw('main',r.frame);return {hid,on,worn}};let n=0;while(!see().hid&&n++<400)while(r.t.run());assert.ok(see().worn)
  const seen=[];for(let i=0;i<2000&&!r.j.off;i++){r.j.step(.05);const v=see();if(v.hid!==v.worn)seen.push([i,v.hid,v.worn])}assert.match(r.j.off,/slow/);assert.deepEqual(seen,[],'both lots of blocks leave and come back in the same picture');assert.equal(see().hid,false)
})
test('where two beams press, the wall loses the panes their law lost, once each. They come back when the town is whole, and nothing is asked of the tailor',()=>{
  const g=cells(0),r=rig(g);r.picture();r.t.run();while(!r.picture());const glass=[];for(let i=g.X*g.Z*8;glass.length<4;i++)if((g.cells[i]&7)===1)glass.push(i)
  const law={grid:g,s:{at:[0,30,0],on:1,up:1,since:0,energy:1e7,reach:40,panes:glass.map(i=>({i,broke:0})),fresh:[]},broke:i=>law.s.panes.find(p=>p.i===i)?.broke>0},go=k=>{law.s.panes[k].broke=1;law.s.fresh.push(glass[k])},lost=()=>{let n=0;for(const m of r.masks){const d=m.at(-1);for(let k=2;k<d.length;k+=4)if(d[k])n++}return n}
  go(0);r.j.blow(law);law.s.fresh.length=0;for(let i=0;i<4;i++)r.picture();assert.equal(lost(),1);go(1);go(2);r.masks.length=0;for(let i=0;i<8;i++){r.j.blow(law);law.s.fresh.length=0;r.picture()}
  assert.equal(r.masks.length,1,'a wave of glass is sent now and then, not pane by pane');assert.ok(r.j.stats.blown>.2&&r.j.stats.blown<1);for(let i=0;i<40;i++)r.picture();assert.equal(r.j.stats.blown,1);assert.equal(r.t.said.length,0)
  const i=g.cells.findIndex((v,n)=>v&&n>g.X*g.Z*9),was=g.cells[i];g.cells[i]=0;r.j.hear(g,new Set([i]));r.picture();g.cells[i]=was;r.j.hear(g,new Set([i]));let n=0,last=1;while(r.j.stats.blown>0&&n++<400){r.picture();assert.ok(last-r.j.stats.blown<.01,'one after another');last=r.j.stats.blown}
  assert.ok(n>120&&n<260,n+' pictures');const end=r.masks.at(-1).at(-1);r.picture();for(let k=2;k<end.length;k+=4)assert.equal(end[k],0);const calls=r.masks.length;for(let i=0;i<9;i++)r.picture();assert.equal(r.masks.length,calls)
})
