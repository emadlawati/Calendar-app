// The family at prayer: one picture, taken fresh so everyone looks the way they do on the island.
import * as THREE from 'three'
import { makeCharacter, makePet } from './character.js'
import { G, add, group, glow } from './kit.js'

const SKY = { fajr: ['#5d6bb0', '#f3b9c6'], dhuhr: ['#8fd0f5', '#e6f6ff'], maghrib: ['#5a4b94', '#f59a72'] }
const FLAT = [-Math.PI / 2, 0, 0]

/** A prayer mat with its arch towards the qibla (+z), and the turbah where the forehead rests. */
function mat(parent, x, z, c, edge, gold, s = 1) {
  const g = group(parent, [x, 0, z], 0, s)
  add(g, G.box(.92, 1.72, .03, .03), edge, [0, .02, 0], 1, FLAT); add(g, G.box(.8, 1.58, .03, .02), gold, [0, .025, 0], 1, FLAT); add(g, G.box(.75, 1.53, .03, .02), c, [0, .03, 0], 1, FLAT)
  const arch = (w, n) => G.shape('mihrab' + w, q => { q.moveTo(-w, -.62); q.lineTo(-w, .28); q.quadraticCurveTo(-w, .5, 0, .5 + w * .62); q.quadraticCurveTo(w, .5, w, .28); q.lineTo(w, -.62); q.closePath() }, .01, .004)
  add(g, arch(.3), gold, [0, .046, 0], 1, [Math.PI / 2, 0, 0]); add(g, arch(.27), edge, [0, .052, 0], 1, [Math.PI / 2, 0, 0])
  for (const e of [-1, 1]) for (let i = 0; i < 12; i++) add(g, G.box(.022, .085, .014, .005), '#fff6e6', [-.42 + i * .0765, .015, e * .895], 1, FLAT)
  const t = group(g, [0, .06, .5]) // pressed clay from Karbala
  add(t, G.cyl(.098, .105, .045, 28), '#b98d62', [0, .022, 0]); add(t, G.ring(.075, .008), '#9c7450', [0, .046, 0], 1, [Math.PI / 2, 0, 0]); add(t, G.star(), '#9c7450', [0, .046, 0], [.034, .034, .02], [Math.PI / 2, 0, 0])
  return g
}
const close = (p, line, k = 1) => p.eyes.forEach(e => { e.clear(); e.scale.setScalar(k); add(e, G.ring(.07, .014, Math.PI), line, [0, .015, .03], [1, .75, 1], [0, 0, Math.PI]) })
const lash = look => look.color === 'night' ? '#d9cbe4' : '#4a3040'
/** Hands raised for qunut, eyes lowered. */
function qunut(p, look) {
  p.phase = 0; p.update(0, 'idle')
  p.arms.forEach((a, k) => { const s = k ? 1 : -1; a.position.set(s * .2, .55, .3); a.rotation.set(-2.25, 0, s * .16) })
  p.head.rotation.set(.08, 0, 0); close(p, lash(look))
}
function catPrays(p, look) {
  p.phase = 0; for (let i = 0; i < 40; i++) p.update(0, 'sit', .2)
  p.head.rotation.set(.06, 0, 0); close(p, lash(look), .68)
  p.legs.slice(0, 2).forEach((l, n) => { l.position.y = .42; l.position.z = .22; l.rotation.set(-1.75, 0, n ? -.12 : .12) })
}
function room(scene, id) {
  const [top, low] = SKY[id]
  add(scene, G.box(12, 12, .1), '#f3dcc3', [0, -.06, 0], 1, FLAT)
  add(scene, G.box(12, 7, .1), '#fff1e2', [0, 3, -2.75]); add(scene, G.box(12, .34, .16, .04), '#eccfb0', [0, .16, -2.68])
  // Three arched windows onto the hour of the prayer
  const c = document.createElement('canvas'); c.width = 8; c.height = 128; const x = c.getContext('2d'), f = x.createLinearGradient(0, 0, 0, 128); f.addColorStop(0, top); f.addColorStop(1, low); x.fillStyle = f; x.fillRect(0, 0, 8, 128)
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace
  const arch = w => q => { q.moveTo(-w, 0); q.lineTo(-w, 1.25); q.quadraticCurveTo(-w, 1.7, 0, 1.7 + w * .5); q.quadraticCurveTo(w, 1.7, w, 1.25); q.lineTo(w, 0); q.closePath() }
  for (const at of [-1.75, 0, 1.75]) {
    const w = group(scene, [at, 1.42, -2.66], 0, .72)
    add(w, G.shape('prayframe', arch(.66), .08, .03), '#d9b877', [0, -.07, 0]).castShadow = false
    const s = new THREE.Shape(); arch(.56)(s); const pane = new THREE.ShapeGeometry(s, 16), uv = pane.attributes.uv, pos = pane.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, .5, pos.getY(i) / 2)
    const m = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ map })); m.position.z = .09; w.add(m)
    if (id !== 'dhuhr') for (const [a, b, r] of [[-.25, 1.4, .02], [.2, 1.6, .025], [.32, 1.05, .016], [-.1, 1.02, .015]]) add(w, G.ball(), glow('#fff8dc'), [a + at * .04, b, .1], r).castShadow = false
    if (id !== 'dhuhr' && !at) { add(w, G.ball(), glow('#fff3c4'), [.02, 1.35, .1], [.17, .17, .01]); add(w, G.ball(), glow(top), [.09, 1.4, .112], [.15, .15, .01]) }
    if (id === 'dhuhr') for (const [a, b] of [[-.2, .6], [0, .66], [.2, .6]]) add(w, G.ball(), glow('#ffffff'), [a, b + at * .1, .1], [.17, .11, .01])
  }
  for (const s of [-1, 1]) { const l = group(scene, [s * .875, 2.3, -2.2]); add(l, G.cyl(.012, .012, 2, 6), '#c9973f', [0, 1.2, 0]); add(l, G.cone(.16, .16, 8), '#c9973f', [0, .22, 0]); add(l, G.cyl(.13, .1, .26, 8), glow('#ffd98a'), [0, .02, 0]); add(l, G.cyl(.14, .14, .03, 8), '#c9973f', [0, .14, 0]); add(l, G.cyl(.1, .12, .05, 8), '#c9973f', [0, -.13, 0]); l.traverse(m => { m.castShadow = false }) }
}

