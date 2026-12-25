// What a push and a pull look like. The page's side: it reads what the fight wrote down (will.mjs) and never writes to it.
//  push   the open hand first, then the air in front of it bends the picture into a dome that runs out. Dust, rain and rubble ride on its edge,
//         windows spray one after the other as it passes, and it is the dome that folds the other one.
//  pull   not the same film backwards. Threads stretch toward the hand, what is light leaves first and what is heavy late, the hand closes,
//         the other one comes by the chest, and it ends with a jolt.
//  still  the other one stands still in the picture until the dome is there, .2 s at the most. The fight does not wait: the body catches up.
// Rule: one shape for the front and one for the thread (pushOf, pullOf). Mass: the dust, the stones and the lip, chosen for the eye.
const {min, max, hypot, exp, sin, cos, abs, floor, round, sqrt, PI} = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v))
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t)
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a); return l > 1e-9 ? a.map(v => v / l) : [0, 0, 1] }
const sides = d => { const e = unit(cross(d, abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])); return [e, cross(d, e)] }

// ------------------------------------------------------------- the laws of the picture
export const WIND = .09, LONGEST = .2, STEP = 1 / 120 // s: the hand goes out before anything leaves it
// The front of a push over D metres. It is with them in at most .11 s, and then it is slow enough to follow.
export function pushOf(D) {
  const run = clamp(D / 420, .045, LONGEST - WIND), still = WIND + run, on = clamp(D / run, 70, 150)
  return {still, end: still + .85, at: t => t <= WIND ? 0 : t < still ? D * (t - WIND) / run : D + on * (1 - exp(-2.4 * (t - still))) / 2.4, lip: R => .5 + min(.5 * R, 7 + .12 * R)}
}
// A thread of a pull. heavy: 0 is dust, 1 is a stone. It gives when it leaves and where it is on the way, 0 there and 1 in the hand.
export function pullOf(D) {
  const far = min(.16, D / 520)
  return {still: LONGEST, shut: .15, end: 1.0, leave: heavy => .02 + .36 * Math.pow(heavy,1.4), way(heavy, t) { const q = (t - this.leave(heavy)) / (.15 + far + .24 * heavy); return q <= 0 ? 0 : Math.pow(min(1, q),2.3) }}
}
export const stillOf = (mode, D, calm) => calm ? 0 : mode === 'push' ? pushOf(D).still : LONGEST

// ------------------------------------------------------------- the picture bent
const head = '#version 300 es\nprecision highp float;precision highp int;\n'
const VS = head + `uniform mat4 uVP;uniform vec3 uOff,uAt,uDir;uniform vec4 uGo;uniform int uKind;uniform ivec2 uMesh;uniform float uT;out vec3 vP,vN;out vec2 vS;
vec3 E,F;
vec3 dome(float a,float b){float r=uGo.y*(1.+.018*sin(a*3.+uGo.w)+.012*sin(a*13.-uGo.w*2.+uT*30.))*b;return uDir*(uGo.x-uGo.z*b*b)+(E*cos(a)+F*sin(a))*r;}
vec3 throat(float a,float b){float r=mix(.10,uGo.y,pow(b,1.6))*(1.+.09*sin(a*3.+b*11.+uT*17.));float tw=a+b*1.6-uT*2.4;return uDir*(uGo.x*b)+(E*cos(tw)+F*sin(tw))*r;}
vec3 at(float a,float b){return uKind==0?dome(a,b):throat(a,b);}
void main(){E=normalize(cross(uDir,abs(uDir.y)<.9?vec3(0,1,0):vec3(1,0,0)));F=cross(uDir,E);
 int c=gl_VertexID/6,k=gl_VertexID%6;ivec2 g=ivec2(c%uMesh.x,c/uMesh.x)+ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);vec2 m=1./vec2(uMesh);float a=float(g.x)*m.x*6.2831853,b=float(g.y)*m.y,s=b>.5?-1.:1.;
 vec3 p=at(a,b),x=at(a+m.x*3.,max(b,.01))-at(a,max(b,.01)),y=(at(a,b+s*m.y*.6)-p)*s,n=cross(x,y);float l=length(n);vN=l>1e-7?n/l:uDir;vS=vec2(a,b);vP=p+uAt+uOff;gl_Position=uVP*vec4(vP,1.);}`
