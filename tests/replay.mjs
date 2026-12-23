// Plays three fights from the same moves and prints what became of every fighter, once for each second. No page, no picture.
// `replay.mjs own` skips our sums and uses the engine's own, so the test can see what goes wrong without them.
const args=globalThis.process?.argv.slice(2)??globalThis.arguments??[],own=args.includes('own'),seconds=Number(args.find(a=>/^\d+$/.test(a)))||20
if(!own)await import('../fight/first.mjs')
const {makeCrowd}=await import('../settle/crowd.mjs'),{makeMatch}=await import('../two/match.mjs'),{makeGrid}=await import('../fight/law.mjs'),{CELL,X,Y,Z}=await import('../fight/city.mjs')
const dice=n=>{let a=n>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}} // mulberry32
const print=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(16)}
const words='strike beam grab guard dodge spin fast hurl well up down left right near away'.split(' ')
for(const seed of [3,8,21]){
  const die=dice(seed),crowd=makeCrowd({sides:[{name:'A',says:['yes']},{name:'B',says:['no']}]}),match=makeMatch({mode:'versus',level:'fair',seed,city:makeGrid(X,Y,Z,CELL)}),marks=[];let due=0
  for(let t=0;t<seconds*120&&match.phase!=='over';t++){
    const now=(t+1)/120;if(now>=due){due=now+.12+die()*.5;const who=die()*10|0;crowd.say({from:'p'+who,text:(who%2+1)+' '+words[die()*words.length|0],at:now})}
    crowd.step(now,match);match.step(crowd.hands,Math.PI)
    if(t%120===119)marks.push(print(JSON.stringify(match.s.f.map(f=>[f.x,f.p,f.charge,match.plates(f)]))))
  }
  (globalThis.print??console.log)(seed+' '+marks.join(' '))
}
