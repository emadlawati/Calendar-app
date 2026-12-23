// Small things to collect, print, grow and hang: used in the rooms and as pictures in the sheets.
import * as THREE from 'three'
import { G, add, group, bake, glow, mat } from './kit.js'
import { SHELLS, FILAMENT } from './catalog.js'

const FLAT = [Math.PI / 2, 0, 0], TWO = { side: 2 }
const made = f => { const g = new THREE.Group(); f(g); return g }

/** A little ornament in one colour of filament. It stands on y 0 and is about .3 tall. */
export const printModel = (design, color) => made(g => {
  const c = FILAMENT[color] || FILAMENT.white, dark = '#' + new THREE.Color(c).multiplyScalar(.8).getHexString(); add(g, G.cyl(.1, .11, .025, 24), dark, [0, .012, 0])
  ;({
    cat() { add(g, G.ball(), c, [0, .1, 0], [.075, .085, .07]); add(g, G.ball(), c, [0, .22, .01], [.075, .065, .065]); for (const s of [-1, 1]) add(g, G.cone(.028, .06, 4), c, [s * .045, .29, .01]); add(g, G.ring(.05, .014, 3.6), c, [.07, .08, -.03], 1, [0, .6, -.6]) },
    moon() { add(g, G.ring(.1, .036, 4.2), c, [0, .16, 0], 1, [0, 0, 1.05]); add(g, G.star(), c, [.06, .19, 0], .035) },
    heart() { add(g, G.heart(), c, [0, .16, 0], .13) }, star() { add(g, G.star(), c, [0, .16, 0], .14) },
    camel() { add(g, G.ball(), c, [0, .16, 0], [.1, .055, .05]); add(g, G.ball(), c, [-.01, .215, 0], [.045, .05, .04]); for (const x of [-.06, .06]) for (const z of [-.025, .025]) add(g, G.cyl(.012, .014, .13, 6), c, [x, .08, z]); add(g, G.cyl(.018, .022, .14, 8), c, [.115, .21, 0], 1, [0, 0, -.4]); add(g, G.ball(), c, [.16, .28, 0], [.045, .026, .026]) },
    fort() { add(g, G.cyl(.075, .09, .2, 20), c, [0, .12, 0]); add(g, G.cyl(.088, .08, .03, 20), dark, [0, .225, 0]); for (let i = 0; i < 7; i++) add(g, G.box(.03, .04, .025, .005), c, [Math.sin(i * .9) * .075, .258, Math.cos(i * .9) * .075], 1, [0, i * .9, 0]); add(g, G.box(.045, .08, .02, .012), dark, [0, .07, .085]) },
    palm() { for (let i = 0; i < 4; i++) add(g, G.cyl(.018, .024, .055, 8), i % 2 ? dark : c, [i * i * .003, .05 + i * .05, 0]); for (let i = 0; i < 7; i++) add(g, G.ball(), c, [.03 + Math.cos(i * .9) * .07, .24, Math.sin(i * .9) * .07], [.075, .012, .024], [0, -i * .9, -.35]) },
    rocket() { add(g, G.lathe([[0, .2], [.035, .15], [.055, .08], [.045, 0]]), c, [0, .08, 0]); for (let i = 0; i < 3; i++) add(g, G.box(.012, .08, .05, .004), dark, [Math.sin(i * 2.1) * .055, .075, Math.cos(i * 2.1) * .055], 1, [0, i * 2.1, 0]); add(g, G.ball(), dark, [0, .18, .045], .018) },
    cup() { add(g, G.lathe([[.085, .16], [.08, .08], [.05, 0]]), c, [0, .03, 0], 1, [0, 0, 0], TWO); add(g, G.ring(.04, .012), c, [.105, .11, 0]); add(g, G.cyl(.075, .075, .01, 20), dark, [0, .165, 0]); add(g, G.heart(), dark, [0, .11, .08], .025) },
    vase() { for (let i = 0; i < 12; i++) add(g, G.box(.13 - Math.abs(i - 5) * .008, .023, .13 - Math.abs(i - 5) * .008, .02), i % 2 ? c : dark, [0, .035 + i * .022, 0], 1, [0, i * .16, 0]) },
  }[design] || (() => {}))()
})

