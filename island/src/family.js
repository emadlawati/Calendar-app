// The others who live here: the little one, the cat, and the quiet spot under the tree.
// Nothing here is saved or sent. What they do follows the clock and where the two
// players are, so both phones show nearly the same thing.
import * as THREE from 'three'
import { makeCharacter, makePet, PAL } from './character.js'
import { G, add, group, bake } from './kit.js'

// Where the cat likes to be. y: up on something; from: where to stand to reach it.
export const SPOTS = [
  { x: 1.5, z: -2.9, ry: .5, mode: 'loaf' },
  { x: -2.6, z: -1.6, y: 1.33, ry: .35, mode: 'loaf', from: [-2.3, -.75] }, // on the mailbox
  { x: -1.5, z: 3.4, ry: .9, mode: 'sit' },
  { x: 2.7, z: -1.5, y: 1.72, ry: -.35, mode: 'sleep', from: [2.3, -.3] }, // on the quest board
  { x: 3.4, z: 7.6, ry: -.4, mode: 'sleep' },
  { x: 1.15, z: -6.3, y: 4.09, ry: .2, mode: 'loaf', from: [1.2, -3.1] }, // on the chimney
  { x: -7.8, z: 5.2, ry: 1.2, mode: 'sit' },
  { x: 6.2, z: 2.9, ry: .3, mode: 'sleep', zone: 'picnic', from: [5.4, 4.2] }, // on the cake blanket
  { x: -4.4, z: -3.2, y: .16, ry: .4, mode: 'sleep', zone: 'garden', from: [-4.2, -1.7] }, // in the tulips
  { x: -.6, z: 9.9, ry: 0, mode: 'sit' }, // watching the sea
  { place: 'home', x: 3.35, z: -1.06, y: .68, ry: 1.2, mode: 'sleep', from: [3, -.25] }, // at the foot of the bed
  { place: 'home', x: -3, z: -2.5, y: .74, ry: .5, mode: 'loaf', from: [-3.4, -1.5] }, // on the arm of the sofa
]
const GIFT_SPOT = { x: -1.55, z: 1.9, ry: .7, mode: 'sit' }
export const YAMI = { x: 7.5, z: 6.6, seat: [[6.35, 6.95], [8.65, 6.95]], small: [5.3, 7.35] } // a seat on each side, and a little one

export const ageOf = (born, now = new Date()) => {
  const b = new Date(born + 'T12:00'); let y = now.getFullYear() - b.getFullYear()
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) y--
  return Math.max(0, y)
}
export const sizeOf = age => Math.min(.86, .48 + Math.max(0, age - 1) * .035)

