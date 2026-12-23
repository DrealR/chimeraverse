import test from 'node:test'
import assert from 'node:assert/strict'
import {makeApart,clearOf} from './apart.mjs'
const over=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<29 // a mark is round and 29 px wide
test('two marks never cover each other, and marks far apart are left alone',()=>{const apart=makeApart(36,40,0);for(let i=0;i<400;i++){const a=[300+60*Math.sin(i*.11),200+50*Math.sin(i*.07)],b=[300+60*Math.cos(i*.09),200+50*Math.cos(i*.13)],[p,q]=apart(a,b);assert.ok(!over(p,q),`${p} ${q}`)}const [p,q]=apart([100,100],[300,100]);assert.deepEqual([p,q],[[100,100],[300,100]])})
test('they slide apart without a jump, also while one passes the other',()=>{const apart=makeApart(36,40,0);let was=null,worst=0;for(let i=0;i<=600;i++){const [p,q]=apart([200+i*.3,200],[290,203]);if(was)worst=Math.max(worst,Math.abs(p[0]-was[0]),Math.abs(q[0]-was[1]));was=[p[0],q[0]]}assert.ok(worst<6,'jumped '+worst.toFixed(1))})
test('words stand one above the other',()=>{const apart=makeApart(44,150,1),[p,q]=apart([300,200],[310,204]);assert.ok(Math.abs(p[1]-q[1])>=43.5&&p[0]===300&&q[0]===310)})
test('a word never lies on the other player\'s mark, and moves there without a jump',()=>{let was=null,worst=0;for(let y=0;y<=300;y+=1){const w=clearOf([300,y],[320,200]),mid=w[1]+56-200;if(was!==null)worst=Math.max(worst,Math.abs(w[1]-was));was=w[1];if(y>=130)assert.ok(mid>=41.5||mid<=-27,'covers at '+y+': '+mid)}assert.ok(worst<9,'jumped '+worst);assert.deepEqual(clearOf([300,150],[500,200]),[300,150])})
