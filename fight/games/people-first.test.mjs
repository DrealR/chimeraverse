// Nobody alive in the city stands there without a body.
// Regression: a fighter was visible only by the light of the suit.
// Two causes. The six full bodies went to the nearest, and machines, who bring their own body, held most of them.
// And whoever got none was laid out as a small body, but in a city nobody painted the small ones.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as stage from './stage.mjs'
const {crew,guests,CREW,smallOnes}=stage

const line=()=>{const x=Array.from({length:30},(_,i)=>i<10?[i*4,0,0]:i<20?[1000+i,0,0]:[317+i-20,0,0]);return {x,g:{s:{f:x.map((_,i)=>({i}))}},at:i=>x[i],machine:i=>i!==9&&i!==22&&i!==14}}
test('a place that a machine holds goes to somebody who has no body, near to any of the three lenses',()=>{
  const {x,g,at,machine}=line(),look={follow:0,foe:1,eye:[0,0,0],at},holds=crew(g,look)
  assert.equal(typeof guests,'function','machines keep the places they do not need')
  assert.ok(!holds.includes(9)&&!holds.includes(22));assert.deepEqual(guests(g,{...look,holds,machine,most:CREW,also:[x[0],x[20]]}),[22,9]) // 2 m beside the other lens, 36 m from this one; 14 is far from all of them
  assert.deepEqual(guests(g,{...look,holds,machine,most:CREW}),[9])
})
test('who has a full body in the main view keeps it, and never more than six are made',()=>{
  const {x,g,at}=line(),look={follow:0,foe:1,eye:[0,0,0],at,also:[x[20]]},holds=crew(g,look)
  assert.deepEqual(crew(g,{follow:0,foe:1,eye:[0,0,0],at}),[0,1,2,3,4,5]) // the pick of the six is as before
  assert.deepEqual(guests(g,{...look,holds:[0,1,2,3,4,5],machine:()=>false,most:CREW}),[])
  const machine=i=>i===2||i===4,come=guests(g,{...look,holds:[0,1,2,3,4,5],machine,most:CREW});assert.equal(come.length,2);assert.ok(come.every(i=>!machine(i)&&i>5));assert.equal(holds.length,CREW)
  assert.equal(guests(g,{...look,holds:[0,1,-1,-1,-1,-1],machine:()=>false,most:CREW}).length,4)
  // A guest and a regular seat must each keep their pose.
  const read=readFileSync(new URL('./stage.mjs',import.meta.url),'utf8');assert.match(read,/kind\+'#'\+i\+\(guest\?' guest':''\)/);assert.match(read,/const p=suit\(i,true\)/);assert.match(read,/actors\.splice\(0,six\.length,\.\.\.six\)/);assert.match(read,/const hold=q\.guest\?\{\.\.\.pen,lamp\(\)\{\}\}:pen/);assert.match(read,/f\.i===foe\)hold\.lamp\(/)
})
test('who has no full body is painted small: in the city every person, elsewhere everybody',()=>{
  assert.equal(typeof smallOnes,'function','nobody says who is painted small in the city')
  const machine=i=>i<9,folk=[{i:0},{i:9},{i:22,out:true},{i:14},{i:5}],full=new Set([0])
  assert.deepEqual(smallOnes(folk,full,true,machine).map(f=>f.i),[9,22,14]);assert.deepEqual(smallOnes(folk,full,false,machine).map(f=>f.i),[9,22,14,5])
})
test('the small bodies of a city are really painted, and only in the picture they were laid out for',async()=>{
  const {show}=await import('../people/body.mjs'),{makeFar}=await import('./far.mjs'),{wheel}=await import('./far.mjs'),read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
  const small=makeFar({seed:3,many:30,hue:wheel}),f={i:4,v:[0,0,0],face:[0,0,1],guard:-1,heldBy:[],down:0},was=show.frame
  show.city=show.frame+1;small([{i:4,f,at:[0,0,0],shown:1}],0,1/60);assert.equal(show.frame,was+1);assert.equal(show.city,show.frame,'the picture does not know that somebody was laid out for it')
  small([{i:4,f,at:[0,0,0],shown:1}],1/60,1/60);assert.notEqual(show.city,show.frame,'an old list would be painted again')
  assert.match(read('./stage.mjs'),/street\.city=s\.grid\.district\?street\.frame\+1:-1;small\(smallOnes\(/);assert.match(read('../view.mjs'),/folkShow\.city===folkShow\.frame\)folkPaint\(gl,'folk'/)
})
test('a body covers some of its own fire: Ra alone, only round the body, and every other fire is as in the main view',async()=>{
  const look=await import('./aura/look.mjs');assert.ok(look.CALM>0&&look.CALM<=.5,'the fire is as bright where the body stands in it')
  const sent=[],src=[],gl=new Proxy({},{get:(_,k)=>k==='bufferSubData'?(t,o,a,s,n)=>sent.push(Array.from(a.slice(s,s+n))):k==='shaderSource'?(h,s)=>src.push(s):k==='getProgramParameter'?()=>true:k===String(k).toUpperCase()?1:()=>({})})
  const row=covers=>{const a=look.makeAura(),f={i:14,x:[1,4,1],v:[0,0,0],charge:3e7,gather:true};for(let t=0;t<1;t+=1/60){a.begin();a.add({glow(){}},f,{at:f.x,hue:[1,.5,1.2],time:t,dt:1/60,grid:null,near:false,...covers})}a.draw({gl,VP:Array(16).fill(0),off:[0,0,0],W:9,H:9,gain:1},1);return sent.pop()}
  const air=row({}),ra=row({covers:true});assert.equal(air.length,12);assert.ok(air[11]<128);assert.deepEqual(ra.slice(0,11),air.slice(0,11));assert.ok(Math.abs(ra[11]-air[11]-128)<1e-4)
  const fire=src.find(s=>s.includes('uGain;uniform'));assert.match(fire,/if\(v2\.w>=128\.\)e\*=1\.-0\.\d+\*\(1\.-smoothstep\(0\.600,1\.300,length\(o-d\*dot\(o,d\)\)\)\)/) // nothing beyond 2.3 m
  assert.equal(readFileSync(new URL('./stage.mjs',import.meta.url),'utf8').split("covers:g.people?.[f.i]?.skin==='ra'").length,2)
})
