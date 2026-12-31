// Read only the small statements printed with these two-byte rules. Unknown forms stop the check.
// Every statement is tried against the answer actually shipped. This is a finite replay.
// Only the expressions these tables actually use. Evaluate the written body
// independently of both the short promises and the two lists of answers.
// An unmatched token, missing branch or non-byte intermediate ends the check.
// A value is a byte or a yes/no, and the two never mix. Every byte on the way stays a byte: what would run over stops the check.
const LEVELS=[['||'],['&&'],['==','!=','<','>','<=','>='],['&'],['+','-'],['*','/','%']]
const WORK={'+':(l,r)=>l+r,'-':(l,r)=>l-r,'*':(l,r)=>l*r,'/':(l,r)=>Math.floor(l/r),'%':(l,r)=>l%r,'&':(l,r)=>l&r,
  '==':(l,r)=>l===r,'!=':(l,r)=>l!==r,'<':(l,r)=>l<r,'>':(l,r)=>l>r,'<=':(l,r)=>l<=r,'>=':(l,r)=>l>=r}
function body(text,inputs){
  const tokens=text.match(/[a-zA-Z_]\w*|\d+|\|\||&&|[=!<>]=|[^\s]/g)??[]
  let i=0,slots=0
  const take=word=>{if(tokens[i]!==word)throw Error('Unexpected rule token');i++}
  const byte=n=>{if(!Number.isInteger(n)||n<0||n>255)throw Error('A rule left the range of a byte');return n}
  const want=(node,kind)=>{if(node.kind!==kind)throw Error('A byte and a yes/no were mixed');return node}
  function atom(names){
    const word=tokens[i++]
    if(word==='('){const f=level(0,names);take(')');return f}
    if(word==='!'){const f=want(atom(names),'bool');return {kind:'bool',run:e=>!f.run(e)}}
    if(word==='if'){
      const test=want(level(0,names),'bool'),yes=block(names)
      take('else')
      const no=want(tokens[i]==='if'?atom(names):block(names),yes.kind)
      return {kind:yes.kind,run:e=>test.run(e)?yes.run(e):no.run(e)}
    }
    if(/^(0|[1-9]\d{0,2})$/.test(word)){const n=byte(Number(word));return {kind:'u8',run:()=>n}}
    if(!names.has(word))throw Error('Unknown rule term')
    return names.get(word)
  }
  function level(n,names){
    if(n===LEVELS.length)return atom(names)
    let f=level(n+1,names)
    for(let once=false;LEVELS[n].includes(tokens[i]);once=true){
      const op=tokens[i++],left=f,right=level(n+1,names)
      if(n<2){
        want(left,'bool');want(right,'bool')
        f={kind:'bool',run:op==='||'?e=>left.run(e)||right.run(e):e=>left.run(e)&&right.run(e)}
      }else{
        if(n===2&&once)throw Error('Two comparisons in a row')
        want(left,'u8');want(right,'u8')
        const work=WORK[op]
        f=n===2?{kind:'bool',run:e=>work(left.run(e),right.run(e))}:{kind:'u8',run:e=>byte(work(left.run(e),right.run(e)))}
      }
    }
    return f
  }
  function block(outer){
    take('{')
    const names=new Map(outer),lets=[]
    while(tokens[i]==='let'){
      i++
      const name=tokens[i++],kind=tokens[i]===':'?(i++,tokens[i++]):null
      if(!/^[a-zA-Z_]\w*$/.test(name??'')||['if','else','let','result'].includes(name))throw Error('Unknown rule name')
      take('=')
      const node=level(0,names),at=slots++
      if(kind)want(node,kind)
      take(';')
      lets.push([at,node]);names.set(name,{kind:node.kind,run:e=>e[at]})
    }
    const last=level(0,names)
    take('}')
    return {kind:last.kind,run:e=>{for(const [at,node] of lets)e[at]=node.run(e);return last.run(e)}}
  }
  const names=new Map([...inputs].filter(([name])=>name!=='result').map(([name,read])=>[name,{kind:'u8',run:e=>read(e.x,e.y)}]))
  const read=want(block(names),'u8')
  if(i!==tokens.length)throw Error('Extra rule text')
  return (x,y)=>byte(read.run(Object.assign([],{x:byte(x),y:byte(y)})))
}

