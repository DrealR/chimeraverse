// Who stands has both feet down, wherever in a step they stopped. Before, the half step stayed: one foot off the ground, or the legs a metre apart.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makePose,kinds,BONES} from './pose.mjs'
const at=(P,n)=>{const j=BONES.indexOf(n)*7;return [0,1,2].map(k=>P.bone[j+k])},{abs,max}=Math
test('after any number of steps, and before the first one, both feet stand side by side at one height',()=>{
  for(const kind of kinds)for(let far=0;far<2.83;far+=.35){
    const P=makePose(kind),f={i:0,x:[0,2.2,0],v:[0,0,8],face:[0,0,1],up:[0,1,0],heldBy:[],onFoot:true,stride:{distance:0},act:null,guard:-1,seated:0};let apart=0
    if(far)for(let n=0;n<120;n++){f.stride.distance=far*n/119;P.step(f,{dt:1/120});const a=at(P,'ankleA'),b=at(P,'ankleB');apart=max(apart,abs(a[2]-b[2]))}
    f.v=[0,0,0];for(let n=0;n<240;n++)P.step(f,{dt:1/120});const a=at(P,'ankleA'),b=at(P,'ankleB')
    assert.ok(abs(a[1]-b[1])<.03,`${kind}, ${far.toFixed(2)} m: one foot ${abs(a[1]-b[1]).toFixed(3)} m higher`);assert.ok(abs(a[2]-b[2])<.45,`${kind}, ${far.toFixed(2)} m: ${abs(a[2]-b[2]).toFixed(2)} m apart`)
    if(far>1)assert.ok(apart>.5,`${kind} still walks: ${apart}`)
  }
})