export function makeFamily(scene, world, labels) {
  const actor = (char, x, z) => {
    scene.add(char.root); char.root.visible = false
    const tag = document.createElement('div'); tag.className = 'tag kin'; tag.dir = 'auto'; labels.append(tag)
    return { char, tag, x, z, y: 0, yaw: 0, path: [], on: false, still: 0, size: 1, mode: 'idle' }
  }
  const kid = actor(makeCharacter(), .2, 1.6), cat = actor(makePet(), 1.5, -2.9), yami = actor(makePet(), YAMI.x, YAMI.z)
  kid.say = document.createElement('div'); kid.say.className = 'say'; kid.say.dir = 'auto'; labels.append(kid.say)
  cat.touched = cat.happy = kid.clap = kid.talk = 0; cat.spot = null

  const parcel = group(cat.char.root, [.34, .13, .42], .3) // dressing clears the cat, so this is put back each time
  add(parcel, G.box(.24, .2, .24, .04), '#ffd3e2'); add(parcel, G.box(.06, .21, .25, .01), '#f0608f'); add(parcel, G.box(.25, .21, .06, .01), '#f0608f')
  for (const s of [-1, 1]) add(parcel, G.ball(), '#f0608f', [s * .06, .13, 0], [.065, .035, .035], [0, 0, s * .5])

  // The quiet spot
  let glade = null
  const buildGlade = () => {
    glade = group(world.isle); const s = group(glade, [YAMI.x, 0, YAMI.z])
    add(s, G.cyl(.62, .66, .1, 28), '#c9b6f5', [0, .05, 0], [1, 1, .85]); add(s, G.cyl(.5, .56, .08, 28), '#e8dcfb', [0, .11, 0], [1, 1, .85])
    add(s, G.ball(), '#ded6e4', [-1.1, .1, -.62], [.3, .25, .2], [0, .35, 0]); add(s, G.heart(), '#ffffff', [-1.05, .14, -.425], .085, [-.15, .35, 0])
    for (const [x, z, c, k] of [[-1.5, -.5, '#ffffff', .8], [-1.4, -.78, '#d8c5fb', .7], [-.72, -.42, '#ffffff', .75], [.75, -.42, '#ffffff', .8], [1.05, -.5, '#d8c5fb', .75], [.95, -.75, '#ffffff', .7], [.4, -.66, '#d8c5fb', .7], [-.25, -.68, '#ffffff', .7]]) {
      add(s, G.cyl(.02, .025, .34, 6), '#79bf7a', [x, .16 * k, z], k)
      for (let i = 0; i < 5; i++) add(s, G.ball(), c, [x + Math.cos(i * 1.257) * .085 * k, .36 * k, z + Math.sin(i * 1.257) * .085 * k], [.07 * k, .05 * k, .07 * k])
      add(s, G.ball(), '#ffd95e', [x, .39 * k, z], .05 * k)
    }
    for (const [x, z] of [[-.68, .92], [.68, .92]]) { add(s, G.cyl(.09, .11, .06, 12), '#b58468', [x, .03, z]); add(s, G.cyl(.1, .13, .04, 12), '#b58468', [x, .3, z]) }
    bake(s)
    const lamp = new THREE.MeshBasicMaterial({ color: '#fff0c4' })
    for (const [x, z] of [[-.68, .92], [.68, .92]]) add(glade, G.cyl(.075, .085, .23, 12), lamp, [YAMI.x + x, .17, YAMI.z + z]).castShadow = false
    const sparks = [...Array(9)].map(() => { const m = add(glade, G.ball(), new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true }), [0, 0, 0], .03); m.castShadow = false; return m })
    world.anim.push(t => {
      lamp.color.set('#fff0c4').lerp(new THREE.Color('#ffc766'), world.night)
      sparks.forEach((m, i) => { const a = t * .12 + i * .7; m.visible = world.night > .35; m.material.opacity = .35 + .6 * Math.abs(Math.sin(t * .8 + i * 1.7)); m.position.set(YAMI.x + Math.cos(a * 1.3 + i) * (.9 + i % 3 * .35), .55 + (i % 4) * .28 + Math.sin(t * .6 + i) * .14, YAMI.z + Math.sin(a + i * 2) * .9) })
    })
    world.addSpot('memory', YAMI.x, YAMI.z, .72)
    world.seats.memory = { place: 'isle', at: YAMI.seat, face: [.4, -.2], y: 0, view: { x: YAMI.x - .75, z: YAMI.z + .5 }, kid: YAMI.small, kidFace: .75 }
  }

  const turn = (w, a, k) => { let d = (a - w.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; w.yaw += d * Math.min(1, k) }
  const step = (w, dt, speed) => {
    const r = world.advance(w, dt * speed); if (!r) return false
    turn(w, w.heading, dt * 10); return r === 'moving'
  }
  const near = (w, x, z) => Math.hypot(w.x - x, w.z - z)

  // Up on something with them: the free place, or snuggled in the middle once both are there
  let clock = 0
  const perch = lead => {
    if (kid.task) { const s = world.nooks[kid.task], [x, y, z, face, mode, pitch] = typeof s.at === 'function' ? s.at(kid.up ? kid.cosy : 0, clock) : s.at; return { from: s.from, x, y, z, face, mode: mode || s.mode, rock: s.rock, live: s.live, pitch } }
    const s = lead.sit && world.seats[lead.sit]; if (!s?.lap || s.place !== world.at) return null
    const from = s.from[1], free = s.mode === 'lie' ? -1 : [0, 1].find(n => !world.taken(lead.sit, n)) ?? -1
    return free < 0 ? { from, x: s.lap[0], y: s.lap[1], z: s.lap[2], face: s.lap[3], mode: s.mode || 'sit' } : { from: s.from[free], x: s.at[free][0], y: s.y + .17, z: s.at[free][1], face: s.face[free], mode: s.mode || 'sit' }
  }
  function kidStep(dt, t, lead, asleepTime) {
    clock = t
    if (world.at === 'play' && !kid.task && kid.still > 7 && !lead.sit && world.toys().length) { const all = world.toys(); send('toy:' + all[Math.floor(Date.now() / 45e3) % all.length]) } // off to play by herself
    const p = perch(lead), slide = (x, z) => { const k = Math.min(1, dt * (kid.up && p?.live && kid.cosy > .4 ? 40 : 6)); kid.x += (x - kid.x) * k; kid.z += (z - kid.z) * k }
    if (kid.task && kid.up) { if ((kid.left -= dt) < 0) kid.task = null }
    if (kid.up && (!p || kid.swap)) { // climb down first
      slide(...kid.down); kid.mode = 'walk'; kid.quick = false; kid.high = 0; kid.pitch = 0; if (near(kid, ...kid.down) < .12) kid.up = kid.swap = false; else return
    }
    if (p) {
      kid.clap = Math.max(0, kid.clap - dt); kid.talk = Math.max(0, kid.talk - dt); kid.wait = (kid.wait || 0) - dt; kid.still = 0
      if (kid.up) {
        slide(p.x, p.z); kid.high = p.y; turn(kid, p.face, dt * (p.live ? 10 : 6)); kid.pitch = p.pitch || 0; kid.quick = p.live
        kid.mode = kid.clap ? 'clap' : p.mode === 'sit' && asleepTime && !kid.task && !kid.talk && kid.cosy > 25 ? 'sleep' : p.mode; kid.cosy += dt; kid.rock = p.rock; return
      }
      kid.tries = (kid.tries || 0) + dt
      if (near(kid, ...p.from) < .55 || kid.tries > 9) { kid.up = true; kid.down = kid.at = p.from; kid.path = []; kid.tries = kid.cosy = 0; return }
      if (kid.wait <= 0) { kid.wait = 1.5; kid.path = world.route([kid.x, kid.z], p.from) }
      kid.mode = step(kid, dt, kid.task ? .8 : .62) ? 'walk' : 'idle'; return
    }
    kid.tries = 0
    kid.clap = Math.max(0, kid.clap - dt); kid.talk = Math.max(0, kid.talk - dt); kid.wait = (kid.wait || 0) - dt
    const d = near(kid, lead.x, lead.z), hers = lead.sit && world.seats[lead.sit]
    if (hers?.kid) { // her own place beside them
      if (near(kid, ...hers.kid) > .5 && kid.wait <= 0 && !kid.clap) { kid.wait = 1.5; kid.path = world.route([kid.x, kid.z], hers.kid) }
    } else if (d > 2.1 && kid.wait <= 0 && !kid.clap) { // toddle after them, a little behind
      kid.wait = .7
      const a = Math.atan2(kid.x - lead.x, kid.z - lead.z), to = [lead.x + Math.sin(a) * 1.15, lead.z + Math.cos(a) * 1.15]
      kid.path = world.route([kid.x, kid.z], to)
    }
    const walk = !kid.clap && step(kid, dt, d > 6 ? 1 : .62)
    kid.still = walk || kid.clap || kid.talk ? 0 : kid.still + dt
    if (!walk && kid.still < 20) turn(kid, hers?.kidFace ?? Math.atan2(lead.x - kid.x, lead.z - kid.z), dt * 3)
    kid.mode = walk ? 'walk' : kid.clap ? 'clap' : kid.still > (asleepTime ? 14 : 55) ? 'sleep' : kid.still > 12 || (lead.sit && kid.still > 1) ? hers?.copy ? 'lift' : 'sit' : 'idle' // she lifts weights when they do
  }
  const pick = () => {
    if (cat.gift) return GIFT_SPOT
    const ok = SPOTS.filter(s => !s.zone || world.open.has(s.zone)), n = Math.floor(Date.now() / 6e5)
    return ok[(n * 7 + Math.floor(n / ok.length)) % ok.length]
  }
  function catStep(dt) {
    const s = pick()
    if (s !== cat.spot) { // a new favourite place: jump down, stroll over
      const first = !cat.spot; cat.spot = s
      if (first) { cat.x = s.x; cat.z = s.z; cat.y = s.y || 0; cat.yaw = s.ry; cat.up = !!s.from; cat.path = [] }
      else { if (cat.up) { [cat.x, cat.z] = cat.last.from; cat.up = false } cat.path = world.route([cat.x, cat.z], s.from || [s.x, s.z]); cat.happy = 0 }
      cat.last = s
    }
    cat.touched = Math.max(0, cat.touched - dt); cat.happy = Math.max(0, cat.happy - dt)
    const walk = !cat.touched && step(cat, dt, .5)
    if (!walk && !cat.up && !cat.path.length && s.from) { cat.up = true; cat.x = s.x; cat.z = s.z }
    if (!walk && !cat.happy) turn(cat, s.ry, dt * 4)
    if (!cat.happy && !cat.up && !cat.path.length && near(cat, ...(s.from || [s.x, s.z])) > .4) cat.path = world.route([cat.x, cat.z], s.from || [s.x, s.z])
    cat.mode = walk ? 'walk' : cat.happy ? 'sit' : cat.path.length ? 'stand' : s.mode
  }

  function send(key) { const s = world.nooks[key]; if (!kid.on || s?.place !== world.at) return; if (kid.task !== key && kid.up) kid.down = kid.at || kid.down; if (kid.task !== key) { kid.task = key; kid.wait = 0; kid.path = []; kid.swap = kid.up } kid.left = s.play ? 40 : 240 }
  const show = (w, on) => { w.on = on; w.char.root.visible = on }
  return {
    kid, cat, yami,
    set(f, gift) {
      show(kid, !!f.kid); show(cat, !!f.cat); show(yami, !!f.memory)
      if (f.kid) { kid.name = f.kid.name; kid.size = sizeOf(ageOf(f.kid.born)); kid.char.dress({ ...f.kid, species: 'cat', small: true }); kid.tag.textContent = f.kid.name }
      if (f.cat) { cat.name = f.cat.name; cat.missing = f.cat.missing; Object.assign(PAL, { color: f.cat.color, look: f.cat.look, missing: f.cat.missing }); cat.char.dress({ ...f.cat, collar: '#ee5d7c' }); cat.char.root.add(parcel); cat.gift = gift; parcel.visible = gift; cat.tag.textContent = f.cat.name }
      if (f.memory) { yami.name = f.memory.name; yami.char.dress(f.memory); yami.tag.textContent = f.memory.name; yami.yaw = .25; if (!glade) buildGlade() }
    },
    /** Dress up without saving, for the wardrobe. */
    preview(who, look) { who === 'kid' ? kid.char.dress({ ...look, species: 'cat', small: true }) : (cat.char.dress({ ...look, missing: cat.missing, collar: '#ee5d7c' }), cat.char.root.add(parcel)) },
    update(t, dt, lead, posing, spin) {
      for (const [w, id] of [[kid, 'kid'], [cat, 'cat'], [yami, 'yami']]) {
        if (!w.on) continue
        const here = w === kid || (w === cat ? pick().place || 'isle' : 'isle') === world.at
        w.here = here; w.char.root.visible = posing ? posing === id : here
        if (posing === id) {
          turn(w, spin, dt * 9); w.char.root.position.set(0, 0, .4); w.char.root.scale.setScalar(id === 'cat' ? 1.75 : 1); w.posed = true; if (id === 'cat') parcel.visible = false
          w.char.root.rotation.y = w.yaw; w.char.update(t, 'idle', dt); continue
        }
        if (!here) continue
        if (w.posed) { w.posed = false; if (w === cat) parcel.visible = !!cat.gift }
        if (w === kid) kidStep(dt, t, lead, world.night > .8); else if (w === cat) catStep(dt); else w.mode = lead.sit === 'memory' ? 'sit' : 'loaf'
        const ground = w === yami ? .15 : w === cat && cat.up ? cat.spot.y || 0 : w === kid && kid.up ? kid.high ?? 0 : world.height(w.x, w.z)
        w.y += (ground - w.y) * Math.min(1, dt * (w === kid && kid.up && kid.quick && kid.cosy > .4 ? 40 : 9))
        w.char.root.position.set(w.x, w.y, w.z); w.char.root.rotation.set(w === kid && kid.up ? kid.rock ? Math.sin(t * 2.6) * .16 : kid.pitch || 0 : 0, w.yaw, 0); w.char.root.scale.setScalar(w === kid ? kid.size : .92)
        w.char.update(t, w.mode, dt)
      }
    },
    reachCat: () => cat.up ? cat.spot.from : null,
    pet(x, z) { cat.path = []; cat.touched = 3; cat.happy = 7; if (!cat.up) cat.yaw = Math.atan2(x - cat.x, z - cat.z) },
    clap() { if (kid.on) { kid.clap = 2.6; kid.path = []; kid.still = 0 } },
    talk(text) { if (kid.on) { kid.say.textContent = text; kid.talk = 2.6; kid.path = []; kid.still = 0; if (!world.nooks[kid.task]?.play) kid.task = null } },
    /** Off to her cot, or to play. Tapping her brings her back. */
    send,
    wake() { kid.task = null },
    call(x, z) { if (kid.on) kid.path = world.route([kid.x, kid.z], [x, z]) },
    arrive(x, z) { kid.x = x + .8; kid.z = z + .2; kid.path = []; kid.still = 0; kid.task = null; kid.up = kid.swap = false; kid.char.root.rotation.set(0, 0, 0); cat.spot = null },
    unseat() { if (kid.on) kid.still = 0 },
  }
}
