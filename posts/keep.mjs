// Posts you chose to keep, on this device only. Nothing is written here until somebody presses the button that says so.
//
// Rule: what comes back from the shelf is read like a stranger's words. A wrong shape is dropped, not mended.
const KEY='chimera.posts',MOST=12,LONG=4000
const text=(t,n)=>typeof t==='string'&&t.length<=n,nums=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isFinite(v)&&v>=0&&v<=1.001),three=a=>nums(a,3)
const picture=p=>p&&typeof p==='object'&&Array.isArray(p.colors)&&p.colors.length===6&&p.colors.every(three)&&three(p.top)&&three(p.near)&&three(p.foot)&&nums(p.tint,3072)&&nums(p.light,1024)?{colors:p.colors,top:p.top,near:p.near,foot:p.foot,tint:p.tint,light:p.light}:null
export function sheet(t){if(!t||typeof t!=='object'||!text(t.name,60)||!text(t.post,LONG)||!t.post.trim()||!Array.isArray(t.replies)||t.replies.length>6||!t.replies.every(r=>text(r,LONG)))return null;return {name:t.name,post:t.post,replies:[...t.replies],picture:picture(t.picture)}}
const flat=p=>p&&{colors:p.colors.map(c=>c.map(r3)),top:p.top.map(r3),near:p.near.map(r3),foot:p.foot.map(r3),tint:[...p.tint].map(r3),light:[...p.light].map(r3)},r3=v=>Math.round(Math.min(1,Math.max(0,v))*1000)/1000
export const makeShelf=(store=()=>globalThis.localStorage)=>{
  const all=()=>{try{const a=JSON.parse(store().getItem(KEY)??'[]');return Array.isArray(a)?a.slice(0,MOST).map(sheet).filter(Boolean):[]}catch{return []}},save=a=>{try{a.length?store().setItem(KEY,JSON.stringify(a)):store().removeItem(KEY);return true}catch{return false}}
  return {all,put(t){const one=sheet({...t,picture:flat(t.picture)});if(!one)return false;return save([one,...all().filter(q=>q.post!==one.post||q.name!==one.name)].slice(0,MOST))},drop(i){return save(all().filter((_,k)=>k!==i))}}
}
export const shelf=makeShelf()
