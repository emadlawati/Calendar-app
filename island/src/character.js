import * as THREE from 'three'
import { G, add, group, mat, glow } from './kit.js'
import { coat } from './fur.js'
import { special } from './special.js'
export const COLORS = {
  // main, soft, deep
  cream: ['#fff4e3', '#ffd9c7', '#f2a7a0'], ginger: ['#f7bb84', '#fff1df', '#e58d63'], cocoa: ['#b98a6c', '#f3dcc6', '#8a5c43'], bark: ['#958975', '#f1e6d6', '#e3bcae'],
  smoke: ['#bcc2cf', '#eff1f6', '#8b92a6'], night: ['#4d4759', '#645d72', '#8f82a0'],
  pink: ['#ffc9da', '#fff0f4', '#ee7fa4'], sky: ['#bfe2fa', '#f4fbff', '#7db9e8'], lilac: ['#dccbf7', '#f8f2ff', '#aa8be0'], mint: ['#c3edd9', '#f3fff9', '#73c7a3'],
}
export const LOOKS = {
  pattern: { plain: 'Plain', tabby: 'Stripes', wild: 'Wild tabby', tuxedo: 'Tuxedo', calico: 'Patches', points: 'Siamese' },
  eyes: { dark: '#4a3040', amber: '#f4b63a', green: '#86cb6c', moss: '#b3b878', blue: '#6cb8f0' },
  ears: { up: 'Pointy ears', folded: 'Folded ears' },
}
export const SPECIES = { cat: 'Cat', bunny: 'Bunny', bear: 'Bear', fox: 'Fox' }
const INK = '#4a3040'

