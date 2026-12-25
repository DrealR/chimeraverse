// A stand-in for the browser, for tests only. It lets the real page run where there is
// no screen. It is strict in one way: every number that would reach the picture or the
// sound must be a real number, so a NaN is a failed test here and not a black screen there.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8')
const finite=(v,what)=>{if(typeof v==='number'){if(!Number.isFinite(v))assert.fail(what+' got '+v);return}for(let i=0;i<v.length;i++)if(!Number.isFinite(v[i]))assert.fail(`${what}[${i}] got ${v[i]}`)}
const kinds={float:'FLOAT',vec2:'FLOAT_VEC2',vec3:'FLOAT_VEC3',vec4:'FLOAT_VEC4',mat3:'FLOAT_MAT3',mat4:'FLOAT_MAT4',sampler2D:'SAMPLER_2D',sampler2DShadow:'SAMPLER_2D_SHADOW',sampler3D:'SAMPLER_3D',usampler2D:'UNSIGNED_INT_SAMPLER_2D',usampler3D:'UNSIGNED_INT_SAMPLER_3D',int:'INT',ivec2:'INT_VEC2',ivec4:'INT_VEC4',uvec4:'UNSIGNED_INT_VEC4'}

// float: whether this card can hold whole-number light, which the closer picture needs. Most tests ask about the first one.
export function fakeGL(seen={cubes:0,airs:0,shells:0,draws:0,mostCubes:0,mostAirs:0,mostShells:0},{float=false}={}){
  const ids=new Map(),id=k=>{if(!ids.has(k))ids.set(k,ids.size+1);return ids.get(k)}
  const uniforms=p=>p.list??=[...new Map(p.shaders.flatMap(s=>[...s.text.matchAll(/uniform\s+(?:highp\s+|mediump\s+)?(\w+)\s+([^;]+);/g)].flatMap(([,t,names])=>names.split(',').map(n=>{const m=/(\w+)\s*(\[\s*\w+\s*\])?/.exec(n.trim());return [m[1],{name:m[1]+(m[2]?'[0]':''),type:id(kinds[t]??t)}]})))).values()]
  const real={
    getExtension:k=>k==='EXT_color_buffer_float'&&!float?null:{TEXTURE_MAX_ANISOTROPY_EXT:1},createShader:()=>({text:''}),shaderSource(s,t){s.text=t},compileShader(){},createProgram:()=>({shaders:[]}),attachShader(p,s){p.shaders.push(s)},linkProgram(){},
    getProgramParameter:(p,k)=>k===id('ACTIVE_UNIFORMS')?uniforms(p).length:true,getActiveUniform:(p,i)=>uniforms(p)[i],getUniformLocation:(p,n)=>n,getAttachedShaders:p=>p.shaders,getShaderInfoLog:()=>'',getProgramInfoLog:()=>'',getShaderParameter:()=>true,getParameter:()=>4,
    createTexture:()=>({}),createFramebuffer:()=>({}),createRenderbuffer:()=>({}),createBuffer:()=>({}),createVertexArray:()=>({}),
    uniform1i(){},uniform1f(l,v){finite(v,l)},uniform1fv(l,v){finite(v,l)},uniform2fv(l,v){finite(v,l)},uniform2iv(l,v){finite(v,l)},uniform3fv(l,v){finite(v,l)},uniform4fv(l,v){finite(v,l)},uniformMatrix3fv(l,_,v){finite(v,l)},uniformMatrix4fv(l,_,v){finite(v,l)},
    bufferSubData(target,at,data,from,n){if(!(data instanceof Float32Array))return
      if(n%9===0&&data.length===26000*9){seen.cubes=n/9;seen.mostCubes=Math.max(seen.mostCubes,n/9);for(let i=0;i<n;i++)if(i%9!==8&&!Number.isFinite(data[i]))assert.fail('cube '+(i/9|0)+' part '+i%9+' got '+data[i])}
      else{seen.airs=n/12;seen.mostAirs=Math.max(seen.mostAirs,n/12);for(let i=0;i<n;i++)if(!Number.isFinite(data[i]))assert.fail('glow '+(i/12|0)+' part '+i%12+' got '+data[i])}},
    drawArrays(mode,from,n){if(n===36*18*6)seen.shells++;else seen.draws++}
  }
  const gl=new Proxy(real,{get:(t,k)=>k in t?t[k]:typeof k==='string'&&/^[A-Z0-9_]+$/.test(k)?id(k):()=>{},set:(t,k,v)=>{t[k]=v;return true}})
  return {gl,seen}
}
const drawing=()=>new Proxy({},{get:(t,k)=>k in t?t[k]:()=>({addColorStop(o){finite(o,'stop')}}),set:(t,k,v)=>{t[k]=v;return true}})

