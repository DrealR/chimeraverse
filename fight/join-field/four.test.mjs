// The same late opening as the older field trial, with four coats still
// standing at 41 seconds on this route. Compare the small reading on every
// step too, including all the steps that arrive late or have to be resent.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openField} from './play.mjs'

test('four live hands at 41 seconds, a pause, a broken line and two returns without a second copy',t=>{
  // From the first common whole reading, one full minute inclusive of
  // that reading. Opening the door itself takes several numbered steps.
  const start=4800,first=start+24,end=first+60*120-1
  const ids=['north01','east002','south03','west004'],seats=[]
  const windows=[],ears=[],inbox=[],late=[],letters=[],gaps=[]
  const small=ids.map(()=>new Map()),all=ids.map(()=>new Map())
  let clock=0
  function arrive(i){
    const way={
      on(read){ears[i]=read},
      close(){ears[i]=null},
      send(msg){
        if(msg.k==='copy')letters.push([msg.to,msg.n,msg.world.rows?.length])
        for(let j=0;j<ears.length;j++){
          // On a gap, "to" is the last missing step. Only a string
          // addresses a particular window, just as in openField.hear.
          if(!ears[j]||j===i||typeof msg.to==='string'&&msg.to!==ids[j])continue
          const narrow=i===1||j===1,age=clock-start
          if(narrow&&age>=22*120&&age<27*120)continue
          const queue=narrow&&age>=10*120&&age<12*120?late:inbox
          queue.push([j,structuredClone(msg)])
        }
      }
    }
    const page=openField({id:ids[i],owner:i===0,seed:1,way,now:()=>clock*1000/120,
      say(k,v){assert.equal(k,'in',ids[i]+' '+clock+' '+k+' '+v)},
      after(f){
        if(f.n<first||f.n>end)return
        small[i].set(f.n,f.receipt())
        if(f.n%24===0)all[i].set(f.n,f.fingerprint())
      }})
    windows.push(page)
    t.after(()=>page.close())
  }
  arrive(0)
  const home=windows[0]
  const unhurt=[]
  for(;clock<end+120;clock++){
    const age=clock-start
    // Whoever still flies starts the measured time unhurt. The others copy this very state.
    if(home.match&&!unhurt.length)unhurt.push(...home.match.s.f.map(f=>[...f.armour.cells]))
    if(!age)home.match.s.f.forEach((f,i)=>{if(!f.out)unhurt[i].forEach((v,k)=>{f.armour.cells[k]=v})})
    if(!age)for(let i=1;i<ids.length;i++)arrive(i)
    if(age===12*120){
      assert.ok(late.length)
      inbox.push(...late.splice(0))
    }
    for(const [i,m] of inbox.splice(0)){
      if(!i&&m.k==='gap'&&m.id===ids[1]){
        assert.ok(Number.isInteger(m.from)&&Number.isInteger(m.to)&&m.to>=m.from)
        gaps.push([clock,m.from,m.to])
      }
      ears[i](m)
    }
    if(age===120){
      const taken=new Set([...home.field.places.values()].map(p=>p.i))
      const free=home.match.s.f.filter(f=>!f.out&&!taken.has(f.i))
        .sort((a,b)=>b.x[1]-a.x[1])
      assert.ok(free.length>=windows.length,'four free fighters at 41 seconds')
      // Give the returning hand the highest flyer.
      const [visitor,keeper,...others]=free
      seats.push(keeper.i,visitor.i,...others.slice(0,2).map(f=>f.i))
      console.log('Seats',seats)
    }
    if(age===120)for(const [i,w] of windows.entries()){
      assert.ok(w.ready&&w.match.s.tick>=start)
      assert.equal(w.match.s.f.length,30)
      assert.equal(w.match.own,-1)
      assert.equal(w.seat,-1)
      assert.ok(!home.match.s.f[seats[i]].out)
      assert.ok(w.take(seats[i]))
    }
    for(const [i,w] of windows.entries()){
      const move=[Math.sin(clock/99+i),.16,Math.cos(clock/99+i)]
      w.tick({move,guard:clock%167<15,boost:clock%300<80,...(clock%402===70?{power:'beam'}:{})})
      if(clock%2)w.flush()
    }
    if(age===3*120){
      assert.deepEqual(windows.map(w=>w.seat),seats)
      assert.deepEqual(ids.map(id=>home.field.seat(id)),seats)
      assert.ok(home.match.hands[seats[1]].move.some(v=>v!==0))
    }
    if([11,14,25,30,37].includes(age/120)){
      const away=age===11*120||age===25*120,released=age===37*120
      const flying=home.field.seat(ids[1]),held=home.field.reserved(ids[1])
      console.log('At',age/120,'s after opening, seated',flying,'reserved',held)
      assert.equal(flying,away||released?-1:seats[1])
      assert.equal(held,released?-1:seats[1])
      if(!away)assert.equal(windows[1].seat,flying)
    }
    if(age===36*120)windows[1].release()
  }
  assert.deepEqual(letters.map(([id])=>id).sort(),ids.slice(1).sort())
  assert.ok(letters.every(([,n,rows])=>n>=start&&n<first&&rows>0))
  assert.ok(gaps.some(([n,from,to])=>n>=start+27*120&&to-from>=599))
  console.log('Missing steps requested by the returning hand',gaps)
  let pairs=0,whole=0
  for(let n=first;n<=end;n++){
    assert.ok(small[0].has(n))
    if(n%24===0)assert.ok(all[0].has(n))
    for(let i=1;i<ids.length;i++){
      assert.equal(small[i].get(n),small[0].get(n),ids[i]+' motion at '+n)
      pairs++
      if(n%24!==0)continue
      assert.equal(all[i].get(n),all[0].get(n),ids[i]+' whole field at '+n)
      whole++
    }
  }
  assert.deepEqual([pairs,whole],[21600,900])
  console.log('Three arrivals through',end,pairs,'steps paired',whole,'whole, sum at 12000',all[0].get(12000))
})