const WEAR = {
  bow: g => { const b = group(g, [.3, .42, .1]); b.rotation.z = -.5
    for (const s of [-1, 1]) add(b, G.ball(), '#f0608f', [s * .17, 0, 0], [.17, .13, .08], [0, 0, s * .35])
    add(b, G.ball(), '#d63f78', [0, 0, .03], .075) },
  daisy: g => { for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, f = group(g, [Math.cos(a) * .43, .33 + Math.sin(a) * -.05, Math.sin(a) * .43])
    for (let j = 0; j < 5; j++) { const b = j / 5 * Math.PI * 2; add(f, G.ball(), i % 3 ? '#ffffff' : '#ffc2d8', [Math.cos(b) * .065, Math.sin(b) * .065, 0], .05) }
    f.lookAt(f.position.clone().multiplyScalar(3)); add(f, G.ball(), '#ffd05c', [0, 0, .03], .045) } },
  straw: g => { const h = group(g, [0, .36, 0]); h.rotation.x = -.12
    add(h, G.cyl(.74, .78, .05, 30), '#f6d48c'); add(h, G.lathe([[0, .34], [.25, .33], [.38, .24], [.42, 0]]), '#f9dda0', [0, 0, 0], 1, [0, 0, 0], { side: 2 })
    add(h, G.cyl(.425, .435, .1, 30), '#f0789e', [0, .07, 0]) },
  beret: g => { const h = group(g, [.05, .42, 0]); h.rotation.z = -.18
    add(h, G.ball(), '#ee4f68', [0, .05, 0], [.55, .22, .52]); add(h, G.cyl(.025, .03, .16), '#6fbf73', [0, .32, 0])
    for (let i = 0; i < 5; i++) add(h, G.ball(), '#7ccb80', [Math.cos(i * 1.256) * .1, .25, Math.sin(i * 1.256) * .1], [.11, .03, .06], [0, -i * 1.256, 0])
    for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .25 + (i % 3) * .1; add(h, G.ball(), '#ffe3a3', [Math.cos(a) * r, .05 + .22 * Math.sqrt(1 - (r / .55) ** 2), Math.sin(a) * r * .95], .02) } },
  sailorhat: g => { const h = group(g, [0, .42, 0]); h.rotation.z = .12
    add(h, G.cyl(.46, .4, .16, 28), '#ffffff'); add(h, G.cyl(.465, .44, .05, 28), '#4f86d9', [0, .03, 0]); add(h, G.ball(), '#fdfdff', [0, .1, 0], [.4, .15, .4])
    add(h, G.star(), '#ffd05c', [0, .03, .46], .07) },
  frog: g => { add(g, G.lathe([[0, .6], [.3, .54], [.5, .34], [.585, .08], [.58, -.02]]), '#8ed48a', [0, 0, -.03], 1, [-.22, 0, 0], { side: 2 })
    for (const s of [-1, 1]) { add(g, G.ball(), '#8ed48a', [s * .25, .57, .12], .16); add(g, G.ball(), '#ffffff', [s * .25, .59, .22], .1); add(g, G.ball(), INK, [s * .25, .59, .29], .055) } },
  beanie: g => { add(g, G.lathe([[0, .64], [.25, .59], [.44, .42], [.5, .26]]), '#7cb7ec', [0, 0, 0], 1, [-.1, 0, 0], { side: 2 })
    add(g, G.ring(.48, .085), '#ffffff', [0, .28, .03], 1, [Math.PI / 2 - .1, 0, 0]); add(g, G.ball(), '#ffffff', [0, .7, -.07], .15) },
  chef: g => { add(g, G.cyl(.36, .36, .26, 26), '#ffffff', [0, .5, 0]); for (let i = 0; i < 6; i++) add(g, G.ball(), '#ffffff', [Math.cos(i * 1.047) * .24, .72, Math.sin(i * 1.047) * .24], .2); add(g, G.ball(), '#ffffff', [0, .8, 0], .24) },
  wizard: g => { const h = group(g, [0, .38, 0]); h.rotation.z = -.1; add(h, G.cyl(.68, .72, .05, 28), '#7d68c9'); add(h, G.cone(.42, .95, 26), '#8d78da', [0, .47, 0]); add(h, G.cyl(.41, .43, .1, 26), '#ffd05c', [0, .07, 0])
    for (const [x, y, s] of [[.12, .34, .07], [-.14, .46, .06], [.02, .62, .05]]) add(h, G.star(), '#ffe9a6', [x, y, .42 * (1 - y / .95) + .04], s, [-.4, 0, .3]) },
  crown: g => { const h = group(g, [0, .5, 0]); add(h, G.cyl(.31, .28, .13, 26), '#ffd05c')
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + Math.PI / 2; add(h, G.cone(.09, .2, 8), '#ffd05c', [Math.cos(a) * .28, .14, Math.sin(a) * .28]); add(h, G.ball(), '#fff4fb', [Math.cos(a) * .28, .26, Math.sin(a) * .28], .055) }
    add(h, G.heart(), '#f0608f', [0, 0, .31], .07) },
  scarf: (g, p) => { add(p.body, G.ring(.27, .095), '#f0789e', [0, .72, .02], 1, [Math.PI / 2, 0, 0]); add(p.body, G.box(.16, .36, .07, .03), '#f0789e', [.16, .52, .32], 1, [-.15, 0, .12]); add(p.body, G.box(.165, .06, .075, .02), '#ffffff', [.18, .42, .34], 1, [-.15, 0, .12]) },
  sailor: (g, p) => { top(p, '#ffffff'); skirt(p, '#5b8fe0', .44); add(p.body, G.ring(.25, .075), '#5b8fe0', [0, .7, .02], 1, [Math.PI / 2, 0, 0]); bowtie(p, '#ee5d7c') },
  strawberry: (g, p) => { top(p, '#f4758f'); skirt(p, '#f4758f', .52); add(p.body, G.ring(.5, .035), '#ffffff', [0, .24, 0], 1, [Math.PI / 2, 0, 0]); add(p.body, G.ring(.24, .06), '#8fd48f', [0, .71, .02], 1, [Math.PI / 2, 0, 0])
    for (let i = 0; i < 16; i++) { const a = i * 2.4, y = .3 + (i % 4) * .09, r = .505 - (y - .24) * .42; add(p.body, G.ball(), '#fff0b8', [Math.cos(a) * r, y, Math.sin(a) * r], .022) } },
  overalls: (g, p) => { add(p.body, G.ball(), '#ffe08a', [0, .5, 0], [.365, .37, .34]); add(p.body, G.ball(), '#6fa0dc', [0, .38, 0], [.385, .27, .36]); add(p.body, G.box(.34, .24, .06, .04), '#6fa0dc', [0, .55, .33], 1, [-.12, 0, 0])
    for (const s of [-1, 1]) { add(p.body, G.ball(), '#ffd05c', [s * .12, .63, .345], .035); add(p.legs[s < 0 ? 0 : 1], G.cyl(.135, .15, .16), '#6fa0dc', [0, -.06, 0]) } sleeves(p, '#ffe08a') },
  raincoat: (g, p) => { add(p.body, G.lathe([[.2, .76], [.33, .64], [.42, .4], [.49, .2]]), '#ffd450', [0, 0, 0], 1, [0, 0, 0], { side: 2 }); add(p.body, G.ring(.24, .07), '#ffe27d', [0, .72, .02], 1, [Math.PI / 2, 0, 0]); for (const y of [.35, .48, .6]) add(p.body, G.ball(), '#ffffff', [0, y, .49 - (y - .2) * .36], .035); sleeves(p, '#ffd450') },
  tutu: (g, p) => { top(p, '#ffd3e2'); for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { const a = (i + k * .5) / 12 * Math.PI * 2; add(p.body, G.ball(), k ? '#ffb4cf' : '#ffe3ed', [Math.cos(a) * (.4 - k * .06), .33 + k * .07, Math.sin(a) * (.4 - k * .06)], [.18, .04, .12], [0, -a, -.35]) } },
  puffer: (g, p) => { for (let i = 0; i < 4; i++) add(p.body, G.ball(), i % 2 ? '#b9a2ee' : '#c9b6f5', [0, .3 + i * .12, 0], [.41 - i * .02, .1, .39 - i * .02]); add(p.body, G.ring(.25, .085), '#ffffff', [0, .72, .02], 1, [Math.PI / 2, 0, 0]); add(p.body, G.box(.03, .44, .03, .01), '#ffffff', [0, .47, .385]); sleeves(p, '#c9b6f5', .13) },
  royal: (g, p) => { top(p, '#b897ee'); skirt(p, '#c7aaf5', .6, .12); add(p.body, G.ring(.58, .05), '#ffffff', [0, .14, 0], 1, [Math.PI / 2, 0, 0]); add(p.body, G.ring(.33, .035), '#ffd05c', [0, .5, 0], 1, [Math.PI / 2, 0, 0]); add(p.body, G.ring(.25, .07), '#ffffff', [0, .71, .02], 1, [Math.PI / 2, 0, 0]); add(p.body, G.heart(), '#ffd05c', [0, .6, .34], .06)
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(p.body, G.star(), '#fff0b8', [Math.cos(a) * .5, .28, Math.sin(a) * .5], .045, [0, Math.PI / 2 - a, 0]) } },
  satchel: (g, p) => { add(p.body, G.ring(.4, .03), '#8a5c43', [0, .5, 0], [.95, .98, 1], [.1, .2, .75]); const b = group(p.body, [.34, .26, .16], .9); add(b, G.box(.28, .22, .12, .05), '#8fcf8a'); add(b, G.ball(), '#ffd05c', [0, -.02, .07], .03) },
  balloon: (g, p) => { const b = group(p.body, [-.5, .5, 0]); add(b, G.cyl(.01, .01, 1.35, 6), '#ffffff', [0, .6, 0], 1, [0, 0, .06]); add(b, G.heart(), '#f76b94', [-.05, 1.5, 0], .3); b.userData.sway = true; p.sway.push(b) },
  cape: (g, p) => { add(p.body, new THREE.CylinderGeometry(.28, .6, .66, 20, 1, true, Math.PI / 2 + .25, Math.PI - .5), '#ee5d7c', [0, .4, -.06], 1, [.1, 0, 0], { side: 2 }); add(p.body, G.ring(.27, .04), '#ffd05c', [0, .73, 0], 1, [Math.PI / 2, 0, 0]); add(p.body, G.star(), '#ffd05c', [0, .42, -.54], .12, [.25, Math.PI, 0]) },
  bee: (g, p) => wings(p, '#e8f6ff', [[.34, .66, .24, .34, -.7], [.26, .42, .16, .24, -1.3]]),
  fairy: (g, p) => wings(p, '#ffc4e4', [[.42, .8, .26, .44, -.75], [.32, .4, .18, .3, -2.1]], '#fff0b8'),
  angel: (g, p) => { for (const s of [-1, 1]) { const w = group(p.body, [s * .12, .55, -.36]); for (let i = 0; i < 5; i++) add(w, G.ball(), i % 2 ? '#f2f5ff' : '#ffffff', [s * (.12 + i * .12), .05 + Math.sin(i * .75) * .2, 0], [.17, .2 - i * .015, .08], [0, 0, -s * (.4 + i * .12)]); w.userData.flap = s; p.sway.push(w) } },
}
const robe = (p, c, { r = .4, y = .1, sleeve = c, w = .125 } = {}) => { // a long, loose garment to the ankles
  add(p.body, G.lathe([[.17, .78], [.31, .67], [.37, .45], [r, y], [r - .04, y]], 32), c, [0, 0, 0], 1, [0, 0, 0], { side: 2 })
  p.arms.forEach((a, k) => add(a, G.cyl(w * .8, w * 1.15, .3, 16), sleeve, [(k ? 1 : -1) * .02, -.08, 0]))
}
const collar = (p, c, t = .045) => add(p.body, G.ring(.2, t), c, [0, .745, .02], 1, [Math.PI / 2, 0, 0])
const hem = (p, c, r, y, t = .025) => add(p.body, G.ring(r, t), c, [0, y, 0], 1, [Math.PI / 2, 0, 0])
const cuffs = (p, c, w = .125) => p.arms.forEach((a, k) => add(a, G.cyl(w * 1.17, w * 1.17, .045, 16), c, [(k ? 1 : -1) * .02, -.21, 0]))
// A scarf round the whole head: everything but the face
const veil = (h, p, c, edge) => {
  add(h, new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, 1.92), c, [0, .0, -.01], [.625, .6, .555], [-Math.PI / 2, 0, 0], { side: 2 })
  add(h, G.ring(.5, .042), edge, [0, -.005, .2], [1.165, 1.035, 1]); p.ears.forEach(e => { e.visible = false })
  add(p.body, G.lathe([[.27, .86], [.36, .72], [.42, .55], [.4, .54]]), c, [0, 0, .01], 1, [0, 0, 0], { side: 2 })
}
const bloom = (g, c, at, k = 1) => { add(g, G.ball(), c, at, .036 * k); add(g, G.ball(), '#ffe08a', at.map(v => v * 1.03), .017 * k) }
const prayVeil = (h, p, c, edge, F) => { veil(h, p, c, edge); for (let i = 0; i < 26; i++) { const a = i * 2.4, th = .4 + (i % 6) * .25; bloom(h, F[i % 2], [Math.cos(a) * Math.sin(th) * .622, Math.sin(a) * Math.sin(th) * .557, -Math.cos(th) * .6]) } }
const prayGown = (p, c, edge, F) => { robe(p, c, { r: .5, y: .05, w: .16 }); hem(p, edge, .49, .07, .022); cuffs(p, edge, .155)
  for (let i = 0; i < 24; i++) { const a = i * 2.4, y = .14 + (i % 4) * .1, r = .5 - (y - .05) * .3; bloom(p.body, F[i % 2], [Math.sin(a) * r, y, Math.cos(a) * r]) } }
