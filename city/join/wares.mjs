// What hangs, stands and is carried in the town: lanterns on cords, lit boxes, bells, crates, the block on a crane's rope. The fight asks for each as one cube of
// a certain size and paint (../../fight/skyline.mjs, `draw`); here every such cube has a shape. One shape is drawn many times in one call.
//
// Rule: size and paint say what a thing is (`wareOf`). A cube that is hot, marked or of any other size is not ours.
// Mass: ribs, caps, rings to hang by, battens, a rim on a bell that has been rung.
import {makeStore,makeTools,IRON,WOOD,LAMP} from './bench.mjs'
const {PI,sin,abs}=Math
const DARK=[.055,.050,.046],BRASS=[.42,.27,.11],CEDAR=[.20,.125,.075]
// The shapes, each at the size the fight asks for most. s: the side of its cube.
const SHAPES={
  // round, of paper, on bamboo rings
  paper:{s:1.25,build(t,say,rgb){say(LAMP,rgb,{lit:.68,rose:111/255});const B=[];for(let k=0;k<=9;k++){const v=k/9;B.push([.235+.235*Math.pow(sin(PI*v),.62),-.44+.82*v])}t.lathe([0,0,0],B,{sides:16,soft:true,v0:.44,H:.82});cap(t,say,.255,.40);cap(t,say,.245,-.48,.06);say(IRON,BRASS);t.lathe([0,0,0],[[0,-.60],[.030,-.585],[.030,-.55],[.012,-.54],[.012,-.48],[0,-.48]],{sides:8,H:.1,v0:.6});ring(t,say)}},
  // tall, of oiled paper, with a dark cap at each end
  lantern:{s:1.25,build(t,say){say(LAMP,[1.0,.44,.13],{lit:1,rose:109/255});const B=[];for(let k=0;k<=7;k++){const v=k/7;B.push([.27+.115*Math.pow(sin(PI*v),.55),-.46+.86*v])}t.lathe([0,0,0],B,{sides:16,soft:true,v0:.46,H:.86});cap(t,say,.29,.42);cap(t,say,.29,-.50,.07);ring(t,say);say(IRON,BRASS);t.lathe([0,0,0],[[0,-.66],[.026,-.62],[.026,-.55],[0,-.50]],{sides:8,H:.1,v0:.7})}},
  // four panes in an iron frame under a small roof
  box:{s:1.25,build(t,say,rgb){const a=.335,b=.405,y=-.44,Y=.36,c=[[1,1],[-1,1],[-1,-1],[1,-1]];say(LAMP,rgb,{lit:.78,rose:3/255});for(let k=0;k<4;k++){const p=c[k],q=c[(k+1)%4],n=[p[0]+q[0],-.17,p[1]+q[1]].map(v=>v/2.03),w=a*2;t.face([[p[0]*a,y,p[1]*a],[q[0]*a,y,q[1]*a],[q[0]*b,Y,q[1]*b],[p[0]*b,Y,p[1]*b]],n,[[0,0],[w,0],[w,Y-y],[0,Y-y]],w,Y-y)}
    say(IRON,DARK,{ends:0});for(const [x,z] of c)t.bar([x*a,y,z*a],[x*b,Y,z*b],.026,.026,[1,0,0]);for(let k=0;k<4;k++){const p=c[k],q=c[(k+1)%4];t.bar([p[0]*a,y,p[1]*a],[q[0]*a,y,q[1]*a],.032,.030);t.bar([p[0]*b,Y,p[1]*b],[q[0]*b,Y,q[1]*b],.030,.030)}
    t.lathe([0,0,0],[[0,y-.075],[a*1.02,y-.06],[a*1.22,y-.01],[0,y-.01]],{sides:4,spin:PI/4,shape:'flat',H:.1});t.lathe([0,0,0],[[0,Y+.02],[b*1.72,Y+.02],[b*1.72,Y+.05],[b*.55,Y+.20],[b*.52,Y+.25],[0,Y+.30]],{sides:4,spin:PI/4,shape:'flat',H:.3});ring(t,say,Y+.27)}},
  // a bell with its rim, open underneath
  bell:{s:1.15,build(t,say){say(IRON,[.46,.30,.115],{rose:0});const out=[[0,.50],[.13,.495],[.20,.46],[.235,.40],[.255,.28],[.285,.10],[.325,-.10],[.385,-.28],[.470,-.40],[.500,-.445],[.500,-.485],[.465,-.50]],in_=[[.43,-.46],[.36,-.30],[.29,-.08],[.24,.20],[.17,.40],[0,.42]];t.lathe([0,0,0],[...out,...in_],{sides:24,soft:true,v0:.5,H:1});for(const y of [.30,-.16,-.33])t.lathe([0,0,0],[[.24,y-.02],[at(out,y)+.014,y-.015],[at(out,y)+.014,y+.015],[.24,y+.02]],{sides:24,H:.04,v0:.02-y});say(IRON,DARK);t.lathe([0,0,0],[[0,-.56],[.07,-.53],[.085,-.47],[.06,-.42],[.018,-.38],[.018,.30],[0,.30]],{sides:10,soft:true,H:.9,v0:.6});ring(t,say,.50,.075)}},
  // boards in a frame, with rope round it
  crate:{s:1.9,build(t,say,rgb){const a=.86,b=.93,g=.085;say(WOOD,rgb,{ends:0});for(const [n,u,v] of [[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]]]){const P=(x,y)=>[0,1,2].map(k=>n[k]*a+u[k]*x*a+v[k]*y*a);t.face([P(-1,-1),P(1,-1),P(1,1),P(-1,1)],n,[[0,0],[2*a,0],[2*a,2*a],[0,2*a]],2*a,2*a)}
    say(WOOD,rgb.map(v=>v*.62+.008),{ends:0});const e=b-g;for(const x of [-1,1])for(const y of [-1,1]){t.bar([-b,x*e,y*e],[b,x*e,y*e],g,g);t.bar([x*e,-e+g,y*e],[x*e,e-g,y*e],g,g,[1,0,0]);t.bar([x*e,y*e,-e+g],[x*e,y*e,e-g],g,g)}
    for(const s of [-1,1]){t.bar([-e+g,-e+g,s*(a+.02)],[e-g,e-g,s*(a+.02)],.030,.075,[-1,1,0]);t.bar([s*(a+.02),-e+g,-e+g],[s*(a+.02),e-g,e-g],.030,.075,[0,1,-1])}
    say(WOOD,[.46,.36,.21],{ends:0});for(const x of [-.36,.36]){const r=b+.018;t.bar([x,-r,-r],[x,r,-r],.024,.024,[1,0,0]);t.bar([x,-r,r],[x,r,r],.024,.024,[1,0,0]);t.bar([x,-r,-r],[x,-r,r],.024,.024);t.bar([x,r,-r],[0,1.30,0],.022,.022,[1,0,0]);t.bar([x,r,r],[0,1.30,0],.022,.022,[1,0,0])}}},
  // the block on a crane's rope: two cheeks, a wheel, a hook
  hook:{s:1.25,build(t,say){say(IRON,[.30,.17,.045],{ends:1});for(const z of [-1,1]){t.bar([0,-.24,z*.15],[0,.40,z*.15],.030,.27,[1,0,0])}say(IRON,DARK);t.lathe([0,.08,-.12],[[0,0],[.33,0],[.33,.03],[.27,.07],[.27,.17],[.33,.21],[.33,.24],[0,.24]],{sides:18,axis:[0,0,1],H:.24});t.lathe([0,.08,-.21],[[0,0],[.07,.01],[.07,.41],[0,.42]],{sides:10,axis:[0,0,1],H:.42});t.lathe([0,0,0],[[0,.40],[.11,.40],[.085,.52],[.03,.60],[0,.62]],{sides:10,soft:true,H:.3});
    t.lathe([0,0,0],[[0,-.38],[.085,-.36],[.085,-.24],[0,-.22]],{sides:12,H:.2,v0:.4});let was=null;for(let k=0;k<=9;k++){const q=PI*.5-k/9*PI*1.55,p=[Math.cos(q)*.135,-.54+sin(q)*.155,0];if(was)t.bar(was,p,.036-.0016*k,.036-.0016*k,[0,0,1]);was=p}}},
  // a fat jar on a stall
  jar:{s:.36,build(t,say,rgb){say(IRON,rgb.map(v=>v*.8+.03),{rose:0});t.lathe([0,0,0],[[0,-.18],[.10,-.18],[.155,-.12],[.170,-.02],[.145,.08],[.085,.135],[.082,.155],[.10,.165],[.10,.178],[0,.178]],{sides:14,soft:true,H:.36,v0:.18})}}
}
const at=(rows,y)=>{for(let k=0;k+1<rows.length;k++)if(rows[k][1]>=y&&rows[k+1][1]<=y)return rows[k][0]+(rows[k+1][0]-rows[k][0])*(rows[k][1]-y)/(rows[k][1]-rows[k+1][1]||1);return rows[0][0]}
const cap=(t,say,r,y,h=.075)=>{say(WOOD,DARK,{ends:0});t.lathe([0,0,0],[[0,y-.012],[r,y-.012],[r+.028,y],[r+.028,y+h*.55],[r-.02,y+h],[0,y+h]],{sides:16,H:h,v0:-y})}
const ring=(t,say,y=.47,r=.055)=>{say(IRON,DARK);let was=null;for(let k=0;k<=8;k++){const a=k/8*2*PI,p=[sin(a)*r,y+r+Math.cos(a)*r,0];if(was)t.bar(was,p,.013,.013,[0,0,1]);was=p}t.bar([0,y+2*r,0],[0,.75,0],.010,.010,[1,0,0])}

