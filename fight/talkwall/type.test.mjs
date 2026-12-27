import test from 'node:test'
import assert from 'node:assert/strict'
import {WALLS} from './walls.mjs'
import {script,words,allKinds} from './lines.mjs'
import {atlas} from './enamel.mjs'
import {compose,split} from './type.mjs'

const c=new Proxy({measureText:t=>({width:/[MW]/.test(t)?38:/[il .]/.test(t)?11:21})},{get:(a,k)=>a[k]??(()=>({addColorStop(){}}))})
const art=atlas({createElement(){return {getContext:()=>c}}})
test('all the spare sorts are on the sheet, including the marks people really use',()=>{
  for(const name of Object.keys(script))for(const kind of allKinds)for(const role of ['tell','worry','care','peace','stand','joke','wonder']){
    const s=words({name},{kind,who:'Reemy',other:'Thimble'},role)
    for(const letter of s)assert.ok(art.marks[1].has(letter),letter+' in '+s)
    const parts=split(art.marks[1],s,484,39)
    assert.equal(parts.join(' '),s)
    assert.ok(parts.length>=1&&parts.length<=2)
  }
})
test('all painted letters and the picture stay on this face of the building',()=>{
  const a={id:1,born:1,gone:7201,print:{},lines:[{name:'Sparrow',text:'I was thinking about the tall ships when Reemy jumped.'}]}
  for(const list of [[],[a],[a,{...a,id:2}]]){
    const data=compose(art,WALLS[0],list)
    const n=16
    assert.ok(data instanceof Float32Array&&data.length%n===0&&data.length>8*n)
    for(let j=0;j<data.length;j+=n){
      const [x,y,w,h,u,v,l,k]=data.slice(j,j+8)
      assert.ok(x>=0&&y>=0&&x+w<=1.001&&y+h<=1.001,[x,y,w,h].join(' '))
      assert.ok(u>=0&&v>=0&&u+l<=1.001&&v+k<=1.001)
    }
  }
})
test('opening the print lays out the witness, all the answers and the actual Give button',()=>{
  const t={id:41,born:1,gone:7201,print:{},story:{kind:'leap'},lines:[
    {name:'Larch',text:'From where I stand, Reemy jumps.',tick:1,saw:true},
    {name:'Oatcake',text:'I’d keep that outside the busy part.',tick:340,to:'Larch',saw:false,from:'Larch'},
    {name:'Apricot',text:'Kind words for a moment, please.',tick:720,to:'Oatcake',saw:true},
    {name:'Oatcake',text:'I was out of sorts. Share a bite?',tick:1100,to:'Apricot',saw:true}
  ]}
  for(const stretch of [1,1.45]){
    const make=button=>compose(art,WALLS[0],[t],{detail:t,button,stretch})
    const a=make('V'),b=make('↑')
    assert.ok(a.length>compose(art,WALLS[0],[t]).length)
    assert.equal(a.length,b.length)
    assert.ok(a.some((v,i)=>b[i]!==v))
    for(let i=0;i<a.length;i+=16){
      const [x,y,w,h]=a.slice(i,i+4)
      assert.ok(x>=0&&y>=0&&x+w<=1.001&&y+h<=1.001,[x,y,w,h].join(' '))
    }
  }
})
// Use the born tick to separate rows. Replies that have arrived must never
// jump when another one speaks or run into the following name.
test('a new answer grows below the first, leaving that first line on its stone',()=>{
  const title={name:'Larch',text:'From where I stand, Reemy jumps.',tick:1,saw:true}
  const make=(n,stretch)=>{
    const t={id:1,born:1,gone:7201,print:{},wall:0,lines:[title,...['Oatcake','Bramble','Apricot'].map((name,i)=>({
      name,text:'I hope your toes have something soft to land on.',tick:600+i*100,saw:true,to:'Larch'
    })).slice(0,n)]}
    const data=compose(art,WALLS[0],[t],{detail:t,stretch})
    const rows=[[],[],[]]
    for(let i=0;i<data.length;i+=16)if(data[i+14]===6&&data[i+12]>=600){
      const y=data[i+1]*768,h=data[i+3]*768
      rows[(data[i+12]-600)/100].push([y+h*.24,y+h*.90])
    }
    return rows
  }
  for(const s of [1,1.45]){
    const [a,b,c]=make(3,s)
    assert.ok(a.length>30&&b.length>30&&c.length>30)
    assert.deepEqual(a[0],make(1,s)[0][0])
    const start=r=>Math.min(...r.map(v=>v[0])),end=r=>Math.max(...r.map(v=>v[1]))
    assert.ok(start(b)-end(a)>2&&start(c)-end(b)>2,[start(a),end(a),start(b)].join(' '))
    assert.ok(end(c)<600)
  }
})
test('the name of the street and the invitation both sit above the single post, clear of the lamp',()=>{
  const t={id:1,born:12,gone:7212,print:{},lines:[{name:'Copper',text:'Clear as a struck bell. Reemy jumped.'}]}
  const data=compose(art,WALLS[0],[t])
  let top=0,bottom=0
  for(let j=0;j<data.length;j+=16)if(data[j+14]===3){
    if(data[j+1]<.26)top++
    else bottom++
  }
  assert.ok(top>24)
  assert.ok(bottom<=2)
})
test('the street takes just the inked parts of a measured letter, keeping the name in place',()=>{
  const real=new Proxy({...c,measureText:()=>({width:21,actualBoundingBoxLeft:2,actualBoundingBoxRight:19,actualBoundingBoxAscent:32,actualBoundingBoxDescent:3})},{get:(a,k)=>a[k]??(()=>({addColorStop(){}}))})
  const a=atlas({createElement(){return {getContext:()=>real}}})
  const title={id:1,born:1,gone:7201,lines:[{name:'Copper',text:'A landing.'}]}
  const v=compose(a,WALLS[0],[title])
  let j=0
  while(j<v.length&&v[j+14]!==1)j+=16
  assert.ok(j<v.length)
  const scale=38/44
  assert.ok(v[j+2]*896/scale<=27&&v[j+3]*768/scale<=41)
  assert.ok(Math.abs(v[j]*896-365+4*scale)<.05)
  assert.ok(Math.abs(v[j+1]*768-288+34*scale)<.05)
})

