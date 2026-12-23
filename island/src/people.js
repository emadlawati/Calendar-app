// The family as people: skin, hair, a beard, a scarf, and everyday clothes for when no outfit is on.
import * as THREE from 'three'
import { PERSON } from './catalog.js'
import { G, add, group, glow } from './kit.js'

const INK = '#4a3040', S = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()
const HEAD = [.55, .49, .5]

// A shell over the head that rises out of the skin only where `on` says so, which leaves a clean, soft edge.
const shells = new Map()
function shell(key, on, thick) {
  if (!shells.has(key)) {
    const g = new THREE.SphereGeometry(1, 104, 78), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .94 + (.06 + thick) * Math.min(1, Math.max(0, on(x, y, z))); p.setXYZ(i, x * k, y * k, z * k) }
    g.computeVertexNormals(); shells.set(key, g)
  }
  return shells.get(key)
}
// Above the line is hair. It runs from the forehead, down in front of the ears, to the nape.
const hairline = (front, nape, side = 0) => (x, y, z) => S(y - (nape + (front + side * x - nape) * S(z, -.05, .62) + .1 * x * x * S(z, .2, .6)), -.09, .09)
const bearded = low => (x, y, z) => S(-(y + low - .52 * x * x), -.08, .08) * S(z, -.05, .2)

const HAIR = {
  short: (h, c, d, p) => { p.tuft = group(h); add(h, shell('short', hairline(.5, -.6, .12), .1), c, [0, 0, 0], HEAD)
    for (const [x, y, z, a, b, r] of [[-.2, .43, .22, .2, .1, .3], [.02, .47, .23, .22, .11, .1], [.22, .43, .2, .18, .1, -.35], [-.08, .5, .02, .26, .09, .1]]) add(p.tuft, G.ball(), y > .48 ? d : c, [x, y, z], [a, b, .17], [.25, 0, r]) },
  curly: (h, c, d) => { add(h, shell('curly', hairline(.5, -.6), .07), c, [0, 0, 0], HEAD)
    for (let i = 0; i < 46; i++) { const y = 1 - (i + .5) / 46 * 1.35, r = Math.sqrt(1 - y * y), a = i * 2.4, x = Math.sin(a) * r, z = Math.cos(a) * r; if (hairline(.6, -.3)(x, y, z) > .5) add(h, G.ball(), i % 4 ? c : d, [x * .57, y * .51, z * .52], .115) } },
  bob: (h, c, d) => { add(h, shell('bob', hairline(.42, -.9, .2), .13), c, [0, 0, 0], HEAD); fringe(h, c, d); for (const s of [-1, 1]) add(h, G.ball(), c, [s * .5, -.2, -.03], [.14, .3, .24], [0, 0, s * .08]) },
  long: (h, c, d) => { add(h, shell('bob', hairline(.42, -.9, .2), .13), c, [0, 0, 0], HEAD); fringe(h, c, d)
    add(h, G.ball(), c, [0, -.38, -.33], [.5, .52, .21]); for (const s of [-1, 1]) { add(h, G.ball(), c, [s * .48, -.3, -.05], [.14, .42, .2], [0, 0, s * .06]); add(h, G.ball(), d, [s * .4, -.6, -.16], [.13, .2, .15]) } },
  bun: (h, c, d) => { add(h, shell('bun', hairline(.46, -.5, .2), .09), c, [0, 0, 0], HEAD); fringe(h, c, d); add(h, G.ball(), c, [0, .12, -.6], [.23, .22, .2]); add(h, G.ring(.12, .035), d, [0, .12, -.72], 1, [.1, 0, 0]) },
  pigtails: (h, c, d) => { add(h, shell('bun', hairline(.46, -.5, .2), .09), c, [0, 0, 0], HEAD); fringe(h, c, d)
    for (const s of [-1, 1]) { add(h, G.ball(), '#f58bb0', [s * .52, .2, -.12], .075); add(h, G.ball(), c, [s * .64, .14, -.12], [.13, .19, .14], [0, 0, s * .5]); add(h, G.ball(), d, [s * .7, .02, -.12], [.08, .1, .09]) } },
}
const fringe = (h, c, d) => { for (const [x, y, z, a, b, r] of [[-.26, .33, .32, .24, .1, .6], [.12, .37, .32, .3, .1, -.3]]) add(h, G.ball(), x < 0 ? d : c, [x, y, z], [a, b, .12], [-.35, x * .8, r]) }

const BEARD = {
  none: () => {},
  short: (h, c) => { add(h, shell('beard', bearded(.66), .03), c, [0, 0, 0], HEAD); moustache(h, c, .75) },
  full: (h, c) => { add(h, shell('full', bearded(.54), .1), c, [0, 0, 0], HEAD); add(h, G.ball(), c, [0, -.42, .28], [.24, .15, .17]); moustache(h, c, 1) },
  moustache: (h, c) => moustache(h, c, 1),
}
const moustache = (h, c, k) => { for (const s of [-1, 1]) add(h, G.ball(), c, [s * .062, -.128, .487], [.078 * k, .027 * k, .03], [0, s * .15, -s * .22]) }

