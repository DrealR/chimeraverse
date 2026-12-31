import test from 'node:test'
import assert from 'node:assert/strict'
import {X,Y,Z} from '../city.mjs'
import {eyes,fresh,look,spot,wallsOf,field,pane,SLOTS,DARK,STAY,NOBODY} from './law.mjs'
const cells=new Uint8Array(X*Y*Z);for(let h=0;h<20;h++)for(let j=0;j<Z;j++)cells[90+j*X+h*X*Z]=1
const solid=wallsOf(cells),run=(s,p,t0,t1)=>{for(let t=t0;t<t1;t+=1/60)look(s,p,t);return s}
test('a look stops at the first wall, and in the sky it finds nothing',()=>{const p=spot(solid,[0,5,0],[1,0,0]);assert.ok(p&&Math.abs(p[0]-36)<=1.01,String(p));assert.equal(spot(solid,[0,5,0],[0,1,0]),null)})
test('a camera that points at the floor still wakes the houses, and a steep look ends on the street',()=>{const p=spot(solid,[0,8,0],eyes([.985,-.17,0]));assert.ok(p&&p[0]>34&&p[1]>2,String(p));const q=spot(solid,[0,8,0],eyes([.6,-.8,0]));assert.ok(q&&q[1]<=1&&q[0]<20,String(q))})
test('a place that is looked at wakes within a second and sleeps again when nobody looks',()=>{const s=run(fresh(),[36,5,0],0,1.2);assert.ok(field(s.here,[36,5,0])>.95);run(s,null,1.2,1.2+STAY+.3);assert.equal(field(s.here,[36,5,0]),0)})
test('nothing starts or stops in one picture, however fast the look sweeps',()=>{const s=fresh(),spots=[0,8,16,24,40,60].map(z=>[36,5,z]);let was=spots.map(()=>0),most=0
  for(let n=0;n<900;n++){look(s,n%200<170?[36,5,(n*1.7)%120-40]:null,n/60);spots.forEach((p,i)=>{const v=pane(field(s.here,p),.4);most=Math.max(most,Math.abs(v-was[i]));was[i]=v})}assert.ok(most>0&&most<.12,String(most))})
test('a sweep leaves a trail',()=>{const s=fresh();for(let n=0;n<120;n++)look(s,[36,5,n<60?0:40],n/60);assert.ok(field(s.here,[36,5,0])>.5&&field(s.here,[36,5,40])>.5)})
test('windows wake one after the other, from the middle outward',()=>{const s=run(fresh(),[36,5,0],0,1.5),lit=d=>Array.from({length:100},(_,i)=>pane(field(s.here,[36,5,d]),i/100)).reduce((a,b)=>a+b);assert.ok(lit(0)>90&&lit(10)<lit(0)&&lit(18)<lit(10)&&lit(60)===0,[0,10,18,60].map(lit).join())})
test('going back in time or a long pause changes no brightness',()=>{const s=run(fresh(),[36,5,0],5,7),w=s.here[3];look(s,[36,5,0],1);look(s,null,90);assert.equal(s.here[3],w)})
test('the same looks give the same city, and nobody looking gives the old one',()=>{const a=run(fresh(),[36,5,3],0,2),b=run(fresh(),[36,5,3],0,2);assert.deepEqual(a.here,b.here);assert.equal(field(NOBODY,[0,0,0]),0);assert.equal(pane(0,0),0)})
test('the walls are read and never written',()=>{const before=cells.reduce((a,b)=>a+b);spot(solid,[0,5,0],[1,0,0]);assert.equal(cells.reduce((a,b)=>a+b),before);assert.ok(SLOTS===4&&DARK<.05)})
