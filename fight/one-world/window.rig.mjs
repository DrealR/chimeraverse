// One pretend window with the real page in it, on a thread of its own, so that several can be open at the same time. They hear each other
// through a real BroadcastChannel. The one who opens them says when a picture passes and what is pressed (two.page.test.mjs).
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {fileURLToPath} from 'node:url'
if(!isMainThread&&workerData?.window)await inside(workerData)
async function inside({name,seed,build='2001-02-03-00-00-00z',town=0}){ // build: which version this page says it is
  await import('../first.mjs');const {openPage}=await import('../fakepage.mjs')
  // The channel, with bad luck on order: `bad` says what happens to the next message of a kind. Also counts how many were ever opened.
  const Real=globalThis.BroadcastChannel,bad=[],sent={};let opened=0,bytes=0
  globalThis.BroadcastChannel=class{constructor(n){opened++;this.c=new Real(n);this.c.onmessage=e=>this.onmessage?.(e);this.c.unref?.()}postMessage(m){sent[m.k]=(sent[m.k]??0)+1;const i=bad.findIndex(b=>b.k===m.k),b=i<0?null:bad.splice(i,1)[0];if(b?.how==='lost')return;if(b?.how==='late'){setTimeout(()=>this.c.postMessage(m),30);return}this.c.postMessage(m);if(b?.how==='twice')this.c.postMessage(m)}close(){this.c.close()}}
  const shelf=new Map;let writes=0;Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>shelf.get(k)??null,setItem:(k,v)=>{if(k==='chimera.path')writes++;shelf.set(k,String(v))},removeItem:k=>{shelf.delete(k)}},configurable:true})
  const page=openPage({search:'?open'});globalThis.location.href=`http://127.0.0.1:8080/b/${build}/fight/?open`;if(town)(await import('node:module')).registerHooks({load(url,about,next){const r=next(url,about);if(!url.endsWith('/fight/voyage.mjs'))return r;const was=String(r.source),now=was.replace('seed:4','seed:'+(4+town));if(now===was)throw new Error('The first town has another number now');return {...r,source:now}}}); // this window built its first town in another way
  await import('../play.mjs');const C=globalThis.chimera,O=globalThis.chimeraOurs;if(!C.door.inside)C.open()
  let clock=performance.now(),k=0,q=seed,held=new Set,sums=[],hooked=null,busy=true,hunt=false;performance.now=()=>clock
  const r=()=>{q=Math.imul(q^q>>>15,q|1);q^=q+Math.imul(q^q>>>7,q|61);return ((q^q>>>14)>>>0)/4294967296}
  const KEYS=['KeyW','KeyA','KeyS','KeyD','Space','KeyC','ShiftLeft','KeyF','KeyG','KeyZ','Digit5','KeyJ'],STROKES=[[[0,0,0],[1,0,.12]],[[1,0,0],[0,0,.12]],[[0,1,0],[0,0,.12]],[[0,0,0],[0,1,.12]]]
  // Hands that never tire, always the same ones for the same seed.
  function press(){if(!busy)return;if(hunt){if(!held.has('KeyW')){page.down('KeyW');held.add('KeyW')}if(k%9===0)C.strike(STROKES[Math.floor(r()*4)],null);if(k%50===0)C.strike(null,['beam','hurl'][Math.floor(r()*2)]);return} // hunt: straight at the other one
    if(k%7===0){const c=KEYS[Math.floor(r()*KEYS.length)];if(held.has(c)){page.up(c);held.delete(c)}else if(held.size<4){page.down(c);held.add(c)}}if(r()<.05)C.strike(STROKES[Math.floor(r()*4)],null);if(r()<.02)C.strike(null,['beam','well','hurl','step'][Math.floor(r()*4)])}
  const rest=()=>{for(const c of held)page.up(c);held.clear()}
  // After each step that two may have lived, the number of the whole world, every brick of it.
  function hook(){const p=O.peer;if(!p||p===hooked)return;hooked=p;const was=p.lived;p.lived=()=>{was();if(p.n()%60===0){sums.push([p.view().r,p.n(),O.sum(),C.arena.s.wins.join(' : ')]);if(watch){const q=O.pack();if(q){kept.set(p.n(),structuredClone(q));if(kept.size>6)kept.delete(kept.keys().next().value)}}}if(p.n()>=wanted&&wanted>=0&&!rows){const q=O.pack();if(q)rows={n:p.n(),...structuredClone(q)};else noted.add(O.why())}}}
  const view=()=>{const s=C.arena.s;return {name,on:O.on,guest:O.guest,said:O.said,state:O.peer?.state()??'out',view:O.peer?.view()??null,opened,sent,bytes,writes,me:C.body,here:C.here,trip:C.trip?.phase??'',tick:s.tick,time:s.time,round:s.round,wins:[...s.wins],birth:O.birth,phase:s.phase,far:Math.hypot(...s.f[0].x.map((v,i)=>v-s.f[1].x[i])),shell:s.f.map(f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)),x:s.f.map(f=>[...f.x]),minds:s.minds.map(m=>m===false?'hands':typeof m),caption:page.get('caption').textContent,free:globalThis.chimeraLook?.reins?.free??null,menu:C.padroom?O.options().map(o=>[o.name,o.on()]):[],sum:O.sum(),errors,sheet:globalThis.chimeraTogether?.at??null,told:globalThis.chimeraTogether?.said??''}}
  let wanted=-1,rows=null,watch=false;const kept=new Map,noted=new Set // the whole world as it was at one step, to see what is different when something is
  const errors=[],does={
    want({n}){wanted=n},watch(){watch=true},kept:({n})=>kept.get(n)??null,rows:()=>({rows,noted:[...noted]}),
    picture({n=1,drawn=false,dt=1/60}){for(let i=0;i<n;i++){k++;clock+=dt*1000;hook();press();if(drawn)C.one(dt);else C.run(dt)}const l=sums;sums=[];return l},
    share(){O.share()},join(){O.join()},leave(){O.leave()},key({code,on}){page[on?'down':'up'](code)},hands({on,at=false}){busy=on;hunt=at;rest()},bad(b){bad.push(...b.list)},view,
    send({text}){C.send(text);return page.say().slice(-2)},hide({on}){page.doc.hidden=on;page.doc.dispatchEvent(new Event('visibilitychange'))},
    close(){page.world.dispatchEvent(new Event('pagehide'))},spoil(){C.arena.s.f[1].charge+=1},
    worn({share}){for(const f of C.arena.s.f){const l=f.armour.cells;let n=l.reduce((n,c)=>n+(c>0),0);const want=Math.ceil(n*share);for(let i=l.length;i--&&n>want;)if(l[i]>0){l[i]=0;n--}}}, // both late in a fight, before anybody shares
    options:()=>O.options().map(o=>o.name),
    // The way between two computers: paste the link of the host, press a button of the sheet, break the Wi-Fi.
    async link({text}){const T=globalThis.chimeraTogether;if(T.at==='shut')page.click(T.button);T.field.value=text;await T.press('Go in')},async press({name}){await globalThis.chimeraTogether.press(name)},cut(){globalThis.chimeraTogether.door.cut()}
  }
  parentPort.on('message',async m=>{let out,error=null;try{out=does[m.what](m);if(out?.then)out=await out}catch(e){error=e.stack}parentPort.postMessage({id:m.id,out,error})})
  parentPort.postMessage({ready:true,view:view()})
}
// From outside: open one, and ask it things. Every answer comes when it is done.
export async function openWindow(name,seed,more={}){
  const w=new Worker(fileURLToPath(import.meta.url),{workerData:{window:true,name,seed,...more},stdout:false}),waits=new Map;let id=0,ready;const up=new Promise((go,no)=>{ready=go;w.once('error',no)})
  w.on('message',m=>{if(m.ready){ready(m.view);return}const q=waits.get(m.id);waits.delete(m.id);m.error?q.no(new Error(name+': '+m.error)):q.go(m.out)});w.on('error',e=>{for(const q of waits.values())q.no(e)})
  const begun=await up,ask=(what,more={})=>new Promise((go,no)=>{waits.set(++id,{go,no});w.postMessage({id,what,...more})})
  return {name,begun,ask,view:()=>ask('view'),async end(quiet=false){if(!quiet){await ask('close');await new Promise(r=>setTimeout(r,30))}await w.terminate()}}
}

