const freeze = o => {
  if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o) }
  return o
}
const clamp = (v, lo, hi, fb) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fb
const valid = c => !!(c && typeof c === 'object' && Object.hasOwn(KINDS, c.kind))
const posNum = x => typeof x === 'number' && Number.isFinite(x) && x > 0

const DEEDS = { kind: 0.08, played: 0.07, fed: 0.08, hurt: -0.35 }
const NEEDS = { play: 0.15, fight: 0.4, ride: 0.55 }
const BAD_WHO = new Set(['', '__proto__', 'constructor', 'prototype'])
const HOMES = { air: 'through the air', land: 'across the land', sea: 'over the water', under: 'under the earth', dark: 'through the dark' }
const NAMES = {
  dragon: 'The dragon', troll: 'The troll', gremlin: 'The gremlin', fearling: 'The fearling',
  centaur: 'The centaur', fairy: 'The fairy', elf: 'The elf', dwarf: 'The dwarf',
  ogre: 'The ogre', werewolf: 'The werewolf', witch: 'The witch', wizardfolk: 'The wizard',
  threeheads: 'The three-headed dog', mermaid: 'The mermaid', kraken: 'The kraken',
  lakemonster: 'The lake monster', bigfoot: 'Bigfoot', unicorn: 'The unicorn',
}

// All eighteen creature kinds with their home, mass in kilograms, and job.
export const KINDS = freeze({
  dragon: { home: 'air', mass: 3500, role: 'carries heat so gliders climb' },
  troll: { home: 'land', mass: 900, role: 'holds up bridges' },
  gremlin: { home: 'under', mass: 12, role: 'takes machines apart and rebuilds them' },
  fearling: { home: 'dark', mass: 180, role: 'eats fear where a fight was', feeds: 'fear', fears: 'laughter' },
  centaur: { home: 'land', mass: 550, role: 'keeps the paths and starts the races' },
  fairy: { home: 'air', mass: 0.025, role: 'notices a kind act nobody else saw' },
  elf: { home: 'land', mass: 60, role: 'grows things back after a fight' },
  dwarf: { home: 'under', mass: 85, role: 'reshapes broken blades' },
  ogre: { home: 'land', mass: 420, role: 'carries rubble back to where the house was' },
  werewolf: { home: 'land', mass: 110, role: 'watches over people at night', moon: true },
  witch: { home: 'land', mass: 65, role: 'stirs two natures into a third' },
  wizardfolk: { home: 'air', mass: 62, role: 'teaches one word a day' },
  threeheads: { home: 'under', mass: 160, role: 'guards one door' },
  mermaid: { home: 'sea', mass: 75, role: 'hears everything said over water' },
  kraken: { home: 'sea', mass: 25000, role: 'holds up what sinks' },
  lakemonster: { home: 'sea', mass: 6000, role: 'keeps still water clear', fears: 'noise' },
  bigfoot: { home: 'land', mass: 280, role: 'finds lost people and leaves tracks' },
  unicorn: { home: 'land', mass: 480, role: 'cleans water with a touch' },
})

const env = a => ({
  night: clamp(a?.night, 0, 1, 0), fear: clamp(a?.fear, 0, 1, 0),
  laughter: clamp(a?.laughter, 0, 1, 0), calm: clamp(a?.calm, 0, 1, 1),
})

const rateUp = (k, a) => {
  let r = 1 / 600
  if (k.moon) r *= 1 - 0.6 * a.night
  if (k.feeds === 'fear') r *= 1 - 0.6 * a.fear
  return r
}

const pickWish = (k, a, asleep, tired, loud) => {
  if (asleep) return 'rest'
  if (k.fears === 'laughter' && a.laughter > 0.5) return 'rest'
  if (k.feeds === 'fear' && a.fear > 0.5) return 'job'
  if (loud) return 'look'
  return tired < 0.45 ? 'job' : tired < 0.72 ? 'play' : 'look'
}

const trustOf = (c, who) =>
  typeof who === 'string' && c.trust && Object.hasOwn(c.trust, who) ? clamp(c.trust[who], -1, 1, 0) : 0

const yesLine = (c, what) => {
  const name = NAMES[c.kind]
  if (c.kind === 'threeheads') return 'Two of the three heads agree, so the dog says yes.'
  if (what === 'ride') return `${name} trusts you and carries you ${HOMES[KINDS[c.kind].home]}.`
  if (what === 'play') return `${name} trusts you and joins in to play for a while.`
  return `${name} trusts you and agrees to spar with care.`
}

// Create a fresh creature of a known kind with twelve lights and an empty trust map.
export function born(kind, id) {
  if (typeof kind !== 'string' || !Object.hasOwn(KINDS, kind)) return null
  if (typeof id !== 'string' || !id) return null
  return { id, kind, light: 12, spilled: 0, asleep: false, tired: 0, trust: {}, wish: 'job' }
}

