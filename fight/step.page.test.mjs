// "Step behind them" in the open world, with a pretend controller and the whole page around the fight.
// On foot the body used to keep the speed of the rush: from 40 m it was 160 m past them half a second later, from 90 m more than 260 m.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const here=existsSync(new URL('./play.mjs',import.meta.url))&&existsSync(new URL('./fakepage.mjs',import.meta.url)),skip=!here&&'it needs the fight around it'
const {openPage}=here?await import('./fakepage.mjs'):{},{AT,COUNT}=await import('./padmap.mjs')
const pad=(on=[],axes=[0,0,0,0])=>({connected:true,index:0,timestamp:0,id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',mapping:'standard',axes,buttons:Array.from({length:COUNT},(_,i)=>({pressed:on.includes(i),value:+on.includes(i)}))})
const gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),HALF=60 // steps of the law in half a second
let n=0
async function open(){
  const page=openPage({search:'?open',touch:false,wide:1280,tall:720});let held=pad();globalThis.navigator.getGamepads=()=>[held];await import('./play.mjs?step='+n++);const g=globalThis.chimera,s=()=>g.arena.s
  const run=(k,on=[],each=()=>{})=>{held=pad(on);for(let i=0;i<k;i++){if(!(i&1))g.pad();g.one(1/120);each()}}
  g.open();run(4);for(let i=0;i<900&&s().phase!=='fight';i++)run(1);run(2,[2]);run(4);run(220,[AT.down]);run(100);run(200,[AT.right]);run(60);assert.equal(s().climb?.mood,'fight','it starts as a fight in the open world');s().minds[1-g.me]=false
  return {page,g,run,me:()=>s().f[g.me],foe:()=>s().f[1-g.me],events:()=>s().events.filter(e=>e.by===g.me).map(e=>e.type)}
}
// One step from `far` metres. What comes back: how far from them, and how far from where they were, when you arrive and half a second later.
async function step(opener,far,{air=false}={}){
  const {page,g,run,me,foe,events}=await open();try{
    const from=[...me().x];g.arena.arms()?.settle?.();for(const f of g.arena.s.f){f.charge=4e7;f.down=0;f.v=[0,0,0];f.p=[0,0,0]}
    if(air){me().x=[-far/2,140,0];foe().x=[far/2,140,0];run(6)}else{foe().x=[from[0]+far,from[1]+1,from[2]];run(60)} // both on their feet
    let went=false,there=-1,t=0,was=null,at=0;const see=()=>{t++;const e=events();if(e.includes('step'))went=true;if(e.includes('arrive')&&there<0){there=t;was=[...foe().x];at=gap(me().x,was)}}
    run(12,[opener],see);run(14,[opener,AT.cross],see);for(let i=0;i<60&&there<0;i++)run(1,[opener],see);assert.ok(went,'the step began');assert.ok(there>0,'and it arrived');while(t<there+HALF)run(1,[],see)
    return {at,later:gap(me().x,foe().x),past:gap(me().x,was)}
  }finally{page.close()}
}
for(const [name,opener] of [['L2 and Cross',AT.l2],['L1 and Cross',AT.l1]])for(const far of [40,90])test(`${name}, ${far} m away: half a second after you arrive you are still beside them`,{skip},async()=>{
  const q=await step(opener,far);assert.ok(q.at<12,`arrived ${q.at.toFixed(1)} m from them`);assert.ok(q.later<12,`half a second later ${q.later.toFixed(1)} m from them`)
})
test('in the air, before you ever flew, you stay where they were too',{skip},async()=>{const q=await step(AT.l2,90,{air:true});assert.ok(q.at<12&&q.past<12,`${q.at.toFixed(1)} m, then ${q.past.toFixed(1)} m`)})
test('from 200 m it still gets there, so it need not refuse',{skip},async()=>{const q=await step(AT.l2,200);assert.ok(q.at<12&&q.later<12,`${q.at.toFixed(1)} m, then ${q.later.toFixed(1)} m`)})
