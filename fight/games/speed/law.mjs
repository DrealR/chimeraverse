// How fast somebody really is, made visible. Numbers in, numbers out: no page, no clock.
// Rule 1, the field: everybody carries one, as big as they are heavy. At rest it is round. The faster, the more it is pressed together ahead and drawn out
//   behind. It always holds the same amount, so what it loses in front and at the sides it has at the back.
// Rule 2, two fields never lie in each other: where they meet there is one wall, nearer to the lighter one. What is pressed in here comes out elsewhere.
// Rule 3, the coils stand still in the world: their angle belongs to the way flown and not to the clock. Whoever is fast leaves many behind, so you can count.
const {min,max,hypot,sqrt,PI,cbrt}=Math
export const soft=x=>{const k=min(1,max(0,x));return k*k*(3-2*k)}
export const swift=v=>soft((v-22)/95)                    // 0 standing or walking, 1 from 117 m/s on
export const lens=v=>soft((v-28)/80)                     // the same for the eye that follows
export const size=(mass,tall=1)=>tall*1.75*cbrt(min(8,max(.12,mass/90)))
export function egg(R,v){const k=swift(v),ahead=R*(1-.3*k),behind=R*(1+1.25*k);return {R,ahead,behind,side:R*sqrt(2*R/(ahead+behind)),k}}
// How far the skin is from the body in a direction. c: how much of the direction points along the flight, -1 to 1.
export function skin(e,c){const a=c>0?e.ahead:e.behind,s=sqrt(max(0,1-c*c));return 1/sqrt(Math.pow((c/a),2)+Math.pow((s/e.side),2))}
// Where the wall between two of them stands, as metres from the first. ra, rb: how far each reaches towards the other. ma, mb: how heavy.
export function wall(dist,ra,rb,ma=1,mb=1){if(dist>=ra+rb)return null
  const over=ra+rb-dist,give=mb/(ma+mb);return {at:max(.12*dist,min(.88*dist,ra-over*give)),press:min(1,over/min(ra,rb))}}
// The skin with its dents. dents: [{n:[x,y,z] towards the other, at, press}]
export function dented(r,d,dents){let out=r,all=0;for(const q of dents){all+=q.press;const c=d[0]*q.n[0]+d[1]*q.n[1]+d[2]*q.n[2];if(c>.05){const flat=q.at/c;if(flat<out)out=flat}}
  return out<r?out:r*(1+.1*min(1,all))}
export const TURN=26 // metres flown for one turn of a coil
export const angle=(way,arm)=>way/TURN*2*PI+(arm?PI:0)   // arm 0 begins above the body, arm 1 below it
// Whom the open shutter leaves alone: the one the eye flies with and the one they look at, as a ball round each, seen from the eye.
export function keepAt(folk,off){const out=new Float32Array(8);let k=0;for(const q of folk??[]){if(k>1)break;const x=q.x??q;if(q.pri>0||!(x?.length>=3))continue;out.set([x[0]+off[0],x[1]+off[1],x[2]+off[2],4.2*(q.size??1)],k++*4)}return out}
