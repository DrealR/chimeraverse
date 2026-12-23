// The harbour cranes. In blocks: a post nine high, and an arm that reaches out over the water. Here: a pillar of turned stone drums, and an arm of iron lattice that carries a deck.
//
// Rule: the post and the arm are read from the city's blocks, and every drum and every length of the arm belongs to one of them: hit it and that length goes.
// Mass: joints, iron bands, bolts, a ring for the arm to turn on, a wheel where the rope runs over, a cut stone at the far end to hold the balance.
import {noise} from '../skin/dress.mjs'
import {DRUM,IRON,WOOD} from './bench.mjs'
const {floor,hypot,sin,cos,PI,min,max,round}=Math,TOP=10,SLAB=13

// Posts that stand free from the quay to twenty metres, and what lies on top of them. The eave of a house may touch one here and there: the drums are slimmer than the block and still stand clear.
export function findCranes({X,Y,Z,cells}){
  const ny=X*Z,at=(x,y,z)=>x<0||y<0||z<0||x>=X||y>=Y||z>=Z?0:cells[x+X*z+ny*y],out=[]
  for(let z=1;z<Z-1;z++)for(let x=1;x<X-1;x++){const id=at(x,1,z);if(!id||!at(x,0,z)||at(x,TOP,z)!==id&&at(x,TOP,z)!==SLAB||at(x,TOP+1,z))continue;let ok=true,leans=0;for(let y=1;ok&&y<TOP;y++){ok=at(x,y,z)===id;if(at(x+1,y,z)||at(x-1,y,z)||at(x,y,z+1)||at(x,y,z-1))leans++}if(!ok||leans>3)continue
    const arm=[[x,z]],seen=new Set([x+X*z]);for(let h=0;h<arm.length&&arm.length<40;h++)for(let c=-1;c<=1;c++)for(let a=-1;a<=1;a++){const u=arm[h][0]+a,v=arm[h][1]+c,k=u+X*v,w=at(u,TOP,v);if(seen.has(k)||w!==id&&w!==SLAB||at(u,TOP-1,v)||at(u,TOP+1,v)||hypot(u-x,v-z)>9)continue;seen.add(k);arm.push([u,v])}
    const tip=arm.filter(([u,v])=>at(u,TOP,v)===id).sort((p,q)=>hypot(q[0]-x,q[1]-z)-hypot(p[0]-x,p[1]-z))[0]??[x,z],L=hypot(tip[0]-x,tip[1]-z);if(!(L>=3)||arm.length>24)continue
    // The straight line that runs best through all its blocks. o: the place on it that is over the post.
    let mx=0,mz=0,xx=0,xz=0,zz=0;for(const [u,v] of arm){mx+=u/arm.length;mz+=v/arm.length}for(const [u,v] of arm){xx+=Math.pow((u-mx),2);xz+=(u-mx)*(v-mz);zz+=Math.pow((v-mz),2)}const a=Math.atan2(2*xz,xx-zz)/2,g=(tip[0]-x)*cos(a)+(tip[1]-z)*sin(a)<0?-1:1,d=[cos(a)*g,sin(a)*g],q=(x-mx)*d[0]+(z-mz)*d[1],o=[mx+q*d[0]-x,mz+q*d[1]-z]
    out.push({x,z,id,d,o,L:(tip[0]-x)*d[0]+(tip[1]-z)*d[1],post:Array.from({length:TOP-1},(_,k)=>x+X*z+ny*(k+1)),arm:arm.map(([u,v])=>({i:u+X*v+ny*TOP,t:(u-x)*d[0]+(v-z)*d[1],heavy:at(u,TOP,v)===SLAB})).sort((p,q)=>p.t-q.t)})}
  return out
}

