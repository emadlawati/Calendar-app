// The new house: outside, and the six rooms being done up. Every piece of a room
// is built on its own from what was chosen in catalog.js, so trying a tile on
// rebuilds only that. Pieces nobody has chosen yet stand there in bare plaster.
import * as THREE from 'three'
import { G, add, group, bake, rng } from './kit.js'
import { ROOMS, roomOf, partOf, doneIn, isFinished } from './catalog.js'
import { face, tint } from './finishes.js'
import { flower, tree, palm } from './world.js'

const W = 8, D = 6.4, H = 3, B = -D / 2, PI = Math.PI
const WHITE = '#fffdf8', DARK = '#57536a', WOOD = '#c99a72', GLOW = '#ffe6ae'
const box = (s, w, h, d, c, pos, r = .05, rot) => add(s, G.box(w, h, d, r), c, pos, 1, rot)
const clear = (color, opacity) => new THREE.MeshToonMaterial({ color, transparent: true, opacity, depthWrite: false })
const lights = new Map(), shining = c => { if (!lights.has(c)) lights.set(c, new THREE.MeshBasicMaterial({ color: c })); return lights.get(c) }
const books = (s, x0, x1, y, z, seed) => { const R = rng(seed); for (let x = x0; x < x1 - .08;) { const w = .07 + R() * .06, h = .24 + R() * .13; if (R() > .15) box(s, w, h, .22, ['#ee7f92', '#7fa9d8', '#8fc4a0', '#f0c066', '#b79adb', '#fff4e3'][R() * 6 | 0], [x + w / 2, y + h / 2, z], .01); x += w + .015 } }
const teddy = (s, x, y, z, k = 1) => { add(s, G.ball(), '#c9a07c', [x, y + .13 * k, z], .15 * k); add(s, G.ball(), '#c9a07c', [x, y + .34 * k, z], .115 * k); add(s, G.ball(), '#f0dcc2', [x, y + .32 * k, z + .09 * k], .055 * k); for (const a of [-1, 1]) add(s, G.ball(), '#c9a07c', [x + a * .09 * k, y + .43 * k, z], .045 * k) }
const plant = (s, x, z, k = 1, pot = '#f3dccb') => { add(s, G.cyl(.22 * k, .17 * k, .38 * k, 16), pot, [x, .19 * k, z]); for (let i = 0; i < 9; i++) add(s, G.ball(), i % 2 ? '#7fbf8a' : '#98d29a', [x + Math.cos(i * .8) * .22 * k, (.75 + (i % 3) * .22) * k, z + Math.sin(i * .8) * .18 * k], [.09 * k, .32 * k, .055 * k], [0, -i * .8, .5]) }
const chair = (s, x, z, c, ry = 0) => { const g = group(s, [x, 0, z], ry); box(g, .62, .14, .6, c, [0, .5, 0], .06); box(g, .6, .62, .13, c, [0, .88, .28], .06); add(g, G.cyl(.04, .04, .4, 8), DARK, [0, .27, 0]); for (let i = 0; i < 5; i++) add(g, G.box(.34, .05, .07, .02), DARK, [Math.sin(i * 1.257) * .17, .07, Math.cos(i * 1.257) * .17], 1, [0, i * 1.257 + PI / 2, 0]) }
const disc = (s, x, z, r, c, k = 1) => { add(s, G.cyl(r, r, .035, 40), c, [x, .025, z], [1, 1, k]); add(s, G.ring(r * .9, .025), WHITE, [x, .042, z], [1, k, .3], [PI / 2, 0, 0]) }

// Hanging lights, the same four styles in every room
const hang = spots => (s, v) => { for (const [x, z, y = 2.05] of spots) {
  add(s, G.cyl(.012, .012, H - y, 6), DARK, [x, (H + y) / 2, z])
  if (v === 'cones') { add(s, G.cone(.26, .28, 24), '#e7c27a', [x, y, z]); add(s, G.ball(), GLOW, [x, y - .13, z], .1) }
  else if (v === 'globes') { add(s, G.ball(), '#fff3d2', [x, y - .06, z], .2); add(s, G.cyl(.06, .06, .1, 12), '#e3b45c', [x, y + .15, z]) }
  else if (v === 'rattan') { for (let i = 0; i < 5; i++) add(s, G.ring(.12 + i * .055, .02), i % 2 ? '#d9b07f' : '#c99a6a', [x, y + .14 - i * .06, z], 1, [PI / 2, 0, 0]); add(s, G.ball(), GLOW, [x, y - .04, z], .1) }
  else if (v === 'lantern') { add(s, G.cone(.2, .2, 8), '#d9a94f', [x, y + .22, z]); add(s, G.cyl(.17, .13, .32, 8), GLOW, [x, y - .02, z]); for (let i = 0; i < 8; i++) add(s, G.cyl(.014, .014, .36, 5), '#c08f3a', [x + Math.cos(i * PI / 4) * .16, y - .02, z + Math.sin(i * PI / 4) * .16]); add(s, G.cone(.13, .13, 8), '#d9a94f', [x, y - .24, z], 1, [PI, 0, 0]) }
  else { add(s, G.cyl(.035, .035, .08, 8), DARK, [x, y + .1, z]); add(s, G.ball(), '#fff6de', [x, y, z], .07) }
} }
const rug = (x, z, r, k) => (s, v) => disc(s, x, z, r, v ? tint(v) : '#d9d1cd', k)
const frame = (s, x, y, w, h, c) => { box(s, w, .06, .05, c, [x, y + h / 2, B + .04], .02); box(s, w, .06, .05, c, [x, y - h / 2, B + .04], .02); for (const a of [-1, 1]) box(s, .06, h, .05, c, [x + a * w / 2, y, B + .04], .02) }

/* Each piece is (s, v, g, all): s gets merged into one mesh, g keeps patterned
   and see-through parts, v is the choice or undefined, all is the whole room. */
