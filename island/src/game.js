import * as THREE from 'three'
import { makeWorld, ZONES } from './world.js'
import { makeCharacter, PAL } from './character.js'
import { makeFamily } from './family.js'
import { installPlaces } from './places.js'
import { G } from './kit.js'
import { play } from './sound.js'
import { GRILL, FEAST } from './catalog.js'

// Extras seen from the front; the rest are worn on the back
export const HELD = ['satchel', 'balloon', 'latte', 'book', 'umbrella', 'v60', 'matcha', 'karak', 'raincloud', 'moonstring', 'cakeslice', 'dallah', 'camera', 'toy', 'pancakes', 'omelette', 'strawcake', 'basque', 'gamepad', ...Object.keys(GRILL), ...Object.keys(FEAST)]
/** Things that can be sipped or eaten. */
const TASTY = ['latte', 'v60', 'matcha', 'karak', 'pancakes', 'omelette', 'strawcake', 'basque', 'cakeslice', 'dallah', ...Object.keys(GRILL), ...Object.keys(FEAST)], SIP = 2

export function makeGame(canvas, on, first) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 200), world = makeWorld(scene)
  installPlaces(scene, world)
  const labels = document.getElementById('labels'), family = makeFamily(scene, world, labels)

  const walker = (x, z) => {
    const char = makeCharacter(); scene.add(char.root)
    const tag = document.createElement('div'); tag.className = 'tag'; tag.dir = 'auto'; labels.append(tag)
    return { char, tag, x, z, y: 0, yaw: 0, path: [], cheer: 0, arrive: null, sit: null, wasSat: null, place: 'isle', hold: null, sip: 0, rest: 5, doing: null }
  }
  const side = first ? -1 : 1 // each player starts on their own side of the path
  const me = walker(side * .85, .6), mate = walker(side * -1.25, -2.5)
  let mateOnline = false, portrait = false, spin = 0, sheetH = 0, lift = 60, peek = null, t = 0
  const view = { yaw: 0, pitch: .62, dist: 17, at: new THREE.Vector3(0, .9, 0), d: 15, p: .62, y: 0 }

  const turn = (w, a, k) => { let d = (a - w.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; w.yaw += d * Math.min(1, k) }
  const arrived = w => { const f = w.arrive; w.arrive = null; f?.() }
  const step = (w, dt) => {
    const r = world.advance(w, dt); if (!r) return false
    if (w.heading !== undefined) turn(w, w.heading, dt * 12)
    if (r === 'arrived') arrived(w)
    return true
  }
  const goTo = (x, z, then) => {
    me.path = world.route([me.x, me.z], [x, z]); me.arrive = then || null; peek = null; me.sit = null; me.doing = null; family.unseat()
    on.move({ from: [me.x, me.z], to: [x, z], p: world.at })
  }

  // Little bits that fly out: confetti, petals, hearts
  const bits = [...Array(90)].map(() => { const m = new THREE.Mesh(G.ball(), new THREE.MeshBasicMaterial()); m.visible = false; scene.add(m); return { m, v: new THREE.Vector3(), life: 0 } })
  const burst = (x, y, z, colors, n = 24, o = {}) => {
    for (const b of bits) {
      if (n <= 0) break
      if (b.life > 0) continue
      n--; b.life = 1 + Math.random() * .8; b.m.visible = true; b.m.geometry = o.heart && !o.soap ? G.heart() : G.ball(); b.g = o.heart ? -.6 : 6
      b.m.material.color.set(colors[n % colors.length]); b.m.position.set(x, y, z)
      b.flat = !o.heart; b.s = o.heart ? .1 + Math.random() * .08 : .07
      const a = Math.random() * 6.28, r = o.heart ? .7 : 1 + Math.random() * 2
      b.v.set(Math.cos(a) * r, o.fall ? Math.random() : o.heart ? 1.2 + Math.random() : 3 + Math.random() * 3, Math.sin(a) * r)
    }
  }
  const PARTY = ['#f76b94', '#ffd05c', '#8cc9ee', '#8fd8c0', '#c4a3ec', '#ffffff']
  const spot = new THREE.Vector3()
  const toScreen = (x, y, z) => { spot.set(x, y, z).project(camera); return [(spot.x + 1) / 2 * innerWidth, (1 - spot.y) / 2 * innerHeight, spot.z < 1] }
  const floatText = text => {
    const [a, b] = toScreen(me.x, 2.4, me.z), el = document.createElement('div')
    el.className = 'float'; el.textContent = text; el.style.left = Math.min(innerWidth - 70, Math.max(70, a)) + 'px'; el.style.top = Math.max(90, b) + 'px'
    labels.append(el); setTimeout(() => el.remove(), 1700)
  }

  // Touch: tap to walk or use things, drag to look around, pinch to zoom
  const fingers = new Map(); let moved = 0, pinch = 0
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const zoom = k => { view.dist = Math.min(26, Math.max(7, view.dist * k)) }
  canvas.addEventListener('pointerdown', e => { fingers.set(e.pointerId, [e.clientX, e.clientY]); moved = fingers.size === 1 ? 0 : 99; pinch = 0 })
  addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return
    const dx = e.clientX - f[0], dy = e.clientY - f[1]; moved += Math.abs(dx) + Math.abs(dy); fingers.set(e.pointerId, [e.clientX, e.clientY])
    if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d }
    else if (moved > 9) { view.yaw -= dx * .007; if (!portrait) view.pitch = Math.min(1.25, Math.max(.28, view.pitch + dy * .004)) }
  })
  const up = e => { const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); pinch = 0; if (f && e.type === 'pointerup' && moved <= 9) tap(...f) }
  addEventListener('pointerup', up); addEventListener('pointercancel', up)
  canvas.addEventListener('wheel', e => zoom(1 + e.deltaY * .001), { passive: true })
  const keys = new Set(), MOVES = { w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] }
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (MOVES[k] && !e.target.closest?.('input,textarea,select,button')) { keys.add(k); e.preventDefault() } })
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear())
  let keyWait = 0, got = []

  const sitDown = (w, key, n) => { const s = world.seats[key]; if (!s) return; w.sit = key; w.n = n; w.path = []; w.heading = undefined; w.doing = null; if (s.move) return;[w.x, w.z] = s.at[n]; w.face = s.face[n] }
  // What is in their hands: whatever this seat or job needs, or else what they picked up
  const dressUp = w => { if (!w.look) return; const s = w.sit && world.seats[w.sit], item = w.doing?.item || s?.item || w.hold; w.char.dress(s?.bare ? { ...w.look, equipped: {} } : item ? { ...w.look, equipped: { ...w.look.equipped, back: item } } : w.look) }
  const tasty = w => { const s = w.sit && world.seats[w.sit]; return !s?.item && !s?.bare && s?.mode !== 'lie' && s?.mode !== 'type' && TASTY.includes(w.hold || w.look?.equipped?.back) }
  const sip = w => { if (!tasty(w) || w.sip || w.doing) return false; w.sip = SIP; w.rest = 7 + Math.random() * 6; if (w === me || together()) play('sip'); return true }
  const sipCurve = left => { const k = 1 - left / SIP, e = v => v * v * (3 - 2 * v); return left <= 0 ? 0 : k < .25 ? e(k / .25) : k > .78 ? e((1 - k) / .22) : 1 }
  world.taken = (key, n) => (me.sit === key && me.n === n) || (mate.ready && mateOnline && mate.place === world.at && mate.sit === key && mate.n === n)
  // Small z's over anyone asleep, and bubbles in the bath
  let puff = 0
  const dream = (x, y, z) => { const [a, b, f] = toScreen(x, y, z); if (!f || portrait || sheetH) return; const el = document.createElement('div'); el.className = 'float zz'; el.textContent = 'z'; el.style.left = a + 'px'; el.style.top = b + 'px'; labels.append(el); setTimeout(() => el.remove(), 2600) }
  const together = () => mate.ready && mate.place === world.at
  const use = u => {
    if (Math.hypot(me.x - u.x, me.z - u.z) > 4.2 || (u.place || 'isle') !== world.at) return
    if (u.kind === 'tree') { play('pop'); burst(u.x, u.h, u.z, [u.color, '#ffffff'], 26, { fall: true }) }
    else if (u.kind === 'duck') { play('duck'); burst(u.x, .5, u.z, ['#bdebfa', '#ffffff'], 14) }
    else if (u.kind === 'snowman') { play('pop'); burst(u.x, 1.8, u.z, ['#ffffff', '#d9f1ff'], 20) }
    else if (u.kind === 'dates') { play('pop'); burst(u.x, u.h || 2.1, u.z, ['#e08a3c', '#c96a34', '#f0b060'], 16, { fall: true }); on.use(u.kind, u) }
    else if (u.kind === 'water') { play('pop'); burst(u.x, .3, u.z, ['#d5f6f7', '#ffffff'], 18) }
    else if (u.kind === 'goat') { play('goat'); burst(u.x, .9, u.z, ['#f76b94', '#ffa9c4'], 5, { heart: true }) }
    else if (u.kind === 'bus') { play('bus'); burst(u.x, 2.6, u.z, ['#ffffff', '#d8434e'], 12) }
    else on.use(u.kind, u)
  }
  function sitAt(key) {
    const s = world.seats[key], n = side < 0 ? 0 : 1; if (!s || me.sit === key) return
    if (s.one && (world.taken(key, 0) || world.taken(key, 1))) return on.use('busy', { key })
    if (key.startsWith('ride:')) world.farm.hold(key.slice(5), 9, me.x, me.z)
    play('tap'); goTo(...(s.from || s.at)[n], () => { if (s.one && world.taken(key, 1 - n)) return on.use('busy', { key }); sitDown(me, key, n); on.use('sit', { key, n }) })
  }
  // Tuck the little one in, or let her play. She walks there herself.
  function nook(key) { play('tap'); const s = world.nooks[key]; const again = family.kid.task === key
    goTo(...(s.by || s.from), () => { family.send(key); if (again && s.toy) world.push(s.toy); if (s.toy) { me.doing = { mode: s.act || 'clap', left: 1.8, face: s.face, item: null }; dressUp(me) } on.use('nook', { key, again, ...s }) }) }
  function tap(px, py) {
    if (on.tapOutside() || portrait) return
    ray.setFromCamera(new THREE.Vector2(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), camera)
    const meHit = ray.intersectObject(me.char.root, true)[0], beside = me.sit && world.seats[me.sit].at
    const mateHit = mate.char.root.visible && ray.intersectObject(mate.char.root, true)[0]
    const touched = w => w.on && w.here && w.char.root.visible && ray.intersectObject(w.char.root, true)[0]
    const kidHit = touched(family.kid), catHit = touched(family.cat)
    const hit = ray.intersectObjects(world.hits.filter(h => world.active(h) && (h.userData.kind !== 'shell' || !got.includes(h.userData.n))))[0]
    if (meHit && !peek && tasty(me) && (!mateHit || meHit.distance < mateHit.distance)) return on.sip()
    if (beside && mateHit && mate.sit === me.sit) return on.use('mate') // no need to get up
    if (beside && kidHit && family.kid.up && Math.hypot(family.kid.x - me.x, family.kid.z - me.z) < 1.6) return on.use('kid')
    if (mateHit && (!hit || mateHit.distance < hit.distance + 1)) { play('tap'); return goTo(mate.x + .95, mate.z + .25, () => on.use('mate')) }
    const nearest = hit?.distance ?? 1e9, kid = family.kid, cat = family.cat
    if (kidHit && kidHit.distance < nearest + 1) { play('tap'); const d = Math.hypot(me.x - kid.x, me.z - kid.z) || 1; return goTo(kid.x + (me.x - kid.x) / d * .85, kid.z + (me.z - kid.z) / d * .85, () => on.use('kid')) }
    if (catHit && catHit.distance < nearest + 1.5) {
      play('tap'); const up = family.reachCat(), d = Math.hypot(me.x - cat.x, me.z - cat.z) || 1; if (!up) family.pet(me.x, me.z)
      return goTo(...(up || [cat.x + (me.x - cat.x) / d * .85, cat.z + (me.z - cat.z) / d * .85]), () => { family.pet(me.x, me.z); on.use('cat') })
    }
    const piece = hit?.object.userData.kind === 'piece' && world.useOf(hit.object.userData.room, hit.object.userData.part)
    if (piece?.nook) return nook(piece.nook)
    if (piece?.kind) { play('tap'); return goTo(...hit.object.userData.to, () => on.use(piece.kind, hit.object.userData)) }
    if (hit?.object.userData.kind === 'nook') return nook(hit.object.userData.nook)
    const seat = piece ? piece.seat : hit && (hit.object.userData.kind === 'memory' ? 'memory' : hit.object.userData.key)
    if (seat) return sitAt(seat)
    if (hit?.object.userData.kind === 'animal') world.farm.hold(hit.object.userData.id, 9, me.x, me.z)
    if (hit) {
      const u = hit.object.userData; play('tap')
      if (u.kind === 'locked') return on.use('locked', u)
      const d = Math.hypot(me.x - u.x, me.z - u.z) || 1, gap = { shell: .1, duck: 2.4, tree: 1.2, snowman: 1.05 }[u.kind] || u.gap || 1
      const to = { house: [0, -3.1], board: [2.35, -.5], mailbox: [-2.3, -.75] }[u.kind] || u.to || [u.x + (me.x - u.x) / d * gap, u.z + (me.z - u.z) / d * gap]
      return goTo(...to, () => use(u))
    }
    const p = ray.ray.intersectPlane(ground, new THREE.Vector3()); if (!p) return
    goTo(p.x, p.z); const end = me.path.at(-1); burst(end[0], .15, end[1], ['#ffffff'], 5, { fall: true })
  }

  let lastT = performance.now()
  function frame(now) {
    const dt = Math.min(.05, Math.max(0, now - lastT) / 1000); lastT = now; t += dt
    if (keys.size && !portrait && (keyWait -= dt) <= 0) {
      let x = 0, z = 0; for (const k of keys) { x += MOVES[k][0]; z += MOVES[k][1] }
      if (x || z) { keyWait = .15; const a = view.yaw, l = Math.hypot(x, z) * .9; goTo(me.x + (x * Math.cos(a) + z * Math.sin(a)) / l, me.z + (z * Math.cos(a) - x * Math.sin(a)) / l) }
    }
    for (const w of [me, mate]) {
      if (w.sit !== w.clad) { w.clad = w.sit; dressUp(w) }
      const isMe = w === me, seat = w.sit && world.seats[w.sit], posing = isMe && portrait, walk = !posing && step(w, dt)
      w.y += (world.height(w.x, w.z) + (seat && !walk ? seat.y || 0 : 0) - w.y) * Math.min(1, dt * 14); w.cheer = Math.max(0, w.cheer - dt)
      if (seat?.move && !walk && (isMe || together())) { const [x, y, z, a] = seat.move(w.n); w.x = x; w.y = y; w.z = z; w.yaw = a } else if (seat && !walk) turn(w, w.face, dt * 5)
      if (w.doing) { if (walk || (w.doing.left -= dt) <= 0) { const f = !walk && w.doing.then; w.doing = null; dressUp(w); if (f) f() } else if (w.doing.face !== undefined) turn(w, w.doing.face, dt * 8) }
      if (w.sip) w.sip = walk ? 0 : Math.max(0, w.sip - dt); else if (seat && !walk && (w.rest -= dt) < 0) { w.rest = 9; if (isMe || together()) sip(w) } // sitting with a cup, they drink it
      w.char.sip = posing ? 0 : sipCurve(w.sip)
      if (posing) { turn(w, spin, dt * 9); w.char.root.position.set(0, 0, .4) } else w.char.root.position.set(w.x, w.y, w.z)
      w.char.root.rotation.y = w.yaw
      w.char.update(t, posing ? 'idle' : w.cheer ? 'cheer' : walk ? 'walk' : w.doing ? w.doing.mode : seat ? seat.mode || 'sit' : !isMe && !mateOnline ? 'sleep' : 'idle')
    }
    if ((puff -= dt) < 0) { puff = 1.5; for (const w of [me, mate]) { const s = w.sit && world.seats[w.sit]; if (!s || (w === mate && !together())) continue; if (s.mode === 'lie') dream(w.x + .25, w.y + .75, w.z - 1.3); if (s.suds) burst(w.x + Math.random() - .5, .75, w.z + .2, ['#ffffff', '#d9f1ff'], 3, { heart: true, soap: true }) } if (family.kid.up && family.kid.here && family.kid.mode === 'lie') dream(family.kid.x + .2, family.kid.y + .45, family.kid.z - .3) }
    { const n = world.nooks[family.kid.task], k = family.kid; if (n?.fx && k.up && k.here && !portrait && Math.random() < dt * 1.6) burst(k.x + Math.random() * .6 - .3, .35, k.z + .15, n.fx, 2) }
    mate.char.root.visible = together() && !portrait; me.char.root.visible = !portrait || portrait === 'me'
    // With both here, the little one spends a while with each. Both phones agree on whose turn it is.
    const lead = together() && mateOnline && Math.floor(Date.now() / 9e4) % 2 === (first ? 1 : 0) ? mate : me
    family.update(t, dt, lead, portrait, spin)
    if (peek?.work) for (const w of [me, mate, family.kid, family.cat, family.yami]) w.char.root.visible = false // nobody in the way while choosing
    if (me.sit && !me.wasSat) view.back = [view.dist, view.pitch], view.dist = 11.5, view.pitch = .4
    if (!me.sit && me.wasSat && view.back) [view.dist, view.pitch] = view.back
    if (me.sit !== me.wasSat) on.calm(!!me.sit, me.sit && world.seats[me.sit].mode === 'lie')
    me.wasSat = me.sit
    if (together() && !portrait && !me.path.length && !mate.path.length && !me.sit) { // make room for each other
      let dx = me.x - mate.x, dz = me.z - mate.z, d = Math.hypot(dx, dz)
      if (d < .95) { if (d < .05) { dx = side; dz = 0; d = 1 } const nx = me.x + dx / d * dt, nz = me.z + dz / d * dt; if (world.walkable(nx, nz)) { me.x = nx; me.z = nz } }
    }
    for (const b of bits) if (b.life > 0) {
      b.life -= dt; b.v.y -= b.g * dt; b.m.position.addScaledVector(b.v, dt)
      const s = b.s * Math.max(.01, Math.min(1, b.life * 2.5)); b.m.scale.set(s, b.flat ? s * .5 : s, s); b.m.rotation.y += dt * 3
      if (b.life <= 0) b.m.visible = false
    }
    // Camera
    const H = innerHeight, free = Math.max(150, H - sheetH), ease = 1 - Math.exp(-dt * 7)
    if (peek && now > peek.until) peek = null
    const focus = portrait ? { x: 0, z: .4 } : peek || ((me.sit && world.seats[me.sit].view) || (me.sit ? { x: me.x, z: me.z, y: me.y * .8 } : me))
    view.at.x += (focus.x - view.at.x) * ease; view.at.z += (focus.z - view.at.z) * ease; view.at.y += ((portrait ? .98 : 1 + (focus.y || 0)) - view.at.y) * ease
    const want = portrait ? Math.max(3.1 * H / free, 2.5 / camera.aspect) / (2 * Math.tan(19 * Math.PI / 180)) : (peek?.dist || view.dist) * Math.min(1.35, Math.max(1, .62 / camera.aspect))
    view.d += (want - view.d) * ease; view.p += ((portrait ? .13 : peek?.pitch ?? view.pitch) - view.p) * ease; view.y += (view.yaw - view.y) * Math.min(1, dt * 14)
    lift += ((portrait ? sheetH / 2 - 14 : sheetH ? sheetH / 2 : 40) - lift) * ease
    camera.position.set(view.at.x + Math.sin(view.y) * Math.cos(view.p) * view.d, view.at.y + Math.sin(view.p) * view.d, view.at.z + Math.cos(view.y) * Math.cos(view.p) * view.d)
    camera.lookAt(view.at); camera.setViewOffset(innerWidth, H, 0, lift, innerWidth, H)
    world.update(t, dt, view.at); renderer.render(scene, camera)
    for (const w of [me, mate]) {
      const [x, y, front] = toScreen(w.x, w.y + 2.25, w.z)
      w.tag.style.opacity = front && w.ready && (w === me || together()) && !portrait && !sheetH ? 1 : 0
      w.tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`
    }
    const small = !portrait && !sheetH
    for (const [w, h] of [[family.kid, 1.95 * family.kid.size + .1], [family.cat, 1.05], [family.yami, .95]]) {
      if (!w.on) continue
      if (!w.here) { w.tag.style.opacity = 0; continue }
      const [x, y, front] = toScreen(w.x, w.y + h, w.z), close = Math.hypot(w.x - me.x, w.z - me.z) < 3.4
      w.tag.style.opacity = front && small && close && w.here && !(w === family.kid && w.talk) ? 1 : 0; w.tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`
      if (w.say) { w.say.style.opacity = front && small && w.talk ? 1 : 0; w.say.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)` }
    }
    requestAnimationFrame(frame)
  }
  const size = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
  addEventListener('resize', size); size(); requestAnimationFrame(frame)

  const tagText = () => { mate.tag.textContent = mate.name + (mateOnline ? '' : ' · zzz'); mate.tag.classList.toggle('asleep', !mateOnline) }
  return {
    world, burst, floatText, PARTY, toScreen,
    me: () => ({ x: me.x, z: me.z, p: world.at, sit: me.sit, n: side < 0 ? 0 : 1, hold: me.hold }),
    goNook: nook, sip: () => sip(me), canSip: () => tasty(me), sitAt, nook(key) { if (family.kid.task === key && world.nooks[key]?.toy) world.push(world.nooks[key].toy); family.send(key) }, playing: key => family.kid.task === key && family.kid.up && family.kid.here, y: () => me.y,
    /** Walk over to a thing in this place, then do something facing it. */
    reach(kind, then) {
      const u = world.hits.map(h => h.userData).find(u => u.kind === kind && (u.place || 'isle') === world.at); if (!u?.to) return then()
      const f = () => then(Math.atan2(u.x - me.x, u.z - me.z)); Math.hypot(me.x - u.to[0], me.z - u.to[1]) < .5 && !me.sit ? f() : goTo(...u.to, f)
    },
    /** Be busy with something for a moment, then carry on. */
    doing(mode, left, then, item, face) { me.doing = { mode, left, then, item, face }; dressUp(me) },
    animal(kind, id, what) { const a = world.farm?.find(id); if (!a) return; if (kind === 'feed') world.farm.feed(id); else world.farm.gladden(id); if (world.at === 'farm') burst(a.x, a.y + a.body.top + .15, a.z, what === 'love' ? ['#f76b94', '#ffa9c4'] : ['#ffd05c', '#fff3c9'], 7, { heart: what === 'love' }) },
    setState(s, animate) {
      const a = s.players[s.me], b = s.players[s.me === 'a' ? 'b' : 'a']
      family.set(s.family || {}, s.gift)
      me.look = a; dressUp(me); me.tag.textContent = a.name || ''; me.ready = !!a.name
      mate.ready = !!b.name; if (b.name) { mate.look = b; dressUp(mate); mate.name = b.name; tagText() }
      world.setHome(s.home, s.farm?.made || []); world.setFarm(s.farm); world.setPlay(s.play); if (s.extras) { world.setExtras(s.extras); const [x, y] = [s.habits.mine.map(h => h.stage), s.habits.theirs]; world.setHabits(s.me === 'a' ? { a: x, b: y } : { a: y, b: x }) } world.setReno(s.renovation || {}, s.bricks || 0); got = s.shells; world.shells.forEach(h => { h.g.visible = !got.includes(h.n) }); world.flag.visible = s.unread > 0
      return world.setStars(s.stars, animate)
    },
    preview(look) { me.char.dress(look) },
    at: () => world.at,
    go(id) {
      const [x, z] = world.go(id)
      Object.assign(me, { x, z, path: [], arrive: null, sit: null, yaw: 0, heading: undefined, place: id, doing: null, sip: 0 }); dressUp(me); me.y = world.height(x, z); peek = null
      Object.assign(view, { yaw: 0, y: 0, dist: world.place?.indoor ? 13.5 : 17, pitch: world.place?.indoor ? .5 : .56 }); view.back = null; view.d = view.dist + 3; me.wasSat = null; on.calm(false)
      view.at.set(x, 1, z); family.arrive(x, z)
      if (world.place && !world.place.indoor) { peek = { x: 0, z: 0, y: 3.2, dist: 30, pitch: .24, until: performance.now() + 3000 }; view.at.set(0, 4.2, 0); view.d = 36; view.p = .24 } // take in the view first
    },
    home(h) { world.setHome(h) },
    tryOn(t) { world.tryOn(t) },
    look(room, part) { // turn to one piece of a room, or back to the player
      const v = room && world.partView(room, part); if (v) { view.yaw = Math.round(view.yaw / (Math.PI * 2)) * Math.PI * 2; me.path = []; me.arrive = null }
      peek = v ? { x: v[0], y: v[1] - 1, z: v[2], dist: v[3] * 1.22, work: true, pitch: part === 'floor' || part === 'rug' ? .72 : .3, until: Infinity } : null
    },
    hold(item) { me.hold = item; me.sip = 0; dressUp(me) },
    holding: () => me.hold,
    steam(color) { burst(me.x + .3, 1.3, me.z, [color, '#ffffff'], 9, { heart: true }) },
    previewOf(who, look) { family.preview(who, look) },
    setPortrait(v, h, back) { // v: false, or who is posing: me, kid, cat
       spin = back ? 2.5 : 0; if (world.at === 'quiet') world.place.g.visible = !v; world.showLights(!v); if (v && !portrait) { view.yaw = Math.round(view.yaw / (Math.PI * 2)) * Math.PI * 2; me.path = [] } portrait = v; sheetH = h },
    cheer() { me.cheer = 1.3; family.clap(); burst(me.x, 1.6, me.z, PARTY, 34) },
    visit(id) {
      const z = ZONES.find(q => q.id === id), far = id === 'castle'
      if (far) view.yaw = 0
      return peek = { x: z.at[0], z: z.at[1], y: far ? 3 : 0, dist: far ? 34 : 17, until: performance.now() + 3600 }
    },
    say(text) { family.talk(text); burst(family.kid.x, 1.1, family.kid.z, ['#f76b94', '#ffa9c4'], 8, { heart: true }) },
    wake() { family.wake() },
    call() { family.call(me.x + side * -.8, me.z + .6) },
    catHearts(gift) { const c = family.cat; burst(c.x, c.y + .9, c.z, gift ? PARTY : ['#f76b94', '#ffa9c4'], gift ? 18 : 7, { heart: !gift }) },
    hearts() { burst(me.x, 1.7, me.z, ['#f76b94', '#ffa9c4'], 14, { heart: true }) },
    mate: {
      online(v) { if (mateOnline !== v) { mateOnline = v; if (!v) { mate.path = []; mate.sit = null; mate.place = 'isle'; mate.hold = null; dressUp(mate); if (Math.hypot(mate.x, mate.z) > 10) { mate.x = side * -1.25; mate.z = -2.5 } } if (mate.name) tagText() } },
      hold(item) { mate.hold = item; dressUp(mate) }, sip() { mate.sip = 0; if (together()) sip(mate) }, doing(m) { if (together()) { mate.doing = { mode: m.mode, left: Math.min(6, +m.left || 2), item: m.item }; dressUp(mate) } },
      place: () => mate.place, near: () => together() && mateOnline,
      at(m) { // where they are, what they hold, and whether they are sitting
        const moved = mate.place !== (m.p || 'isle'); mate.place = m.p || 'isle'
        if (mate.hold !== (m.hold || null)) { mate.hold = m.hold || null; dressUp(mate) }
        if (m.sit) { if (mate.sit !== m.sit && (mate.place === world.at || world.seats[m.sit])) sitDown(mate, m.sit, m.n ? 1 : 0) }
        else if (moved || mate.sit || Math.hypot(m.x - mate.x, m.z - mate.z) > 3 || !mate.path.length) { mate.sit = null; mate.x = m.x; mate.z = m.z; mate.path = [] }
        if (mate.sit && !world.seats[mate.sit]) mate.sit = null
      },
      go(from, to, p = 'isle') {
        mate.sit = null; mate.place = p
        if (p !== world.at) { [mate.x, mate.z] = to; mate.path = []; return }
        if (Math.hypot(from[0] - mate.x, from[1] - mate.z) > 2) [mate.x, mate.z] = from; mate.path = world.route([mate.x, mate.z], to)
      },
      hearts() { if (together()) burst(mate.x, 1.7, mate.z, ['#f76b94', '#ffa9c4'], 12, { heart: true }) },
      cheer() { mate.cheer = 1.3; if (!together()) return; family.clap(); burst(mate.x, 1.6, mate.z, PARTY, 26) },
    },
  }
}

// Wardrobe pictures: the player's own character wearing each item.
let studio
function openStudio() {
  if (!studio) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(200, 200, false)
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 30), char = makeCharacter(), sun = new THREE.DirectionalLight('#fff4e0', 2.1)
    sun.position.set(3, 5, 5); scene.add(new THREE.HemisphereLight('#ffffff', '#ffe0ea', 1.8), sun, char.root)
    studio = { r, scene, cam, char, saved: new Map() }
  }
  return studio
}
/** A thing on its own, turned a little and filling the frame. */
export function still(key, make) {
  const { r, scene, cam, char, saved } = openStudio()
  if (!saved.has(key)) {
    const g = make(), at = new THREE.Vector3(), size = new THREE.Vector3(), b = new THREE.Box3().setFromObject(g); b.getCenter(at); b.getSize(size)
    scene.add(g); char.root.visible = false; const d = Math.max(size.x, size.y * 1.1, size.z) * 2.25
    cam.position.set(at.x + d * .3, at.y + d * .24, at.z + d); cam.lookAt(at); r.render(scene, cam); saved.set(key, r.domElement.toDataURL())
    scene.remove(g); char.root.visible = true; g.traverse(m => { if (m.isMesh) m.geometry.dispose() })
  }
  return saved.get(key)
}
export function picture(look, slot) {
  openStudio()
  const key = JSON.stringify([look, slot, look.equipped.hat === 'namihat' && PAL]), { r, scene, cam, char, saved } = studio
  if (!saved.has(key)) {
    char.dress(look); char.phase = 0; char.update(1, 'idle'); const held = HELD.includes(look.equipped.back)
    char.root.rotation.y = held ? -.4 : slot === 'back' ? 2.5 : .32
    const [y, d] = ['balloon', 'umbrella', 'moonstring', 'raincloud'].includes(look.equipped.back) ? [1.4, 6] : ['namihat', 'guardhat', 'palmhat', 'moonhalo'].includes(look.equipped.hat) ? [1.45, 4.7] : ['latte', 'book', 'v60', 'matcha', 'karak', 'cakeslice', 'dallah', 'camera', 'pancakes', 'omelette', 'strawcake', 'basque', ...Object.keys(GRILL), ...Object.keys(FEAST)].includes(look.equipped.back) ? [.75, 4] : slot === 'hat' ? (look.species === 'bunny' ? [1.42, 4.3] : [1.22, 3.9]) : slot === 'body' ? [.85, 4.6] : [1.1, 5.3]
    cam.position.set(0, y + .35, d); cam.lookAt(0, y, 0); r.render(scene, cam); saved.set(key, r.domElement.toDataURL())
  }
  return saved.get(key)
}
