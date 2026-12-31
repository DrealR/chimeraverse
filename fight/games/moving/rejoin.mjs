// Only the optional second pass. A clean second means a real sample from
// each encoder. Polling the same object repeatedly earns no credit.
import {steady_sample} from './steady-check/laws.mjs'
const byte=n=>Number.isFinite(n)?Math.min(255,Math.max(0,Math.floor(n))):0
export function rejoin(roles){
  const spans=new Map()
  let from=-Infinity
  function clear(){spans.clear();from=-Infinity}
  function hold(t,report){
    clear();from=t
    for(const k of roles){
      const q=report?.[k]
      if(q)spans.set(k,{sent:q.sent,drop:q.dropped,at:t,good:0})
    }
  }
  function ready(t,report){
    if(!Number.isFinite(from)||!Number.isFinite(t)||t<from||t>=from+3000||!roles.length)return false
    let all=t>=from+1600
    for(const k of roles){
      const q=report?.[k],p=spans.get(k)
      if(!q||!Number.isSafeInteger(q.sent)||!Number.isSafeInteger(q.dropped)||
         q.sent<0||q.dropped<0){
        spans.delete(k);all=false;continue
      }
      const ok=Number.isInteger(q.queue)&&q.queue>=0&&q.queue<=1&&Number.isFinite(q.gap)&&q.gap>0&&q.gap<=34
      if(!p){
        spans.set(k,{sent:q.sent,drop:q.dropped,at:t,good:0})
        all=false;continue
      }
      if(q.sent!==p.sent||q.dropped!==p.drop){
        const span=t-p.at
        p.good=ok&&q.dropped===p.drop&&span>=650&&span<=1450&&
           steady_sample(byte(q.sent-p.sent),byte(Math.ceil(q.gap)))===1?p.good+1:0
        p.sent=q.sent;p.drop=q.dropped;p.at=t
      }
      if(!ok)p.good=0
      if(p.good<2||t-p.at>1150||t<p.at)all=false
    }
    return all
  }
  return {hold,ready,clear}
}
