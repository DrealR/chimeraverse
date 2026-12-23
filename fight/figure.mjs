// A fighter's body as a few clean boxes: hard plates over a lit core. The
// armour the fight keeps (its blocks) decides which plates are whole, cracked
// or gone. A plate that leaves is a real thing with weight. A friend can catch
// it, carry it and put it back, and pays for the work out of their own charge.
//
// Rule: blocks decide plates, charge opens them, springs move them, and a hold
//       is a joint between two weights.
// Mass: the shapes themselves. Large quiet plates, one gold line where the eye
//       should rest, dark joints, and a crown that says who it is from afar.
import {makeSaber,needs} from './saber.mjs'
import {materialOf} from './law.mjs'
import {coats} from './city.mjs'
import {BONES,BLADE,makePose,frame,qmul,spin,whirl} from './pose.mjs'
const {min,max,abs,hypot,exp,sin,cos,PI,round,ceil}=Math
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=hypot(a[0],a[1],a[2]);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,1]}
const LINGER=.17 // seconds a blow stays in the air
const TURNED=cos(.6) // a bend of more than this between two pieces of a path is a turn back, not a curve
export const BUDGET=220,BOX=16,FAR=55 // boxes a body may spend, numbers in a box, metres past which only the outline is drawn
// A box: x y z, three sides, a turn (4), how far the top is drawn in across and along, how far it is slid forward, colour, heat, flags.
const W=7,H=13,D=4,CELL=.19
export const plates=Object.freeze(['head','heart','chestA','chestB','belly','hips','back','wingA','wingB','shoulderA','shoulderB','foreA','foreB','thighA','thighB','shinA','shinB'])
const N=plates.length,PL=Object.fromEntries(plates.map((n,k)=>[n,k]))
// One block, one plate. A is the left hand (-x), B the right.
export function plateOf(x,y,z){
  if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(z)||x<0||y<0||z<0||x>=W||y>=H||z>=D)return -1
  const u=abs(x-3),s=x<3?'A':'B'
  return PL[y<5?(y<3?'shin':'thigh')+s:y>10?'head':u===3?(y<8?'fore':'shoulder')+s:y===5?'hips':z<2?u?'wing'+s:'back':y<8?'belly':u?'chest'+s:'heart']
}
const plateAt=new Int8Array(W*H*D);for(let y=0;y<H;y++)for(let z=0;z<D;z++)for(let x=0;x<W;x++)plateAt[x+W*(z+D*y)]=plateOf(x,y,z)
// A plate is as whole as the share of its blocks still on the body.
export function wholeness(armour,full,out=new Float32Array(N)){
  const c=read(armour,'cells'),w=full.cells,n=new Uint16Array(N),m=new Uint16Array(N),ok=ArrayBuffer.isView(c)&&c.length===w.length
  for(let i=0;i<w.length;i++)if(w[i]){const p=plateAt[i];m[p]++;if(!ok||c[i])n[p]++}
  for(let p=0;p<N;p++)out[p]=m[p]?n[p]/m[p]:1
  return out
}
export const GONE=.5,CRACK=.8 // under half it lets go; under four fifths it hangs loose

// ------------------------------------------------------------- the shapes
// A part: colour, middle, sides, and maybe r (turn), t (top drawn in), s (top slid), l:1 (near only), k:1 (first to be lost),
// m (which step of the charge lights it) with g (the end it grows from), u (how hot it burns, for a part of the sun).
const b=(c,at,size,o={})=>({c,at,size,r:o.r??[0,0,0],t:o.t??[1,1],s:o.s??0,l:o.l??0,k:o.k??0,m:o.m??0,g:o.g??0,u:o.u??0})
// A part and what is fixed to it, placed in the part's own frame, so trim lies flat on the plate it belongs to.
const quat=r=>r.length===4?r:whirl(...r),on=(p,...fixed)=>[p,...fixed.map(f=>({...f,at:spin(quat(p.r),f.at).map((v,k)=>v+p.at[k]),r:qmul(quat(p.r),quat(f.r))}))]
const group=(plate,bone,parts,o={})=>({plate,bone,parts,h:o.h??[0,0,0],turn:o.turn??[0,0,0],slide:o.slide??[0,0,0],fold:o.fold??null,wide:o.wide??null,sway:o.sway??0,iris:o.iris??null})
const other=n=>typeof n==='string'?n.replace(/A$/,'B'):n,flip=v=>[-v[0],v[1],v[2]],twirl=v=>[v[0],-v[1],-v[2],...v.slice(3)]
const mirror=g=>({...g,plate:other(g.plate),bone:other(g.bone),parts:g.parts.map(p=>({...p,at:flip(p.at),r:twirl(p.r)})),h:flip(g.h),turn:twirl(g.turn),slide:flip(g.slide),fold:g.fold&&twirl(g.fold),wide:g.wide&&twirl(g.wide)})
const both=gs=>gs.flatMap(g=>[g,mirror(g)])
// A horn or a ring: boxes along an arc in the plane of two directions, thick at the root and thin at the end.
function curl(c,mid,u,v,[r0,r1],from,to,n,wide,thin,o={}){
  const out=[],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],step=(to-from)/n,R=t=>r0+(r1-r0)*t
  for(let k=0;k<n;k++){const t=(k+.5)/n,a=from+(to-from)*t,w=wide+(thin-wide)*t,next=wide+(thin-wide)*(k+1)/n,last=wide+(thin-wide)*k/n,rad=u.map((x,j)=>x*cos(a)+v[j]*sin(a)),run=u.map((x,j)=>v[j]*cos(a)-x*sin(a)),x=cr(run,rad)
    out.push({c,at:mid.map((m,j)=>m+rad[j]*R(t)+(j?0:(o.out??0)*t)),size:[last*(o.flat??1),2*Math.tan(step/2)*(R(t)+last/2),last],r:frame(x,run,rad),t:[next/last,next/last],s:0,l:o.l??0,k:0})}
  return out
}

// A wing is a crescent: narrow at the root, broad in the middle, and closing to a gold point as it curls.
function vane(root,long,c){
  const out=[];let x=0,y=0;for(const [col,a,l,wide,end,deep] of [['main',.18,root,.16,1.85,.12],[c,-.30,long*.58,.30,.80,.08],['trim',-.86,long*.62,.27,.05,.055]]){const u=[-sin(a),cos(a)],m=l+.09;out.push(b(col,[x+u[0]*(m/2-.045),y+u[1]*(m/2-.045),0],[wide,m,deep],{r:[0,0,a],t:[end,.8]}));x+=u[0]*l;y+=u[1]*l}
  const p=out[1];out.push(b('light',p.at,[.05,p.size[1]*.86,.11],{r:p.r,t:[.4,.6],l:1,k:1}));return out
}
// A face that is one light and not a pair of eyes: four points that meet, like the core below it.
const star=([x,y,z],top,low,side)=>[b('light',[x,y+top/2,z],[.075,top,.04],{t:[.08,.6]}),b('light',[x,y-low/2,z],[.075,low,.04],{r:down(),t:[.08,.6]}),...[-1,1].map(s=>b('light',[x+s*side/2,y,z-.01],[.062,side,.06],{r:[0,0,-s*PI/2],t:[.10,.6]}))]
// The free hand. At rest it is a fist; when it reaches, three fingers and a thumb swing open at the knuckles.
const palm=(k,c)=>[group(null,'wristA',big(k,[b('dark',[0,-.095,.0],[.15,.25,.27],{l:1}),b(c,[-.085,-.11,.0],[.06,.23,.30],{t:[1,.86]})])),
  ...[-1,0,1].map(s=>({...group(null,'wristA',big(k,[b(c,[.005,-.245,.098*s],[.17,.075,.082],{l:1}),b(c,[.108,-.185,.098*s],[.065,.17,.076],{r:[0,0,.16],t:[.8,.8],l:1})]),{h:[-.075*k,-.225*k,.098*s*k],turn:[-.20*s,0,-1.72]}),hand:1})),
  {...group(null,'wristA',big(k,[b(c,[.05,-.14,.165],[.19,.075,.07],{r:[0,0,-.25],t:[1,.8],l:1})]),{h:[-.04*k,-.09*k,.15*k],turn:[-.55,-.95,-.45]}),hand:1}]

