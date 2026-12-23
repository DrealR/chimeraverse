// What things are made of, and what rain, sun, hands and fire have done to them.
import {CELL,X as CX,Y as CY,Z as CZ} from '../fight/city.mjs'
import {FIRE,ROLES,text} from './matter.text.mjs'
import {vec3,world} from './matter.words.mjs'
import {SOUTH,makePast} from './matter.past.mjs'
import * as law from './matter.law.mjs'
const {exp,sqrt,PI}=Math,no=why=>{throw new RangeError(why)}
export const LUM=Object.freeze([.2126,.7152,.0722])
const real=(v,name,lo=-Infinity,hi=Infinity)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw new RangeError(`${name}: a number from ${lo} to ${hi}`);return v}

// The single laws, each by itself, for whoever needs one.
export const laws=Object.freeze({
  mirror:law.mtMirror,wetten:law.mtWetten,grime:law.mtGrime,caught:law.mtCaught,bare:law.mtBare,reach:law.mtReach,
  facing:(n,south)=>law.mtFacing(vec3(...n),vec3(south[0],0,south[1])),
  skin:t=>{const c=law.mtSkin(real(t,'tone',0,1));return [c.x,c.y,c.z]},
  // Rule: rain fills the pores in a minute or two, faster when it falls harder, and air empties them more slowly. Both rates were chosen for play.
  soak(was,mm,dt){real(was,'wet',0,1);real(mm,'rain',0,400);real(dt,'seconds',0,3600);return mm>0?1-(1-was)*exp(-dt*mm/400):was*exp(-dt/240)},
  // Rule: a kilogram of soot blocks 8700 square metres (Mulholland and Croarkin 2000), spread over the ball it flew out to. How many times over the wall there is covered.
  stain(energy,r){real(energy,'joules',0,1e10);real(r,'metres',.05,1e3);return FIRE.black*FIRE.soot*energy/FIRE.fuel/(4*PI*r*r)}
})

// --- what a part does, by its name. A part not named here is whatever its block is made of. In a glass tower that is the steel that holds the panes.
const DOES=Object.freeze({
  rail:'rail',
  along:'along',plank:'along',joist:'along',beam:'along',rafter:'along',fascia:'along',ridge:'along',roll:'along',transom:'along',sill:'along',bar:'along',
  torn:'torn',masonry:'torn',core:'torn',
  glass:'pane',pane:'pane',window:'pane','slot glass':'pane',ribbon:'pane',niche:'pane',screen:'pane',spandrel:'pane',
  body:'whole',block:'whole'
})
// The parts of the form law, in its order (matter/form.text.mjs). Another list goes in by name, as names in order or as {name: number}.
export const PARTS=Object.freeze(['air','block','pane','fin','transom','board','post','rail','plank','joist','bar','shingle','rafter','fascia','ridge','horn','paper','lattice','stile','nail','lantern','hoop','cap','cord','stone','coping','flag','jamb','sill','slot glass','bronze','cornice','dentil','seam','spire','ball','plate','rib','flange','web','window','hood','mullion','screen','bezel','lamp','cage','drum','masonry','core','quoin','roll','rim','beam','band','architrave'])
function rolesOf(parts){
  if(parts===null||typeof parts!=='object')no('parts: a list of names, or names with numbers')
  const list=Array.isArray(parts)?parts.map((n,i)=>[n,i]):Object.entries(parts);if(list.length>256)no('parts: 256 at most')
  const m=new Map();for(const [name,at] of list){if(typeof name!=='string'||!/^[a-z][a-z ]{0,30}$/i.test(name))no('parts: plain names');if(!Number.isInteger(at)||at<0||at>255)no('parts: numbers from 0 to 255');if(Object.hasOwn(DOES,name))m.set(at,ROLES[DOES[name]])}
  return m
}
// --- the shader. Paste it after the weave's helpers (hash3, rnd, noiseAt) and its uniforms.
export function glslFor(parts=PARTS){
  const by=new Map();for(const [at,role] of rolesOf(parts))by.set(role,[...by.get(role)??[],at])
  return `struct Matter{vec3 color;float rough;float metal;float clear;vec3 bump;vec3 glow;};
uniform highp sampler3D uMatterPast;uniform float uMatterOn,uMatterWet;uniform vec3 uMatterSouth;uniform int uMatterStep;
#ifndef RD
#define RD(x) (x)
#endif
int mtRole(int part){return ${[...by].map(([role,list])=>`${list.map(v=>'part=='+v).join('||')}?${role}:`).join('')}0;}
int mtStep(){return uMatterStep;}float mtRain(){return uMatterWet;}vec3 mtSouth(){return uMatterOn>0.?uMatterSouth:vec3(.5547,0.,-.832);}
// With no past handed over, every place has had half the rain, most of the sun, and no hands or fire.
vec4 mtPast(vec3 p){if(uMatterOn<=0.)return vec4(.5,.7,0.,0.);return RD(textureLod(uMatterPast,vec3(p.x/${CX*CELL}.+.5,p.z/${CZ*CELL}.+.5,p.y/${CY*CELL}.),0.));}
float mtToss(int a,int b,int c){return rnd(hash3(ivec3(a,b,c)));}
${text}`
}
export const glsl=glslFor()

