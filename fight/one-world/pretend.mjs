// A pretend way between pretend windows, for the tests: it can be late, say things twice, mix them up and lose some.
// Everybody hears everybody but themselves, exactly as a BroadcastChannel does it. `now` is moved by hand.
export function pretend({seed=1,late=[1,1],lose=0,twice=0}={}){
  let x=seed|0||1,t=0,n=0,open=new Map(),air=[];const count={sent:0,lost:0,doubled:0,bytes:0,kinds:{}},dice=()=>{x=Math.imul(x^x>>>15,2246822519)+1013904223|0;x^=x>>>13;return (x>>>0)/4294967296}
  const it={count,lose,twice,late,now:()=>t,drop:null,see:null,
    // One end of it: {send, on, close}, the same three as the real carrier.
    end(){const me=++n;return {send(m){if(!open.has(me))return;const text=structuredClone(m);count.sent++;count.kinds[m?.k]=(count.kinds[m?.k]??0)+1;it.see?.(m)
          for(const to of open.keys())if(to!==me){if(it.drop?.(m,to)||dice()<it.lose){count.lost++;continue}const again=dice()<it.twice?2:1;if(again>1)count.doubled++;for(let i=0;i<again;i++)air.push({at:t+it.late[0]+dice()*(it.late[1]-it.late[0]),to,m:structuredClone(text)})}},
        on(f){open.set(me,f)},close(){open.delete(me)}}},
    // Time goes on, and whatever is due arrives.
    go(ms){t+=ms;const due=air.filter(a=>a.at<=t).sort((a,b)=>a.at-b.at);air=air.filter(a=>a.at>t);for(const a of due)open.get(a.to)?.(a.m)}}
  return it
}
