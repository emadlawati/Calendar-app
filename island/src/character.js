import * as THREE from 'three'
import { G, add, group, mat, glow } from './kit.js'
export const COLORS = {
  cream: ['#fff4e3', '#ffd9c7', '#f2a7a0'], pink: ['#ffc9da', '#fff0f4', '#ee7fa4'], sky: ['#bfe2fa', '#f4fbff', '#7db9e8'],
  lilac: ['#dccbf7', '#f8f2ff', '#aa8be0'], mint: ['#c3edd9', '#f3fff9', '#73c7a3'], cocoa: ['#b98a6c', '#f3dcc6', '#8a5c43'],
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
const top = (p, c) => { add(p.body, G.ball(), c, [0, .52, 0], [.365, .33, .34]); sleeves(p, c) }
const sleeves = (p, c, r = .115) => p.arms.forEach(a => add(a, G.ball(), c, [0, -.06, 0], [r, r * 1.2, r]))
const skirt = (p, c, r, y = .22) => add(p.body, G.lathe([[.3, .54], [.36, .46], [(r + .36) / 2, (y + .46) / 2 - .02], [r, y], [r - .05, y]]), c, [0, 0, 0], 1, [0, 0, 0], { side: 2 })
const bowtie = (p, c) => { for (const s of [-1, 1]) add(p.body, G.ball(), c, [s * .08, .61, .34], [.09, .065, .04], [0, 0, s * .4]); add(p.body, G.ball(), c, [0, .61, .36], .04) }
const wings = (p, c, parts, dot) => { for (const s of [-1, 1]) { const w = group(p.body, [s * .06, 0, -.33]); for (const [x, y, a, b, r] of parts) { add(w, G.ball(), mat(c, { transparent: true, opacity: .85 }), [s * x, y, 0], [a, b, .03], [0, 0, s * r]); if (dot) add(w, G.ball(), dot, [s * x * 1.15, y * 1.04, -.02], .06) } w.userData.flap = s; p.sway.push(w) } }

export function makeCharacter() {
  const root = new THREE.Group(), p = { root, sway: [], phase: Math.random() * 9 }
  let look = ''
  p.dress = ({ species = 'bunny', color = 'cream', equipped = {} }) => {
    const key = species + color + JSON.stringify(equipped)
    if (key === look) return; look = key
    root.clear(); p.sway = []
    const [main, soft, deep] = COLORS[color] || COLORS.cream
    p.rig = group(root); p.body = group(p.rig); p.head = group(p.rig, [0, 1.13, 0])
    add(p.body, G.ball(), main, [0, .48, 0], [.34, .37, .31]); add(p.body, G.ball(), soft, [0, .45, .13], [.225, .255, .2])
    p.legs = [-1, 1].map(s => { const l = group(p.rig, [s * .16, .2, 0]); add(l, G.ball(), main, [0, -.06, .04], [.13, .14, .17]); return l })
    p.arms = [-1, 1].map(s => { const a = group(p.rig, [s * .32, .66, .02]); add(a, G.ball(), main, [s * .02, -.13, 0], [.09, .18, .09]); return a })
    const h = p.head
    add(h, G.ball(), main, [0, 0, 0], [.56, .49, .5])
    p.eyes = [-1, 1].map(s => { const e = group(h, [s * .21, -.02, .445], s * .4); add(e, G.ball(), INK, [0, 0, 0], [.062, .092, .035]); add(e, G.ball(), glow('#ffffff'), [.02, .035, .03], [.022, .026, .012]); return e })
    for (const s of [-1, 1]) add(h, G.ball(), '#ff9dba', [s * .34, -.15, .37], [.085, .05, .03], [0, s * .75, 0])
    if (species === 'bear' || species === 'fox') add(h, G.ball(), species === 'fox' ? '#ffffff' : soft, [0, -.13, .42], [.17, .12, .12])
    const nz = species === 'bear' || species === 'fox' ? .535 : .495
    add(h, G.ball(), species === 'bunny' ? deep : INK, [0, -.09, nz], [.04, .028, .025])
    for (const s of [-1, 1]) add(h, G.ring(.035, .011, Math.PI), INK, [s * .035, -.14, nz - .012], 1, [0, 0, Math.PI])
    const ears = { // each ear sits outside where hats go
      bunny: s => { const e = group(h, [s * .27, .34, -.04]); e.rotation.z = -s * .32; add(e, G.ball(), main, [0, .38, 0], [.135, .44, .09]); add(e, G.ball(), deep, [0, .38, .055], [.07, .32, .05]); return e },
      cat: s => { const e = group(h, [s * .34, .3, 0]); e.rotation.z = -s * .45; add(e, G.cone(.19, .34, 18), main, [0, .13, 0], [1, 1, .65]); add(e, G.cone(.11, .22, 18), deep, [0, .12, .06], [1, 1, .6]); return e },
      bear: s => { const e = group(h, [s * .4, .33, 0]); add(e, G.ball(), main, [0, .04, 0], [.18, .18, .11]); add(e, G.ball(), deep, [0, .04, .06], [.1, .1, .07]); return e },
      fox: s => { const e = group(h, [s * .33, .3, 0]); e.rotation.z = -s * .35; add(e, G.cone(.22, .46, 18), main, [0, .17, 0], [1, 1, .6]); add(e, G.cone(.12, .28, 18), '#ffffff', [0, .14, .07], [1, 1, .5]); return e },
    }[species]
    p.ears = [ears(-1), ears(1)]
    p.tail = group(p.body, [0, .36, -.28])
    if (species === 'cat') { add(p.tail, G.ring(.2, .055, Math.PI * 1.1), main, [0, .14, -.12], 1, [0, Math.PI / 2, -1.2]) }
    else if (species === 'fox') { add(p.tail, G.ball(), main, [0, .08, -.2], [.16, .17, .28], [.6, 0, 0]); add(p.tail, G.ball(), '#ffffff', [0, .2, -.39], [.1, .11, .13], [.6, 0, 0]) }
    else add(p.tail, G.ball(), species === 'bunny' ? '#ffffff' : main, [0, 0, -.05], species === 'bunny' ? .13 : .09)
    for (const slot of ['body', 'back', 'hat']) if (WEAR[equipped[slot]]) WEAR[equipped[slot]](h, p)
    root.traverse(m => { m.receiveShadow = false }) // keeps faces clean and bright
  }
  // mode: idle | walk | sleep | cheer
  p.update = (t, mode) => {
    if (!p.rig) return
    const w = t * 11 + p.phase, i = t * 2.1 + p.phase, walk = mode === 'walk', sleep = mode === 'sleep', cheer = mode === 'cheer'
    p.rig.position.y = walk ? Math.abs(Math.sin(w)) * .09 : cheer ? Math.abs(Math.sin(t * 8)) * .38 : sleep ? -.13 : 0
    p.rig.rotation.z = walk ? Math.sin(w) * .045 : 0
    p.body.scale.y = 1 + Math.sin(i) * .018
    p.head.position.y = 1.13 + (walk ? 0 : Math.sin(i) * .014)
    p.head.rotation.set(sleep ? .3 : 0, 0, walk || sleep ? 0 : Math.sin(i * .45) * .05)
    p.legs.forEach((l, k) => { l.rotation.x = walk ? Math.sin(w + k * Math.PI) * .8 : sleep ? -1.2 : 0; l.position.z = sleep ? .14 : 0 })
    p.arms.forEach((a, k) => { const s = k ? 1 : -1; a.rotation.set(walk ? Math.sin(w + (1 - k) * Math.PI) * .7 : 0, 0, cheer ? s * 2.5 : s * (.38 + Math.sin(i) * .04)) })
    p.ears.forEach((e, k) => { e.rotation.x = walk ? Math.sin(w * 2) * .1 - .12 : Math.sin(i * .8 + k) * .04 })
    p.tail.rotation.y = Math.sin(t * (walk ? 9 : 2.4)) * .25
    const blink = sleep ? .1 : Math.sin(t * .9 + p.phase) > .992 ? .1 : 1
    p.eyes.forEach(e => { e.scale.y = blink })
    for (const s of p.sway) s.userData.sway ? s.rotation.z = Math.sin(t * 1.7) * .09 : s.rotation.y = s.userData.flap * (.35 + Math.sin(t * 5) * .22)
  }
  return p
}
