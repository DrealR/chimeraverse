// The bones of the dragon, standing with its wings spread (the shape it was carved in). Plain numbers, no drawing, no clock.
//
// Metres. x to its left, y up from the ground, z ahead. One body in this town stands about four metres high, so everything here is that much larger too.
// A row is one bone on the graphics card. Between two bones that bend sharply there is a half bone, which turns half as far: a knee then folds and does not pinch.
const freeze=Object.freeze
export const TAIL=0,PELVIS=14,LOIN=15,RIB=16,CHEST=17,NECK=18,HEAD=28,JAW=29,LIDS=30,BARB=34,FIN=46,LEGS=48,LEG=11,WINGS=92,WING=19,ROWS=130
export const leg=freeze({root:0,upper:1,knee:2,lower:3,ankle:4,meta:5,pad:6,toe:7}),wing=freeze({root:0,hum:1,elbow:2,fore:3,wrist:4,hand:5,finger:6,thumb:18})
// The middle line, tail tip to the back of the skull: z, y, half width, half height above, half height below.
export const LINE=freeze([
  [-15.2,4.02,.035,.04,.04],[-14.2,4.0,.075,.085,.08],[-13,3.98,.115,.13,.12],[-11.6,3.97,.16,.185,.17],[-10.2,3.98,.215,.25,.23],[-8.8,4.02,.285,.33,.30],[-7.4,4.09,.375,.42,.39],[-6.1,4.2,.49,.53,.50],
  [-4.9,4.33,.63,.66,.62],[-3.9,4.44,.76,.76,.74],[-2.9,4.5,.84,.80,.84],[-1.9,4.52,.86,.80,.90],[-.8,4.5,.95,.82,1.06],[.4,4.5,1.15,.88,1.46],[1.5,4.58,1.24,.92,1.70],[2.4,4.76,1.14,.86,1.58],
  [3.2,5.04,.88,.72,1.18],[4.0,5.36,.66,.59,.80],[4.9,5.68,.51,.49,.57],[5.9,5.98,.455,.44,.48],[6.9,6.22,.42,.415,.43],[7.9,6.4,.40,.41,.41],[8.8,6.5,.40,.42,.41],[9.4,6.52,.40,.42,.40]].map(freeze))
