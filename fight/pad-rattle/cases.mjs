// The rules written down a second time, by hand, as rows of eighteen buttons. The compiler compares every pair of bytes with them.
//          ✕ ○ □ △ L1 R1 L2 R2 Cr Op L3 R3 up dn lf rt PS touch
const all=n=>[n,n,n,n, n, n, n, n, 1, 1, n, n, n, n, n, n, 0, n] // Create and Options never change, and PS belongs to the machine
const page  =[5,5,5,5, 0, 0, 0, 0, 1, 1, 0, 0, 5, 5, 5, 5, 0, 0] // a page lies over the fight
const talk=n=>all(n).map((v,i)=>page[i]===5?5:v) // the chat is open: thumbs talk, fingers fight
const free=n=>[all(n),all(2),page,page,talk(n),talk(2),page,page],shut=[all(3),all(4),page,page,talk(3),talk(4),page,page]
const rows=[...free(1),...shut,...free(6),...shut] // the second half: light is being drawn in
// What a press is, by how you stand, and what it grows into. Written from the page of the layout, not from the rule above it.
const OVER=1,LEANS=2,AIR=4,HIT=8,RUSH=16,SENT=32
const go=h=>h&AIR?11:40
const grows={1:h=>h&OVER?41:1,11:h=>!(h&LEANS)?0:h&OVER?go(h):h&SENT?45:h&RUSH?18:11,40:h=>h&LEANS?go(h):0,45:h=>!(h&LEANS)?0:h&SENT?45:11,2:h=>h&OVER?2:h&HIT?44:!(h&LEANS)&&h&AIR?42:2,4:h=>h&OVER?43:4}
const speeds=[[1,0],[2,0],[3,1],[4,2],[5,3],[5,4]] // each of the six: one faster, one slower
export const cases={job:(button,going)=>rows[going]?.[button]??0,becomes:(move,how)=>grows[move]?.(how)??move,gear:(at,way)=>at>5?2:speeds[at][way-1]??at}
