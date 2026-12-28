import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games/games.mjs'
const len=v=>Math.hypot(...v),sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cells=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)
// The same clash of the same match, with a third body set into the light, or 60 m beside it.
function clash({walls=2,beside=false,friend=false,ball=false,steps=60,seed=7}={}){
  const g=games({seed,many:30,show:true,own:{name:'A'},mediumRevision:1,contest:2,routing:1,walls}),age=new Map()
  while(g.s.time<12){g.step();for(const q of g.s.seams){if(q.gone)continue;const p=g.s.f.filter(f=>f.seam===q);if(p.length<2)continue
    const k=(age.get(q)??0)+1;age.set(q,k);if(k!==(ball?70:12))continue
    const [a,b]=p,d=sub(b.x,a.x),L=len(d);if(L<25)continue
    const o=g.s.f.find(f=>!f.out&&!f.seam&&f!==a&&f!==b&&f.guard<0&&(friend?f.side===a.side:f.side!==a.side&&f.side!==b.side));if(!o)continue
    const way=d.map(v=>v/L),off=beside?[-way[2]*60,0,way[0]*60]:[0,0,0],had=cells(o),lead0=q.fight.lead,ka=q.it.s.lean.find(l=>l.id===a.i).side;let along=0,ticks=0,power=0
    for(let i=0;i<steps&&!q.gone;i++){if(i<(ball?2:14)||beside){o.x=ball?q.it.s.at.map((v,n)=>v+off[n]+(n===1?1:0)):a.x.map((v,n)=>v+(b.x[n]-v)*.25+off[n]);o.p=[0,0,0];o.v=[0,0,0];o.act=null;o.guard=-1}g.step();along=Math.max(along,ball?len(o.v):o.v[0]*way[0]+o.v[1]*way[1]+o.v[2]*way[2]);if(ticks<14)power+=q.fight.power[ka];ticks++}
    const book=q.it.ledger();return {lost:had-cells(o),along,lead:(ka?-1:1)*(q.fight.lead-lead0),off:book.part,warm:q.fight.caught?.[o.i]?.J??0,by:o.hurtBy,a:a.i,ticks,down:o.down,power}}}
  return null
}
test('1 whoever stands in the light of two who press is hurt by it and pushed the way it flies',()=>{const r=clash();assert.ok(r,'a clash was found');assert.ok(r.warm>2e5,`J ${r.warm}`);assert.ok(r.lost>0,`plates ${r.lost}`);assert.ok(r.along>4,`m/s ${r.along}`)})
test('2 sixty metres beside it nobody feels anything',()=>{const r=clash({beside:true});assert.equal(r.warm,0)})
test('3 what the body took is not at the front: no joule twice, none lost',()=>{const r=clash();assert.ok(r.off<1e-6,`part ${r.off}`)})
test('4 the side whose light is blocked pushes less',()=>{const i=clash(),o=clash({beside:true});assert.ok(i.power<o.power*.9,`in ${i.power} beside ${o.power}`)})
test('5 without revision two the old law stands: nobody but the two feels it',()=>{const r=clash({walls:1});assert.equal(r.warm,0)})
test('6 whoever touches the ball itself is thrown off it at once',()=>{const r=clash({ball:true,steps:30});assert.ok(r,'found');assert.ok(r.along>20,`m/s ${r.along}`);assert.ok(r.lost>0,`plates ${r.lost}`);assert.ok(r.off<1e-6,`part ${r.off}`)})