function sound(){ // the smallest sound device that still refuses a bad number
  const dial=()=>{let now=0;const p={get value(){return now},set value(v){finite(v,'dial');now=v}};for(const k of ['setTargetAtTime','setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime'])p[k]=(v,t)=>{finite(v,k);finite(t,k+' time');p.value=v;return p};return p}
  const node=()=>{const n={connect(){return n},disconnect(){},start(t=0){finite(t,'start')},stop(t=0){finite(t,'stop')}};for(const k of ['gain','frequency','detune','Q','threshold','ratio','attack','release','pan','playbackRate'])n[k]=dial();return n}
  return class{
    constructor(){this.sampleRate=48000;this.state='running';this.currentTime=0;this.destination={}}
    resume(){this.state='running';return Promise.resolve()} suspend(){return Promise.resolve()} close(){return Promise.resolve()}
    createBuffer(channels,length,rate){const a=Array.from({length:channels},()=>new Float32Array(length));return {sampleRate:rate,length,duration:length/rate,getChannelData:c=>a[c],copyToChannel(d,c){a[c].set(d)}}}
    createGain(){return node()} createBiquadFilter(){return node()} createDynamicsCompressor(){return node()} createStereoPanner(){return node()} createBufferSource(){return node()} createOscillator(){return node()} createConvolver(){return node()}
  }
}

