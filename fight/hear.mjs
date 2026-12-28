// The ears. Turns what happened into sound at the right moment, side and pitch,
// with a room of air around it that thins as you climb.
import {voice,hear,crowd,bed,matName,tune,RATE,BEAT} from './sound.mjs'
import {AIR} from './clash.mjs'
import {TRIM,slider,makeStack} from './mix.mjs'
import {makeRadio} from './radio.desk.mjs'
import {band} from './score.mjs'
import {whole,strike,hear as broken_} from './crack.mjs'
const {min,max,exp,log,random,floor,abs}=Math
let level=1
export const LOUD=.44 // three decibels lower than it was; the whole page, low enough that a big blow does not go past full scale
const broken=['break','pelt','land','crash','crumble','groan','topple','fall','hurl','throw'],plain=['swing','rush','hit','spring','soak','clash','guard','sunder','miss','boom','sonic','splash','beam','mirror','burn','well','collapse','step','arrive','win','mend','ready',
  'draw','gather','brink','crackle','tremor','bond','give','wish','alone','ask','gift','scatter','release','tag','pair','join','part','set','spill','pick','pact','unbound','saber-out','saber-land','saber-call','saber-back','hand-off',...['open','join','leave','overheat','cool','warning','together','reached','burst','away','fade'].map(n=>'seam-'+n)]
