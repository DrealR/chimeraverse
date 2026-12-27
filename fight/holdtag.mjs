// A quiet silver line beside the thing Hold it stopped, never pinned to the edge of the screen.
// Rule: clocks.mjs decides everything; this file only projects the stopped place onto the glass.
// Rule: if the stopped thing leaves the view, the line disappears instead of clinging to the border.
import {HOLD, OPEN} from './clocks.mjs'

const {min, max} = Math
const plain = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)

const CSS = `.holdtag{position:absolute;left:0;top:0;z-index:2;pointer-events:none;color:#eef5ff;font:500 14px/1.2 system-ui,sans-serif;text-shadow:0 1px 4px #000e,0 0 12px #000b;padding:5px 10px;border-radius:7px;background:#090d16b8;border:1px solid #b7d2f852;box-shadow:0 2px 10px #0006;white-space:nowrap;opacity:0;transition:opacity .14s}
.holdtag.calm{transition:none}
.holdtag::before{content:'';position:absolute;top:50%;width:14px;height:1px;background:#cbe0ff99}
.holdtag.right::before{left:-15px}
.holdtag.left::before{right:-15px}
.holdtag b{display:block;font:600 13px/1.15 system-ui,sans-serif;letter-spacing:.02em;color:#e4f0ff}
.holdtag small{display:block;font:400 12px/1.25 system-ui,sans-serif;color:#d6e6ffde;margin-top:1px}
.holdtag u{display:block;width:100%;min-width:96px;height:3px;margin-top:4px;border-radius:2px;background:#ffffff24;overflow:hidden}
.holdtag i{display:block;height:100%;transform-origin:0 50%;background:#c9e0ff}
.outside .holdtag,body.stilled .holdtag,body.two .holdtag{display:none}`

// Pure screen placement beside a projected point. Returns null when behind the camera or outside the frame.
export function besideSpot(pt, {wide = 1280, tall = 800, offset = 26, pad = 22, tagW = 204, tagH = 48} = {}) {
  if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return null
  if (!(wide > pad * 2 && tall > pad * 2)) return null
  if (pt.x < pad || pt.x > wide - pad || pt.y < pad || pt.y > tall - pad) return null
  const fitsRight = pt.x + offset + tagW <= wide - pad
  const fitsLeft = pt.x - offset - tagW >= pad
  const side = fitsRight || !fitsLeft ? 'right' : 'left'
  const rawX = side === 'right' ? pt.x + offset : pt.x - offset
  const x = side === 'right'
    ? min(wide - pad - tagW, max(pad, rawX))
    : max(pad + tagW, min(wide - pad, rawX))
  const y = max(pad + tagH / 2, min(tall - pad - tagH / 2, pt.y))
  return {x, y, side}
}

// Pure text + progress bar for an active Hold it place owned by `me`.
export function holdLine(place, {mine = false, me = -1, charge = 0, full = 1} = {}) {
  if (!mine || !place || place.kind !== 'hold' || place.stage !== OPEN || !(place.open > 0.05)) return null
  if (place.by !== me) return null
  if (place.of >= 0) {
    return {
      title: 'Stopped',
      sub: '0.5 s max',
      share: max(0, min(1, 1 - place.t / HOLD.some)),
      sustained: false,
    }
  }
  const holding = !!(place.sustained || (place.keeping && place.t > 0.22))
  if (holding) {
    return {
      title: 'Held',
      sub: 'Paying light · let go to release',
      share: full > 0 ? max(0, min(1, charge / full)) : 0,
      sustained: true,
    }
  }
  return {
    title: 'Stopped',
    sub: 'Hold to keep · press again to release',
    share: max(0, min(1, 1 - place.t / HOLD.lasts)),
    sustained: false,
  }
}

export function makeHoldTag({document: doc = globalThis.document, calm = false} = {}) {
  let el = null, bar = null, open = false, wasText = '', wasLit = '', wasSide = '', visible = false

  function build() {
    if (el || !doc?.createElement) return el
    const stage = doc.getElementById?.('stage')
    if (!stage) return null
    const style = doc.createElement('style')
    style.textContent = CSS
    doc.head?.append?.(style)
    el = doc.createElement('div')
    el.className = calm ? 'holdtag calm right' : 'holdtag right'
    el.setAttribute?.('aria-hidden', 'true')
    stage.append?.(el)
    return el
  }

  function hide() {
    visible = false
    if (el && el.style.opacity !== 0) el.style.opacity = 0
  }

  return {
    get showing() { return visible },
    // Suppresses the edge-of-screen caption when the beside-target line is live and in view.
    tells(e, me, {mine = true, free, see = null, size = null} = {}) {
      const live = free === undefined ? open : !!free
      if (!live || !mine || !e || e.type !== 'hold' || e.part !== 'open') return false
      if (e.by !== me || e.what === 'body') return false
      if (typeof see === 'function' && e.at) {
        return besideSpot(see(e.at), size ?? undefined) !== null
      }
      return !!el || !!doc?.getElementById?.('stage')
    },
    paint({s, me = -1, mine = false, free = false, see = () => null, at = () => null, full = 1, size = null} = {}) {
      open = !!free
      const places = s?.tempo?.places
      const p = open && Array.isArray(places)
        ? places.find(q => q.kind === 'hold' && q.stage === OPEN && q.open > 0.05 && q.by === me)
        : null
      if (!p) { hide(); return 0 }
      const f = s?.f?.[me]
      const info = holdLine(p, {mine, me, charge: f?.charge ?? 0, full})
      if (!info) { hide(); return 0 }
      const worldAt = p.of >= 0 ? (at(p.of) ?? p.at) : p.at
      const spot = besideSpot(see(worldAt), size ?? undefined)
      if (!spot) { hide(); return 0 }
      if (!build()) { hide(); return 0 }
      const key = `${info.title}|${info.sub}`
      if (wasText !== key) {
        wasText = key
        el.innerHTML = `<b>${plain(info.title)}</b><small>${plain(info.sub)}</small><u><i></i></u>`
        bar = el.querySelector?.('i') ?? null
        wasLit = ''
      }
      if (bar) {
        const lit = info.share.toFixed(3)
        if (lit !== wasLit) { wasLit = lit; bar.style.transform = `scaleX(${lit})` }
      }
      if (wasSide !== spot.side) {
        wasSide = spot.side
        el.className = calm ? `holdtag calm ${spot.side}` : `holdtag ${spot.side}`
      }
      el.style.transform = `translate(${spot.x.toFixed(1)}px,${spot.y.toFixed(1)}px) translate(${spot.side === 'left' ? '-100%' : '0%'},-50%)`
      el.style.opacity = 1
      visible = true
      return 1
    },
    clear() { open = false; hide() },
  }
}
