// The world curves away around whoever looks. Every program that turns a place into a point on the screen writes it the same way
// (uVP*vec4(place,1.), the place measured from the eye), so one gate in front of the card bends them all, whoever wrote them.
// Rule: what is r metres to the side lies r²/2R lower. Past 16 km nothing is part of this world (the star, its frame), so nothing there is bent.
export const FAR=16000
// Some things (the houses across the water, the landmarks) were already laid on the round world, measured from the town. For them only the difference is bent.
export const RULE=`uniform float uBend,uLaid;uniform vec2 uStands;vec3 worldBend(vec3 q){float r=dot(q.xz,q.xz);vec2 t=q.xz+uStands;return vec3(q.x,q.y-(r<${FAR*FAR}.?uBend*(r-uLaid*dot(t,t)):0.),q.z);}`
const POINT=/uVP\*vec4\((w|p|vP|e),1\.\)/g
export const bent=text=>text.search(POINT)>=0&&!text.includes('worldBend')?text.replace(POINT,(_,x)=>`uVP*vec4(worldBend(${x}),1.)`).replace(/uniform mat4 uVP\b/,()=>RULE+'uniform mat4 uVP'):text
export const drop=(k,x,z)=>{const r=x*x+z*z;return r<FAR*FAR?k*r:0}
export function gate(gl){
  if(typeof gl.worldBend?.set==='function')return gl.worldBend
  const source=gl.shaderSource.bind(gl),use=gl.useProgram.bind(gl),at=new WeakMap();let k=0,laid=0,stands=[0,0],now=null
  const tell=()=>{const u=now&&at.get(now);if(u?.k){gl.uniform1f(u.k,k);gl.uniform1f(u.laid,laid);gl.uniform2f(u.stands,stands[0],stands[1])}}
  gl.shaderSource=(s,text)=>source(s,bent(text))
  gl.useProgram=p=>{use(p);now=p;if(!p)return;if(!at.has(p))at.set(p,{k:gl.getUniformLocation(p,'uBend'),laid:gl.getUniformLocation(p,'uLaid'),stands:gl.getUniformLocation(p,'uStands')});tell()}
  // stands: where the eye is, to the side of the town. laid(true): what is drawn next was already laid on the round world.
  return gl.worldBend={set(v,at_=[0,0]){k=v;stands=[at_[0],at_[1]];laid=0;tell()},laid(on){laid=on?1:0;tell()},drop:(x,z)=>k?drop(k,x,z):0}
}
// The town is lit in the frame it stands in. Whoever is not of the town keeps the frame of the eye: the way, the sun and the lamps are theirs. uLean turns the town's frame back into the eye's.
export function leant(text){
  const at=text.search(/uniform[^;]*\buSun\b[^;]*;/);if(at<0)throw new Error('layers: no sun in the light')
  const end=text.indexOf(';',at)+1,own='bool own=uApart>.5&&kind>1;';if(text.split(own).length!==2)throw new Error('layers: the light has changed')
  return text.slice(0,end)+'uniform float uLeant;uniform vec3 uLean[3];vec3 sunN;'+text.slice(end).replace(/\buSun\b/g,'sunN').replace(own,'sunN=uSun;bool lean_=uLeant>.5&&kind>1;if(lean_){mat3 l_=mat3(uLean[0],uLean[1],uLean[2]);d=l_*d;sunN=l_*uSun;}bool own=(uApart>.5||lean_)&&kind>1;')
}
