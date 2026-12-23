// The little one's playground. Every toy says where she is, which way she faces and
// what her arms and legs do at any moment, so her play is one small loop per toy.
import * as THREE from 'three'
import { G, add, group, bake, rng } from './kit.js'
import { TOYS } from './catalog.js'
import { tree, flower } from './world.js'

const PI = Math.PI, WHITE = '#fffaf2', WOOD = '#d9ad7f'
const box = (s, w, h, d, c, pos, r = .05, rot) => add(s, G.box(w, h, d, r), c, pos, 1, rot)
const mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k)
const RAINBOW = ['#f59aa9', '#ffc48f', '#ffe39a', '#a9dcb1', '#a6d3f2', '#cdb8f0']
// Follow a list of [seconds, x, y, z, facing, what she does], round and round
const loop = steps => { const all = steps.reduce((n, q) => n + q[0], 0)
  return t => { let left = t % all, i = 0; while (left > steps[i][0]) left -= steps[i++][0]; const a = steps[i], b = steps[(i + 1) % steps.length], k = left / a[0]; return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k), a[4], a[5]] } }

/* s: what stands still, g: what moves, S: shared by the toy and her. Each is built around its own middle. */
const MAKE = {
  swing(s, g, S) {
    for (const x of [-1, 1]) for (const z of [-.6, .6]) add(s, G.cyl(.05, .06, 2.35, 8), RAINBOW[x > 0 ? 0 : 4], [x, 1.08, z * .55], 1, [z * -.45, 0, 0])
    add(s, G.cyl(.055, .055, 2.3, 10), WHITE, [0, 2.12, 0], 1, [0, 0, PI / 2]); add(s, G.cyl(1, 1, .03, 32), '#f7d9b0', [0, .015, 0], [1.1, 1, 1.35])
    const w = group(g, [0, 2.1, 0]); for (const x of [-.24, .24]) add(w, G.cyl(.013, .013, 1.6, 6), '#a9adb9', [x, -.8, 0]); box(w, .56, .07, .36, '#ffd05c', [0, -1.6, 0], .03); box(w, .52, .22, .05, '#ffd05c', [0, -1.42, -.17], .02)
    S.amp = 0; S.push = 0
    return { tick(t, dt) { const want = S.busy ? .28 + Math.min(4, S.push) * .11 : .03; S.amp += (want - S.amp) * Math.min(1, dt * .9); if (!S.busy) S.push = 0; S.a = Math.sin(t * 2.3) * S.amp; w.rotation.x = -S.a },
      at: () => [0, 2.1 - Math.cos(S.a) * 1.6, Math.sin(S.a) * 1.6, 0, S.amp > .5 ? 'whee' : 'sit', -S.a], from: [0, 1.25], by: [1.55, -.75], face: -1.1, act: 'push', solid: [[-1, 0, .3], [1, 0, .3], [0, 0, .5]], tap: [0, 1, 0, 1.1] }
  },
  slide(s) {
    for (const x of [-.42, .42]) for (const z of [-1.2, -.45]) add(s, G.cyl(.05, .05, 2.3, 8), WHITE, [x, 1.15, z]); box(s, .95, .09, .85, WOOD, [0, 1.25, -.82], .03)
    for (const m of [-1, 1]) { box(s, .56, .08, 1.05, '#f58bb0', [m * .24, 2.42, -.82], .03, [0, 0, m * -.7]); box(s, .05, .34, .75, '#8cc9ee', [m * .42, 1.52, -.82], .02) } add(s, G.heart(), '#ffd05c', [0, 2.42, -.28], .12)
    for (const x of [-.27, .27]) add(s, G.cyl(.035, .035, 1.5, 8), '#8fd8c0', [x, .66, -1.42], 1, [.22, 0, 0]); for (let i = 0; i < 5; i++) add(s, G.cyl(.028, .028, .54, 8), '#ffd05c', [0, .22 + i * .25, -1.52 + i * .055], 1, [0, 0, PI / 2])
    const L = Math.hypot(1.12, 1.75), q = Math.atan2(1.12, 1.75); box(s, .62, .07, L, '#ffd05c', [0, .72, .48], .03, [q, 0, 0]); for (const m of [-1, 1]) box(s, .07, .2, L, '#f7b93e', [m * .32, .81, .48], .03, [q, 0, 0]); box(s, .62, .07, .5, '#ffd05c', [0, .16, 1.55], .03); box(s, .9, .05, .8, '#8fd8c0', [0, .025, 2.05], .02)
    const go = loop([[2.2, 0, .05, -1.68, 0, 'climb'], [.7, 0, 1.3, -1.25, 0, 'walk'], [1, 0, 1.31, -.55, 0, 'sit'], [.95, 0, 1.31, -.5, 0, 'whee'], [.4, 0, .2, 1.4, 0, 'whee'], [1.1, 0, .05, 1.9, 0, 'clap'], [.7, .1, 0, 2, PI / 2, 'walk'], [2, 1.05, 0, 1.7, PI, 'walk'], [.7, 1.05, 0, -1.9, -PI / 2, 'walk'], [.25, 0, 0, -1.85, 0, 'idle']])
    return { at: t => go(t), from: [1.05, 1.6], by: [1.7, 1.5], face: -1.4, solid: [[0, -1.1, .55], [0, -.3, .45], [0, .5, .45], [0, 1.3, .4]], tap: [0, 1, 0, 1.25] }
  },
  climb(s, g, S) {
    box(s, 2.6, 2.7, .3, '#a6d3f2', [0, 1.35, -.3], .1); box(s, 1.2, 2.72, .31, '#cdb8f0', [.4, 1.35, -.295], .1); box(s, 2.7, .12, 1.6, '#f59aa9', [0, .05, .6], .06); box(s, 2.5, .13, .3, '#ffd3df', [0, .05, .6], .04)
    const R = rng(8); for (let i = 0; i < 26; i++) add(s, G.ball(), RAINBOW[i % 6], [-1.1 + (i % 5) * .54 + R() * .1, .3 + (i / 5 | 0) * .42 + R() * .12, -.13], [.075, .06, .07])
    for (const x of [-.12, .12]) add(s, G.cyl(.02, .02, .4, 6), WHITE, [x, 2.85, -.3]); const bell = add(g, G.lathe([[.03, .16], [.08, .12], [.1, .04], [.14, 0]]), '#ffd05c', [0, 2.82, -.22])
    const go = loop([[1.5, -.5, .1, .16, PI, 'climb'], [1.4, .1, .75, .12, PI, 'climb'], [1.3, -.3, 1.35, .12, PI, 'climb'], [1.5, 0, 1.95, .12, PI, 'ring'], [2.4, 0, 1.95, .12, PI, 'climb'], [1.3, .3, .1, .4, 0, 'clap'], [.8, .3, .1, .4, -PI / 2, 'walk']])
    return { tick(t) { bell.rotation.z = S.ring ? Math.sin(t * 16) * .5 : 0 }, at: t => { const p = go(t); S.ring = p[4] === 'ring'; return p }, from: [0, 1.75], by: [1.75, 1.5], face: -2.4, solid: [[-1, -.3, .35], [-.35, -.3, .35], [.35, -.3, .35], [1, -.3, .35]], tap: [0, 1.4, 0, 1.4] }
  },
  kitchen(s) {
    box(s, 2.2, .07, 1.9, '#f3dfc4', [0, .02, .35], .03); box(s, 1.9, .52, .5, '#fbdfe6', [0, .3, -.35], .05); box(s, 2, .06, .58, WHITE, [0, .58, -.35], .02); box(s, 1.9, .8, .1, '#fff6ea', [0, .98, -.58], .04); box(s, 1.6, .05, .2, WOOD, [0, 1.1, -.48], .01)
    for (const x of [-.95, .95]) add(s, G.cyl(.04, .04, 1.9, 8), WHITE, [x, .95, -.58]); for (let i = 0; i < 6; i++) box(s, .35, .05, .95, RAINBOW[i], [-.88 + i * .35, 1.86, -.3], .02, [.3, 0, 0])
    for (const x of [-.65, -.35]) add(s, G.cyl(.1, .1, .02, 18), '#57536a', [x, .62, -.32]); add(s, G.cyl(.1, .085, .13, 16), '#8fd8c0', [-.65, .69, -.32]); add(s, G.cyl(.02, .02, .2, 6), '#57536a', [-.48, .7, -.32], 1, [0, 0, PI / 2]); box(s, .42, .3, .03, '#d9eef5', [-.5, .3, -.09], .04); add(s, G.cyl(.16, .12, .05, 18), '#c9d2db', [.55, .6, -.32]); add(s, G.cyl(.018, .018, .2, 6), '#c9d2db', [.55, .7, -.5])
    for (let i = 0; i < 4; i++) add(s, G.cyl(.05, .04, .09, 10), RAINBOW[i], [-.5 + i * .3, 1.17, -.48]); add(s, G.cyl(.09, .09, .07, 18), '#ffd3df', [.1, .65, -.32]); add(s, G.ball(), '#ee4f68', [.1, .71, -.32], .03)
    const go = loop([[4, -.55, .04, .14, PI, 'stir'], [.6, -.55, .04, .2, PI / 2, 'walk'], [2.4, .5, .04, .14, PI, 'stir'], [.6, .5, .04, .2, -PI / 2, 'walk'], [2, -.02, .04, .3, 0, 'clap'], [.4, -.02, .04, .2, -PI / 2, 'walk']])
    return { at: t => go(t), from: [.2, 1.5], by: [1.5, 1.2], face: -2.2, treat: true, solid: [[-.7, -.4, .35], [0, -.4, .35], [.7, -.4, .35]], tap: [0, .8, 0, 1.15] }
  },
  sandpit(s) {
    add(s, G.cyl(1.25, 1.25, .16, 6), WOOD, [0, .07, 0]); add(s, G.cyl(1.1, 1.1, .04, 6), '#f7dca8', [0, .16, 0]); for (const [x, z, h] of [[-.5, -.45, .34], [-.2, -.6, .24], [-.75, -.2, .22]]) { add(s, G.cyl(.13, .17, h, 14), '#f0cd90', [x, .16 + h / 2, z]); add(s, G.cone(.15, .16, 14), '#e8bf7c', [x, .24 + h, z]) } add(s, G.cone(.05, .1, 3), '#f58bb0', [-.46, .68, -.45], 1, [0, 0, -PI / 2])
    add(s, G.cyl(.12, .09, .18, 16), '#8cc9ee', [.6, .26, -.25]); add(s, G.ring(.1, .012, PI), '#ffffff', [.6, .35, -.25]); add(s, G.cyl(.014, .014, .3, 6), '#ffd05c', [.45, .24, .4], 1, [.5, 0, .9]); add(s, G.star(), '#ff9a7a', [.15, .2, -.6], .08, [-PI / 2, 0, 0])
    return { at: t => [Math.sin(t * .3) * .2, .2, .12, -.6 + Math.sin(t * .3) * .5, 'dig'], from: [.3, 1.65], by: [1.7, 1], face: -2, fx: ['#f7dca8', '#f0cd90'], solid: [[0, 0, 1.05]], tap: [0, .3, 0, 1.15] }
  },
  trampoline(s, g, S) {
    add(s, G.ring(1.05, .09), '#8cc9ee', [0, .42, 0], 1, [PI / 2, 0, 0]); for (let i = 0; i < 6; i++) { const a = i * PI / 3; add(s, G.cyl(.04, .04, .42, 8), '#a9adb9', [Math.cos(a) * 1.05, .21, Math.sin(a) * 1.05]) } for (const a of [PI, PI * 1.25, PI * 1.5, PI * 1.75, PI * 2]) add(s, G.cyl(.03, .03, .9, 8), '#f58bb0', [Math.cos(a) * 1.08, .85, Math.sin(a) * 1.08]); add(s, G.ring(1.08, .035, PI), '#f58bb0', [0, 1.3, 0], 1, [-PI / 2, 0, 0])
    const m = add(g, G.cyl(1, 1, .03, 32), '#6d6790', [0, .42, 0])
    return { tick(t) { const d = S.busy ? Math.max(0, .3 - Math.abs(Math.sin(t * 2.9))) : 0; m.position.y = .42 - d * .35 }, at: t => { const h = Math.abs(Math.sin(t * 2.9)); return [0, .43 + (h > .3 ? (h - .3) * 1.15 : (h - .3) * .35), .1, Math.floor(t / 4.4) % 3 === 2 ? t * 5.8 : 0, h > .45 ? 'fly' : 'idle'] }, real: true, from: [0, 1.7], by: [1.7, 1], face: -2, solid: [[0, 0, 1.05]], tap: [0, .7, 0, 1.2] }
  },
  ballpit(s) {
    add(s, G.ring(1.1, .2), '#cdb8f0', [0, .2, 0], 1, [PI / 2, 0, 0]); add(s, G.ring(1.1, .16), '#ffffff', [0, .38, 0], [1, 1, .6], [PI / 2, 0, 0]); const R = rng(17); for (let i = 0; i < 95; i++) { const a = i * 2.4, r = Math.sqrt(i / 95) * .98; add(s, G.ball(), RAINBOW[R() * 6 | 0], [Math.cos(a) * r, .24 + R() * .12, Math.sin(a) * r], .115) }
    return { at: t => [Math.sin(t * .7) * .35, .2 + Math.max(0, Math.sin(t * 2.2)) * .16, Math.cos(t * .9) * .25, Math.sin(t * .7) * .9, Math.floor(t / 3) % 2 ? 'clap' : 'whee'], from: [0, 1.75], by: [1.75, 1], face: -2, fx: RAINBOW, solid: [[0, 0, 1.15]], tap: [0, .4, 0, 1.2] }
  },
}
const WHERE = { swing: [-4.7, -3.9], slide: [4.3, -4.3], climb: [0, -7], kitchen: [7.2, .3], sandpit: [-3.3, 3.6], trampoline: [-7.2, .6], ballpit: [3.6, 3.7] }