export function makeCranes(M,s,tool,look){
  const list=M.cranes??[],ny=M.ny,owner=new Set(),panels=[],here=i=>M.grid.cells[i]!==0
  for(const c of list){for(const i of c.post)owner.add(i)
    // The arm in lengths of about two metres. Each belongs to the blocks it runs through; a block that has no length of its own shares its neighbour's.
    const lo=c.arm[0].t-.38,hi=c.L+.42,n=round((hi-lo)*.98),own=Array.from({length:n},(_,k)=>({c,k,n,a:lo+(hi-lo)*k/n,b:lo+(hi-lo)*(k+1)/n,cells:[],heavy:false}))
    for(const e of c.arm){const p=own[max(0,min(n-1,floor((e.t-lo)/(hi-lo)*n)))];p.cells.push(e.i)}for(const p of own)if(!p.cells.length)p.cells.push(c.arm.reduce((m,e)=>Math.abs(e.t-(p.a+p.b)/2)<Math.abs(m.t-(p.a+p.b)/2)?e:m).i)
    for(const p of own){p.at=p.cells[0];p.heavy=(p.a+p.b)/2<-.4;panels.push(p);for(const i of p.cells)owner.add(i)}}
  const byCell=new Map();for(const p of panels)for(const i of p.cells){const l=byCell.get(i);if(l)l.push(p);else byCell.set(i,[p])}
  const wood=id=>id===10||id===2,metal=id=>id===4||id===12||id===20?[.40,.25,.115]:[.070,.098,.102],stone=[.40,.375,.335],say=(kin,rgb,own=0,o={})=>Object.assign(s.paint,{kin,rgb,own,lit:0,rose:0,ends:0,sees:.95},o)
  const R=h=>.80-.05*h/18+.02*sin(PI*h/18)
  function drums(c,i){
    const y=floor(i/ny),cx=(c.x+.5)*2,cz=(c.z+.5)*2,h=(y-1)*2,own=k=>(noise(i,k,3)*255)|0,off=k=>(noise(i,k,9)-.5)*.026
    const drum=(a,b,k)=>{const r=R(a),q=R(b);say(DRUM,stone.map((v,j)=>v*(.88+.24*noise(i,k,j===2?21:20))),own(k));tool.lathe([cx+off(k),0,cz+off(k+5)],[[0,a],[r-.034,a],[r-.034,a+.010],[r,a+.042],[q,b-.042],[q-.034,b-.010],[q-.034,b],[0,b]].map(([o,v])=>[o,v+2]),{sides:20,spin:noise(i,k,7)*6,v0:-a-2,H:b-a})}
    const iron=(rows,sides=20,ends=0)=>{say(IRON,metal(wood(c.id)?5:c.id),own(8),{ends});tool.lathe([cx,2,cz],rows,{sides,v0:-rows[0][1],H:rows.at(-1)[1]-rows[0][1]})}
    if(h===0){say(DRUM,stone.map(v=>v*.92),own(1),{rose:1});tool.lathe([cx,2,cz],[[0,-.05],[1.10,-.05],[1.10,.30],[1.02,.40],[0,.40]],{sides:8,spin:PI/8,shape:'flat',H:.45});tool.lathe([cx,2,cz],[[0,.40],[.92,.40],[.97,.47],[.94,.56],[R(.6),.64],[0,.64]],{sides:20,soft:true,H:.24});drum(.64,1.32,2);drum(1.32,2,3)}
    else if(h===16){drum(16,16.7,2);drum(16.7,17.25,3);say(DRUM,stone,own(4));tool.lathe([cx,2,cz],[[0,17.25],[R(17),17.25],[.80,17.36],[.92,17.56],[.95,17.66],[.95,17.76],[0,17.76]],{sides:20,H:.5,v0:-17.25});iron([[0,17.76],[.99,17.76],[.99,17.90],[.86,17.92],[.86,18.06],[0,18.06]],24,1)}
    else{const m=h+.9+.2*noise(i,1,1);drum(h,m,2);drum(m,h+2,3);if(h===4||h===10)iron([[R(m)-.02,m-.09],[R(m)+.022,m-.085],[R(m)+.022,m+.085],[R(m)-.02,m+.09]],20,1)}
  }
  function length(p){
    const {c}=p,[dx,dz]=c.d,cx=(c.x+c.o[0]+.5)*2,cz=(c.z+c.o[1]+.5)*2,timber=wood(c.id),half=t=>.66-.14*max(0,t)/c.L,foot=t=>20.16+.40*max(0,t)/c.L,P=(t,o,y)=>[cx+dx*t*2-dz*o,y,cz+dz*t*2+dx*o],k=p.a,m=p.b,w0=half(k),w1=half(m),f0=foot(k),f1=foot(m),T=21.78,g=timber?.085:.060,own=(noise(p.at,p.k,3)*255)|0
    const frame=()=>say(timber?WOOD:IRON,timber?look[c.id].slice(0,3).map(v=>v*.9+.02):metal(c.id),own,{ends:timber?0:1,rose:.4})
    frame();for(const o of [-1,1]){tool.bar(P(k,o*w0,T),P(m,o*w1,T),g,g);tool.bar(P(k,o*w0,f0),P(m,o*w1,f1),g,g);tool.bar(P(k,o*w0,f0+g),P(k,o*w0,T-g),g*.7,g*.7,[dx,0,dz]);const up=(p.k+(o>0))%2;tool.bar(P(k,o*w0,up?f0:T),P(m,o*w1,up?T:f1),g*.55,g*.55,[-dz,0,dx])
      if(p.k===p.n-1)tool.bar(P(m,o*w1,f1+g),P(m,o*w1,T-g),g*.7,g*.7,[dx,0,dz])}
    tool.bar(P(k,-w0+g,f0),P(k,w0-g,f0),g*.7,g*.7);tool.bar(P(k,-w0+g,f0),P(m,w1-g,f1),g*.5,g*.5);if(p.k===p.n-1){tool.bar(P(m,-w1+g,f1),P(m,w1-g,f1),g,g);tool.bar(P(m,-w1+g,T),P(m,w1-g,T),g,g)}
    say(WOOD,[.21,.150,.100],own,{ends:1});const D=T+g+.035;tool.bar(P(k,0,D),P(m-.012,0,D),(w0+w1)/2+.03,.035)
    if(p.heavy){say(DRUM,stone.map(v=>v*.9),own,{rose:1});const q=(k+m)/2,u=(m-k)-.12;tool.bar(P(q-u/2,0,20.86),P(q+u/2,0,20.86),w0-g-.06,.62);say(IRON,metal(5),own,{ends:1});tool.bar(P(q-.05,0,20.86),P(q+.05,0,20.86),w0-g-.03,.65)}
    const at=P(0,0,0);if(k<=0&&m>0){say(IRON,metal(timber?5:c.id),own,{ends:1});const y=20.75;tool.lathe([at[0]+dz*.62,y,at[2]-dx*.62],[[0,0],[.50,0],[.50,.05],[.34,.07],[.34,1.17],[.50,1.19],[.50,1.24],[0,1.24]],{sides:18,axis:[-dz,0,dx]})}
    if(p.k===p.n-1){say(IRON,metal(5),own,{ends:0});const e=P(c.L,0,20.62);tool.lathe([e[0]+dz*.09,e[1],e[2]-dx*.09],[[0,0],[.40,0],[.40,.03],[.33,.07],[.33,.11],[.40,.15],[.40,.18],[0,.18]],{sides:20,axis:[-dz,0,dx]})}
  }
  const post=new Map();for(const c of list)for(const i of c.post)post.set(i,c)
  // A thing to draw is a block of a post, or a length of an arm.
  return {has:i=>owner.has(i),touched:i=>post.has(i)?[i]:(byCell.get(i)??[]).map(p=>p.at),draw(things){for(const p of things)typeof p==='number'?drums(post.get(p),p):length(p)},
    standing:k=>[...[...post.keys()].filter(i=>M.chunkOf(i)===k&&here(i)),...panels.filter(p=>M.chunkOf(p.at)===k&&p.cells.some(here))],
    among(cells){const l=new Set();for(const i of cells){if(post.has(i))l.add(i);for(const p of byCell.get(i)??[])if(p.at===i)l.add(p)}return [...l]}}
}
