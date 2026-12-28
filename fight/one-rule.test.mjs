import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {RULE} from './one-rule.mjs'
import {arena} from './arena.mjs'
import {CELL,X,Z} from './city.mjs'
import {worlds} from './voyage.mjs'
import {near as townOf} from './skyline.mjs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const plain=t=>t.replace(/^\s*\/\/.*$/gm,'')
const calls=t=>[...t.matchAll(/(?<![\w.])(?<!function )arena\(/g)].map(m=>{let d=0,i=m.index+5;const from=i;for(;i<t.length;i++){if('{(['.includes(t[i]))d++;else if('})]'.includes(t[i])&&--d===0)break}return t.slice(from,i+1)}).filter(c=>/\b(seed|minds|fighters)\b/.test(c))
// One call can hold two fights, this or that: training?{...}:{...}. Each of them is asked.
const fights=c=>{const out=[];let d=0,from=-1;for(let i=1;i<c.length-1;i++){if('{(['.includes(c[i])){if(d++===0&&c[i]==='{')from=i}else if('})]'.includes(c[i])&&--d===0&&from>=0){out.push(c.slice(from,i+1));from=-1}}return out}
// Who asks for the laws by name, or is not a fight at all.
const OWN={'games/games.mjs':'the field turns the same laws on by number, see below','games/tour.law.mjs':'the way between two cities: no walls and no beams there',
 'awaken.world.mjs':'stands beside a fight and reads it; brings a small one only for its own checks','girls.mjs':'three bodies to draw, nobody fights','standing.mjs':'bodies to draw, nobody fights','./beam/shooter.mjs':'a pretend player for the tests of the beam','./say/road.mjs':'an empty town for the tests of the words'}
const files=(dir,at='')=>readdirSync(new URL(dir,import.meta.url),{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(dir+e.name+'/',at+e.name+'/'):/\.mjs$/.test(e.name)&&!/test|rig|pretend/.test(e.name)?[[at+e.name,dir+e.name]]:[])
test('Given every place that starts a fight, When it is read, Then it has the one rule or says why not',()=>{
 const seen=[];for(const [name,path] of [...files('./'),...files('../two/','two/')]){if(name==='arena.mjs')continue
  for(const c of calls(plain(read(path)))){seen.push(name);if(OWN[name]||OWN['./'+name])continue
   assert.ok(fights(c).length,name+' starts a fight this test cannot read: '+c.slice(0,90))
   for(const p of fights(c)){assert.ok(p.startsWith('{...RULE,'),name+' starts a fight of its own: '+p.slice(0,90));for(const k of Object.keys(RULE))assert.ok(!new RegExp('\\b'+k+':false').test(p),name+' turns off '+k)}}}
 assert.ok(seen.filter(n=>n==='play.mjs').length>=3&&seen.includes('two/match.mjs')&&seen.includes('games/games.mjs'),seen.join())
 assert.match(read('./games/page.mjs'),/contest:2/);assert.match(read('./games/page.mjs'),/walls:2/)})
// The open city, with the sky over it that you can climb out of: the start everybody walks into.
const flung=rule=>{const a=arena({...rule,seed:4,minds:[false,false],climb:{home:0,worlds},whole:true,might:true,grabs:true,dives:true,force:true,wakes:true,city:townOf(worlds[0].key,worlds[0].seed).grid}),{s}=a,f=s.f[0],g=s.grid
 // A wall at body height with open air before it, found and not written down, so a rebuilt town keeps the test.
 const solid=(x,y,z)=>g.get(x,y,z)>0;let at=null;for(let y=6;y<14&&!at;y++)for(let z=20;z<Z-20&&!at;z++)for(let x=20;x<X-20&&!at;x++)if(solid(x,y,z)&&solid(x,y+1,z)&&solid(x,y-1,z)&&![1,2,3,4,5,6].some(k=>solid(x-k,y,z)||solid(x-k,y+1,z)||solid(x-k,y-1,z)))at=[x,y,z]
 assert.ok(at,'this town has a wall');f.x=[(at[0]-X/2-3)*CELL,(at[1]+.5)*CELL,(at[2]-Z/2+.5)*CELL];f.v=[70,0,0];f.p=[70*f.mass,0,0];f.down=3;let went=0,broke=0
 for(let i=0;i<120;i++){a.step();went=Math.max(went,f.through??0);for(const e of s.events)if(e.type==='break')broke++}
 return {went,broke,x:f.x.map(n=>+n.toFixed(6))}}
test('Given the open city, When a blow throws somebody at a wall, Then they go through it, every time the same way',()=>{
 const now=flung(RULE);assert.ok(now.went>0,'went through: '+JSON.stringify(now));assert.deepEqual(now,flung(RULE))})
test('Given the one rule, When the same duel runs twice for thirty seconds, Then both are the same, bit for bit',()=>{
 const run=()=>{const a=arena({...RULE,seed:5,tempo:true,sizes:true,pours:true,drops:true,covers:true,minds:[true,true]});for(let i=0;i<3600;i++)a.step();return JSON.stringify(a.s.f.map(f=>[f.x,f.v,f.charge]))};assert.equal(run(),run())})