// --- the same surface in JavaScript, from the same text
const ours=rolesOf(PARTS),three=(v,name,lim)=>{if(!Array.isArray(v)||v.length!==3)no(name+': three numbers');v.forEach(q=>real(q,name,-lim,lim));return vec3(v[0],v[1],v[2])},out=v=>[v.x,v.y,v.z]
export function matter(id,part,at,n,wear,px,{noise,past,south=SOUTH,wet=0,step=2,roles=ours}={}){
  if(!Number.isInteger(id)||id<0||id>63)no('id: 0 to 63');if(!Number.isInteger(part)||part<0||part>255)no('part: 0 to 255')
  const p=three(at,'at',1e5),d=three(n,'n',1.01),l=sqrt(d.x*d.x+d.y*d.y+d.z*d.z);if(l<.5)no('n: a direction one long');real(wear,'wear',0,1);real(px,'px',0,1e5);real(wet,'wet',0,1);if(step!==0&&step!==1&&step!==2)no('step: 0, 1 or 2')
  if(!Array.isArray(south)||south.length!==2)no('south: two numbers');south.forEach(v=>real(v,'south',-1.01,1.01));if(typeof noise!=='function'||typeof past!=='function')no('noise and past: two readers')
  world.wet=wet;world.step=step;world.south=vec3(south[0],0,south[1]);world.roles=roles;world.noise=noise;world.past=past;world.reads=0
  const m=law.matter(id,part,p,vec3(d.x/l,d.y/l,d.z/l),wear,px)
  return {color:out(m.color),rough:m.rough,metal:m.metal,clear:m.clear,bump:out(m.bump),glow:out(m.glow),reads:world.reads}
}

// --- the past of the fight on the screen. No picture here, so it runs anywhere.
// Rule: a beam and the last blow leave soot. Three tenths of their energy goes up in smoke, the same share the air law uses.
const HOT=.3
export function follow(made=null){ // made: the first city's past, when somebody worked it out beforehand
  const worlds=new WeakMap();let here=null,grid=null
  return {
    get past(){return here?.past??null},get wet(){return here?.wet??0},
    // Call it once a picture. Only the last blow is told by an event, which the fight forgets at its next step. Returns 'all', the box that changed, or null.
    see(fight,{rain=0,seconds=0}={}){
      if(!fight?.grid?.cells||!Array.isArray(fight.events))no('fight: a grid and its events');real(rain,'rain',0,400);real(seconds,'seconds',0,3600)
      let box=null;const more=b=>{if(b)box=box?{x0:Math.min(box.x0,b.x0),y0:Math.min(box.y0,b.y0),z0:Math.min(box.z0,b.z0),x1:Math.max(box.x1,b.x1),y1:Math.max(box.y1,b.y1),z1:Math.max(box.z1,b.z1)}:b},fresh=fight.grid!==grid
      if(fresh){grid=fight.grid;here=worlds.get(grid);if(!here)worlds.set(grid,here={past:made??makePast({cells:grid.cells}),told:-1,wet:0,ended:new WeakSet()});made=null}
      const {past,ended}=here,burn=(at,energy)=>more(past.burn(grid.cells,at,energy*HOT))
      // A beam is kept for half a second after it dies, with the place and what it had left, so the wall it died on needs no event of its own.
      const beams=Array.isArray(fight.beams);if(beams)for(const b of fight.beams)if(b.done>0&&b.head<=420&&!ended.has(b)){ended.add(b);const far=Math.max(0,b.head-1.5);burn(b.from.map((v,k)=>v+b.dir[k]*far),b.energy)}
      if(fight.tick<here.told&&fight.events.length)here.told=-1 // another fight on the same stones: its clock starts again
      if(fight.tick>here.told){here.told=fight.tick;for(const e of fight.events)if((e.type==='win'||e.type==='burn'&&!beams)&&e.energy>0)burn(e.at,e.energy)}
      if(seconds>0){here.wet=laws.soak(here.wet,rain,seconds);if(rain>0)more(past.rain(rain*seconds/3600))}
      return fresh?'all':box
    }
  }
}
// --- on the card: one picture of 6.6 MB, sent once, and only the scorched corner of it after that.
export function make(gl,{phone=false,step:level=phone?1:2,past=null}={}){
  if(level!==0&&level!==1&&level!==2)no('step: 0, 1 or 2')
  const h=follow(past),kind=gl.TEXTURE_3D,texture=gl.createTexture(),held=f=>{const was=gl.getParameter(gl.TEXTURE_BINDING_3D);gl.bindTexture(kind,texture);f();gl.bindTexture(kind,was)}
  held(()=>{for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(kind,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(kind,k,gl.CLAMP_TO_EDGE);gl.texImage3D(kind,0,gl.RGBA8,1,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))})
  const south=new Float32Array([SOUTH[0],0,SOUTH[1]])
  return {
    textures:{uMatterPast:{target:kind,texture}},
    get past(){return h.past},get wet(){return h.wet},
    step(fight,sky){
      const b=h.see(fight,sky);if(!b)return false;const {data,X,Y,Z}=h.past
      held(()=>{
        if(b==='all'){gl.texImage3D(kind,0,gl.RGBA8,X,Z,Y,0,gl.RGBA,gl.UNSIGNED_BYTE,data);return}
        const w=b.x1-b.x0+1,d=b.z1-b.z0+1,t=b.y1-b.y0+1,part=new Uint8Array(w*d*t*4);let o=0
        for(let y=b.y0;y<=b.y1;y++)for(let z=b.z0;z<=b.z1;z++,o+=w*4)part.set(data.subarray((b.x0+X*(z+Z*y))*4,(b.x1+1+X*(z+Z*y))*4),o)
        gl.texSubImage3D(kind,0,b.x0,b.z0,b.y0,w,d,t,gl.RGBA,gl.UNSIGNED_BYTE,part)
      });return true
    },
    uniforms:()=>({uMatterOn:h.past?1:0,uMatterWet:h.wet,uMatterSouth:south,uMatterStep:level}),
    drop(){gl.deleteTexture(texture)}
  }
}
