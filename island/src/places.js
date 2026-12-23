// The places beyond the island. Each is a small world of its own, centred on
// zero, built the first time someone goes there. W.at says where this phone is.
import * as THREE from 'three'
import { G, add, group, bake, mat, rng, ramp } from './kit.js'
import { landMesh, ratio, tree, palm, flower } from './world.js'
import { installRenovation } from './renovate.js'
import { installFarm } from './farm.js'
import { installPlay } from './play.js'
import { installGather } from './gather.js'
import { installFestive } from './festive.js'
import { souvenirModel } from './things.js'
import { SOUVENIRS, isOpen } from './catalog.js'

export const PLACES = [
  { id: 'home', stars: 0, name: 'Home', text: 'Come in and make it yours' },
  { id: 'newhouse', stars: 0, name: 'Our new house', text: 'Renovate it together, room by room' },
  { id: 'farm', stars: 0, name: 'Our farm', text: 'Raise animals together' },
  { id: 'play', stars: 0, name: "Yusr's playground", text: 'Swings, a slide and things to climb' },
  { id: 'table', stars: 0, name: 'Our table', text: 'The grill, a low table and a fire' },
  { id: 'grove', stars: 0, name: 'The wishing garden', text: 'Wishes on a tree, and little habits growing' },
  { id: 'den', stars: 0, name: 'Hobby room', text: 'Books, games, weights and the 3D printer' },
  { id: 'squ', stars: 4, name: 'SQU', text: 'The campus where it all began' },
  { id: 'bidbid', stars: 7, name: 'Bidbid', text: 'Palms, the fort, and feet in the falaj' },
  { id: 'wattayah', stars: 12, name: 'Wattayah', text: 'White houses under brown mountains' },
  { id: 'london', stars: 17, name: 'London', text: 'Light rain, red buses and good coffee' },
].filter(p => isOpen(p.id))
export const HOME = { // also the allow-list in src/lib/island.ts
  wall: { cream: '#fdf1df', blush: '#f9d3da', sky: '#cfe4f2', sage: '#cfdcc4', lilac: '#ddd2f0', clay: '#e3b49b' },
  floor: { oak: '#dfb98f', walnut: '#a67c5d', white: '#efe7de', slate: '#a9adb9' },
  sofa: { rose: '#ea8fa9', navy: '#5b6f9f', sage: '#92b08d', cream: '#f3e6d0', mustard: '#e5b65a' },
  rug: { pink: '#f7bccb', blue: '#a9cbe8', sand: '#ead6b4', green: '#b4d3ae', plum: '#a98bbd' },
  light: { day: '#ffffff', warm: '#ffe0b0', rosy: '#ffd0d8', stars: '#f6d3c4' },
}
const FIRST = { wall: 'cream', floor: 'oak', sofa: 'rose', rug: 'pink', light: 'warm' }
export const homeOf = h => ({ ...FIRST, ...h })
export const DRINKS = {
  latte: { name: 'Hot Spanish latte', a: 'a hot Spanish latte', steam: '#fff4e3' }, v60: { name: 'V60', a: 'a V60', steam: '#ffffff' },
  matcha: { name: 'Matcha', a: 'a matcha', steam: '#d5e8b8' }, karak: { name: 'Karak', a: 'a karak', steam: '#f6d2a6' },
}
const NIGHT = '#ffd58a'

