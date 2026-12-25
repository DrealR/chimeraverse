// Sound on any device. A phone, a headset and a laptop each run at their own rate, and
// no sound fault may ever stop the picture.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeEars} from './hear.mjs'
// A stand-in for the browser's sound, strict where the standard is strict: an echo only
// takes a buffer at the device's own rate.
function device(sampleRate,{breaks=null}={}){
  const dial=()=>{const p={value:0};for(const k of ['setTargetAtTime','setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime'])p[k]=v=>{assert.ok(Number.isFinite(v),k+' got '+v);p.value=v;return p};return p}
  const node=()=>{const n={connect(){},start(){},stop(){}};device.made?.push(n);for(const k of ['gain','frequency','detune','Q','threshold','ratio','attack','release','pan','playbackRate'])n[k]=dial();return n}
  return class{
    constructor(){this.sampleRate=sampleRate;this.state='running';this.currentTime=0;this.destination={};device.last=this}
    resume(){this.state='running'} close(){this.state='closed';return Promise.resolve()}
    createBuffer(channels,length,rate){const a=Array.from({length:channels},()=>new Float32Array(length));return {sampleRate:rate,length,duration:length/rate,getChannelData:c=>a[c],copyToChannel(d,c){a[c].set(d)}}}
    createGain(){return node()} createBiquadFilter(){return node()} createDynamicsCompressor(){return node()} createStereoPanner(){return node()} createBufferSource(){return node()}
    createOscillator(){if(breaks==='oscillator')throw Error('no oscillator here');return node()}
    createConvolver(){const n=node(),rate=this.sampleRate;Object.defineProperty(n,'buffer',{set(b){if(b.sampleRate!==rate)throw new DOMException(`The buffer sample rate of ${b.sampleRate} does not match the context rate of ${rate} Hz.`,'NotSupportedError')}});return n}
  }
}
const sky={height:10,speed:60,scale:1,pace:1,dt:.016}
const withDevice=(D,work)=>{const was=globalThis.AudioContext,back=()=>{globalThis.AudioContext=was};globalThis.AudioContext=D;let r;try{r=work()}catch(e){back();throw e}if(r?.then)return r.finally(back);back();return r}
test('held light has a voice while it is held, and none after',()=>withDevice(device(48000),()=>{
  const e=makeEars();e.start();const q={pitch:146.8,breath:.5,tune:.4,warning:.9,together:false,gain:1};assert.doesNotThrow(()=>{e.hum({...sky,seam:q});e.hum({...sky,seam:{...q,together:true,tune:1,warning:0}});e.hum({...sky,seam:null});e.hum(sky)})
}))
for(const rate of [8000,44100,48000,96000])test(`the ears wake on a device that runs at ${rate} Hz`,()=>withDevice(device(rate),()=>{
  const e=makeEars();e.start();assert.equal(e.awake,true);for(let i=0;i<5;i++)e.hum(sky);assert.ok(e.known>0,'it is learning its voices')
}))
test('a device whose sound will not build stays silent, and the picture goes on',()=>withDevice(device(48000,{breaks:'oscillator'}),()=>{
  const said=[],was=console.warn;console.warn=(...a)=>said.push(a.join(' '));try{
    const e=makeEars();assert.doesNotThrow(()=>e.start());assert.equal(e.awake,false)
    assert.doesNotThrow(()=>{e.hum(sky);e.mute(true);e.mute(false);e.near('step');e.ring([440]);e.play({type:'hit',at:[0,0,0],energy:1e6},{x:[0,0,0],v:[0,0,0],right:[1,0,0]})})
    assert.equal(device.last.state,'closed','it lets the device go');e.start();assert.equal(said.length,1,'it says so once')
  }finally{console.warn=was}
}))
test('no sound at all on the device is fine too',()=>withDevice(undefined,()=>{const e=makeEars();assert.doesNotThrow(()=>{e.start();e.hum(sky)});assert.equal(e.awake,false)}))
test('near someone who bears, every sound sinks but their own, and that one sinks in pitch',()=>withDevice(device(48000),()=>{
  device.made=[];const e=makeEars();e.start();const bus=device.made.filter(n=>n.gain.value===.62)[0],music={tension:0,silence:0,open:.5,root:101},notes=()=>device.made.map(n=>n.frequency.value),state={...sky,music};e.hum(state);const plain=notes(),rise=device.made.filter(n=>n.gain.value>0).length
  assert.equal(bus.gain.value,.62);assert.ok(plain.includes(101));e.hum({...state,keep:.25,pitch:.5});assert.ok(Math.abs(bus.gain.value-.155)<1e-12);assert.ok(notes().includes(50.5)&&!notes().includes(101),'the hum is lower');assert.equal(device.made.filter(n=>n.gain.value>0).length>=rise,true);e.hum(state);assert.equal(bus.gain.value,.62);device.made=null
}))

