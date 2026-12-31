// Red-first verification for Brick 2 (glow-behind, keeper: Ra):
// 1. Legacy Harbor 59 aura covers > 50% of face/chest/hands and > 25% of the viewport at 5 m, wraps 2.6 m past a flying machine's nose,
//    and bleaches robot plates past white/bloom thresholds.
// 2. Fixed AURA_STYLE keeps face/chest/hands readable (midplane depth + front corridor carve), caps viewport coverage <= 25%
//    at 5 m / 15 m / 40 m for 1..4 fighters, streams flight flames strictly behind the tail, preserves robot hue & bloom headroom,
//    gives two adjacent auras distinct chromatic rim separation, and runs in both drawing programs (view.mjs + matter/weave.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {AURA_STYLE,LEGACY_STYLE,evaluateAuraStyle,SIZE} from './look.mjs'

test('red-first: legacy aura fails readability, 25% screen cap, and nose-to-tail flight clear while fixed AURA_STYLE passes all',()=>{
  const oldClose=evaluateAuraStyle({style:LEGACY_STYLE,dist:5,p:.9,k:0})
  const oldFly=evaluateAuraStyle({style:LEGACY_STYLE,dist:8,p:.9,k:1})
  assert.ok(oldClose.frontOpacity>.5,'legacy close gather hides > 50% of face/chest/hands')
  assert.ok(oldClose.cov>.25,'legacy close gather exceeds 25% viewport area')
  assert.ok(oldFly.noseOverlapMeters>2.0,'legacy flight aura wraps > 2 m past machine nose')
  assert.ok(oldClose.peakEmit>2.4,'legacy emission blows past highlight/bloom protection')

  for(const dist of [5,15,40]){
    for(const crowd of [1,4]){
      const fixed=evaluateAuraStyle({style:AURA_STYLE,dist,p:.9,k:0,crowd})
      assert.equal(fixed.frontOpacity,0,`at ${dist}m crowd=${crowd}, solid body reads in front of flame`)
      assert.ok(fixed.cov*crowd<=.25,`at ${dist}m crowd=${crowd}, combined screen share ${(fixed.cov*crowd).toFixed(3)} <= 0.25`)
      assert.ok(fixed.peakEmit<1.7,`at ${dist}m, peak emission ${fixed.peakEmit.toFixed(2)} stays below bloom wash & white-bleach cutoff`)
    }
  }
  const fixedFly=evaluateAuraStyle({style:AURA_STYLE,dist:8,p:.9,k:1})
  assert.equal(fixedFly.noseOverlapMeters,0,'flight flame streams behind the tail, never past the nose')
  assert.ok(SIZE<2.0,'base aura radius tightened so strength reads in speed and shape, not area')
})

test('robot stays its own colour without burning white, and two adjacent auras keep separate outer rims',()=>{
  const fixed=evaluateAuraStyle({style:AURA_STYLE,dist:6,p:.9,k:0,hue:[1.35,1.15,.22],robot:[.18,.52,.82],gain:1.4})
  assert.ok(fixed.shownRobot[2]>fixed.shownRobot[0]*1.5,`blue robot keeps blue dominant (${fixed.shownRobot.map(v=>v.toFixed(2))})`)
  assert.ok(fixed.edgeTrough<.8,'outer chromatic rim attenuates overlap so two nearby auras keep separate edges')
})

test('both drawing programs wire shield/aura with gain and stage lamp falls off cleanly',()=>{
  const viewSrc=readFileSync(new URL('../../view.mjs',import.meta.url),'utf8')
  const weaveSrc=readFileSync(new URL('../../../matter/weave.mjs',import.meta.url),'utf8')
  const stageSrc=readFileSync(new URL('../stage.mjs',import.meta.url),'utf8')
  const lookSrc=readFileSync(new URL('./look.mjs',import.meta.url),'utf8')
  assert.match(viewSrc,/view\.shield\(\{[^}]*\bgain\b/,'view.mjs passes gain into view.shield')
  assert.match(weaveSrc,/old\.shield\?\.\(\{[^}]*\bgain\b/,'matter/weave.mjs draws shield/aura in the second renderer too')
  assert.match(stageSrc,/pen\.lamp\(\[x\[0\],x\[1\]\+1\.1,x\[2\]\],38\*p,c\)/,'gathering lamp lifted and moderated for clean distance falloff')
  assert.match(lookSrc,/length\(vec3\(uVP\[0\]\.x,uVP\[1\]\.x,uVP\[2\]\.x\)\)/,'viewport coverage cap uses rotation-invariant VP row norms')
  assert.match(lookSrc,/gl_FragDepth=z\.w>0\.\?clamp\(z\.z\/z\.w\*\.5\+\.5,0\.,1\.\):0\./,'midplane depth keeps solid body crisp in front of flame with z.w>0 guard')
})
