import test from 'node:test'
import assert from 'node:assert/strict'
import {visitRoom} from './room.mjs'
function trip(){
 const origin='https://example.org',posted=[],events=[],into=[]
 const frame={contentWindow:{postMessage:(message,to)=>posted.push({message,to})},remove:()=>events.push('end'),focus:()=>events.push('focus')}
 const dlg={ownerDocument:{createElement:name=>{assert.equal(name,'iframe');return frame}},append:f=>{assert.equal(f,frame);events.push('append')}}
 let receive
 const win={location:{origin},addEventListener:(k,fn)=>{assert.equal(k,'message');receive=fn},removeEventListener:(k,fn)=>{assert.equal(k,'message');assert.equal(fn,receive);events.push('remove')}}
 const room=visitRoom({dlg,win,change:(...args)=>into.push(args),backToLine:()=>events.push('back')})
 const post=(kind,extra={},over={})=>receive({source:frame.contentWindow,origin,data:{kind,...extra},...over})
 return {posted,events,into,frame,room,post,origin}
}
test('the same visit survives a train ride and can never start a room on its own',()=>{
 const {posted,events,frame,room,post,origin}=trip()
 room.show('elsewhere')
 assert.equal(room.visible,false);assert.equal(frame.src,undefined)
 assert.deepEqual(events,[])
 room.show('bridge')
 assert.equal(frame.src,'/join?rail=1');assert.equal(room.visible,true);assert.deepEqual(posted,[])
 post('spark-line-ready')
 assert.deepEqual(posted,[{message:{kind:'spark-visit',key:'bridge',tv:false},to:origin}])
 room.hide()
 assert.equal(room.visible,false)
 room.show('beacon',true)
 assert.equal(room.visible,true)
 assert.deepEqual(posted.slice(1),[{message:{kind:'spark-suspend'},to:origin},{message:{kind:'spark-visit',key:'beacon',tv:true},to:origin}])
 assert.deepEqual(events,['append','focus','focus'])
 room.end();room.end();room.show('bridge')
 assert.equal(room.visible,false)
 assert.deepEqual(events,['append','focus','focus','remove','end'])
})
test('only the open same-origin harbor can report a model or return the rider',()=>{
 const {posted,events,into,room,post}=trip(),data={totals:{bridge:4,cistern:0,beacon:0},people:2}
 room.show('cistern')
 post('spark-line-ready',{},{source:{}})
 post('spark-line-ready',{},{origin:'null'})
 post('spark-progress',data)
 assert.deepEqual(posted,[]);assert.deepEqual(into,[])
 room.hide();post('spark-line-ready')
 assert.deepEqual(posted[0].message,{kind:'spark-suspend'})
 post('spark-progress',data,{origin:'null'});post('spark-progress',data,{source:null})
 post('spark-place-stone',data);post('back-to-line')
 assert.deepEqual(into,[]);assert.ok(!events.includes('back'))
 post('spark-progress',data)
 assert.deepEqual(into,[[data.totals,2]])
 room.show('bridge');post('back-to-line')
 assert.equal(events.at(-1),'back')
 room.end();post('spark-progress',data)
 assert.equal(into.length,1)
})