// Eight sides are round enough at this size: a slab, and a cap drawn in above and below it.
const round8=(c,[x,y,z],r,deep,o={})=>{const m=r*.4142,cap=(r+m)/2;return [b(c,[x,y,z],[2*r,2*m,deep],o),b(c,[x,y+cap,z],[2*r,r-m,deep],{...o,t:[.4142,1]}),b(c,[x,y-cap,z],[2*r,r-m,deep],{...o,r:[0,0,PI],t:[.4142,1]})]}
// A face that is a low sun: a round fire in a mouth of eight shutters. At rest five stand up like the first rays of a morning and the lower three are banked over the sun's foot.
// When he gathers light they lie back like rays and the sun is whole; when he guards they close over it.
const SUN=[0,.18,.135],RIM=.205,HEAD=1.36,shutters=(k,long)=>Array.from({length:8},(_,n)=>{const a=n*PI/4,out=[sin(a),cos(a),0],along=[cos(a),-sin(a),0],hinge=SUN.map((v,j)=>v+out[j]*RIM-(j===2?.02:0)),low=n>2&&n<6?1:0,q=frame(along,[0,0,1],cross(along,[0,0,1]))
  return group('head','head',big(k,[b('main',[hinge[0],hinge[1],hinge[2]+long/2],[2*RIM*.4142,long,.05],{r:q,t:[.42,.6]})]),{h:hinge.map(v=>v*k),iris:[...cross(out,[0,0,1]),low],slide:[0,0,-.02]})})
