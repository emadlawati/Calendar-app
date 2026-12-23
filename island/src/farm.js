// The farm: a barn, a pond, a field, and whoever you have adopted. Where each animal
// wanders follows the clock and its own id, so both phones see it in the same spot.
import * as THREE from 'three'
import { G, add, group, bake, rng } from './kit.js'
import { ANIMALS, stageOf } from './catalog.js'
import { tree, flower } from './world.js'

const INK = '#4a3040', PI = Math.PI
const box = (s, w, h, d, c, pos, r = .05, rot) => add(s, G.box(w, h, d, r), c, pos, 1, rot)
const COAT = { // main, second, detail
  hen: { white: ['#fffaf0', '#f0e6d8'], brown: ['#c08a62', '#a06f4c'], golden: ['#f0c073', '#d99f4e'] },
  duck: { yellow: ['#ffe27d', '#ffd05c'], white: ['#fffdf8', '#eee8e2'], mallard: ['#b09a85', '#8d7a68', '#3f8f78'] },
  rabbit: { white: ['#fffaf4', '#ffffff'], grey: ['#b9bcc9', '#eceef4'], caramel: ['#dcae80', '#fbeedd'] },
  goat: { white: ['#fffaf2', '#8a6a55'], brown: ['#b98a6c', '#fff3e4'], black: ['#5b5464', '#efe6dc'] },
  sheep: { cream: ['#fff6e8', '#6d5a5e'], grey: ['#cfcdd6', '#57525f'], cocoa: ['#a98570', '#f0dcc8'] },
  cow: { patches: ['#fffdf8', '#57505f'], brown: ['#b77f5c', '#f6e6d4'], cream: ['#f3dfc0', '#fffaf0'] },
  donkey: { grey: ['#a9a6b4', '#f0ecef', '#6d687a'], brown: ['#a07d66', '#f3e6d8', '#6b4f40'], white: ['#f4efe9', '#ffffff', '#c9bfba'] },
  camel: { sand: ['#e0b780', '#f3dcb8', '#b98a58'], cream: ['#f3e2c6', '#fff6e6', '#cfae82'], cocoa: ['#b08562', '#dcbd9c', '#7f5b41'] },
}
const eyes = (h, x, y, z, k = 1) => { for (const s of [-1, 1]) { add(h, G.ball(), INK, [s * x, y, z], [.026 * k, .036 * k, .02 * k]); add(h, G.ball(), '#ffffff', [s * x + .008 * k, y + .013 * k, z + .016 * k], .009 * k) } }
// What each one is made of. b: body, h: head, leg(x, z): one leg, all in their own small groups
const MAKE = {
  goat(b, h, [m, p], leg) {
    add(b, G.ball(), m, [0, 0, 0], [.23, .22, .36]); add(b, G.ball(), p, [0, .04, -.14], [.235, .2, .22]); add(b, G.ball(), m, [0, .16, -.37], [.05, .1, .05], [-.5, 0, 0])
    add(h, G.ball(), m, [0, -.12, -.06], [.11, .2, .12], [.5, 0, 0]); add(h, G.ball(), m, [0, .06, .02], [.16, .16, .17]); add(h, G.ball(), '#fff3e6', [0, .0, .16], [.095, .08, .08]); add(h, G.ball(), '#f093ab', [0, .025, .235], [.026, .018, .014]); add(h, G.cone(.04, .12, 8), p, [0, -.11, .15], 1, [PI, 0, 0])
    for (const s of [-1, 1]) { add(h, G.ball(), p, [s * .19, .08, -.02], [.1, .045, .06], [0, 0, s * -.45]); add(h, G.cone(.036, .2, 8), '#d9c3a4', [s * .065, .25, -.05], 1, [-.5, 0, 0]) } eyes(h, .095, .09, .15)
    for (const x of [-.12, .12]) for (const z of [-.2, .2]) leg(x, z, m, p, .045)
  },
  sheep(b, h, [m, p], leg) {
    add(b, G.ball(), m, [0, .02, 0], [.28, .26, .38]); for (let i = 0; i < 24; i++) { const a = i * 2.4, y = 1 - i / 23 * 1.75, r = Math.sqrt(Math.max(.1, 1 - y * y)); add(b, G.ball(), m, [Math.cos(a) * r * .25, .02 + y * .22, Math.sin(a) * r * .35], .115) } add(b, G.ball(), m, [0, .04, -.42], .08)
    add(h, G.ball(), p, [0, 0, .05], [.13, .155, .16]); add(h, G.ball(), p, [0, -.05, .14], [.09, .08, .08]); for (const [x, y, z, r] of [[0, .14, -.02, .13], [-.1, .11, 0, .09], [.1, .11, 0, .09], [0, .08, -.11, .15]]) add(h, G.ball(), m, [x, y, z], r)
    for (const s of [-1, 1]) { add(h, G.ball(), p, [s * .19, .03, 0], [.09, .04, .055], [0, 0, s * -.5]); add(h, G.ball(), '#ffffff', [s * .07, .035, .165], [.036, .042, .02]) } eyes(h, .07, .035, .18, .9); add(h, G.ball(), '#f093ab', [0, -.03, .215], [.022, .015, .012])
    for (const x of [-.13, .13]) for (const z of [-.2, .2]) leg(x, z, p, p, .045)
  },
  cow(b, h, [m, p], leg) {
    add(b, G.ball(), m, [0, 0, 0], [.38, .36, .58]); for (const [x, y, z, r] of [[.24, .12, .16, .22], [-.26, .08, -.2, .24], [.12, .2, -.32, .2], [-.2, .15, .28, .15]]) add(b, G.ball(), p, [x, y, z], [r * .82, r * .92, r]); add(b, G.ball(), '#ffc2cd', [0, -.27, -.22], [.16, .12, .17])
    add(b, G.cyl(.025, .02, .5, 8), m, [0, -.05, -.6], 1, [-.18, 0, 0]); add(b, G.ball(), p, [0, -.32, -.56], [.055, .09, .055])
    add(h, G.ball(), m, [0, 0, 0], [.24, .24, .23]); add(h, G.ball(), p, [.12, .06, .07], [.13, .15, .155]); add(h, G.ball(), '#ffc9cf', [0, -.1, .17], [.17, .12, .12]); for (const s of [-1, 1]) { add(h, G.ball(), '#d98a97', [s * .06, -.09, .28], [.02, .026, .012]); add(h, G.ball(), m, [s * .3, .06, -.03], [.13, .06, .08], [0, 0, s * -.25]); add(h, G.cone(.045, .15, 10), '#f0dfc2', [s * .15, .25, -.02], 1, [0, 0, s * -.5]); add(h, G.ball(), '#ffffff', [s * .115, .06, .2], [.045, .052, .025]) } eyes(h, .115, .06, .22, 1.25)
    add(b, G.ring(.22, .025), '#ee5d7c', [0, .08, .48], 1, [.5, 0, 0]); add(b, G.ball(), '#ffd05c', [0, -.13, .62], .06)
    for (const x of [-.2, .2]) for (const z of [-.33, .33]) leg(x, z, m, '#6d5a5e', .075)
  },
  donkey(b, h, [m, p, d], leg) {
    add(b, G.ball(), m, [0, 0, 0], [.29, .29, .52]); add(b, G.ball(), p, [0, -.1, 0], [.235, .22, .42]); add(b, G.ball(), m, [0, .24, .47], [.14, .34, .17], [.5, 0, 0]); for (let i = 0; i < 6; i++) add(b, G.ball(), d, [0, .56 - i * .11, .5 - i * .075], [.05, .09, .08])
    add(b, G.cyl(.02, .02, .42, 6), m, [0, -.05, -.54], 1, [-.2, 0, 0]); add(b, G.ball(), d, [0, -.28, -.57], [.05, .1, .05])
    add(h, G.ball(), m, [0, 0, 0], [.17, .18, .2]); add(h, G.ball(), m, [0, -.07, .15], [.12, .12, .17]); add(h, G.ball(), p, [0, -.1, .25], [.115, .1, .1]); for (const s of [-1, 1]) { add(h, G.ball(), INK, [s * .045, -.08, .34], .014); add(h, G.ball(), m, [s * .1, .29, -.06], [.055, .2, .045], [0, 0, s * -.25]); add(h, G.ball(), '#f3c3c6', [s * .1, .29, -.025], [.028, .15, .02], [0, 0, s * -.25]); add(h, G.ball(), '#ffffff', [s * .125, .035, .13], [.035, .045, .025]) } eyes(h, .13, .035, .148, 1.1); add(h, G.ball(), d, [0, .17, .05], [.05, .09, .07])
    add(b, G.box(.5, .06, .42, .03), '#ee7f92', [0, .29, -.04]); add(b, G.box(.4, .07, .3, .03), '#ffd9a0', [0, .32, -.04])
    for (const x of [-.16, .16]) for (const z of [-.3, .3]) leg(x, z, m, d, .058)
  },
  camel(b, h, [m, p, d], leg) {
    add(b, G.ball(), m, [0, 0, 0], [.34, .34, .6]); add(b, G.ball(), m, [0, .32, -.08], [.23, .28, .3]); add(b, G.ball(), d, [0, .5, -.08], [.12, .11, .16]); add(b, G.ball(), p, [0, -.14, .05], [.27, .23, .45])
    for (let i = 0; i < 7; i++) { const k = i / 6; add(b, G.ball(), m, [0, -.04 + k * k * .72, .5 + Math.sin(k * 2.2) * .3], [.15 - k * .035, .16, .15 - k * .03]) } add(b, G.cyl(.02, .02, .4, 6), m, [0, -.05, -.6], 1, [-.15, 0, 0]); add(b, G.ball(), d, [0, -.26, -.63], [.045, .09, .045])
    add(h, G.ball(), m, [0, 0, 0], [.16, .15, .19]); add(h, G.ball(), p, [0, -.05, .18], [.12, .095, .13]); add(h, G.ball(), d, [0, .14, -.06], [.08, .06, .09]); for (const s of [-1, 1]) { add(h, G.ball(), m, [s * .14, .1, -.08], [.045, .065, .04], [0, 0, s * -.5]); add(h, G.ball(), INK, [s * .045, -.02, .295], .013); add(h, G.ball(), '#ffffff', [s * .115, .035, .11], [.035, .042, .025]); add(h, G.ball(), INK, [s * .125, .078, .12], [.045, .012, .025]) } eyes(h, .12, .03, .13, 1.1)
    for (const [y, c, w] of [[.2, '#c9566b', .74], [.24, '#3f8f88', .62], [.28, '#ffd05c', .5]]) add(b, G.ring(.31, .035), c, [0, y - .04, -.08], [1.05, 1.3, 1.6 * w], [PI / 2, 0, 0]); add(b, G.box(.38, .05, .34, .03), '#c9566b', [0, .6, -.08])
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { add(b, G.box(.03, .2, .14, .01), ['#c9566b', '#ffd05c', '#3f8f88', '#c9566b'][i], [s * .345, .08, -.32 + i * .15]) }
    for (const x of [-.18, .18]) for (const z of [-.36, .36]) leg(x, z, m, d, .062)
  },
  rabbit(b, h, [m, p], leg) {
    add(b, G.ball(), m, [0, 0, -.03], [.165, .155, .21]); add(b, G.ball(), p, [0, .02, -.24], .07); for (const s of [-1, 1]) add(b, G.ball(), m, [s * .11, -.05, -.09], [.075, .1, .12])
    add(h, G.ball(), m, [0, 0, 0], [.14, .13, .135]); add(h, G.ball(), p, [0, -.04, .09], [.07, .05, .05]); add(h, G.ball(), '#f093ab', [0, -.015, .135], [.02, .014, .012]); for (const s of [-1, 1]) { add(h, G.ball(), m, [s * .06, .23, -.03], [.042, .17, .03], [-.15, 0, s * -.14]); add(h, G.ball(), '#ffc5cf', [s * .06, .23, -.004], [.022, .13, .014], [-.15, 0, s * -.14]); add(h, G.ball(), '#ffb9c8', [s * .095, -.03, .085], [.025, .016, .012]) } eyes(h, .075, .025, .115, .95)
    for (const x of [-.07, .07]) for (const z of [-.12, .11]) leg(x, z, m, p, .036)
  },
  hen(b, h, [m, p], leg) {
    add(b, G.ball(), m, [0, 0, 0], [.19, .185, .23]); for (let i = -1; i < 2; i++) add(b, G.ball(), i ? p : m, [i * .06, .17, -.2], [.055, .15, .06], [-.6, 0, i * -.3]); for (const s of [-1, 1]) add(b, G.ball(), p, [s * .17, .01, -.02], [.05, .11, .15], [.2, 0, 0]); add(b, G.ball(), m, [0, .12, .13], [.11, .15, .11])
    add(h, G.ball(), m, [0, 0, 0], [.105, .11, .105]); for (const [y, z, r] of [[.11, .05, .036], [.135, 0, .045], [.115, -.05, .036]]) add(h, G.ball(), '#e8505f', [0, y, z], [.022, r, r]); add(h, G.cone(.035, .09, 8), '#ffb04c', [0, -.01, .125], 1, [PI / 2, 0, 0]); add(h, G.ball(), '#e8505f', [0, -.075, .095], [.025, .04, .02]); eyes(h, .06, .02, .078, .8)
    for (const x of [-.07, .07]) leg(x, 0, '#ffb04c', '#ffb04c', .014)
  },
  duck(b, h, [m, p, d], leg) {
    add(b, G.ball(), m, [0, 0, 0], [.18, .16, .26]); add(b, G.ball(), p, [0, .1, -.24], [.07, .06, .11], [.6, 0, 0]); for (const s of [-1, 1]) add(b, G.ball(), p, [s * .155, .03, -.03], [.045, .095, .17], [.15, 0, 0]); add(b, G.ball(), d || m, [0, .13, .16], [.075, .13, .08]); if (d) add(b, G.ring(.075, .018), '#ffffff', [0, .1, .16], 1, [PI / 2, 0, 0])
    add(h, G.ball(), d || m, [0, 0, 0], [.115, .115, .115]); add(h, G.ball(), '#ff9d5c', [0, -.025, .125], [.065, .024, .07]); add(h, G.ball(), '#ffb27c', [0, -.005, .115], [.05, .022, .05]); eyes(h, .062, .03, .085, .85)
    for (const x of [-.065, .065]) leg(x, .02, '#ff9d5c', '#ff9d5c', .018)
  },
}
// height of the body, length of leg, where the head sits, how fast it walks, how high its back is
const FORM = {
  goat: { y: .5, leg: .32, head: [0, .32, .38], speed: .75, top: .8 }, sheep: { y: .47, leg: .27, head: [0, .16, .42], speed: .55, top: .8 }, cow: { y: .72, leg: .42, head: [0, .22, .66], speed: .5, top: 1.1 },
  donkey: { y: .84, leg: .6, head: [0, .6, .68], speed: .7, top: 1.17 }, camel: { y: 1.24, leg: .95, head: [0, .76, .9], speed: .6, top: 1.86 },
  rabbit: { y: .19, leg: .1, head: [0, .16, .16], speed: .8, top: .4 }, hen: { y: .33, leg: .18, head: [0, .3, .16], speed: .6, top: .6 }, duck: { y: .24, leg: .1, head: [0, .29, .2], speed: .5, top: .5 },
}
export function makeAnimal(kind, coat, stage = 2) {
  const root = new THREE.Group(), f = FORM[kind], c = COAT[kind][coat] || Object.values(COAT[kind])[0], rig = group(root), body = group(rig, [0, f.y, 0]), head = group(body, f.head), legs = []
  MAKE[kind](body, head, c, (x, z, col, foot, r) => {
    const l = group(rig, [x, f.leg + .02, z]); add(l, G.cyl(r, r * .9, f.leg, 10), col, [0, -f.leg / 2, 0]); add(l, G.ball(), foot, [0, -f.leg + .01, kind === 'hen' || kind === 'duck' ? .035 : .008], kind === 'hen' || kind === 'duck' ? [.045, .014, .065] : [r * 1.15, r * .8, r * 1.3]); legs.push(bake(l))
  })
  bake(head); const own = group(rig, [0, f.y, 0]); for (const m of [...body.children]) if (m !== head) own.add(m); bake(own); body.clear(); body.add(head, ...own.children)
  rig.remove(own)
  const size = [.52, .76, 1][stage]; root.scale.setScalar(size); head.scale.setScalar([1.4, 1.15, 1][stage])
  const small = kind === 'rabbit' || kind === 'hen' || kind === 'duck'; let down = 0, low = 0
  const update = (t, mode, dt = .016) => {
    const w = t * (small ? 13 : 8), walk = mode === 'walk', k = Math.min(1, dt * 5)
    down += ((mode === 'eat') - down) * k; low += ((mode === 'sleep') - low) * k
    rig.position.y = (kind === 'rabbit' && walk ? Math.abs(Math.sin(t * 7)) * .14 : walk ? Math.abs(Math.sin(w)) * .025 : mode === 'happy' ? Math.abs(Math.sin(t * 9)) * .16 : 0) - low * f.leg * .75
    legs.forEach((l, i) => { l.rotation.x = walk && kind !== 'rabbit' ? Math.sin(w + (i % 3 ? PI : 0)) * .5 : 0; l.scale.y = 1 - low * .7; l.position.y = f.leg + .02 + low * f.leg * .2 })
    body.rotation.z = walk && small ? Math.sin(w) * .07 : 0; body.scale.y = 1 + Math.sin(t * 1.8) * .012
    const long = kind === 'camel' || kind === 'donkey'
    head.rotation.x = down * (long ? .7 : .9) + (walk ? Math.sin(w * 2) * .05 : Math.sin(t * .7) * .06) + low * .4 + down * Math.sin(t * 9) * .12
    head.position.set(f.head[0], f.head[1] - down * f.y * (long ? .22 : .5) - low * f.head[1] * .4, f.head[2] + down * .08 + (kind === 'hen' && walk ? Math.sin(w * 2) * .03 : 0)); head.rotation.y = down || low > .5 ? 0 : Math.sin(t * .4) * .35
  }
  return { root, update, size, top: f.top * size, speed: f.speed, half: f.top * size * .55 }
}