// Several of them on one table. go(seconds): everybody's pictures pass together, each at the speed of its own screen (per: 1 is 60 a second,
// 2 is 30). Every half second of the fight the number of the whole world is taken in every window, and the same step must give the same number.
// Drawing the real picture without a screen takes seconds, so it is done only where a test asks: `drawn`.
export function stage(t){
  const nap=ms=>new Promise(r=>setTimeout(r,ms)),truth=new Map(),wrong=[],scores=[],t0=Date.now();let open=[],compared=0,k=0
  const say=(...a)=>console.log(Math.round((Date.now()-t0)/1000)+' s',...a)
  async function go(seconds,{slow=false,drawn=false}={}){
    for(let i=0;i<seconds*60;i++){k++
      const on=open.filter(w=>k%w.per===0),l=await Promise.all(on.map(w=>w.ask('picture',{dt:w.per/60,drawn:drawn&&i<2})))
      l.forEach((sums,j)=>{for(const [r,n,h,score] of sums){const was=truth.get(n);if(was===undefined)truth.set(n,[h,on[j].name,r,score]);else if(was[1]!==on[j].name){compared++;scores.push([n,was[3],score]);if(was[0]!==h)wrong.push([on[j].name,was[1],n])}}})
      if(slow)await nap(12);else if(i%4===0)await nap(0)
    }
  }
  const all=[];t.after(()=>Promise.all(all.map(w=>w.end(true)))) // whatever went wrong, no window stays open
  const views=()=>Promise.all(open.map(w=>w.view())),until=async(ok,seconds=6)=>{for(let i=0;i<seconds*4;i++){await go(.25,{slow:true});if(ok(await views()))return true}return false}
  return {go,views,until,say,wrong,truth,scores,compared:()=>compared,set:(...l)=>{open=l},async enter(name,seed,per=2,more){const w=await openWindow(name,seed,more);w.per=per;open.push(w);all.push(w);return w}}
}
