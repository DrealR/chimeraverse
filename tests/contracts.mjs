// Read only the small statements printed with these two-byte rules. Unknown forms stop the check.
// Every statement is tried against the answer actually shipped. This is a finite replay.
// Only the expressions these tables actually use. Evaluate the written body
// independently of both the short promises and the two lists of answers.
// An unmatched token, missing branch or non-byte intermediate ends the check.
function body(text,inputs){
  const tokens=text.match(/[a-zA-Z_]\w*|\d+|==|[^\s]/g)??[]
  let i=0
  const take=word=>{if(tokens[i]!==word)throw Error('Unexpected rule token');i++}
  const byte=n=>{if(!Number.isInteger(n)||n<0||n>255)throw Error('A rule left the range of a byte');return n}
  function atom(){
    const word=tokens[i++]
    if(word==='('){const f=sum();take(')');return f}
    if(/^(0|[1-9]\d{0,2})$/.test(word)){const n=byte(Number(word));return ()=>n}
    if(!inputs.has(word)||word==='result')throw Error('Unknown rule term')
    return inputs.get(word)
  }
  function quotient(){
    let f=atom()
    while(tokens[i]==='/'){
      i++
      const left=f,right=atom()
      f=(a,b)=>byte(Math.floor(left(a,b)/right(a,b)))
    }
    return f
  }
  function sum(){
    let f=quotient()
    while(['+','-'].includes(tokens[i])){
      const sign=tokens[i++]==='+'?1:-1,left=f,right=quotient()
      f=(a,b)=>byte(left(a,b)+sign*right(a,b))
    }
    return f
  }
  function block(){
    take('{')
    let answer
    if(tokens[i]==='if'){
      i++
      const left=sum(),op=tokens[i++],right=sum()
      if(!['==','<','>'].includes(op))throw Error('Unknown rule comparison')
      const yes=block()
      take('else')
      const no=block()
      answer=(a,b)=>{
        const x=left(a,b),y=right(a,b)
        return (op==='=='?x===y:op==='<'?x<y:x>y)?yes(a,b):no(a,b)
      }
    }else answer=sum()
    take('}')
    return answer
  }
  const read=block()
  if(i!==tokens.length)throw Error('Extra rule text')
  return (x,y)=>byte(read(byte(x),byte(y)))
}

export function contracts(source){
  const rules=Object.create(null)
  const lines=source.split(/\r?\n/).map(s=>s.split('//')[0].trim()).filter(Boolean)
  if(!lines.length)throw Error('No rules')
  let i=0
  while(i<lines.length){
    if(lines[i++]!=='#[total]')throw Error('Expected a total rule')
    const fn=/^pub fn ([a-zA-Z_]\w*)\(([a-zA-Z_]\w*): u8, ([a-zA-Z_]\w*): u8\) -> u8$/.exec(lines[i++])
    if(!fn)throw Error('Unknown rule header')
    const [,name,a,b]=fn
    if(Object.hasOwn(rules,name)||new Set([a,b,'result','if','else']).size!==5)throw Error('Repeated rule or input')
    const rule=rules[name]=[]
    const inputs=new Map([[a,x=>x],[b,(_,y)=>y],['result',(_,__,r)=>r]])
    while(i<lines.length&&lines[i]!=='{'){
      const clause=/^ensures ([a-zA-Z_]\w*) \{ ([^{}]+) \}$/.exec(lines[i++])
      if(!clause||rule.some(c=>c.name===clause[1]))throw Error('Unknown or repeated contract')
      rule.push(promise(clause,inputs))
    }
    if(!rule.length||lines[i]!=='{')throw Error('Missing promises or body')
    const start=i++
    while(i<lines.length&&lines[i]!=='#[total]')i++
    rule.answer=body(lines.slice(start,i).join(' '),inputs)
  }
  return rules
}

function promise(clause,inputs){
    function term(s){
      if(inputs.has(s))return inputs.get(s)
      if(!/^\d{1,3}$/.test(s)||Number(s)>255)throw Error('Unknown term')
      const value=Number(s)
      return ()=>value
    }
    function value(s){
      const parts=s.split(' '),left=term(parts[0])
      if(parts.length===1)return left
      if(parts.length!==3||!['+','-'].includes(parts[1]))throw Error('Unknown sum')
      const sign=parts[1]==='+'?1:-1,right=term(parts[2])
      return (a,b,r)=>left(a,b,r)+sign*right(a,b,r)
    }
    const sides=clause[2].split(' → ')
    // Reverse implications describe the inputs. They cannot excuse their own answer.
    if(sides.slice(0,-1).some(s=>/\bresult\b/.test(s))&&/\bresult\b/.test(sides.at(-1)))throw Error('Circular result')
    const conditions=sides.map(side=>{
      const match=/^(.+) (≡|≤|<) (.+)$/.exec(side)
      if(!match)throw Error('Unknown comparison')
      const left=value(match[1]),right=value(match[3])
      switch(match[2]){
        case '≡':return (a,b,r)=>left(a,b,r)===right(a,b,r)
        case '≤':return (a,b,r)=>left(a,b,r)<=right(a,b,r)
        case '<':return (a,b,r)=>left(a,b,r)<right(a,b,r)
      }
    })
    const answer=conditions.pop()
    return {name:clause[1],check(a,b,r){
      for(const ifTrue of conditions)if(!ifTrue(a,b,r))return null
      return answer(a,b,r)
    }}
}
