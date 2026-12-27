// The dive in the real worlds, with the hands a pad and the keys hand over. SAY=1 prints what was measured.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {near} from './skyline.mjs'
const {hypot,max,min,floor}=Math,len=v=>hypot(...v),SAY=process.env.SAY,say=(...a)=>SAY&&console.log(...a),HOLD=.18,CELL=2,X=144,Z=144,SEA=[-3200,900]
function open({k=0,h=700,speed=220,at=SEA}={}){
  const w=worlds[k],a=arena({seed:w.seed,minds:[false,false],whole:true,drops:true,covers:true,things:true,dives:true,tempo:true,sizes:true,pours:true,might:true,grabs:true,force:true,seas:true,wakes:true,city:near(w.key,w.seed).grid,climb:{home:k,worlds}}),f=a.s.f[0],c=a.s.climb
  a.step([{...still,full:true},still]);c.atoms[0]=12;c.wings[0]=true;for(let i=0;i<30;i++)a.step([still,still]);a.climb().fly(0);f.x=[at[0],h,at[1]];f.v=[speed,0,0];f.p=f.v.map(v=>v*f.mass/Math.sqrt(1-(speed/1200)**2));f.was=null;a.s.f[1].x=[-17,20,0];f.charge=3e7;return {a,f,s:a.s,G:a.climb().state.G[0]}
}
// What the round button, the cross and the keys hand over, step by step. held: s. key: C or the space bar.
function hands({press=null,from=.1,held=1,boost=false,fill=false,key=false,lean=[1,0,0]}){let was=0;return t=>{
  const down=press&&t>=from-1e-9&&t<from+held,m=[...lean],on=[],jobs=[],way=press==='circle'?-1:1;if(boost)on.push('boost');if(fill)on.push('charge')
  if(key){if(down){m[1]=way;const l=len(m);return {...still,move:m.map(v=>v/l),boost,gather:fill,on:[way<0?'drop':'rise']}}return {...still,move:m,boost,gather:fill}}
  if(down){const n=t-from<HOLD?press==='circle'?'dodge':fill?'step':'jump':way<0?'drop':'rise';on.push(n);if(n!==was)jobs.push(n);was=n;if(n==='drop'||n==='rise')m[1]=way}else was=0
  return {...still,move:m,boost,gather:fill,jobs,on}}}