Object.assign(WEAR, {
  kumma: g => { const h = group(g, [0, .36, -.02], 0); h.rotation.x = -.1; add(h, G.cyl(.4, .43, .24, 32), '#fffaf0', [0, .06, 0]); add(h, G.ball(), '#fffaf0', [0, .18, 0], [.4, .07, .4])
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; add(h, G.ball(), i % 2 ? '#c98a4b' : '#3f9a8f', [Math.sin(a) * .418, .06, Math.cos(a) * .418], [.034, .06, .034]); add(h, G.ball(), '#c98a4b', [Math.sin(a + .17) * .41, .145, Math.cos(a + .17) * .41], .016); add(h, G.ball(), '#c98a4b', [Math.sin(a + .17) * .43, -.03, Math.cos(a + .17) * .43], .016) } },
  massar: g => { const h = group(g, [0, .33, -.02]); h.rotation.x = -.14; const C = ['#f3e3cd', '#c9566b', '#f3e3cd', '#3f8f88']
    for (let i = 0; i < 4; i++) add(h, G.ring(.425 - i * .045, .085), C[i], [0, i * .085, 0], [1, 1, 1], [Math.PI / 2 + (i % 2 ? .13 : -.1), (i % 2 ? .1 : -.08), 0])
    add(h, G.ball(), '#f3e3cd', [0, .24, 0], [.33, .16, .33]); add(h, G.box(.2, .3, .05, .04), '#c9566b', [.3, .06, -.38], 1, [.2, -.6, .25])
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; add(h, G.ball(), i % 2 ? '#e0a83f' : '#3f8f88', [Math.sin(a) * .5, .01 + Math.cos(a) * .04, Math.cos(a) * .5], .024) } },
  lihaf: (h, p) => { veil(h, p, '#f0783f', '#ffd05c'); for (let i = 0; i < 22; i++) { const a = i * 2.4, th = .35 + (i % 5) * .3; add(h, G.ball(), ['#d63f78', '#ffd05c', '#2f9c8f'][i % 3], [Math.cos(a) * Math.sin(th) * .625, Math.sin(a) * Math.sin(th) * .56, -Math.cos(th) * .605], .033) } },
  hijab: (h, p) => veil(h, p, '#e9cdd6', '#f4e0e6'),
  // Prayer clothes, worn only in the prayer picture
  prayveil: (h, p) => prayVeil(h, p, '#fffaf3', '#f7dbe4', ['#ee8fae', '#f6b7c9']), prayveilsmall: (h, p) => prayVeil(h, p, '#f6f0ff', '#e3d5fa', ['#b79be8', '#f6b7c9']),
  praygown: (g, p) => prayGown(p, '#fffaf3', '#f7dbe4', ['#ee8fae', '#f6b7c9']), praygownsmall: (g, p) => prayGown(p, '#f6f0ff', '#e3d5fa', ['#b79be8', '#f6b7c9']),
  gradcap: g => { const h = group(g, [0, .4, 0]); h.rotation.x = -.06; add(h, G.cyl(.36, .4, .16, 28), '#33415f'); add(h, G.box(.98, .98, .05, .05), '#3c4c70', [0, .11, 0], 1, [Math.PI / 2, 0, .5]); add(h, G.ball(), '#ffd05c', [0, .15, 0], .045)
    add(h, G.cyl(.012, .012, .52, 6), '#ffd05c', [.24, .15, .1], 1, [0, -.4, Math.PI / 2]); add(h, G.cyl(.02, .05, .24, 10), '#ffd05c', [.49, .03, .2]) },
  headset: g => { add(g, G.ring(.57, .04, Math.PI), '#54506e', [0, .0, 0]); for (const s of [-1, 1]) { add(g, G.cyl(.17, .17, .12, 22), '#54506e', [s * .57, -.02, 0], 1, [0, 0, Math.PI / 2]); add(g, G.cyl(.11, .11, .135, 22), '#7fe0d0', [s * .572, -.02, 0], 1, [0, 0, Math.PI / 2]) }
    add(g, G.cyl(.016, .016, .34, 6), '#54506e', [-.53, -.2, .17], 1, [1.1, 0, .2]); add(g, G.ball(), '#7fe0d0', [-.47, -.28, .33], .04) },
  dishdasha: (g, p) => { robe(p, '#fffdf7'); collar(p, '#f1e8d6', .035); add(p.body, G.cyl(.013, .013, .2, 6), '#e7d9bd', [.09, .63, .315], 1, [-.35, 0, 0]); add(p.body, G.cyl(.02, .04, .1, 8), '#d9b877', [.09, .52, .365]); cuffs(p, '#f1e8d6') },
  omani: (g, p) => { robe(p, '#d8437c', { r: .43, y: .22 }); collar(p, '#ffd05c', .04); hem(p, '#ffd05c', .42, .24, .03); hem(p, '#2f9c8f', .41, .3, .022); cuffs(p, '#ffd05c')
    add(p.body, G.box(.2, .3, .03, .04), '#2f9c8f', [0, .57, .325], 1, [-.22, 0, 0]); for (let i = 0; i < 5; i++) add(p.body, G.ball(), '#ffd05c', [(i % 2 ? .045 : -.045), .47 + i * .05, .375 - i * .012], .017)
    p.legs.forEach(l => { add(l, G.ball(), '#2f9c8f', [0, -.035, .035], [.142, .125, .178]); add(l, G.ring(.14, .02), '#ffd05c', [0, -.1, .04], [1, 1.2, 1], [Math.PI / 2, 0, 0]) }) },
  abaya: (g, p) => { robe(p, '#3d3a4c', { r: .47, y: .06, w: .15 }); collar(p, '#d9b877', .03); hem(p, '#d9b877', .463, .09, .018); cuffs(p, '#d9b877', .15); add(p.body, G.box(.022, .56, .02, .008), '#d9b877', [0, .37, .405], 1, [-.13, 0, 0]) },
  trench: (g, p) => { robe(p, '#dcb98c', { r: .45, y: .2 }); add(p.body, G.ring(.385, .035), '#a97f55', [0, .43, 0], 1, [Math.PI / 2, 0, 0]); add(p.body, G.box(.1, .09, .03, .015), '#f0d9a8', [0, .43, .415])
    for (const s of [-1, 1]) { add(p.body, G.box(.17, .17, .03, .03), '#e6c9a0', [s * .1, .7, .27], 1, [-.5, s * .3, s * .5]); for (const y of [.33, .54]) add(p.body, G.ball(), '#8a5c43', [s * .09, y, y > .4 ? .355 : .43], .024) } cuffs(p, '#a97f55') },
  gradgown: (g, p) => { robe(p, '#33415f', { r: .47, y: .1, w: .16 }); for (const s of [-1, 1]) add(p.body, G.box(.09, .5, .025, .02), '#ffd05c', [s * .11, .48, .375], 1, [-.16, 0, s * .06]); add(p.body, G.ring(.24, .055), '#ffd05c', [0, .72, .03], 1, [Math.PI / 2 - .15, 0, 0]) },
  gym: (g, p) => { add(p.body, G.lathe([[.2, .77], [.31, .68], [.365, .55], [.375, .34]], 32), '#6a5acd', [0, 0, 0], 1, [0, 0, 0], { side: 2 }); add(p.body, G.lathe([[.372, .38], [.375, .28], [.36, .18]], 32), '#3a3750', [0, 0, 0], 1, [0, 0, 0], { side: 2 }); for (const s of [-1, 1]) add(p.body, G.box(.035, .22, .02, .01), '#ffffff', [s * .345, .34, .05], 1, [0, s * 1.4, 0]); add(p.body, G.star(), '#ffd05c', [0, .56, .37], .06, [-.1, 0, 0])
    p.arms.forEach(a => add(a, G.cyl(.098, .098, .05, 14), '#ffffff', [0, -.2, 0])); p.legs.forEach(l => add(l, G.ball(), '#3a3750', [0, -.02, .03], [.142, .115, .172])) },
  apron: (g, p) => { top(p, '#fff8ec'); add(p.body, G.lathe([[.375, .56], [.385, .4], [.42, .2]]), '#8a5c43', [0, 0, 0], [1, 1, .97], [0, 0, 0], { side: 2 }); add(p.body, G.box(.34, .22, .05, .04), '#8a5c43', [0, .6, .31], 1, [-.2, 0, 0]); for (const s of [-1, 1]) add(p.body, G.box(.04, .2, .02, .01), '#6d4632', [s * .14, .74, .22], 1, [-.8, 0, s * .1])
    add(p.body, G.cyl(.05, .036, .075, 14), '#fff4e3', [0, .6, .345]); add(p.body, G.ring(.025, .009), '#fff4e3', [.058, .6, .345]); add(p.body, G.heart(), '#f7a8bd', [0, .3, .405], .05) },
  latte: (g, p) => { const c = group(p.arms[1], [.02, -.3, .13]); c.userData.held = 1; add(c, G.cyl(.095, .07, .19, 18), '#fffaf2'); add(c, G.cyl(.09, .09, .02, 18), '#c08a5a', [0, .092, 0]); add(c, G.heart(), '#fff4e3', [0, .104, 0], .042, [-Math.PI / 2, 0, 0]); add(c, G.cyl(.092, .08, .07, 18), '#b98a6c', [0, -.01, 0], 1.03) },
  v60: (g, p) => { const c = group(p.arms[1], [.02, -.3, .13]); c.userData.held = 1; add(c, G.cyl(.085, .075, .15, 18), '#7a4a33'); add(c, G.cyl(.09, .09, .03, 18), '#fffaf2', [0, .08, 0]); add(c, G.cyl(.08, .08, .035, 18), '#5a3425', [0, .083, 0]); add(c, G.ring(.045, .015), '#fffaf2', [.1, 0, 0]) },
  matcha: (g, p) => { const c = group(p.arms[1], [.02, -.3, .13]); c.userData.held = 1; add(c, G.lathe([[.125, .15], [.12, .05], [.06, 0]]), '#6d9b6a', [0, -.05, 0], 1, [0, 0, 0], { side: 2 }); add(c, G.cyl(.115, .11, .02, 18), '#b5d97c', [0, .08, 0]) },
  karak: (g, p) => { const c = group(p.arms[1], [.02, -.3, .13]); c.userData.held = 1; add(c, G.cyl(.08, .06, .17, 16), '#d99a5b'); add(c, G.cyl(.083, .082, .03, 16), '#fff3df', [0, .09, 0]); add(c, G.cyl(.065, .065, .035, 16), '#e6b078', [0, .093, 0]) },
  book: (g, p) => { const b = group(p.arms[1], [.02, -.27, .15]); b.userData.held = 1; b.rotation.y = -.4; add(b, G.box(.26, .34, .035, .02), '#3f8f88', [0, .04, .035]); add(b, G.box(.23, .31, .05, .01), '#fffaf0', [.01, .04, 0]); add(b, G.box(.26, .34, .02, .02), '#3f8f88', [0, .04, -.035]); add(b, G.star(), '#ffd05c', [0, .06, .058], .055) },
  umbrella: (g, p) => { const u = group(p.body, [.46, .42, .1]); u.rotation.z = .1; add(u, G.cyl(.018, .018, 1.55, 8), '#8a5c43', [0, .72, 0]); add(u, G.ring(.06, .018, Math.PI), '#8a5c43', [-.06, -.05, 0], 1, [0, 0, Math.PI])
    for (let i = 0; i < 8; i++) add(u, new THREE.SphereGeometry(.8, 6, 8, i * Math.PI / 4, Math.PI / 4, 0, 1.12), i % 2 ? '#e2425f' : '#ffffff', [0, .72, 0], 1, [0, 0, 0], { side: 2 }); add(u, G.ball(), '#8a5c43', [0, 1.54, 0], .035); u.userData.sway = true; p.sway.push(u) },
})
const top = (p, c) => { add(p.body, G.ball(), c, [0, .52, 0], [.365, .33, .34]); sleeves(p, c) }
const sleeves = (p, c, r = .115) => p.arms.forEach(a => add(a, G.ball(), c, [0, -.06, 0], [r, r * 1.2, r]))
const skirt = (p, c, r, y = .22) => add(p.body, G.lathe([[.3, .54], [.36, .46], [(r + .36) / 2, (y + .46) / 2 - .02], [r, y], [r - .05, y]]), c, [0, 0, 0], 1, [0, 0, 0], { side: 2 })
const bowtie = (p, c) => { for (const s of [-1, 1]) add(p.body, G.ball(), c, [s * .08, .61, .34], [.09, .065, .04], [0, 0, s * .4]); add(p.body, G.ball(), c, [0, .61, .36], .04) }
const wings = (p, c, parts, dot) => { for (const s of [-1, 1]) { const w = group(p.body, [s * .06, 0, -.33]); for (const [x, y, a, b, r] of parts) { add(w, G.ball(), mat(c, { transparent: true, opacity: .85 }), [s * x, y, 0], [a, b, .03], [0, 0, s * r]); if (dot) add(w, G.ball(), dot, [s * x * 1.15, y * 1.04, -.02], .06) } w.userData.flap = s; p.sway.push(w) } }

