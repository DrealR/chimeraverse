import test from 'node:test'
import A from 'node:assert/strict'
import {bloom,petals,rim,caught} from './bloom.mjs'
const near=(a,b,t=1e-9)=>A.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(a),Math.abs(b)),`${a} is not ${b}`)
let s=11;const r=()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/2**32
test('nothing is lost: the pieces carry all the energy and all the push, any two beams, any way',()=>{
  for(let i=0;i<2000;i++){const a=r()*4e7,b=r()*4e7,f=bloom(a,b,[r()-.5,r()-.5,r()-.5]),p=petals(f,3+Math.floor(r()*60))
    near(p.reduce((n,q)=>n+q.power,0),a+b,1e-9);for(let k=0;k<3;k++)A.ok(Math.abs(p.reduce((n,q)=>n+q.power*q.way[k],0)-(a-b)*f.way[k])<1e-7*(a+b));for(const q of p)near(Math.hypot(...q.way),1)}
})
test('even beams open flat',()=>{const f=bloom(5,5);near(f.turn,Math.PI/2);for(const q of petals(f))A.ok(Math.abs(q.way[0])<1e-12)})
test('it leans over the one who is losing, more and more, until it closes round them',()=>{let last=Math.PI/2;for(const b of [4,3,2,1,.1,0]){const f=bloom(5,b);A.ok(f.turn<last);last=f.turn;A.ok(petals(f).every(q=>q.way[0]>0))}near(last,0)})
test('swap the two and the flower turns to face the other way',()=>near(bloom(7,2).turn,Math.PI-bloom(2,7).turn))
test('it thins as it opens and every rim carries the same light',()=>{const f=bloom(6,4);A.ok(rim(f,40)<rim(f,20));for(const d of [5,20,90])near(rim(f,d)*2*Math.PI*d*Math.sin(f.turn),f.power)})
test('the loser is lit by it, the winner is not',()=>{const f=bloom(9,1);A.ok(caught(f,[0,0,0],[30,22.5,0],2)>0);A.equal(caught(f,[0,0,0],[-30,0,0],2),0);for(let i=0;i<500;i++){const c=caught(bloom(r()*9,r()*9),[0,0,0],[r()*60-30,r()*60-30,r()*60-30],r()*4);A.ok(Number.isFinite(c)&&c>=0&&c<=18)}})
test('bad input is refused, and no beams at all is quiet',()=>{for(const [a,b,w] of [[-1,1],[NaN,1],[1,Infinity],[1e308,1e308],[1,1,[0,0,0]],[1,1,'up']])A.throws(()=>bloom(a,b,w),RangeError);A.throws(()=>petals(bloom(1,1),2),RangeError);A.equal(bloom(0,0).power,0)})