const hash = (s, n) => { let h = 2166136261 ^ n * 7919; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
const LAP = 12
const pointAt = (a, n) => { const u = hash(a.id, n * 2), v = hash(a.id, n * 2 + 1); return a.kind === 'duck' ? [3.1 + u * 2.1, -2 + v * 1.9] : [-4.9 + u * 6.5, -2.7 + v * 4.3] }

export function installFarm(W, BUILD, { outdoors, pair, bench }) {
  let saved = { animals: [] }, P = null; const list = []
  const sync = () => {
    if (!P) return
    for (const d of saved.animals || []) {
      let a = list.find(q => q.id === d.id); const stage = stageOf(d.days), sign = d.kind + d.coat + stage
      if (!a) {
        a = { id: d.id, kind: d.kind, y: 0, yaw: hash(d.id, 1) * 6, held: 0, glad: 0, fed: 0 }; [a.x, a.z] = pointAt(a, Math.floor(Date.now() / 1000 / LAP)); list.push(a)
        a.hit = P.hit('animal', a.x, .5, a.z, .6, { id: a.id, gap: .95 })
        if (ANIMALS[d.kind].ride) W.seats['ride:' + a.id] = { place: 'farm', one: true, get from() { const p = [a.x + .7, a.z + .4]; return [p, p] }, move: () => { a.rider = .4; a.held = 0; return [a.x - Math.sin(a.yaw) * .08, a.y + a.body.top - .08, a.z - Math.cos(a.yaw) * .08, a.yaw] } }
      }
      a.name = d.name; a.stage = stage
      if (a.sign !== sign) { a.sign = sign; if (a.body) { a.body.root.traverse(m => { if (m.isMesh) m.geometry.dispose() }); P.g.remove(a.body.root) } a.body = makeAnimal(d.kind, d.coat, stage); P.g.add(a.body.root); a.hit.scale.setScalar(Math.max(.42, a.body.half)); a.hit.userData.gap = .55 + a.body.half * .55 }
    }
  }
  W.setFarm = f => { saved = f?.animals ? f : { animals: [] }; sync() }
  W.farm = {
    list: () => W.at === 'farm' ? list : [], find: id => list.find(a => a.id === id),
    hold(id, s, x, z) { const a = this.find(id); if (a) { a.held = Math.max(a.held, s); if (x !== undefined) a.face = Math.atan2(x - a.x, z - a.z) } },
    release(id) { const a = this.find(id); if (a) a.held = Math.min(a.held, 1.5) },
    feed(id) { const a = this.find(id); if (a) { a.fed = 3.2; a.held = Math.max(a.held, 5) } }, gladden(id) { const a = this.find(id); if (a) { a.glad = 1.6; a.held = Math.max(a.held, 3) } },
  }
  BUILD.farm = () => {
    P = outdoors('farm', ['#cfe8a0', '#c4e399', '#b6db90', '#a7d188', '#98c77f', '#8bbb77'], { ph: 5.4 }); const s = group(P.g), R = rng(63), glass = P.lit('#cfe6ee', '#ffd58a')
    for (let i = 0; i < 6; i++) box(s, 1.35, .05, .85, i % 2 ? '#ecdcc0' : '#dfcba8', [Math.sin(i * 1.3) * .1, .005, 8 - i * 1.02], .08)
    // Barn
    const B = group(s, [-2.6, 0, -6.6]), RED = '#e0707a', T = '#fffaf2'
    box(B, 5.2, 2.7, 3, RED, [0, 1.35, 0], .06); add(B, G.shape('gable', q => { q.moveTo(-2.75, 0); q.lineTo(-1.75, 1.25); q.lineTo(0, 1.95); q.lineTo(1.75, 1.25); q.lineTo(2.75, 0); q.closePath() }, 3, .02), RED, [0, 2.66, 0])
    for (const m of [-1, 1]) { box(B, 1.75, .14, 3.5, '#8c6a78', [m * 2.36, 3.3, 0], .04, [0, 0, m * -.9]); box(B, 2.05, .14, 3.5, '#9a7786', [m * .92, 4.33, 0], .04, [0, 0, m * -.38]) }
    box(B, 2.1, 2, .1, '#c95a66', [0, 1, 1.5], .03); for (const m of [-1, 1]) { for (const x of [.03, 1.02]) box(B, .1, 2, .06, T, [m * x, 1, 1.58], .02); for (const y of [.06, 1.94]) box(B, 1.02, .1, .06, T, [m * .52, y, 1.58], .02); for (const a of [-1, 1]) box(B, .08, 2.05, .05, T, [m * .52, 1, 1.57], .02, [0, 0, a * .46]) }
    add(B, G.heart(), T, [0, 3.35, 1.56], .3); for (const m of [-1, 1]) { box(B, .8, .8, .08, T, [m * 1.85, 1.55, 1.5], .08); add(P.g, G.box(.62, .62, .06, .06), glass, [-2.6 + m * 1.85, 1.55, -5.04]).castShadow = false; box(B, .05, .62, .03, T, [m * 1.85, 1.55, 1.6], .01); box(B, .62, .05, .03, T, [m * 1.85, 1.55, 1.6], .01) }
    P.block(-4.7, -6.3, -.5, -6.3, 1.25); P.hit('barn', -2.6, 1.6, -5.3, 1.7, { to: [-2.6, -4.2] })
    // Hen house on legs
    const K = group(s, [3.2, 0, -5.8], -.25); for (const x of [-.7, .7]) for (const z of [-.45, .45]) add(K, G.cyl(.06, .06, .6, 8), '#b58468', [x, .3, z]); box(K, 1.8, 1.15, 1.25, '#ffe3a8', [0, 1.12, 0], .05); for (const m of [-1, 1]) box(K, 1.25, .1, 1.6, '#7cc4be', [m * .5, 1.98, 0], .03, [0, 0, m * -.6]); add(K, G.shape('hengable', q => { q.moveTo(-.9, 0); q.lineTo(0, .62); q.lineTo(.9, 0); q.closePath() }, 1.2, .01), '#ffe3a8', [0, 1.66, 0]); add(K, G.cyl(.25, .25, .06, 20), '#8a5c43', [0, 1.1, .63], 1, [PI / 2, 0, 0]); add(K, G.ring(.27, .04), T, [0, 1.1, .65]); box(K, .5, .05, 1.35, '#c99a72', [0, .32, 1.15], .02, [.5, 0, 0]); for (let i = 0; i < 4; i++) box(K, .5, .05, .05, '#a67c5d', [0, .56 - i * .15, .82 + i * .27], .01)
    P.block(2.6, -5.8, 3.9, -5.7, .85); P.hit('eggs', 3.2, 1.1, -5.6, 1.1, { to: [3, -3.8] })
    // Fence with an open gate, water, food
    const post = (x, z) => { box(s, .13, .85, .13, T, [x, .4, z], .03); add(s, G.ball(), '#ffc5d3', [x, .86, z], .08) }, rail = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(d / 1.25)); for (let i = 0; i <= n; i++) post(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); for (const y of [.3, .58]) box(s, d, .08, .06, T, [(x0 + x1) / 2, y, (z0 + z1) / 2], .02, [0, a, 0]); P.block(x0, z0, x1, z1, .22) }
    rail(-6.3, -4.6, -6.3, 2.7); rail(-6.3, 2.7, -1.05, 2.7); rail(1.05, 2.7, 6.1, 2.7); rail(6.1, 2.7, 6.1, -4.6)
    for (const x of [-1.05, 1.05]) add(s, G.cyl(.07, .08, 2.1, 8), '#c99a72', [x, 1.05, 2.7]); box(s, 2.5, .34, .1, '#c99a72', [0, 2.2, 2.7], .06); for (const x of [-.8, 0, .8]) add(s, G.heart(), T, [x, 2.21, 2.77], .1)
    const water = new THREE.MeshToonMaterial({ color: '#8fd9ef' }); add(P.g, G.cyl(1.45, 1.45, .05, 34), water, [4.15, .03, -1.05], [1, 1, .85]); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; add(s, G.ball(), ['#e6dcd2', '#d6cabf', '#f2eae0'][i % 3], [4.15 + Math.cos(a) * 1.5, .03, -1.05 + Math.sin(a) * 1.28], [.3, .16, .24], [0, i, 0]) } P.solid(4.15, -1.05, 1.25)
    box(s, 1.5, .3, .5, '#b98a6c', [-5.2, .25, -3.7], .05); box(s, 1.36, .1, .38, '#f0d27a', [-5.2, .4, -3.7], .04); P.block(-5.6, -3.7, -4.8, -3.7, .35)
    const bale = (x, z, r = 0, y = 0) => { add(s, G.cyl(.42, .42, .62, 22), '#efcf78', [x, .42 + y, z], 1, [0, r, PI / 2]); for (const k of [-.18, .18]) add(s, G.ring(.425, .02), '#d9a94f', [x + Math.cos(r) * k, .42 + y, z - Math.sin(r) * k], 1, [0, r + PI / 2, 0]) }; bale(5.2, -3.6, .3); bale(5.1, -4.35, -.1); P.solid(5.2, -4, .65)
    // The table where farm food is made
    const F = group(s, [-4.1, 0, 5.2], .5); box(F, 2.2, .1, .95, '#fff6ea', [0, .86, 0], .04); box(F, 2, .78, .78, '#c99a72', [0, .42, 0], .06); for (let i = 0; i < 5; i++) box(F, .34, .55, .04, i % 2 ? '#bfe0c8' : '#fff6ea', [-.8 + i * .4, .45, .41], .03); for (const x of [-1, 1]) add(F, G.cyl(.045, .05, 2.2, 8), T, [x, 1.1, -.35]); for (let i = 0; i < 6; i++) box(F, .39, .05, 1.35, i % 2 ? '#ffffff' : '#8fc4a0', [-.98 + i * .39, 2.2, .1], .02, [.25, 0, 0])
    add(F, G.cyl(.3, .22, .16, 22), '#dcb58a', [-.65, .99, 0]); for (let i = 0; i < 5; i++) add(F, G.ball(), i % 2 ? '#fff6e8' : '#f0d3b4', [-.65 + Math.cos(i * 1.26) * .13, 1.1, Math.sin(i * 1.26) * .13], [.075, .1, .075]); add(F, G.cyl(.11, .13, .3, 16), '#f3f8fb', [0, 1.06, -.05]); add(F, G.cyl(.07, .1, .08, 16), '#f3f8fb', [0, 1.24, -.05]); add(F, G.cyl(.2, .2, .03, 20), '#ffffff', [.6, .93, 0]); add(F, G.cyl(.15, .15, .1, 20), '#f0c27a', [.6, .99, 0]); add(F, G.ball(), '#ee4f68', [.6, 1.07, 0], .05)
    P.block(-4.7, 5.5, -3.5, 4.9, .55); P.hit('table', -4.1, 1.1, 5.2, 1.15, { to: [-3.4, 6.5] })
    // A tree to sit under, sunflowers, a vegetable patch for show
    tree(s, 5.7, 5.4, 2, 1.05, R); P.solid(5.7, 5.4, .5); P.hit('tree', 5.7, 2.4, 5.4, 1, { color: '#a5deb0', h: 2.6 }); bench(s, 3.4, 5.2, -.35, '#c99a72'); P.solid(3.4, 5.2, .55); P.seat('farmbench', pair(3.4, 5.2, -.35), 3.4, .6, 5.2, .9)
    for (let i = 0; i < 7; i++) { const x = -7.4 + (i % 2) * .5, z = -3.4 + i * .85; add(s, G.cyl(.035, .04, 1.1, 6), '#79bf7a', [x, .55, z]); for (let k = 0; k < 10; k++) add(s, G.ball(), '#ffd05c', [x + Math.cos(k * .628) * .19, 1.18 + Math.sin(k * .628) * .19, z + .06], [.07, .07, .03]); add(s, G.ball(), '#8a5c43', [x, 1.18, z + .08], [.13, .13, .05]); add(s, G.ball(), '#8fd08b', [x + .13, .55, z], [.14, .03, .07], [0, 0, .5]) }
    for (let i = 0; i < 3; i++) { box(s, .7, .12, 3.6, '#a87a5c', [7.2 + i * .85, .02, -.6], .05); for (let k = 0; k < 6; k++) { const z = -2.1 + k * .6; if (i === 0) add(s, G.ball(), '#9ad28c', [7.2, .2, z], [.2, .15, .2]); else if (i === 1) { add(s, G.ball(), '#ff9d5c', [8.05, .14, z], [.17, .13, .17]); add(s, G.cyl(.02, .02, .1, 6), '#79bf7a', [8.05, .28, z]) } else { add(s, G.ball(), '#8fd08b', [8.9, .15, z], [.17, .11, .17]); for (const a of [0, 2, 4]) add(s, G.ball(), '#ee4f68', [8.9 + Math.cos(a) * .14, .13, z + Math.sin(a) * .14], .045) } } }
    P.block(7.2, -2.2, 7.2, 1, .4); P.block(8.05, -2.2, 8.05, 1, .4); P.block(8.8, -2, 8.8, .8, .4)
    for (let i = 0; i < 26; i++) { const x = R() * 16 - 8, z = 3.4 + R() * 4.6; if (Math.hypot(x, z) < 9 && Math.abs(x) > 1.1 && Math.hypot(x + 4.1, z - 5.2) > 1.7 && Math.hypot(x - 3.4, z - 5.2) > 1.3) flower(s, x, z, ['#ffffff', '#ffc5da', '#fff0a8', '#d9c8fa'][i % 4], .75) }
    for (let i = 0; i < 34; i++) { const x = R() * 12 - 6, z = -4 + R() * 6.4; if (Math.hypot(x - 4.15, z + 1.05) > 1.9) add(s, G.cone(.045, .2, 5), '#8cc47c', [x, .08, z], 1, [0, 0, R() * .5 - .25]) }
    bake(s)
    P.anim.push((t, dt) => { const now = Date.now() / 1000
      for (const a of list) {
        a.rider = Math.max(0, (a.rider || 0) - dt); const dark = W.night > .85 && !a.rider
        const off = hash(a.id, 9) * LAP, n = Math.floor((now + off) / LAP), e = now + off - n * LAP, A = pointAt(a, n - 1), B = pointAt(a, n), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, k = dark ? 0 : Math.min(1, e * a.body.speed / L)
        a.held = Math.max(0, a.held - dt); a.glad = Math.max(0, a.glad - dt); a.fed = Math.max(0, a.fed - dt)
        const dx = A[0] + (B[0] - A[0]) * k - a.x, dz = A[1] + (B[1] - A[1]) * k - a.z, d = Math.hypot(dx, dz), go = !a.held && d > .04, m = Math.min(d, a.body.speed * 1.35 * dt)
        if (go) { a.x += dx / d * m; a.z += dz / d * m; a.face = Math.atan2(dx, dz) }
        if (a.face !== undefined) { let q = (a.face - a.yaw) % (PI * 2); if (q > PI) q -= PI * 2; if (q < -PI) q += PI * 2; a.yaw += q * Math.min(1, dt * 5) }
        const wet = a.kind === 'duck' && Math.hypot(a.x - 4.15, (a.z + 1.05) / .85) < 1.35; a.y += ((wet ? -.02 : 0) - a.y) * Math.min(1, dt * 6)
        a.mode = a.fed ? 'eat' : a.glad ? 'happy' : go ? 'walk' : a.held ? 'idle' : dark ? 'sleep' : hash(a.id, n + 500) > .45 && !wet ? 'eat' : 'idle'
        a.body.root.position.set(a.x, a.y, a.z); a.body.root.rotation.y = a.yaw; a.body.update(t + off, a.mode, dt)
        a.hit.position.set(a.x, a.y + a.body.half, a.z); a.hit.updateMatrixWorld(); a.hit.userData.x = a.x; a.hit.userData.z = a.z
      } })
    sync(); return P
  }
}