/** What the family cat looks like now, for the little one that rides on a hat. */
export const PAL = { color: 'bark', look: { pattern: 'wild', eyes: 'moss' } }
Object.assign(WEAR, special({ robe, collar, hem, cuffs, top, sleeves, pet: () => { const c = makePet(); c.phase = 0; c.dress(PAL); return c } }))

function eyes(h, style = 'dark', dim, [x, y, z], turn, k = 1) {
  if (dim && style === 'dark') style = 'amber' // dark eyes would vanish on dark fur
  return [-1, 1].map(s => {
    const e = group(h, [s * x, y, z], s * turn, k)
    if (style === 'dark') add(e, G.ball(), INK, [0, 0, 0], [.062, .092, .035])
    else { add(e, G.ball(), LOOKS.eyes[style], [0, 0, 0], [.082, .097, .035]); add(e, G.ball(), INK, [0, 0, .016], [.042, .076, .026]) }
    add(e, G.ball(), glow('#ffffff'), [.02, .035, .034], [.022, .026, .012]); return e
  })
}
function catEar(h, s, at, color, inner, folded, k = 1) {
  const crease = '#' + new THREE.Color(color).lerp(new THREE.Color(inner), .3).getHexString() // a shade apart, so the fold shows
  const e = group(h, at, 0, k)
  if (folded) { // a Scottish Fold's: small, tipped forward and down
    e.rotation.z = -s * .55; add(e, G.ball(), color, [0, .05, -.01], [.165, .1, .11]); const f = add(e, G.cone(.165, .25, 18), crease, [0, .015, .17], [1, 1, .3], [2.55, 0, 0]); f.castShadow = false
  } else { e.rotation.z = -s * .45; add(e, G.cone(.19, .34, 18), color, [0, .13, 0], [1, 1, .65]); add(e, G.cone(.11, .22, 18), inner, [0, .12, .06], [1, 1, .6]) }
  return e
}

