import test from 'node:test'
import assert from 'node:assert/strict'
import {next} from './padwalk.mjs'
const box=(left,top,w=100,h=40)=>({left,top,right:left+w,bottom:top+h})
test('a column goes up and down one at a time and stays at its ends',()=>{const l=[0,50,100,150].map(y=>box(0,y));assert.equal(next(l[1],l,'south'),2);assert.equal(next(l[1],l,'north'),0);assert.equal(next(l[0],l,'north'),-1);assert.equal(next(l[3],l,'south'),-1);assert.equal(next(l[1],l,'east'),-1)})
test('a grid of letters goes where you point, never across a row',()=>{const l=[];for(let r=0;r<4;r++)for(let c=0;c<7;c++)l.push(box(c*44,r*44,40,40));for(let r=0;r<4;r++)for(let c=0;c<7;c++){const i=r*7+c;assert.equal(next(l[i],l,'east'),c<6?i+1:-1);assert.equal(next(l[i],l,'west'),c>0?i-1:-1);assert.equal(next(l[i],l,'south'),r<3?i+7:-1);assert.equal(next(l[i],l,'north'),r>0?i-7:-1)}})
test('from a wide thing to the small ones under it and back',()=>{const l=[box(0,0,400,50),box(0,60,90,40),box(100,60,90,40),box(310,60,90,40)];assert.ok(next(l[0],l,'south')>0);for(const i of [1,2,3])assert.equal(next(l[i],l,'north'),0)})
test('no matter where you start on a title page, every door can be reached',()=>{
  const l=[box(500,300,400,90),box(300,430,260,80),box(580,430,260,80),box(860,430,260,80),box(40,820,90,44),box(150,820,110,44),box(280,820,120,44)]
  for(let s=0;s<l.length;s++){const got=new Set([s]);for(let grew=true;grew;){grew=false;for(const i of [...got])for(const w of ['north','south','west','east']){const k=next(l[i],l,w);if(k>=0&&!got.has(k)){got.add(k);grew=true}}}assert.equal(got.size,l.length,'from '+s)}
})
test('nothing to stand on, or no such direction, is no crash',()=>{assert.equal(next(null,[],'east'),-1);assert.equal(next(box(0,0),[box(9,9)],'sideways'),-1)})
