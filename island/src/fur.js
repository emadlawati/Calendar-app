// Coat patterns, painted as a picture wrapped round the round parts of a cat.
import * as THREE from 'three'
import { ramp } from './kit.js'

const S = THREE.MathUtils.smoothstep
const near = (x, y, z, c, r) => { // a soft-edged patch around a direction, a little uneven like real fur
  const l = Math.hypot(...c), d = Math.hypot(x - c[0] / l, y - c[1] / l, z - c[2] / l) + .05 * Math.sin(x * 9 + y * 4) * Math.sin(z * 8 + y * 3)
  return 1 - S(d, r - .035, r + .035)
}
const bar = (v, w) => 1 - S(Math.abs(v), w, w + .035)
const stripes = (v, w = .25) => S(Math.sin(v), w, w + .3)
const BARK = '#3a3334', BUFF = '#cdbda3', GINGER = '#f0a565', CHAR = '#5b5060', WHITE = '#fffdfa'

// Each returns layers of [colour, (x, y, z) => how strongly], painted in order. +z is the front.
const PATTERNS = {
  tabby: dark => ({
    head: [[dark, (x, y, z) => Math.max(...[0, .2, -.2].map(c => bar(x - c * (1.5 - y), .035))) * S(y, .36, .46) * S(z, -.05, .1)],
      [dark, (x, y, z) => stripes(y * 21 + 1, .35) * S(Math.abs(x), .7, .8) * S(y, -.55, -.4) * (1 - S(y, .15, .3)) * S(z, -.2, 0)],
      [dark, (x, y, z) => stripes(y * 13) * (1 - S(z, -.3, -.1))]],
    body: [[dark, (x, y, z) => stripes(y * 12 + 1) * (1 - S(z, .35, .6))]],
    side: [[dark, (x, y, z) => stripes(z * 12 + 1) * S(y, -.35, -.05)]],
    limb: [[dark, (x, y) => stripes(y * 7 + 1)]], ear: null, tail: dark,
  }),
  // A dark back, close black stripes, and a warm pale front: a wild tabby.
  wild: () => ({
    head: [[BUFF, (x, y, z) => Math.max(near(x, y, z, [0, -.55, .85], .62), near(x, y, z, [.8, -.5, .2], .5) * .8, near(x, y, z, [-.8, -.5, .2], .5) * .8)],
      [BARK, (x, y, z) => Math.max(...[0, .15, -.15, .31, -.31].map(c => bar(x - c * (1.6 - y), .03))) * S(y, .3, .4) * S(z, -.05, .1)],
      [BARK, (x, y, z) => S(y, .6, .8) * (1 - S(z, .05, .35))],
      [BARK, (x, y, z) => stripes(y * 24 + 1 + Math.abs(x), .4) * S(Math.abs(x), .62, .74) * S(y, -.5, -.35) * (1 - S(y, .15, .3)) * S(z, -.2, 0)],
      [BARK, (x, y, z) => stripes(y * 15) * (1 - S(z, -.3, -.1))]],
    body: [[BUFF, (x, y, z) => near(x, y, z, [0, -.1, 1], .75)], [BARK, (x, y, z) => stripes(y * 17 + 1) * (1 - S(z, .35, .6))]],
    side: [[BUFF, (x, y) => 1 - S(y, -.65, -.3)], [BARK, (x, y, z) => stripes(z * 19 + y * 2.5 + 1 + .5 * Math.sin(y * 6), .05) * S(y, -.5, -.2)], [BARK, (x, y) => S(y, .62, .84)]],
    limb: [[BARK, (x, y) => stripes(y * 10 + 1)]], ear: [BARK, BARK], tail: '#4a4240',
  }),
  tuxedo: () => ({
    head: [[WHITE, (x, y, z) => Math.max(near(x, y, z, [0, -.5, .85], .52), bar(x, .07 + Math.max(0, .1 - y) * .4) * S(z, .3, .5) * (1 - S(y, .5, .7)))]],
    body: [[WHITE, (x, y, z) => near(x, y, z, [0, .15, 1], .72)]],
    side: [[WHITE, (x, y, z) => near(x, y, z, [0, -.25, 1], .7)]],
    limb: [[WHITE, (x, y) => 1 - S(y, -.35, -.15)]], ear: null, tail: null,
  }),
  calico: () => ({
    head: [[GINGER, (x, y, z) => near(x, y, z, [-.75, .6, .35], .62)], [CHAR, (x, y, z) => near(x, y, z, [.8, .5, -.05], .62)], [GINGER, (x, y, z) => near(x, y, z, [.1, .1, -1], .5)]],
    body: [[CHAR, (x, y, z) => near(x, y, z, [-.9, .2, -.3], .6)], [GINGER, (x, y, z) => near(x, y, z, [.8, -.1, -.4], .7)]],
    side: [[CHAR, (x, y, z) => near(x, y, z, [-.6, .7, -.4], .6)], [GINGER, (x, y, z) => near(x, y, z, [.6, .6, .3], .6)]],
    limb: null, ear: [GINGER, CHAR], tail: CHAR,
  }),
  points: dark => ({
    head: [[dark, (x, y, z) => near(x, y, z, [0, -.22, 1], .5) * .85]], body: null, side: null,
    limb: [[dark, (x, y) => 1 - S(y, -.3, .5)]], ear: [dark, dark], tail: dark,
  }),
}
const hex = c => new THREE.Color(c).getHex(THREE.SRGBColorSpace)
const made = new Map()
function wrap(key, main, layers) {
  if (!made.has(key)) {
    const W = 512, H = 256, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), cx = cv.getContext('2d'), im = cx.createImageData(W, H)
    const rgb = c => { const h = hex(c); return [h >> 16, h >> 8 & 255, h & 255] }, base = rgb(main), L = layers.map(([c, f]) => [rgb(c), f])
    for (let j = 0, k = 0; j < H; j++) {
      const th = (j + .5) / H * Math.PI, y = Math.cos(th), r = Math.sin(th)
      for (let i = 0; i < W; i++, k += 4) {
        const ph = (i + .5) / W * Math.PI * 2, x = -Math.cos(ph) * r, z = Math.sin(ph) * r; let [R, G, B] = base
        for (const [c, f] of L) { const a = f(x, y, z); if (a > 0) { R += (c[0] - R) * a; G += (c[1] - G) * a; B += (c[2] - B) * a } }
        im.data[k] = R; im.data[k + 1] = G; im.data[k + 2] = B; im.data[k + 3] = 255
      }
    }
    cx.putImageData(im, 0, 0)
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
    made.set(key, new THREE.MeshToonMaterial({ map, gradientMap: ramp }))
  }
  return made.get(key)
}
/** Colours or painted materials for each part of an animal. */
export function coat(color, main, pattern) {
  const night = color === 'night', dark = '#' + new THREE.Color(main).lerp(new THREE.Color(night ? '#17131f' : '#4a2c26'), night ? .5 : .42).getHexString()
  const P = PATTERNS[pattern]?.(dark), part = k => P?.[k] ? wrap([color, pattern, k].join(), main, P[k]) : main
  return { head: part('head'), body: part('body'), side: part('side'), limb: part('limb'), ears: P?.ear || [main, main], tail: P?.tail || main, white: pattern === 'tuxedo', plain: !P }
}
