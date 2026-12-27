import test from 'node:test'
import assert from 'node:assert/strict'
import {cast,frameAt} from '../harbor/casting.mjs'
import {kits} from '../harbor/outfit.mjs'
import {motion,movingFrame} from '../harbor/suspension.mjs'
import {games} from '../games.mjs'
import {parts,sort,frame,at,NAMES,BODIES,WORN,BAKED} from './poses.mjs'
import {limbs,posed,moveOf,MOVES,whole} from './moves.mjs'
const all=await cast(),dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k])),ours=[...Object.keys(BODIES),...Object.keys(WORN)]
const height=o=>{const p=parts(o).filter(Boolean).map(q=>q[1]);return Math.max(...p)-Math.min(...p)}
const blend=(o,[a,b,k])=>{const x=parts(o,a),y=parts(o,b);return x.map((p,i)=>p?p.map((v,q)=>v+(y[i][q]-v)*k):null)}
test('every robot has all the poses, behind the ones that were baked',()=>{for(const k of ours){const o=all[k];assert.equal(o.rows.length,(BAKED+NAMES.length)*o.joints*(o.matrix?12:8),k);assert(o.rows.every(Number.isFinite),k)}})
test('a blow moves a limb by at least a quarter of the body, on every robot',()=>{for(const k of ours)for(const m of MOVES){const a=parts(all[k],at(m.wind)),b=parts(all[k],at(m.hit)),far=Math.max(...a.map((p,i)=>p?dist(p,b[i]):0));assert(far>height(all[k])*.25,`${k} ${m.name} ${far.toFixed(2)}`)}})
test('nothing comes off: every arm and leg part keeps its distance from its own shoulder or hip',()=>{for(const k of ours){const o=all[k],n=WORN[k]??k,F=frame(all[n],n),P=parts(o);for(const name of ['jabR','kick','upper','axe']){const Q=parts(o,at(name));P.forEach((p,i)=>{const s=sort(p,BODIES[n]);if(!s||s==='top'||s==='hip'||s[0]==='a')return;const j=F['hip'+s.at(-1)],knee=F['knee'+s.at(-1)];if(p[1]>=knee[1])assert(Math.abs(dist(p,j)-dist(Q[i],j))<1e-3,`${k} ${name}`)})}}})
test('nine blows, nine different ones, and never the same twice',()=>{for(let i=0;i<30;i++){assert.equal(new Set(Array.from({length:9},(_,n)=>moveOf(i,n).name)).size,9);for(let n=0;n<40;n++)assert.notEqual(moveOf(i,n),moveOf(i,n+1))}})
test('in a real match limbs move between blows, nothing jumps, and it costs next to nothing',()=>{
 const g=games({seed:33,many:30,show:true}),robots=g.people.map((p,i)=>i).filter(i=>g.people[i].chassis?.kind==='shift'&&(g.people[i].chassis.index??9)<6||g.stats[i]?.morph&&i<30&&g.people[i].chassis?.kind==='shift')
 assert(robots.length>=4);const o=all.kestrel,H=height(o),last={};let used=new Set,worst=0,blows=0,far=0,spent=0,frames=0,flips=0,old=new Map
 for(let t=0;t<120*25;t++){g.step();if(t%2)continue
  for(const i of robots){const f=g.s.f[i],m=g.stats[i].morph;if(f.out)continue
   const b=motion(f,f.x,g.s.time,g.s.grid,m,0),c=performance.now(),l=limbs(f,b,m,g.s.time),row=posed(l,movingFrame(l?{...b,reach:0}:b,f,m,frameAt)),w=whole(f,g.s.time);spent+=performance.now()-c;frames++
   if(w.flip||w.spin)flips++
   if(l&&l[1]>=BAKED)used.add(l[1]);assert(row.every(Number.isFinite)&&row[2]>=0&&row[2]<=1&&row[0]<BAKED+NAMES.length)
   if(i===robots[0]||i===robots[1]){const P=blend(o,row);if(last[i]&&last[i].t===t-2&&m.wing+m.car<.0001&&last[i].up){const d=Math.max(...P.map((p,k)=>p?dist(p,last[i].P[k]):0));if(l)worst=Math.max(worst,d)}last[i]={P,t,up:m.wing+m.car<.0001}}
   if(f.swung&&old.get(i)!==f.swung.time){old.set(i,f.swung.time);blows++}}}
 assert(worst/H<.6,`a limb jumps ${(worst/H).toFixed(2)} of a body in one picture`)
 console.log(`# robots ${robots.length} blows ${blows} poses used ${used.size}/${NAMES.length} largest step ${(worst/H).toFixed(2)} of a body, whole turns in ${(100*flips/frames).toFixed(1)}% , ${(1000*spent/frames).toFixed(1)} us a body`)
 assert(blows>40);assert(used.size>=14,[...used].map(r=>NAMES[r-BAKED]).join());assert(spent/frames<.02)})