/** Builds the bare person into p; an outfit goes over it. */
export function person(p, look, { small, dressed, bath }) {
  const L = Object.fromEntries(Object.keys(PERSON).map(k => [k, PERSON[k][look[k]] ? look[k] : Object.keys(PERSON[k])[0]]))
  const [skin, blush] = PERSON.skin[L.skin].slice(1), hair = PERSON.shade[L.shade][1], dark = mix(hair, '#2b2230', .22), dress = L.cut === 'dress'
  const [cloth, trim] = bath ? ['#ffffff', '#cfe6f7'] : dressed ? ['#fff6ea', dress ? '#d5c9e6' : '#8b97ba'] : PERSON.tone[L.tone].slice(1), scarf = bath ? '#ffffff' : PERSON.veil[L.veil][1]
  p.rig = group(p.root); p.body = group(p.rig); const h = p.head = group(p.rig, [0, 1.13, 0], 0, small ? 1.14 : 1)

  // Body, in long sleeves, so every outfit has something soft underneath
  add(p.body, G.ball(), cloth, [0, .48, 0], [.335, .36, .305]); add(p.body, G.cyl(.13, .15, .16), skin, [0, .77, 0])
  const pants = dressed || dress || bath ? trim : '#6c7fa8'
  p.legs = [-1, 1].map(s => { const l = group(p.rig, [s * .16, .2, 0]); add(l, G.cyl(.125, .12, .2, 18), pants, [0, 0, 0]); add(l, G.ball(), bath ? skin : dress ? '#fff4f7' : '#fffaf4', [0, -.12, .045], [.125, .08, .17]); if (!bath) add(l, G.ball(), dress ? '#ee9db6' : '#d9b48f', [0, -.17, .045], [.126, .03, .172]); return l })
  p.arms = [-1, 1].map(s => { const a = group(p.rig, [s * .32, .66, .02]); add(a, G.ball(), cloth, [s * .02, -.1, 0], [.092, .155, .092]); add(a, G.ball(), skin, [s * .025, -.25, .005], [.076, .08, .076]); return a })
  if (!dressed && !bath) {
    if (dress) { // a long, simple dress
      add(p.body, G.lathe([[.17, .78], [.31, .67], [.36, .47], [.46, .1], [.42, .1]], 32), cloth, [0, 0, 0], 1, [0, 0, 0], { side: 2 }); add(p.body, G.ring(.45, .026), trim, [0, .12, 0], 1, [Math.PI / 2, 0, 0]); add(p.body, G.ring(.36, .022), trim, [0, .46, 0], 1, [Math.PI / 2, 0, 0])
    } else { add(p.body, G.lathe([[.335, .5], [.35, .36], [.33, .2], [.3, .19]], 32), cloth, [0, 0, 0], 1, [0, 0, 0], { side: 2 }); add(p.body, G.lathe([[.32, .24], [.28, .14], [.1, .1]], 32), pants); for (let i = 0; i < 3; i++) add(p.body, G.ball(), trim, [0, .44 + i * .09, .312 - i * i * .012], .02) }
    add(p.body, G.ring(.17, .035), trim, [0, .755, .015], 1, [Math.PI / 2, 0, 0]); p.arms.forEach((a, k) => add(a, G.cyl(.078, .078, .035, 16), trim, [(k ? 1 : -1) * .022, -.205, 0]))
  }

  // Face
  add(h, G.ball(), skin, [0, 0, 0], HEAD)
  p.eyes = [-1, 1].map(s => { const e = group(h, [s * .2, -.02, .45], s * .38); add(e, G.ball(), INK, [0, 0, 0], [.06, .09, .035])
    if (L.iris !== 'dark') add(e, G.ball(), PERSON.iris[L.iris][1], [0, -.03, .012], [.043, .047, .028])
    add(e, G.ball(), glow('#ffffff'), [.02, .035, .034], [.022, .026, .012])
    if (dress) for (const k of [0, 1]) add(e, G.ball(), INK, [s * (.056 + k * .004), .055 - k * .036, .004], [.034, .01, .012], [0, 0, s * (.65 - k * .35)])
    return e })
  for (const s of [-1, 1]) {
    add(h, G.ball(), mix(hair, skin, .15), [s * .205, .135, .452], [.075, dress ? .013 : .02, .02], [-.25, s * .4, s * .03])
    add(h, G.ball(), blush, [s * .34, -.125, .375], [.08, .046, .03], [0, s * .75, 0]).castShadow = false
  }
  add(h, G.ball(), mix(skin, blush, .5), [0, -.075, .497], [.036, .028, .03])
  add(h, G.ring(.052, .0115, Math.PI * .8), mix(INK, '#c4526a', .35), [0, -.145, .487], 1, [.1, 0, Math.PI * 1.1])
  p.hair = group(h); p.tuft = null
  for (const s of [-1, 1]) { const e = group(p.hair, [s * .55, -.05, 0]); add(e, G.ball(), skin, [0, 0, 0], [.055, .1, .08]); add(e, G.ball(), blush, [s * .03, 0, .02], [.03, .055, .045]) }
  BEARD[L.beard](h, mix(hair, skin, .12))
  p.covered = L.hair === 'hijab'
  p.cover = (cloth, edge) => { p.hair.visible = false; add(h, shell('under', hairline(.62, -.95), .035), edge, [0, 0, 0], HEAD); return cloth }
  if (p.covered) p.veil = mixVeil => mixVeil(scarf, mix(scarf, '#ffffff', .4)); else { p.veil = null; HAIR[L.hair](p.hair, hair, dark, p) }
  // Where hats sit: a little higher and wider over hair or a scarf
  p.crown = group(h, [0, p.covered ? .06 : .045, 0], 0, p.covered ? 1.12 : 1.07)
}