// Which shape, by paint and size. ids: the paints by name (../../fight/city.mjs), so none is written here as a number.
export function makeWares(paints,look){
  const near=(s,v)=>abs(s-v)<.002,kinds=[],byKey=new Map(),glow=id=>look[id].slice(4,7),own=id=>look[id].slice(0,3)
  const add=(name,shape,rgb)=>{const s=makeStore(),t=makeTools(s),say=(kin,c,o={})=>Object.assign(s.paint,{kin,rgb:c.map(v=>Math.max(0,Math.min(1,v))),lit:0,rose:0,ends:0,own:90,sees:.95},o);SHAPES[shape].build(t,say,rgb);kinds.push({name,size:SHAPES[shape].s,still:shape!=='crate'&&shape!=='hook'&&shape!=='bell'||name==='stall',data:s.bytes().slice(),index:Uint16Array.from(s.index)});return kinds.length-1}
  const K={lantern:add('lantern','lantern'),cool:add('cool','box',[.62,.84,1.0]),warm:add('warm','paper',[1.0,.66,.34]),bale:add('bale','paper',[1.0,.72,.42]),bell:add('bell','bell'),crate:add('crate','crate',own(paints.cedarRed).map(v=>v*.9)),stall:add('stall','crate',CEDAR),hook:add('hook','hook'),jarA:add('jarA','jar',BRASS),jarB:add('jarB','jar',own(paints.cedarRed)),jarC:add('jarC','jar',[.10,.24,.20])}
  const of=(id,s)=>{const p=paints;if(id===p.lantern)return s>=.6?K.lantern:-1;if(id===p.bell)return s>=.9?K.bell:near(s,.36)?K.jarA:-1
    if(near(s,1.25))return id===p.strip?K.cool:id===p.cedarDark||id===p.bronze?K.hook:K.warm;if(near(s,1.9))return id===p.cedarRed?K.crate:id===p.paperLit?K.bale:-1;if(near(s,1))return id===p.cedarDark?K.stall:-1;if(near(s,.36))return id===p.cedarRed?K.jarB:K.jarC;return -1}
  return {kinds,K,of(id,s){const k=id*4096+Math.round(s*1000);let v=byKey.get(k);if(v===undefined)byKey.set(k,v=of(id,s));return v}}
}