const FS = head + `in vec3 vP,vN;in vec2 vS;out vec4 oC;uniform sampler2D uSeen,uNoise;uniform vec2 uRes;uniform vec3 uR,uU,uSunCol,uZen,uTone;uniform vec4 uGo;uniform int uKind;uniform float uT,uShow,uFoc;
void main(){float far=length(vP),b=vS.y,turn=vS.x/6.2831853;vec3 v=vP/far,n=normalize(vN);if(dot(n,v)>0.)n=-n;vec2 px=gl_FragCoord.xy/uRes,g=vec2(dFdx(b),dFdy(b)),m=vec2(dot(n,uR),dot(n,uU));float l=length(g);g=l>1e-7?g/l:vec2(0.);
 float near=smoothstep(.5,2.6,far),skim=pow(1.-abs(dot(n,v)),1.6),amp=clamp((uKind==0?.17:.30)*uGo.y/far*uFoc,.006,.10);vec3 day=uSunCol*.30+uZen*1.05;vec2 wide=vec2(uRes.y/uRes.x,1.);
 float w,a,lit,mist;
 if(uKind==0){ // pressed air: bright on the lip, dark behind it, and small rings after that
  float c=texture(uNoise,vec2(turn*5.+uGo.w,b*.9-uT*.8)).r*.55+texture(uNoise,vec2(turn*14.,b*2.3-uT*1.7)).g*.45,lip=exp(-pow((b-.87)/.075,2.)),low=exp(-pow((b-.67)/.12,2.)),edge,rip=sin(b*46.-uT*44.)*.26*smoothstep(.12,.5,b)*(1.-lip);
  edge=exp(-pow((b-.945+.02*(c-.5))/.016,2.));w=lip-.80*low+rip*1.3;lit=1.+.46*lip-.46*low+.16*rip;mist=lip*smoothstep(.46,.80,c)*.40+.12*low*c+edge*.70;a=(1.-smoothstep(.96,1.,b+.03*(c-.5)))*clamp(lip*1.3+low*.95+skim*.8+abs(rip)*2.4,0.,1.);
 }else{ // air drawn thin: a throat that turns, with rings that run to the hand
  float c=texture(uNoise,vec2(turn*7.+uGo.w,b*uGo.x*.028+uT*2.1)).r*.55+texture(uNoise,vec2(turn*19.,b*uGo.x*.05+uT*3.6)).g*.45,ends=smoothstep(0.,.05,b)*(1.-smoothstep(.70,1.,b));
  float ring=sin(b*uGo.x*.55+uT*40.);w=ring*.7-skim*.6;lit=1.-.30*ends+.14*ring;mist=smoothstep(.50,.72,c)*.60;a=ends*clamp(.34+skim*.75+mist*1.5+.12*ring,0.,1.);
 }
 vec2 off=-(g*w+m*skim*.55)*amp*wide;vec3 s=vec3(texture(uSeen,clamp(px+off*.91,.002,.998)).r,texture(uSeen,clamp(px+off,.002,.998)).g,texture(uSeen,clamp(px+off*1.09,.002,.998)).b)*lit;
 s=mix(s,day,mist)+uTone*dot(day,vec3(.3))*(uKind==0?.16*max(0.,w):.10*mist);a*=uShow*near;if(a<.004)discard;oC=vec4(s*a,a);}`
