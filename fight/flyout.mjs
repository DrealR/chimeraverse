// Who flies out? Rule: only whoever asks. A trip that takes the whole world along starts when everybody in it asked, within a breath of each other.
// One press is one press: a key kept down or hammered counts once, until it has been left alone for a moment.
export const QUIET=1.2,TOGETHER=12,NEAR=1500 // s between two presses that count, s in which the others can say they come too, m within which people cross into a world together
export function makeFlyOut({clock}){
  let pressed=new Map(),wants=new Map()
  return {
    // by: who presses. all: everybody who plays here now. Returns 'go', 'wait' or, for a press that does not count, nothing.
    press(by,all){
      const t=clock(),last=pressed.get(by)??-1/0;pressed=new Map([...pressed,[by,t]]);if(t>=last&&t-last<QUIET)return ''
      wants=new Map([...wants,[by,t]].filter(([n,at])=>all.includes(n)&&t>=at&&t-at<=TOGETHER))
      if(!all.every(n=>n===by||wants.has(n)))return 'wait'
      wants=new Map();return 'go'
    },
    waits:()=>[...wants].filter(([,at])=>clock()-at<=TOGETHER).map(([n])=>n)
  }
}
export const together=xs=>xs.every(a=>xs.every(b=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<NEAR))
