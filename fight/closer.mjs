// Brings the closer picture (../matter/weave.mjs) to the page once the first one is up, and shows as much of it as this machine can hold.
//
// Rule: nobody waits for it. If it cannot be fetched, or this card cannot draw it, the first picture simply goes on.
import {makeKeepUp,plain} from './keep-up.mjs'
// ?rung=3 holds the picture at that rung, ?rain wets it, ?dial shows the slider. None of them reaches the fight.
export function asked(search=''){const q=new URLSearchParams(search),n=q.get('rung'),x=n?Number(n):NaN;return {rung:x>=0&&x<Infinity?x:null,rain:q.has('rain'),dial:q.has('dial')}}
// dress(view,makePuppet): the page wears a new picture. fight(): what may be read of the fight, or null. at: the look and the share of dots now.
export function makeCloser({canvas,phone=false,search='',dress,fight,saving=globalThis.navigator?.connection?.saveData===true,load=()=>import('../matter/weave.mjs'),hand=()=>import('../matter/weave/turn.mjs')}){
  const ask=asked(search),held=ask.rung!==null||ask.dial,ladder=makeKeepUp({phone,held});let part=null,slider=null,view=null,laid=null,arrived=false,coming=null
  const show=()=>{const {look,scale}=ladder.at;if(view===laid&&arrived)view.setLook(look);if(view.scale!==scale)view.setScale(scale);view.flesh?.ease?.(plain(ladder.at))}
  const arrive=()=>{arrived=true;ladder.arrive();show()}
  async function turn(){try{slider??=(await hand()).makeDial({view:()=>view,rung:ask.rung,rain:ask.rain});slider.meet()}catch(e){console.warn('No slider this time:',e.message)}}
  async function bring(first){
    if(saving||!first.gl.getExtension('EXT_color_buffer_float'))return false
    try{const p=await (part??=load());if(view!==first)return false // the card was taken away meanwhile, and a newer picture is asking
      const v=p.makeView(canvas,{phone,over:first,rung:Math.min(p.TOP,ask.rung??p.TOP),spare:phone?3:5})
      v.setLook(0);v.watch(fight);if(ask.rain)v.setRain(25);view=laid=v;dress(v,p.makePuppet);if(ask.dial)await turn();return true
    }catch(e){part=null;console.warn('The first picture goes on alone:',e.message);return false}
  }
  return {
    get view(){return view},get at(){return ladder.at},ask,
    // The page has made its first picture, now or again after the card came back. True once the closer one lies over it.
    meet(first){view=first;laid=null;arrived=false;ladder.lose();show();return coming=bring(first)},
    // One frame took `raw` seconds.
    step(raw){if(view===laid&&!arrived&&view.closer)arrive();if(ladder.step(raw,view===laid&&arrived&&(view.moving||!view.closer)))show()},
    // Wait here until it is all there. For stills and tests.
    async finish(){if(!await coming||!view.finish())return false;arrive();return true}
  }
}