// Law: the ring is lit by the share of the charge he has, measured along what shows above his shoulders, so half the ring is half the charge. A second band runs round the edge of each piece, for whoever sees him from the side. FILL is where each step of it begins and ends.
const gauge=(segments,step,end)=>segments.flatMap((p,k)=>{const {size:[x,y,z],r}=p,o={r,t:[1,1]};p.l=1;return [b('dark',p.at,[x+.03,y*.86,z*.62],{...o,m:-step(k)}),b('light',p.at,[x+.06,y*.84,z*.60],{...o,m:step(k),g:end(k)}),b('dark',p.at,[x*.62,y*.86,z+.03],{...o,m:-step(k),l:1}),b('light',p.at,[x*.60,y*.84,z+.06],{...o,m:step(k),g:end(k),l:1})]})
const down=(x=0,z=0)=>[PI+x,0,z] // a part hung upside down, so that its narrow end points at the ground
const toward=(x,y,z)=>{const l=hypot(x,y,z),f=hypot(x,z)||1,a=Math.acos(y/l)/f;return [z*a,0,-x*a]} // the turn that points a part's top along a direction
const big=(k,parts)=>parts.map(p=>({...p,at:p.at.map(v=>v*k),size:p.size.map(v=>v*k)})) // a head has to be read from sixty metres
// A sword is drawn from the hand. Each piece: colour, from and to (shares of the blade), how wide, how thick, how the end is drawn in, how far off the middle.
const edge=(c,a,z,wide,thick,t=[1,1],off=0,l=0)=>({c,a,z,wide,thick,t,off,l})
// The broken ring: a crown of three pieces, and three on each side.
const crown=curl('trim',[0,.24,-.12],[0,1,0],[-1,0,0],[1.20,1.20],-.54,.54,3,.27,.27,{flat:.7}),arc=curl('trim',[0,.24,-.12],[0,1,0],[-1,0,0],[1.10,1.10],.62,1.92,3,.24,.33,{flat:.65}),FILL=[0,.30,.61,.87,1]
const shapes={
  // Lean, quick, open. A white chest and white shins between teal limbs, a head between two crescents, and three long blades swept up behind each shoulder.
  aster:{paint:coats.aster,
   sword:[edge('light',0,.5,.10,.10),edge('light',.5,1,.10,.10)],groups:[
    group(null,'chest',[b('dark',[0,.50,-.04],[.50,.80,.36],{t:[1.4,1]}),b('dark',[0,1.0,0],[.18,.26,.20],{l:1}),b('main',[0,.965,-.02],[.36,.21,.33],{t:[.64,.78],l:1}),b('dark',[0,.84,-.05],[1.42,.13,.17],{l:1}),b('dark',[0,.03,0],[.26,.36,.24])]),
    group('core','chest',[b('light',[0,.68,.17],[.26,.30,.16],{t:[.2,1]}),b('light',[0,.40,.17],[.26,.28,.16],{r:down(),t:[.2,1]})]),
    ...both([
      group('chestA','chest',[...on(b('pale',[-.315,.66,.24],[.46,.46,.22],{r:[-.18,-.44,0],t:[1.24,.62]}),b('main',[-.02,-.255,-.01],[.42,.09,.20],{l:1,k:1}),b('deep',[-.12,.06,.075],[.10,.22,.05],{r:[-.09,0,.24],t:[1.7,1],l:1})),b('main',[-.23,.31,.20],[.32,.17,.17],{r:[.14,-.38,.24],t:[1.25,.9]})],{h:[-.60,.6,.10],turn:[0,-1.05,0],slide:[-.10,.03,.05]}),
      group('heart','chest',[b('main',[-.10,.57,.315],[.13,.44,.09],{r:[-.06,-.30,-.05],t:[1.15,.8]})],{h:[-.17,.57,.28],turn:[0,-1.5,0],slide:[-.05,0,.02]})]),
    group('belly','chest',[b('pale',[0,.17,.15],[.26,.13,.15],{t:[1.25,1]}),b('deep',[0,.05,.14],[.22,.10,.14],{l:1}),b('pale',[0,-.06,.13],[.22,.10,.13],{l:1,k:1})],{slide:[0,-.05,.14]}),
    group('back','chest',[b('pale',[0,.64,-.25],[.44,.50,.16],{t:[1.45,.9]}),b('main',[0,.42,-.32],[.12,.66,.12],{t:[1.5,1],l:1,k:1}),...[-.17,.17].flatMap(x=>[b('dark',[x,.33,-.31],[.17,.20,.18],{t:[.8,.8],l:1}),b('light',[x,.225,-.31],[.11,.03,.12],{l:1})])],{h:[0,.9,-.2],turn:[.35,0,0],slide:[0,.03,-.10]}),
    ...both([
      ...[[[-.30,.10,-.02],[-.24,-.74,-.63],[-.44,.87,-.22],.62,1.12],[[-.31,.02,-.06],[-.32,-.84,-.44],[-.76,.62,-.26],.54,.86],[[-.29,-.08,-.10],[-.38,-.89,-.26],[-.94,.28,-.30],.44,.60]].map(([h,fold,wide,root,long],k)=>group('wingA','back',vane(root,long,k?'deep':'pale'),{h,fold:toward(...fold),wide:toward(...wide)})),
      group('shoulderA','padA',[...on(b('main',[-.17,.06,0],[.56,.38,.58],{r:[0,0,.38],t:[.70,.66]}),b('deep',[0,-.23,0],[.49,.12,.52],{t:[1.15,1.1]}),b('pale',[0,.03,.225],[.33,.09,.05],{r:[-.27,0,0],l:1,k:1})),b('pale',[-.42,.10,-.07],[.08,.46,.36],{r:[0,0,.95],t:[.6,.35],s:-.4})],{h:[0,.2,0],turn:[0,0,.62],slide:[-.10,.06,0]}),
      group(null,'shoulderA',[b('dark',[0,-.38,0],[.20,.56,.22])]),group(null,'elbowA',[b('dark',[0,0,0],[.24,.21,.24],{l:1}),b('dark',[0,-.36,0],[.17,.60,.19],{l:1})]),
      group('foreA','elbowA',[b('main',[0,-.34,.01],[.27,.54,.31],{t:[1.32,1.25]}),b('light',[0,-.33,.19],[.045,.26,.06],{t:[1.3,1],l:1}),b('deep',[0,-.33,.17],[.12,.38,.07],{t:[1.3,1],l:1}),b('pale',[-.18,-.20,-.06],[.07,.70,.24],{t:[1,.35],s:-.55})],{h:[0,-.1,-.15],turn:[.30,0,.10],slide:[-.09,0,-.02]}),
      group('hips','pelvis',[b('main',[-.31,-.19,.02],[.10,.46,.40],{r:[0,0,-.24],t:[1,.75]})],{h:[-.28,.06,0],turn:[0,0,-.42]}),
      group('hips','pelvis',[b('deep',[-.15,-.38,-.24],[.21,.80,.06],{r:down(.18,-.08),t:[.25,1],k:1})],{h:[-.14,0,-.2],sway:.8}),
      group(null,'hipA',[b('dark',[0,-.45,-.02],[.21,.90,.23])]),
      group('thighA','hipA',[b('main',[-.02,-.40,.06],[.30,.60,.28],{t:[1.14,1.15]}),b('deep',[0,-.42,.20],[.11,.40,.07],{t:[1.5,1],l:1,k:1})],{h:[0,-.1,.1],turn:[-.24,0,0],slide:[-.03,0,.10]}),
      group(null,'kneeA',[b('dark',[0,-.44,-.02],[.17,.84,.19])]),
      group('shinA','kneeA',[b('pale',[0,-.42,0],[.24,.72,.29],{t:[1.36,1.45]}),b('main',[0,.03,.17],[.22,.30,.15],{t:[.55,.7]}),b('main',[0,-.42,.20],[.09,.50,.09],{t:[1.5,1],l:1,k:1}),b('deep',[0,-.31,-.21],[.09,.56,.30],{t:[1,.70],s:-.20,l:1})],{h:[0,-.05,-.1],turn:[.20,0,0],slide:[0,0,.09]}),
      group(null,'ankleA',[b('pale',[0,-.09,.13],[.23,.18,.56],{t:[.8,.5],s:-.18}),b('main',[0,-.13,.43],[.18,.09,.18],{t:[.7,.35],s:-.2,l:1}),b('dark',[0,-.11,-.18],[.14,.14,.18],{l:1})])
    ]),
    mirror(group(null,'wristA',[b('dark',[0,-.10,.01],[.17,.20,.25]),b('pale',[0,-.105,-.115],[.21,.21,.07],{t:[1.1,1],l:1}),b('pale',[0,-.262,.055],[.21,.085,.25],{t:[1.05,1.1]}),b('pale',[0,-.17,.20],[.20,.16,.055],{l:1}),b('pale',[.125,-.135,.11],[.065,.17,.095],{r:[.35,0,.2],l:1})])),...palm(1,'pale'),
    group(null,'wristB',[b('dark',[0,-.17,.0],[.075,.075,.56],{l:1}),b('trim',[0,-.17,.285],[.105,.105,.05],{l:1}),b('trim',[0,-.17,-.30],[.11,.11,.08],{l:1})]),
    group(null,'pelvis',[b('dark',[0,-.02,0],[.42,.30,.32],{t:[1.1,1]})]),
    group('hips','pelvis',[b('pale',[0,.10,0],[.48,.07,.38],{l:1}),b('pale',[0,-.16,.20],[.22,.46,.12],{r:down(-.10),t:[.30,.8]})],{h:[0,.1,.2],turn:[-.4,0,0]}),
    group(null,'head',big(1.24,[b('dark',[0,.02,-.03],[.15,.26,.18],{l:1}),b('dark',[0,.27,-.04],[.25,.28,.30],{t:[.8,.8]}),b('dark',[0,.12,.10],[.17,.16,.17],{r:down(-.12),t:[.6,.8],l:1}),...[-1,1].map(s=>b('deep',[.118*s,.115,.07],[.055,.24,.25],{r:down(-.10,.20*s),t:[.8,.45],l:1})),b('dark',[0,.235,.12],[.27,.13,.18]),...star([0,.245,.205],.15,.21,.135)])),
    group('head','head',big(1.24,[b('main',[0,.38,-.04],[.32,.20,.44],{t:[.66,.62]}),b('main',[0,.24,-.17],[.29,.22,.20],{l:1}),b('pale',[0,.46,-.07],[.06,.22,.36],{t:[1,.25],s:-.42,l:1}),...[-1,1].map(s=>b('main',[.19*s,.23,-.21],[.13,.18,.20],{t:[.8,.8],l:1})),...[-1,1].flatMap(s=>curl('trim',[.19*s,.35,-.15],[0,-1,0],[.34*s,0,-.94],[.24,.31],.55,3.75,4,.13,.02,{out:.13*s}).map((p,k)=>k<3?{...p,c:'pale'}:p))]),{h:[0,.3,-.2],turn:[-.12,0,0],slide:[0,.05,-.03]})
  ]},
  // Wide, heavy, shut. A broken ring in three uneven pieces behind a low head, great shoulders and fists, long cloth, flat feet.
  oro:{paint:coats.oro,
   sword:[edge('light',0,.5,.13,.13),edge('light',.5,1,.13,.13)],groups:[
    group(null,'chest',[b('dark',[0,.48,-.05],[.80,.84,.54],{t:[1.3,1]}),b('deep',[0,.92,-.01],[.60,.21,.50],{t:[.72,.80],l:1}),b('dark',[0,.02,0],[.58,.34,.42])]),
    group('core','chest',[b('light',[0,.46,.25],[.46,.66,.18],{t:[.50,1]})]), // a fire in a hearth: broad below, narrow above
    ...both([
      group('chestA','chest',[...on(b('main',[-.42,.62,.31],[.62,.58,.30],{r:[-.14,-.32,0],t:[1.22,.66]}),b('light',[-.02,.03,.125],[.06,.46,.045],{r:[-.09,0,.62],t:[.35,1],l:1,k:1})),b('deep',[-.34,.245,.27],[.42,.18,.22],{r:[.12,-.28,.16],t:[1.3,1]})],{h:[-.86,.6,.12],turn:[0,-.75,0],slide:[-.14,.02,.06]}),
      group('heart','chest',[.68,.50,.32].map(y=>b('dark',[-.10,y,.44],[.235,.09,.12],{r:[0,0,.42]})),{h:[-.24,.48,.38],turn:[0,-.12,0],slide:[-.03,0,.06]})]), // ribs that meet over it and stay there: a grate, however hot it burns
    group('belly','chest',[b('main',[0,.10,.22],[.48,.14,.20],{t:[1.15,1]}),b('deep',[0,-.03,.22],[.44,.10,.18],{l:1,k:1})],{slide:[0,-.07,.15]}),
    group('back','chest',[b('main',[0,.56,-.40],[.76,.78,.18],{t:[1.25,.9]}),b('dark',[0,.62,-.50],[.34,.38,.12],{l:1,k:1}),b('light',[0,.62,-.565],[.09,.28,.03],{t:[.4,1],l:1})],{slide:[0,.02,-.12]}),
    group('back','back',[b('deep',[0,.80,-.14],[.22,1.26,.12],{t:[.5,1]}),...gauge(crown,k=>k===1?4:3,k=>k-1),...crown],{slide:[0,.16,-.04]}),
    ...both([
      group('wingA','back',[b('dark',[-.52,.24,-.08],[1.02,.11,.11],{l:1}),...gauge(arc,k=>k?1:2,()=>1),...arc],{slide:[-.14,.03,-.05]}),
      group('wingA','back',curl('deep',[0,.24,-.12],[0,1,0],[-1,0,0],[1.10,1.04],1.90,2.70,2,.30,.05,{flat:.8}),{slide:[-.10,-.12,-.05]}),
      group('shoulderA','padA',[...on(b('main',[-.24,.09,0],[.89,.39,.88],{r:[0,0,.22],t:[.74,.72]}),b('deep',[0,.01,.375],[.42,.20,.07],{r:[-.29,0,0],t:[.8,1],l:1,k:1}),b('deep',[-.36,.01,0],[.07,.20,.44],{r:[0,0,-.25],t:[1,.8],l:1})),b('deep',[-.24,-.24,0],[.64,.28,.72],{r:[0,0,.22],t:[1.16,1.16]})],{h:[0,.3,0],turn:[0,0,.48],slide:[-.12,.06,0]}),
      group(null,'shoulderA',[b('dark',[0,-.40,0],[.30,.60,.32])]),group(null,'elbowA',[b('dark',[0,0,0],[.33,.27,.33],{l:1}),b('dark',[0,-.38,0],[.26,.66,.28],{l:1})]),
      group('foreA','elbowA',[b('main',[0,-.38,0],[.58,.64,.60],{t:[.72,.76]}),b('dark',[0,-.70,0],[.50,.07,.52],{l:1,k:1}),b('deep',[-.27,-.32,-.06],[.12,.74,.32],{t:[1,.5],s:-.4,l:1}),b('light',[0,-.40,.285],[.07,.30,.05],{t:[.5,1],l:1})],{h:[0,-.05,-.25],turn:[.26,0,.12],slide:[-.12,0,-.02]}),
      group('hips','pelvis',[b('main',[-.50,-.30,0],[.13,.72,.54],{r:[0,0,-.22],t:[1,.75]})],{h:[-.42,.06,0],turn:[0,0,-.34],sway:.25}),
      group('hips','pelvis',[b('deep',[-.23,-.40,.28],[.30,.88,.08],{r:[-.12,0,-.05],t:[.85,1]})],{h:[-.2,.05,.24],turn:[-.22,0,0],sway:.5}),
      group('hips','pelvis',[b('main',[-.27,-.68,-.355],[.44,1.48,.07],{r:[.12,0,-.07],t:[.6,1]}),b('trim',[-.31,-1.40,-.44],[.46,.07,.08],{r:[.12,0,-.07],l:1,k:1})],{h:[-.2,.05,-.265],sway:1}),
      group(null,'hipA',[b('dark',[0,-.36,0],[.32,.70,.36])]),
      group('thighA','hipA',[b('main',[-.03,-.36,.08],[.44,.54,.40],{t:[1.12,1.05]}),b('deep',[-.03,-.36,.275],[.22,.34,.07],{t:[1.3,1],l:1,k:1})],{turn:[-.20,0,0],slide:[-.04,0,.10]}),
      group(null,'kneeA',[b('dark',[0,-.40,-.02],[.26,.74,.30],{l:1})]),
      group('shinA','kneeA',[b('main',[0,-.46,0],[.54,.64,.56],{t:[.76,.82]}),b('deep',[0,-.02,.24],[.34,.32,.22],{t:[.5,.65]}),b('deep',[0,-.46,.26],[.18,.52,.13],{t:[.7,1],l:1,k:1})],{h:[0,-.05,-.2],turn:[.16,0,0],slide:[0,0,.10]}),
      group(null,'ankleA',[b('main',[0,-.10,.16],[.56,.24,.96],{t:[.78,.50],s:-.20}),b('deep',[0,-.155,.52],[.50,.13,.26],{t:[.9,.6],s:-.1,l:1})])
    ]),
    mirror(group(null,'wristA',[b('dark',[0,-.12,0],[.32,.26,.38]),b('main',[0,-.12,-.18],[.40,.27,.09],{l:1}),b('main',[0,-.315,.05],[.40,.12,.40],{t:[1.05,1.1]}),b('main',[0,-.19,.265],[.38,.21,.075]),b('main',[.225,-.17,.14],[.11,.25,.16],{r:[.35,0,.2]})])),...palm(1.62,'main'),
    group(null,'wristB',[b('dark',[0,-.17,.0],[.10,.10,.74],{l:1}),b('trim',[0,-.17,.33],[.15,.15,.06]),b('dark',[0,-.17,-.38],[.17,.17,.10],{l:1})]),
    group(null,'pelvis',[b('dark',[0,-.02,0],[.64,.32,.46])]),
    group('hips','pelvis',[b('trim',[0,.10,.02],[.82,.11,.55]),b('dark',[0,.09,.30],[.24,.20,.10],{l:1}),b('light',[0,.09,.355],[.15,.05,.03],{t:[.7,1],l:1})]),
    group(null,'head',big(HEAD,[b('dark',[0,-.04,-.02],[.27,.44,.27]),...round8('dark',[0,SUN[1],.01],.18,.225,{l:1}),...round8('light',SUN,.165,.05,{u:1}),...round8('light',[SUN[0],SUN[1],SUN[2]+.028],.105,.05,{l:1,u:2})])),
    group('head','head',big(HEAD,[...round8('main',[0,SUN[1],-.045],.235,.28),b('main',[0,SUN[1],-.245],[.40,.13,.40],{r:[-PI/2,0,0],t:[.55,.55]}),b('deep',[0,SUN[1],-.32],[.17,.05,.17],{r:[-PI/2,0,0],t:[.7,.7],l:1,k:1})]),{slide:[0,0,-.07]}),
    ...shutters(HEAD,.17)
  ]}
}
export const figures=Object.freeze(Object.keys(shapes))
// The heart opens first and the feet last.
const WAIT={heart:0,chestA:0,chestB:0,belly:.10,back:.16,wingA:.20,wingB:.20,shoulderA:.30,shoulderB:.30,head:.38,hips:.38,foreA:.46,foreB:.46,thighA:.50,thighB:.50,shinA:.62,shinB:.62},after=plates.map(n=>WAIT[n]*.8)
// The light under each plate: bone, middle, sides. A bare limb is dark with a seam of light down it, wide enough to see and never a lamp.
const under=k=>{const o=k==='oro',s=o?1.35:1;return {head:o?['head',[0,.27,-.12],[.34,.34,.10]]:['head',[0,.51,-.05],[.18,.10,.26]],heart:null,belly:['chest',[0,.06,o?.19:.12],[.30*s,.34,.10]],hips:['pelvis',[0,-.04,.0],[.46*s,.12,.36*s]],back:['chest',[0,.56,o?-.34:-.20],[.34*s,.52,.08]],shoulderA:['padA',[-.06,.02,0],[.30*s,.22,.36*s]],foreA:['elbowA',[0,-.36,0],[.21*s,.44,.23*s]],thighA:['hipA',[0,-.40,.04],[.25*s,.44,.25*s]],shinA:['kneeA',[0,-.40,.02],[.21*s,.52,.24*s]]}}
const seam=k=>k==='oro'?{belly:['chest',[0,.04,.17],[.12,.36,.14]],shoulderA:['shoulderA',[0,-.32,0],[.09,.52,.38]],foreA:['elbowA',[0,-.36,0],[.08,.50,.34]],thighA:['hipA',[0,-.38,0],[.10,.52,.42]],shinA:['kneeA',[0,-.40,-.02],[.08,.56,.36]]}:{belly:['chest',[0,.05,.08],[.09,.34,.14]],shoulderA:['shoulderA',[0,-.32,0],[.06,.46,.27]],foreA:['elbowA',[0,-.36,0],[.065,.46,.25]],thighA:['hipA',[0,-.40,-.02],[.06,.60,.30]],shinA:['kneeA',[0,-.42,-.02],[.05,.60,.24]]}
const SPOT=[...BONES,'padA','padB'],SP=Object.fromEntries(SPOT.map((n,k)=>[n,k]))
const slab=(p,paint)=>{const q=quat(p.r);return {at:p.at,size:p.size,q,t:p.t,s:p.s,l:p.l,k:p.k,m:p.m,g:p.g,u:p.u,id:paint[p.c],light:p.c==='light'}}
const ALONG=frame([0,1,0],[0,0,1],[1,0,0]) // a blade's length runs ahead of the hand, its edge faces the knuckles
function cut(kind){ // turn the drawing into flat lists, once
  const {paint,groups}=shapes[kind],list=groups.map(g=>({core:g.plate==='core',plate:g.plate===null||g.plate==='core'?-1:PL[g.plate],bone:SP[g.bone],h:g.h,turn:g.turn,slide:g.slide,fold:g.fold,wide:g.wide,sway:g.sway,iris:g.iris,hand:g.hand,parts:g.parts.map(p=>slab(p,paint))})),u=under(kind),bare=seam(kind),glow=[]
  for(const n in u){if(!u[n])continue;for(const [gone,[bone,at,size]] of [[false,u[n]],[true,bare[n]??u[n]]]){const p=b('light',at,size);glow.push({gone,plate:PL[n],bone:SP[bone],part:slab(p,paint)});if(n.endsWith('A'))glow.push({gone,plate:PL[other(n)],bone:SP[other(bone)],part:slab({...p,at:flip(at)},paint)})}}
  const mid=plates.map((_,p)=>{const m=[0,0,0];let n=0;for(const g of list)if(g.plate===p)for(const q of g.parts){const w=q.size[0]*q.size[1]*q.size[2],o=g.fold?spin(whirl(...g.fold.map((v,k)=>(v+g.wide[k])*.5)),q.at):q.at;for(let k=0;k<3;k++)m[k]+=(o[k]+(g.fold?g.h[k]:0))*w;n+=w}return m.map(v=>v/(n||1))})
  const mark=shapes[kind].sword.map(e=>({...slab(b(e.c,[0,0,0],[e.wide,1,e.thick],{t:e.t,l:e.l}),paint),q:ALONG,e}))
  return {list,glow,mid,sword:mark}
}
const TOGETHER=1.2 // metres from the middle of a plate that a block may be and still be part of it
const CLOSED=.78,BANKED=.72,AJAR=-.85,RAYS=-1.30 // how a shutter of the sun leans: over it when he guards, its lower and upper ones at rest, and laid back, radians
const ROOT=.30,PALM_=[0,-.17,0] // where the light leaves the handle
// Sabers of Chimera. Off, there is a handle and nothing else. On, light runs out of it, as thick at the end as at the start.
// Rule: no part of a blade is metal, so there is nothing to put away. Mass: the handle.
const cuts=Object.fromEntries(figures.map(k=>[k,cut(k)]))
const num=(v,lo,hi,or)=>typeof v==='number'&&v===v?v<lo?lo:v>hi?hi:v:or,fin=v=>Array.isArray(v)&&v.length>=3&&Number.isFinite(v[0])&&Number.isFinite(v[1])&&Number.isFinite(v[2])&&abs(v[0])<1e7&&abs(v[1])<1e7&&abs(v[2])<1e7
// A lost block is known by the place it came from, so it is the same block when somebody hands back a copy of it.
const cellOf=c=>{try{const {cell,x:at,v,age,held,q,still,weld,id,in:of}=c;if(!fin(at))return -1;const {x,y,z}=cell;return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(z)&&x>=0&&y>=0&&z>=0&&x<W&&y<H&&z<D?x+W*(z+D*y):-1}catch{return -1}} // every field is read here once, so one that throws makes no block at all
const cellOk=c=>{const i=cellOf(c);return i<0?-1:plateAt[i]},apart=c=>c.held!==undefined&&!c.in // carried on its own by a friend
const read=(o,k)=>{try{return o?.[k]}catch{return undefined}} // a field that throws is a field that is not there
const listOf=v=>Array.isArray(v)?v.length>1024?v.slice(-1024):v:[] // a body has 211 blocks, so no honest list is longer
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