// A real cat, on four legs. mode: walk | sit | loaf | sleep
export function makePet() {
  const root = new THREE.Group(), p = { root, phase: Math.random() * 9 }
  let look = ''
  p.dress = ({ color = 'cream', look: L = {}, collar: bell, missing }) => {
    const key = JSON.stringify([color, L, bell, missing]); if (key === look) return; look = key
    root.clear()
    const [main, soft, deep] = COLORS[color] || COLORS.cream, fur = coat(color, main, L.pattern), dim = color === 'night'
    p.rig = group(root); p.body = group(p.rig, [0, .34, 0])
    add(p.body, G.ball(), fur.side, [0, 0, -.02], [.215, .2, .35])
    p.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const l = group(p.rig, [x * .115, .27, z * .2]); add(l, G.ball(), fur.limb, [0, -.12, 0], [.068, .155, .075]); add(l, G.ball(), fur.white ? '#fffdfa' : main, [0, -.23, .025], [.07, .04, .085]); return l })
    // A cat's own left is +x here. The shoulder heals smooth, and the other front leg stands nearer the middle.
    p.tripod = missing === 'frontLeft'
    if (p.tripod) { p.legs[1].clear(); add(p.body, G.ball(), main, [.1, -.01, .185], [.09, .1, .105]) }
    const h = p.head = group(p.rig, [0, .6, .34])
    add(h, G.ball(), fur.head, [0, 0, 0], [.285, .245, .245])
    p.eyes = eyes(h, L.eyes, dim, [.11, .0, .215], .42, .62)
    if (!fur.white) add(h, G.ball(), soft, [0, -.085, .2], [.085, .06, .06])
    add(h, G.ball(), '#f093ab', [0, -.05, .252], [.022, .016, .014])
    for (const s of [-1, 1]) { add(h, G.ring(.018, .006, Math.PI), INK, [s * .018, -.078, .256], 1, [0, 0, Math.PI]); for (const a of [-.12, .14]) add(h, G.cyl(.0035, .0035, .22, 4), dim ? '#cfc4d8' : '#fff8f2', [s * .25, -.075 + a * .2, .16], 1, [0, -s * .5, Math.PI / 2 + s * a]) }
    p.ears = [-1, 1].map(s => catEar(h, s, [s * .17, .155, -.01], fur.ears[s < 0 ? 0 : 1], deep, L.ears === 'folded', .56))
    if (bell) { add(p.rig, G.ring(.145, .024), bell, [0, .47, .25], 1, [Math.PI / 2 + .55, 0, 0]); add(p.rig, G.ball(), '#ffd05c', [0, .41, .385], .034) }
    p.tail = group(p.body, [0, .06, -.33]); p.links = []; let at = p.tail
    for (let i = 0; i < 6; i++) { const l = group(at, i ? [0, .1, 0] : [0, 0, 0]); add(l, G.ball(), fur.tail, [0, .05, 0], [.047 - i * .003, .075, .047 - i * .003]); p.links.push(l); at = l }
    root.traverse(m => { m.receiveShadow = false })
  }
  let sit = 0, low = 0
  p.update = (t, mode, dt = .016) => {
    if (!p.rig) return
    const w = t * 10 + p.phase, i = t * 1.6 + p.phase, walk = mode === 'walk', k = Math.min(1, dt * 6), sleep = mode === 'sleep'
    sit += ((mode === 'sit') - sit) * k; low += ((mode === 'loaf' || sleep) - low) * k
    p.rig.position.y = walk ? p.tripod ? Math.max(0, Math.sin(w)) * .07 : Math.abs(Math.sin(w)) * .025 : -low * .17
    p.rig.rotation.x = p.tripod && walk ? Math.cos(w) * .07 : 0
    p.body.rotation.x = -sit * .75; p.body.position.set(0, .34 - sit * .05, -sit * .04); p.body.scale.set(1 + low * .12, 1 + Math.sin(i) * .02, 1)
    p.head.position.set(0, .6 + sit * .1 - (sleep ? .16 * low : .02 * low) + Math.sin(i) * .006, .34 - sit * .14); p.head.rotation.set(sleep ? .35 * low : 0, mode === 'sit' ? Math.sin(t * .5 + p.phase) * .35 : 0, 0)
    p.legs.forEach((l, n) => { const back = n > 1; l.rotation.x = walk ? p.tripod ? Math.sin(w + (back ? Math.PI + (n - 2) * .5 : 0)) * .6 : Math.sin(w + (n % 3 ? Math.PI : 0)) * .55 : back ? -sit * 1.1 : 0; l.scale.y = 1 - low * .75; l.position.set(p.tripod && n === 0 ? -.05 : (n % 2 ? 1 : -1) * .115, .27 - (back ? sit * .1 : 0) + low * .03, (back ? -.2 : .2) + (back ? sit * .1 : 0)) })
    p.links.forEach((l, n) => { l.rotation.x = n ? -.18 * (1 - low) + .22 * sit : -.5 - .75 * sit - 1.02 * low; l.rotation.z = (n ? .12 : .1) * (1 - low * .6) * Math.sin(t * (walk ? 4 : 1.5) - n * .6) + low * (n ? .5 : .75) })
    const slow = Math.sin(t * .55 + p.phase), blink = sleep ? .08 : slow > .93 ? 1 - Math.min(.92, (slow - .93) * 26) : 1 // cats blink slowly at people they love
    p.eyes.forEach(e => { e.scale.y = .62 * blink })
    p.ears.forEach((e, n) => { e.rotation.x = Math.max(0, Math.sin(t * .7 + n * 2.4 + p.phase) - .9) * 2.5 })
  }
  return p
}