const PIECES = {
  kitchen: {
    tile(s, v, g) { face(g, 5.6, .78, v, [-.6, 1.32, B + .02]) },
    cabinet(s, v) { const c = tint(v), l = new THREE.Color(c).lerp(new THREE.Color('#ffffff'), .22).getStyle()
      box(s, 5.6, .84, .7, c, [-.6, .45, B + .37]); for (let i = 0; i < 8; i++) if (i !== 6) box(s, .62, .7, .04, l, [-3.02 + i * .69, .46, B + .73], .04)
      for (const [x, w] of [[-2.75, 1.3], [1.55, 1.3]]) { box(s, w, .85, .4, c, [x, 2.15, B + .22]); for (const a of [-.25, .25]) box(s, w / 2 - .07, .74, .04, l, [x + a * w, 2.15, B + .43], .04) }
      box(s, 2.3, .84, .85, c, [.2, .45, .1]); for (let i = 0; i < 3; i++) box(s, .66, .66, .04, l, [-.55 + i * .75, .46, .54], .04) },
    counter(s, v, g) { const c = tint(v); box(s, 5.7, .09, .78, c, [-.6, .91, B + .4], .03); face(g, 5.66, .74, v, [-.6, .958, B + .4], [-PI / 2, 0, 0]); box(s, 2.6, .09, 1.15, c, [.2, .91, .15], .03); face(g, 2.56, 1.11, v, [.2, .958, .15], [-PI / 2, 0, 0])
      box(s, .7, .02, .5, DARK, [1.12, .965, B + .4], .02); for (const a of [-1, 1]) for (const b of [-1, 1]) add(s, G.ring(.08, .012), '#a9adb9', [1.12 + a * .16, .98, B + .4 + b * .12], 1, [PI / 2, 0, 0])
      box(s, .8, .02, .44, '#cfd6dd', [-.6, .965, B + .42], .03); box(s, .68, .02, .34, '#a9b4bf', [-.6, .975, B + .42], .03)
      add(s, G.cyl(.16, .1, .1, 20), '#f3dccb', [.75, 1.01, .15]); for (let i = 0; i < 4; i++) add(s, G.ball(), i % 2 ? '#f0c066' : '#e98a72', [.75 + Math.cos(i * 1.6) * .07, 1.08, .15 + Math.sin(i * 1.6) * .07], .06) },
    metal(s, v) { const c = tint(v); for (let i = 0; i < 8; i++) box(s, .24, .035, .035, c, [-3.02 + i * .69, .73, B + .78], .015); for (const x of [-2.75, 1.55]) for (const a of [-.06, .06]) box(s, .03, .22, .035, c, [x + a, 1.9, B + .47], .01); for (let i = 0; i < 3; i++) box(s, .24, .035, .035, c, [-.55 + i * .75, .72, .59], .015)
      add(s, G.cyl(.025, .03, .34, 10), c, [-.6, 1.12, B + .2]); add(s, G.ring(.09, .022, PI), c, [-.6, 1.29, B + .29], 1, [0, PI / 2, 0]); add(s, G.cyl(.02, .02, .08, 8), c, [-.6, 1.25, B + .38]) },
    light: hang([[-.65, .15], [.2, .15], [1.05, .15]]),
  },
  bathroom: {
    bath(s, v, g, all) { const m = tint(all.metal), x = 2.1, z = -2.05
      const tub = () => { add(s, G.cyl(.5, .4, .56, 34), v ? '#ffffff' : tint(), [x, .34, z], [2.15, 1, 1.05]); add(s, G.ring(.5, .035), v ? WHITE : tint(), [x, .62, z], [2.15, 1.05, 1], [PI / 2, 0, 0]); add(s, G.cyl(.46, .46, .02, 34), v ? '#bfe8ee' : '#cfc7c3', [x, .6, z], [2.15, 1, 1.05]); if (v) for (let i = 0; i < 9; i++) add(s, G.ball(), '#ffffff', [x + .45 + Math.cos(i * 2.4) * .32, .63, z + Math.sin(i * 2.4) * .26], .06 + i % 3 * .025); for (const a of [-1, 1]) add(s, G.ball(), m, [x + a * .7, .06, z + .3], .07) }
      const shower = (px, w) => { add(s, G.cyl(.02, .02, 1.3, 8), m, [px, 1.75, B + .1]); add(s, G.cyl(.02, .02, .4, 8), m, [px, 2.38, B + .3], 1, [PI / 2, 0, 0]); add(s, G.cyl(.16, .16, .03, 22), m, [px, 2.34, B + .5]); const q = add(g, G.box(w, 1.95, .03, .01), clear('#d4eef3', .34), [px, 1.05, -1.42]); q.castShadow = false; box(s, w, .03, .05, m, [px, 2.04, -1.42], .01) }
      if (!v) return tub()
      if (v !== 'walkin') tub()
      if (v === 'walkin') { box(s, 2.3, .1, 1.75, '#ffffff', [x, .05, B + .9], .04); box(s, 2.1, .02, 1.55, '#e9f1f2', [x, .105, B + .9], .03); shower(x, 1.5); add(s, G.cyl(.05, .05, .02, 12), m, [x, .12, B + .9]); box(s, .5, .4, .35, WOOD, [x + .8, .3, B + .45], .04) }
      if (v === 'both') shower(x + .55, 1) },
    vanity(s, v) { const c = tint(v), l = new THREE.Color(c).lerp(new THREE.Color('#ffffff'), .2).getStyle(); box(s, 2, .62, .62, c, [-1.9, .53, B + .33]); for (const a of [-.5, .5]) box(s, .9, .5, .04, l, [-1.9 + a, .53, B + .65], .04); box(s, 2.1, .08, .7, '#ffffff', [-1.9, .88, B + .36], .03); for (const a of [-.5, .5]) { add(s, G.cyl(.26, .18, .16, 26), '#ffffff', [-1.9 + a, 1, B + .4]); add(s, G.cyl(.22, .22, .01, 26), '#d5e9ee', [-1.9 + a, 1.085, B + .4]) } add(s, G.cyl(.05, .05, .16, 12), '#f3bfc6', [-1.9, 1, B + .35]); add(s, G.cyl(.02, .02, .06, 8), '#e3b45c', [-1.9, 1.11, B + .35]) },
    mirror(s, v) { const y = 1.8, x = -1.9, glass = v ? '#d9eef5' : '#d8d1cd', F = '#e3c08a'
      const one = px => v === 'arch' ? (add(s, G.shape('mirrorF', q => { q.moveTo(-.4, -.55); q.lineTo(-.4, .15); q.absarc(0, .15, .4, PI, 0, true); q.lineTo(.4, -.55) }, .04, .01), F, [px, y, B + .04]), add(s, G.shape('mirrorG', q => { q.moveTo(-.34, -.49); q.lineTo(-.34, .15); q.absarc(0, .15, .34, PI, 0, true); q.lineTo(.34, -.49) }, .02, .005), glass, [px, y, B + .08])) : (add(s, G.cyl(.46, .46, .04, 34), F, [px, y, B + .04], 1, [PI / 2, 0, 0]), add(s, G.cyl(.4, .4, .02, 34), glass, [px, y, B + .075], 1, [PI / 2, 0, 0]))
      if (v === 'arch' || v === 'round') { one(x - .5); one(x + .5) } else { box(s, 1.9, .95, .04, F, [x, y, B + .04], .08); box(s, 1.8, .85, .03, glass, [x, y, B + .07], .06) }
      if (v) for (const a of [-1, 1]) box(s, .3, .03, .01, '#ffffff', [x + a * .5 - .08, y + .15, B + .1], .01, [0, 0, .7]) },
    metal(s, v) { const c = tint(v); for (const a of [-.5, .5]) { add(s, G.cyl(.02, .025, .26, 8), c, [-1.9 + a, 1.05, B + .12]); add(s, G.cyl(.018, .018, .2, 8), c, [-1.9 + a, 1.17, B + .2], 1, [PI / 2, 0, 0]); box(s, .24, .03, .03, c, [-1.9 + a, .72, B + .69], .01) }
      for (const z of [-.4, .6]) add(s, G.cyl(.02, .02, .12, 8), c, [-W / 2 + .07, 1.35, z], 1, [0, 0, PI / 2]); add(s, G.cyl(.022, .022, 1.1, 8), c, [-W / 2 + .13, 1.35, .1], 1, [PI / 2, 0, 0]); box(s, .06, .75, .6, '#f3bfc6', [-W / 2 + .14, 1, .1], .03); box(s, .07, .06, .61, '#ffffff', [-W / 2 + .14, .72, .1], .02)
      add(s, G.cyl(.018, .018, .16, 8), c, [.72, .75, B + .09], 1, [0, 0, PI / 2]) },
  },
  office: {
    desk(s, v) { const c = tint(v), x = -1.4; box(s, 2.6, .08, .85, c, [x, .8, B + .5], .03); for (const a of [-1.15, 1.15]) for (const b of [.2, .8]) add(s, G.cyl(.035, .03, .77, 8), c, [x + a, .39, B + b]); box(s, .55, .5, .6, c, [x + .85, .52, B + .48], .04)
      box(s, 1, .6, .05, DARK, [x - .1, 1.32, B + .3], .04); box(s, .92, .52, .02, '#a9cbe8', [x - .1, 1.32, B + .335], .03); box(s, .08, .2, .06, DARK, [x - .1, .94, B + .28], .02); box(s, .36, .03, .2, DARK, [x - .1, .85, B + .3], .02); box(s, .55, .03, .18, '#ffffff', [x - .1, .855, B + .65], .02); add(s, G.cyl(.05, .04, .1, 12), '#ffffff', [x + .55, .89, B + .6]); add(s, G.cyl(.045, .045, .01, 12), '#8a5c43', [x + .55, .94, B + .6]); box(s, .3, .06, .4, '#ee7f92', [x + .95, .87, B + .5], .01, [0, .2, 0]) },
    storage(s, v) { const x = -1.4, c = v ? WOOD : tint(); if (v === 'pegboard') { box(s, 2.6, 1.05, .05, '#f3e3cd', [x, 2.22, B + .04], .04); for (let i = 0; i < 48; i++) add(s, G.cyl(.014, .014, .01, 6), '#c9a884', [x - 1.18 + i % 12 * .215, 1.86 + (i / 12 | 0) * .24, B + .07], 1, [PI / 2, 0, 0]); for (const [a, y, q] of [[-.8, 2.4, '#ee7f92'], [-.3, 2.1, '#7fa9d8'], [.9, 2.45, '#8fc4a0']]) box(s, .24, .3, .03, q, [x + a, y, B + .09], .02); add(s, G.ring(.12, .03), '#f0c066', [x + .35, 2.4, B + .1]); box(s, .7, .04, .18, WOOD, [x + .6, 1.95, B + .15], .01); add(s, G.cyl(.06, .05, .12, 12), '#f3bfc6', [x + .5, 2.03, B + .15]); add(s, G.ball(), '#8fc99a', [x + .5, 2.14, B + .15], .09) }
      else if (v === 'cabinets') { for (let i = 0; i < 4; i++) { box(s, .66, .95, .38, '#fff6ea', [x - 1 + i * .67, 2.27, B + .2], .04); box(s, .57, .85, .03, '#ffffff', [x - 1 + i * .67, 2.27, B + .4], .03); add(s, G.ball(), '#e3b45c', [x - 1 + i * .67 + (i % 2 ? -.2 : .2), 1.93, B + .43], .03) } }
      else for (let y = 0; y < 2; y++) { box(s, 2.7, .06, .32, c, [x, 1.85 + y * .52, B + .18], .02); if (v) { books(s, x - 1.28, x + .3 + y * .5, 1.88 + y * .52, B + .18, 5 + y); add(s, G.cyl(.07, .05, .14, 12), '#ffffff', [x + 1.05, 1.95 + y * .52, B + .18]); add(s, G.ball(), '#8fc99a', [x + 1.05, 2.08 + y * .52, B + .18], .11) } } },
    corner(s, v, g) { const x = 2.4, z = B + .6
      if (v === 'gaming') { box(s, 2, .07, .8, DARK, [x, .76, z - .1], .02); for (const a of [-.9, .9]) box(s, .07, .74, .7, DARK, [x + a, .38, z - .1], .02); box(s, 1.5, .62, .05, '#3f3b50', [x, 1.32, z - .32], .04); const q = add(g, G.box(1.42, .54, .02, .03), shining('#a9a4f5'), [x, 1.32, z - .285]); q.castShadow = false; for (let i = 0; i < 5; i++) add(s, i % 2 ? G.star() : G.heart(), '#ffffff', [x - .5 + i * .25, 1.3 + (i % 2) * .1, z - .26], [.05, .05, .02]); box(s, .3, .5, .5, '#3f3b50', [x + .78, 1.05, z - .1], .04); for (let i = 0; i < 3; i++) add(g, G.ring(.09, .02), shining(['#ff9dbe', '#9adcf5', '#c8aef5'][i]), [x + .62, .92 + i * .14, z + .05], [.6, .6, .6], [0, -PI / 2, 0]).castShadow = false; box(s, .6, .03, .18, '#ffffff', [x - .1, .81, z + .1], .02); chair(s, x - .1, z + .65, '#ee7f92') }
      else if (v === 'printer') { box(s, 2, .1, .85, WOOD, [x, .78, z - .08], .03); for (const a of [-.9, .9]) box(s, .1, .75, .75, WOOD, [x + a, .38, z - .08], .03); box(s, .75, .12, .65, DARK, [x - .4, .9, z - .1], .03); for (const a of [-.34, .34]) box(s, .05, .8, .05, DARK, [x - .4 + a, 1.32, z - .25], .01); box(s, .75, .05, .05, DARK, [x - .4, 1.72, z - .25], .01); box(s, .7, .04, .04, '#a9adb9', [x - .4, 1.38, z - .2], .01); box(s, .12, .16, .12, '#f0803c', [x - .32, 1.36, z - .14], .02); add(s, G.heart(), '#f58bb0', [x - .4, 1.09, z - .1], .12); ['#f58bb0', '#8cc9ee', '#ffd05c'].forEach((c, i) => { add(s, G.cyl(.17, .17, .09, 22), c, [x + .45 + i * .06, 1, z - .3 + i * .22], 1, [PI / 2, 0, .1]) }); add(s, G.star(), '#ffd05c', [x + .8, .93, z + .15], .09) }
      else if (v === 'reading') { box(s, 1.1, .35, .95, '#e58ea5', [x, .32, z], .14); box(s, 1.1, .95, .26, '#e58ea5', [x, .8, z - .36], .13); for (const a of [-.5, .5]) box(s, .24, .6, .9, '#d97c95', [x + a, .48, z], .11); box(s, .5, .38, .14, '#fff3e6', [x, .72, z - .16], .07, [-.2, 0, .1]); add(s, G.cyl(.02, .02, 1.9, 8), DARK, [x + .95, .95, z - .2]); add(s, G.cyl(.18, .18, .04, 18), DARK, [x + .95, .03, z - .2]); add(s, G.cone(.28, .3, 22), GLOW, [x + .95, 1.95, z - .2]); for (let i = 0; i < 5; i++) box(s, .34, .07, .26, ['#7fa9d8', '#f0c066', '#8fc4a0', '#ee7f92', '#b79adb'][i], [x - .95, .06 + i * .075, z + .1], .01, [0, i * .5, 0]) }
      else if (v === 'weights') { box(s, 1.9, .06, 1.4, '#6f6b80', [x, .03, z + .1], .02); for (const y of [.4, .85]) { box(s, 1.7, .06, .35, DARK, [x, y, z - .3], .02); for (let i = 0; i < 5; i++) { const px = x - .66 + i * .33, r = .1 + i * .012; for (const a of [-.1, .1]) add(s, G.cyl(r, r, .07, 14), ['#ee7f92', '#8cc9ee', '#8fd8c0', '#ffd05c', '#c4a3ec'][i], [px, y + .14, z - .3 + a], 1, [PI / 2, 0, 0]); add(s, G.cyl(.025, .025, .2, 8), '#c9d2db', [px, y + .14, z - .3], 1, [PI / 2, 0, 0]) } } for (const a of [-.85, .85]) box(s, .06, 1, .3, DARK, [x + a, .5, z - .3], .02); box(s, 1.2, .12, .34, '#3f3b50', [x, .42, z + .45], .05); for (const a of [-.45, .45]) box(s, .07, .36, .28, DARK, [x + a, .18, z + .45], .02) }
      else { box(s, 1.1, .8, .8, tint(), [x - .3, .4, z - .1], .04); box(s, .7, .5, .6, '#d8cfca', [x - .2, 1.05, z - .1], .04); box(s, .6, .6, .6, '#d8cfca', [x + .65, .3, z], .04) } },
    rug: rug(0, .6, 1.5, .8), light: hang([[-1.4, -1.4], [1.3, .4]]),
  },
  bedroom: {
    feature(s, v) { if (v === 'panels') for (let i = 0; i < 31; i++) box(s, .09, 2.7, .06, i % 2 ? '#c99a72' : '#d5aa82', [-2.4 + i * .16, 1.42, B + .04], .015)
      else if (v === 'moulding') for (const x of [-1.75, 0, 1.75]) { frame(s, x, 1.95, 1.45, 1.4, WHITE); frame(s, x, .65, 1.45, .75, WHITE) }
      else if (v === 'arches') { add(s, G.shape('bigarch', q => { q.moveTo(-1.6, 0); q.lineTo(-1.6, 1.1); q.absarc(0, 1.1, 1.6, PI, 0, true); q.lineTo(1.6, 0) }, .02, .005), '#e9b39c', [0, .02, B + .02]); add(s, G.shape('midarch', q => { q.moveTo(-1.2, 0); q.lineTo(-1.2, 1); q.absarc(0, 1, 1.2, PI, 0, true); q.lineTo(1.2, 0) }, .02, .005), '#f5cfb9', [0, .02, B + .045]) }
      else if (v === 'curtain') { for (let i = 0; i < 25; i++) add(s, G.cyl(.09, .12, 2.65, 10), i % 2 ? '#f6e3e4' : '#ecd2d6', [-2.4 + i * .2, 1.4, B + .13]); add(s, G.cyl(.03, .03, 5.2, 8), '#e3b45c', [0, 2.75, B + .13], 1, [0, 0, PI / 2]) } },
    bed(s, v) { const c = tint(v); box(s, 2.5, .3, 2.6, c, [0, .24, -1.8], .08); box(s, 2.6, 1.25, .2, c, [0, .75, B + .2], .18); for (const a of [-.62, .62]) box(s, 1.1, .8, .06, new THREE.Color(c).lerp(new THREE.Color('#ffffff'), .25).getStyle(), [a, .88, B + .32], .12)
      for (const a of [-1.75, 1.75]) { box(s, .62, .5, .5, c, [a, .27, B + .35], .05); add(s, G.ball(), '#e3b45c', [a, .3, B + .62], .035); add(s, G.cyl(.05, .09, .22, 12), '#fff3e6', [a, .63, B + .35]); add(s, G.cone(.2, .26, 20), GLOW, [a, .86, B + .35]) } },
    bedding(s, v) { const c = v ? tint(v) : '#efe9e5', soft = new THREE.Color(c).lerp(new THREE.Color('#ffffff'), .5).getStyle(); box(s, 2.3, .26, 2.45, '#fffdf8', [0, .5, -1.78], .1); if (!v) return; box(s, 2.42, .2, 1.65, c, [0, .62, -1.36], .1); box(s, 2.44, .08, .35, soft, [0, .74, -2.05], .04); for (const a of [-.58, .58]) { box(s, .92, .24, .5, '#ffffff', [a, .76, -2.75], .11, [-.3, 0, 0]); box(s, .6, .22, .3, c, [a, .8, -2.42], .09, [-.35, 0, 0]) } add(s, G.heart(), soft, [0, .86, -2.32], .14, [-.5, 0, 0]) },
    rug: rug(0, .55, 1.75, .62), light: hang([[-1.75, -2.4, 1.85], [1.75, -2.4, 1.85]]),
  },
  nursery: {
    mural(s, v) { const at = (geo, c, x, y, k, z = .03) => add(s, geo, c, [x, y, B + z], k).castShadow = false
      if (v === 'clouds') for (const [x, y, k] of [[-1.7, 2.3, 1], [.2, 2.55, .8], [1.9, 2.15, 1.1], [-.5, 1.75, .7]]) { for (const [a, b, r] of [[-.32, 0, .22], [0, .1, .3], [.33, 0, .23]]) at(G.ball(), '#ffffff', x + a * k, y + b * k, [r * k, r * k, .04]); at(G.ball(), '#ffc5da', x + .1 * k, y - .28 * k, [.03, .05, .02]); at(G.ball(), '#a9cbe8', x - .2 * k, y - .36 * k, [.03, .05, .02]) }
      if (v === 'rainbow') { ['#f59aa9', '#ffc48f', '#ffe39a', '#a9dcb1', '#a6d3f2', '#cdb8f0'].forEach((c, i) => { add(s, new THREE.TorusGeometry(1.5 - i * .17, .08, 8, 44, PI), c, [0, 1.15, B + .03], [1, 1, .3]).castShadow = false }); for (const x of [-1.1, 1.1]) for (const a of [-.25, .05, .33]) at(G.ball(), '#ffffff', x + a, 1.15 + (a > 0 && a < .1 ? .08 : 0), [.25, .22, .06], .06) }
      if (v === 'stars') { box(s, 5, 1.9, .03, '#5f6ba8', [0, 1.95, B + .02], .3); at(G.ball(), '#ffe9a8', 1.6, 2.35, [.33, .33, .03], .05); at(G.ball(), '#5f6ba8', 1.74, 2.43, [.29, .29, .035], .06); const R = rng(31); for (let i = 0; i < 26; i++) add(s, G.star(), i % 4 ? '#ffffff' : '#ffd9a0', [-2.2 + R() * 4.4, 1.2 + R() * 1.5, B + .05], .03 + R() * .06, [0, 0, R()]).castShadow = false }
      if (v === 'dunes') { box(s, 5, 1.7, .03, '#fbdcc0', [0, 1.85, B + .02], .3); at(G.cyl(.32, .32, .02, 30), '#ffb27f', 1.2, 2.3, 1); s.children.at(-1).rotation.x = PI / 2; ['#f0bd94', '#e5a67c', '#d99068'].forEach((c, i) => { for (const x of [-1.3 + i * .5, 1.1 - i * .4]) at(G.shape('dune', q => { q.moveTo(-1.25, 0); q.quadraticCurveTo(-.2, .15, .1, .62); q.quadraticCurveTo(.5, .2, 1.25, 0) }, .01, .004), c, x, 1.02 - i * .0, [1, 1 - i * .27, 1], .04 + i * .015) }); at(G.ball(), '#a5704f', -.95, 1.72, [.16, .1, .02], .07); at(G.ball(), '#a5704f', -.92, 1.83, [.06, .07, .02], .07); at(G.ball(), '#a5704f', -.74, 1.84, [.05, .045, .02], .07); for (const a of [-1.06, -.98, -.9, -.84]) box(s, .025, .2, .01, '#a5704f', [a, 1.58, B + .07], .005) } },
    bed(s, v) { const x = -2.4, z = -1.9, c = v ? '#fffaf2' : tint()
      if (v === 'housebed' || v === 'canopy') { box(s, 1.5, .28, 2.3, v === 'canopy' ? '#fffaf2' : '#dcb48a', [x, .22, z], .06); box(s, 1.4, .2, 2.2, '#ffffff', [x, .44, z], .08); box(s, 1.46, .12, 1.4, '#f7bccb', [x, .54, z + .35], .06); box(s, .8, .16, .4, '#ffffff', [x, .6, z - .8], .08, [-.2, 0, 0]); teddy(s, x + .35, .6, z - .55, .8) }
      if (v === 'housebed') { for (const a of [-.72, .72]) for (const b of [-1.1, 1.1]) box(s, .08, 1.5, .08, '#dcb48a', [x + a, .8, z + b], .02); for (const b of [-1.1, 1.1]) for (const a of [-1, 1]) box(s, 1.06, .08, .08, '#dcb48a', [x + a * .36, 1.88, z + b], .02, [0, 0, a * -.8]); box(s, .08, .08, 2.3, '#dcb48a', [x, 2.24, z], .02); for (let i = 0; i < 8; i++) add(s, G.cone(.1, .18, 3), ['#f59aa9', '#ffe39a', '#a6d3f2', '#a9dcb1'][i % 4], [x + .74, 1.44 - Math.sin(i / 7 * PI) * .1, z - .95 + i * .27], [.3, 1, 1], [PI, 0, 0]) }
      else if (v === 'canopy') { add(s, G.cyl(.05, .85, 1.5, 24), '#fbdfe6', [x, 1.95, z - .75], [1, 1, .55]); add(s, G.ring(.12, .03), '#e3b45c', [x, 2.7, z - .75], 1, [PI / 2, 0, 0]); add(s, G.star(), '#ffd05c', [x, 2.82, z - .75], .09); box(s, 1.6, .75, .1, '#fffaf2', [x, .7, z - 1.15], .2) }
      else { box(s, 1.17, 1.15, .08, c, [x, .68, z - .95], .2); for (const y of [.3, 1]) box(s, 1.17, .08, .07, c, [x, y, z + .95], .02); for (let i = 0; i < 6; i++) add(s, G.cyl(.022, .022, .7, 6), c, [x - .4 + i * .16, .65, z + .95]); for (const a of [-.55, .55]) for (const b of [-.95, .95]) { box(s, .08, 1, .08, c, [x + a, .55, z + b], .02); add(s, G.ball(), v ? '#f58bb0' : c, [x + a, 1.09, z + b], .06) } for (const a of [-.55, .55]) { box(s, .06, .07, 1.9, c, [x + a, 1, z], .02); for (let i = 0; i < 9; i++) add(s, G.cyl(.022, .022, .72, 6), c, [x + a, .65, z - .8 + i * .2]) } box(s, 1.05, .2, 1.8, v ? '#ffe1ea' : '#d8cfca', [x, .42, z], .06); if (v) teddy(s, x + .1, .5, z - .5) } },
    play(s, v) { const x = 2.4, z = -2
      if (v === 'tent') { for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; add(s, G.cyl(.025, .025, 2.4, 6), WOOD, [x + Math.sin(a) * .48, 1.1, z + Math.cos(a) * .48], 1, [-Math.cos(a) * .4, 0, Math.sin(a) * .4]) } add(s, G.cone(1.05, 1.8, 4), '#fff3e6', [x, .92, z], 1, [0, PI / 4, 0]); add(s, G.shape('flap', q => { q.moveTo(-.4, 0); q.lineTo(0, 1.15); q.lineTo(.4, 0) }, .01, .004), '#f7bccb', [x, .04, z + .77], 1, [-.39, 0, 0]); disc(s, x, z + .85, .45, '#ffe39a', .6); for (let i = 0; i < 5; i++) add(s, G.star(), '#f0c066', [x + [-.5, .5, -.35, .4, 0][i], [.4, .5, .95, 1, 1.4][i], z + [.72, .68, .5, .47, .32][i]], .05, [-.39, 0, 0]) }
      else if (v === 'kitchenette') { box(s, 1.7, .75, .6, '#fbdfe6', [x, .4, z - .7], .05); box(s, 1.8, .06, .68, '#fffaf2', [x, .8, z - .7], .02); box(s, 1.7, .7, .12, '#fbdfe6', [x, 1.2, z - .95], .05); box(s, 1.5, .05, .22, '#fffaf2', [x, 1.35, z - .82], .01); for (const a of [-.55, -.2]) add(s, G.cyl(.12, .12, .02, 18), DARK, [x + a, .84, z - .7]); box(s, .5, .45, .03, '#d9eef5', [x - .4, .42, z - .39], .04); box(s, .5, .04, .04, '#e3b45c', [x - .4, .69, z - .37], .01); add(s, G.cyl(.16, .12, .06, 18), '#c9d2db', [x + .45, .83, z - .7]); add(s, G.cyl(.11, .09, .14, 16), '#8fd8c0', [x - .55, .92, z - .7]); for (let i = 0; i < 4; i++) add(s, G.cyl(.05, .04, .09, 10), ['#f59aa9', '#a6d3f2', '#ffe39a', '#cdb8f0'][i], [x - .5 + i * .3, 1.42, z - .82]) }
      else if (v === 'rocker') { const g = group(s, [x, 0, z], -.6); for (const a of [-.2, .2]) add(g, G.ring(.75, .035, PI * .55), WOOD, [a, .8, 0], 1, [0, PI / 2, PI + PI * .225]); add(g, G.ball(), '#fff3e6', [0, .75, 0], [.24, .24, .42]); add(g, G.ball(), '#fff3e6', [0, 1.15, .42], [.14, .26, .17], [.5, 0, 0]); add(g, G.ball(), '#fff3e6', [0, 1.3, .58], [.12, .12, .22], [.3, 0, 0]); for (let i = 0; i < 5; i++) add(g, G.ball(), '#f58bb0', [0, 1.42 - i * .12, .32 - i * .06], .09); for (const a of [-1, 1]) { for (const b of [-.25, .25]) add(g, G.cyl(.045, .04, .55, 8), '#fff3e6', [a * .17, .4, b]); add(g, G.ball(), DARK, [a * .1, 1.34, .62], .025) } box(g, .4, .08, .34, '#8cc9ee', [0, .98, -.05], .04) }
      else { box(s, .9, .7, .7, tint(), [x - .2, .35, z - .4], .04); box(s, .55, .45, .5, '#d8cfca', [x + .55, .23, z - .1], .04) } },
    rug: rug(0, .6, 1.6, .85), light: hang([[0, -.4]]),
  },
  living: {
    feature(s, v, g) { if (v === 'majlis') { for (let i = 0; i < 4; i++) { const x = -1.95 + i * 1.3; box(s, 1.24, .34, .85, '#a8454f', [x, .2, B + .5], .1); box(s, 1.24, .62, .24, '#8f3843', [x, .62, B + .2], .1); for (let k = 0; k < 4; k++) add(s, G.ball(), '#e9c987', [x - .42 + k * .28, .72, B + .33], [.06, .06, .02]); box(s, 1.24, .06, .02, '#e9c987', [x, .24, B + .93], .01) } for (const x of [-1.3, 1.3]) box(s, .44, .42, .16, '#e9c987', [x, .56, B + .46], .08, [-.25, 0, .1]); face(g, 5.2, 1.1, 'stargreen', [0, 2.1, B + .015]); box(s, 5.3, .07, .05, '#c99a72', [0, 2.67, B + .04], .02); box(s, 5.3, .07, .05, '#c99a72', [0, 1.53, B + .04], .02) }
      else if (v === 'bookwall') { box(s, 5.2, 2.6, .1, '#c99a72', [0, 1.35, B + .06], .03); for (const x of [-2.58, -1.1, 1.1, 2.58]) box(s, .08, 2.6, .42, '#d5aa82', [x, 1.35, B + .22], .02); for (let y = 0; y < 5; y++) for (const a of [-1.84, 1.84]) { box(s, 1.45, .06, .4, '#d5aa82', [a, .12 + y * .62, B + .22], .02); if (y < 4) books(s, a - .65, a + (y % 2 ? .25 : .62), .15 + y * .62, B + .24, 3 + y * 7 + (a > 0 ? 1 : 0)) } box(s, 2.1, .45, .5, '#fff6ea', [0, .27, B + .27], .04); box(s, 1.9, 1.05, .06, '#3f3b50', [0, 1.5, B + .2], .05); box(s, 1.8, .95, .02, '#7f8fc0', [0, 1.5, B + .24], .04); plant(s, .75, B + .3, .01) }
      else { const c = v ? '#f3ece4' : tint(); box(s, 2.4, 1.35, .45, c, [0, .68, B + .24], .04); box(s, 2.7, .12, .6, v ? WOOD : tint(), [0, 1.4, B + .28], .03); box(s, 1.3, .85, .04, v ? '#5b4a50' : '#cfc7c3', [0, .5, B + .47], .06); if (v) { for (let i = 0; i < 5; i++) { const q = add(g, G.ball(), shining(i % 2 ? '#ffb05c' : '#ff8a5c'), [-.3 + i * .15, .32, B + .52], [.1, .2 + (i % 2) * .1, .04]); q.castShadow = false; q.userData.flame = i } for (const a of [-.15, .15]) add(s, G.cyl(.06, .06, .7, 10), '#8a5c43', [0, .16, B + .56], 1, [0, a * 2, PI / 2]); add(s, G.cyl(.55, .55, .05, 34), '#e3c08a', [0, 2.15, B + .04], 1, [PI / 2, 0, 0]); add(s, G.cyl(.49, .49, .02, 34), '#d9eef5', [0, 2.15, B + .075], 1, [PI / 2, 0, 0]); for (const x of [-1, 1]) { add(s, G.cyl(.05, .05, .25, 12), '#fff3e6', [x, 1.58, B + .3]); add(s, G.ball(), GLOW, [x, 1.75, B + .3], [.03, .06, .03]) } add(s, G.cyl(.09, .06, .2, 14), '#f3bfc6', [.7, 1.56, B + .3]); for (let i = 0; i < 4; i++) add(s, G.ball(), '#ee7f92', [.62 + i * .05, 1.76 + i % 2 * .06, B + .3], .05) } } },
    sofa(s, v) { const c = tint(v), l = new THREE.Color(c).lerp(new THREE.Color('#ffffff'), .4).getStyle(), q = group(s, [-3.2, 0, .3], PI / 2); box(q, 2.7, .42, 1, c, [0, .3, 0], .14); box(q, 2.7, .75, .34, c, [0, .68, -.4], .14); for (const a of [-1, 1]) { box(q, .34, .62, 1.05, c, [a * 1.3, .42, 0], .14); box(q, .42, .42, .16, l, [a * .92, .74, -.12], .1, [-.25, 0, a * .12]) } },
    table(s, v, g) { const c = tint(v); add(s, G.cyl(.62, .62, .08, 34), c, [.1, .42, .45]); if (v) { const q = face(g, 1, 1, v, [.1, .463, .45], [-PI / 2, 0, 0]); q.scale.setScalar(.85) } for (let i = 0; i < 3; i++) add(s, G.cyl(.045, .035, .4, 8), v ? '#c99a72' : c, [.1 + Math.cos(i * 2.1) * .4, .2, .45 + Math.sin(i * 2.1) * .4]); add(s, G.lathe([[.03, .3], [.07, .24], [.12, .1], [.1, 0]]), '#e3b45c', [.2, .47, .4]); add(s, G.cone(.03, .14, 8), '#e3b45c', [.33, .66, .4], 1, [0, 0, -1.2]); for (const a of [-.12, .02]) add(s, G.cyl(.04, .03, .06, 10), '#ffffff', [a, .5, .62]) },
    rug: rug(-.4, .5, 2.05, .72), light: hang([[-.2, .2]]),
  },
}
/* What never changes, where you cannot walk, what you can tap, and where the window is. */
const FIXED = {
  kitchen: { window: [-.6, 2.27, 1.7, .95], block: [[-3.2, -2.75, 2, -2.75, .55], [-.6, .15, 1, .15, .65]], solid: [[3.2, -2.7, .65], [-.3, 1.15, .28], [.7, 1.15, .28]], hits: [['cabinet', -2.6, .9, -2.6, 1, [-2.6, -1.5]], ['tile', -1.4, 1.3, -3, .5, [-1.4, -1.5]], ['metal', -.6, 1.1, -2.8, .5, [-.6, -1.5]], ['counter', .2, .9, .15, .95, [.2, 1.9]], ['light', .2, 2.05, .15, .7, [2.2, .6]]],
    build(s) { box(s, 1.05, 2.1, .85, '#f7f2ec', [3.2, 1.06, B + .45], .1); box(s, .98, .03, .03, '#dcd3cb', [3.2, 1.3, B + .89], .01); for (const y of [1.02, 1.6]) box(s, .05, .4, .06, '#c9d2db', [2.82, y, B + .92], .02); [['#f76b94', 3.05, 1.75], ['#ffd05c', 3.35, 1.6], ['#8cc9ee', 3.2, 1.9]].forEach(([c, x, y]) => add(s, G.heart(), c, [x, y, B + .9], .05)); box(s, .64, .62, .05, '#4d495c', [1.12, .46, B + .75], .04); box(s, .5, .34, .02, '#8f8aa0', [1.12, .42, B + .78], .03); for (const x of [-.3, .7]) { add(s, G.cyl(.23, .23, .08, 20), '#e9cfae', [x, .66, 1.15]); for (let i = 0; i < 3; i++) add(s, G.cyl(.022, .022, .64, 6), DARK, [x + Math.cos(i * 2.1) * .13, .32, 1.15 + Math.sin(i * 2.1) * .13]) } } },
  bathroom: { window: [2.1, 2.35, 1.2, .75], block: [[-2.6, -2.8, -1.2, -2.8, .5], [1.4, -2.2, 3.1, -2.2, .85]], solid: [[.35, -2.75, .4]], hits: [['vanity', -1.9, .6, -2.8, .75, [-1.9, -1.7]], ['mirror', -1.9, 1.8, -3, .65, [-1.9, -1.7]], ['bath', 2.1, .7, -2, 1.1, [2.1, -.8]], ['metal', -3.8, 1.1, .1, .6, [-3, .1]]],
    build(s) { add(s, G.cyl(.25, .19, .4, 22), '#ffffff', [.35, .22, B + .5]); add(s, G.cyl(.27, .27, .06, 22), '#ffffff', [.35, .44, B + .52], [1, 1, 1.15]); box(s, .5, .5, .22, '#ffffff', [.35, .66, B + .16], .06); add(s, G.cyl(.07, .07, .14, 14), '#ffffff', [.72, .72, B + .13], 1, [0, 0, PI / 2]); box(s, 1.2, .05, .7, '#ffd9e2', [-1.9, .03, -1.7], .02); add(s, G.cyl(.3, .24, .55, 18), '#e3c49c', [3.4, .28, .2]); add(s, G.ball(), '#ffffff', [3.4, .55, .2], [.27, .14, .27]) } },
  office: { side: [-1, .3], block: [[-2.4, -2.75, -.4, -2.75, .55], [1.8, -2.45, 3, -2.45, .85]], solid: [[-1.5, -1.75, .42]], hits: [['desk', -1.4, .8, -2.7, 1, [-2.6, -1.4]], ['storage', -1.4, 2.2, -3, .8, [-2.6, -1.4]], ['corner', 2.4, .9, -2.5, 1.1, [2.2, -.9]], ['light', 1.3, 2.05, .4, .4, [1.3, 1.2]]],
    build(s) { chair(s, -1.5, -1.75, '#8fb39a') } },
  bedroom: { side: [-1, .3], block: [[-.65, -2.5, -.65, -1.1, .7], [.65, -2.5, .65, -1.1, .7]], solid: [[-1.75, -2.8, .4], [1.75, -2.8, .4], [3.5, -2.3, .75]], hits: [['bed', -.7, .5, -.6, .7, [-1.9, -.6]], ['bedding', 0, .8, -1.8, 1.1, [1.95, -1.2]], ['feature', 0, 2.3, -3.1, .9, [1.95, -1.2]]],
    build(s) { box(s, .75, 2.2, 1.7, '#fff6ea', [3.6, 1.12, -2.2], .06); for (const z of [-2.6, -1.8]) { box(s, .04, 1.95, .74, '#ffffff', [3.21, 1.12, z], .04); add(s, G.ball(), '#e3b45c', [3.17, 1.1, z + (z < -2.2 ? .28 : -.28)], .035) } } },
  nursery: { side: [1, .5], block: [[-2.4, -2.8, -2.4, -1, .8], [1.9, -2.4, 2.9, -2.4, .7]], solid: [[2.4, -1.9, .85], [-.9, 1.5, .25]], hits: [['bed', -2.4, .7, -1.8, 1.15, [-1.1, -1.2]], ['mural', 0, 2, -3.1, 1, [0, -2.2]], ['play', 2.4, .9, -2.1, 1.15, [2.2, -.5]]],
    build(s) { ['#f59aa9', '#a6d3f2', '#ffe39a'].forEach((c, i) => box(s, .24, .24, .24, c, [-.9 + [0, .27, .12][i], [.12, .12, .36][i], 1.5], .03, [0, i * .3, 0])); add(s, G.ball(), '#8fd8c0', [1.5, .16, 1.3], .16) } },
  living: { side: [1, .3], block: [[-2.2, -2.8, 2.2, -2.8, .6], [-3.25, -.7, -3.25, 1.3, .6]], solid: [[.1, .45, .66], [3.3, -2.5, .4]], hits: [['feature', 0, 1.2, -2.9, 1.4, [0, -1.7]], ['table', .1, .5, .45, .6, [.1, 1.6]], ['light', -.2, 2.05, .2, .4, [1.3, .6]]],
    build(s) { plant(s, 3.3, -2.5, 1.15) } },
}