const mats=['glass','stone','steel','cedar','bronze','paper']
export const wanted=()=>[...['hit','clash','boom','swing','rush','spring','guard','soak','sonic'].map(n=>[n,'']),...mats.flatMap(m=>['break','crumble'].map(n=>[n,m])),...plain.filter(n=>!['hit','clash','boom','swing','rush','spring','guard','soak','sonic'].includes(n)).map(n=>[n,'']),...mats.flatMap(m=>broken.filter(n=>n!=='break'&&n!=='crumble').map(n=>[n,m]))]
import {heard,voiced,isUnder} from './under-laws.mjs'
const same={pour:'release',wind:'gather',loaded:'brink',spilt:'seam-overheat','will-pull':'gather','will-push':'gather','will-bear':'tremor',call:'saber-call','saber-taken':'saber-back','hand-back':'saber-back'} // what happens to a saber or a hand, in the voice it shares
const COVERED={glass:{type:'crumble',mat:1},water:{type:'splash',speed:60},metal:{type:'land',mat:5},sand:{type:'crumble',mat:6},wood:{type:'land',mat:2}} // what stays on somebody sounds like what it is
const BREAKS=new Set(['hit','blast','spring','sunder','clash','dive','slam','collapse','pair','release','burn','mirror','seam-reached','seam-burst','seam-away']) // what can crack the music, if it is strong enough (crack.mjs)
const joules=e=>Number.isFinite(e.energy)?e.energy:e.mass>0&&e.speed>0?.5*e.mass*Math.pow(e.speed,2):0
const often=new Set(['swing','hit','break','land','pelt','boom']),size={energy:9e6,speed:230,blocks:260,tall:70}
const BUS=.62 // what happens in the world, before the whole page is turned down
export function makeEars(){const going=new Set
  let hitRoom=null,tuneRoom=null,ctx=null,bus,dull,wet,master,fx=null,played=null,tunes=null,beds=null,beat=0,next=0,heat=0,on=true;let crack=whole(),blows=[],mend=null;const bank=new Map(),ok=crowd(),queue=[]
  const radio=makeRadio({tell:()=>api.radio.onchange?.()}),stack=makeStack();let mix={music:8,effects:8}
  const key=(n,m,v)=>n+'/'+m+'/'+v,store=(k,data)=>{const b=ctx.createBuffer(1,data.length,RATE);b.copyToChannel(data,0);bank.set(k,b)}
  const loop=(seconds,make)=>{const b=ctx.createBuffer(1,seconds*RATE,RATE),d=b.getChannelData(0);make(d);const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.start();return s}
  // Sound is a guest in the picture. If a device cannot build it, the fight goes on in silence.
  let silent=false;const awake=()=>!!ctx&&!!beds&&ctx.state==='running'
  function start(){
    if(silent)return;if(beds){ctx.resume();radio.wake();return}
    const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return
    try{build(A)}catch(e){silent=true;console.warn('Sound could not start here, so the fight is silent.',e.name+': '+e.message);const old=ctx;ctx=master=beds=null;old?.close()?.catch?.(()=>{})}
  }
  function build(A){
    ctx=new A({latencyHint:'interactive'});master=ctx.createGain();hitRoom=ctx.createGain();tuneRoom=ctx.createGain();tuneRoom.apart=true;master.gain.value=on?LOUD*level:0;const press=ctx.createDynamicsCompressor();press.threshold.value=-15;press.ratio.value=5;press.attack.value=.004;press.release.value=.18;dull=ctx.createBiquadFilter();dull.type='lowpass';dull.frequency.value=19000;bus=ctx.createGain();bus.gain.value=BUS
    // the air's own echo: noise that dies away, darker as it goes. An echo only takes the
    // device's own rate, and a phone, a headset and a laptop all differ.
    const rate=ctx.sampleRate,n=floor(rate*2.1),ir=ctx.createBuffer(2,n,rate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let y=0;for(let i=0;i<n;i++){const t=i/n,k=.75*exp(-3*t)+.04;y+=((random()*2-1)-y)*k;d[i]=y*exp(-5.2*t)*min(1,i/(rate*.01875))}}
    const room=ctx.createConvolver();room.buffer=ir;wet=ctx.createGain();wet.gain.value=.24;bus.connect(dull);bus.connect(wet);wet.connect(room);room.connect(dull);dull.connect(press);fx=ctx.createGain();fx.gain.value=TRIM*slider(mix.effects);press.connect(fx);fx.connect(hitRoom);hitRoom.connect(master);if(tuneRoom.apart)tuneRoom.connect(master);master.connect(ctx.destination);played=radio.build(ctx,tuneRoom)
    const bedOf=(source,type,f,q)=>{const b=ctx.createBiquadFilter(),g=ctx.createGain();b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;source.connect(b);b.connect(g);g.connect(source===chord?played:press);return {f:b.frequency,g:g.gain}}
    const hiss=loop(4,d=>{for(let i=0;i<d.length;i++)d[i]=random()*2-1;for(let i=0;i<4000;i++){const t=i/4000;d[i]=d[i]*t+d[d.length-4000+i]*(1-t)}}),deep=loop(6,d=>{let y=0;for(let i=0;i<d.length;i++){y+=((random()*2-1)-y)*.02;d[i]=y*4}for(let i=0;i<9000;i++){const t=i/9000;d[i]=d[i]*t+d[d.length-9000+i]*(1-t)}})
    const chord=ctx.createGain();for(const [hz,g,w] of [[73.416,.5,.07],[110,.34,.11],[146.83,.30,.05],[174.61,.18,.13],[220,.16,.09],[293.66,.09,.17]])for(const c of [-3,4]){const o=ctx.createOscillator(),a=ctx.createGain(),l=ctx.createOscillator(),m=ctx.createGain();o.type='triangle';o.frequency.value=hz;o.detune.value=c;a.gain.value=g*.4;l.frequency.value=w;m.gain.value=g*.22;l.connect(m);m.connect(a.gain);o.connect(a);a.connect(chord);o.start();l.start()}
    const push=ctx.createOscillator(),push2=ctx.createOscillator(),pg=ctx.createGain();push.type='sawtooth';push2.type='sawtooth';push2.detune.value=9;pg.gain.value=.5;push.connect(pg);push2.connect(pg);push.start();push2.start()
    // Held light sings with the notes of whoever pushes. Out of tune it beats against itself.
    const seamIn=ctx.createGain();seamIn.gain.value=.5;const low=ctx.createOscillator(),one=ctx.createOscillator(),two=ctx.createOscillator();low.type='sine';one.type='sawtooth';two.type='sawtooth';for(const o of [low,one,two]){o.connect(seamIn);o.start()}
    // Light being drawn in climbs with the one who draws it. At the top there is only one thin high note.
    const riseIn=ctx.createGain();riseIn.gain.value=.5;const root=ctx.createOscillator(),fifth=ctx.createOscillator(),thin=ctx.createOscillator(),thinIn=ctx.createGain();root.type='sawtooth';fifth.type='sawtooth';thin.type='sine';thinIn.gain.value=.5;for(const o of [root,fifth]){o.connect(riseIn);o.start()}thin.connect(thinIn);thin.start()
    beds={rise:bedOf(riseIn,'lowpass',180,2.2),root,fifth,thin,thinBed:bedOf(thinIn,'lowpass',6000,.3),seam:bedOf(seamIn,'lowpass',400,1.1),low,one,two,wind:bedOf(hiss,'bandpass',300,.7),city:bedOf(deep,'lowpass',240,.5),orbit:bedOf(chord,'lowpass',1500,.4),engine:bedOf(pg,'lowpass',160,1.4),push,push2};next=ctx.currentTime+.1
    const veil=ctx.createBiquadFilter();veil.type='lowpass';veil.frequency.value=18000;veil.connect(played);mend=veil.frequency
    tunes=band(ctx,veil) // the score, on the sound's own thread. Where it cannot run, the chord and the pulse below go on
    learn()
  }
  // Make the voices away from the picture if the browser allows it, else a few at a time.
  function learn(){
    for(const [n,m] of wanted())for(let v=0;v<(often.has(n)?3:1);v++)queue.push([n,m,v]);queue.sort((a,b)=>a[2]-b[2])
    try{const w=new Worker(new URL('./voices.mjs',import.meta.url),{type:'module'});let heard=false
      w.onmessage=e=>{heard=true;const [n,m,v,a]=e.data;store(key(n,m,v),a);if(bank.size>=queue.length)w.terminate()};w.onerror=()=>{if(!heard)learn.slow=true};for(const [n,m,v] of queue)w.postMessage([n,m,v,size]);return}catch{}
    learn.slow=true
  }
  const pluck=(hz,at,gain,long=.22,type='triangle',out=bus)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain,at+.006);g.gain.exponentialRampToValueAtTime(.0004,at+long);o.connect(g);g.connect(out);o.start(at);o.stop(at+long+.03)},pulse=(hz,at,gain,long,type)=>pluck(hz,at,gain,long,type,played)
  const api={radio,levels(v){mix={...mix,...v};if(fx)fx.gain.setTargetAtTime(TRIM*slider(mix.effects),ctx.currentTime,.05)},get levelled(){return {...mix}},
    start,room({music=1,hits=1,tau=.05}={}){if(!ctx)return;const t=ctx.currentTime,go=(q,v)=>{if(q&&[v,tau].every(Number.isFinite))q.gain.setTargetAtTime(Math.max(0,v),t,Math.max(.005,tau))};go(hitRoom,hits);go(tuneRoom,tuneRoom.apart||!(hits>0)?music:music/hits)},get desk(){return ctx?{ctx,into:master}:null},rest(v){radio.rest(v||!on);if(ctx)(v?ctx.suspend():ctx.resume()).catch(()=>{})},get awake(){return awake()},get on(){return on},get going(){return going.size},drop(){if(ctx){const t=ctx.currentTime;for(const {s,g} of going)try{g.gain.setTargetAtTime(0,t,.015);s.stop(t+.09)}catch{}}going.clear();crack=whole();blows=[]},get known(){return bank.size},
    mute(m){on=!m;radio.rest(m);if(master)master.gain.setTargetAtTime(on?LOUD*level:0,ctx.currentTime,.05)},
    volume(v){level=Math.max(0,Math.min(1,+v||0));if(master)master.gain.setTargetAtTime(on?LOUD*level:0,ctx.currentTime,.05)}, // 0 to 1, from the pause page
    // `side` is whose blow it is to the score, 0 for the one you fly and 1 for the rival, where the event counts bodies.
    play(event,ear,pace=1,side){
      if(!awake())return false;if(BREAKS.has(event?.type)&&joules(event)>0&&ear){const metres=Math.hypot(...event.at.map((v,k)=>v-ear.x[k]));if(Number.isFinite(metres))blows=[...blows,{joules:joules(event),metres,at:ctx.currentTime+min(3,metres/AIR/max(.15,pace))}].slice(-24)}
      event=voiced(event);if(event?.type==='dive')event={...event,type:'collapse'};else if(event?.type==='slam')event={...event,type:'crash'};else if(event?.type==='lift')event={...event,type:event.kind==='rubble'?'crumble':'groan'};else if(event?.type==='fling'&&event.kind)event={...event,type:'hurl',mat:event.mat??5};else if(event?.type==='covered')event={...event,...COVERED[event.kind]};else if(event?.type==='shards')event={...event,type:'break',mat:1};else if(event?.type==='ring')event={...event,type:'saber-land',speed:36};else if(same[event?.type])event={...event,type:same[event.type]} // a body driven into the ground, and one dragged through a wall
      tunes.cue(side===undefined?event:{...event,by:side},ear,pace);const c=heard(hear(event,ear),isUnder(event),ear?.wet===true);if(!c||c.gain<.012)return false
      const m=broken.includes(c.name)?matName(event.mat):'',kinds=often.has(c.name)?3:1,b=bank.get(key(c.name,m,floor(random()*kinds)))??bank.get(key(c.name,m,0));if(!b)return false
      const at=ctx.currentTime+min(3,c.late/max(.15,pace));if(!ok(c.name,m,at,b.duration))return false
      if(event.energy>1e6||event.type==='clash')heat=min(1,heat+.22);else heat=min(1,heat+.02)
      const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner?ctx.createStereoPanner():null;s.buffer=b;s.playbackRate.value=c.play*max(.4,Math.pow(pace,.5));f.type='lowpass';f.frequency.value=c.dull;g.gain.value=stack.take(at,c.gain);s.connect(f);f.connect(g);if(p){p.pan.value=c.side*.85;g.connect(p);p.connect(bus)}else g.connect(bus);s.start(at);const one_={s,g};going.add(one_);s.onended=()=>going.delete(one_);return true},
    // One soft, private sound for a thing you did yourself, with no distance in it.
    near(name,gain=.5){if(awake()){const b=bank.get(key(name,'',0));if(b){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=gain;s.connect(g);g.connect(bus);s.start()}}},
    // Soft notes, always ready, for the moment a place becomes yours.
    ring(notes,gain=.09,gap=.11,long=2.6){if(awake())notes.forEach((hz,i)=>{const at=ctx.currentTime+.01+i*gap;pluck(hz,at,gain,long,'sine');pluck(hz*2.76,at,gain*.22,long*.3,'sine')})},
    hum(state){ // called every picture
      if(!awake())return;if(learn.slow&&queue.length){const [n,m,v]=queue.shift();if(!bank.has(key(n,m,v)))store(key(n,m,v),voice(n,{...size,mat:m||undefined},v*7+3))}
      const b=bed(state),t=ctx.currentTime,{chalk=0,dawn=0,real=1}=state.door??{},to=(p,v,k=.09)=>p.setTargetAtTime(v,t,k);const lean=min(1,max(0,((state.music?.tension??0)-.45)/.4))*real,hush=(state.music?.silence??0)*real,open=(state.music?.open??0)*real,sung=tunes.on&&!!state.fight,away=radio.score<.5;radio.step({level:mix.music,speed:state.speed,sounding:stack.at(t),open:real*(1-chalk)*(state.keep??1),wet:state.wet,out:state.out,slow:state.pace<.5});for(const q of blows)if(q.at<=t)crack=strike(crack,{...q,t});blows=blows.filter(q=>q.at>t);const song=broken_(crack,t);to(mend,song.cut,.03);if(sung){tunes.tell(state.fight,{world:state.world,height:state.height,...state.more,...(song.cents<0?{cents:song.cents}:null)});tunes.level(real*(1-chalk)*(state.keep??1)*song.gain*radio.score,song.gap?.012:.05)}const rub=(state.keep??1)*chalk*(.35+.65*abs(Math.sin(t*19)*Math.sin(t*7.3)))*.05,lit=real*(1-chalk);to(beds.wind.g,b.wind*1.1*lit*(1-.85*hush)+rub);to(beds.wind.f,b.windHz*lit+3600*(1-lit));to(beds.city.g,b.city*1.5*real*(1-.9*hush));to(beds.orbit.g,(sung||away?0:b.orbit*.62+(state.keep??1)*(.035+.10*lean*(1-hush)))*real+.34*dawn*dawn,dawn>0?.09:.4);to(beds.orbit.f,dawn>0?260+4600*Math.pow(dawn,3):1500);to(beds.engine.g,b.engine*.16*real);to(beds.engine.f,120+state.speed*1.5);to(beds.push.frequency,b.engineHz);to(beds.push2.frequency,b.engineHz*1.5);to(dull.frequency,min(b.muffle,state.pace<.5?1500:19000,state.lid??19000),.05);to(wet.gain,.10+.22*b.air)
      to(bus.gain,BUS*(state.keep??1),.12);const q=state.seam;to(beds.seam.g,q?q.gain*(.10+.13*q.breath)*(q.together?.7:1):0,q?.06:.25)
      if(q){to(beds.seam.f,220+900*q.breath+1500*q.warning+(q.together?900:0),.05);to(beds.low.frequency,q.pitch/2);to(beds.one.frequency,q.pitch);to(beds.two.frequency,q.pitch*1.5*(1+.028*(1-q.tune)+.03*q.warning*Math.sin(t*31)));heat=max(heat,.35)}
      to(beds.rise.g,.15*open*(.4+.6*lean)*(1-hush),open?.12:.2);to(beds.rise.f,160+420*open+2400*lean*open,.12);to(beds.thinBed.g,.05*hush,.08)
      if(state.music){const n=state.music.root*(state.pitch??1);to(beds.root.frequency,n*(1+.5*open*lean),.3);to(beds.fifth.frequency,n*1.5*(1+.5*open*lean),.3);to(beds.thin.frequency,n*12,.05);heat=max(heat,.8*lean*open)}
      heat*=exp(-(state.dt??.016)*.22);const drum=1-.92*hush
      // a pulse under the fight, always in the same key as the things that ring
      if(next<t-.25)next=t+.01;while(next<t+.12){const i=beat++;if(real<.9||sung||away){next+=BEAT/2;continue}const pluck=pulse,bar=floor(i/16)%4,root=[73.416,87.307,65.406,98][bar],air=b.air
        if(i%4===0)pluck(root/2,next,(.10+.16*heat)*(.3+.7*air)*drum,.34,'sine');if(heat>.18&&i%2===1)pluck(root*[2,3,4,3][(i>>1)%4],next,(.028+.05*heat)*drum,.16);if(lean*open>.45&&hush<.5)pluck(root*2*(1+i%4)/2,next+BEAT/4,.03*lean*open,.09);if(i%16===[0,6,10,14][i%4]||(1-air)>.5&&i%8===3)pluck(tune(root*[4,6,8,5.3][(i>>2)%4]),next,.05*drum,1.1,'sine');next+=BEAT/2}
    }}
  return api
}
