import * as THREE from 'three'
import { makeWorld, ZONES } from './world.js'
import { makeCharacter } from './character.js'
import { makeFamily, YAMI } from './family.js'
import { G } from './kit.js'
import { play } from './sound.js'

// Extras seen from the front; the rest are worn on the back
export const HELD = ['satchel', 'balloon', 'latte', 'book', 'umbrella']

export function makeGame(canvas, on, first) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 200), world = makeWorld(scene)
  const labels = document.getElementById('labels'), family = makeFamily(scene, world, labels)

  const walker = (x, z) => {
    const char = makeCharacter(); scene.add(char.root)
    const tag = document.createElement('div'); tag.className = 'tag'; tag.dir = 'auto'; labels.append(tag)
    return { char, tag, x, z, y: 0, yaw: 0, path: [], cheer: 0, arrive: null, sit: null, wasSat: null }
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
    me.path = world.route([me.x, me.z], [x, z]); me.arrive = then || null; peek = null; me.sit = null; family.unseat()
    on.move({ from: [me.x, me.z], to: [x, z] })
  }

  // Little bits that fly out: confetti, petals, hearts
  const bits = [...Array(90)].map(() => { const m = new THREE.Mesh(G.ball(), new THREE.MeshBasicMaterial()); m.visible = false; scene.add(m); return { m, v: new THREE.Vector3(), life: 0 } })
  const burst = (x, y, z, colors, n = 24, o = {}) => {
    for (const b of bits) {
      if (n <= 0) break
      if (b.life > 0) continue
      n--; b.life = 1 + Math.random() * .8; b.m.visible = true; b.m.geometry = o.heart ? G.heart() : G.ball(); b.g = o.heart ? -.6 : 6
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

  const sitDown = w => { w.sit = 'memory'; w.path = []; w.heading = undefined; w.face = Math.atan2(YAMI.x - w.x, YAMI.z + .9 - w.z) * .5 + .1 }
  const use = u => {
    if (Math.hypot(me.x - u.x, me.z - u.z) > 4.2) return
    if (u.kind === 'tree') { play('pop'); burst(u.x, u.h, u.z, [u.color, '#ffffff'], 26, { fall: true }) }
    else if (u.kind === 'duck') { play('duck'); burst(u.x, .5, u.z, ['#bdebfa', '#ffffff'], 14) }
    else if (u.kind === 'snowman') { play('pop'); burst(u.x, 1.8, u.z, ['#ffffff', '#d9f1ff'], 20) }
    else on.use(u.kind, u)
  }
  function tap(px, py) {
    if (on.tapOutside() || portrait) return
    ray.setFromCamera(new THREE.Vector2(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), camera)
    const mateHit = mate.char.root.visible && ray.intersectObject(mate.char.root, true)[0]
    const touched = w => w.on && w.char.root.visible && ray.intersectObject(w.char.root, true)[0]
    const kidHit = touched(family.kid), catHit = touched(family.cat)
    const hit = ray.intersectObjects(world.hits.filter(h => world.active(h) && (h.userData.kind !== 'shell' || !got.includes(h.userData.n))))[0]
    if (mateHit && (!hit || mateHit.distance < hit.distance + 1)) { play('tap'); return goTo(mate.x + .95, mate.z + .25, () => on.use('mate')) }
    const nearest = hit?.distance ?? 1e9, kid = family.kid, cat = family.cat
    if (kidHit && kidHit.distance < nearest + 1) { play('tap'); const d = Math.hypot(me.x - kid.x, me.z - kid.z) || 1; return goTo(kid.x + (me.x - kid.x) / d * .85, kid.z + (me.z - kid.z) / d * .85, () => on.use('kid')) }
    if (catHit && catHit.distance < nearest + 1.5) {
      play('tap'); const up = family.reachCat(), d = Math.hypot(me.x - cat.x, me.z - cat.z) || 1; if (!up) family.pet(me.x, me.z)
      return goTo(...(up || [cat.x + (me.x - cat.x) / d * .85, cat.z + (me.z - cat.z) / d * .85]), () => { family.pet(me.x, me.z); on.use('cat') })
    }
    if (hit?.object.userData.kind === 'memory') {
      play('tap'); return goTo(...YAMI.seat[side < 0 ? 0 : 1], () => { sitDown(me); on.use('memory') })
    }
    if (hit) {
      const u = hit.object.userData; play('tap')
      if (u.kind === 'locked') return on.use('locked', u)
      const d = Math.hypot(me.x - u.x, me.z - u.z) || 1, gap = { shell: .1, duck: 2.4, tree: 1.2, snowman: 1.05 }[u.kind]
      const to = { house: [0, -3.1], board: [2.35, -.5], mailbox: [-2.3, -.75] }[u.kind] || [u.x + (me.x - u.x) / d * gap, u.z + (me.z - u.z) / d * gap]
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
      const isMe = w === me, posing = isMe && portrait, walk = !posing && step(w, dt)
      w.y += (world.height(w.x, w.z) - w.y) * Math.min(1, dt * 14); w.cheer = Math.max(0, w.cheer - dt)
      if (w.sit && !walk) turn(w, w.face, dt * 5)
      if (posing) { turn(w, spin, dt * 9); w.char.root.position.set(0, 0, .4) } else w.char.root.position.set(w.x, w.y, w.z)
      w.char.root.rotation.y = w.yaw
      w.char.update(t, w.cheer ? 'cheer' : walk ? 'walk' : w.sit ? 'sit' : !isMe && !mateOnline ? 'sleep' : 'idle')
    }
    mate.char.root.visible = !!mate.ready && !portrait; me.char.root.visible = !portrait || portrait === 'me'
    // With both here, the little one spends a while with each. Both phones agree on whose turn it is.
    const lead = mate.ready && mateOnline && Math.floor(Date.now() / 9e4) % 2 === (first ? 1 : 0) ? mate : me
    family.update(t, dt, lead, portrait, spin)
    if (me.sit && !me.wasSat) view.back = [view.dist, view.pitch], view.dist = 11.5, view.pitch = .4
    if (!me.sit && me.wasSat && view.back) [view.dist, view.pitch] = view.back
    if (me.sit !== me.wasSat) on.calm(!!me.sit)
    me.wasSat = me.sit
    if (mate.ready && !portrait && !me.path.length && !mate.path.length && !me.sit) { // make room for each other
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
    const focus = portrait ? { x: 0, z: .4 } : peek || (me.sit ? { x: YAMI.x - .75, z: YAMI.z + .5 } : me)
    view.at.x += (focus.x - view.at.x) * ease; view.at.z += (focus.z - view.at.z) * ease; view.at.y += ((portrait ? .98 : 1 + (focus.y || 0)) - view.at.y) * ease
    const want = portrait ? Math.max(3.1 * H / free, 2.5 / camera.aspect) / (2 * Math.tan(19 * Math.PI / 180)) : (peek?.dist || view.dist) * Math.min(1.35, Math.max(1, .62 / camera.aspect))
    view.d += (want - view.d) * ease; view.p += ((portrait ? .13 : view.pitch) - view.p) * ease; view.y += (view.yaw - view.y) * Math.min(1, dt * 14)
    lift += ((portrait ? sheetH / 2 - 14 : sheetH ? sheetH / 2 : 40) - lift) * ease
    camera.position.set(view.at.x + Math.sin(view.y) * Math.cos(view.p) * view.d, view.at.y + Math.sin(view.p) * view.d, view.at.z + Math.cos(view.y) * Math.cos(view.p) * view.d)
    camera.lookAt(view.at); camera.setViewOffset(innerWidth, H, 0, lift, innerWidth, H)
    world.update(t, dt, view.at); renderer.render(scene, camera)
    for (const w of [me, mate]) {
      const [x, y, front] = toScreen(w.x, w.y + 2.25, w.z)
      w.tag.style.opacity = front && w.ready && !portrait && !sheetH ? 1 : 0
      w.tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`
    }
    const small = !portrait && !sheetH
    for (const [w, h] of [[family.kid, 1.95 * family.kid.size + .1], [family.cat, 1.05], [family.yami, .95]]) {
      if (!w.on) continue
      const [x, y, front] = toScreen(w.x, w.y + h, w.z), close = Math.hypot(w.x - me.x, w.z - me.z) < 3.4
      w.tag.style.opacity = front && small && close && !(w === family.kid && w.talk) ? 1 : 0; w.tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`
      if (w.say) { w.say.style.opacity = front && small && w.talk ? 1 : 0; w.say.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)` }
    }
    requestAnimationFrame(frame)
  }
  const size = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
  addEventListener('resize', size); size(); requestAnimationFrame(frame)

  const tagText = () => { mate.tag.textContent = mate.name + (mateOnline ? '' : ' · zzz'); mate.tag.classList.toggle('asleep', !mateOnline) }
  return {
    world, burst, floatText, PARTY,
    me: () => ({ x: me.x, z: me.z, sit: !!me.sit }),
    setState(s, animate) {
      const a = s.players[s.me], b = s.players[s.me === 'a' ? 'b' : 'a']
      me.char.dress(a); me.tag.textContent = a.name || ''; me.ready = !!a.name
      mate.ready = !!b.name; if (b.name) { mate.char.dress(b); mate.name = b.name; tagText() }
      family.set(s.family || {}, s.gift); got = s.shells; world.shells.forEach(h => { h.g.visible = !got.includes(h.n) }); world.flag.visible = s.unread > 0
      return world.setStars(s.stars, animate)
    },
    preview(look) { me.char.dress(look) },
    previewOf(who, look) { family.preview(who, look) },
    setPortrait(v, h, back) { // v: false, or who is posing: me, kid, cat
       spin = back ? 2.5 : 0; if (v && !portrait) { view.yaw = Math.round(view.yaw / (Math.PI * 2)) * Math.PI * 2; me.path = [] } portrait = v; sheetH = h },
    cheer() { me.cheer = 1.3; family.clap(); burst(me.x, 1.6, me.z, PARTY, 34) },
    visit(id) {
      const z = ZONES.find(q => q.id === id), far = id === 'castle'
      if (far) view.yaw = 0
      return peek = { x: z.at[0], z: z.at[1], y: far ? 3 : 0, dist: far ? 34 : 17, until: performance.now() + 3600 }
    },
    say(text) { family.talk(text); burst(family.kid.x, 1.1, family.kid.z, ['#f76b94', '#ffa9c4'], 8, { heart: true }) },
    call() { family.call(me.x + side * -.8, me.z + .6) },
    catHearts(gift) { const c = family.cat; burst(c.x, c.y + .9, c.z, gift ? PARTY : ['#f76b94', '#ffa9c4'], gift ? 18 : 7, { heart: !gift }) },
    hearts() { burst(me.x, 1.7, me.z, ['#f76b94', '#ffa9c4'], 14, { heart: true }) },
    mate: {
      online(v) { if (mateOnline !== v) { mateOnline = v; if (!v) { mate.path = []; mate.sit = null } if (mate.name) tagText() } },
      at(x, z) { if (!mate.sit && (Math.hypot(x - mate.x, z - mate.z) > 3 || !mate.path.length)) { mate.x = x; mate.z = z; mate.path = [] } },
      go(from, to) { if (Math.hypot(from[0] - mate.x, from[1] - mate.z) > 2) [mate.x, mate.z] = from; mate.sit = null; mate.path = world.route([mate.x, mate.z], to) },
      sit() { if (mate.sit) return; [mate.x, mate.z] = YAMI.seat[side < 0 ? 1 : 0]; sitDown(mate) },
      hearts() { burst(mate.x, 1.7, mate.z, ['#f76b94', '#ffa9c4'], 12, { heart: true }) },
      cheer() { mate.cheer = 1.3; family.clap(); burst(mate.x, 1.6, mate.z, PARTY, 26) },
    },
  }
}

// Wardrobe pictures: the player's own character wearing each item.
let studio
export function picture(look, slot) {
  if (!studio) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(200, 200, false)
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 30), char = makeCharacter(), sun = new THREE.DirectionalLight('#fff4e0', 2.1)
    sun.position.set(3, 5, 5); scene.add(new THREE.HemisphereLight('#ffffff', '#ffe0ea', 1.8), sun, char.root)
    studio = { r, scene, cam, char, saved: new Map() }
  }
  const key = JSON.stringify([look, slot]), { r, scene, cam, char, saved } = studio
  if (!saved.has(key)) {
    char.dress(look); char.phase = 0; char.update(1, 'idle'); const held = HELD.includes(look.equipped.back)
    char.root.rotation.y = held ? -.4 : slot === 'back' ? 2.5 : .32
    const [y, d] = ['balloon', 'umbrella'].includes(look.equipped.back) ? [1.4, 6] : ['latte', 'book'].includes(look.equipped.back) ? [.75, 4] : slot === 'hat' ? (look.species === 'bunny' ? [1.42, 4.3] : [1.22, 3.9]) : slot === 'body' ? [.85, 4.6] : [1.1, 5.3]
    cam.position.set(0, y + .35, d); cam.lookAt(0, y, 0); r.render(scene, cam); saved.set(key, r.domElement.toDataURL())
  }
  return saved.get(key)
}
