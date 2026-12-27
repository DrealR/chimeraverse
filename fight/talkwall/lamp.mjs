// The street half of the picture, drawn with the town's depth already in place.
// An opaque bevel, a sheet of letters and up to twelve small, replaceable prints.
import {copper} from './copper.mjs'
import {PW,PH} from './etch.mjs'
import {COLS,ROWS,slot} from './type.mjs'

const copperVS=`#version 300 es
precision highp float;
layout(location=0)in vec2 p;
layout(location=1)in vec3 color;
uniform mat4 face;
uniform vec4 light;
out vec4 ink;
void main(){
  gl_Position=face*vec4(p,0.,1.);
  ink=vec4(color*light.y,light.z);
}`
const copperFS=`#version 300 es
precision highp float;
in vec4 ink;out vec4 o;
void main(){o=ink;}`

const wordsVS=`#version 300 es
precision highp float;
layout(location=0)in vec4 at;
layout(location=1)in vec4 color;
layout(location=2)in vec4 life;
uniform mat4 face;
uniform vec4 light,read;
out vec2 uv;flat out vec4 ink;flat out float picture;
void main(){
  vec2 xy=at.xy;
  uv=at.zw;picture=life.w;
  float g=life.z,focus=read.y,t=read.z;
  float fade=smoothstep(0.,52.,light.x-life.x)*smoothstep(0.,136.,life.y-light.x);
  bool old=g>10.;
  if(old){g-=10.;if(g>5.)fade=0.;}
  if(g>=1.&&g<=5.)fade*=old?1.-light.w:light.w;
  vec3 tone=color.rgb;
  if(g==4.||g==5.){
    fade*=g==read.x+3.?min(1.,focus*3.):0.;
    if(read.w<.5)xy+=(vec2(gl_VertexID&1,(gl_VertexID>>1)&1)-.5)*.04*(focus*1.12-.26);
  }else if(g==read.x&&g>0.&&life.w==0.)tone+=vec3(.41,.22,.04)*focus;
  if(g==9.||g==10.){
    float side=g==9.?-1.:1.,glow=t<0.?0.:sin(3.14159265*t);
    fade*=smoothstep(0.,.42,glow);
    tone+=vec3(.63,.36,.32)*glow;
    if(read.w<.5)xy+=vec2(side*(.464*glow-.358),.111-.815*t);
  }
  ink=vec4(tone*light.y,light.z)*(color.a*fade);
  gl_Position=fade<.001?vec4(2.,2.,2.,1.):face*vec4(xy,0.,1.);
}`
const wordsFS=`#version 300 es
precision highp float;
in vec2 uv;flat in vec4 ink;flat in float picture;out vec4 o;
uniform sampler2D sheet;
void main(){
  vec4 p=texture(sheet,uv);
  // On the letter sheet only coverage matters. Squaring the colour of a
  // filtered white stroke counts its clear margin twice more at a distance.
  vec3 colour=picture>.5?p.rgb*p.rgb:vec3(1.);
  o=vec4(colour,1.)*ink*p.a;
}`