export const SKULL=freeze([0,6.5,8.75]) // where the head turns
const at=z=>{const L=LINE;let i=0;while(i<L.length-2&&z>L[i+1][0])i++;const a=L[Math.max(0,i-1)],b=L[i],c=L[i+1],d=L[Math.min(L.length-1,i+2)],u=Math.max(0,Math.min(1,(z-b[0])/(c[0]-b[0])));return [1,2,3,4].map(k=>{const p=(c[k]-a[k])*.5*(c[0]-b[0])/((c[0]-a[0])*.5||1),q=(d[k]-b[k])*.5*(c[0]-b[0])/((d[0]-b[0])*.5||1),e=c[k]-b[k];return b[k]+u*(p+u*(3*e-2*p-q+u*(p+q-2*e)))})}
export const line=at
// Where each part starts, on the side of +x. The other side is the mirror.
export const FORE=freeze([[.86,4.05,2.35],[1.38,2.62,1.42],[1.28,1.02,2.02],[1.30,.26,2.30]].map(freeze))
export const HIND=freeze([[.72,4.2,-2.95],[1.34,2.78,-1.75],[1.16,1.42,-3.42],[1.24,.27,-2.86]].map(freeze))
export const FORE_TOES=freeze([[-.62,.86],[-.12,1.0],[.40,.92],[2.75,.62]].map(freeze)),HIND_TOES=freeze([[-.48,1.0],[-.02,1.16],[.44,1.02],[2.9,.6]].map(freeze)) // which way (0 is ahead), how long
export const ARM=freeze([[.86,5.28,1.75],[3.1,5.95,.55],[6.55,6.05,2.5]].map(freeze))
// Each finger: how it lies when the wing is spread (outward, up, ahead) and how long its three bones are.
export const FINGERS=freeze([
  {way:[.985,-.01,-.02],bend:[-.10,-.10,-.22],long:[3.9,3.1,2.4]},{way:[.86,0,-.50],bend:[-.05,-.10,-.16],long:[3.5,2.8,2.1]},
  {way:[.55,0,-.835],bend:[.02,-.10,-.10],long:[3.1,2.4,1.75]},{way:[.13,.01,-.99],bend:[.10,-.10,-.02],long:[2.75,2.05,1.45]}].map(f=>freeze({way:freeze(f.way),bend:freeze(f.bend),long:freeze(f.long)})))
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)}
export const fingerJoints=k=>{const f=FINGERS[k],p=[[...ARM[2]]];let d=unit(f.way);for(const l of f.long){const q=p.at(-1);p.push(q.map((x,i)=>x+d[i]*l));d=unit(d.map((x,i)=>x+f.bend[i]))}return p}
export const toeWay=(t,m=1)=>[Math.sin(t[0])*m,0,Math.cos(t[0])]
export const BARBS=freeze([freeze({from:freeze([.17,6.16,11.02]),way:freeze([.62,-.42,.30]),long:.34})]) // the long feeler beside its nose, six bones a side
export const FLANK=freeze([[.9,5.2,1.3],[.98,5.0,.2],[.92,4.86,-1.1],[.82,4.74,-2.5],[.66,4.6,-3.9]].map(freeze)) // where the wing skin joins its side
// Pivot of every row, both sides.
export const PIVOTS=(()=>{
  const P=Array.from({length:ROWS},()=>[0,4.5,0]),put=(i,p)=>{P[i]=[...p]},spine=(i,z)=>put(i,[0,at(z)[0],z])
  for(let i=0;i<14;i++)spine(TAIL+i,-14.7+i*.80);spine(PELVIS,-3.1);spine(LOIN,-1.5);spine(RIB,.1);spine(CHEST,1.7)
  for(let i=0;i<10;i++)spine(NECK+i,2.9+i*.62);put(HEAD,SKULL);put(JAW,[0,6.30,9.18]);for(let i=0;i<4;i++)put(LIDS+i,[(i<2?1:-1)*.265,6.70,9.86])
  for(const s of[0,1]){const m=s?-1:1,F=p=>[p[0]*m,p[1],p[2]]
    for(let i=0;i<6;i++){const b=BARBS[0];put(BARB+s*6+i,F(b.from.map((x,k)=>x+unit(b.way)[k]*b.long*i)))}
    for(const h of[0,1]){const J=h?HIND:FORE,T=h?HIND_TOES:FORE_TOES,o=LEGS+(h*2+s)*LEG;put(o,F(J[0]));put(o+1,F(J[0]));put(o+2,F(J[1]));put(o+3,F(J[1]));put(o+4,F(J[2]));put(o+5,F(J[2]));put(o+6,F(J[3]));T.forEach((t,k)=>{const w=toeWay(t);put(o+7+k,F([J[3][0]+w[0]*t[1]*.38,J[3][1]+.02,J[3][2]+w[2]*t[1]*.38]))})}
    const o=WINGS+s*WING;put(o,F(ARM[0]));put(o+1,F(ARM[0]));put(o+2,F(ARM[1]));put(o+3,F(ARM[1]));put(o+4,F(ARM[2]));put(o+5,F(ARM[2]));for(let f=0;f<4;f++){const j=fingerJoints(f);for(let k=0;k<3;k++)put(o+6+f*3+k,F(j[k]))}put(o+18,F(ARM[2]))}
  put(FIN,[0,at(-14.6)[0],-14.6]);put(FIN+1,[0,at(-15)[0],-15.1])
  return freeze(P.map(freeze))})()
export const mirror=i=>i>=LIDS&&i<BARB?(i-LIDS<2?i+2:i-2):i>=BARB&&i<FIN?(i-BARB<6?i+6:i-6):i>=LEGS&&i<WINGS?((i-LEGS)/LEG|0)%2?i-LEG:i+LEG:i>=WINGS?(i-WINGS<WING?i+WING:i-WING):i
export const EYE=freeze([.265,6.70,9.86]),EYE_R=.132,MOUTH=freeze([0,6.24,11.2]),RIDER=freeze([0,5.95,3.05]) // where a rider sits: ahead of the wings, on the root of the neck