// The score plays on the sound's own thread. These devices can run it, and note what reached it.
const stage=()=>{const D=device(48000),post=[],made=[];const was=globalThis.AudioWorkletNode
  const plays=class extends D{constructor(){super();this.audioWorklet={addModule:async()=>{}}} createGain(){const n=super.createGain();made.push(n);return n} createOscillator(){const n=super.createOscillator(),go=n.start;n.start=t=>{if(t!==undefined)post.plucks=(post.plucks??0)+1;go(t)};return n}}
  globalThis.AudioWorkletNode=class{constructor(){this.port={postMessage:m=>post.push(m)}} connect(){} disconnect(){}}
  return {D:plays,post,made,close(){globalThis.AudioWorkletNode=was}}}
const {FULL}=await import('./arena.mjs'),bodies=(k=.5)=>({f:[{i:0,side:0,x:[0,90,0],v:[0,0,0],charge:FULL*k},{i:1,side:1,x:[40,90,0],v:[0,0,0],charge:FULL*.25}],phase:'fight',pace:1,time:1,wells:[],beams:[],seams:[]})
const ready=()=>new Promise(r=>setTimeout(r))
test('the score hears the real fight every picture: the light each one holds, the world, the height',async()=>{
  const st=stage();try{await withDevice(st.D,async()=>{const e=makeEars();e.start();await ready();e.hum({...sky,fight:bodies(),world:'bell'})
    const f=st.post.at(-1).feel;assert.deepEqual(f.charge,[.5,.25]);assert.equal(f.world,'bell');assert.equal(f.phase,'fight')
    e.hum({...sky,fight:bodies(),world:'bell',more:{friends:{n:2,r:.75}}});assert.deepEqual(st.post.at(-1).feel.friends,{n:.25,r:.75})})}finally{st.close()}
})
test('a blow reaches the score with the sound of it, and by the side it is told',async()=>{
  const st=stage();try{await withDevice(st.D,async()=>{const e=makeEars(),ear={x:[0,90,0],v:[0,0,0],right:[1,0,0]};e.start();await ready();const hit={type:'hit',at:[5,90,0],energy:9e6,by:4}
    e.play(hit,ear);e.play(hit,ear,1,1);e.hum({...sky,fight:bodies()});assert.deepEqual(st.post.at(-1).cues.map(c=>[c.type,c.by]),[['hit',-1],['hit',1]])})}finally{st.close()}
})
test('the score sinks too, near someone who bears, and comes back when they let go',async()=>{
  const st=stage();try{await withDevice(st.D,async()=>{const e=makeEars();e.start();await ready();const at=q=>{const was=st.made.map(n=>n.gain.value);e.hum({...sky,fight:bodies(),...q});return st.made.map((n,i)=>[was[i],n.gain.value])}
    at({});const loud=at({}).map(p=>p[1]),low=at({keep:.25}).map(p=>p[1]),back=at({}).map(p=>p[1]),score=loud.indexOf(1);assert.ok(score>=0,'the score stands at full');assert.equal(low[score],.25);assert.equal(back[score],1)})}finally{st.close()}
})
test('where the score plays, the old pulse rests; where it cannot, the old pulse goes on',async()=>{
  const st=stage();try{await withDevice(st.D,async()=>{const e=makeEars();e.start();await ready();st.post.plucks=0;for(let i=0;i<40;i++){device.last.currentTime+=.05;e.hum({...sky,fight:bodies()})}assert.equal(st.post.plucks,0)
    for(let i=0;i<40;i++){device.last.currentTime+=.05;e.hum(sky)}assert.ok(st.post.plucks>0,'with no fight to sing, the pulse is back')})}finally{st.close()}
  const old=device(48000),count={n:0},D=class extends old{createOscillator(){const n=super.createOscillator(),go=n.start;n.start=t=>{if(t!==undefined)count.n++;go(t)};return n}}
  await withDevice(D,async()=>{const e=makeEars();e.start();await ready();for(let i=0;i<40;i++){device.last.currentTime+=.05;e.hum({...sky,fight:bodies()})}assert.ok(count.n>0)})
})
test('the whole page is turned down to .44, so a big blow has room, and Sound off is still nothing',async()=>{
  const st=stage();try{await withDevice(st.D,async()=>{const e=makeEars();e.start();assert.equal(st.made[0].gain.value,.44);e.mute(true);assert.equal(st.made[0].gain.value,0);e.mute(false);assert.equal(st.made[0].gain.value,.44)})}finally{st.close()}
})
test('a hit strong enough breaks the song, the song goes on underneath, and it heals by itself',async()=>{
  const st=stage();try{await withDevice(st.D,async()=>{const e=makeEars(),ear={x:[0,90,0],v:[0,0,0],right:[1,0,0]};e.start();await ready();let own=-1;const song=()=>{e.hum({...sky,fight:bodies()});if(own<0)own=st.made.findIndex(n=>n.gain.value===1);return {gain:st.made[own].gain.value,cents:st.post.at(-1).feel.cents??0}},at=t=>{device.last.currentTime=t}
    at(1);const before=song();assert.deepEqual(before,{gain:1,cents:0});e.play({type:'hit',at:[6,90,0],energy:9e7,by:0},ear);at(1.1);const gone=song();assert.equal(gone.gain,0,'nothing at all for a moment')
    at(1.7);const torn=song();assert.ok(torn.gain>.5&&torn.gain<.8,`${torn.gain}`);assert.ok(torn.cents<-120,`${torn.cents}`);at(2.6);const healing=song();assert.ok(healing.cents>torn.cents);at(7);const well=song();assert.ok(well.gain>.99&&well.cents===0,JSON.stringify(well))
    assert.ok(st.post.every(m=>!m.stop),'nobody stopped it')})}finally{st.close()}
})
test('it breaks when the sound of the hit is there, not before, and small hits leave it whole',async()=>{
  const st=stage();try{await withDevice(st.D,async()=>{const e=makeEars(),ear={x:[0,90,0],v:[0,0,0],right:[1,0,0]};e.start();await ready();let own=-1;const song=t=>{device.last.currentTime=t;e.hum({...sky,fight:bodies()});if(own<0)own=st.made.findIndex(n=>n.gain.value===1);return st.made[own].gain.value};song(.01);device.last.currentTime=.02
    e.play({type:'dive',at:[0,90,170],energy:4e9},ear);assert.equal(song(.2),1,'the sound is still on its way');assert.equal(song(.62),0)
    song(20);for(let i=0;i<9;i++)e.play({type:'hit',at:[3,90,0],energy:8e5},ear);assert.ok(song(20.1)>.95);for(const energy of [NaN,-1,Infinity,'x',undefined])e.play({type:'hit',at:[3,90,0],energy},ear);assert.ok(song(20.2)>.95)})}finally{st.close()}
})