export function contracts(source){
  const rules=Object.create(null)
  // Separate comments from tokens. Unterminated or nested blocks stay invalid.
  const clean=source.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g,comment=>{
    if(comment.startsWith('/*')&&comment.includes('/*',2))throw Error('Nested comment')
    return comment.replace(/[^\n]/g,' ')
  })
  const lines=clean.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  if(!lines.length)throw Error('No rules')
  let i=0
  while(i<lines.length){
    if(lines[i++]!=='#[total]')throw Error('Expected a total rule')
    const fn=/^pub fn ([a-zA-Z_]\w*)\(([a-zA-Z_]\w*): u8, ([a-zA-Z_]\w*): u8\) -> u8$/.exec(lines[i++])
    if(!fn)throw Error('Unknown rule header')
    const [,name,a,b]=fn
    if(Object.hasOwn(rules,name)||new Set([a,b,'result','if','else','let']).size!==6)throw Error('Repeated rule or input')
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
      const bit=/^\(([a-zA-Z_]\w*) & (\d{1,3})\)$/.exec(s)
      if(bit){const left=term(bit[1]),right=term(bit[2]);return (a,b,r)=>left(a,b,r)&right(a,b,r)}
      // Budgets count whole slices of a time gap, then scale the count.
      const ratio=/^([a-zA-Z_]\w*) \/ ([1-9]\d{0,2})(?: \* ([1-9]\d{0,2}))?$/.exec(s)
      if(ratio){
        const [,name,d,n='1']=ratio
        if(!inputs.has(name)||name==='result'||+d>255||+n>255||Math.floor(255/+d)*+n>255)throw Error('Unsafe byte ratio')
        const gap=term(name),size=Number(d),count=Number(n)
        return (a,b,r)=>Math.floor(gap(a,b,r)/size)*count
      }
      const parts=s.split(' '),left=term(parts[0])
      if(parts.length===1)return left
      if(parts.length===5&&parts[1]==='+'&&parts[3]==='*'&&/^\d+$/.test(parts[0])&&inputs.has(parts[2])&&parts[2]!=='result'&&/^\d+$/.test(parts[4])){
        const input=term(parts[2]),scale=term(parts[4])
        return (a,b,r)=>left(a,b,r)+input(a,b,r)*scale(a,b,r)
      }
      if(parts.length!==3||!['+','-'].includes(parts[1]))throw Error('Unknown sum')
      const sign=parts[1]==='+'?1:-1,right=term(parts[2])
      return (a,b,r)=>left(a,b,r)+sign*right(a,b,r)
    }
    const sides=clause[2].split(' → ')
    // Reverse implications describe the inputs. They cannot excuse their own answer.
    if(sides.slice(0,-1).some(s=>/\bresult\b/.test(s))&&/\bresult\b/.test(sides.at(-1)))throw Error('Circular result')
    function compare(side,conclusion){
      const match=/^(.+) (≡|≤|<|>|≥|≠) (.+)$/.exec(side)
      // The promise itself is written with ≡, ≤ or <. Only what comes before it may also say >, ≥ or ≠.
      if(!match||conclusion&&/[>≥≠]/.test(match[2]))throw Error('Unknown comparison')
      const left=value(match[1]),right=value(match[3])
      switch(match[2]){
        case '≠':return (a,b,r)=>left(a,b,r)!==right(a,b,r)
        case '≡':return (a,b,r)=>left(a,b,r)===right(a,b,r)
        case '≤':return (a,b,r)=>left(a,b,r)<=right(a,b,r)
        case '<':return (a,b,r)=>left(a,b,r)<right(a,b,r)
        case '>':return (a,b,r)=>left(a,b,r)>right(a,b,r)
        case '≥':return (a,b,r)=>left(a,b,r)>=right(a,b,r)
      }
    }
    const answer=compare(sides.pop(),true)
    const conditions=sides.flatMap(side=>side.split(' ∧ ')).map(part=>{
      // Only a parenthesized choice between comparisons may use OR.
      if(!part.includes(' ∨ '))return compare(part,false)
      if(!part.startsWith('(')||!part.endsWith(')'))throw Error('Ungrouped choice')
      const options=part.slice(1,-1).split(' ∨ ').map(s=>compare(s,false))
      return (a,b,r)=>options.some(ok=>ok(a,b,r))
    })
    return {name:clause[1],check(a,b,r){
      for(const ifTrue of conditions)if(!ifTrue(a,b,r))return null
      return answer(a,b,r)
    }}
}
