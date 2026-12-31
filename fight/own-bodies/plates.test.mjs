// Hulls of stiff parts bend like bodies: every piece stays whole and stays on its joint.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cast} from '../games/harbor/casting.mjs'
import {lean} from './first.mjs'
import {skeleton,stand,moved,write,rot,bentPoint} from './plates.mjs'
const all=await cast()
test('every hull with arms and legs stands up as a body',()=>{for(const k of ['kestrel','vesper']){const c=skeleton(all[k],k);assert.equal(c.none,false,k);const n=[...Array(10).keys()].map(p=>c.piece.filter(q=>q===p).length);assert.ok(n.every((v,i)=>i===0||v>0),k+' '+n)}})
test('a loaded hull bends in the knees and no piece leaves its joint',()=>{for(const k of ['kestrel','vesper'])for(const frame of [[0,0,0],[25,26,.4],[36,0,.5]])for(const w of [{load:1,go:0,u:[1,0,0]},{load:0,go:1,u:[.6,.8,0]}]){const o=all[k],c=skeleton(o,k),r=stand(o,c,{frame,angles:[.3,.8,-.2],scale:.9}),b0={...r.belt},joints=r.arms.map(a=>({...a.joint})),knees=r.feet.map(a=>({...a.knee}));lean(r,w,{s:1,yaw:.8});const S=moved(),go=(m,p)=>{const v=rot(m,p.x,p.y,p.z);return [v[0]+m[4],v[1]+m[5],v[2]+m[6]]},near=(a,b,e,t)=>assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<e,k+' '+t+' '+Math.hypot(...a.map((v,i)=>v-b[i])))
    for(let n=0;n<2;n++){near(go(S[2+n*2],joints[n]),go(S[3+n*2],joints[n]),.04,'elbow');near(go(S[6+n*2],knees[n]),go(S[7+n*2],knees[n]),.04,'knee')}
    assert.ok(Math.hypot(r.belt.x-b0.x,r.belt.y-b0.y,r.belt.z-b0.z)>.1);for(const m of S)assert.ok(Math.abs(Math.hypot(m[0],m[1],m[2],m[3])-1)<1e-6)
    const slot={data:null};write(o,c,S,slot);assert.equal(slot.data.length,o.joints*8);assert.ok(slot.data.every(Number.isFinite));assert.deepEqual(bentPoint(null,0,[1,2,3]),[1,2,3])}})
