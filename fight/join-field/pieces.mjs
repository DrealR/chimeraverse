import {PEOPLE,heard,packPresses} from '../one-world/words.mjs'

// The owner sometimes has the exact same copy for several people on
// one turn. Keep their addresses on the envelope. The host can pass
// the same numbered pieces to each of them and nobody else.
export function recipients(to){
  if(typeof to!=='string'||to.length>(PEOPLE-1)*25-1)return null
  const names=to.split(',')
  return names.length<PEOPLE&&new Set(names).size===names.length&&
    names.every(n=>/^[a-z0-9]{6,24}$/.test(n))?names:null
}
const same=(a,b)=>a.world===b.world&&a.sum===b.sum&&a.id===b.id&&a.w===b.w&&
  a.r===b.r&&a.b===b.b&&a.n===b.n&&a.line===b.line

export function deliveries(way,who){
  if(!way)return null
  const {on,send}=way
  let collecting=false,letter=null
  function post(){
    if(letter){const m=letter;letter=null;send(m)}
  }
  return {...way,
    // Confine reuse to this single synchronous flush. No wait, no
    // old packet cache, no contact with a different step's presses.
    batch(fn){
      collecting=true
      try{fn()}finally{collecting=false;post()}
    },
    send(m){
      if(collecting&&m.k==='copy'&&typeof m.to==='string'){
        if(letter&&same(letter,m)){
          const to=letter.to+','+m.to
          if(recipients(to)){letter={...letter,to};return}
        }
        post()
        letter=m
      }else{post();send(m)}
    },
    on(read){
      on(m=>{
        if(m.k==='copy'&&typeof m.to==='string'&&m.to.includes(',')){
          if(recipients(m.to)?.includes(who))read({...m,to:who})
        }else read(m)
      })
    }
  }
}

// A visitor can send only short texts. A full queue of distinct strokes
// can be longer than one text. Unpack before cutting so that a repeated
// hand at a seam always has its full first press in the new message.
export function shorter(m){
  if(m.k!=='press'||m.list?.length<2)return
  const rows=heard(m,PEOPLE)?.list
  if(!rows?.length)return
  const at=rows.length>>1
  return [{...m,list:packPresses(rows.slice(0,at))},
    {...m,q:m.q+at,list:packPresses(rows.slice(at))}]
}

// There can be sixty pieces in one arrival. Give the local door up to
// eight jobs at once. Every result is read in issue order. A failed
// job, or a refusal in read(), closes the line to every later result.
export function ordered(){
  let last=Promise.resolve(),i=0
  const wait=Array(8).fill(last)
  return (start,read)=>{
    const slot=i++%wait.length
    // A later job can already have failed while the reader is busy.
    // Keep its answer private and report the failure only at its turn.
    const job=wait[slot].then(()=>start()).then(value=>({value}),error=>({error}))
    last=last.then(()=>job).then(q=>{
      if('error' in q)throw q.error
      return read(q.value)
    })
    wait[slot]=last
    return last
  }
}