export const souvenirModel = id => made(g => {
  const RED = '#d8434e'
  ;({
    minibus() { add(g, G.box(.3, .19, .13, .03), RED, [0, .125, 0]); add(g, G.box(.31, .02, .135, .008), '#fff3e6', [0, .13, 0]); for (const y of [.09, .175]) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) add(g, G.box(.05, .045, .01, .008), '#cfe6f0', [-.1 + i * .066, y, s * .066]); for (const x of [-.09, .09]) add(g, G.cyl(.032, .032, .15, 14), '#54506e', [x, .03, 0], 1, FLAT) },
    phonebox() { add(g, G.box(.14, .27, .14, .015), RED, [0, .145, 0]); add(g, G.box(.16, .03, .16, .01), RED, [0, .29, 0]); add(g, G.ball(), RED, [0, .3, 0], [.07, .025, .07]); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) add(g, G.box(.045, .04, .01, .004), '#dfeef4', [-.028 + i * .056, .075 + j * .05, .071]) },
    bigben() { add(g, G.box(.1, .24, .1, .008), '#dcbf92', [0, .12, 0]); add(g, G.box(.125, .085, .125, .01), '#e9cf9f', [0, .265, 0]); add(g, G.cyl(.042, .042, .01, 20), '#ffffff', [0, .265, .065], 1, FLAT); add(g, G.box(.006, .03, .006, .002), '#54506e', [0, .275, .073]); add(g, G.cone(.085, .11, 4), '#6d7f86', [0, .36, 0], 1, [0, Math.PI / 4, 0]) },
    teatin() { add(g, G.cyl(.095, .095, .2, 26), '#2f6b58', [0, .1, 0]); add(g, G.cyl(.1, .1, .03, 26), '#ffd05c', [0, .21, 0]); add(g, G.cyl(.097, .097, .07, 26), '#fff3e6', [0, .1, 0]); add(g, G.heart(), '#ee5d7c', [0, .1, .1], .026) },
    snowglobe() { add(g, G.cyl(.1, .115, .06, 24), '#a67c5d', [0, .03, 0]); add(g, G.ball(), '#ffffff', [0, .075, 0], [.085, .03, .085]); add(g, G.box(.03, .1, .03, .004), '#dcbf92', [0, .14, 0]); add(g, G.cone(.026, .04, 4), '#6d7f86', [0, .21, 0]); for (let i = 0; i < 9; i++) add(g, G.ball(), '#ffffff', [Math.sin(i * 2.4) * .065, .11 + (i % 5) * .025, Math.cos(i * 2.4) * .065], .007); add(g, G.ball(), new THREE.MeshBasicMaterial({ color: '#cfeaf6', transparent: true, opacity: .28, depthWrite: false }), [0, .16, 0], .12).userData.clear = 1 },
    guardbear() { add(g, G.ball(), RED, [0, .1, 0], [.07, .085, .06]); add(g, G.ball(), '#c99a72', [0, .205, .01], .055); add(g, G.ball(), '#3b3647', [0, .265, 0], [.058, .065, .055]); for (const s of [-1, 1]) { add(g, G.ball(), '#c99a72', [s * .035, .03, .03], [.028, .028, .04]); add(g, G.ball(), RED, [s * .07, .11, .01], [.024, .05, .026], [0, 0, s * .4]); add(g, G.ball(), '#3b2d3a', [s * .02, .21, .06], .007) } for (let i = 0; i < 3; i++) add(g, G.ball(), '#ffd05c', [0, .07 + i * .03, .06], .008) },
  }[id] || (() => {}))()
})