const MESH = [72, 22]
function makeAir(gl) {
  const p = gl.createProgram(), none = gl.createVertexArray(); let u = null, dead = false
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h) } gl.linkProgram(p)
  // Asked about at the first use, so that the page is not held at the door. If it failed, the game goes on without the dome and says so once.
  const ready = () => { if (u) return true; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { dead = true; console.error('No bent air here:', gl.getProgramInfoLog(p), gl.getAttachedShaders?.(p)?.map(s => gl.getShaderInfoLog(s)).join('\n')); return false } u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name) } return true }
  return {get dead() { return dead }, draw(b, list) {
    if (dead || !list.length || !ready()) return
    gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, b.into); gl.viewport(0, 0, b.W, b.H); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)
    gl.uniformMatrix4fv(u.uVP, false, b.VP); gl.uniform3fv(u.uOff, b.off); gl.uniform3fv(u.uR, b.r); gl.uniform3fv(u.uU, b.u); gl.uniform3fv(u.uSunCol, b.sky.uSunCol); gl.uniform3fv(u.uZen, b.sky.uZen); gl.uniform1f(u.uFoc, b.foc); gl.uniform2f(u.uRes, b.W, b.H); gl.uniform2i(u.uMesh, ...MESH)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.seen); gl.uniform1i(u.uSeen, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, b.noise); gl.uniform1i(u.uNoise, 0); gl.bindVertexArray(none)
    for (const s of list) { gl.uniform1i(u.uKind, s.kind); gl.uniform3fv(u.uAt, s.at); gl.uniform3fv(u.uDir, s.dir); gl.uniform4f(u.uGo, ...s.go); gl.uniform1f(u.uT, s.t); gl.uniform1f(u.uShow, s.show); gl.uniform3fv(u.uTone, s.tone); gl.drawArrays(gl.TRIANGLES, 0, MESH[0] * MESH[1] * 6) }
    gl.bindVertexArray(null)
  }}
}

