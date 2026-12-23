import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeRounds,CARD,AFTER} from './round.mjs'
import {questions} from './questions.mjs'
const stand=()=>{const made=[],stepped=[];return {made,stepped,newMatch:n=>{const m={phase:'fight',won:-1,n};made.push(m);return m},makeCrowd:({sides})=>({sides,said:[],say(l){this.said.push(l);return {side:0,move:null}},step(now,m){stepped.push([now,m.n])}})}}
const run=(r,from,to,dt=.1)=>{let turns=0;for(let t=from;t<to;t+=dt){turns+=r.turn(t);r.step(t)}return turns}
test('the fight is there from the first moment, with the question over it, and the card leaves by itself',()=>{const s=stand(),r=makeRounds({questions,...s});assert.equal(s.made.length,1);assert.equal(r.card(0).kind,'ask');assert.equal(r.card(0).head,r.question.ask);assert.equal(r.card(CARD+.1),null);assert.equal(run(r,0,600),0,'no clock ends a fight')})
test('settled: the winner, then the line both can share, then a new question with a new crowd and a new fight',()=>{
  const s=stand(),r=makeRounds({questions,...s}),q=r.question,c=r.crowd;run(r,0,30);Object.assign(s.made[0],{phase:'over',won:1});const e=r.card(30);assert.deepEqual(e,{kind:'end',head:q.sides[1].name+' wins',line:q.both,side:1})
  assert.equal(run(r,30,30+AFTER-.2),0);assert.equal(run(r,30+AFTER-.2,30+AFTER+.3),1);assert.notEqual(r.question,q);assert.notEqual(r.crowd,c);assert.equal(r.match,s.made[1]);assert.equal(r.card(30+AFTER+.3).kind,'ask');assert.equal(s.stepped.at(-1)[1],2)
})
test('nobody wins is an ending too',()=>{const s=stand(),r=makeRounds({questions,...s});Object.assign(s.made[0],{phase:'over',won:-1});assert.equal(r.card(5).head,'Nobody wins');assert.equal(r.card(5).side,null)})
test('every question comes once before any comes twice, and never twice in a row',()=>{for(let seed=1;seed<60;seed++){const s=stand(),r=makeRounds({questions,seed,...s}),seen=[r.question.ask];let t=0;for(let k=1;k<questions.length*4;k++){s.made.at(-1).phase='over';run(r,t,t+AFTER+.3);t+=AFTER+.3;seen.push(r.question.ask);assert.notEqual(seen[k],seen[k-1])}for(let a=0;a<seen.length;a+=questions.length)assert.equal(new Set(seen.slice(a,a+questions.length)).size,questions.length)}})
test('a list of one still works, an empty one says so',()=>{const s=stand(),r=makeRounds({questions:[questions[0]],...s});s.made[0].phase='over';run(r,0,AFTER+1);assert.equal(r.count,2);assert.throws(()=>makeRounds({questions:[],...s}),RangeError)})
test('every question has what the card needs',()=>{for(const q of questions){assert.ok(q.ask.length<48&&q.ask.endsWith('?'),q.ask);assert.ok(q.both.length<60,q.both);for(const s of q.sides)assert.ok(s.name.length<=16,s.name)}})
test('the bars hold the result while the ending stands, though the fighters mend for the next round',()=>{
  const s=stand(),r=makeRounds({questions,...s}),body=[.4,.7],out=[false,false],m=Object.assign(s.made[0],{share:p=>body[p],s:{f:out.map((_,i)=>({get out(){return out[i]}}))}});r.step(1);assert.deepEqual([r.left(0),r.left(1)],[.4,.7])
  Object.assign(m,{phase:'over',won:1});out[0]=true;r.step(2);assert.deepEqual([r.left(0),r.left(1)],[0,.7]);out[0]=false;body[0]=.6;body[1]=1;r.step(3);assert.deepEqual([r.left(0),r.left(1)],[0,.7])
  run(r,3,3+AFTER+.3);Object.assign(s.made[1],{share:()=>1.2,s:{f:[{out:false},{out:false}]}});assert.equal(r.match,s.made[1]);assert.deepEqual([r.left(0),r.left(1)],[1,1],'the next fight starts whole')
})