function program(gl,vs,fs){
  const p=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const h=gl.createShader(type)
    gl.shaderSource(h,source);gl.compileShader(h);gl.attachShader(p,h);gl.deleteShader(h)
  }
  gl.linkProgram(p)
  return {p}
}
// The card links in its own time. It is asked how that went only once it says it is done, so no picture ever waits for it.
// true: both can draw. false: not yet, or never, and then it is said once.
function linked(gl,list){
  let state=0
  const done=gl.getExtension('KHR_parallel_shader_compile')?.COMPLETION_STATUS_KHR
  return ()=>{
    if(state)return state>0
    if(done!==undefined&&list.some(s=>!gl.getProgramParameter(s.p,done)))return false
    for(const s of list){
      if(!gl.getProgramParameter(s.p,gl.LINK_STATUS)){
        state=-1;console.warn('The walls stay dark:',gl.getProgramInfoLog(s.p));return false
      }
      for(const n of ['face','light','read'])s[n]=gl.getUniformLocation(s.p,n)
    }
    state=1;return true
  }
}
const quads=1024
function indices(gl,data){
  const index=gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data,gl.STATIC_DRAW)
  return index
}
function mesh(gl,widths){
  const vao=gl.createVertexArray(),vbo=gl.createBuffer()
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
  const stride=widths.reduce((a,b)=>a+b,0)
  let start=0
  for(let i=0;i<widths.length;i++){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,widths[i],gl.FLOAT,false,4*stride,4*start)
    start+=widths[i]
  }
  return {vao,vbo}
}
function sheet(gl,image){
  const texture=gl.createTexture(),t=gl.TEXTURE_2D
  gl.bindTexture(t,texture)
  if(image)gl.texImage2D(t,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  else gl.texImage2D(t,0,gl.RGBA,PW*COLS,PH*ROWS,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,image?gl.LINEAR_MIPMAP_NEAREST:gl.LINEAR)
  gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  if(image)gl.generateMipmap(t)
  return texture
}

// Four adjacent points per mark share a short index list. Put the old edition
// last so that its draw ends completely once the new words have settled.
function set(gl,page,v){
  const old=page.before&&page.set,groups=[[],[]],prior=page.offsets
  const size=v.length*3,total=size+(old?old.length:0)
  if(total/48>quads)throw Error('Too much writing on the plate')
  const data=new Float32Array(total)
  for(let i=0;i<v.length;i+=16)groups[v[i+15]?1:0].push(i)
  let n=0
  page.offsets=groups.map(group=>{
    const start=n
    for(const i of group){
      for(let j=0;j<4;j++){
        const p=n*48+j*12
        data[p]=v[i]+(j&1)*v[i+2];data[p+1]=v[i+1]+(j>>1)*v[i+3]
        data[p+2]=v[i+4]+(j&1)*v[i+6];data[p+3]=v[i+5]+(j>>1)*v[i+7]
        for(let k=0;k<8;k++)data[p+4+k]=v[i+8+k]
      }
      n++
    }
    return {start:start*12,count:group.length*6}
  })
  // The old edition is already set. Only change its fade group, with no
  // second line breaking, measuring, kerning or vertex placement.
  if(old){
    data.set(old,size)
    for(let i=size+10;i<data.length;i+=12)data[i]+=10
    for(let i=0;i<2;i++)page.offsets.push({start:n*12+prior[i].start,count:prior[i].count})
  }
  page.set=data.subarray(0,size)
  gl.bindBuffer(gl.ARRAY_BUFFER,page.vbo)
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)
}

export function lamp(gl,art,pages){
  const enamel=program(gl,copperVS,copperFS),ink=program(gl,wordsVS,wordsFS),ready=linked(gl,[enamel,ink])
  const {points,faces}=copper(),rim=mesh(gl,[2,3])
  gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);indices(gl,faces)
  const all=new Uint16Array(quads*6)
  for(let i=0;i<quads;i++){
    const j=i*4
    all.set([j,j+1,j+2,j+2,j+1,j+3],6*i)
  }
  let index
  for(const page of pages){
    Object.assign(page,mesh(gl,[4,4,4]),{list:null,change:null,before:null,set:null})
    if(!index)index=indices(gl,all)
    else gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index)
  }
  gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)
  gl.activeTexture(gl.TEXTURE0)
  const letters=sheet(gl,art.letters),prints=sheet(gl),stamps=[]
  gl.bindTexture(gl.TEXTURE_2D,null)
  function write(page,v,list,print,stats){
    for(const t of list){
      const j=slot(t)
      if(!t.print||stamps[j]===t.print)continue
      gl.bindTexture(gl.TEXTURE_2D,prints)
      const cut=print(t.print),x=j%COLS*PW,y=Math.floor(j/COLS)*PH
      if(ArrayBuffer.isView(cut)){
        gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,PW,PH,gl.RGBA,gl.UNSIGNED_BYTE,cut)
        stats.prepared++
      }else gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,cut)
      stamps[j]=t.print;stats.prints++
    }
    set(gl,page,v)
    stats.writes++
  }
  function draw(page,m,light,read){
    if(!ready())return
    function use(s,vao){
      gl.useProgram(s.p);gl.bindVertexArray(vao)
      gl.uniformMatrix4fv(s.face,false,m);gl.uniform4fv(s.light,light)
    }
    use(enamel,rim.vao)
    // The destination alpha belongs to the town. Leave it untouched.
    const opaque=light[2]===1
    if(opaque){gl.disable(gl.BLEND);gl.colorMask(true,true,true,false)}
    gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0)
    if(opaque){gl.colorMask(true,true,true,true);gl.enable(gl.BLEND)}
    use(ink,page.vao);gl.uniform4fv(ink.read,read)
    for(let i=0;i<(light[3]<1?page.offsets.length:2);i++){
      const {count,start}=page.offsets[i]
      if(!count)continue
      gl.bindTexture(gl.TEXTURE_2D,i&1?prints:letters)
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,start)
    }
  }
  return {write,draw}
}