// ------------------------------------------------------------- the page's side
// at(i): where body i was before this step, the very array the page keeps. palm(i): the open hand as drawn. id(p): the block at a place, 0 for air. wet(p): open water there.
export function makeShow({calm = false, phone = false, before = () => [], palm = () => null, reach = () => {}, tint = () => [1, 1, 1], id = () => 0, wet = () => false, rain = () => 0, r = () => .5, spark = () => {}, puff = () => {}, ring = () => {}, flash = () => {}, feel = () => {}, sound = () => {}, dust = []} = {}) {
  const few = phone ? .5 : 1, luck = new Float32Array(512); let seed = 5; for (let i = 0; i < 512; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; luck[i] = seed / 4294967296 }
  const blows = [], held = new Map(), worn = new Map(), was = [], last = new Map(), told = new WeakSet(), shapes = [], airs = new WeakMap()
  let turn = 0, cubes = 0
  const L = i => luck[((i | 0) % 512 + 512) % 512]
  // The ground under a place, at most `deep` metres down: how high it is and what it is made of.
  function under(p, deep = 22) { for (let y = p[1]; y > p[1] - deep && y > -1; y -= .8) { const q = [p[0], y, p[2]], b = id(q); if (b) return {y: y + .5, mat: b & 7, id: b, wet: false}; if (y <= .4) return {y: .15, mat: 6, id: 0, wet: wet([p[0], -.5, p[2]])} } return null }
  const tone = g => g?.wet ? [.86, .95, 1.02] : dust[g?.mat ?? 6] ?? [.72, .64, .54]
  // Panes in the way of the front, nearest first: where they stand and how far out.
  function panes(from, dir) {
    const [e, f] = sides(dir), out = []
    for (let i = 0; i < (phone ? 22 : 44); i++) { const a = i * 2.39996, w = .16 + .62 * sqrt((i + .5) / 44), d = unit(add(add(dir, e, cos(a) * w), f, sin(a) * w * .6)); for (let q = 3; q < 95; q += .9) { const p = add(from, d, q), b = id(p); if (!b) continue; if ((b & 7) === 1) out.push({at: add(from, d, q - .9), d: q, way: d}); break } }
    return out.sort((a, b) => a.d - b.d)
  }
  function begin(e, s) {
    if (told.has(e)) return; told.add(e)
    const mode = e.type === 'will-push' ? 'push' : 'pull', f = s.f[e.by], o = e.to >= 0 ? s.f[e.to] : null; if (!f) return
    const key = e.by * 2 + (mode === 'push' ? 1 : 0), again = s.time - (last.get(key) ?? -9) < .62; last.set(key, s.time) // held on, it goes on more softly
    const a = [...(before()[e.by] ?? f.x)], b = o ? [...(before()[e.to] ?? o.x)] : [...e.at], D = max(2, hypot(...sub(b, a))), dv = o ? hypot(...sub(o.v, was[e.to] ?? o.v)) : 40
    const q = {mode, by: e.by, to: o ? e.to : -1, k: again ? .30 : clamp(dv / 62, .45, 1), again, quiet: !!e.quiet, t: 0, D, a, b, from: null, dir: unit(sub(b, a)), seed: (turn = (turn + .37) % 1), n: 0, landed: false, met: false, panes: [], energy: e.energy ?? 0, law: mode === 'push' ? pushOf(D) : pullOf(D), bits: null}
    while (blows.length >= (phone ? 3 : 5)) blows.shift(); blows.push(q); if (again) return
    q.still = stillOf(mode, D, calm)
    if (o) { const fold = o.down > .2; if (q.still) held.set(o.i, {by: q, at: b, off: null, age: 0, still: true}); if (fold && !calm) worn.set(o.i, {v: was[o.i] ?? [...o.v], q, fold: mode === 'push' ? .42 : .55}) }
    sound('wind', a, q)
  }
  // Two hands do the talking: out toward them, and for a pull, shut and back to the ribs.
  function hand(q) { const x = q.a_ ?? q.a, to = q.b_ ?? q.b, d = unit(sub(to, x)); if (q.mode === 'push') { if (q.t < .5) reach(q.by, add(x, d, 9), .06) } else if (q.t < q.law.shut || q.again) reach(q.by, add(x, d, 9), .06); else if (q.t < .55) reach(q.by, add(add(x, d, .35), [0, -.25, 0]), .06) }
  function land(q, s) {
    const o = s.f[q.to], at = o ? held.get(q.to)?.at ?? o.x : add(q.a, q.dir, q.D), k = q.k, mine = tint(q.by)
    if (q.mode === 'push') {
      if (o) { ring(at, q.dir, calm ? 6 : round(14 * few), .9 * k); if (!calm && !q.quiet) flash(add(at, q.dir, -1.2), 300 * k * clamp(q.D / 26, .3, 1), mine.map(v => .5 + v * .8), .20)
        for (let i = 0; i < (calm ? 8 : 30) * few; i++) { const w = [r() - .5, r() - .5, r() - .5]; spark(add(at, w, 1.6), add(q.dir.map(v => v * (50 + 80 * r()) * k), w, 46), .25 + .3 * r(), .055, (i % 3 ? [1, 1.05, 1.15] : mine).map(v => v * 1.9), 1.1, 5) } }
      if (!calm) feel(.62 * k, 1.05 * k); sound('hit', at, q)
    } else { if (o) for (let i = 0; i < (calm ? 4 : 10) * few; i++) puff(add(at, [r() - .5, r() - .5, r() - .5], 2.4), q.dir.map(v => -v * (14 + 16 * r())), .7, 4, .5, [.9, .93, .98], .22); if (!calm) feel(.12 * k, .42 * k); sound('tug', at, q) }
  }
  // Drawn close enough to take hold of: both stop for an instant.
  function meet(q, s) {
    q.met = true; const f = s.f[q.by], o = s.f[q.to], at = mix(f.x, o.x, .5); if (!calm) { for (const g of [f, o]) held.set(g.i, {by: q, at: [...g.x], off: null, age: 0, still: true, left: .08}); feel(.55, .95); if (!q.quiet) flash(at, 90, tint(q.by).map(v => .5 + v * .7), .18) }
    ring(at, q.dir, calm ? 5 : round(12 * few), .7); for (let i = 0; i < (calm ? 6 : 22) * few; i++) spark(at, [(r() - .5) * 70, (r() - .5) * 70, (r() - .5) * 70], .2 + .22 * r(), .05, (i % 2 ? [1.8, 1.9, 2.1] : tint(q.by).map(v => v * 2)), 1.2, 12); sound('jolt', at, q)
  }
  function put(from, x) { if (!held.size) return x; const all = before(); for (const [i, q] of held) if (all[i] === from) { if (q.still) return [...q.at]; q.off ??= sub(q.at, x); return add(x, q.off, exp(-q.age * 12)) } return x }
  const show = {
    blows, held, shapes, get still() { let n = 0; for (const q of held.values()) n += q.still ? 1 : 0; return n }, get cubes() { return cubes },
    // Was this for me? The older, smaller light (will.light.mjs) keeps the rest.
    hear(e, s) { if (e?.type !== 'will-push' && e?.type !== 'will-pull') return false; begin(e, s); return true },
    // After each step of the law, before the bodies take their pose: the same fight, but whoever stands still in the picture has not been hit yet.
    wear(s) {
      for (const e of s.events) if (e.type === 'will-push' || e.type === 'will-pull') begin(e, s)
      for (const q of blows) hand(q)
      let list = null
      for (const [i, w] of worn) {
        const f = s.f[i]; if (!f || f.out || f.act || f.guard >= 0 || f.step || f.downed || !blows.includes(w.q) && !(w.fold > 0)) { worn.delete(i); continue }
        list ??= [...s.f]; if (held.get(i)?.still) list[i] = Object.create(f, {down: {value: 0}, v: {value: w.v}}); else { w.fold -= STEP * (s.pace ?? 1); if (w.fold <= 0) { worn.delete(i); continue } list[i] = Object.create(f, {down: {value: max(f.down, .14 + w.fold)}}) }
      }
      s.f.forEach((f, i) => { if (!worn.has(i)) was[i] = [...f.v] })
      return list ? Object.create(s, {f: {value: list}}) : s
    },
    // Once a picture, before anything asks where a body is.
    tick(dt, s, pace = 1) {
      for (const [i, q] of held) { if (q.left !== undefined && q.still && (q.left -= dt) <= 0) q.still = false; if (q.still) { if (!s.f[i] || !blows.includes(q.by) || hypot(...sub(s.f[i].x, q.at)) > 70) held.delete(i) } else if ((q.age += dt) > .55) held.delete(i) }
      for (let i = blows.length - 1; i >= 0; i--) {
        const q = blows[i], f = s.f[q.by], o = s.f[q.to]; if (!f) { blows.splice(i, 1); continue }
        q.t += q.landed ? dt * max(.12, pace) : dt; q.a_ = f.x; q.b_ = held.get(q.to)?.still ? held.get(q.to).at : o?.x ?? add(f.x, q.dir, q.D)
        if (!q.from && (q.mode === 'pull' || q.t >= WIND)) { q.from = palm(q.by) ?? add(q.a_, q.dir, 1); q.dir = unit(sub(q.b_, q.from)); if (q.mode === 'push') { if (!q.again) { q.panes = panes(q.from, q.dir); sound('leave', q.from, q); const g = under(f.x, 5); if (g) for (let j = 0; j < 6 * few; j++) puff([f.x[0] + (r() - .5) * 2, g.y, f.x[2] + (r() - .5) * 2], add([(r() - .5) * 7, 1.5, (r() - .5) * 7], q.dir, 9), .6, 4, .9, tone(g), .4) } } }
        if (!q.landed && q.t >= (q.still || (q.mode === 'push' ? q.law.still : .05))) { q.landed = true; const h = held.get(q.to); if (h?.by === q) h.still = false; if (!q.again) land(q, s) }
        if (q.mode === 'pull' && q.landed && !q.met && !q.again && o && q.t > .26) { const d = hypot(...sub(o.x, f.x)), near = d < 7.5 || q.near_ !== undefined && q.near_ < 14 && d > q.near_; q.near_ = d; if (near) meet(q, s) }
        if (q.mode === 'push' && q.from && !q.again) { const R = q.law.at(q.t)
          while (q.panes.length && q.panes[0].d < R) { const p = q.panes.shift(); for (let j = 0; j < (calm ? 3 : 13) * few; j++) spark(add(p.at, [r() - .5, r() - .5, r() - .5], 2.2), [q.dir[0] * 16 + (r() - .5) * 20 - p.way[0] * 10 * r(), 5 + 12 * r(), q.dir[2] * 16 + (r() - .5) * 20 - p.way[2] * 10 * r()], .5 + .6 * r(), .085, [1.7, 2.0, 2.15], .5, 24); (q.glints ??= []).push({at: p.at, t: q.t}); q.glass = (q.glass ?? 0) + 1 }
          for (; q.n < min(26 * few, R / 3.2); q.n++) { const c = add(q.from, q.dir, 2 + q.n * 3.2 / few), g = under(c, 16); if (g) puff([c[0] + (r() - .5) * 5, g.y + .3, c[2] + (r() - .5) * 5], add(q.dir.map(v => v * 20), [0, 3 + 3 * r(), 0]), 1.0, 7, 1.0 + .5 * r(), tone(g), g.wet ? .30 : .42) } }
        if (q.landed && !q.again && o && q.t < q.still + .5 && held.get(q.to)?.still !== true) { const x = hypot(...sub(o.x, q.mark ?? q.b)) > 90 ? null : put(before()[q.to], o.x), a = q.mark ?? q.b; if (x) { const l = hypot(...sub(x, a)); if (l > 2.4) { q.mark = [...x]; const m = min(4, round(l / 2.6)); for (let j = 0; j < m; j++) puff(add(mix(a, x, (j + .5) / m), [r() - .5, r() - .5, r() - .5], .9), sub(x, a).map(v => v * 1.1 / max(.4, l)), .75 + .35 * r(), 2.6, .55, [.92, .95, 1], (calm ? .2 : .46) * q.k) } } }
        if (q.t > (q.mode === 'pull' && !q.met && q.landed && !q.again ? 1.5 : q.law.end)) blows.splice(i, 1)
      }
    },
    // `from` is the array the page keeps for where a body was, x where it would be drawn. While it stands still it is where it was. After that it catches up.
    put,
    draw(view, pen, {time = 0} = {}) {
      shapes.length = 0; cubes = 0; const wetness = clamp(rain() / 6), quietly = calm ? .45 : 1
      for (const q of blows) { if (!q.from) { const h = palm(q.by); if (h) { const g = q.t / WIND; for (let i = 0; i < 9 * few; i++) { const a = i * .698 + q.seed * 6, w = .25 + 1.1 * (1 - g), [e, f] = sides(q.dir), p = add(add(add(h, e, cos(a) * w), f, sin(a) * w), q.dir, .3 + .3 * g); pen.glow(p, add(p, sub(h, p), .5), .03, 7, ...[1.1, 1.2, 1.35].map(c => c * g * q.k)) } shapes.push({kind: 0, at: h, dir: q.dir, go: [.5 + .7 * g, .5 + 1.3 * g, .6, q.seed * 9], t: q.t, show: clamp(g * 2) * quietly, tone: tint(q.by)}) } continue }
        (q.mode === 'push' ? pushed : pulled)(q, pen, wetness, quietly, time) }
      const list = shapes, both = view.old ?? view; both.air = list.length ? b => { let a = airs.get(b.gl); if (!a) airs.set(b.gl, a = makeAir(b.gl)); a.draw(b, list) } : null
    },
  }
  function pushed(q, pen, wetness, quietly, time) {
    const R = q.law.at(q.t), rr = q.law.lip(R), sag = rr * .72, after = clamp((q.t - q.law.still) / (q.law.end - q.law.still)), k = Math.pow((1 - after),1.3) * (q.again ? .4 : 1) * (.55 + .45 * q.k), [e, f] = sides(q.dir), mine = tint(q.by)
    if (k < .02) return
    shapes.push({kind: 0, at: q.from, dir: q.dir, go: [R + .4, rr, sag, q.seed * 9], t: q.t, show: clamp(k * 1.25) * quietly, tone: mine})
    const on = (a, b, back = 0) => { const Q = max(0, R - back), w = q.law.lip(Q) * b; return add(add(add(q.from, q.dir, Q - q.law.lip(Q) * .72 * b * b), e, cos(a) * w), f, sin(a) * w) }
    // What rides on it: rain and dust drawn out along the way it came.
    const n = round((phone ? 16 : 40) * (1 + wetness) * (q.again ? .4 : 1) * (calm ? .4 : 1)), fast = q.t < q.law.still ? 1 : .55
    for (let i = 0; i < n; i++) { const a = L(i + q.seed * 97) * 2 * PI, b = .60 + .40 * L(i + 41), z = L(i + 83), long = (1.2 + 4.5 * z) * fast * (.4 + .6 * min(1, R / 12)), c = i % 5 === 0 ? mine.map(v => v * .9) : wetness > .1 && i % 2 ? [.75, .95, 1.15] : [.95, .95, .92]; pen.glow(on(a, b), on(a, b, long), (.018 + .03 * z) * (1 + rr * .06), 7, ...c.map(v => v * k * (.35 + .5 * z))) }
    // Where its edge touches the ground it drags a wall of dust along.
    const m = calm ? 10 : phone ? 12 : 30; for (let i = 0; i < m; i++) { const a = (i + .5 * L(i)) / m * 2 * PI, p = on(a, .97); if (p[1] > q.from[1] + .5) continue; const g = under([p[0], p[1] + 1.6, p[2]], 7); if (!g) continue; const h = .8 + rr * .19, at = [p[0], max(g.y, p[1]) + h * (.2 + .5 * L(i + 7)), p[2]]; pen.glow(at, add(at, add(q.dir, [0, .15, 0]), -h * 1.6), h * (.8 + .5 * L(i + 19)), 10 + .9 * L(i + 31), ...tone(g).map(v => v * (g.wet ? 1 : .8)), .62 * k * quietly) }
    for (const g of q.glints ?? []) { const w = 1 - (q.t - g.t) / .28; if (w > 0) pen.glow(g.at, g.at, .5 + 1.5 * w, 0, ...[.8, .95, 1.05].map(v => v * w * quietly)) } // each pane it passes catches the light once
    // Loose stones leave when it reaches them, and fly on alone.
    if (!q.again && !calm) { q.bits ??= Array.from({length: phone ? 5 : 14}, (_, i) => { const d = 3 + 34 * L(i + 3), w = (L(i + 13) - .5) * .8, c = add(add(q.from, q.dir, d), e, w * d), g = under(c, 14); return g?.id ? {d, at: [c[0], g.y, c[2]], id: g.id, w, s: .12 + .26 * Math.pow(L(i + 23),2), i} : null }).filter(Boolean); q.times ??= new Map()
      for (const b of q.bits) { if (R < b.d) continue; if (!q.times.has(b)) q.times.set(b, q.t); const t = q.t - q.times.get(b), run = (1 - exp(-1.4 * t)) / 1.4 * (30 + 24 * L(b.i)); stone(pen, [b.at[0] + (q.dir[0] + e[0] * b.w) * run, max(b.at[1], b.at[1] + (7 + 8 * L(b.i + 5)) * t - 11 * t * t), b.at[2] + (q.dir[2] + e[2] * b.w) * run], b, t * 9, 1 - Math.pow(after,4)) } }
  }
  function stone(pen, p, b, turn_, k) { const h = turn_ * .5 + b.i, s = sin(h), a = L(b.i + 61), c = L(b.i + 71), l = hypot(a, c, .5) || 1; pen.cube(...p, b.s * k, s * a / l, s * c / l, s * .5 / l, cos(h), b.id, 0, floor(90 + 90 * a)); cubes++ }
  function pulled(q, pen, wetness, quietly, time) {
    const h = palm(q.by) ?? q.from, end = q.b_, D = max(1.5, hypot(...sub(end, h))), dir = unit(sub(end, h)), [e, f] = sides(dir), gone = clamp((q.t - (q.law.end - .35)) / .35), k = (1 - gone) * (q.again ? .45 : 1) * (q.met ? .3 : 1), mine = tint(q.by); if (k < .02) return
    shapes.push({kind: 1, at: h, dir, go: [D, clamp(1.2 + D * .10, 1.6, 6.5) * (1 - .55 * clamp(q.t / .5)), 0, q.seed * 9], t: q.t, show: clamp(q.t / .07) * k * .9 * quietly, tone: mine})
    // Threads. Each starts near them, on the ground below or in the rain between, bends round the line and ends in the hand.
    q.bits ??= Array.from({length: round((phone ? 30 : 84) * (q.again ? .45 : 1) * (calm ? .4 : 1) * (1 + .5 * wetness))}, (_, i) => {
      const heavy = Math.pow(L(i + 3),1.7), out = .30 + .78 * L(i + 11), a = L(i + 29) * 2 * PI, w = (1.2 + 6.5 * L(i + 37)) * min(1, .3 + D / 30), c = add(add(add(h, dir, D * out), e, cos(a) * w), f, sin(a) * w), g = i % 2 ? under(c, 14) : null; return {i, heavy, at: g ? [c[0], g.y + .2, c[2]] : c, g, side: (L(i + 53) - .5) * 5} })
    for (const b of q.bits) { const u = q.law.way(b.heavy, q.t); if (u >= 1) continue; const sway = add(e.map(v => v * b.side), [0, 1.2 + abs(b.side) * .4, 0]), on = v => add(mix(b.at, h, v), sway, sin(PI * v) * .7); if (u <= 0) continue
      const p = on(u), tail = on(max(0, u - (.05 + .30 * u * (1 - b.heavy * .6)))), c = b.g ? tone(b.g) : b.i % 6 === 0 ? mine : wetness > .1 ? [.75, .95, 1.15] : [.9, .93, 1]
      if (b.g && b.i % 4 === 1) { const m = add(p, unit(sub(tail, p)), min(3.5, hypot(...sub(tail, p)))); pen.glow(p, m, .35 + .75 * (1 - u), 10 + .9 * L(b.i + 9), ...c.map(v => v * .85), .46 * k * (1 - u * .6)) }
      if (b.g?.id && b.heavy > .28 && !calm) stone(pen, p, {i: b.i, id: b.g.id, s: .10 + .34 * Math.pow(b.heavy,2)}, q.t * 7, 1); else pen.glow(p, tail, .034 + .05 * b.heavy, 7, ...c.map(v => v * k * (.7 + 1.1 * u))) }
    const g = clamp(q.t / .1) * (1 - clamp((q.t - .1) / .5)); if (g > 0) pen.glow(h, h, .5 + .5 * (1 - g), 0, ...mine.map(v => v * .5 * g * k)) // the hand itself
  }
  return show
}