// What each finished piece is for. Unfinished ones open the renovation instead.
const USES = {
  'bathroom.bath': v => ({ seat: v === 'walkin' ? 'shower' : 'bath' }), 'bathroom.mirror': () => ({ kind: 'wardrobe' }),
  'bedroom.bed': () => ({ seat: 'newbed' }), 'bedroom.bedding': (v, all) => all.bed && { seat: 'newbed' },
  'office.desk': () => ({ seat: 'newdesk' }), 'office.corner': v => v === 'printer' ? { kind: 'print' } : { seat: v },
  'nursery.bed': () => ({ nook: 'newcot' }), 'nursery.play': v => ({ nook: v }),
  'living.feature': v => v === 'majlis' ? { seat: 'majlis' } : v === 'fireplace' ? { seat: 'hearth' } : { kind: 'books' },
  'kitchen.counter': () => ({ kind: 'cook' }), 'kitchen.cabinet': () => ({ kind: 'cook' }),
}
const SPOTS = { // where to sit, lie, soak or work in each room
  bathroom(P) {
    const one = { one: true, from: [[2.1, -.8], [2.1, -.8]], view: { x: 1.7, z: -1.4 }, kid: [.7, -.3], bare: true }
    P.sit('bath', { ...one, at: [[2.2, -2.02], [2.2, -2.02]], face: [.1, .1], y: .1, suds: true }); P.sit('shower', { ...one, at: [[2.1, -2.35], [2.1, -2.35]], face: [0, 0], y: .11, mode: 'wash', suds: true })
  },
  bedroom(P, { sleepers }) { P.sit('newbed', { ...sleepers(0, -1.42, .6, .57), from: [[-1.9, -.6], [1.9, -.6]], view: { x: 0, z: -1.2 }, kid: [1.2, .3] }) },
  office(P) {
    const right = { one: true, from: [[2.2, -.9], [2.2, -.9]], view: { x: 1.8, z: -1.6 }, kid: [.7, -.2] }
    P.sit('newdesk', { one: true, at: [[-1.5, -1.78], [-1.5, -1.78]], face: [PI, PI], y: .36, mode: 'type', from: [[-2.6, -1.4], [-2.6, -1.4]], view: { x: -1.2, z: -1.6 }, kid: [-.4, -.4] })
    P.sit('gaming', { ...right, at: [[2.3, B + 1.24], [2.3, B + 1.24]], face: [PI, PI], y: .36, mode: 'type' }); P.sit('reading', { ...right, at: [[2.4, B + .72], [2.4, B + .72]], face: [-.15, -.15], y: .3, item: 'book' }); P.sit('weights', { ...right, at: [[2.4, B + 1.05], [2.4, B + 1.05]], face: [-.1, -.1], y: .28, mode: 'lift', item: 'weights', copy: true, kidFace: -.1 })
  },
  living(P, { pair }) {
    P.sit('majlis', { ...pair(0, B + .66, 0, .52, .17, 1), from: [[-.52, -1.75], [.52, -1.75]], kid: [1.6, -1.4] })
    P.sit('hearth', { at: [[-.8, -1.75], [.8, -1.75]], face: [1.1, -1.1], y: 0, from: [[-.8, -1.55], [.8, -1.55]], view: { x: 0, z: -1.6 }, kid: [0, -1.4], kidFace: 0 })
  },
  nursery(P) {
    P.nook('newcot', { from: [-1.1, -1.3], at: () => [-2.4, P.cot === 'cot' ? .54 : .64, -1.42, 0], mode: 'lie' }); const near = [2.2, -.5]
    P.nook('tent', { from: near, at: [2.4, 0, -1.25, -.2], mode: 'sit', play: true }); P.nook('kitchenette', { from: near, at: [2.1, 0, -1.95, PI], mode: 'stir', play: true }); P.nook('rocker', { from: near, at: [2.4, 1.06, -2, -.6], mode: 'sit', play: true, rock: true })
  },
}