export function makeCharacter() {
  const root = new THREE.Group(), p = { root, sway: [], phase: Math.random() * 9 }
  let look = ''
  p.dress = ({ species = 'cat', color = 'cream', look: L = {}, equipped = {}, small = false }) => {
    const key = JSON.stringify([species, color, L, equipped, small, equipped.hat === 'namihat' && PAL])
    if (key === look) return; look = key
    root.clear(); p.sway = []
    const [main, soft, deep] = COLORS[color] || COLORS.cream, fur = coat(color, main, L.pattern), dim = color === 'night'
    p.rig = group(root); p.body = group(p.rig); p.head = group(p.rig, [0, 1.13, 0], 0, small ? 1.14 : 1)
    add(p.body, G.ball(), fur.body, [0, .48, 0], [.34, .37, .31]); if (!fur.white) add(p.body, G.ball(), soft, [0, .45, .13], [.225, .255, .2])
    p.legs = [-1, 1].map(s => { const l = group(p.rig, [s * .16, .2, 0]); add(l, G.ball(), fur.limb, [0, -.06, .04], [.13, .14, .17]); return l })
    p.arms = [-1, 1].map(s => { const a = group(p.rig, [s * .32, .66, .02]); add(a, G.ball(), fur.limb, [s * .02, -.13, 0], [.09, .18, .09]); return a })
    const h = p.head
    add(h, G.ball(), fur.head, [0, 0, 0], [.56, .49, .5])
    p.eyes = eyes(h, L.eyes, dim, [.21, -.02, .445], .4)
    for (const s of [-1, 1]) add(h, G.ball(), dim ? '#a8718f' : '#ff9dba', [s * .34, -.15, .37], [.085, .05, .03], [0, s * .75, 0])
    if (species === 'bear' || species === 'fox') add(h, G.ball(), species === 'fox' ? '#ffffff' : soft, [0, -.13, .42], [.17, .12, .12])
    const nz = species === 'bear' || species === 'fox' ? .535 : .495, line = dim && !fur.white && species !== 'fox' ? '#d9cbe4' : INK
    add(h, G.ball(), species === 'bunny' ? deep : dim ? '#e79ab4' : INK, [0, -.09, nz], [.04, .028, .025])
    for (const s of [-1, 1]) add(h, G.ring(.035, .011, Math.PI), line, [s * .035, -.14, nz - .012], 1, [0, 0, Math.PI])
    const ears = { // each ear sits outside where hats go
      bunny: s => { const e = group(h, [s * .27, .34, -.04]); e.rotation.z = -s * .32; add(e, G.ball(), main, [0, .38, 0], [.135, .44, .09]); add(e, G.ball(), deep, [0, .38, .055], [.07, .32, .05]); return e },
      cat: s => catEar(h, s, [s * .34, .3, 0], fur.ears[s < 0 ? 0 : 1], deep, L.ears === 'folded'),
      bear: s => { const e = group(h, [s * .4, .33, 0]); add(e, G.ball(), main, [0, .04, 0], [.18, .18, .11]); add(e, G.ball(), deep, [0, .04, .06], [.1, .1, .07]); return e },
      fox: s => { const e = group(h, [s * .33, .3, 0]); e.rotation.z = -s * .35; add(e, G.cone(.22, .46, 18), main, [0, .17, 0], [1, 1, .6]); add(e, G.cone(.12, .28, 18), '#ffffff', [0, .14, .07], [1, 1, .5]); return e },
    }[species]
    p.ears = [ears(-1), ears(1)]
    p.tail = group(p.body, [0, .36, -.28])
    if (species === 'cat') { add(p.tail, G.ring(.2, .055, Math.PI * 1.1), fur.tail, [0, .14, -.12], 1, [0, Math.PI / 2, -1.2]) }
    else if (species === 'fox') { add(p.tail, G.ball(), main, [0, .08, -.2], [.16, .17, .28], [.6, 0, 0]); add(p.tail, G.ball(), '#ffffff', [0, .2, -.39], [.1, .11, .13], [.6, 0, 0]) }
    else add(p.tail, G.ball(), species === 'bunny' ? '#ffffff' : main, [0, 0, -.05], species === 'bunny' ? .13 : .09)
    for (const slot of ['body', 'back', 'hat']) if (WEAR[equipped[slot]]) WEAR[equipped[slot]](h, p)
    root.traverse(m => { m.receiveShadow = false }) // keeps faces clean and bright
  }
  // mode: idle | walk | sleep | cheer | clap | sit | lie | type | lift | stir | wash | push | climb | ring | whee | fly | dig. p.sip, 0 to 1, brings what they hold up to the mouth.
  p.update = (t, mode) => {
    if (!p.rig) return
    const w = t * 11 + p.phase, i = t * 2.1 + p.phase, walk = mode === 'walk', sleep = mode === 'sleep', lie = mode === 'lie', low = sleep || mode === 'sit' || mode === 'type' || mode === 'lift' || mode === 'whee' || mode === 'dig', cheer = mode === 'cheer', clap = mode === 'clap'
    p.rig.position.y = walk ? Math.abs(Math.sin(w)) * .09 : cheer ? Math.abs(Math.sin(t * 8)) * .38 : clap ? Math.abs(Math.sin(t * 6)) * .1 : low ? -.13 : 0
    p.rig.rotation.x = lie ? -Math.PI / 2 : 0; if (lie) p.rig.position.y = Math.sin(i * .6) * .012
    p.rig.rotation.z = walk ? Math.sin(w) * .045 : 0
    p.body.scale.y = 1 + Math.sin(i) * .018
    p.head.position.y = 1.13 + (walk ? 0 : Math.sin(i) * .014)
    p.head.rotation.set(sleep ? .3 : mode === 'type' ? .1 : 0, lie ? Math.sin(t * .13 + p.phase) * .3 : 0, walk || sleep || lie ? 0 : Math.sin(i * .45) * .05)
    p.legs.forEach((l, k) => { l.rotation.x = walk ? Math.sin(w + k * Math.PI) * .8 : low ? -1.2 : 0; l.position.z = low ? .14 : 0 })
    p.arms.forEach((a, k) => { const s = k ? 1 : -1; a.rotation.set(walk ? Math.sin(w + (1 - k) * Math.PI) * (a.children.some(c => c.userData.held) ? .12 : .7) : 0, 0, clap ? s * -.35 : cheer ? s * 2.5 : s * (.38 + Math.sin(i) * .04)) })
    if (clap) p.arms.forEach((a, k) => { a.rotation.x = -1.5; a.rotation.z = (k ? 1 : -1) * (-.45 + Math.abs(Math.sin(t * 11)) * .5) })
    if (mode === 'type') p.arms.forEach((a, k) => a.rotation.set(-1.25 + Math.sin(t * 13 + k * 2.2) * .1, 0, (k ? 1 : -1) * -.12))
    if (mode === 'lift') { const up = .5 - .5 * Math.cos(t * 2.2); p.arms.forEach((a, k) => a.rotation.set(-.35, 0, (k ? 1 : -1) * (.75 + up * 1.75))); p.head.rotation.x = -up * .1 }
    if (mode === 'stir') { p.arms[1].rotation.set(-1.15 + Math.sin(t * 7) * .22, 0, -.1 + Math.cos(t * 7) * .22); p.arms[0].rotation.set(-1, 0, .1) }
    if (mode === 'wash') p.arms.forEach((a, k) => a.rotation.set(-.4 + Math.sin(t * 3.4 + k * 3) * .35, 0, (k ? 1 : -1) * (1.7 + Math.sin(t * 4.3 + k * 1.7) * .4)))
    if (mode === 'push') p.arms.forEach((a, k) => a.rotation.set(-1.3 - Math.max(0, Math.sin(t * 6)) * .35, 0, (k ? 1 : -1) * -.05))
    if (mode === 'dig') p.arms.forEach((a, k) => a.rotation.set(-1 + Math.sin(t * 6 + k * 2) * .35, 0, (k ? 1 : -1) * -.1))
    if (mode === 'whee' || mode === 'fly') p.arms.forEach((a, k) => a.rotation.set(0, 0, (k ? 1 : -1) * (2.3 + Math.sin(t * 9 + k) * .25)))
    if (mode === 'climb' || mode === 'ring') { const c = Math.sin(t * 5); p.arms.forEach((a, k) => a.rotation.set(-2.5 + (k ? c : -c) * .45, 0, 0)); p.legs.forEach((l, k) => { l.rotation.x = (k ? c : -c) * .7 }); p.rig.rotation.z = c * .05; if (mode === 'ring') p.arms[1].rotation.set(-2.9, 0, Math.sin(t * 14) * .3) }
    const sip = p.sip || 0, tip = Math.max(0, sip - .55) / .45, arm = p.arms[1]
    arm.position.set(.32 - sip * .2, .66 + sip * .23, .02 + sip * .3)
    if (sip) { arm.rotation.x += (-1.75 - arm.rotation.x) * sip; arm.rotation.z += (-.42 - arm.rotation.z) * sip; p.head.rotation.x -= tip * .16 }
    for (const c of arm.children) if (c.userData.held) c.rotation.x = sip * 1.75 - tip * .75
    p.ears.forEach((e, k) => { e.rotation.x = walk ? Math.sin(w * 2) * .1 - .12 : Math.sin(i * .8 + k) * .04 })
    p.tail.rotation.y = Math.sin(t * (walk ? 9 : 2.4)) * .25
    const blink = sleep || lie || tip > .3 ? .1 : Math.sin(t * .9 + p.phase) > .992 ? .1 : 1
    p.eyes.forEach(e => { e.scale.y = blink })
    for (const s of p.sway) s.userData.sway ? s.rotation.z = Math.sin(t * 1.7) * .09 : s.rotation.y = s.userData.flap * (.35 + Math.sin(t * 5) * .22)
  }
  return p
}

/** What a hand would hold, without the hand: for menus and the album. */
export const heldModel = id => { const g = new THREE.Group(), p = { body: group(g), arms: [group(g), group(g)], legs: [group(g), group(g)], sway: [] }; WEAR[id](g, p); return g }