// Rule: a light that has turned from brighter to darker, or back, keeps its way for a fifth of a second, so nothing on a body flashes more than three times a second.
const HOLD=1/5
export const calm=v=>{let way=0,since=9;return (want,k,dt)=>{since+=dt;const d=want-v;if(abs(d)>.02){const w=d>0?1:-1;if(w!==way){if(since<HOLD)return v;way=w;since=0}}return v+=d*k}}
const pieceOf=l=>l.reduce((m,c)=>max(m,num(c.in,0,1e9,0)),0) // blocks the pieces law has gathered carry its number
// Which lost plates are still whole, and where. One law, asked by every body that is drawn, in boxes or in skin.
// Law: a plate is where its blocks are together. When more than half have flown apart it is a plate no more, and each block is seen where it is.
// `state` is 0 gone, 1 cracked, 2 whole. `back` is 1 on the step a lost plate is put back.
export function makeLoose(full){
  const state=new Uint8Array(N).fill(2),back=new Uint8Array(N),share=new Float32Array(N).fill(1),left=new Array(N).fill(null),mine=new Map();let list=[],seen=false
  return {state,back,share,get list(){return list},holds:c=>{const m=mine.get(cellOf(c));return !!m&&(m===c||hypot(m.x[0]-c.x[0],m.x[1]-c.x[1],m.x[2]-c.x[2])<8)},
    step(fighter){
      const f={x:read(fighter,'x'),armour:read(fighter,'armour'),chips:read(fighter,'chips')},X=fin(f.x)?f.x:[0,0,0]
      wholeness(f.armour,full,share);const chips=listOf(f.chips);let here=null;if(chips.length){here=new Array(plateAt.length);for(const c of chips){const i=cellOf(c);if(i>=0&&!apart(c))here[i]=c}}mine.clear();list=[]
      for(let p=0;p<N;p++){const s=share[p]<GONE?0:share[p]<CRACK?1:2;if(s===0&&(state[p]!==0||!seen))left[p]=chips.filter(c=>cellOk(c)===p&&!apart(c)&&(!seen||num(c.age,0,1e9,0)<.3||hypot(c.x[0]-X[0],c.x[1]-X[1],c.x[2]-X[2])<2.5));back[p]=s!==0&&seen&&state[p]===0?1:0;if(s!==0)left[p]=null;state[p]=s
        if(left[p]){const id=pieceOf(left[p]);left[p]=here?left[p].map(c=>here[cellOf(c)]).filter(c=>c&&(!id||c.in===id)):[];if(!left[p].length)left[p]=null}
        let c=left[p];if(!c)continue;if(!c[0].in){const m=[0,0,0];for(const v of c)for(let i=0;i<3;i++)m[i]+=v.x[i]/c.length;const all=c.length;c=c.filter(v=>hypot(v.x[0]-m[0],v.x[1]-m[1],v.x[2]-m[2])<TOGETHER);if(c.length*2<all)continue}
        const at=[0,0,0];for(const v of c){mine.set(cellOf(v),v);for(let i=0;i<3;i++)at[i]+=v.x[i]/c.length}
        const age=num(c[0].age,0,60,0),own=c[0].q,turn=Array.isArray(own)&&own.length===4&&own.every(Number.isFinite)&&abs(hypot(...own)-1)<1e-3?own:whirl(1.7*min(age,2.4)+.3,2.6*min(age,2.4)+p,.9*min(age,2.4));list.push({of:fighter,plate:p,x:at,q:turn,still:c[0].still===true,cells:c})}
      seen=true;return list
    }}
}
export function makeFigure(kind,full){
  const who=typeof kind==='string'&&Object.hasOwn(shapes,kind)?kind:'aster',{list,glow,mid}=cuts[who],sword=cuts[who].sword.map(p=>({...p,at:[...p.at],size:[...p.size]}))
  const boxes=new Float32Array(BUDGET*BOX),open=new Float32Array(N),off=makeLoose(full),{state,share}=off,fresh=new Float32Array(N)
  const Q=SPOT.map(()=>[0,0,0,1]),P=SPOT.map(()=>[0,0,0]);let n=0,t=0,blew=false,fan=.5,wind=[0,0,0],pull=[0,0,0],drawn=0,path=0,was_=null,sun=.5;const swept=[],saber=makeSaber(),drives=calm(0),suns=calm(.5),rings=calm(0),part={at:[0,0,0],size:[0,0,0],q:null,t:null,s:0,id:0}
  function put(p,q,at,heat,flag){ // one part, from its own place to the world's
    if(n>=BUDGET)return;const j=n++*BOX,[x,y,z]=p.at,a=q[1]*z-q[2]*y+q[3]*x,c=q[2]*x-q[0]*z+q[3]*y,d=q[0]*y-q[1]*x+q[3]*z,e=p.q
    boxes[j]=at[0]+x+2*(q[1]*d-q[2]*c);boxes[j+1]=at[1]+y+2*(q[2]*a-q[0]*d);boxes[j+2]=at[2]+z+2*(q[0]*c-q[1]*a);boxes[j+3]=p.size[0];boxes[j+4]=p.size[1];boxes[j+5]=p.size[2]
    boxes[j+6]=q[3]*e[0]+q[0]*e[3]+q[1]*e[2]-q[2]*e[1];boxes[j+7]=q[3]*e[1]-q[0]*e[2]+q[1]*e[3]+q[2]*e[0];boxes[j+8]=q[3]*e[2]+q[0]*e[1]-q[1]*e[0]+q[2]*e[3];boxes[j+9]=q[3]*e[3]-q[0]*e[0]-q[1]*e[1]-q[2]*e[2]
    boxes[j+10]=p.t[0];boxes[j+11]=p.t[1];boxes[j+12]=p.s;boxes[j+13]=p.id;boxes[j+14]=heat;boxes[j+15]=flag
  }
  // The path of a blow is where the point of the blade was in the last LINGER seconds, so it is as long as the blow was fast.
  // Rule: the arc is the blade's own. Mass: one crescent, broad at the blade and closing to a point, instead of a row of rods.
  function trace(pose,dt,blow,few,id,flag){
    const T=pose.tip,H=pose.hand,quick=dt>0&&was_?hypot(T[0]-was_[0],T[1]-was_[1],T[2]-was_[2])/dt:0;was_=[T[0],T[1],T[2]]
    if(blow&&!blew)swept.length=0;blew=blow // every stroke has a path of its own
    if(blow&&dt>0&&(swept.length||quick>14)){const l=swept.length,s={t,p:was_,u:[(H[0]-T[0])/BLADE,(H[1]-T[1])/BLADE,(H[2]-T[2])/BLADE]};if(l>1&&t-swept[l-2].t<1/125)swept[l-1]=s;else swept.push(s)}
    while(swept.length&&(swept[1]?.t??swept[0].t)<t-LINGER)swept.shift();if(swept.length<2)return 0
    const line=[],at=(a,b,c,d,k)=>[0,1,2].map(i=>b[i]+.5*k*(c[i]-a[i]+k*(2*a[i]-5*b[i]+4*c[i]-d[i]+k*(3*(b[i]-c[i])+d[i]-a[i]))));let long=0
    for(let k=swept.length-1;k>0;k--){const b=swept[k],c=swept[k-1],a=swept[k+1]??b,d=swept[k-2]??c,m=max(1,ceil((b.t-c.t)*150)),end=c.t<t-LINGER?(b.t-t+LINGER)/(b.t-c.t):1
      for(let i=line.length?1:0;i<=m;i++){const u=i/m*end,p=at(a.p,b.p,c.p,d.p,u),w=b.u.map((v,j)=>v+(c.u[j]-v)*u),o=line.at(-1);if(o)long+=hypot(p[0]-o.p[0],p[1]-o.p[1],p[2]-o.p[2]);line.push({p,w,s:long})}}
    if(long<.35)return 0;const m=few?8:14,first=n;let pick,bend=1;for(let go=0;go<8&&bend;go++){pick=[];bend=0
      for(let k=0,i=1;k<=m;k++){const s=long*k/m;while(i<line.length-1&&line[i].s<s)i++;const a=line[i-1],b=line[i],u=b.s>a.s?min(1,max(0,(s-a.s)/(b.s-a.s))):0;pick.push({p:a.p.map((v,j)=>v+(b.p[j]-v)*u),w:a.w.map((v,j)=>v+(b.w[j]-v)*u)})}
      for(let i=0;i<3;i++){let was=pick[0].p;for(let k=1;k<m;k++){const p=pick[k].p,q=pick[k+1].p;pick[k].p=p.map((v,j)=>(was[j]+2*v+q[j])/4);was=p}} // a corner in the air is rounded off, its two ends stay where they are
      for(let k=1;k<m&&!bend;k++){const a=pick[k-1].p,b=pick[k].p,c=pick[k+1].p,d=dot(unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),unit([c[0]-b[0],c[1]-b[1],c[2]-b[2]]));if(d<TURNED)bend=k}if(bend){const l=long*(bend-1)/m;if(l>.35){long=l;continue}
        const s=long*(bend+1)/m;let k=1;while(k<line.length-1&&line[k].s<s)k++;line.splice(1,k-1);long=0;for(let i=1;i<line.length;i++){const a=line[i-1].p,b=line[i].p;long+=hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);line[i].s=long}if(long<.35)return 0}} // where the blade turned back on itself an older path ends; a turn right at its point is cut across
    const wide=.56*min(1,long/3)
    // Its broad side turns from the blade's own side no faster than a little at each piece, so the band never twists over.
    const mids=[],spans=[],runs=[];let side=null;for(let k=0;k<=m;k++){const a=pick[max(0,k-1)].p,b=pick[min(m,k+1)].p,g=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),flat=w=>{const d=dot(w,g);return [w[0]-g[0]*d,w[1]-g[1]*d,w[2]-g[2]*d]},own=flat(pick[k].w);let x=side?flat(side):own;if(side&&hypot(...x)<.05)x=own;if(hypot(...x)<.05)x=cross(g,[.3,1,.2]);x=unit(x);if(side&&dot(own,x)>0)x=unit(x.map((v,j)=>v+.3*own[j]));side=x;const z=wide*Math.pow((1-k/m),.8);spans.push(z);runs.push(x);mids.push(pick[k].p.map((v,j)=>v+x[j]*z/2))}
    const ahead=[];for(let k=0;k<m;k++){const a=mids[k],b=mids[k+1],l=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);ahead.push(l<1e-4?null:b.map((v,j)=>(v-a[j])/l))}
    // Rule: two pieces that meet at an angle each reach past the joint by half their breadth times the tangent of half the angle, so the outer edge has no notch.
    const reach=(k,i)=>{const a=ahead[k],b=ahead[k+1];return a&&b?min(.45,.5*spans[i]*Math.tan(.5*Math.acos(max(-1,min(1,dot(a,b)))))):0}
    for(let k=0;k<m&&n<BUDGET;k++){const y=ahead[k];if(!y)continue;const a=mids[k],b=mids[k+1],l=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),e0=k?reach(k-1,k):0,e1=k<m-1?reach(k,k+1):0,w=runs[k].map((v,j)=>v+runs[k+1][j]),d=dot(w,y),x=unit([w[0]-y[0]*d,w[1]-y[1]*d,w[2]-y[2]*d]),j=n++*BOX,q=frame(x,y,cross(x,y)),f=Math.pow((1-k/m),1.5)
      for(let i=0;i<3;i++){boxes[j+i]=(a[i]+b[i]+y[i]*(e1-e0))/2;boxes[j+6+i]=q[i]}boxes[j+9]=q[3];boxes[j+3]=spans[k];boxes[j+4]=l+e0+e1;boxes[j+5]=.035;boxes[j+10]=spans[k]>0?spans[k+1]/spans[k]:0;boxes[j+11]=1;boxes[j+12]=0;boxes[j+13]=id;boxes[j+14]=6+64*f;boxes[j+15]=flag}
    return n-first
  }
  // A part that is not its full size: a segment of the ring by its share of the charge, a part of the sun by how far it has risen.
  function grown(p,q,at,heat,flag,u){
    part.q=p.q;part.t=p.t;part.s=p.s;part.id=p.id
    if(p.u){for(let i=0;i<3;i++){part.size[i]=p.size[i]*(i<2?u:1);part.at[i]=i<2?SUN[i]*HEAD+(p.at[i]-SUN[i]*HEAD)*u:p.at[i]}}
    else{const s=spin(p.q,[0,p.g*p.size[1]*(1-u)/2,0]);for(let i=0;i<3;i++){part.size[i]=p.size[i]*(i===1?u:1);part.at[i]=p.at[i]+s[i]}}
    put(part,q,at,heat,flag)
  }
  // Where a group sits: turned about its hinge, slid, then carried by its bone.
  function carry(g,o,hang,Qb,Pb){
    const k=o,f=g.fold,r=f?[f[0]+(g.wide[0]-f[0])*fan,f[1]+(g.wide[1]-f[1])*fan,f[2]+(g.wide[2]-f[2])*fan]:null;let q=whirl(g.turn[0]*k,g.turn[1]*k,g.turn[2]*k+hang)
    if(g.sway)q=qmul(whirl(pull[2]*g.sway,0,-pull[0]*g.sway),q);if(r)q=qmul(q,whirl(...r));if(g.iris){const w=2*sun-1,rest=g.iris[3]?BANKED:AJAR,a=(w<0?rest+(rest-CLOSED)*w:rest+(RAYS-rest)*w);q=qmul(q,whirl(g.iris[0]*a,g.iris[1]*a,g.iris[2]*a))}
    const h=g.h,back=f?[0,0,0]:spin(q,h),at=spin(Qb,[h[0]-back[0]+g.slide[0]*k,h[1]-back[1]+g.slide[1]*k-abs(hang)*.3,h[2]-back[2]+g.slide[2]*k]);return [qmul(Qb,q),[Pb[0]+at[0],Pb[1]+at[1],Pb[2]+at[2]]]
  }
  const self={kind:who,boxes,open,state,share,get n(){return n},get loose(){return off.list},get path(){return path},get steel(){return drawn},holds:off.holds,
    build(pose,fighter,opts){
      const f={x:read(fighter,'x'),v:read(fighter,'v'),i:read(fighter,'i'),guard:read(fighter,'guard'),act:read(fighter,'act'),armour:read(fighter,'armour'),chips:read(fighter,'chips')},dt=num(opts?.dt,0,.1,0),far=num(opts?.far,0,1e9,0)>FAR,alarm=num(opts?.alarm,0,1,0),stow=num(opts?.stow,0,1,0),X=fin(f.x)?f.x:[0,0,0],V=fin(f.v)?f.v:[0,0,0],bone=pose.bone,team=num(f.i,0,3,who==='oro'?1:0)|0,sp=hypot(...V);t+=dt;n=0
      for(let k=0;k<BONES.length;k++){const j=k*7;for(let i=0;i<3;i++)P[k][i]=bone[j+i];for(let i=0;i<4;i++)Q[k][i]=bone[j+3+i]}
      for(const [pad,arm] of [['padA','shoulderA'],['padB','shoulderB']]){const c=Q[SP.chest],a=Q[SP[arm]],s=c[0]*a[0]+c[1]*a[1]+c[2]*a[2]+c[3]*a[3]<0?-1:1,q=c.map((v,k)=>v*.62+a[k]*s*.38),l=hypot(...q)||1;Q[SP[pad]]=q.map(v=>v/l);P[SP[pad]]=P[SP[arm]]}
      // ---- blocks decide plates
      off.step(f);for(let p=0;p<N;p++)fresh[p]=state[p]===0?0:off.back[p]?1:max(0,fresh[p]-dt/.6)
      // ---- charge opens them, and the air pulls at what hangs
      const drive=drives(pose.drive,1,dt),k=1-exp(-dt*9),rush=min(1,max(0,sp-40)/160),guard=num(f.guard,-1,99,-1)>=0
      for(let p=0;p<N;p++)open[p]=max(smooth((drive-after[p])/.28),smooth(fresh[p])) // put back: it comes in open and hot, and closes
      sun=suns(guard?0:.5+.5*min(1,drive*1.1),1-exp(-dt*16),dt);const charged=rings(pose.charge,1-exp(-dt*12),dt) // the ring reads the true charge
      fan+=((guard?0:max(.62*(1-rush),drive*1.06)+.03*sin(t*1.9)*(1-rush))-fan)*(1-exp(-dt*(guard?16:7)))
      const b0=Q[0],w=spin([-b0[0],-b0[1],-b0[2],b0[3]],V);for(let i=0;i<3;i++){wind[i]+=(max(-1,min(1,w[i]/110))-wind[i])*k;pull[i]=wind[i]*(i===2?.75:.4)}pull[2]+=.05*sin(t*2.1)
      const hot=alarm*14,cloth=[pull[0],pull[1],pull[2]];pull=cloth
      // ---- the body
      for(const g of list){const p=g.plate;if(p>=0&&state[p]===0)continue
        const o=p>=0?open[p]:g.hand?pose.open:0,hang=p>=0&&state[p]===1?(p&1?.13:-.13):0,[q,at]=o>0||p>=0&&(hang||g.fold||g.sway||g.iris)?carry(g,o,hang,Q[g.bone],P[g.bone]):[Q[g.bone],P[g.bone]]
        for(const s of g.parts){if(far&&s.l||hang&&s.k)continue;if(s.m){const m=abs(s.m),u=min(1,(charged-FILL[m-1])/(FILL[m]-FILL[m-1])),lit=u>(far?.5:.03);if(s.m>0?lit:far?!lit:u<1)if(s.m>0)grown(s,q,at,40,8|team,far?1:u);else put(s,q,at,0,8|team);continue}if(s.u){grown(s,q,at,(s.u-1)*(20+90*max(0,2*sun-1))+hot,8|team,sun<.5?.56+.88*sun:.72+.56*sun);continue}put(s,q,at,g.core?min(255,46+150*drive+hot*4):s.light?16+90*drive+hot*3:max(hang?20:hot,p>=0?210*fresh[p]:0),(p>=0&&!s.light?4:0)|8|team)}}
      // ---- the saber: on for a blow, a guard or a charge. It is on at once, and it goes out a while after the last need of it
      drawn=saber(needs(f,drive),dt,stow);const long=(BLADE-ROOT)*drawn,hb=SP.wristB
      if(drawn>0)for(const s of sword){const e=s.e;s.size[1]=long*(e.z-e.a);s.at[0]=0;s.at[1]=PALM_[1]+e.off;s.at[2]=ROOT+long*(e.a+e.z)/2;put(s,Q[hb],P[hb],190,8|team)}
      for(const g of glow){const p=g.plate;if(g.gone!==(state[p]===0))continue;const o=max(open[p],state[p]===0?.30+.12*sin(t*13+p):state[p]===1?.2:0);if(o>.04&&!(far&&state[p]))put(g.part,Q[g.bone],P[g.bone],min(255,10+130*o*max(.4,drive)),8|team)}
      // ---- what came off is drawn where its blocks are
      for(const {plate:p,x:at,q:turn,cells:c} of off.list){const age=num(c[0].age,0,60,0)
        const m=spin(turn,mid[p]),o=[at[0]-X[0]-m[0],at[1]-X[1]-m[1],at[2]-X[2]-m[2]],was=fan;fan=.5;const heat=max(0,60-age*50,190*num(c[0].weld,0,1,0));for(const g of list)if(g.plate===p){const [q,a]=g.fold?carry(g,0,0,turn,o):[turn,o];for(const s of g.parts)if(!(far&&s.l||s.m>0))put(s,q,a,heat,(s.light?0:4)|8|team)}fan=was}
      // ---- and the path of the blade
      path=trace(pose,dt,pose.cutting===true,far,shapes[who].paint.light,8|team)
      return self
    }}
  return self
}
// For a view that only knows cubes: a box laid out in cubes, no more than six along a side.
export function cubes(B,j,out){
  const s=[B[j+3],B[j+4],B[j+5]],c=max(min(s[0],s[1],s[2]),max(s[0],s[1],s[2])/6),m=s.map(v=>max(1,round(v/c))),q=[B[j+6],B[j+7],B[j+8],B[j+9]]
  for(let y=0;y<m[1];y++)for(let z=0;z<m[2];z++)for(let x=0;x<m[0];x++){const h=(y+.5)/m[1],w=1+(B[j+10]-1)*h,d=1+(B[j+11]-1)*h,v=spin(q,[((x+.5)/m[0]-.5)*s[0]*w,(h-.5)*s[1],((z+.5)/m[2]-.5)*s[2]*d+B[j+12]*s[2]*h]);out(B[j]+v[0],B[j+1]+v[1],B[j+2]+v[2],c*min(1,max(.35,w,d)))}
}
const SEEN=['i','v','face','act','down','guard','wait','charge','charging','step','armour','chips'] // all a body is asked for to be drawn
// Stands in for the puppet in view.mjs: the same call, the same hand and tip.
const plain={[coats.aster.dark]:coats.oro.dark,[coats.aster.deep]:coats.aster.main,[coats.oro.deep]:coats.oro.dark,[coats.oro.pale]:coats.aster.pale} // colours an older view does not have yet
export function makePuppet(i,full,kind=i?'oro':'aster'){
  const pose=makePose(kind),fig=makeFigure(kind,full),hand=[0,0,0],tip=[0,0,0],B=fig.boxes
  return {hand,tip,pose,figure:fig,holds:fig.holds,draw(view,f,x,o){
    const {dt=0,time=0,glowing=0,alarm=0,foe=null,far=0,reach=null,tended=0,stow=reach||tended?1:0}=o??{}
    const g={x};for(const k of SEEN)g[k]=read(f,k);pose.step(g,{dt,foe,glowing,reach,tended});fig.build(pose,g,{dt,time,alarm,far,stow});for(let k=0;k<3;k++){hand[k]=x[k]+pose.hand[k];tip[k]=x[k]+pose.tip[k]}
    const known=view.look;for(let n=0,j=0;n<fig.n;n++,j+=BOX){const id=B[j+13],hash=(id&7)===2?128:(n*37)&255 // plates differ a little from each other, lights do not
      if(view.box)view.box(x[0]+B[j],x[1]+B[j+1],x[2]+B[j+2],B[j+3],B[j+4],B[j+5],B[j+6],B[j+7],B[j+8],B[j+9],B[j+10],B[j+11],B[j+12],known&&!known[id]?plain[id]??id:id,B[j+14],hash,B[j+15]|16)
      else cubes(B,j,(a,b,c,s)=>view.cube(x[0]+a,x[1]+b,x[2]+c,s,B[j+6],B[j+7],B[j+8],B[j+9],known&&!known[id]||!known?plain[id]??id:id,B[j+14],hash,B[j+15]))}
    return pose.q
  }}
}

