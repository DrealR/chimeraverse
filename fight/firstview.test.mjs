import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {near} from './skyline.mjs'
import {worlds} from './voyage.mjs'
import {CELL,X,Y,Z} from './city.mjs'
import {groundOf} from './climb.mjs'
import {view,begin} from './view-rattle/laws.mjs'
import {cases} from './view-rattle/cases.mjs'
import {VIEW,across,looks,worth,part,first,behind,place,beside,showing} from './firstview.mjs'
const solidIn=g=>p=>!!g.get(Math.floor(p[0]/CELL+X/2),Math.floor(p[1]/CELL),Math.floor(p[2]/CELL+Z/2)),deg=a=>Math.round(a*180/Math.PI)
test('the two rules answer every case as it was written down before them',()=>{for(let a=0;a<256;a++)for(let b=0;b<256;b++){assert.equal(view(a,b),cases.view(a,b),`view ${a},${b}`);assert.equal(begin(a,b),cases.begin(a,b),`begin ${a},${b}`)}})
test('a bare floor with a car on it is no town: nobody is moved there',()=>{
  const X=144,dry=new Uint8Array(X*X).fill(1),at=new Int8Array(X*X),put=i=>[(i%X+.5-X/2)*2,4.2,((i-i%X)/X+.5-X/2)*2],car=p=>Math.abs(p[0]-20)<2&&Math.abs(p[2])<2,houses=p=>Math.max(Math.abs(p[0]),Math.abs(p[2]))>80
  const go=solid=>place({dry,at,X,Z:X,put,solid,within:p=>Math.hypot(p[0],p[2])<30});assert.equal(go(car),null);assert.ok(go(p=>car(p)||houses(p)),'with houses round it, it is a square')
})
test('a wall beside the lens costs more than anything far away gives back',()=>{
  const free=across.map(()=>60),half=across.map((_,k)=>k>7?5:60),sea=across.map(()=>VIEW.far);assert.ok(worth(free)>worth(sea));assert.ok(worth(sea)>worth(half));assert.ok(worth(half)<.35,`${worth(half)}`)
  for(let t=1;t<150;t++)assert.ok(part(t)>=-5&&part(t)<=1);assert.ok(part(5)<part(12)&&part(12)<part(20)&&part(20)<part(60))
})
test('it never looks at the wall when there is a way past it',()=>{
  const wall=p=>p[0]>9&&p[0]<14&&p[1]<30;const w=first({shot:behind([0,4,0]),solid:wall});assert.ok(Math.sin(w.a)<0,`${deg(w.a)}`);assert.ok(looks(behind([0,4,0])(w.a).eye,w.a,wall).every(t=>t>=VIEW.near))
})
test('in every world you begin on open ground, nothing near fills the picture, and somebody is in it',()=>{
  for(const [home,w] of worlds.slice(0,3).entries())for(const seed of [w.seed,7,2026]){
    const g=near(w.key,seed).grid,a=arena({seed:w.seed,tempo:true,whole:true,dives:true,city:g,climb:{home,worlds}}),n=a.climb().nest(),spot=n[0],solid=solidIn(a.s.grid),name=`${w.name} ${seed}`
    const land=groundOf(a.s.grid,{X,Y,Z}),cx=Math.floor(spot[0]/CELL+X/2),cz=Math.floor(spot[2]/CELL+Z/2);let dry=0,all=0;for(let z=-4;z<=4;z++)for(let x=-4;x<=4;x++)if(x*x+z*z<=16){all++;dry+=land.dry[cx+x+(cz+z)*X]}assert.ok(dry/all>.8,`${name}: ${dry} of ${all} dry round you`)
    const v=first({shot:behind(spot),solid,like:showing(spot,n[1])}),rays=looks(behind(spot)(v.a).eye,v.a,solid);assert.ok(Math.min(...rays)>=VIEW.near,`${name}: ${rays}`)
    const to=Math.atan2(n[1][0]-spot[0],-(n[1][2]-spot[2])),off=Math.abs(Math.atan2(Math.sin(to-v.a),Math.cos(to-v.a))),l=Math.hypot(n[1][0]-spot[0],n[1][2]-spot[2]);assert.ok(l>15&&l<47,`${name}: ${l} m`);assert.ok(off<.75,`${name}: ${deg(off)} degrees beside the picture`)
  }
})
test('a town with no open ground keeps the start it had',()=>{
  const dry=new Uint8Array(X*Z),at=new Int8Array(X*Z);for(let i=0;i<X*Z;i+=3)dry[i]=1;assert.equal(place({dry,at,X,Z,put:i=>[(i%X-X/2)*CELL,4,((i/X|0)-Z/2)*CELL],solid:()=>false,within:()=>true}),null)
  assert.ok(beside([0,0,0],0,[11,0,-28])<beside([0,0,0],0,[0,0,30]))
})
