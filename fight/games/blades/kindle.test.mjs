import test from 'node:test'
import assert from 'node:assert/strict'
import {kindle,drawLight,deep} from './light.mjs'
const run=(k,want)=>{const m={o:want?0:1,want:!want,t:0};let t=0;while(t<2){t+=1/120;const o=kindle(m,want,t,k);if(want?o>=1:o<=0)return t}return t}
test('it is out in a fifth of a second, back in under a third, and the tenth follows the first',()=>{assert.ok(run(0,true)<.2);assert.ok(run(0,false)<.33);assert.ok(run(9,true)>run(0,true)+.25)})
const pen=()=>{const l=[];return {l,glow:(a,b,w,k,r,g,b_)=>l.push({a,b,w,k,c:[r,g,b_]})}},one=(n,open=1)=>{const p=pen();drawLight(p,{base:[0,0,0],tip:[0,1.6,0],body:[0,0,0],hue:[1,.82,.29],eye:[0,1,9],time:1,n,d:9,open});return p.l}
test('a blade that is in is not drawn at all, half out it is shorter',()=>{assert.equal(one(1,0).length,0);const top=l=>Math.max(...l.map(g=>g.b[1]));assert.ok(top(one(1,.5))<top(one(1,1))*.7)})
test('ten blades keep their colour: the heart itself carries it',()=>{const h=n=>one(n).find(g=>g.k===9).c,part=c=>1-Math.min(...c)/Math.max(...c);assert.ok(part(h(10))>part(h(1))+.15)})
test('the light round a pale blade is deeper than the pale colour',()=>{const d=deep([1,.95,.8]);assert.ok(d[2]<.5&&d[0]>.9)})
