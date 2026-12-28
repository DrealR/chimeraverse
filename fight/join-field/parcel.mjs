// A busy city has thousands of loose pieces. Keep the ordinary
// one-world rows in memory. On the numbered wire only, column the
// common numeric rows so they need no repeated keys or decimal text.
// This is lossless. Every other row goes through as it stands.
import {MOST} from '../one-world/whole.mjs'
import {X,Y,Z} from '../city.mjs'

// n is a double, r a row number, b a boolean. An unknown shape simply
// uses the ordinary wire. No names or types come from the other end.
const item=(keys,type)=>({keys:keys?.split(' '),type})
const forms=[null,item(null,'nnn'),item(null,'nnnn'),
  item('x y z at id','nnnnn'),
  item('x v id cell age','rrnrn'),
  item('x v id cell age still','rrnrnb'),
  item('u v s p by lean self f w','nnnrnnnnn'),
  item('i x v live guard draw gather','nrrbnbb')]
const reference=(v,n)=>Number.isSafeInteger(v)&&v>=0&&v<n
function shape(q,n){
  if(q.w!==undefined||q.p!==undefined||q.f)return 0
  if(q.d==='list'&&Array.isArray(q.l)&&(q.l.length===3||q.l.length===4)&&Object.keys(q).length===2)
    return q.l.every(Number.isFinite)?q.l.length-2:0
  if(q.d!=='thing'||!Array.isArray(q.k)||!Array.isArray(q.v)||q.k.length!==q.v.length||Object.keys(q).length!==3)return 0
  const k=q.k.length===5?(q.k[1]==='y'?3:4):q.k.length===6?5:q.k.length===9?6:q.k.length===7?7:0
  if(!k)return 0
  const {keys,type}=forms[k]
  for(let j=0;j<type.length;j++){
    if(q.k[j]!==keys[j])return 0
    const v=q.v[j]
    if(type[j]==='n'?!Number.isFinite(v):type[j]==='b'?typeof v!=='boolean':
      !reference(v?.r,n)||Object.keys(v).length!==1)return 0
  }
  return k
}
const valid=condition=>{if(!condition)throw Error('Incomplete field motion')}

// Three city-sized byte lists are mostly empty air. Leave out only
// all-zero blocks. A completely empty list travels with an empty index.
const cells=X*Y*Z,span=256,limit=cells/span
const street=q=>q?.d==='Uint8Array'&&typeof q.w==='string'&&q.a instanceof Uint8Array
function streets(rows){
  const blocks=[]
  for(let i=0;i<rows.length&&blocks.length<3;i++){
    const q=rows[i]
    if(!street(q)||q.a.length!==cells||q.a.byteOffset%4)continue
    const words=new Uint32Array(q.a.buffer,q.a.byteOffset,cells/4),keep=[]
    for(let j=0;j<words.length;j+=span/4){
      for(let k=j;k<j+span/4;k++)if(words[k]){keep.push(j*4/span);break}
    }
    if(keep.length>limit*.75)continue
    const a=new Uint8Array(keep.length*span)
    for(let j=0;j<keep.length;j++)a.set(q.a.subarray(keep[j]*span,(keep[j]+1)*span),j*span)
    rows[i]={...q,a}
    blocks.push([i,Uint16Array.from(keep)])
  }
  return blocks
}
function restore(rows,blocks){
  valid(Array.isArray(blocks)&&blocks.length<=3)
  let last=-1
  for(const pair of blocks){
    valid(Array.isArray(pair)&&pair.length===2)
    const [i,keep]=pair
    valid(reference(i,rows.length)&&i>last&&keep instanceof Uint16Array&&keep.length<=limit)
    last=i
    const q=rows[i]
    valid(street(q)&&q.a.length===keep.length*span)
    const a=new Uint8Array(cells)
    for(let j=0;j<keep.length;j++){
      valid(keep[j]<limit&&(j===0||keep[j]>keep[j-1]))
      a.set(q.a.subarray(j*span,(j+1)*span),keep[j]*span)
    }
    rows[i]={...q,a}
  }
}

function columns(form){
  const count=new Uint32Array(forms.length),at=new Uint32Array(forms.length)
  for(let i=0;i<form.length;i++){
    valid(form[i]<forms.length)
    count[form[i]]++
  }
  let length=0
  for(let k=1;k<forms.length;k++){
    at[k]=length
    length+=count[k]*forms[k].type.length
  }
  return {count,at,length}
}

export function bundle(letter){
  const w=letter.world,r=w?.rows
  if(!Array.isArray(r)||r.length<128||r.length>MOST.rows||w.motion!==undefined)return letter
  const form=new Uint8Array(r.length),rows=[]
  for(let i=0;i<r.length;i++)if(!(form[i]=shape(r[i],r.length)))rows.push(r[i])
  const {count,at,length}=columns(form)
  if(!length)return letter
  const values=new Float64Array(length)
  for(let i=0;i<r.length;i++){
    const k=form[i]
    if(!k)continue
    const v=r[i].l??r[i].v,type=forms[k].type
    let p=at[k]++
    for(let j=0;j<v.length;j++,p+=count[k])values[p]=type[j]==='r'?v[j].r:v[j]
  }
  const blocks=streets(rows)
  return {...letter,world:{...w,rows,motion:{form,values,blocks}}}
}

// Expand into fresh ordinary rows. Bound the allocation first, then
// leave all the normal name, identity and whole-field checks in force.
export function unbundle(w){
  if(w.motion===undefined)return w
  const {motion,...field}=w
  const {form,values,blocks}=motion??{}
  valid(Array.isArray(w.rows)&&form instanceof Uint8Array&&form.length>0&&
    form.length<=MOST.rows&&values instanceof Float64Array)
  const {count,at,length}=columns(form)
  valid(w.rows.length===count[0]&&length>0&&length===values.length)
  const other=w.rows.slice()
  restore(other,blocks)
  const rows=new Array(form.length)
  for(let i=0;i<form.length;i++){
    const k=form[i]
    if(!k){rows[i]=other[at[0]++];continue}
    const {keys,type}=forms[k],v=[]
    let p=at[k]++
    for(let j=0;j<type.length;j++,p+=count[k]){
      const x=values[p]
      if(type[j]==='n'){valid(Number.isFinite(x));v.push(x)}
      else if(type[j]==='r'){valid(reference(x,form.length));v.push({r:x})}
      else{valid(x===0||x===1);v.push(x===1)}
    }
    rows[i]=keys?{d:'thing',k:keys,v}:{d:'list',l:v}
  }
  return {...field,rows}
}
