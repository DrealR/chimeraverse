// Growing, for two who have no blade. Once the first Super Atom one of them won made `grow` call itself without end.
import test from 'node:test';import assert from 'node:assert/strict'
import {arena} from './arena.mjs';import {worlds} from './voyage.mjs';import {near} from './skyline.mjs';import {mind} from './minds.mjs';import {room} from './room.mjs'
const ALL={pours:true,whole:true,might:true,grabs:true,dives:true,force:true,covers:true,things:true,seas:true,wakes:true},w=worlds[0]
const watched=(a,b,drops)=>{const minds=[mind('hero',{side:0,seed:1}),room('wizard',{side:1,seed:1})];return arena({seed:1,climb:{home:0,worlds},...ALL,drops,minds,city:near(w.key,w.seed).grid,fighters:[a,b].map((name,i)=>({name,side:i?'Two':'One',mind:minds[i]})),owns:[a,b]})}
// Everybody's light, and then the fight goes on until somebody has won some more.
function grown(A,seconds){const N=[null,null];for(let k=0;k<4*120;k++)A.step(N);const S=A.s.climb;for(const i of [0,1]){for(let k=0;k<4&&S.loose.length;k++){const a=S.loose[k];a.to=i;a.rest=false;a.age=0;a.x=[...A.s.f[i].x]}for(let k=0;k<60;k++)A.step(N)}for(let k=0;k<seconds*120;k++)A.step(N);return S}
test('two open-handed ones grow, and the fight goes on',()=>{const S=grown(watched('chai','deji',false),4);assert.ok(S.atoms[0]+S.atoms[1]>4,`${S.atoms}`);assert.deepEqual(S.blade,[false,false])})
test('two with blades still take them when they have grown',()=>{const S=grown(watched('aster','oro',true),1);assert.ok(S.blade[0]&&S.blade[1],`${S.blade} ${S.atoms}`)})