export const shellModel = kind => made(g => {
  const c = SHELLS[kind]?.[1] || '#ffd9e6', soft = '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), .5).getHexString()
  if (kind === 'spiral' || kind === 'moonshell') for (let i = 0; i < 8; i++) add(g, G.ball(), i % 2 ? c : soft, [0, i * (kind === 'spiral' ? .055 : .03), 0], [.12 - i * .014, .05, .12 - i * .014], [.12, 0, 0])
  else if (kind === 'star') { add(g, G.star(), c, [0, .1, 0], .17, [-.5, 0, 0]); for (let i = 0; i < 5; i++) add(g, G.ball(), soft, [Math.sin(i * 1.257) * .07, .13 + Math.cos(i * 1.257) * .06, .035], .014) }
  else if (kind === 'sand') { add(g, G.ball(), c, [0, .1, 0], [.17, .17, .035], [-.4, 0, 0]); for (let i = 0; i < 5; i++) add(g, G.ball(), '#cdb999', [Math.sin(i * 1.257) * .06, .11 + Math.cos(i * 1.257) * .06, .036], [.014, .034, .008], [-.4, 0, -i * 1.257]) }
  else if (kind === 'cowrie' || kind === 'blue') { add(g, G.ball(), c, [0, .08, 0], [.17, .085, .11]); if (kind === 'cowrie') { for (let i = 0; i < 9; i++) add(g, G.ball(), '#9c6b42', [Math.cos(i * 2.4) * .1, .14, Math.sin(i * 2.4) * .055], [.018, .008, .014]) } else for (let i = 0; i < 3; i++) add(g, G.ring(.1 + i * .02, .005, Math.PI), soft, [0, .08, 0], [1, .8, 1], [-Math.PI / 2 + .6, 0, 0]) }
  else { for (let i = 0; i < 7; i++) add(g, G.ball(), i % 2 ? c : soft, [(i - 3) * .045, .13 - Math.abs(i - 3) * .008, 0], [.034, .13, .04], [0, 0, (i - 3) * -.16]); add(g, G.ball(), soft, [0, .02, .01], [.07, .03, .04]); if (kind === 'pearl') add(g, G.ball(), '#ffffff', [0, .09, .06], .045) }
})

const leaf = (g, x, y, z, a, s = 1, c = '#86c987') => add(g, G.ball(), c, [x + Math.cos(a) * .1 * s, y, z + Math.sin(a) * .1 * s], [.11 * s, .022 * s, .05 * s], [0, -a, .45])
const PLANTS = [
  { // roses
    stem: 5, tall: .62, head(g, x, y, z, s) { for (let i = 0; i < 6; i++) add(g, G.ball(), i % 2 ? '#f58bb0' : '#ffa9c4', [x + Math.cos(i * 1.05) * .05 * s, y, z + Math.sin(i * 1.05) * .05 * s], .058 * s); add(g, G.ball(), '#e25b8b', [x, y + .03 * s, z], .045 * s) } },
  { // sunflowers
    stem: 3, tall: 1.15, head(g, x, y, z, s) { for (let i = 0; i < 11; i++) add(g, G.ball(), i % 2 ? '#ffd05c' : '#ffc23a', [x + Math.cos(i * .571) * .13 * s, y + Math.sin(i * .571) * .13 * s, z + .04], [.055 * s, .055 * s, .022]); add(g, G.ball(), '#8a5c43', [x, y, z + .055], [.09 * s, .09 * s, .04]) } },
  { // lavender
    stem: 9, tall: .6, thin: true, head(g, x, y, z, s) { for (let i = 0; i < 5; i++) add(g, G.ball(), i % 2 ? '#a98be0' : '#c4a8f2', [x + (i % 2 ? .012 : -.012), y - .1 * s + i * .045 * s, z], [.03 * s, .03 * s, .03 * s]) } },
  { // tulips
    stem: 6, tall: .5, head(g, x, y, z, s, i) { add(g, G.ball(), ['#ff9a7a', '#ffd05c', '#ffffff'][i % 3], [x, y, z], [.075 * s, .105 * s, .075 * s]) } },
  { // jasmine
    stem: 7, tall: .75, head(g, x, y, z, s) { for (let i = 0; i < 5; i++) add(g, G.ball(), '#ffffff', [x + Math.cos(i * 1.257) * .05 * s, y, z + Math.sin(i * 1.257) * .05 * s], [.04 * s, .018, .04 * s]); add(g, G.ball(), '#ffe08a', [x, y + .015, z], .02 * s) } },
]
/** kind 0 to 4, stage 0 to 6. It only ever goes up. */
export const plantModel = (kind, stage) => made(g => {
  const P = PLANTS[kind % PLANTS.length], n = stage < 2 ? 1 : Math.min(P.stem, 1 + Math.ceil(P.stem * (stage - 1) / 5)), h = P.tall * [.08, .22, .42, .66, .85, 1, 1.12][stage]
  add(g, G.ball(), '#8f6650', [0, 0, 0], [.2, .05, .2]); if (!stage) { leaf(g, 0, .06, 0, 0, .42); leaf(g, 0, .06, 0, Math.PI, .42); return }
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = i ? .1 + (i % 3) * .035 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r * .8, y = h * (1 - (i % 3) * .13)
    add(g, G.cyl(P.thin ? .009 : .017, P.thin ? .012 : .022, y, 6), '#6fb574', [x * .8, y / 2, z * .8], 1, [z * .5, 0, -x * .5]); for (let k = 0; k < Math.min(3, stage); k++) leaf(g, x * .8, y * (.25 + k * .2), z * .8, a + k * 2.2, P.thin ? .6 : 1 + stage * .04)
    if (stage === 3) add(g, G.ball(), '#a5d68f', [x, y, z], [.035, .05, .035]); if (stage >= 4 && (stage > 4 || i % 2 === 0)) P.head(g, x, y + .02, z, stage === 6 ? 1.15 : 1, i)
  }
})

