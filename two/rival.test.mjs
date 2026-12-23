import {test} from 'node:test'
import assert from 'node:assert/strict'
import {LATE,HANDS,fresh,decide,stick,pad,watch} from './rival.mjs'
const body=(x,o={})=>({x:[x,20,0],v:[0,0,0],charge:4e7,guard:0,down:0,hold:null,heldBy:[],act:null,out:false,seam:null,...o}),half=()=>.5
const play=(me,you,secs,dice=half)=>{let mem=fresh(),out=[];for(let t=0;t<secs;t+=1/60){const r=decide({now:t,me:typeof me==='function'?me(t):me,you:typeof you==='function'?you(t):you},mem,dice);mem=r.mem;out.push({t,...r.want})}return out}
test('the stick points where he means to go, whichever way the picture is turned',()=>{for(const yaw of [0,.7,2.4,-1.9])for(const d of [[1,0],[0,1],[.6,-.8]]){const [sx,sy]=stick(d,yaw),back=[Math.sin(yaw)*sy+Math.cos(yaw)*sx,-Math.cos(yaw)*sy+Math.sin(yaw)*sx];assert.ok(Math.hypot(back[0]-d[0],back[1]-d[1])<1e-9)}})
test('he never answers sooner than a person can',()=>{const r=play(body(0),t=>body(6,{act:t>=1?{}:null}),2),i=r.findIndex(w=>w.t>=1&&w.held.guard);assert.ok(i<0||r[i].t>=1+LATE-1e-6);assert.ok(r.some(w=>w.t>1&&w.held.guard))})
test('his hands are only so fast',()=>{const n=play(body(0),body(5),10).filter(w=>w.press).length;assert.ok(n>4&&n<=10*HANDS+1,String(n))})
test('he never asks for a power he cannot pay for, and rests until he can',()=>assert.ok(play(body(0,{charge:0}),body(60),6).every(w=>!['beam','hurl','step','well'].includes(w.press))))
test('far away he comes closer, and he does not stand on you',()=>{const far=play(body(0),body(100),1).at(-1);assert.ok(far.go[0]>.5);const near=play(body(0),body(2),1).at(-1);assert.ok(Math.hypot(...near.go)<1)})
test('he throws what he holds, and leaves somebody who is down alone',()=>{assert.ok(play(body(0,{hold:{to:1}}),body(3),2).some(w=>w.press==='grab'));assert.ok(play(body(0),body(5,{down:2}),2).every(w=>!w.press))})
test('a wish becomes a controller, with the buttons everybody has',()=>{const g=pad({go:[1,0],held:{guard:true},press:'beam'},0,5);assert.equal(g.buttons.length,17);assert.equal(g.buttons[3].pressed,true);assert.equal(g.buttons[6].pressed,true);assert.equal(g.buttons[0].pressed,false);assert.ok(g.axes[0]>.9);assert.equal(g.mapping,'standard')})
test('he writes down what went wrong, once each',()=>{let m;const s=(x,o)=>[body(x,o),body(20)],all=[];const see=(two,t)=>{const r=watch(m,two,t);m=r.m;all.push(...r.notes)};see(s(0),0);see(s(NaN),1);see(s(NaN),2);see(s(0,{x:[0,-9,0]}),3);see(s(900),4);assert.deepEqual(all.map(n=>n.what),['lost its place','under the ground','left the city'])})
