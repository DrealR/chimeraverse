// The matter law's law of matter, told which of this page's shapes are which, and the few lines a mason or a tiler leaves
// that these shapes do not carve: the row of tiles, the seam and its bolts. The mortar is the matter law's own.
//
// Rule: what a thing is made of and what the years did to it is the matter law's (../matter.mjs). Mass: the joints.
import {glslFor} from '../matter.mjs'
import {PARTS as P} from './shape.mjs'
import {GRID} from '../../fight/city.mjs'
import {looseParts,FROM} from './loose.mjs'
// Its roles go by name. A coping and a roof deck on a glass tower are framing, not panes.
const names=[];for(const [n,i] of [...Object.entries(P),...Object.entries(looseParts)])names[i]=n;for(let i=0;i<names.length;i++)names[i]??='nothing'
const theirs=glslFor(names),from='Matter matter(int id,int part,';if(theirs.split(from).length!==2)throw new Error('the matter law has changed how its law is called')
// Rule: a wall's number ends before GRID and a body's begins there, so the number alone says whose it is.
export const worn=id=>id>=GRID
export const matter=theirs.replace(from,'Matter stuff(int id,int part,')+`
bool worn(int id){return id>=${GRID};}
vec3 flatAcross(vec3 n){return abs(n.y)>.7?vec3(1.,0.,0.):normalize(vec3(-n.z,0.,n.x));}
float fine(float size,float px){return clamp(size/max(px,1e-4)*.5-.35,0.,1.);} // is something this big worth drawing here
float grooves(float x,float every,float w,float px){float d=reps(x,every);return (1.-smoothstep(w,w+max(px,.004),d))*fine(every*.5,px);}
Matter matter(int id,int part,vec3 at,vec3 n,float wear,float px){
 Matter m=stuff(id,part,at,n,wear,px);int k=id&7;if(part==${P.torn}||worn(id))return m;vec3 T=flatAcross(n),B=cross(n,T);float u=dot(at,T),v=at.y;bool level=abs(n.y)>.7;
 if(part==${P.tile}){ // fired tiles, laid in rows up the fall of the roof
  vec3 dn=abs(n.x)>abs(n.z)?vec3(sign(n.x),0.,0.):vec3(0.,0.,sign(n.z));float run=dot(at,dn),row=grooves(run,.44,.022,px),tl=rnd(hash3(ivec3(floor(run/.44),floor(dot(at.xz,vec2(-dn.z,dn.x))/.42),7)));
  m.color*=mix(1.,.74+.52*tl,fine(.4,px))*(1.-.6*row);m.rough=min(m.rough,.5+.2*tl);m.bump+=dn*(tl-.5)*.08*fine(.4,px);
 }else if((k==5||k==7)&&part<${FROM}&&part!=${P.ribbon}&&part!=${P.screen}&&!level){float s=max(grooves(u,2.4,.012,px),grooves(v,1.667,.012,px));vec2 b=abs(vec2(reps(u,2.4),reps(v,.8333))-vec2(.12));
  float bolt=(1.-smoothstep(.022,.030+px,length(b)))*fine(.05,px);m.color*=1.-.6*s+.35*bolt;
 }else if(part==${P.dome})m.color*=1.-.45*grooves(v,1.15,.018,px);
 return m;}
`
