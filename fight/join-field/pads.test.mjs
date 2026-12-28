import test from 'node:test'
import assert from 'node:assert/strict'
import {pads} from './pads.mjs'
const button=on=>({pressed:on,touched:on,value:Number(on)})
function house(){
  const lines=new Set(),down=[false,false],push=[0,0];let t=0
  const hardware=()=>down.map((on,i)=>({connected:true,mapping:'standard',id:'pad '+i,index:i,timestamp:t,axes:[push[i],0,0,0],buttons:[button(on),button(false)]}))
  const window_=(me,focused)=>{const on={},nav={getGamepads:hardware};let line
    const p=pads({nav,me,now:()=>t,doc:{hasFocus:()=>focused},win:{addEventListener:(k,f)=>{on[k]=f},removeEventListener:k=>{delete on[k]}},
      line:()=>{line={postMessage:m=>{for(const l of [...lines])if(l!==line)l.onmessage?.({data:{...m}})},close:()=>lines.delete(line)};lines.add(line);return line}})
    return {p,front:()=>on.focus?.(),feels:i=>{const g=nav.getGamepads()[i];return [g.buttons[0].pressed,g.axes[0]]},list:()=>nav.getGamepads(),crash:()=>lines.delete(line)}}
  return {window_,down,push,wait:ms=>{t+=ms},hardware}
}
test('alone, a page reads the very same controllers as before',()=>{
  const h=house(),a=h.window_('a',true);h.down[1]=true;h.push[0]=.5
  assert.deepEqual(a.list(),h.hardware());a.p.open();a.p.close();assert.deepEqual(a.list(),h.hardware())
})
test('the hand that was already playing stays with its window when a friend opens the second one',()=>{
  const h=house(),a=h.window_('a',true);h.down[0]=true;a.list();h.down[0]=false;a.list();a.p.open()
  const b=h.window_('b',true);b.p.open();h.down[0]=true;h.push[0]=1
  assert.deepEqual(b.feels(0),[false,0],'the friend must not fly on your controller')
  assert.deepEqual(a.feels(0),[true,1],'your controller still flies you, though the other window is in front')
})
test('a second controller goes to the window in front when it is first pressed, and nobody else feels it',()=>{
  const h=house(),a=h.window_('a',true);a.p.open();const b=h.window_('b',true);b.p.open()
  h.down[1]=true;assert.deepEqual(a.feels(1),[false,0]);assert.deepEqual(b.feels(1),[true,0]);assert.deepEqual(a.feels(1),[false,0])
  a.front();h.push[1]=1;assert.deepEqual(a.feels(1),[false,0]);assert.deepEqual(b.feels(1),[true,1])
  assert.equal(a.list()[1].connected,true,'it rests, it does not look unplugged')
})
test('a window that leaves, or vanishes without a word, gives its controller back',()=>{
  for(const how of ['close','crash']){const h=house(),a=h.window_('a',true);a.p.open();const b=h.window_('b',true);b.p.open();h.down[0]=true;b.list()
    assert.equal(a.p.held(0),2);if(how==='close')b.p.close();else b.crash();a.front()
    a.list();h.wait(700);a.list();assert.deepEqual(a.feels(0),[true,0],how)}
})
test('while its window still answers, a controller is not taken away by pressing it elsewhere',()=>{
  const h=house(),a=h.window_('a',true);a.p.open();const b=h.window_('b',true);b.p.open();h.down[0]=true;b.list();a.front()
  for(let k=0;k<20;k++){a.list();b.list();h.wait(200)}
  assert.deepEqual(a.feels(0),[false,0]);assert.deepEqual(b.feels(0),[true,0])
})
