import test from 'node:test'
import A from 'node:assert/strict'
import {makeWalk,anyWord} from './one.mjs'
test('the light walks along the choices and comes round again',()=>{const w=makeWalk({count:3,pace:1000});w.step(0);A.equal(w.step(999),0);A.equal(w.step(1000),1);A.equal(w.step(2500),2);A.equal(w.step(3100),0)})
test('any press takes the lit choice',()=>{const w=makeWalk({count:3,pace:1000});w.step(0);w.step(1600);A.equal(w.take(1600),1)})
test('a press just after the light moves means the one you were looking at',()=>{const w=makeWalk({count:3,pace:1000,late:250});w.step(0);w.step(1100);A.equal(w.take(1100),0);const v=makeWalk({count:3,pace:1000,late:250});v.step(0);v.step(1300);A.equal(v.take(1300),1)})
test('the first choice is never swapped for the last before the light has moved',()=>{const w=makeWalk({count:3,pace:1000,late:250});w.step(0);A.equal(w.take(50),0)})
test('a shaking hand counts once',()=>{const w=makeWalk({count:3,pace:1000,rest:400});w.step(0);A.equal(w.take(500),0);A.equal(w.take(600),null);A.equal(w.take(899),null);A.equal(w.take(901),0)})
test('coming back after a long time away does not hang or skip out of range',()=>{const w=makeWalk({count:5,pace:700});w.step(0);const at=w.step(9e9);A.ok(at>=0&&at<5)})
test('a new list starts from its first choice',()=>{const w=makeWalk({count:5,pace:1000});w.step(0);w.step(3000);w.list(2,3000);A.equal(w.at,0);A.equal(w.step(4000),1)})
test('every word does something, and the same word always does the same thing',()=>{const m=['Strike','Guard','Beam'];A.equal(anyWord('BEAM!!',m),2);A.equal(anyWord('please guard me',m),1);for(const s of ['mama','ぐう','la la la','7','🎈'])A.ok(anyWord(s,m)>=0&&anyWord(s,m)<3);A.equal(anyWord('mama',m),anyWord(' Mama ',m));A.equal(anyWord('   ',m),-1)})
