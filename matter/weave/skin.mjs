// Lays the smooth city (../../city/join) into the closer picture, in place of the walk through its cells.
//
// Rule: it goes down first, in the light the first picture shares with this one, and leaves its depth. So whoever stands behind a wall is never lit, and
//       nothing has to be asked twice. The water sees it the same way, turned over.
// Rule: the closer picture shakes its lens by less than a dot and gathers what it saw. The skin shakes with it, or its edges would stand still and saw.
export function shaken(m,[a,b]){const o=Float32Array.from(m);for(let c=0;c<4;c++){o[c*4]-=a*o[c*4+3];o[c*4+1]-=b*o[c*4+3]}return o}
// join: the smooth city, or nothing. q: this moment as the closer picture knows it. still: without the shake, for what is only asked.
export function skinOf(join,q){
  if(!join||join.off)return null
  const by=q.apart?q.from.map((v,k)=>v-q.off[k]):[0,0,0],lamp=q.lamps.slice();if(q.apart)for(let i=0;i<8;i++)for(let k=0;k<3;k++)lamp[i*4+k]+=by[k]
  const still={grid:q.grid,world:q.world,eye:q.eye,VP:q.VP,off:q.off,a:q.a,b:q.b,from:q.from,mat:q.mat,tint:q.tint,apart:q.apart,pic:q.pic,size:q.size,day:q.day,bag:{uT:q.time,uNoise:q.noise,uLamp:lamp,uLampC:q.lampC,uSee:q.see,uSeeC:q.seeC,uGaze:q.gaze}}
  return {still,main:{...still,VP:shaken(q.VP,q.jit)}}
}
// Draws it on the sheet that is bound. True when it stands in for the cells and nothing of them has to be drawn.
export function drawSkin(gl,join,skin,flip){
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK)
  if(flip){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
  const worn=join.draw(flip?'mirror':'main',flip?skin.still:skin.main);if(!flip)join.moving(skin.main)
  gl.disable(gl.CULL_FACE);return worn===true
}