function go(g,secs,u,see){const row=[];for(let i=0;i<Math.round(secs*120);i++){g.a.step([u(i/120),still]);const q={t:(i+1)/120,h:g.f.x[1],v:len(g.f.v),up:g.f.v[1],x:[...g.f.x],said:g.s.events.filter(e=>e.by===0).map(e=>e.type)};row.push(q);if(see?.(q,g))break}return row}
const said=(row,type)=>row.some(q=>q.said.includes(type)),at=(row,t)=>row[min(row.length-1,Math.round(t*120)-1)]
for(const speed of [60,220,1000])test(`at ${speed} m/s the round button held for a second takes you down, and your speed comes along`,()=>{
  for(const o of [{},{boost:true},{fill:true},{key:true}]){
    const from=1500>speed*1.4?max(500,speed*1.2):speed,g=open({speed,h:from}),row=go(g,1.1,hands({press:'circle',...o})),e=row.at(-1),lost=from-e.h,came=at(row,.1).v,least=Math.min(...row.slice(12).map(q=>q.v))/came
    say(speed,JSON.stringify(o),'down',lost.toFixed(0),'m, slowest',(least*100).toFixed(0),'% of',came.toFixed(0),'then',e.v.toFixed(0));assert.ok(lost>max(30,speed*.35),`${JSON.stringify(o)}: ${lost.toFixed(0)} m`);assert.ok(least>.95,`${JSON.stringify(o)}: ${least.toFixed(2)}`);assert.ok(said(row,'tip'));assert.equal(said(row,'caught'),false)}
})
test('no jerk where the dodge becomes the dive',()=>{
  for(const speed of [220,1000]){const g=open({speed,h:900}),was=[];let worst=0,v=null;go(g,1,hands({press:'circle'}),q=>{if(v&&q.t>.12&&q.t<.6)worst=max(worst,len(g.f.v.map((c,i)=>c-v[i])));v=[...g.f.v];return false});say(speed,'most in one step',worst.toFixed(1),'m/s');assert.ok(worst<30,`${worst}`)}
})
test('short it is still the dodge: a step aside, the same height, and your speed after it',()=>{
  for(const speed of [60,220,1000]){const g=open({speed}),row=go(g,.5,hands({press:'circle',held:.1,boost:true,lean:[.6,0,.8]})),e=row.at(-1);say(speed,'aside',(e.x[2]-900).toFixed(1),'m, speed after',e.v.toFixed(0));assert.ok(said(row,'dodge')&&!said(row,'tip'));assert.ok(Math.abs(e.h-700)<6,`${e.h}`);assert.ok(e.v>speed*.93)}
})
test('the longer you hold the steeper it is, and let go you level out and keep the speed',()=>{
  const deep=[.4,.7,1.2].map(held=>{const row=go(open({speed:300,h:900}),3,hands({press:'circle',held})),steep=min(...row.map(q=>q.up/q.v));const e=at(row,held+1.4),came=at(row,.1).v;say(held,'s: steepest',(Math.asin(steep)*57.3).toFixed(0),'then',e.v.toFixed(0),'m/s at',e.h.toFixed(0),'m, rising',e.up.toFixed(0));assert.ok(Math.abs(e.up)<e.v*.06,`level again: ${e.up}`);assert.ok(e.v>came*.95,`${e.v}`);return steep});assert.ok(deep[0]>deep[1]&&deep[1]>deep[2]);assert.ok(deep[2]<-.98,'as far as straight down')
})
test('cross is the mirror, on a pad, on the keys, in a boost and while light comes in',()=>{
  for(const [speed,o] of [[220,{}],[220,{boost:true}],[1000,{}],[1000,{boost:true}],[220,{key:true}],[220,{fill:true,boost:true}]]){const row=go(open({speed,h:300}),1.1,hands({press:'cross',...o})),e=row.at(-1);say(speed,JSON.stringify(o),'up',(e.h-300).toFixed(0),'m at',e.v.toFixed(0));assert.ok(e.h-300>speed*.28,`${speed} ${JSON.stringify(o)}: ${(e.h-300).toFixed(0)} m`)}
})
test('held all the way it ends on the ground or in the sea, whatever the speed, and nobody goes through',()=>{
  for(const [speed,boost,x] of [[220,false,-100],[220,true,-248],[1000,true,-700]]){const g=open({speed,h:600,at:[x,20]}),grid=g.s.grid,row=go(g,4,hands({press:'circle',held:4,boost}),(q,g)=>{assert.ok(g.f.x[1]>0,`${g.f.x}`);assert.equal(grid.get(floor(g.f.x[0]/CELL+X/2),floor(g.f.x[1]/CELL),floor(g.f.x[2]/CELL+Z/2)),0,'not inside a wall');return q.said.includes('quake')}),e=row.at(-1);say('town',speed,boost,'ends at',e.x.map(v=>v.toFixed(1)).join(),'after',e.t.toFixed(2),'s');assert.ok(e.said.includes('quake'));assert.ok(Math.abs(e.x[0])<144&&row.at(-2).v>speed*.95,`${e.x} ${row.at(-2).v}`)}
  for(const speed of [220,1000]){const row=go(open({speed,h:450}),3,hands({press:'circle',held:3,boost:true})),e=row.at(-1);say('sea',speed,'ends at',e.h.toFixed(1),'m',e.v.toFixed(0),'m/s');assert.ok(said(row,'splash'));assert.ok(e.h>-80&&e.v<60,`${e.h} ${e.v}`)}
})
test('a fast dive loses momentum only after breaking through the last ledge',()=>{
  const g=open({speed:1000,h:600,at:[-712,20]}),row=go(g,4,hands({press:'circle',held:4,boost:true}),q=>q.said.includes('quake'))
  const hit=row.findIndex(q=>q.said.includes('break'))
  assert.ok(hit>0&&hit<row.length-1)
  assert.ok(row.slice(0,hit).every(q=>q.v>950&&q.h>0),'approach slowed before contact')
  assert.ok(row[hit].v<row[hit-1].v&&row[hit].v>0,'the ledge took part of the blow')
  assert.ok(row.at(-1).said.includes('quake')&&row.at(-1).v<row[hit].v&&row.every(q=>q.h>0))
})
test('the harbour channel takes a fast dive into water, and the quay throws you back',()=>{
  for(const [speed,x,water] of [[220,-170,true],[1000,-620,false]]){
    const g=open({speed,h:600,at:[x,20]}),row=go(g,4,hands({press:'circle',held:4,boost:true}),(q,g)=>{
      const wet=q.said.includes('splash'),stone=q.said.includes('break')&&q.said.includes('wave')
      if(!wet)assert.ok(q.h>0,'floor at '+q.x)
      return wet||stone||q.said.includes('quake')
    }),hit=row.at(-1),before=row.at(-2)
    say('harbour',speed,hit.said,hit.x,hit.up,before.v)
    assert.ok(before.up<-.95*speed)
    if(water){
      assert.ok(hit.said.includes('splash')&&g.f.sea.wet>0)
      assert.equal(g.s.climb.glow[0],0,'no flame under water')
    }else{
      assert.ok(hit.said.includes('break')&&hit.said.includes('wave'))
      assert.ok(hit.h>=1.49&&hit.up>0&&hit.v<before.v)
    }
  }
})
test('letting go a few metres above the sea does not light a fire',()=>{
  const g=open({speed:90,h:18})
  let maxGlow=0
  const row=go(g,2,hands({press:'circle',key:true,held:.1,lean:[0,0,0]}),q=>{
    maxGlow=max(maxGlow,g.s.climb.glow[0])
    return q.said.includes('splash')
  })
  say('low drop',row.at(-1).x,row.at(-1).said,maxGlow)
  assert.ok(said(row,'splash'))
  assert.equal(maxGlow,0)
})
test('it costs no light, and the same hands give the same dive',()=>{
  const once=o=>{const g=open({speed:220,h:600}),had=g.f.charge;const row=go(g,1.5,hands({press:'circle',...o}));return [had-g.f.charge,JSON.stringify(row.at(-1))]},[a,b]=[once({}),once({})],rest=(()=>{const g=open({speed:220,h:600}),had=g.f.charge;go(g,1.5,hands({}));return had-g.f.charge})();say('light',a[0].toFixed(0),'J, level flight',rest.toFixed(0));assert.equal(a[1],b[1]);assert.ok(a[0]<=rest+1)
})