export function installPlaces(stage, W) {
  const built = {}, C = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k)
  W.at = 'isle'; W.place = null

  const start = (id, o) => {
    const P = { id, g: group(stage), solids: [], anim: [], start: [0, 0], ...o }; P.g.visible = false
    P.nook = (key, o) => { W.nooks[key] = { place: id, ...o } }
    P.hit = (kind, x, y, z, r, data = {}) => W.hit(kind, x, y, z, r, { place: id, ...data })
    P.solid = (x, z, r) => P.solids.push({ x, z, r })
    P.block = (x0, z0, x1, z1, r = .5) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 1.1))); for (let i = 0; i <= n; i++) P.solid(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, r) }
    P.seat = (key, s, hx, hy, hz, r) => { W.seats[key] = { place: id, ...s }; P.hit('seat', hx, hy, hz, r, { key }) }
    P.lit = (day, night = NIGHT) => { const m = new THREE.MeshBasicMaterial({ color: day }); P.anim.push(() => m.color.set(day).lerp(new THREE.Color(night), W.night)); return m }
    return built[id] = P
  }
  const bench = (g, x, z, ry, c = '#c99a72') => {
    const b = group(g, [x, 0, z], ry)
    for (let i = 0; i < 3; i++) add(b, G.box(1.9, .07, .16, .03), c, [0, .42, -.18 + i * .19])
    for (let i = 0; i < 2; i++) add(b, G.box(1.9, .15, .06, .03), c, [0, .66 + i * .2, -.3])
    for (const s of [-.75, .75]) { add(b, G.box(.09, .42, .46, .03), '#6c6478', [s, .21, 0]); add(b, G.box(.08, .55, .06, .02), '#6c6478', [s, .65, -.34]) }
  }
  // Two people side by side on something that faces ry
  const pair = (x, z, ry, gap = .48, y = .3, out = .95) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = [-gap, gap].map(d => [x + d * c, z - d * s])
    return { at, face: [ry, ry], y, from: at.map(([a, b]) => [a + s * out, b + c * out]), view: { x, z: z + .2 }, kid: [x + s * 1.5 + c * 1.35, z + c * 1.5 - s * 1.35], lap: [x + s * .24, y + .17, z + c * .24, ry] }
  }
  // Two people lying side by side, heads to the wall, and the covers over them
  const sleepers = (x, z, gap, y) => ({ at: [[x - gap, z], [x + gap, z]], face: [0, 0], y, mode: 'lie', lap: [x, y + .3, z - .08, 0] })
  const covers = (P, key, x, z, gap, y, m) => { const c = [-gap, gap].map(d => { const q = add(P.g, G.ball(), m, [x + d, y, z], [.46, .37, .82]); q.visible = false; return q }); P.anim.push(() => c.forEach((q, n) => { q.visible = !!W.taken?.(key, n) })); return c }
  W.made = []
  const dock = (g, x, z) => { // planks out to a little sailing boat
    const s = group(g, [x, 0, z])
    for (let i = 0; i < 6; i++) add(s, G.box(1.1, .09, .34, .03), i % 2 ? '#dcae88' : '#e7bd98', [0, -.04, i * .38])
    for (const a of [-.52, .52]) for (const b of [.1, 1.8]) { add(s, G.cyl(.07, .08, .8, 8), '#fff3e6', [a, .05, b]); add(s, G.ball(), '#ffafc9', [a, .47, b], .1) }
    bake(s)
    const b = group(g, [x + 1.55, -.3, z + 1.4], .25)
    add(b, G.ball(), '#f58bb0', [0, .12, 0], [.62, .34, 1.15]); add(b, G.ball(), '#fff3e6', [0, .27, 0], [.52, .22, 1.02]); add(b, G.cyl(.04, .05, 2.1, 8), '#b58468', [0, 1.25, .1])
    add(b, G.shape('sail', q => { q.moveTo(0, 0); q.lineTo(0, 1.6); q.quadraticCurveTo(.95, .7, 1, 0); q.lineTo(0, 0) }, .04, .01), '#ffffff', [.03, .5, .1], 1, [0, -Math.PI / 2 + .3, 0]); add(b, G.heart(), '#f76b94', [-.12, .92, .52], .13, [0, -Math.PI / 2 + .3, 0])
    bake(b); return t => { b.position.y = -.3 + Math.sin(t * 1.3) * .05; b.rotation.z = Math.sin(t * .9) * .05 }
  }
  const outdoors = (id, top, o = {}) => {
    const L = { c: [0, 0], r: 12, ph: o.ph || 1 }, P = start(id, { land: L, start: [0, 7.4], ...o })
    P.inside = (x, z) => ratio(L, x, z) < .93
    P.g.add(landMesh(L, top)); P.anim.push(dock(P.g, .9, 10.4)); P.hit('exit', 2, .5, 11.6, 1.5, { to: [.9, 10] })
    return P
  }
  const hills = (g, list, dark, soft) => { const s = group(g); list.forEach(([x, z, r, h], i) => { add(s, new THREE.ConeGeometry(r, h, 7), i % 2 ? dark : soft, [x, h / 2 - 1.2, z], 1, [0, i * 1.3, 0]) }); s.traverse(m => { m.castShadow = false }); bake(s); s.children[0].castShadow = false }
  const lamp = (P, s, x, z, glass, c = '#5e6a78') => { add(s, G.cyl(.05, .09, 2.5, 8), c, [x, 1.25, z]); add(s, G.cone(.2, .16, 8), c, [x, 2.82, z]); add(P.g, G.ball(), glass, [x, 2.62, z], .15).castShadow = false; P.solid(x, z, .15) }

  // Rooms: walls only show from inside, so the camera always sees in
  const room = (id, w, d, h, o) => {
    const P = start(id, { indoor: true, start: [0, d / 2 - 1.1], ...o })
    P.inside = (x, z) => Math.abs(x) < w / 2 - .35 && z > -d / 2 + .35 && z < d / 2 - .25
    const own = c => new THREE.MeshToonMaterial({ color: c, gradientMap: ramp })
    P.wall = own(o.wall); P.floor = own(o.floor); P.planks = own(o.floor)
    const plane = (a, b, m, pos, rot) => { const q = add(P.g, new THREE.PlaneGeometry(a, b), m, pos, 1, rot); q.castShadow = false; return q }
    plane(w, h, P.wall, [0, h / 2, -d / 2], [0, 0, 0]); plane(d, h, P.wall, [-w / 2, h / 2, 0], [0, Math.PI / 2, 0]); plane(d, h, P.wall, [w / 2, h / 2, 0], [0, -Math.PI / 2, 0]); plane(w, h, P.wall, [0, h / 2, d / 2], [0, Math.PI, 0])
    add(P.g, G.box(w + .3, .3, d + .3, .1), P.floor, [0, -.16, 0])
    for (let i = 0; i < Math.floor(w / 1.1); i += 2) add(P.g, G.box(1.08, .02, d, .005), P.planks, [-w / 2 + .56 + i * 1.1, 0, 0])
    const s = group(P.g), T = o.trim
    add(s, G.box(w, .2, .08, .02), T, [0, .1, -d / 2 + .04]); for (const a of [-1, 1]) add(s, G.box(.08, .2, d, .02), T, [a * (w / 2 - .04), .1, 0])
    add(s, G.box(1.3, .05, .75, .02), o.mat, [0, .03, d / 2 - .5]); add(s, G.heart(), '#ffffff', [0, .055, d / 2 - .5], [.14, .14, .05], [-Math.PI / 2, 0, 0]); bake(s)
    P.hit('exit', 0, .1, d / 2 - .3, .75, { to: [0, d / 2 - .75], back: o.back })
    return P
  }

  const BUILD = {
    home() {
      const P = room('home', 9.4, 7, 3.3, { wall: HOME.wall.cream, floor: HOME.floor.oak, trim: '#fffaf2', mat: '#f58bb0', sky: '#f7dfe3' }), s = group(P.g)
      const sofa = new THREE.MeshToonMaterial({ gradientMap: ramp }), rug = sofa.clone(), pillow = sofa.clone(), sky = P.lit('#bfe6fb', '#39407f')
      // Window, with the real time of day in it
      add(P.g, G.box(1.9, 1.25, .04, .1), sky, [-1.7, 2.05, -3.46]).castShadow = false
      add(s, G.box(2.1, .1, .16, .03), '#fffaf2', [-1.7, 1.38, -3.42]); add(s, G.box(2.1, .1, .12, .03), '#fffaf2', [-1.7, 2.72, -3.42]); for (const x of [-2.7, -1.7, -.7]) add(s, G.box(.09, 1.3, .1, .03), '#fffaf2', [x, 2.05, -3.42])
      for (const x of [-2.95, -.45]) for (let i = 0; i < 3; i++) add(s, G.cyl(.09, .13, 1.75, 10), '#ffe6ec', [x + (i - 1) * .15, 1.95, -3.32])
      // Sofa
      const S = group(P.g, [-1.7, 0, -2.55])
      add(S, G.box(2.7, .42, 1, .14), sofa, [0, .3, 0]); add(S, G.box(2.7, .75, .34, .14), sofa, [0, .68, -.42]); for (const a of [-1, 1]) { add(S, G.box(.34, .62, 1.05, .14), sofa, [a * 1.3, .42, 0]); add(S, G.box(.42, .42, .16, .1), pillow, [a * .92, .74, -.14], 1, [-.25, 0, a * .12]) }
      P.block(-2.7, -2.7, -.7, -2.7, .55); P.seat('sofa', { ...pair(-1.7, -2.3, 0, .5, .3), from: [[-2.2, -1.5], [-1.2, -1.5]], kid: [-.2, -1.7] }, -1.7, .7, -2.5, 1.15)
      add(P.g, G.cyl(1.5, 1.5, .04, 40), rug, [-1.7, .02, -.4]); add(P.g, G.ring(1.42, .035), pillow, [-1.7, .035, -.4], [1, 1, .4], [Math.PI / 2, 0, 0])
      add(s, G.cyl(.5, .5, .07, 28), '#c99a72', [-1.7, .42, -.45]); for (let i = 0; i < 3; i++) add(s, G.cyl(.035, .045, .4, 8), '#a67c5d', [-1.7 + Math.cos(i * 2.1) * .32, .2, -.45 + Math.sin(i * 2.1) * .32]); P.solid(-1.7, -.45, .5)
      add(s, G.cyl(.07, .05, .1, 12), '#ffffff', [-1.5, .5, -.35]); add(s, G.cyl(.09, .13, .12, 12), '#c98a4b', [-1.92, .51, -.5]); add(s, G.cone(.09, .12, 12), '#ffd05c', [-1.92, .62, -.5], 1, [Math.PI, 0, 0])
      const smoke = [0, 1, 2, 3].map(() => { const m = add(P.g, G.ball(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }), [0, 0, 0], .05); m.castShadow = false; return m }) // bakhoor on Fridays, or whenever it is lit
      P.hit('bakhoor', -1.92, .6, -.5, .34, { to: [-2.3, .45] })
      P.anim.push(t => { const on = new Date().getDay() === 5; smoke.forEach((m, i) => { const k = (t * .22 + i / 4) % 1; m.visible = on || W.incense > performance.now(); m.position.set(-1.92 + Math.sin(k * 7 + i) * .09, .7 + k * 1.1, -.5); m.scale.setScalar(.03 + k * .1); m.material.opacity = .4 * (1 - k) }) })
      // Bed, cot
      add(s, G.box(2.1, .35, 2.5, .1), '#c99a72', [3.35, .24, -2.1]); add(s, G.box(2.1, 1.2, .16, .2), '#c99a72', [3.35, .75, -3.35]); add(s, G.box(1.96, .26, 2.36, .12), '#fffdf8', [3.35, .48, -2.08]); add(P.g, G.box(2.04, .16, 1.6, .08), pillow, [3.35, .6, -1.68])
      for (const a of [-.48, .48]) add(s, G.box(.78, .2, .46, .1), '#ffffff', [3.35 + a, .68, -2.95], 1, [-.25, 0, 0])
      P.block(2.7, -2.9, 2.7, -1.2, .5); P.block(4, -2.9, 4, -1.2, .5)
      P.seat('bed', { ...sleepers(3.35, -1.62, .52, .5), from: [[1.75, -1.1], [3.1, -.25]], view: { x: 2.5, z: -1.4 }, kid: [2.2, -.1] }, 3.35, .75, -2, 1.15); covers(P, 'bed', 3.35, -1.72, .52, .51, pillow)
      for (const x of [.35, 1.55]) { add(s, G.box(.07, .85, .9, .03), '#fffaf2', [x, .45, -2.95]) } for (let i = 0; i < 7; i++) add(s, G.cyl(.022, .022, .6, 6), '#fffaf2', [.45 + i * .167, .5, -2.52]); add(s, G.box(1.24, .07, .06, .02), '#fffaf2', [.95, .84, -2.52]); add(s, G.box(1.15, .2, .8, .06), '#ffe1ea', [.95, .32, -2.95]); add(s, G.ball(), '#c9a07c', [.52, .54, -3.2], .13); add(s, G.ball(), '#c9a07c', [.52, .71, -3.18], .1); for (const a of [-.07, .07]) add(s, G.ball(), '#c9a07c', [.52 + a, .8, -3.18], .04)
      P.block(.6, -2.95, 1.3, -2.95, .5); P.nook('cot', { from: [.95, -1.95], at: [.62, .47, -2.92, -Math.PI / 2], mode: 'lie' }); P.hit('nook', .95, .6, -2.9, .7, { nook: 'cot', to: [.95, -1.85] })
      // Books, wardrobe, paint
      const B = group(s, [-4.42, 0, -.4], Math.PI / 2), R = rng(5)
      add(B, G.box(2, 2.2, .12, .03), '#b98a62', [0, 1.1, -.14]); for (const x of [-1, 1]) add(B, G.box(.08, 2.25, .42, .02), '#c99a72', [x, 1.12, .02]); for (let y = 0; y < 5; y++) { add(B, G.box(2, .07, .42, .02), '#c99a72', [0, .08 + y * .54, .02]); if (y < 4) for (let x = -.88; x < .8;) { const w = .07 + R() * .06, h = .28 + R() * .14; if (R() > .12) add(B, G.box(w, h, .26, .01), ['#ee7f92', '#7fa9d8', '#8fc4a0', '#f0c066', '#b79adb', '#fff4e3'][Math.floor(R() * 6)], [x, .12 + y * .54 + h / 2, .04]); x += w + .015 } }
      P.block(-4.35, -1.3, -4.35, .5, .4); P.hit('books', -4.3, 1.1, -.4, 1, { to: [-3.4, -.4] })
      const D = group(s, [4.35, 0, .9], -Math.PI / 2); add(D, G.box(1.9, 2.4, .7, .08), '#fff6ea', [0, 1.2, 0]); for (const x of [-.47, .47]) { add(D, G.box(.86, 2.1, .06, .05), '#ffe1ea', [x, 1.22, .36]); add(D, G.ball(), '#ffd05c', [x * .25, 1.2, .43], .05) } add(D, G.heart(), '#f58bb0', [0, 2.52, .3], .12)
      P.block(4.3, .2, 4.3, 1.6, .5); P.hit('wardrobe', 4.2, 1.2, .9, 1.05, { to: [3.2, .9] })
      add(s, G.cyl(.24, .2, .4, 16), '#8cc9ee', [-3.7, .2, 1.9]); add(s, G.cyl(.21, .21, .03, 16), '#f58bb0', [-3.7, .4, 1.9]); add(s, G.cyl(.03, .03, .6, 6), '#c99a72', [-3.6, .6, 1.9], 1, [0, 0, -.4]); for (const x of [-.4, .4]) add(s, G.cyl(.03, .03, 1.5, 6), '#c99a72', [-3.95 + x * .7, .75, 1.35], 1, [-.12, 0, -x * .25]); add(s, G.box(.7, .85, .05, .02), '#ffffff', [-3.95, 1.05, 1.42], 1, [-.12, 0, 0])
      ;['#f9d3da', '#cfe4f2', '#cfdcc4', '#e5b65a'].forEach((c, i) => add(s, G.box(.26, .32, .02, .02), c, [-4.1 + (i % 2) * .3, 1.24 - (i >> 1) * .37, 1.47], 1, [-.12, 0, 0]))
      P.solid(-3.85, 1.6, .5); P.hit('paint', -3.8, .8, 1.6, .75, { to: [-2.9, 2] })
      // Pictures, plant
      W.furnish(P, s)
      add(s, G.cyl(.25, .2, .42, 16), '#fff3e6', [-4.1, .21, -2.9]); for (let i = 0; i < 8; i++) add(s, G.ball(), i % 2 ? '#7fbf8a' : '#98d29a', [-4.1 + Math.cos(i * .8) * .25, .85 + (i % 3) * .2, -2.9 + Math.sin(i * .8) * .2], [.1, .34, .06], [0, -i * .8, .5]); P.solid(-4.1, -2.9, .35)
      const bulbs = [...Array(26)].map((_, i) => { const m = add(P.g, G.ball(), new THREE.MeshBasicMaterial(), [-4.5 + i * .36, 3.05 - Math.abs(Math.sin(i * .5)) * .22, -3.38], .05); m.castShadow = false; return m }); P.anim.push(t => bulbs.forEach((b, i) => b.material.color.set('#fff0c0').lerp(new THREE.Color(['#ff9dbe', '#9adcf5', '#c8aef5'][i % 3]), .5 + .5 * Math.sin(t * 1.2 + i))))
      bake(s)
      // Made from the farm's wool
      const throwOver = group(P.g, [-2.55, 0, -2.55]), yarn = group(P.g, [-.35, .15, -1.15])
      add(throwOver, G.box(.62, .07, 1.04, .03), '#fff3df', [0, .54, 0]); add(throwOver, G.box(.62, .5, .07, .03), '#fff3df', [0, .34, .5]); for (let i = 0; i < 3; i++) add(throwOver, G.box(.63, .035, .08, .01), '#f58bb0', [0, .22 + i * .13, .5]); for (let i = 0; i < 6; i++) add(throwOver, G.cyl(.018, .018, .1, 6), '#fff3df', [-.26 + i * .104, .06, .5])
      add(yarn, G.ball(), '#8cc9ee', [0, 0, 0], .16); for (let i = 0; i < 4; i++) add(yarn, G.ring(.155, .012), '#6fb1dc', [0, 0, 0], 1, [i * .8, i * .6, 0]); add(yarn, G.cyl(.01, .01, .5, 6), '#6fb1dc', [.32, -.13, .1], 1, [0, .3, Math.PI / 2]); bake(throwOver); bake(yarn)
      P.paint = h => { throwOver.visible = W.made.includes('blanket'); yarn.visible = W.made.includes('yarn'); const c = homeOf(h); P.wall.color.set(HOME.wall[c.wall]); P.floor.color.set(HOME.floor[c.floor]); P.planks.color.copy(C(HOME.floor[c.floor], '#6b4634', .1)); sofa.color.set(HOME.sofa[c.sofa]); pillow.color.copy(C(HOME.sofa[c.sofa], '#ffffff', .5)); rug.color.set(HOME.rug[c.rug]); bulbs.forEach(b => { b.visible = c.light === 'stars' })
        P.room = { hemi: [HOME.light[c.light], c.light === 'day' ? 1.9 : c.light === 'stars' ? 1.3 : 1.65], sun: [HOME.light[c.light], c.light === 'stars' ? .8 : 1.6] }; W.relight() }
      return P
    },
    squ() {
      const P = outdoors('squ', ['#eee0c6', '#ecdcc0', '#dcd9ac', '#bfd79f', '#a9cd92', '#98c086'], { ph: 1.7 }), s = group(P.g), glass = P.lit('#a8d3df'), W1 = '#fbf3e4', W2 = '#ecdcc0', TEAL = '#5aa7a3', R = rng(9)
      hills(P.g, [[-15, -19, 7, 8], [-7, -22, 8, 10], [2, -23, 7, 8.5], [10, -21, 8, 9.5], [17, -18, 6, 7]], '#c9a891', '#d6b8a0')
      for (let i = 0; i < 15; i++) for (const x of [-.62, .62]) add(s, G.box(1.18, .05, 1.1, .03), (i + (x > 0)) % 2 ? '#f7ecd8' : '#e9d8bb', [x, .01, 8.6 - i * 1.16])
      const arcade = (x, z, ry, n, step = 1.5) => { const a = group(s, [x, 0, z], ry), w = n * step
        for (let i = 0; i <= n; i++) add(a, G.box(.26, 1.7, .26, .04), W1, [-w / 2 + i * step, .85, 0])
        for (let i = 0; i < n; i++) { add(a, G.shape('arch', q => { q.moveTo(-.76, 0); q.lineTo(-.76, .95); q.lineTo(.76, .95); q.lineTo(.76, 0); q.lineTo(.6, 0); q.absarc(0, 0, .6, 0, Math.PI, false); q.lineTo(-.76, 0) }, .22, .01), W1, [-w / 2 + (i + .5) * step, 1.6, 0]) }
        add(a, G.box(w + .5, .16, 1.7, .04), W2, [0, 2.6, -.6]); return a }
      for (const m of [-1, 1]) { // the two long buildings either side of the walk
        add(s, G.box(2.6, 4.2, 8.6, .06), W1, [m * 6.6, 2.1, -2.6]); add(s, G.box(2.9, .22, 8.9, .05), W2, [m * 6.6, 4.25, -2.6]); arcade(m * 4.2, -2.6, m * -Math.PI / 2, 5)
        for (let i = 0; i < 5; i++) { add(P.g, G.box(.06, .85, .62, .02), glass, [m * 5.28, 3.35, -5.6 + i * 1.5]).castShadow = false; add(s, G.box(.09, .1, .8, .02), TEAL, [m * 5.27, 2.86, -5.6 + i * 1.5]) }
        P.block(m * 6.2, -6.4, m * 6.2, 1.2, .8); for (let i = 0; i <= 5; i++) P.solid(m * 4.2, -6.35 + i * 1.5, .2)
        for (const z of [3.6, 6]) { palm(s, m * 3.9, z, .95, m > 0 ? Math.PI : 0); P.solid(m * 3.9, z, .3); P.hit('tree', m * 3.2, 2.4, z, .9, { color: '#a5deb0', h: 2.6 }) }
        bench(s, m * 2.35, 3.2 - (m > 0 ? 1 : 0) * 0, m * -Math.PI / 2 + m * .9)
      }
      P.seat('bench1', pair(-2.35, 3.2, Math.PI / 2 - .9), -2.35, .6, 3.2, .85); P.seat('bench2', pair(2.35, 3.2, -Math.PI / 2 + .9), 2.35, .6, 3.2, .85); P.solid(-2.35, 3.2, .55); P.solid(2.35, 3.2, .55)
      // Library and clock tower at the end of the walk
      add(s, G.box(8, 3.4, 2, .06), W1, [0, 1.7, -9.4]); add(s, G.box(8.3, .22, 2.3, .05), W2, [0, 3.45, -9.4]); arcade(0, -7.7, 0, 5); P.block(-4, -8.8, 4, -8.8, .8); for (let i = 0; i <= 5; i++) P.solid(-3.75 + i * 1.5, -7.7, .2)
      add(s, G.box(1.7, 7.4, 1.7, .08), W1, [0, 3.7, -9.6]); for (const y of [4.4, 7.4]) add(s, G.box(1.95, .2, 1.95, .05), TEAL, [0, y, -9.6]); add(s, G.lathe([[0, 1.2], [.35, 1.05], [.68, .6], [.72, .1], [.66, 0]]), TEAL, [0, 7.5, -9.6]); add(s, G.ball(), '#ffd05c', [0, 8.8, -9.6], .1)
      add(s, G.cyl(.62, .62, .08, 30), '#ffffff', [0, 6, -8.72], 1, [Math.PI / 2, 0, 0]); add(s, G.ring(.62, .05), TEAL, [0, 6, -8.68])
      const hands = [[.38, .06], [.52, .04]].map(([l, w]) => { const h = group(P.g, [0, 6, -8.64]); add(h, G.box(w, l, .03, .01), '#54506e', [0, l / 2, 0]); return h }); P.anim.push(() => { const d = new Date(), m = d.getMinutes() / 60; hands[1].rotation.z = -m * Math.PI * 2; hands[0].rotation.z = -(d.getHours() % 12 + m) / 12 * Math.PI * 2 })
      // A plain door
      add(s, G.box(1.02, 1.86, .1, .02), '#cfc3b2', [6.6, .93, 1.74]); add(s, G.box(.84, 1.74, .1, .02), '#a79c94', [6.6, .87, 1.78]); add(s, G.ball(), '#efe6da', [6.88, .85, 1.86], .04); P.hit('door', 6.6, .95, 1.8, .85, { to: [6.6, 2.75] })
      for (let i = 0; i < 26; i++) { const x = (R() > .5 ? 1 : -1) * (2.4 + R() * 6), z = 4.6 + R() * 4; if (Math.hypot(x, z) < 9 && Math.abs(Math.abs(x) - 3.9) > .5) flower(s, x, z, ['#ffffff', '#ffc5da', '#fff0a8'][i % 3], .7) }
      bake(s); return P
    },
    quiet() { // reached through the plain door; never named anywhere
      const P = room('quiet', 7.6, 6.6, 3.1, { wall: '#6d648f', floor: '#4e4a68', trim: '#857ba6', mat: '#8d82b4', sky: '#2b2742', back: 'squ', arrive: [6.6, 2.9] }), s = group(P.g)
      P.room = { hemi: ['#b9a9f2', 1.35], sun: ['#ffd9b5', .75] }
      const screen = add(P.g, G.box(4.3, 1.9, .05, .06), new THREE.MeshBasicMaterial(), [0, 1.85, -3.2]); screen.castShadow = false
      add(s, G.box(4.55, 2.15, .06, .08), '#2f2b45', [0, 1.85, -3.26]); add(s, G.box(4.4, .4, .5, .06), '#5a5279', [0, .2, -2.95]); P.block(-2, -3, 2, -3, .45)
      for (const x of [-2.75, 2.75]) { add(s, G.box(.5, 1.5, .45, .06), '#3a3553', [x, .75, -2.95]); for (const y of [.5, 1.05]) add(s, G.cyl(.15, .15, .03, 18), '#5a5279', [x, y, -2.71], 1, [Math.PI / 2, 0, 0]); P.solid(x, -2.95, .4) }
      const A = ['#ffc9b0', '#f3a9c0', '#b8a6ee', '#8fb8ea'].map(c => new THREE.Color(c)); const glowing = new THREE.PointLight('#ffc9b0', 9, 9, 1.6); glowing.position.set(0, 1.8, -1.9); P.g.add(glowing)
      P.anim.push(t => { const k = t * .09 % 4, i = Math.floor(k); screen.material.color.copy(A[i]).lerp(A[(i + 1) % 4], k - i); glowing.color.copy(screen.material.color) })
      for (const [z, xs] of [[-1.5, [-2.75, -1.8, 1.8, 2.75]], [.75, [-2.95, 2.95]]]) for (const x of xs) { const c = group(s, [x, 0, z], Math.PI); add(c, G.box(.74, .3, .66, .1), '#a2546f', [0, .34, .02]); add(c, G.box(.74, .74, .2, .1), '#b5627e', [0, .66, -.3]); for (const a of [-.4, .4]) add(c, G.box(.1, .5, .6, .04), '#5a3a4e', [a, .36, 0]); P.solid(x, z, .45) }
      const S = group(s, [0, 0, .75], Math.PI); add(S, G.box(2.1, .36, .95, .14), '#a2546f', [0, .28, 0]); add(S, G.box(2.1, .55, .26, .12), '#b5627e', [0, .52, -.4]); for (const a of [-1, 1]) add(S, G.box(.26, .5, .95, .1), '#b5627e', [a * 1.02, .4, 0]); P.block(-.7, .8, .7, .8, .5)
      P.seat('sofa2', { at: [[-.46, .6], [.46, .6]], face: [Math.PI + .12, Math.PI - .12], y: .26, from: [[-.46, -.35], [.46, -.35]], view: { x: 0, z: -.4 }, kid: [1.5, .1], kidFace: Math.PI }, 0, .6, .75, .95)
      const dust = [...Array(18)].map(() => { const m = add(P.g, G.ball(), new THREE.MeshBasicMaterial({ color: '#fff0dc', transparent: true }), [0, 0, 0], .016); m.castShadow = false; return m }); P.anim.push(t => dust.forEach((m, i) => { const k = (t * .03 + i * .137) % 1; m.position.set(Math.sin(i * 5 + t * .1) * (.4 + k * 1.5), 2.6 - k * .9 + Math.sin(t * .3 + i) * .2, 1.4 - k * 4.4); m.material.opacity = .25 + .3 * Math.sin(t * .7 + i) }))
      bake(s); return P
    },
    bidbid() {
      const P = outdoors('bidbid', ['#e9d9ae', '#dfd8a2', '#c6d596', '#acd08c', '#9ac682', '#8cb978'], { ph: 3 }), s = group(P.g), T1 = '#dcb58a', T2 = '#cda277', R = rng(21), win = P.lit('#7d5b46')
      hills(P.g, [[-16, -17, 7, 9], [-8, -21, 8, 12], [1, -23, 8, 10], [10, -21, 9, 13], [18, -16, 7, 9]], '#b58c74', '#c69e84')
      // The fort
      const crown = (x, y, z, r, n) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; add(s, G.box(.34, .4, .26, .05), T1, [x + Math.sin(a) * r, y, z + Math.cos(a) * r], 1, [0, a, 0]) } }
      for (const [x, z, r, h] of [[-7, -5.6, 1.75, 4.4], [-1.9, -7.2, 1.25, 3.3]]) { add(s, G.cyl(r * .9, r * 1.08, h, 26), T1, [x, h / 2, z]); add(s, G.cyl(r, r * .97, .24, 26), T2, [x, h - .1, z]); crown(x, h + .18, z, r * .88, r > 1.5 ? 12 : 9); P.solid(x, z, r * 1.08); for (let i = 0; i < 3; i++) { const a = -.7 + i * .7; add(P.g, G.box(.2, .42, .06, .06), win, [x + Math.sin(a) * r * .97, h * .62, z + Math.cos(a) * r * .97], 1, [0, a, 0]).castShadow = false } }
      const Fw = group(s, [-4.4, 0, -6.4], .3); add(Fw, G.box(4.4, 2.3, .6, .06), T1, [0, 1.15, 0]); for (let i = 0; i < 8; i++) add(Fw, G.box(.34, .36, .5, .05), T1, [-1.95 + i * .56, 2.45, 0]); add(Fw, G.box(1.3, 1.75, .12, .5), T2, [0, .85, .3]); add(Fw, G.box(1.02, 1.55, .14, .42), '#8a5c43', [0, .76, .34]); for (let i = 0; i < 6; i++) add(Fw, G.ball(), '#e0b15c', [i % 2 ? .25 : -.25, .4 + (i >> 1) * .36, .43], .035); P.block(-6, -5.9, -2.9, -6.9, .5)
      // Wadi pool feeding the falaj
      const water = new THREE.MeshToonMaterial({ color: '#7fd2d8', gradientMap: ramp })
      add(P.g, G.cyl(2, 2, .06, 34), water, [4.4, .03, -6.2], [1, 1, .72]); for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283; if (Math.abs(a - 1.75) < .25) continue; add(s, G.ball(), ['#dcc6ac', '#cbb196', '#eadbc4'][i % 3], [4.4 + Math.cos(a) * 2.1, .06, -6.2 + Math.sin(a) * 1.55], [.42, .3 + R() * .22, .36], [0, i, 0]) } P.solid(4.4, -6.2, 1.9); P.hit('water', 4.4, .2, -6.2, 1.5, { gap: 2.7 })
      add(P.g, G.box(.72, .05, 10, .02), water, [4, .07, -.1]); for (const x of [3.52, 4.48]) for (let i = 0; i < 13; i++) add(s, G.box(.26, .24, .76, .05), i % 2 ? '#e3d0b4' : '#d6bf9f', [x, .1, -4.75 + i * .78]); add(s, G.box(1.2, .24, .26, .05), '#d6bf9f', [4, .1, 5]); P.block(4, -4.6, 4, 4.9, .48)
      const drift = [...Array(9)].map(() => { const m = add(P.g, G.ball(), '#e2fbfb', [0, 0, 0], [.16, .012, .05]); m.castShadow = false; return m }); P.anim.push(t => drift.forEach((m, i) => { const k = (t * .1 + i / 9) % 1; m.position.set(4 + Math.sin(i * 4 + k * 9) * .2, .1, -4.9 + k * 9.7) }))
      P.seat('falaj', { at: [[3.42, 1], [3.42, 2.1]], face: [Math.PI / 2 - .35, Math.PI / 2 - .35], y: .16, from: [[2.95, 1], [2.95, 2.1]], view: { x: 3.4, z: 1.7 }, kid: [2.7, 3.2], kidFace: 1 }, 3.7, .3, 1.55, .95)
      for (const [x, z, k, a] of [[6.1, -2.8, 1.15, 0], [7.6, .4, 1, 2], [6, 2.6, 1.2, 1], [7.7, 4.3, .9, 3], [-7.6, 1.6, 1.1, .5], [-5.6, 4.6, .95, -.4], [-8.4, -1.6, .9, 1.4], [1, -4.4, 1.05, 2.6]]) { palm(s, x, z, k, a); const c = Math.cos(-a), n = Math.sin(-a), bx = x + .7 * k * c, bz = z + .7 * k * n; for (let i = 0; i < 9; i++) add(s, G.ball(), i % 2 ? '#e08a3c' : '#c96a34', [bx + Math.cos(i * 2.4) * .3 * k, (2.3 - (i % 3) * .13) * k, bz + Math.sin(i * 2.4) * .3 * k], .09 * k); P.solid(x, z, .32); P.hit('dates', bx, 2 * k, bz, .95 * k, { to: [x - .3, z + 1] }) }
      const goat = group(P.g, [-2.6, 0, 3.4], .8); add(goat, G.ball(), '#fffaf2', [0, .42, 0], [.22, .21, .34]); add(goat, G.ball(), '#8a6a55', [0, .46, -.14], [.225, .2, .22]); add(goat, G.ball(), '#fffaf2', [0, .72, .34], [.14, .15, .18]); for (const a of [-1, 1]) { add(goat, G.ball(), '#8a6a55', [a * .16, .74, .28], [.08, .04, .05], [0, 0, a * -.5]); add(goat, G.cone(.03, .16, 8), '#cbb196', [a * .05, .9, .28], 1, [-.4, 0, 0]); add(goat, G.ball(), '#4a3040', [a * .09, .76, .46], .022); for (const z of [-.18, .18]) add(goat, G.cyl(.04, .035, .28, 8), '#fffaf2', [a * .12, .15, z]) } bake(goat); P.solid(-2.6, 3.4, .4); P.hit('goat', -2.6, .5, 3.4, .6, { gap: .95 }); P.anim.push(t => { goat.rotation.x = Math.max(0, Math.sin(t * .6)) * .14; goat.rotation.y = .8 + Math.sin(t * .23) * .5 })
      for (let i = 0; i < 40; i++) { const x = R() * 16 - 8, z = R() * 11 - 3; if (Math.hypot(x, z) < 8.8 && Math.abs(x - 4) > 1 && Math.abs(x) > 1) add(s, G.cone(.045, .24, 5), '#86b878', [x, .1, z], 1, [0, 0, R() * .5 - .25]) }
      bake(s); return P
    },
    wattayah() {
      const P = outdoors('wattayah', ['#efdfc2', '#eddcbd', '#ead6b4', '#e6d0ab', '#dfc79f', '#d6bc92'], { ph: .3 }), s = group(P.g), win = P.lit('#8fb7c9'), warm = P.lit('#fff3d8')
      hills(P.g, [[-14, -13, 6, 9], [-8.5, -16, 6.5, 12.5], [-1, -17.5, 7, 11], [6.5, -16.5, 7, 14], [14, -13.5, 6.5, 10], [19, -9, 5, 7], [-19, -9, 5, 7]], '#a37a62', '#b78d72')
      add(s, G.box(3, .04, 17, .02), '#a9a4ad', [0, .01, .6]); for (let i = 0; i < 8; i++) add(s, G.box(.12, .02, .9, .01), '#ffffff', [0, .035, 8 - i * 2.1])
      const house = (x, z, w, h, d, ry, tint = '#fffdf8') => { const g = group(s, [x, 0, z], ry), n = Math.max(1, Math.round(w / 1.1)); add(g, G.box(w, h, d, .06), tint, [0, h / 2, 0]); add(g, G.box(w + .16, .22, d + .16, .05), '#fffdf8', [0, h + .06, 0]); for (let i = 0; i < n + 1; i++) add(g, G.box(.18, .22, .18, .04), '#fffdf8', [-w / 2 + .1 + i * (w - .2) / n, h + .26, d / 2])
        const m = group(P.g, [x, 0, z], ry); for (let f = 0; f < Math.floor(h / 1.5); f++) for (let i = 0; i < n; i++) { if (!f && !i) continue; add(g, G.box(.56, .82, .05, .26), '#e8d6b8', [(i - (n - 1) / 2) * 1.05, 1 + f * 1.45, d / 2 + .01]); add(m, G.box(.42, .66, .05, .2), win, [(i - (n - 1) / 2) * 1.05, 1 + f * 1.45, d / 2 + .035]).castShadow = false }
        add(g, G.box(.62, 1.15, .06, .25), '#7a9e9a', [-(n - 1) / 2 * 1.05, .58, d / 2 + .03]); const c = Math.cos(ry), q = Math.sin(ry); P.block(x - (w / 2 - .5) * c, z + (w / 2 - .5) * q, x + (w / 2 - .5) * c, z - (w / 2 - .5) * q, d / 2 + .1) }
      house(-5.2, -1.6, 2.6, 3.1, 2, .5); house(-6.2, -5.2, 3, 4.5, 2.2, .35, '#fbf1e0'); house(-2.9, -7.2, 2.4, 3, 2, .12); house(5.4, -1.9, 2.7, 3.3, 2, -.5, '#fbf1e0'); house(6.4, -5.6, 2.8, 4.8, 2.2, -.35); house(-7.6, 1.9, 2.2, 2.4, 1.8, .75, '#fbf1e0')
      // A small mosque at the end of the street
      const M = group(s, [2.2, 0, -8.2]); add(M, G.box(3, 2.1, 2.2, .06), '#fffdf8', [0, 1.05, 0]); add(M, G.lathe([[0, 1.45], [.2, 1.25], [.72, .85], [.92, .35], [.8, 0]]), '#6fb0b5', [0, 2.15, 0]); add(M, G.ball(), '#ffd05c', [0, 3.7, 0], .08); add(M, G.cyl(.26, .32, 4.6, 14), '#fffdf8', [2, 2.3, .2]); add(M, G.cyl(.42, .36, .16, 14), '#e8d6b8', [2, 3.7, .2]); add(M, G.cone(.3, .7, 14), '#6fb0b5', [2, 4.95, .2]); add(M, G.box(.8, 1.4, .06, .38), '#e8d6b8', [0, .7, 1.11]); P.block(.9, -8.2, 4.3, -8.2, 1)
      // Karak from the cafeteria window
      const K = group(s, [5.6, 0, 2.7], -.75); add(K, G.box(2.5, 2.3, 1.6, .06), '#ffe6c2', [0, 1.15, 0]); add(K, G.box(1.6, .1, .5, .03), '#c99a72', [0, 1, .95]); add(P.g, G.box(1.5, .8, .05, .03), warm, [5.6 - .82 * Math.sin(.75), 1.5, 2.7 + .82 * Math.cos(.75)], 1, [0, -.75, 0]).castShadow = false
      for (let i = 0; i < 6; i++) add(K, G.box(.42, .06, .8, .02), i % 2 ? '#ffffff' : '#e2605f', [-1.05 + i * .42, 2.12, 1.1], 1, [.35, 0, 0]); for (let i = 0; i < 3; i++) { add(K, G.cyl(.07, .055, .15, 12), '#d99a5b', [-.4 + i * .24, 1.13, 1]) } add(K, G.lathe([[.06, .3], [.16, .22], [.2, .08], [.15, 0]]), '#8f98a8', [.5, 1.05, .95]); P.block(5, 2.2, 6.3, 3.3, .9); P.hit('karak', 5.1, 1.3, 3.2, 1.15, { to: [4.3, 4] })
      for (const [x, z] of [[-1.9, 4.6], [1.9, 1], [-1.9, -2.4], [1.9, -5.4]]) lamp(P, s, x, z, warm, '#8d97a6')
      bench(s, -4.2, 3.4, .55, '#c08a63'); P.solid(-4.2, 3.4, .55); P.seat('street', pair(-4.2, 3.4, .55), -4.2, .6, 3.4, .9)
      for (const [x, z, k, a] of [[-7, 5.4, .9, 2.6], [3.4, 7, .95, .4], [3.3, -3.6, .85, 2]]) { palm(s, x, z, k, a); P.solid(x, z, .3) }
      // A small white car
      const V = group(s, [1, 0, -1.6]); add(V, G.box(1, .46, 2, .16), '#f7f7fa', [0, .46, 0]); add(V, G.box(.86, .4, 1.05, .16), '#a9c6d4', [0, .84, -.1]); add(V, G.box(.88, .1, .9, .05), '#f7f7fa', [0, 1.05, -.1]); for (const x of [-.48, .48]) for (const z of [-.62, .62]) add(V, G.cyl(.2, .2, .14, 16), '#54506e', [x, .22, z], 1, [0, 0, Math.PI / 2]); P.block(1, -2.2, 1, -1, .6)
      bake(s); return P
    },
    london() {
      const P = outdoors('london', ['#c9c6cf', '#c5c2cc', '#c1bec8', '#a9c49a', '#9ab98c', '#8dad80'], { ph: 2.3, mist: ['#aab4c6', .5] }), s = group(P.g), win = P.lit('#c4d6e2'), warm = P.lit('#ffe9bf', '#ffcf7a'), RED = '#d8434e', BR = '#b97a66', R = rng(3)
      for (let i = 0; i < 11; i++) for (let j = 0; j < 9; j++) if (Math.hypot(i - 5, j - 4) < 5.6 && (i + j) % 2) add(s, G.box(1.24, .02, 1.24, .01), '#d5d2da', [(i - 5) * 1.25, .005, (j - 4) * 1.25])
      add(s, G.box(16, .03, 2.7, .02), '#8b8a98', [0, .02, -4]); for (let i = 0; i < 7; i++) add(s, G.box(1, .02, .1, .01), '#ffffff', [-6.6 + i * 2.2, .04, -4])
      // Clock tower
      add(s, G.box(1.7, 7.2, 1.7, .06), '#dcbf92', [2.6, 3.6, -8]); for (let i = 0; i < 4; i++) add(s, G.box(1.82, .12, 1.82, .03), '#c7a676', [2.6, 1.4 + i * 1.35, -8]); add(s, G.box(2, 1.7, 2, .08), '#e9cf9f', [2.6, 7.4, -8]); add(P.g, G.cyl(.68, .68, .06, 30), warm, [2.6, 7.4, -6.97], 1, [Math.PI / 2, 0, 0]); add(s, G.ring(.7, .06), '#54506e', [2.6, 7.4, -6.95]); add(s, G.cone(1.35, 2.1, 4), '#6d7f86', [2.6, 9.3, -8], 1, [0, Math.PI / 4, 0]); add(s, G.ball(), '#ffd05c', [2.6, 10.4, -8], .1); P.solid(2.6, -8, 1.2)
      const hands = [[.36, .07], [.54, .045]].map(([l, w]) => { const h = group(P.g, [2.6, 7.4, -6.9]); add(h, G.box(w, l, .03, .01), '#54506e', [0, l / 2, 0]); return h }); P.anim.push(() => { const p = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: 'numeric', timeZone: 'Europe/London' }).formatToParts(), v = k => +p.find(q => q.type === k).value, m = v('minute') / 60; hands[1].rotation.z = -m * Math.PI * 2; hands[0].rotation.z = -(v('hour') % 12 + m) / 12 * Math.PI * 2 }) // London time
      // Terrace houses behind the road
      ;[[-8, '#c98a72'], [-5.6, '#e6d5c2'], [-3.2, BR], [-.8, '#d9c3b0'], [5.6, '#c98a72']].forEach(([x, c], k) => { const h = 3.6 + (k % 2) * .5; add(s, G.box(2.3, h, 1.8, .04), c, [x, h / 2, -7.4]); add(s, G.box(2.4, .14, 1.95, .03), '#fff8ef', [x, h, -7.4]); add(s, G.box(.5, .7, .5, .04), BR, [x + .6, h + .4, -7.6]); for (let f = 0; f < 2; f++) for (const a of [-.55, .55]) { if (!f && a > 0) { add(s, G.box(.56, 1.25, .08, .04), ['#3f6b8f', '#2f6b58', '#8e3b4a'][k % 3], [x + a, .62, -6.48]); continue } add(s, G.box(.66, .96, .05, .03), '#fff8ef', [x + a, 1.15 + f * 1.5, -6.5]); add(P.g, G.box(.5, .8, .05, .02), win, [x + a, 1.15 + f * 1.5, -6.47]).castShadow = false } }); P.block(-8.6, -7, 1, -7, .8); P.block(5, -7, 6.6, -7, .8)
      // Bus
      const B = group(P.g, [-3.6, 0, -4], Math.PI / 2), b = group(B); add(b, G.box(1.25, 1.15, 3.7, .14), RED, [0, .85, 0]); add(b, G.box(1.25, 1.05, 3.7, .14), RED, [0, 1.92, 0]); add(b, G.box(1.28, .1, 3.72, .03), '#fff3e6', [0, 1.4, 0]); for (const y of [1.08, 1.98]) for (const x of [-.63, .63]) for (let i = 0; i < 4; i++) add(b, G.box(.03, .44, .66, .05), '#cfe6f0', [x, y, -1.3 + i * .87], 1); for (const y of [1.08, 1.98]) add(b, G.box(1, .5, .04, .06), '#cfe6f0', [0, y, 1.85]); for (const x of [-.58, .58]) for (const z of [-1.2, 1.2]) add(b, G.cyl(.27, .27, .18, 18), '#54506e', [x, .28, z], 1, [0, 0, Math.PI / 2]); for (const x of [-.4, .4]) add(b, G.ball(), '#fff0b8', [x, .5, 1.86], .09); bake(b); P.block(-5, -4, -2.2, -4, .75); P.hit('bus', -3.6, 1.3, -4, 1.7, { to: [-3.6, -2.5] })
      // Phone box
      const X = group(s, [2.9, 0, -1.5], -.25); add(X, G.box(.92, 2, .92, .05), RED, [0, 1.02, 0]); add(X, G.box(1.02, .2, 1.02, .05), RED, [0, 2.1, 0]); add(X, G.lathe([[0, .18], [.36, .13], [.5, 0]]), RED, [0, 2.18, 0]); add(X, G.box(.6, .13, .05, .02), '#fff8ef', [0, 1.98, .47]); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) for (const [px, pz, r] of [[(i - 1) * .24, .465, 0], [-.465, (i - 1) * .24, Math.PI / 2]]) add(X, G.box(.19, .32, .03, .02), '#d9ecf3', [px, .5 + j * .37, pz], 1, [0, r, 0]); P.solid(2.9, -1.5, .65); P.hit('phone', 2.9, 1.1, -1.5, 1, { gap: 1.2 })
      // Coffee shop and bookshop
      const shop = (x, z, ry, c, awn) => { const g = group(s, [x, 0, z], ry), n = group(P.g, [x, 0, z], ry); add(g, G.box(3, 3, 1.8, .05), c, [0, 1.5, 0]); add(g, G.box(3.15, .16, 1.95, .03), '#fff8ef', [0, 3, 0]); add(g, G.box(2.9, .42, .08, .03), awn, [0, 2.5, .93]); add(n, G.box(1.75, 1.3, .05, .03), warm, [-.45, 1.25, .91]).castShadow = false; for (const a of [-1.32, .43]) add(g, G.box(.07, 1.35, .08, .02), '#fff8ef', [a, 1.25, .93]); add(g, G.box(1.8, .07, .08, .02), '#fff8ef', [-.45, 1.92, .93]); add(g, G.box(1.8, .08, .16, .02), '#fff8ef', [-.45, .58, .95]); add(g, G.box(.68, 1.7, .08, .03), awn, [1, .85, .93]); for (let i = 0; i < 6; i++) add(g, G.box(.48, .05, .8, .02), i % 2 ? '#ffffff' : awn, [-1.2 + i * .48, 2.1, 1.25], 1, [.32, 0, 0]); return g }
      const K = shop(6.6, 1.3, -1.05, '#6d5348', '#2f6b58'); add(K, G.cyl(.16, .12, .2, 16), '#ffffff', [0, 2.52, 1]); add(K, G.ring(.07, .02), '#ffffff', [.19, 2.52, 1]); P.block(6.3, .4, 7.1, 2.4, .95)
      const Bk = shop(-7, .9, 1.05, '#3f5877', '#8e3b4a'); for (let i = 0; i < 9; i++) add(Bk, G.box(.13, .3 + (i % 3) * .07, .08, .01), ['#ee7f92', '#f0c066', '#8fc4a0', '#b79adb'][i % 4], [-1.15 + i * .17, .8, .96]); add(Bk, G.star(), '#ffd05c', [0, 2.5, 1], .14); P.block(-7.5, 1.8, -6.6, 0, .95); P.hit('bookshop', -6.3, 1.4, 1.3, 1.3, { to: [-4.6, 2.3] })
      const st = group(s, [5, 0, 2.5], -1.05); add(st, G.cyl(.36, .36, .05, 20), '#fff8ef', [0, .72, 0]); add(st, G.cyl(.03, .05, .7, 8), '#54506e', [0, .36, 0]); add(st, G.cyl(.07, .05, .1, 12), '#ffffff', [-.1, .79, .05]); for (const a of [-.75, .75]) { add(st, G.cyl(.25, .25, .07, 16), '#c99a72', [a, .4, 0]); add(st, G.cyl(.03, .05, .4, 8), '#54506e', [a, .2, 0]) } P.solid(5, 2.5, .8)
      { const c = Math.cos(1.05), q = Math.sin(1.05), at = [[5 - .75 * c, 2.5 - .75 * q], [5 + .75 * c, 2.5 + .75 * q]]; P.seat('window', { at, face: [-.5, -.5], y: .28, from: [[3.7, 2.6], [4.2, 3.8]], view: { x: 4.8, z: 2.6 }, kid: [3.5, 3.5], kidFace: .9 }, 5, .6, 2.5, .95) } P.hit('cafe', 6.3, 1.6, 1.5, 1.15, { to: [4, 1.2] })
      bench(s, -3, 3.2, .35, '#6f8f6a'); P.solid(-3, 3.2, .55); P.seat('park', pair(-3, 3.2, .35), -3, .6, 3.2, .9); for (const [x, z, k] of [[-5.2, 5.4, 2], [4.6, 6.4, 2], [-1.2, 6.9, 2]]) { if (x > -2) continue; tree(s, x, z, k, .9, R); P.solid(x, z, .5) }
      for (const [x, z] of [[-1.7, -1.9], [1.4, 3], [5, -2.1], [-6, -2.1]]) lamp(P, s, x, z, warm, '#3c4452')
      add(s, G.cyl(.2, .17, .55, 14), '#54506e', [1.9, .27, 6.6]); for (let i = 0; i < 3; i++) { add(s, G.cyl(.02, .02, .8, 6), '#8a5c43', [1.84 + i * .07, .6, 6.6], 1, [0, 0, (1 - i) * .12]); add(s, G.cone(.07, .5, 10), [RED, '#3f5877', '#f0c066'][i], [1.82 + i * .09, .72, 6.6], 1, [Math.PI, 0, (1 - i) * .12]) } P.solid(1.9, 6.6, .3); P.hit('umbrellas', 1.9, .5, 6.6, .6, { gap: .8 })
      // A little stall of things to take home
      const Sv = group(s, [-2.3, 0, .1], .3); add(Sv, G.box(1.7, .8, .7, .05), '#3f5877', [0, .4, 0]); add(Sv, G.box(1.85, .08, .85, .02), '#fff8ef', [0, .83, 0]); for (const x of [-.85, .85]) add(Sv, G.cyl(.04, .04, 2, 8), '#fff8ef', [x, 1, -.3]); for (let i = 0; i < 6; i++) add(Sv, G.box(.32, .05, 1.1, .02), i % 2 ? '#ffffff' : RED, [-.8 + i * .32, 2.02, .05], 1, [.28, 0, 0]); Object.keys(SOUVENIRS).forEach((k, i) => { const m = souvenirModel(k); m.position.set(-.7 + i * .28, .87, .08); m.traverse(q => { if (q.userData.clear) q.visible = false }); m.children.filter(q => q.userData.clear).forEach(q => q.removeFromParent()); Sv.add(m) }); P.block(-2.8, .2, -1.8, 0, .5); P.hit('stall', -2.3, 1.1, .1, 1, { to: [-1.9, 1.5] })
      bake(s)
      const N = 210, rain = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), D = [...Array(N)].map(() => [R() * 24 - 12, R() * 11, R() * 24 - 12]); rain.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const lines = new THREE.LineSegments(rain, new THREE.LineBasicMaterial({ color: '#eaf3fb', transparent: true, opacity: .5 })); lines.frustumCulled = false; P.g.add(lines)
      P.anim.push((t, dt) => { D.forEach((d, i) => { d[1] -= dt * 8; if (d[1] < 0) d[1] = 11; pos.set([d[0], d[1], d[2], d[0] + .02, d[1] + .28, d[2]], i * 6) }); rain.attributes.position.needsUpdate = true })
      return P
    },
  }

  // On the island itself: the coffee bar and the dock
  const s = group(W.isle), bar = group(s, [-4.7, 0, 6.1], .42)
  add(bar, G.box(2.7, .95, .85, .1), '#c99a72', [0, .48, 0]); add(bar, G.box(2.95, .1, 1.05, .04), '#fff6ea', [0, 1, 0]); for (let i = 0; i < 6; i++) add(bar, G.box(.36, .7, .05, .03), i % 2 ? '#f9b9cf' : '#fff6ea', [-1.12 + i * .45, .47, .43])
  for (const x of [-1.35, 1.35]) add(bar, G.cyl(.05, .06, 2.4, 8), '#fff3e6', [x, 1.2, -.35]); for (let i = 0; i < 8; i++) add(bar, G.box(.41, .06, 1.5, .02), i % 2 ? '#ffffff' : '#c08a63', [-1.43 + i * .41, 2.45, .15], 1, [.24, 0, 0])
  add(bar, G.box(.72, .56, .5, .08), '#e2605f', [-.85, 1.33, -.08]); add(bar, G.box(.76, .1, .54, .04), '#c9ced8', [-.85, 1.63, -.08]); add(bar, G.box(.5, .1, .2, .03), '#8f98a8', [-.85, 1.27, .2]); for (const x of [-1, -.7]) add(bar, G.cyl(.05, .04, .1, 10), '#ffffff', [x, 1.1, .24])
  add(bar, G.cone(.15, .2, 18), '#ffffff', [-.1, 1.38, 0], 1, [Math.PI, 0, 0]); add(bar, G.cyl(.1, .14, .22, 18), '#d8ecf2', [-.1, 1.16, 0]); add(bar, G.cyl(.09, .13, .09, 18), '#7a4a33', [-.1, 1.1, 0], 1.02)
  add(bar, G.lathe([[.15, .16], [.14, .06], [.07, 0]]), '#6d9b6a', [.38, 1.05, .1], 1, [0, 0, 0], { side: 2 }); add(bar, G.cyl(.13, .13, .02, 16), '#a5cf6e', [.38, 1.17, .1]); add(bar, G.cyl(.05, .07, .16, 12), '#ecd9ae', [.62, 1.13, .2])
  add(bar, G.lathe([[.08, .34], [.2, .24], [.24, .1], [.18, 0]]), '#8f98a8', [1.02, 1.05, -.02]); add(bar, G.ball(), '#54506e', [1.02, 1.42, -.02], .05); add(bar, G.cyl(.03, .05, .24, 8), '#8f98a8', [1.28, 1.24, -.02], 1, [0, 0, -.8]); add(bar, G.heart(), '#f76b94', [0, 2.28, .88], .13)
  W.solid(-5.5, 6.45, .6); W.solid(-4.7, 6.1, .6); W.solid(-3.9, 5.75, .6); W.hit('coffee', -4.7, 1.2, 6.2, 1.35, { to: [-4.1, 7.5] }); bake(s)
  W.anim.push(dock(W.isle, 1.5, 12.1)); W.hit('boat', 2.7, .5, 13.4, 1.6, { to: [1.5, 11.7] })

  installRenovation(W, BUILD, { start, outdoors, pair, sleepers, covers }); installFarm(W, BUILD, { outdoors, pair, bench }); installPlay(W, BUILD, { outdoors, pair, bench }); installGather(W, BUILD, { outdoors, pair, bench, room }); installFestive(W, built)
  let home = {}
  W.setHome = (h, made) => { home = h || {}; if (made) W.made = made; built.home?.paint(home) }
  /** Moves this phone's view somewhere else and says where to stand. */
  W.go = id => {
    const from = W.at
    if (W.place) W.place.g.visible = false
    W.at = id; const P = W.place = id === 'isle' ? null : built[id] || BUILD[id]()
    W.isle.visible = !P; if (P) { P.g.visible = true; P.paint?.(home); W.dressPlace?.(id) }
    W.setSea(P); W.relight()
    if (P) return built[from]?.back === id ? built[from].arrive : P.start // out of a room, back to its door
    return from === 'home' ? [0, -3] : [1.4, 11.2]
  }
  W.placeIds = Object.keys(BUILD)
}