// ------------------------------------------------------------- off, carried, and back on
export const SHELL_MASS=240,GRASP=3.2,ARM=1.2,FIT=1.9,MATCH=12,CATCH=40,WELD=2e5,PULL=1.6,TORN=2,CAP=4e7 // kg of armour on a whole body; metres a hand reaches out to catch, and holds at; metres and m/s to fit a plate; m/s a hand can catch; watts of the weld; m/s the arm draws in; metres of pull before the fingers open; joules a body can hold
const EDGE=.30,EACH=SHELL_MASS/211,TAUT=12,CALM=.9,ROOM=48
// To join a block again costs what it cost to tear it out: its six faces times how tough it is.
export const energyIn=cells=>cells.reduce((e,c)=>e+6*CELL*CELL*materialOf(num(c?.id,0,255,4)&7).toughness,0)
const able=h=>h!==null&&typeof h==='object'&&fin(h.x)&&fin(h.v)&&typeof h.mass==='number'&&h.mass>0&&h.mass<1e9
const shove=(h,J,s)=>{for(let k=0;k<3;k++){h.v[k]+=s*J[k]/h.mass;if(Array.isArray(h.p)&&Number.isFinite(h.p[k]))h.p[k]+=s*J[k]}}
export function makePieces({gravity=16,drag=.02}={}){
  const list=[],events=[];let made=0
  // What was paid for a job not finished goes back to the one who paid, as far as they have room for it.
  const home=p=>{if(p.held&&p.paid){const b=p.held.by;b.charge+=min(p.paid,max(0,CAP-b.charge))}p.paid=p.done=0;p.held=null},free=p=>{home(p);for(const c of p.cells)if(c.in===p.id){delete c.in;delete c.weld}}
  const spot=p=>{const h=p.held;return [h.by.x[0]+h.off[0],h.by.x[1]+h.off[1],h.by.x[2]+h.off[2]]},pair=p=>p.mass*p.held.by.mass/(p.mass+p.held.by.mass),mineOnly=p=>list.includes(p),tense=p=>{const s=spot(p);return .5*pair(p)*TAUT*TAUT*(Math.pow((p.x[0]-s[0]),2)+Math.pow((p.x[1]-s[1]),2)+Math.pow((p.x[2]-s[2]),2))}
  // The hand closes where the piece is, so taking hold is free. Drawing it in stretches the joint, and the holder pays for every joule of that.
  const draw=(p,h)=>{const o=p.held.off,l=hypot(...o),b=p.held.by;if(l<=ARM||!(b.charge>0)||!Number.isFinite(b.charge))return;const was=tense(p),k=max(ARM,l-PULL*h)/l;p.held.off=o.map(v=>v*k);const work=max(0,tense(p)-was);if(work>b.charge)p.held.off=o;else b.charge-=work}
  const law={list,events,room:ROOM,
    clear(){for(const p of list)free(p);list.length=0},
    // Blocks of one plate that left together are one body: their weight, their mean speed, and the turning they carried.
    step(fighters,dt,o={}){
      events.length=0;const sets=new Map(),chipsOf=(f,id)=>{let s=sets.get(f);if(!s){sets.set(f,s=new Map());for(const c of listOf(read(f,'chips')))if(cellOf(c)>=0&&c.in){if(c.held!==undefined){delete c.in;delete c.weld;continue}const l=s.get(c.in);if(l)l.push(c);else s.set(c.in,[c])}}return s.get(id)??[]};const h=num(dt,0,.1,0),g=num(o?.gravity,0,100,gravity),d=num(o?.drag,0,10,drag),solid=typeof o?.solid==='function'?o.solid:null
      if(Array.isArray(fighters))for(const f of fighters){const chips=listOf(read(f,'chips'));if(!chips.length||!ArrayBuffer.isView(read(read(f,'armour'),'cells')))continue
        const lost=new Array(N).fill(null),still=new Uint16Array(N);for(const c of chips){const p=cellOk(c);if(p>=0&&c.in===undefined&&c.held===undefined&&fin(c.v)&&(num(c.age,0,1e9,0)<.3))(lost[p]??=[]).push(c)}
        if(!lost.some(l=>l))continue;for(let i=0;i<f.armour.cells.length&&i<plateAt.length;i++)if(f.armour.cells[i])still[plateAt[i]]++
        for(let p=0;p<N;p++){const c=lost[p];if(!c||list.some(q=>q.of===f&&q.plate===p)||still[p]/COUNT[p]>=GONE)continue
          const m=c.length,x=[0,0,0],v=[0,0,0],r=[0,0,0];for(const q of c)for(let k=0;k<3;k++){x[k]+=q.x[k]/m;v[k]+=q.v[k]/m;r[k]+=[q.cell.x,q.cell.y,q.cell.z][k]/m}
          const w=[0,0,0];let I=.02;for(const q of c){const a=[q.cell.x-r[0],q.cell.y-r[1],q.cell.z-r[2]].map(s=>s*CELL),u=q.v.map((s,k)=>s-v[k]);w[0]+=a[1]*u[2]-a[2]*u[1];w[1]+=a[2]*u[0]-a[0]*u[2];w[2]+=a[0]*u[1]-a[1]*u[0];I+=(Math.pow(a[0],2)+Math.pow(a[1],2)+Math.pow(a[2],2))*2/3}
          const s=hypot(...w)/I,cap=s>14?14/s:1,q={id:++made,plate:p,name:plates[p],of:f,cells:c,mass:m*EACH,x,v,q:whirl(0,(p*1.7)%3,0),w:w.map(a=>a/I*cap),held:null,paid:0,done:0,still:false,age:0};for(const a of c)a.in=q.id;list.push(q);events.push({type:'off',plate:p,of:f.i,at:[...x],mass:q.mass})}}
      while(list.length>ROOM){let k=list.findIndex(p=>!p.held);if(k<0)k=0;const cells=list[k].cells;free(list[k]);for(const c of cells)c.in=0;list.splice(k,1)} // let go for good: loose blocks, not a new piece every step
      for(let k=list.length-1;k>=0;k--){const p=list[k];p.cells=chipsOf(p.of,p.id);p.mass=max(1,p.cells.length)*EACH;if(!p.cells.length){home(p);list.splice(k,1);continue}
        p.age+=h;if(p.held&&(!able(p.held.by)||num(p.held.by.down,0,99,0)>.12)){const by=p.held.by.i;home(p);events.push({type:'dropped',plate:p.plate,of:p.of.i,by,at:[...p.x]})}
        if(p.held){draw(p,h);const s=spot(p);if(hypot(p.x[0]-s[0],p.x[1]-s[1],p.x[2]-s[2])>TORN){const by=p.held.by.i;home(p);events.push({type:'dropped',plate:p.plate,of:p.of.i,by,at:[...p.x]})}}
        if(p.held){ // a hold: a stiff, calm spring solved a step ahead, so it can never give back more than it took
          const s=spot(p),mu=pair(p),B=p.held.by,den=1+TAUT*TAUT*h*h+2*CALM*TAUT*h;p.v[1]-=g*h;const J=[0,1,2].map(i=>{const u=p.v[i]-B.v[i];return -mu*(TAUT*TAUT*(p.x[i]-s[i]+u*h)+2*CALM*TAUT*u)*h/den});for(let i=0;i<3;i++)p.v[i]+=J[i]/p.mass;shove(B,J,-1);for(let i=0;i<3;i++){p.x[i]+=p.v[i]*h;p.w[i]*=exp(-h*6)}p.still=false
        }else if(!p.still){p.v[1]-=g*h;const s=hypot(...p.v),k1=1/(1+d*s*h*.1);for(let i=0;i<3;i++)p.v[i]*=k1;const to=p.x.map((v,i)=>v+p.v[i]*h)
          if(solid?.([to[0],to[1]-.3,to[2]])){if(abs(p.v[1])<4&&hypot(p.v[0],p.v[2])<6){p.still=true;p.v=[0,0,0];p.w=[0,0,0]}else{p.v=[p.v[0]*.5,abs(p.v[1])*.35,p.v[2]*.5];p.w=p.w.map(v=>v*.6)}}else p.x=to}
        const a=qmul(whirl(p.w[0]*h,p.w[1]*h,p.w[2]*h),p.q),l=hypot(...a);p.q=a.map(v=>v/l)
        for(const c of p.cells){c.x=[...p.x];c.v=[...p.v];c.q=p.q;c.still=p.still;c.weld=p.done}}
      return list
    },
    stretch:p=>p?.held&&mineOnly(p)?tense(p):0,
    // Where a hand goes: to the near edge of a plate that is held, so the palm is outside it and the fingers lie over it.
    handle(p){if(!p||!fin(p.x))return null;const by=p.held?.by;if(!by||!fin(by.x))return [...p.x];const d=[0,1,2].map(k=>p.x[k]-by.x[k]),l=hypot(...d);return l>EDGE*2?p.x.map((v,k)=>v-d[k]/l*EDGE):[...p.x]},
    grab(p,by){if(!mineOnly(p)||p.held||!able(by)||num(by.down,0,99,0)>.12)return false;const d=p.x.map((v,k)=>v-by.x[k]),l=hypot(...d);if(l>GRASP||hypot(...p.v.map((v,k)=>v-by.v[k]))>CATCH)return false;p.held={by,off:d};p.still=false;events.push({type:'caught',plate:p.plate,of:p.of.i,by:by.i,at:[...p.x]});return true},
    drop(p){if(!mineOnly(p)||!p.held)return false;home(p);return true},
    // Putting it back: near enough, slow enough, and the one who holds it pays for every joint. Half a job costs nothing.
    mend(p,owner,friend,dt){
      const h=num(dt,0,.1,0);if(!mineOnly(p)||p.of!==owner||!p.held||p.held.by!==friend||!able(owner)||!able(friend)||!(friend.charge>0)||!Number.isFinite(friend.charge)||h<=0)return false
      if(hypot(...p.x.map((v,k)=>v-owner.x[k]))>FIT||hypot(...friend.v.map((v,k)=>v-owner.v[k]))>MATCH)return false
      const cells=read(read(owner,'armour'),'cells');if(!ArrayBuffer.isView(cells))return false;p.cells=listOf(read(owner,'chips')).filter(c=>cellOf(c)>=0&&c.in===p.id);if(!p.cells.length)return false // some may have found their own way home
      const need=energyIn(p.cells),pay=min(WELD*h,need-p.paid,friend.charge);friend.charge-=pay;p.paid+=pay;p.done=need>0?min(1,p.paid/need):1;if(p.paid<need-1e-6)return true
      const back=new Set();for(const c of p.cells){const {x,y,z}=c.cell,i=x+W*(z+D*y);if(!cells[i]){cells[i]=c.id;back.add(c)}delete c.in;delete c.weld}
      owner.chips=owner.chips.filter(c=>!back.has(c));p.held=null;list.splice(list.indexOf(p),1);events.push({type:'mended',plate:p.plate,of:owner.i,by:friend.i,energy:p.paid,blocks:back.size,at:[...p.x]});p.paid=0;return true
    }}
  return law
}
// How many blocks each plate has on a whole body.
const COUNT=(()=>{const n=new Uint16Array(N);for(let y=0;y<H;y++)for(let z=0;z<D;z++)for(let x=0;x<W;x++){const u=abs(x-3),leg=y<5,arm=u===3,head=y>10;if(leg?(u===0||u>2||z===0||z===3):head?(u>1||z===3&&y===12):arm?(y<5||y>9||z===3):false)continue;n[plateOf(x,y,z)]++}return n})()
