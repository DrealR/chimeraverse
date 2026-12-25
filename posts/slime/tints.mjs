// What colour each paint of the town is as slime, and the light inside it.
//
// Rule: a paint keeps its place on the wheel, so a red roof is still a red roof, but dark plaster and black glass become something light can go through.
// [r, g, b: what is left of white light after a metre or two] and [r, g, b: the light of the atom inside]. Numbers are light, not screen values.
import {paints as P} from '../../fight/city.mjs'
const t={
  glassDeep:[[.10,.34,.52],[.02,.12,.20]],glassEdge:[[.22,.80,.86],[.05,.42,.46]],glassWarm:[[1,.66,.32],[3.6,1.60,.46]],glassRose:[[.98,.42,.58],[2.1,.46,.86]],
  cedarDark:[[.56,.26,.34],[.16,.05,.10]],cedarRed:[[.95,.33,.27],[.42,.09,.07]],paperDim:[[.92,.76,.60],[.34,.20,.10]],paperLit:[[1,.72,.40],[3.4,1.62,.50]],lantern:[[1,.52,.20],[4.6,1.55,.40]],
  bronze:[[.92,.60,.26],[.42,.20,.05]],patina:[[.36,.84,.68],[.08,.44,.30]],bell:[[1,.80,.42],[1.0,.58,.18]],stone:[[.66,.62,.80],[.16,.15,.34]],sand:[[.96,.80,.68],[.36,.20,.16]],slot:[[.99,.72,.42],[2.3,1.12,.38]],pier:[[.40,.46,.66],[.07,.12,.24]],
  steel:[[.42,.52,.84],[.06,.10,.26]],slab:[[.24,.26,.56],[.04,.05,.18]],screen:[[.42,.76,1],[.7,1.7,2.6]],beacon:[[1,.34,.26],[6,.9,.5]],strip:[[.62,.88,1],[.9,1.45,2.0]]
}
const NAME=Object.fromEntries(Object.entries(P).map(([k,id])=>[id,k])),lum=c=>c[0]*.3+c[1]*.59+c[2]*.11
// A paint with no line of its own (the far town, and what others add later) is asked for its colour and made clear in the same way.
export function clear([r,g,b,,x=0,y=0,z=0]){const m=Math.max(r,g,b,.02),c=[r,g,b].map(v=>{const k=v/m;return .30+.66*k*k*(.55+.45*Math.min(1,m*2))}),l=lum([x,y,z]);return [c,l>.02?[x,y,z].map(v=>v*1.5):c.map(v=>v*v*.30)]}
export const made=new Map
export function tintOf(id,look){let v=made.get(id);if(!v){v=t[NAME[id]]??(look?.[id]?clear(look[id]):[[.62,.66,.86],[.12,.14,.3]]);if(look?.[id]||NAME[id])made.set(id,v)}return v}
export const lit=id=>lum(tintOf(id)[1])>.9
