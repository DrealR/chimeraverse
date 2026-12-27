import test from 'node:test'
import assert from 'node:assert/strict'
import {visible} from './visible.mjs'

const VP=[1,0,0,0,0,1,0,0,0,0,-1,-1,0,0,-1,0]
const around=(x,y,z,e=1)=>[144+x-e,y-e,144+z-e,144+x+e,y+e,144+z+e]

test('flying beside the square still hides islands wholly behind the eye',()=>{
  for(const k of [0,1/6400,1/24000]){
    assert.equal(visible(VP,around(20,125,580),[0,-35,15],null,k),false)
    assert.equal(visible(VP,around(20,125,-580),[0,-35,15],null,k),true)
    assert.equal(visible(VP,around(950,110,-300),[0,-35,15],null,k),false)
    assert.equal(visible(VP,around(-950,110,-300),[0,-35,15],null,k),false)
  }
})
test('a street just over the edge can be seen in water, or lifted into sight on the round world',()=>{
  const p=around(0,128,-90)
  assert.equal(visible(VP,p,[0,0,0],null,0),false)
  assert.equal(visible(VP,p,[0,0,0],50,0),true)
  const q=around(0,-125,-520),at=[0,0,420]
  assert.equal(visible(VP,q,at,null,0),false)
  assert.equal(visible(VP,q,at,null,1/6400),true)
})
test('no tower with a visible corner is ever dropped, even straddling the limit of the bend',()=>{
  for(const k of [0,1/6400,1/18000])for(const h of [null,-80]){
    for(let step=1;step<1400;step++){
      const x=(step*619%3100)-1550,z=(step*1133%4600)-2600,y=step*399%630-160
      const p=around(x,y,z,115),m=[step*57%1720-800,-220,step%37===0?-15999:step*137%3200-1600]
      if(visible(VP,p,m,h,k))continue
      for(let i=0;i<8;i++){
        const a=p[i&1?3:0]-144,b=p[i&2?4:1],c=p[i&4?5:2]-144
        const X=a+m[0],Z=c+m[2],r=X*X+Z*Z
        const Y=(h===null?b+m[1]:2*h-b-m[1])-(r<16000**2?k*(r-a*a-c*c):0)
        assert.ok(Z>0||Math.abs(X)>-Z||Math.abs(Y)>-Z)
      }
    }
  }
})
