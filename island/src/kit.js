// Small modelling kit: soft toon materials and shape helpers shared by everything in the scene.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const ramp = new THREE.DataTexture(new Uint8Array([150, 198, 236, 255]), 4, 1, THREE.RedFormat)
ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true
const cache = new Map()
export const mat = (color, o = {}) => {
  const k = color + JSON.stringify(o)
  if (!cache.has(k)) cache.set(k, new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...o }))
  return cache.get(k)
}
export const glow = color => {
  const k = 'glow' + color
  if (!cache.has(k)) cache.set(k, new THREE.MeshBasicMaterial({ color }))
  return cache.get(k)
}
const geos = new Map()
const geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k) }
export const G = {
  ball: () => geo('ball', () => new THREE.SphereGeometry(1, 28, 20)),
  box: (w, h, d, r = .06) => geo(['b', w, h, d, r].join(), () => {
    const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r
    s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI)
    s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2)
    const b = Math.min(r, d / 3)
    return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b * .6, bevelThickness: b, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -d / 2 + b)
  }),
  cyl: (a, b, h, n = 20) => geo(['c', a, b, h, n].join(), () => new THREE.CylinderGeometry(a, b, h, n)),
  cone: (r, h, n = 20) => geo(['k', r, h, n].join(), () => new THREE.ConeGeometry(r, h, n)),
  ring: (r, t, arc = Math.PI * 2) => geo(['t', r, t, arc].join(), () => new THREE.TorusGeometry(r, t, 10, 30, arc)),
  lathe: (pts, n = 26) => geo('l' + pts.join(), () => new THREE.LatheGeometry((pts[0][1] > pts.at(-1)[1] ? [...pts].reverse() : pts).map(p => new THREE.Vector2(p[0], p[1])), n) /* bottom to top, so surfaces face out */),
  shape: (key, draw, d = .06, bevel = .02) => geo('s' + key, () => {
    const s = new THREE.Shape(); draw(s)
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -d / 2)
  }),
  heart: () => G.shape('heart', s => {
    s.moveTo(0, -.9); s.bezierCurveTo(-1.5, .1, -.9, 1.1, 0, .45); s.bezierCurveTo(.9, 1.1, 1.5, .1, 0, -.9)
  }, .3, .12),
  star: () => G.shape('star', s => {
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .5 : 1
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } s.closePath()
  }, .25, .12),
}
export function add(parent, g, color, pos = [0, 0, 0], scale = 1, rot = [0, 0, 0], o) {
  const m = new THREE.Mesh(g, color.isMaterial ? color : mat(color, o))
  m.position.set(...pos); m.rotation.set(...rot)
  Array.isArray(scale) ? m.scale.set(...scale) : m.scale.setScalar(scale)
  m.castShadow = m.receiveShadow = true
  parent.add(m); return m
}
export const group = (parent, pos = [0, 0, 0], ry = 0, s = 1) => {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = ry; g.scale.setScalar(s)
  parent?.add(g); return g
}
// Merge a finished group into one mesh with painted vertices, so phones draw it in one go.
const painted = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide })
export function bake(g) {
  g.updateMatrixWorld(true)
  const inv = g.matrixWorld.clone().invert(), parts = []
  g.traverse(m => {
    if (!m.isMesh) return
    const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') q.deleteAttribute(k)
    q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    if (!q.attributes.color) {
      const n = q.attributes.position.count, a = new Float32Array(n * 3), c = m.material.color
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
      q.setAttribute('color', new THREE.BufferAttribute(a, 3))
    }
    parts.push(q)
  })
  g.clear()
  if (!parts.length) return g
  const m = new THREE.Mesh(mergeGeometries(parts), painted)
  m.castShadow = m.receiveShadow = true; g.add(m); return g
}
export const rng = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
