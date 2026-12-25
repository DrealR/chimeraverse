// The edge of a person keeps clear of what is behind it: by slow degrees, and on the outline only. Three texts say the rule, and they have to agree.
import test from 'node:test'
import assert from 'node:assert/strict'
import {aside,APART,TURN,tone,untone} from './daylight.camera.mjs'
import {glsl} from './daylight.glsl.mjs'
import {kept} from '../matter/weave/day.mjs'
import {lightFS,RIM} from '../matter/weave/pass.mjs'
import {fleshFS} from './flesh/look.mjs'
const {abs,min,max}=Math
const shown=(a,b)=>{const go=aside(a,b),l=untone(a),to=untone(go>0?b+APART:b-APART);return tone(l+(to-l)*abs(go))} // how light the outline comes out, the way both shaders mix it
const body=(text,head)=>{const a=text.indexOf(head);assert.ok(a>=0,head);let n=0,i=text.indexOf('{',a);const from=i;for(;i<text.length;i++){if(text[i]==='{')n++;if(text[i]==='}'&&!--n)break}return text.slice(from+1,i)}

test('no brightness behind somebody turns their edge from pale to black at once',()=>{
  let most=0;for(let a=.04;a<.9;a+=.01)for(let b=.04;b<.9;b+=.002)most=max(most,abs(shown(a,b+.002)-shown(a,b)))
  assert.ok(most<.01,`a step of .002 behind it moved the edge by ${most.toFixed(3)}`)
})
test('an edge that is clear already is left alone, and one that is not gets twice as far away as it was',()=>{
  for(let a=0;a<1;a+=.05)for(let b=0;b<1;b+=.05)if(abs(a-b)>=APART)assert.equal(aside(a,b)+0,0)
  let was=0,now=0,n=0;for(let a=.04;a<.9;a+=.01)for(let b=.04;b<.9;b+=.01)if(abs(a-b)<.1){was+=abs(a-b);now+=abs(shown(a,b)-b);n++}
  assert.ok(now/was>1.8,`${(was/n).toFixed(3)} to ${(now/n).toFixed(3)}`)
  assert.ok(shown(.12,.15)>.26,'dark hair before dark water still gets its light edge');assert.ok(shown(.8,.8)<.73,'and a pale coat before a pale wall its dark one')
})
test('the shader has the same rule, number by number, and the big picture asks that very one',()=>{
  const line=body(glsl,'float daylightAside(float a,float z)').replace(/float /g,'let ').replace(/(\d)\.(?!\d)/g,'$1')
  const smoothstep=(p,q,x)=>{const t=min(1,max(0,(x-p)/(q-p)));return t*t*(3-2*t)},card=new Function('a','z','abs','max','smoothstep',line)
  for(let a=0;a<=1;a+=.03)for(let b=0;b<=1;b+=.03)assert.ok(abs(card(a,b,abs,max,smoothstep)-aside(a,b))<1e-6,`${a} ${b}`)
  assert.ok(TURN>.1);for(const t of [body(glsl,'vec3 daylightApart('),body(kept,'vec3 parted(')]){assert.match(t,/daylightAside\(a,z\)/);assert.doesNotMatch(t,/\.55-z/)}
})
test('in the big picture only the outline moves: the middle of a head of hair is no edge, however its locks lie',()=>{
  const part=body(kept,'vec3 parted(');assert.ok(part.indexOf('edge*=outline()')>0&&part.indexOf('edge*=outline()')<part.indexOf('daylightMeet'),'asked before the walk through the city, so the inside of a body costs less than it did')
  for(const phone of [false,true]){const t=lightFS({phone}),at=t.indexOf('float outline(){');assert.ok(at>t.indexOf('uniform highp usampler2D uG'),'the points beside it can be read there')
    // the same words, run here over a drawn head: a disc of people (kind 5) with nothing behind
    const js=body(t,'float outline(){').replace(/ivec2 k=[^;]*;/,'').replace(/float r=/,'let r=').replace(/int i=/,'let i=').replace(/float a=/,'let a=').replace(/float\(i\)/g,'i').replace(/uint w=texelFetch.*?&7u;/,m=>{assert.match(m,/cos\(a\),sin\(a\)/);const far=/sin\(a\)\)\*(r\*sqrt\(.*?\/12\.\))/.exec(m)[1];return `let w=kind(Math.round(Math.cos(a)*${far}),Math.round(Math.sin(a)*${far}));`}).replace(/(\d)u/g,'$1').replace(/uRes\.y/g,'H').replace(/(\d)\.(?!\d)/g,'$1')
    const run=(H,kind)=>new Function('H','kind','max','sqrt','smoothstep',js)(H,kind,max,Math.sqrt,(p,q,x)=>{const t=min(1,max(0,(x-p)/(q-p)));return t*t*(3-2*t)})
    const H=1620,R=150,at_=d=>run(H,(x,y)=>Math.hypot(R-d+x,y)<=R?5:1);assert.ok(at_(0)>.9,'all of it on the outline: '+at_(0));assert.equal(at_(H*RIM*1.2),0);for(let d=0;d<10;d++)assert.ok(at_(d+1)<=at_(d)+1e-9,'and less with every step inward')
    assert.equal(run(H,()=>5),0);assert.ok(run(1080,x=>abs(x)<=2?5:1)>.9,'somebody far away is all outline, and stands out as before')}
})
test('the first picture cannot see beside a point, so there hair, which is nearly all edge, takes a third',()=>{for(const step of ['wide','phone'])assert.match(fleshFS(step),/float rim=daylightRim\([^;]*;if\(m==\d+u\|\|m==\d+u\)rim\*=\.33;/)})