export function installRenovation(world, BUILD, { start, outdoors, pair, sleepers, covers }) {
  const built = {}; let saved = {}, trial = null
  const picks = id => ({ ...saved.rooms?.[id], ...(trial?.room === id ? trial.picks : {}) })

  function makeRoom(id) {
    const fix = FIXED[id], P = start(id, { indoor: true, back: 'newhouse', arrive: [0, .2], start: [0, D / 2 - 1.1], sky: '#f3e3df' }), s = group(P.g), T = '#fffaf2'
    P.inside = (x, z) => Math.abs(x) < W / 2 - .35 && z > B + .35 && z < D / 2 - .25; P.reno = id
    box(s, W + .3, .3, D + .3, '#d8cfca', [0, -.23, 0], .1); box(s, W, .16, .07, T, [0, .08, B + .035], .02); for (const a of [-1, 1]) box(s, .07, .16, D, T, [a * (W / 2 - .035), .08, 0], .02)
    box(s, 1.3, .05, .75, '#f58bb0', [0, .035, D / 2 - .5], .02); add(s, G.heart(), '#ffffff', [0, .06, D / 2 - .5], [.14, .14, .05], [-PI / 2, 0, 0])
    fix.build(s)
    const pane = P.lit('#bfe6fb', '#39407f'), w = group(P.g), wf = group(s) // the window, with the real time of day in it
    const [ww, wh] = fix.window ? fix.window.slice(2) : [1.8, 1.4]
    for (const q of [w, wf]) if (fix.window) q.position.set(fix.window[0], fix.window[1], B); else { q.position.set(fix.side[0] * W / 2, 1.75, fix.side[1]); q.rotation.y = -fix.side[0] * PI / 2 }
    add(w, G.box(ww, wh, .03, .05), pane, [0, 0, .03]).castShadow = false; for (const a of [-1, 0, 1]) box(wf, .08, wh, .09, T, [a * ww / 2, 0, .05], .02); for (const a of [-1, 1]) box(wf, ww + .2, .09, .13, T, [0, a * wh / 2, .06], .02)
    bake(s)
    for (const b of fix.block) P.block(...b); for (const c of fix.solid) P.solid(...c)
    P.solid(-3.3, 2.2, .5); P.solid(3.3, 2.1, .5)
    for (const [part, x, y, z, r, to] of fix.hits) P.hit('piece', x, y, z, r, { room: id, part, to })
    P.sit = (key, s) => { world.seats[key] = { place: id, ...s } }; SPOTS[id]?.(P, { pair, sleepers })
    const quilt = new THREE.MeshToonMaterial({ color: '#ffffff' }); if (id === 'bedroom') covers(P, 'newbed', 0, -1.52, .6, .58, quilt)
    P.hit('piece', -3.3, .5, 2.2, .6, { room: id, part: 'floor', to: [-2.4, 2.2] }) // the boxes and paint pots
    P.hit('exit', 0, .1, D / 2 - .3, .75, { to: [0, D / 2 - .75], back: 'newhouse' })
    if (id === 'living') P.seat('newsofa', { ...pair(-3.05, .3, PI / 2, .5, .3, 1.25), view: { x: -2.2, z: .4 }, kid: [-1.7, 1.9], kidFace: -PI / 2 }, -3.2, .7, .3, 1.15)

    const surfaces = { // floors and walls are flat, everything else is modelled
      floor: (g, v) => face(g, W, D, v, [0, .004, 0], [-PI / 2, 0, 0]),
      wall: (g, v) => walls(g, v, 0, id === 'bathroom' ? 1.75 : H), upper: (g, v) => { walls(g, v, 1.75, H); const s = group(g); box(s, W, .06, .06, WHITE, [0, 1.76, B + .03], .02); for (const a of [-1, 1]) box(s, .06, .06, D, WHITE, [a * (W / 2 - .03), 1.76, 0], .02); bake(s) },
    }
    const walls = (g, v, y0, y1) => { const h = y1 - y0, y = (y0 + y1) / 2; face(g, W, h, v, [0, y, B]); face(g, D, h, v, [-W / 2, y, 0], [0, PI / 2, 0]); face(g, D, h, v, [W / 2, y, 0], [0, -PI / 2, 0]); face(g, W, h, v, [0, y, D / 2], [0, PI, 0]) }
    const slots = {}, wipe = g => { g.traverse(m => { if (m.isMesh) m.geometry.dispose() }); g.clear() }
    const put = (key, sign, make) => { const q = slots[key] ||= { g: group(P.g) }; if (q.sign === sign) return; q.sign = sign; wipe(q.g); make(q.g) }
    P.paint = () => {
      const all = picks(id); if (id === 'bedroom') quilt.color.copy(new THREE.Color(all.bedding ? tint(all.bedding) : '#efe9e5')); P.cot = all.bed
      const done = doneIn({ [id]: all }, id), full = done === roomOf(id).parts.length
      for (const { id: part } of roomOf(id).parts) {
        const v = all[part]
        put(part, v + (part === 'bath' ? all.metal : ''), g => { if (surfaces[part]) return surfaces[part](g, v); const s = group(g); PIECES[id][part](s, v, g, all); bake(s) })
      }
      put('work', String(full), g => { const s = group(g)
        if (full) { plant(s, -3.4, 2.3, 1.1); plant(s, 3.4, 2.2, .85, '#cfe0d8') }
        else { box(s, .8, .6, .65, '#d9b48c', [-3.3, .3, 2.2], .02); box(s, .82, .05, .14, '#efd9b8', [-3.3, .6, 2.2], .01); if (id !== 'living') box(s, .55, .42, .5, '#cfa678', [-3.2, .82, 2.2], .02, [0, .3, 0]); [['#8cc9ee', 3, 2], ['#f58bb0', 3.45, 1.8], ['#8fd8c0', 3.4, 2.4]].forEach(([c, x, z]) => { add(s, G.cyl(.17, .16, .3, 16), '#dfe5ea', [x, .15, z]); add(s, G.cyl(.15, .15, .02, 16), c, [x, .31, z]) }); add(s, G.cyl(.02, .02, .4, 6), WOOD, [3.05, .45, 2], 1, [0, 0, -.5]); for (const a of [-.22, .22]) box(s, .06, 1.7, .06, '#e5b65a', [3.75, .85, 1.1 + a], .02, [0, 0, .12]); for (let i = 0; i < 5; i++) box(s, .06, .05, .42, '#e5b65a', [3.83 - i * .035, .3 + i * .3, 1.1], .01) }
        bake(s) })
      P.room = all.light ? { hemi: ['#fffaf3', 1.75], sun: ['#fff4e4', 1.6] } : { hemi: ['#f1ecec', 1.6], sun: ['#fff6ec', 1.35] }; if (world.at === id) world.relight()
    }
    return P
  }
  for (const r of ROOMS) BUILD[r.id] = () => built[r.id] = makeRoom(r.id)

  BUILD.newhouse = () => {
    const P = built.newhouse = outdoors('newhouse', ['#ecdcc0', '#d9dba8', '#bfdc9a', '#a8d28c', '#97c680', '#8abb76'], { ph: 4.2 }), s = group(P.g), R = rng(44), z = -5, F = z + 1.6
    for (let i = 0; i < 7; i++) box(s, 1.5, .06, .95, i % 2 ? '#f3e6d0' : '#e6d5b8', [Math.sin(i) * .06, .01, 8 - i * 1.55], .06)
    // The house itself; the pieces that change with the work are built below
    box(s, 7.6, 4.6, 3.2, '#fbf1e2', [0, 2.3, z], .06); box(s, 7.9, .24, 3.5, '#fffdf8', [0, 4.62, z], .05); for (let i = 0; i < 13; i++) { box(s, .3, .32, .24, '#fffdf8', [-3.72 + i * .62, 4.88, F + .02], .04) } box(s, 7.8, .16, .2, '#e8d6b8', [0, 2.45, F], .04); box(s, 7.8, .4, 3.4, '#e8d6b8', [0, .2, z], .05)
    add(s, G.shape('newdoor', q => { q.moveTo(-.85, 0); q.lineTo(-.85, 1.25); q.absarc(0, 1.25, .85, PI, 0, true); q.lineTo(.85, 0) }, .16, .02), '#e8d6b8', [0, 0, F + .05]); add(s, G.shape('newdoorin', q => { q.moveTo(-.65, 0); q.lineTo(-.65, 1.2); q.absarc(0, 1.2, .65, PI, 0, true); q.lineTo(.65, 0) }, .14, .02), '#5f9a94', [0, 0, F + .1]); box(s, .03, 1.75, .04, '#3f7772', [0, .9, F + .2], .01); for (const a of [-1, 1]) { add(s, G.ball(), '#e3b45c', [a * .12, .95, F + .22], .05); for (const y of [.45, 1.35]) box(s, .42, .5, .03, '#75b0a9', [a * .34, y, F + .2], .04) }
    box(s, 2.1, .12, .9, '#efe2cc', [0, .05, F + .55], .04)
    P.block(-3.2, z + .7, 3.2, z + .7, 1.15); P.hit('newdoor', 0, 1.1, F + .1, 1.1, { to: [0, F + 1.7] })
    // Notice board
    for (const a of [-.6, .6]) add(s, G.cyl(.05, .06, 1.3, 8), WOOD, [-3.4 + a, .65, 1.6]); box(s, 1.6, .95, .08, '#fffaf2', [-3.4, 1.15, 1.6], .05); box(s, 1.7, .1, .12, WOOD, [-3.4, 1.65, 1.6], .03); add(s, G.heart(), '#f58bb0', [-3.4, 1.4, 1.67], .1); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) box(s, .34, .22, .02, ['#cfe4f2', '#f9d3da', '#cfdcc4', '#ffe9a8', '#ddd2f0', '#f3cdb4'][i + k * 3], [-3.86 + i * .46, 1.16 - k * .3, 1.65], .02); P.solid(-3.9, 1.6, .3); P.solid(-2.9, 1.6, .3); P.hit('newdoor', -3.4, 1.1, 1.6, .9, { to: [-3.4, 2.7] })
    for (const [x, q, k] of [[-7, 1.5, 0], [7.2, 1, 2], [-7.4, -3.6, 1]]) { tree(s, x, q, k, .95, R); P.solid(x, q, .5); P.hit('tree', x, 2.2, q, 1, { color: '#a5deb0', h: 2.6 }) } palm(s, 5.6, 4.6, 1); P.solid(5.6, 4.6, .3)
    bake(s); P.solid(3.6, 1.7, .95); P.hit('newdoor', 3.6, .5, 1.7, 1, { to: [2.2, 2.6] })
    const grow = group(P.g), WINDOWS = [[-2.5, 1.35], [2.5, 1.35], [-2.7, 3.45], [-.9, 3.45], [.9, 3.45], [2.7, 3.45]], lit = P.lit('#a9d3e4', '#ffd58a'); let sign = null
    P.paint = () => {
      const bricks = Math.min(36, saved.bricks || 0), state = ROOMS.map(r => isFinished(saved.rooms, r.id) ? 2 : doneIn(saved.rooms, r.id) ? 1 : 0), full = state.filter(v => v === 2).length, next = state.join() + '/' + bricks
      if (sign === next) return; sign = next; grow.traverse(m => { if (m.isMesh) m.geometry.dispose() }); grow.clear(); const s = group(grow), q = rng(12)
      WINDOWS.forEach(([x, y], i) => { box(s, 1.12, 1.2, .08, '#fffdf8', [x, y, F + .02], .1); add(grow, G.box(.9, .98, .06, .08), state[i] ? lit : s.children.at(-1).material, [x, y, F + .06]).castShadow = false; if (state[i]) { box(s, .06, .98, .05, '#fffdf8', [x, y, F + .1], .01); box(s, .9, .06, .05, '#fffdf8', [x, y, F + .1], .01) }
        if (!state[i]) for (const a of [-.62, .62]) box(s, 1.25, .17, .06, a > 0 ? '#d5aa82' : '#c99a72', [x, y, F + .13], .02, [0, 0, a])
        if (state[i] === 1) for (const a of [-.5, .5]) box(s, .07, .62, .03, '#8cc9ee', [x + a * .5, y, F + .13], .01, [0, 0, a * 1.4])
        if (state[i] === 2) { box(s, 1.1, .2, .26, '#c99a72', [x, y - .68, F + .16], .03); for (let k = 0; k < 6; k++) add(s, G.ball(), ['#f58bb0', '#ffd05c', '#ffffff'][k % 3], [x - .42 + k * .17, y - .52 + k % 2 * .06, F + .2], .1) } })
      if (full < 6) { for (const x of [1.75, 3.65]) for (const d of [.55, 1.15]) add(s, G.cyl(.04, .04, 4.4, 8), '#a9adb9', [x, 2.2, F + d]); for (const y of [1.75, 3.1]) box(s, 2.2, .08, .7, '#d5aa82', [2.7, y, F + .85], .02); for (const y of [2.3, 3.7]) add(s, G.cyl(.025, .025, 2, 6), '#a9adb9', [2.7, y, F + 1.15], 1, [0, 0, PI / 2]); add(s, G.cyl(.02, .02, 2.4, 6), '#a9adb9', [2.7, 1, F + 1.15], 1, [0, 0, 1]); add(s, G.cyl(.14, .13, .24, 14), '#dfe5ea', [2.3, 1.91, F + .8]); add(s, G.cyl(.12, .12, .02, 14), '#f58bb0', [2.3, 2.04, F + .8]) }
      for (let i = 0; i < bricks; i++) { const layer = i / 12 | 0, k = i % 12; box(s, .4, .17, .2, ['#d98a72', '#e29a80', '#cf7f69'][i * 7 % 3], [2.95 + (k % 4) * .42 + (layer % 2) * .05, .09 + layer * .18, 1.45 + (k / 4 | 0) * .23], .02) } box(s, 1.9, .05, .9, '#c99a72', [3.6, 0, 1.7], .02)
      for (let i = 0; i < 4 + full * 9; i++) { const x = (q() > .5 ? 1 : -1) * (1.3 + q() * 5), y = -2 + q() * 9; if (Math.hypot(x, y) < 8.6 && Math.hypot(x - 3.6, y - 1.7) > 1.4) flower(s, x, y, ['#ffffff', '#ffc5da', '#fff0a8', '#d9c8fa'][i % 4], .8) }
      bake(s)
    }
    return P
  }
  /** What tapping a piece does once it is finished, or null while there is still work to do. */
  world.useOf = (room, part) => { const all = saved.rooms?.[room]; return all?.[part] && USES[`${room}.${part}`]?.(all[part], all) || null }
  /** What is in place now. */
  world.setReno = (reno, bricks) => { saved = { ...reno, bricks }; for (const id in built) if (world.at === id) built[id].paint() }
  /** Show something without keeping it: { room, picks }, or null. */
  world.tryOn = t => { trial = t; const at = built[world.at]; if (at?.reno) at.paint() }
  world.partView = (room, part) => partOf(room, part)?.look
}
/** One style on its own, for its little picture. */
export function model(room, part, option) { const g = group(null), s = group(g); PIECES[room][part](s, option, g, {}); bake(s); return g }