test('a gift names its own line on Tide Wheel and waits for actual arrival',()=>{
  const a={id:21,wall:0,born:12,gone:7212,print:{},lines:[{name:'Copper',text:'Reemy jumped.'}]}
  const b={...a,id:22,wall:1,born:48,lines:[{name:'Marble',text:'Rain swept in.'}]}
  for(const which of [0,1]){
    const pair=[a,b]
    pair[which]={...pair[which],spark:{by:0,wall:0,tick:120,arrival:[120,127]}}
    const page=compose(art,WALLS[1],pair)
    let n=0
    for(let j=0;j<page.length;j+=16)if(page[j+12]===127){
      assert.equal(page[j+14],which+1)
      assert.ok(page[j]*896>362&&page[j+1]*768<273+158*which)
      assert.ok((page[j]+page[j+2])*896<=828)
      n++
    }
    assert.ok(n>6,'put the source beside the name that travelled')
  }
})

test('a high pane names the source once and leaves a place to learn how to read in flight',()=>{
  const glyphs=new Map()
  for(const font of art.marks)for(const [ch,m] of font)glyphs.set(m.uv.slice(0,2).map(Math.fround).join(','),ch)
  for(const spark of [null,{wall:0,arrival:WALLS.map(()=>110)}]){
    const t={id:21,wall:0,born:12,gone:7212,print:{},spark,lines:[{name:'Copper',text:'Reemy jumped.'}]}
    const v=compose(art,WALLS[5],[t])
    let letters=''
    for(let i=0;i<v.length;i+=16)if(!v[i+15])letters+=glyphs.get(v.slice(i+4,i+6).join(','))
    assert.equal(letters.match(/SparkGap/g)?.length,1,letters)
    assert.match(letters,/Hovertoread/)
  }
})

test('a flier’s head stays clear of the invitation to hover',()=>{
  for(const w of WALLS.filter(q=>q.high)){
    const t={id:1,wall:0,born:22,gone:7222,print:{},lines:[{name:'Copper',text:'A jump.'}]}
    const v=compose(art,w,[t])
    let above=0
    for(let i=0;i<v.length;i+=16)if(v[i+14]===3&&v[i+1]<.26)above++
    assert.ok(above>=28,w.name+' needs the invitation beside its name')
  }
})
