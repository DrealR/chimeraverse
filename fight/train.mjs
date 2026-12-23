// The training set. Five bodies: you and three sisters, and the one who bends all three alone.
// It says who they are, what they wear and what they sound like. The arena decides everything else.
//
// Rule: what a body wears stands for its armour. When a share of the armour is gone, that share of the dress is gone.
// Mass: the curve, the sway and the slow turn of each piece.
import {wings} from './view.mjs'
import {coats} from './city.mjs'
const {sin,cos,min,max,floor,abs,hypot,PI}=Math,four=(c,last='deep')=>[c.main,c.trim,c.light,c[last]]

// Chai carries weight: broad stone shoulders, and seven weights that circle her on one ring, slow as a mill.
function weights(put,{share,open,turned,glowing,alarm}){
  for(const s of [-1,1])for(let k=0;k<4;k++){if(k/4>share*1.35-.35)continue;put([s*(.62+.12*k),.92+.10*k-.03*k*k,-.05],.34-.05*k,k===3?1:0);if(k<3)put([s*(.62+.12*k),.72+.08*k,-.16],.24,3)}
  const n=7,R=1.30+.25*max(0,open);for(let j=0;j<n;j++){if((j+.5)/n>share*1.35-.35)continue
    const a=j/n*2*PI+turned*.55,c=cos(a),d=sin(a),y=-.12+.16*sin(a*2+turned*.4);put([c*R,y,d*R],.30,3);put([c*R,y+.17,d*R],.15,1);put([c*R,y-.17,d*R],.13,2,18+glowing*90+alarm*30)
    const b=a+PI/n;put([cos(b)*R,-.12+.16*sin(b*2+turned*.4),sin(b)*R],.07,2,14)}
  for(let k=-2;k<=2;k++)put([k*.15,1.62+.05*(2-abs(k)),.02],.17,k?1:2,k?0:20) // a low, flat crown
}
// Mei is air and sound: two tall fans at the head like open ears, and four long ribbons that remember where she was.
function ribbons(put,{share,open,time,cloak,glowing}){
  for(const s of [-1,1])for(let j=0;j<4;j++){if(j/4>share*1.35-.35)continue;const a=.55+j*.34-max(0,open)*.18;for(let k=1;k<=4;k++)put([s*(.20+cos(a)*k*.21),1.42+sin(a)*k*.21,-.06-.05*j-max(0,open)*k*.08],.17-.018*k,k===4?2:j%2?1:0,k===4?20+14*sin(time*8+j):0)}
  for(let j=0;j<4;j++){const s=j-1.5,n=floor(12*min(1,max(0,share*1.35-.35)));for(let k=0;k<n;k++){const t=k/11,w=sin(time*4.2-k*.72+j*1.4)*(.05+.22*t);put([s*.22*(1+.9*t)-cloak[0]*t*2.2+w,.62-1.45*t*(1-min(.82,hypot(...cloak)*.7))-cloak[1]*t*1.9+w*.4,-.36-.85*t-max(-.2,cloak[2])*t*2.6],.185-.075*t,k===n-1?2:(k+j)%4===3?1:0,k===n-1?16+glowing*80:0)}}
}
// Ra is light: half a sun that rises behind her, nine rays, the middle one longest.
function rays(put,{share,open,turned,glowing,alarm}){
  const n=9,at=[0,1.10,-.40],up=max(0,open);for(let j=0;j<n;j++){const u=(j-(n-1)/2)/((n-1)/2);if(abs(u)>share*1.35-.30)continue
    const a=PI/2-u*(1.42-.35*up),L=5+(j%2?0:2)-floor(abs(u)*2),c=cos(a),d=sin(a);for(let k=0;k<L;k++)put([c*(.52+k*.20),at[1]+d*(.52+k*.20),at[2]-.03*k-up*k*.07],.19-.016*k,k>=L-2?2:k%3===1?1:0,k>=L-2?26+glowing*110+alarm*30+8*sin(turned*4+j):0)}
  for(let k=0;k<12;k++){const a=k/12*2*PI+turned*.3;put([cos(a)*.40,at[1]+sin(a)*.40,at[2]],.13,1)}
  for(const s of [-1,1])for(let k=0;k<6;k++){const t=k/5;put([s*(.18+.10*t),-.05-.95*t,-.34-.30*t],.22-.03*t,k===5?2:3,k===5?14:0)} // two tails of a long coat
}
// The Wizard: a tall bent hat, a long coat, and three lights on strings.
function strings(put,{share,time,turned,cloak,glowing,alarm}){
  for(let k=0;k<9;k++){const t=k/8,w=.42*Math.pow((1-t),1.2)+.04,bend=.42*t*t;for(let j=0;j<(k<2?8:k<5?6:3);j++){const n=k<2?8:k<5?6:3,a=j/n*2*PI+k*.4;put([cos(a)*w+bend,1.52+t*1.35,sin(a)*w-.08-bend*.6],.215-.10*t,k===1?1:k===8?2:0,k===8?24:0)}}
  for(let j=0;j<12;j++){const a=j/12*2*PI;put([cos(a)*.66,1.47+.05*sin(a*3+time),sin(a)*.66],.17,3)}
  const n=9;for(let j=-3;j<=3;j++){if((abs(j)+.5)/4>share*1.4-.35)continue;for(let k=0;k<n;k++){const t=k/(n-1),w=.12*sin(turned*2.2+j*1.1+k*.5)*t;put([j*.17*(1+.75*t)-cloak[0]*t*1.7+w,.62-2.1*t*(1-min(.7,hypot(...cloak)*.55))-cloak[1]*t*1.6,-.34-.36*t-max(-.2,cloak[2])*t*2],.205-.03*t,k===n-1?1:(j+k)%5===0?3:0)}}
  for(let j=0;j<3;j++){const a=time*[1.31,1.73,2.09][j]+j*2.1,p=[cos(a)*1.25,.75+.55*sin(a*.77+j),sin(a)*1.25];put(p,.26,2,40+alarm*40+glowing*90);for(let k=1;k<5;k++)put([p[0]*(1-k/5),p[1]+(.55-p[1])*k/5,p[2]*(1-k/5)],.055,1)}
}
// paint: main, trim, light and deep, as look ids in view.mjs. tint: the colour of the light they give. slot: which of the
// four block tints they share. role: what they are here to do. note: the hum, in hertz, that a bond has to bring together.
export const cast=Object.freeze([
  {name:'Aster',side:'Sisters',role:'hero',note:146.83,paint:four(coats.aster,'pale'),dress:wings,tint:[.30,1.65,1.75],slot:0,says:'the first hero'},
  {name:'Chai',side:'Sisters',role:'weight',note:110,paint:four(coats.chai),dress:weights,tint:[1.35,.55,2.3],slot:1,says:'weight'},
  {name:'Mei',side:'Sisters',role:'air',note:220,paint:four(coats.mei),dress:ribbons,tint:[.55,1.85,1.05],slot:2,says:'air and sound'},
  {name:'Ra',side:'Sisters',role:'light',note:183.54,paint:four(coats.ra),dress:rays,tint:[2.1,1.45,.42],slot:3,says:'light'},
  {name:'Wizard',side:'Wizard',role:'wizard',note:155.56,paint:four(coats.wizard),dress:strings,tint:[2.3,.30,.42],slot:3,says:'all three powers at once'}
].map(Object.freeze))
export const tints=Object.freeze([cast[0].tint,cast[1].tint,cast[2].tint,[1,1,1]]) // what the blocks can be lit with
export const seats=()=>cast.map(c=>({name:c.name,side:c.side,note:c.note}))
// Which of them a sentence names. "Give Mei my energy" means Mei. The one who speaks is never meant.
export function named(text,names,me=-1){if(typeof text!=='string'||text.length>400)return -1;const words=text.toLowerCase().split(/[^\p{L}]+/u);return names.findIndex((n,i)=>i!==me&&words.includes(n.toLowerCase()))}
// "Be Mei" and "fly as Ra" ask to change seats. A bare "switch with Mei" is a tag, so it is not one of these.
export function wants(text,names,me=-1){if(typeof text!=='string'||text.length>80)return -1;const m=/^(?:let me |i want to |can i )?(?:be|become|play as|play|fly as|fly|i am|switch to|take)\s+(\p{L}+)[.!?]*$/iu.exec(text.trim());return m?named(m[1],names,me):-1}