/** A toy on its own, for its little picture. */
export function toyModel(id) { const g = group(null), s = group(g), S = {}; const made = MAKE[id](s, g, S); bake(s); made.tick?.(0, 0); return g }

export function installPlay(W, BUILD, { outdoors, pair, bench }) {
  let P = null, toys = []; const built = {}
  const open = () => { for (const id in TOYS) { const on = toys.includes(id); on ? W.open.add('toy:' + id) : W.open.delete('toy:' + id); on ? W.open.delete('pad:' + id) : W.open.add('pad:' + id); if (built[id]) { built[id].g.visible = on; built[id].pad.visible = !on } } }
  W.setPlay = p => { toys = p?.toys || []; open() }
  W.toys = () => toys
  /** Another push on the swing. */
  W.push = id => { const S = built[id]?.S; if (S) S.push = (S.push || 0) + 1 }
  BUILD.play = () => {
    P = outdoors('play', ['#c9ecb0', '#bfe6a6', '#b2dd9b', '#a4d391', '#96c987', '#89bd7d'], { ph: 3.1 }); const s = group(P.g), R = rng(29)
    RAINBOW.forEach((c, i) => { add(s, G.ring(1.75 - i * .16, .085, PI), c, [0, .15, 6.1]) }); for (const x of [-1.35, 1.35]) for (const a of [-.3, 0, .3]) add(s, G.ball(), '#ffffff', [x + a, .15 + (a ? 0 : .1), 6.1], [.26, .22, .24]); P.solid(-1.35, 6.1, .4); P.solid(1.35, 6.1, .4)
    for (let i = 0; i < 9; i++) add(s, G.cyl(.42, .42, .05, 22), RAINBOW[i % 6], [Math.sin(i * .9) * .35, .012, 5 - i * 1.02], [1, 1, .85])
    for (const [x, z, k, q] of [[-8, -4.6, 1, 0], [8, -4.2, .95, 2], [-3.6, -8.2, .9, 3]]) { tree(s, x, z, q, k, R); P.solid(x, z, .5); P.hit('tree', x, 2.2, z, 1, { color: '#ffcade', h: 2.4 }) }
    bench(s, -6.9, 4.7, .75, '#c99a72'); P.solid(-6.9, 4.7, .55); P.seat('playbench', pair(-6.9, 4.7, .75), -6.9, .6, 4.7, .9); bench(s, 7, 4.6, -.8, '#c99a72'); P.solid(7, 4.6, .55); P.seat('playbench2', pair(7, 4.6, -.8), 7, .6, 4.6, .9)
    for (let i = 0; i < 40; i++) { const x = R() * 18 - 9, z = R() * 17 - 8.5; if (Math.hypot(x, z) < 9 && Math.abs(x) > 1.2 && Object.values(WHERE).every(([a, b]) => Math.hypot(x - a, z - b) > 2.3)) flower(s, x, z, ['#ffffff', '#ffc5da', '#fff0a8', '#d9c8fa'][i % 4], .75) }
    bake(s)
    for (const [id, [x, z]] of Object.entries(WHERE)) {
      const g = group(P.g, [x, 0, z]), q = group(g), S = {}, m = MAKE[id](q, g, S); bake(q)
      const pad = group(P.g, [x, 0, z]), u = group(pad); add(u, G.cyl(.95, .95, .04, 30), '#f3e3c8', [0, .02, 0]); for (let i = 0; i < 14; i++) add(u, G.ball(), RAINBOW[i % 6], [Math.cos(i * .449) * .95, .05, Math.sin(i * .449) * .95], .07); add(u, G.cyl(.04, .04, .8, 8), WOOD, [0, .4, 0]); box(u, .75, .5, .07, WHITE, [0, .9, 0], .05); add(u, G.star(), '#ffd05c', [0, .9, .05], .16); bake(u)
      built[id] = { g, pad, S }
      for (const [a, b, r] of m.solid) P.solids.push({ x: x + a, z: z + b, r, zone: 'toy:' + id }); P.solids.push({ x, z, r: .35, zone: 'pad:' + id })
      P.hit('nook', x + m.tap[0], m.tap[1], z + m.tap[2], m.tap[3], { nook: 'toy:' + id, zone: 'toy:' + id, to: [x + m.by[0], z + m.by[1]] }); P.hit('toypad', x, .6, z, .85, { toy: id, zone: 'pad:' + id, gap: 1.2 })
      P.nook('toy:' + id, { toy: id, from: [x + m.from[0], z + m.from[1]], by: [x + m.by[0], z + m.by[1]], face: m.face, act: m.act, treat: m.treat, fx: m.fx, play: true, live: true, at: (own, t) => { S.busy = .3; const p = m.at(m.real ? t : own, own); return [x + p[0], p[1], z + p[2], p[3], p[4], p[5] || 0] } })
      P.anim.push((t, dt) => { S.busy = Math.max(0, (S.busy || 0) - dt); if (!S.busy) S.ring = false; m.tick?.(t, dt) })
    }
    open(); return P
  }
}
