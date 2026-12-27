// The right stick is the lock and nothing else. Whoever is just starting to run often clicks both sticks at once, and that never lets go of anybody.
//
// Rule: a click of the lock takes hold of who you look at, or lets go of them.
// Rule: a click right beside a click of the run may take hold, but it does not let go. In whichever order the two came.
export const BESIDE=.3 // s between the two sticks

// One picture. lock: the right stick was clicked now. ran: seconds since the left one was. locked: somebody is. since: seconds since your click let go of them.
// 'ask': to the camera with it. 'keep': it stays as it is, and that may be said. 'back': the click before this one was half of a run, so take hold again. '': nothing.
export function pressOf({lock=false,ran=9,locked=false,since=9}){
  if(lock)return locked&&ran<=BESIDE?'keep':'ask'
  return ran===0&&!locked&&since<=BESIDE?'back':''
}
// The same for one pair of hands. asks(): the camera. on(): whether somebody is locked. says(): a few words.
export function makeLockPress(){let let_=-9
  return (g,time,{on,asks,says=()=>{}})=>{const locked=on(),what=pressOf({lock:!!g?.lock,ran:g?.ran??9,locked,since:time-let_});if(!what)return what
    if(what==='keep')says();else{let_=what==='ask'&&locked?time:-9;asks()}return what}
}
