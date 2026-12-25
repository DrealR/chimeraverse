import {NAMES as KIN_NAMES} from './kin.mjs'
// Growing a body takes seconds, and a fight cannot stop for it. This file is both the helper that grows one off to the side and the way to ask it.
// Rule: the picture never waits. If the helper cannot start or dies, the body is grown here instead, once.
import {grow} from './body.mjs'
const kinds=['aster','oro',...KIN_NAMES],fits=(kind,level)=>kinds.includes(kind)&&(level===0||level===1||level===2)
export const answer=({n,kind,level})=>{const {bones,count,pos,nor,tan,bone,weight,tag,index,parts}=grow(kind,level);return {n,body:{kind,level,bones,count,pos,nor,tan,bone,weight,tag,index,parts}}}
export function baker({Worker:Helper=globalThis.Worker}={}){
  if(typeof Helper!=='function')return null
  let helper=null,dead=false,n=0;const open=new Map(),here=(kind,level)=>new Promise((ok,no)=>setTimeout(()=>{try{ok(grow(kind,level))}catch(e){no(e)}},0))
  const fail=()=>{if(dead)return;dead=true;helper?.terminate();for(const {kind,level,ok} of open.values())ok(here(kind,level));open.clear()}
  try{helper=new Helper(new URL('./bake.mjs',import.meta.url),{type:'module'});helper.onerror=e=>{e?.preventDefault?.();fail()};helper.onmessageerror=fail;helper.onmessage=({data})=>{const o=open.get(data?.n);if(o){open.delete(data.n);o.ok(data.body)}}}catch{dead=true}
  return (kind,level)=>!fits(kind,level)?Promise.reject(new RangeError('aster or oro, at level 0, 1 or 2')):dead?here(kind,level):new Promise(ok=>{open.set(++n,{kind,level,ok});helper.postMessage({n,kind,level})})
}
if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope)globalThis.onmessage=({data})=>globalThis.postMessage(answer(data))
