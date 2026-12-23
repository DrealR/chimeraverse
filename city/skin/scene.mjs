// The real city, one place to stand at a time, and a hole to punch. Used by the page and by look.mjs.
import {city} from '../../fight/city.mjs'
import {near,skyline} from '../../fight/skyline.mjs'
import {farTown} from './far.mjs'
import {worlds} from '../../fight/voyage.mjs'
const {sin,cos,tan,PI,hypot,floor,min}=Math
// The fight stands in one of three cities, one for each world. A number asks for the older city of fight/city.mjs.
export const WORLDS=worlds.map(w=>w.key)
const towns=new Map(),townOf=w=>{if(!towns.has(w.key))towns.set(w.key,near(w.key,w.seed));return towns.get(w.key)}
export const makeCity=(which=4)=>{const w=worlds.find(w=>w.key===which);return w?townOf(w).grid:city(+which,'four')}
// The town across the water, for a world that has one.
export const makeFar=(which,look,phone=false)=>{const w=worlds.find(w=>w.key===which);if(!w)return null;const t=townOf(w),mid=[t.grid.X*t.grid.cell/2,t.grid.Z*t.grid.cell/2];return farTown({key:w.key,lots:skyline(t,{phone}).lots,look,seed:w.seed,phone,mid})}
// Take every cell out of a ball (metres). Gives the numbers of the cells that went.
export function punch(g,[x,y,z],r){const S=g.cell,out=[];for(let b=floor((y-r)/S);b<=(y+r)/S;b++)for(let c=floor((z-r)/S);c<=(z+r)/S;c++)for(let a=floor((x-r)/S);a<=(x+r)/S;a++)if(g.get(a,b,c)&&hypot((a+.5)*S-x,(b+.5)*S-y,(c+.5)*S-z)<=r){g.set(a,b,c,0);out.push(g.at(a,b,c))}return out}
// Let blocks come to rest on what is under them, the way loose ones do in the game: [x, z, how many cells high the pile is].
export const FALLEN=[[125,107,2],[127,107,1],[125,109,1],[121,109,1],[123,105,1],[129,103,1],[119,107,1]]
export function settle(g,list=FALLEN,from=28){const S=g.cell,out=[];for(const [x,z,n] of list){const a=floor(x/S),c=floor(z/S);let b=floor(from/S);while(b>0&&!g.get(a,b-1,c))b--;for(let k=0;k<n;k++)if(!g.get(a,b+k,c)){g.set(a,b+k,c,4);out.push(g.at(a,b+k,c))}}return out}
export function lens(eye,to,fov,aspect,near=.35){ // a camera that sees to the horizon
  const f=to.map((v,k)=>v-eye[k]),l=hypot(...f);for(let k=0;k<3;k++)f[k]/=l;const rl=hypot(f[2],f[0]),r=rl<1e-6?[1,0,0]:[-f[2]/rl,0,f[0]/rl],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],b=1/tan(fov/2),a=b/aspect,d=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2]
  const V=[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-d(r,eye),-d(u,eye),d(f,eye),1],cam=new Float32Array(16);for(let c=0;c<4;c++){const x=V[c*4],y=V[c*4+1],z=V[c*4+2],w=V[c*4+3];cam[c*4]=a*x;cam[c*4+1]=b*y;cam[c*4+2]=-z-2*near*w;cam[c*4+3]=-z}
  const back=new Float32Array([r[0]/a,r[1]/a,r[2]/a,0,u[0]/b,u[1]/b,u[2]/b,0,0,0,0,0,f[0],f[1],f[2],1]);return {cam,back,eye}
}
// Where to stand: [eye, looking at, how wide in degrees], and the hole that goes with it.
export const HOLES=[[[158,72,96],7],[[191,46,140],7],[[123,25,107],5.6],[[97,24,185],6]]
// The same for the three cities of the fight. Heights and places are in metres from the corner of the grid.
export const AT={
  spark:{street:[[157,5,118],[190,26,31],62],roof:[[84,150,240],[160,70,70],54],across2:[[85,60,134],[696,58,239],60],across3:[[169,60,90],[-124,58,725],60],hole:[[212,53,152],[194,44,184],58]},
  lantern:{street:[[134,5,152],[40,24,154],62],roof:[[240,150,194],[60,70,110],54],across2:[[114,60,196],[404,58,-306],60],across3:[[98,60,105],[619,58,543],60],hole:[[113,56,114],[127,48,85],58]},
  bell:{street:[[165,5,162],[232,24,240],62],roof:[[84,150,48],[170,60,190],54],across2:[[190,60,105],[-316,58,530],60],across3:[[193,60,178],[-478,58,-292],60],hole:[[160,54,113],[175,46,83],58],hole2:[[170,18,112],[159,18,95],46]}
}
export const HOLE={spark:[[[195,45,185],7]],lantern:[[[127,49,83],6.5]],bell:[[[175,47,81],6.5],[[163,18,98],3.2]]}
export const holesOf=key=>HOLE[key]??HOLES
export const standsOf=key=>AT[key]??STANDS
export const STANDS={
  wide:[[140,58,300],[146,40,90],52],
  over:[[330,175,300],[140,20,140],46],
  glass:[[132,46,142],[168,58,92],62],
  steel:[[146,34,140],[196,40,158],62],
  cedar:[[142,30,132],[108,38,100],62],
  bronze:[[142,24,150],[100,22,186],62],
  street:[[143,3.2,146],[170,30,86],70],
  near:[[141,62,96],[167,70,97],58],
  hole:[[140,78,116],[161,72,97],54],
  hole2:[[166,50,126],[191,46,146],58],
  hole3:[[138,26,129],[122,24.5,107],50],
  fallen:[[139,32,118],[122,22,106],56]
}