// Advance a creature by dt seconds under the local surroundings without changing the input.
export function live(c, around, dt) {
  if (!valid(c) || !posNum(dt)) return c
  const k = KINDS[c.kind], a = env(around)
  let light = clamp(c.light, 0, 12, 12), spilled = clamp(c.spilled, 0, 12, 0)
  let asleep = Boolean(c.asleep) || light === 0, tired = clamp(c.tired, 0, 1, 0)
  if (asleep) {
    tired *= Math.exp(-((1 / 300) * (k.moon ? 1 + a.night : 1)) * dt)
    if (spilled > 0) {
      const total = light + spilled, back = Math.min(spilled, 0.015 * dt)
      light = back === spilled ? total : light + back
      spilled = total - light
    }
    if (tired <= (k.moon && a.night > 0.5 ? 0.5 : 0.2) && light > 0 && spilled === 0) asleep = false
  } else {
    tired = 1 - (1 - tired) * Math.exp(-rateUp(k, a) * dt)
    if (tired >= 0.8) asleep = true
  }
  const loud = k.fears === 'noise' && a.calm < 0.4
  const next = { id: c.id, kind: c.kind, light, spilled, asleep, tired, trust: { ...c.trust }, wish: pickWish(k, a, asleep, tired, loud) }
  if (loud) next.loud = true
  return next
}

// Update how much a creature trusts a person after a kind, playful, feeding, or hurtful deed.
export function did(c, who, deed) {
  if (!valid(c) || typeof who !== 'string' || BAD_WHO.has(who)) return c
  if (typeof deed !== 'string' || !Object.hasOwn(DEEDS, deed)) return c
  return { ...c, trust: { ...c.trust, [who]: clamp(trustOf(c, who) + DEEDS[deed], -1, 1, 0) } }
}

// Ask a creature to ride, play, or fight and get a yes or no with one short plain sentence.
export function asks(c, who, what) {
  if (!valid(c)) return { yes: false, why: 'There is no creature here to answer you.' }
  const name = NAMES[c.kind]
  if (typeof what !== 'string' || !Object.hasOwn(NEEDS, what))
    return { yes: false, why: `${name} does not know how to do that with you.` }
  if (c.asleep || c.light <= 0) return { yes: false, why: `${name} is asleep right now and cannot ${what}.` }
  if (c.loud) return { yes: false, why: `${name} stays hidden because it is too loud here.` }
  if (c.tired >= 0.8 || c.wish === 'rest')
    return { yes: false, why: `${name} is too tired to ${what} right now.` }
  const t = trustOf(c, who)
  if (t < 0) return { yes: false, why: `${name} refuses to ${what} because you hurt it.` }
  if (t < NEEDS[what]) return { yes: false, why: `${name} does not know you well enough to ${what} yet.` }
  return { yes: true, why: yesLine(c, what) }
}

// Spill light from a creature onto the ground without ever dropping below zero, sleeping at zero.
export function hit(c, amount) {
  if (!valid(c) || !posNum(amount)) return c
  const cur = clamp(c.light, 0, 12, 12), total = cur + clamp(c.spilled, 0, 12, 0)
  const drop = Math.min(cur, amount), light = drop === cur ? 0 : cur - drop
  const asleep = Boolean(c.asleep) || light === 0
  return { ...c, light, spilled: total - light, asleep, trust: { ...c.trust }, wish: asleep ? 'rest' : c.wish }
}

// Pick up spilled light from the ground without taking more than is actually there.
export function pick(c, amount) {
  if (!valid(c) || !posNum(amount)) return { c, got: 0 }
  const cur = clamp(c.spilled, 0, 12, 0), got = Math.min(cur, amount)
  return { c: { ...c, spilled: got === cur ? 0 : cur - got, trust: { ...c.trust } }, got }
}

// Give light to a creature: the only way back for one that lost all of it. It holds twelve, the rest stays yours.
export function give(c, amount) {
  if (!valid(c) || !posNum(amount)) return { c, took: 0 }
  const light = clamp(c.light, 0, 12, 0), took = Math.min(amount, Math.max(0, 12 - light - clamp(c.spilled, 0, 12, 0)))
  return took ? { c: { ...c, light: light + took, trust: { ...c.trust } }, took } : { c, took }
}

// Measure from zero to one how much of a kind's job is being done by the awake creatures in a list.
export function job(list, kind) {
  if (!Array.isArray(list) || typeof kind !== 'string' || !Object.hasOwn(KINDS, kind)) return 0
  let sum = 0
  for (const c of list) {
    if (!valid(c) || c.kind !== kind || c.asleep || c.light <= 0) continue
    sum += (clamp(c.light, 0, 12, 0) / 12) * (1 - 0.5 * clamp(c.tired, 0, 1, 0))
  }
  return sum / (sum + 1)
}