/** f: { imad, budoor, kid, cat, memory }, each as the island keeps them. Gives back a picture address. */
export function prayingPicture(id, f, w = 960, h = 1120) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#fff1e2'); room(scene, id)
  const place = (made, look, x, z, y, size, colors, big) => { if (!look) return; made.dress(look); mat(scene, x, z, ...colors, big); made.root.position.set(x, .05, z + y); made.root.scale.setScalar(size); scene.add(made.root); (made.legs.length > 2 ? catPrays : qunut)(made, look) }
  const wear = (p, hat, body) => p && { species: p.species, color: p.color, look: p.look, equipped: { hat, body } }
  // Imad leads, and the others stand in one row behind him
  place(makeCharacter(), wear(f.imad, 'kumma', 'dishdasha'), 0, 1.75, -.3, 1, ['#2f8f83', '#1f6f68', '#f0cf86'], 1)
  place(makeCharacter(), wear(f.budoor, 'prayveil', 'praygown'), 1.14, -.75, -.3, .97, ['#d9688f', '#b8456f', '#ffe0a3'], 1)
  place(makeCharacter(), f.kid && { ...wear(f.kid, 'prayveilsmall', 'praygownsmall'), species: 'cat', small: true }, -1.08, -.75, -.24, f.kid?.size || .5, ['#a98fe0', '#8369c4', '#ffe9b0'], .8)
  place(makePet(), f.cat && { ...f.cat, collar: '#ee5d7c' }, -1.95, -.75, -.2, .98, ['#f0a24f', '#d17d2b', '#fff0c4'], .72)
  place(makePet(), f.memory, 2.02, -.75, -.2, .98, ['#6fa8dc', '#4b83bb', '#fff0c4'], .72)
  const warm = id === 'dhuhr' ? '#fff8ea' : id === 'fajr' ? '#ffeaf0' : '#ffe2c4', sun = new THREE.DirectionalLight(warm, 2)
  sun.position.set(-3, 6, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 })
  scene.add(sun, new THREE.HemisphereLight('#ffffff', '#ffe3d2', 1.55))
  const cam = new THREE.PerspectiveCamera(30, w / h, .1, 40); cam.position.set(0, 5.6, 9.4); cam.lookAt(0, .95, .1)
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.shadowMap.enabled = true
  r.render(scene, cam); const out = r.domElement.toDataURL('image/jpeg', .92); r.dispose(); r.forceContextLoss(); return out
}
