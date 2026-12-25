import {SOLES} from './kin.mjs'
// Weight in the feet. Rule: a body stands on the point under its middle, and each foot carries by how near it is to that point.
// Mass: how far a sole gives and a toe bends. No joint is moved: a foot only turns about its own ankle.
import {BONES,spin,qmul,whirl} from '../pose.mjs'
import {MASS} from '../arena.mjs'
import {joints} from './sculpt.mjs'
const {min,max,hypot,atan2,sqrt}=Math
// Shares of the whole and where along each part its middle lies (P. de Leva, 1996, the mean of both tables, rounded).
export const SHARE=Object.freeze({head:.068,trunk:.430,armA:.027,armB:.027,foreA:.0155,foreB:.0155,handA:.006,handB:.006,thighA:.1445,thighB:.1445,shinA:.0445,shinB:.0445,footA:.0135,footB:.0135})
const line={trunk:['chest',null,[0,.30,0]],head:['head',null,[0,.18,0]],armA:['shoulderA','elbowA',.57],armB:['shoulderB','elbowB',.57],foreA:['elbowA','wristA',.456],foreB:['elbowB','wristB',.456],handA:['wristA',null,[0,-.12,0]],handB:['wristB',null,[0,-.12,0]],thighA:['hipA','kneeA',.385],thighB:['hipB','kneeB',.385],shinA:['kneeA','ankleA',.443],shinB:['kneeB','ankleB',.443],footA:['ankleA',null,[0,-.08,.10]],footB:['ankleB',null,[0,-.08,.10]]}
const I=Object.fromEntries(BONES.map((b,i)=>[b,i*7])),at=(b,n)=>[b[I[n]],b[I[n]+1],b[I[n]+2]],turn=(b,n)=>[b[I[n]+3],b[I[n]+4],b[I[n]+5],b[I[n]+6]]
export function middle(kind,bone){const o=[0,0,0];for(const [k,m] of Object.entries(SHARE)){const [a,b,t]=line[k],p=at(bone,a);let q;if(b){const e=at(bone,b);q=p.map((v,j)=>v+(e[j]-v)*t)}else{const s=spin(turn(bone,a),t);q=p.map((v,j)=>v+s[j])}for(let j=0;j<3;j++)o[j]+=q[j]*m}return o}
// Law: the push of the floor equals mass times (gravity + the body's own lift), split between the feet like a plank on two stools.
export function load(kind,bone,{a=[0,0,0],g=9.81}={}){const up=Array.isArray(a)&&Number.isFinite(a[1])?a[1]:0,N=MASS*max(0,g+up),m=middle(kind,bone),A=at(bone,'ankleA'),B=at(bone,'ankleB'),d=[B[0]-A[0],B[2]-A[2]],l=Math.pow(d[0],2)+Math.pow(d[1],2),t=l>1e-9?max(0,min(1,((m[0]-A[0])*d[0]+(m[2]-A[2])*d[1])/l)):.5;return {a:N*(1-t),b:N*t,middle:m}}
export const SOLE=.166,BALL=.27 // metres from the ankle down to the ground and forward to the ball of the foot
const slerp=(a,b,t)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1,o=a.map((v,k)=>v+(b[k]*s-v)*t),l=hypot(...o)||1;return o.map(v=>v/l)}
const level=q=>{const z=spin(q,[0,0,1]),h=atan2(z[0],z[2]);return whirl(0,h,0)}
export function plant(kind,bone,{floor=null}={}){
  const o={};for(const s of ['A','B']){const p=at(bone,'ankle'+s),q=turn(bone,'ankle'+s);let f=q,toe=q
    if(typeof floor==='number'&&Number.isFinite(floor)){const high=p[1]-floor-(SOLES[kind]??SOLE),on=max(0,min(1,1-(high-.02)/.45)),flat=level(q);
      // Law: a foot whose ankle is one sole above the ground lies on it; a higher one goes up on its toes.
      const lift=max(0,min(1,high/BALL)),tip=Math.asin(lift)*(high>.02?1:0);if(on>0){f=slerp(q,qmul(flat,whirl(tip,0,0)),high<=.02?1:on);toe=slerp(q,flat,high<=.02?1:on)}}
    const b=spin(f,[0,-.13,BALL]);o['foot'+s]={at:p,q:f};o['toes'+s]={at:p.map((v,k)=>v+b[k]),q:toe}}
  return o
}