// Opens a page. `search` is what follows the address, such as '?train'. While the game is still opening, its frames
// come by themselves; `byHand` leaves them to the test, which plays one with turn().
export function openPage({search='',audio=true,wide=1280,tall=720,touch=false,byHand=false,float=false}={}){
  if(!/[?&](?:open|duel|train|family|crowd)\b/.test(search))search+=(search?'&':'?')+'duel'
  const {gl,seen}=fakeGL(undefined,{float}),all=new Map(),elements=[],said=[],later=[]
  // The page's own layout, as index.html's styles have it: how much room the chat takes, how large the picture is, and where the words at the door stand.
  const has=c=>doc.body.classList.contains(c),chat=()=>has('alone')||has('glass')?0:Number(doc.body.style.props['--room']??1),narrow=wide<760,clamp=(a,v,b)=>Math.min(b,Math.max(a,v))
  const stage=()=>[wide-(narrow?0:368*chat()),tall-(narrow?tall*.34*chat():0)]
  function box(id){
    const [w,h]=stage(),at=(W,H,top)=>({left:(w-W)/2,top,width:W,height:H})
    if(id==='sky')return has('outside')||has('coming')?at(wide,tall,(h-tall)/2):at(w,h,0)
    if(id==='place'){const f=clamp(17,wide*.026,27);return at(f*17,f*1.2,Math.max(tall*.06,0))}
    if(id==='pinbox'){const pin=narrow?clamp(140,tall*.22,216):clamp(150,tall*.27,216),H=pin+clamp(25,wide*.034,32)*1.1+52+tall*.04;return at(Math.max(pin,190),H,h-H)}
    return id==='stage'?at(w,h,0):{left:0,top:0,width:wide,height:tall}
  }
  class El extends EventTarget{
    constructor(tag='div',id=''){super();const on=new Set();Object.assign(this,{tag,id,on,kids:[],dataset:{},attrs:{},hidden:false,disabled:false,value:'',text:'',width:432,height:432,scrollHeight:0,scrollTop:0,parentNode:null})
      this.style=new Proxy({props:{},setProperty(k,v){this.props[k]=v;if(/NaN|undefined|Infinity/.test(String(v)))assert.fail(`${id} style ${k} got ${v}`)}},{set:(t,k,v)=>{if(/NaN|undefined|Infinity/.test(String(v)))assert.fail(`${id} style ${String(k)} got ${v}`);t[k]=v;return true}})
      this.classList={add:c=>on.add(c),remove:c=>on.delete(c),contains:c=>on.has(c),toggle:(c,v)=>{const now=v??!on.has(c);now?on.add(c):on.delete(c);return now}}}
    get textContent(){return this.text+this.kids.map(k=>k.textContent??k).join('')} set textContent(v){assert.ok(!/undefined|NaN|\[object/.test(String(v)),`${this.id||this.tag} says ${v}`);this.text=String(v);this.kids=[]}
    get clientWidth(){return Math.round(box(this.id).width)} get clientHeight(){return Math.round(box(this.id).height)}
    get children(){return this.kids} get firstChild(){return this.kids[0]} get lastChild(){return this.kids.at(-1)}
    append(...n){for(const k of n){if(k instanceof El)k.parentNode=this;this.kids.push(k)}} prepend(...n){this.kids.unshift(...n)} replaceChildren(...n){this.kids=[];this.append(...n)}
    remove(){if(this.parentNode)this.parentNode.kids=this.parentNode.kids.filter(k=>k!==this)}
    setAttribute(k,v){assert.ok(!/undefined|NaN/.test(String(v)),`${this.id} ${k} got ${v}`);this.attrs[k]=String(v)} getAttribute(k){return this.attrs[k]??null} removeAttribute(k){delete this.attrs[k]}
    getContext(kind){if(kind==='webgl2'){gl.canvas=this;return gl}return drawing()}
    getBoundingClientRect(){return box(this.id)} setPointerCapture(){} focus(){} blur(){} matches(){return false} closest(){return null} scrollIntoView(){}
  }
  class Input extends El{} class Button extends El{}
  for(const [,tag,rest] of html.slice(html.indexOf('<body')).matchAll(/<(\w+)([^>]*)>/g)){
    const id=/\sid="([^"]+)"/.exec(rest)?.[1]??'',e=new (tag==='button'?Button:tag==='input'?Input:El)(tag,id);for(const [,k,v] of rest.matchAll(/\sdata-([\w-]+)="([^"]*)"/g))e.dataset[k]=v
    e.tagName=tag.toUpperCase();if(/\shidden/.test(rest))e.hidden=true;elements.push(e);if(id)all.set(id,e)
  }
  const home=new El('div','stage-parent');for(const e of elements)e.parentNode??=home;all.get('mark')?.append(new El('b'),new El('span'))
  const doc=new EventTarget();Object.assign(doc,{body:new El('body','body'),activeElement:null,hidden:false,getElementById:id=>all.get(id)??null,createElement:t=>new El(t),querySelectorAll:q=>{const k=/^\[data-([\w-]+)\]$/.exec(q)?.[1];return k?elements.filter(e=>k in e.dataset):[]},querySelector:()=>null})
  const world=new EventTarget(),was={},put=(k,v)=>{was[k]=Object.getOwnPropertyDescriptor(globalThis,k);Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true})}
  put('document',doc);put('location',{search,href:'http://localhost/'+search,hash:''});put('screen',{width:wide,height:tall});put('devicePixelRatio',1);put('innerWidth',wide);put('innerHeight',tall);put('HTMLElement',El);put('HTMLButtonElement',Button);put('matchMedia',q=>Object.assign(new EventTarget(),{matches:tall>=Number(/min-height:(\d+)px/.exec(q)?.[1]??1/0)||touch&&q.includes('coarse')}))
  put('addEventListener',world.addEventListener.bind(world));put('requestAnimationFrame',f=>{later.push(f);if(!byHand&&!globalThis.chimera)setTimeout(turn)});put('navigator',{getGamepads:()=>[]});put('AudioContext',audio?sound():undefined);put('webkitAudioContext',undefined);put('Worker',undefined);put('chimera',undefined)
  let clock=0;let shut=false;const turn=()=>{if(shut)return;clock+=1000/60;for(const f of later.splice(0))f(clock)}
  const key=(type,code)=>{const e=new Event(type,{cancelable:true});Object.assign(e,{code,key:code,repeat:false});Object.defineProperty(e,'target',{value:doc.body});world.dispatchEvent(e)}
  return {gl,seen,said,doc,world,turn,get:id=>all.get(id),down:c=>key('keydown',c),up:c=>key('keyup',c),
    say(){return all.get('log').kids.map(k=>k.textContent)},click(e){const v=new Event('click');v.detail=1;e.dispatchEvent(v)},
    press(e,type='pointerdown'){const v=new Event(type,{cancelable:true});Object.assign(v,{pointerId:1,clientX:0,clientY:0,pointerType:'touch',button:0,buttons:1});e.dispatchEvent(v)},
    close(){shut=true;later.length=0;for(const [k,d] of Object.entries(was)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}}}
}