/** The Omani flag on a pole, as it flies on National Day. */
export const flagModel = () => made(g => {
  add(g, G.cyl(.025, .03, 2.3, 8), '#fffaf2', [0, 1.15, 0]); add(g, G.ball(), '#ffd05c', [0, 2.32, 0], .05)
  for (const [y, c] of [[2.08, '#ffffff'], [1.88, '#d8323c'], [1.68, '#2f9a55']]) add(g, G.box(.72, .2, .03, .004), c, [.62, y, 0]); add(g, G.box(.24, .6, .032, .004), '#d8323c', [.14, 1.88, 0])
})
/** A lantern of coloured glass for Ramadan nights. */
export const lanternModel = (glass = '#ffc766', c = '#c9973f') => made(g => {
  add(g, G.ring(.05, .012), c, [0, .53, 0]); add(g, G.lathe([[0, .14], [.05, .1], [.13, .04], [.14, 0]], 8), c, [0, .37, 0]); add(g, G.lathe([[.11, .22], [.15, .14], [.12, 0]], 8), glow(glass), [0, .15, 0]); add(g, G.cyl(.13, .15, .05, 8), c, [0, .12, 0]); add(g, G.cyl(.09, .13, .06, 8), c, [0, .07, 0])
  for (let i = 0; i < 8; i++) add(g, G.cyl(.008, .008, .23, 4), c, [Math.sin(i * .785 + .39) * .14, .26, Math.cos(i * .785 + .39) * .14])
})
export const cakeModel = (kind, colors = ['#f58bb0', '#ffd3e2', '#ffd05c'], candles = 5) => made(g => {
  add(g, G.cyl(.46, .4, .04, 32), '#ffffff', [0, .02, 0])
  const [a, b, top] = { basque: ['#f3cf8f', '#eec27a', '#8a4f2c'], chocolate: ['#7a4a33', '#8d5a3f', '#5f3826'] }[kind] || ['#ffd3e2', '#fff6f2', '#ffffff']
  add(g, G.cyl(.36, .36, .2, 34), a, [0, .14, 0]); add(g, G.cyl(.37, .37, .04, 34), top, [0, .25, 0]); if (kind !== 'basque') { add(g, G.cyl(.23, .23, .17, 30), b, [0, .35, 0]); add(g, G.cyl(.24, .24, .035, 30), top, [0, .44, 0]) }
  const y = kind === 'basque' ? .27 : .455, r = kind === 'basque' ? .2 : .14; for (let i = 0; i < 9; i++) add(g, G.ball(), kind === 'strawberry' ? '#ee4f68' : colors[i % 3], [Math.sin(i * .698) * .31, .285, Math.cos(i * .698) * .31], kind === 'strawberry' ? [.036, .046, .036] : .03)
  for (let i = 0; i < candles; i++) { const q = i / candles * 6.283; add(g, G.cyl(.012, .012, .13, 8), colors[i % 3], [Math.sin(q) * r, y + .065, Math.cos(q) * r]); add(g, G.ball(), glow('#ffd35c'), [Math.sin(q) * r, y + .155, Math.cos(q) * r], [.016, .034, .016]).userData.flame = 1 }
})
