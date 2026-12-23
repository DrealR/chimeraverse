import test from 'node:test'
import assert from 'node:assert/strict'
import {middle,load,plant,SHARE} from './feet.mjs'
import {makePose,spin,whirl} from '../pose.mjs'
import {MASS} from '../arena.mjs'
import {joints} from './sculpt.mjs'
import {body} from './fixture.mjs'
const KINDS=['aster','oro'],near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} is not ${b}`)
// a body that simply stands: every bone straight, one moved where asked
const straight=(kind,lean=0)=>{const J=joints(kind),o=new Float64Array(112),q=whirl(0,0,lean);Object.values(J).forEach((p,i)=>{const a=spin(q,p);o.set([...a,...q],i*7)});return o}

test('the parts of a body add to one body',()=>near(Object.values(SHARE).reduce((a,b)=>a+b,0),1,1e-9))

test('both feet carry the whole weight, and share it evenly when the body stands straight',()=>{
  for(const kind of KINDS){const w=load(kind,straight(kind));near(w.a+w.b,MASS*9.81,1e-6);near(w.a,w.b,1e-6);const up=load(kind,straight(kind),{a:[0,5,0]});near(up.a+up.b,MASS*(9.81+5),1e-6);const fall=load(kind,straight(kind),{a:[0,-9.81,0]});near(fall.a+fall.b,0)}
})

test('leaning puts the weight on the foot that is leaned over',()=>{for(const kind of KINDS){const w=load(kind,straight(kind,-.06));assert.ok(w.b>w.a*1.3,`${kind} ${w.a.toFixed(0)} ${w.b.toFixed(0)}`);const v=load(kind,straight(kind,.06));near(v.a,w.b,1e-6);const far=load(kind,straight(kind,-.7));assert.ok(far.a>=0&&far.b>=0)}})

test('the middle of the body is where the heavy parts are',()=>{for(const kind of KINDS){const m=middle(kind,straight(kind)),J=joints(kind);assert.ok(m[1]<J.chest[1]+.45&&m[1]>J.kneeB[1],`${m}`);near(m[0],0,1e-9)}})

test('in the air a foot is only what the ankle says; on a floor it lies flat and its toes bend, and the ankle never moves',()=>{
  for(const kind of KINDS){const J=joints(kind),pose=makePose(kind);pose.step(body(),{dt:1/60});const air=plant(kind,pose.bone);for(const [s,i] of [['A',11],['B',14]]){assert.deepEqual(air['foot'+s].at,[...pose.bone.subarray(i*7,i*7+3)]);assert.deepEqual(air['foot'+s].q,[...pose.bone.subarray(i*7+3,i*7+7)])}
    const b=straight(kind),turn=whirl(.35,0,0);for(const i of [11,14])b.set(turn,i*7+3);const floor=J.ankleB[1]-.166,on=plant(kind,b,{floor});for(const s of ['A','B']){const F=on['foot'+s];near(F.at[1],J.ankleB[1],1e-9);const sole=spin(F.q,[0,-1,0]);assert.ok(sole[1]<-.999,`flat: ${sole}`)}
    const high=plant(kind,b,{floor:floor-3});assert.deepEqual(high.footA.q.map(v=>+v.toFixed(9)),turn.map(v=>+v.toFixed(9)))
    const up=straight(kind);for(const i of [11,14]){up[i*7+1]+=.10;up.set(whirl(.6,0,0),i*7+3)}const toe=plant(kind,up,{floor});assert.ok(spin(toe.toesA.q,[0,0,1])[1]>spin(toe.footA.q,[0,0,1])[1]+.05,'on tiptoe the toes stay on the floor')}
})
