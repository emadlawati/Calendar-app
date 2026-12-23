// Draws the tiles, planks and stones in catalog.js, for the rooms and for the
// little pictures you choose from.
import * as THREE from 'three'
import { G, mat, ramp, rng } from './kit.js'
import { FINISH } from './catalog.js'

const TAU = Math.PI * 2
const shade = (c, k) => { const q = new THREE.Color(c); return '#' + (k < 0 ? q.lerp(new THREE.Color('#4a3540'), -k) : q.lerp(new THREE.Color('#ffffff'), k)).getHexString() }
// Each returns [pixels wide, pixels high, metres wide, metres high] and a drawing that repeats without a seam.
const PATTERN = {
  planks: ([a, b]) => [[256, 256, 1.5, 1.5], (c, w, h, R) => { for (let i = 0; i < 6; i++) { const x = i * w / 6, cut = (i * 101) % 256; for (const y of [cut - 256, cut]) { c.fillStyle = shade(a, (R() - .5) * .16); c.fillRect(x, y, w / 6, 256); c.fillStyle = b; c.fillRect(x, y, w / 6, 2.5) } c.fillStyle = b; c.fillRect(x, 0, 2.5, h) } }],
  herring: ([a, b]) => [[252, 252, 1.15, 1.15], (c, w, h, R) => { const u = w / 6; c.lineWidth = 2.5; c.strokeStyle = b; for (let y = -6; y < 6; y++) for (let n = -2; n < 3; n++) { const t = shade(a, ((y * 7 + 42) % 5 - 2) * .045), v = shade(a, ((y * 3 + 42) % 5 - 2) * .045 - .05); for (const d of [0, 6]) { c.fillStyle = t; c.fillRect((y + n * 6) * u, (y + d) * u, u * 3, u); c.strokeRect((y + n * 6) * u, (y + d) * u, u * 3, u); c.fillStyle = v; c.fillRect((y + 5 + n * 6) * u, (y + d) * u, u, u * 3); c.strokeRect((y + 5 + n * 6) * u, (y + d) * u, u, u * 3) } } }, true],
  terrazzo: ([a, ...chips]) => [[256, 256, 1.3, 1.3], (c, w, h, R) => { for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, r = 3 + R() * 8, n = 5, t = R() * 6; c.fillStyle = chips[i % chips.length]; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { c.beginPath(); for (let k = 0; k < n; k++) c.lineTo(x + dx + Math.cos(t + k / n * TAU) * r * (.7 + (k * i % 3) * .2), y + dy + Math.sin(t + k / n * TAU) * r); c.fill() } } }],
  marble: ([a, b]) => [[256, 256, 1.2, 1.2], (c, w, h, R) => { c.strokeStyle = b; for (let i = 0; i < 5; i++) { c.lineWidth = .8 + R() * 3; c.globalAlpha = .35 + R() * .4; c.beginPath(); let x = R() * w, y = -10; c.moveTo(x, y); while (y < h + 10) { x += (R() - .35) * 46; y += 18 + R() * 24; c.lineTo(x, y) } c.stroke() } c.globalAlpha = .55; c.lineWidth = 2; c.strokeRect(0, 0, w, h); c.globalAlpha = 1 }],
  large: ([a, b]) => [[256, 256, 1.6, 1.6], (c, w, h, R) => { for (let i = 0; i < 4; i++) { c.fillStyle = shade(a, (R() - .5) * .14); c.fillRect(i % 2 * 128, (i >> 1) * 128, 128, 128) } c.strokeStyle = b; c.lineWidth = 3; for (const k of [0, 128, 256]) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, h); c.moveTo(0, k); c.lineTo(w, k); c.stroke() } }],
  check: ([a, b]) => [[256, 256, 1.1, 1.1], (c, w, h) => { c.fillStyle = b; c.fillRect(0, 0, 128, 128); c.fillRect(128, 128, 128, 128); c.strokeStyle = shade(b, .45); c.lineWidth = 1.5; c.strokeRect(0, 0, 128, 128); c.strokeRect(128, 128, 128, 128) }],
  hex: ([a, b]) => [[222, 192, .62, .54], (c, w, h) => { const r = 32, q = w / 4; c.strokeStyle = b; c.lineWidth = 3.5; for (let j = -1; j < 5; j++) for (let i = -1; i < 6; i++) { const x = i * q + (j % 2 ? q / 2 : 0), y = j * r * 1.5; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(x + Math.cos(k * TAU / 6 + TAU / 12) * r, y + Math.sin(k * TAU / 6 + TAU / 12) * r); c.closePath(); c.stroke() } }],
  star: ([a, b, d]) => [[256, 256, .8, .8], (c, w, h) => { const star = (x, y, r, col) => { c.fillStyle = col; for (const t of [0, TAU / 8]) { c.save(); c.translate(x, y); c.rotate(t); c.fillRect(-r, -r, r * 2, r * 2); c.restore() } }; star(128, 128, 66, b); star(128, 128, 44, a); star(128, 128, 26, d); for (const x of [0, 256]) for (const y of [0, 256]) star(x, y, 30, d); c.fillStyle = b; for (const [x, y] of [[128, 0], [0, 128], [256, 128], [128, 256]]) { c.save(); c.translate(x, y); c.rotate(TAU / 8); c.fillRect(-15, -15, 30, 30); c.restore() } c.strokeStyle = shade(a, -.14); c.lineWidth = 2.5; c.strokeRect(0, 0, w, h) }],
  metro: ([a, b]) => [[256, 256, .9, .9], (c, w, h, R) => { for (let j = 0; j < 6; j++) for (let i = -1; i < 2; i++) { const x = i * 128 + (j % 2 ? 64 : 0), y = j * h / 6; c.fillStyle = shade(a, ((j * 5 + (i + 2) % 2 * 3) % 4 - 1.5) * .05); c.fillRect(x, y, 128, h / 6); c.strokeStyle = b; c.lineWidth = 4; c.strokeRect(x, y, 128, h / 6) } }],
  zellige: ([a, b]) => [[256, 256, .8, .8], (c, w, h, R) => { const u = w / 6; for (let i = 0; i < 36; i++) { c.fillStyle = shade(a, (R() - .45) * .5); c.fillRect(i % 6 * u, (i / 6 | 0) * u, u, u); c.strokeStyle = b; c.lineWidth = 3.5; c.strokeRect(i % 6 * u, (i / 6 | 0) * u, u, u) } }],
  sticks: ([a, b]) => [[256, 256, .8, .8], (c, w, h, R) => { const u = w / 12; for (let i = 0; i < 12; i++) for (const y of [0, 128]) { c.fillStyle = shade(a, (R() - .5) * .16); c.fillRect(i * u, y, u, 128); c.strokeStyle = b; c.lineWidth = 3.5; c.strokeRect(i * u, y, u, 128) } }],
  scales: ([a, b]) => [[256, 256, .9, .9], (c, w, h) => { const r = 32; for (let j = 9; j >= -1; j--) for (let i = -1; i < 6; i++) { c.beginPath(); c.arc(i * r * 2 + (j % 2 ? r : 0), j * r, r, 0, TAU); c.fillStyle = shade(a, ((j + 8) % 8 % 3 - 1) * .1); c.fill(); c.strokeStyle = b; c.lineWidth = 4; c.stroke() } }],
}
const sheets = new Map(), mats = new Map()
/** The repeating picture of a finish, or null for plain paint and where nothing can be drawn (tests). */
function sheetOf(id) {
  if (sheets.has(id)) return sheets.get(id)
  const [, kind, ...colors] = FINISH[id]; let out = null
  if (PATTERN[kind] && typeof document !== 'undefined') {
    const [[w, h, mw, mh], draw, turned] = PATTERN[kind](colors), canvas = document.createElement('canvas'), c = canvas.getContext('2d')
    canvas.width = w; canvas.height = h; c.fillStyle = colors[0]; c.fillRect(0, 0, w, h); draw(c, w, h, rng(7919)); out = { canvas, mw, mh, turned }
  }
  sheets.set(id, out); return out
}
const PRIMER = '#e4dcd8'
/** The main colour of a finish; bare plaster when nothing has been chosen. */
export const tint = id => FINISH[id]?.[2] || PRIMER
function material(id) {
  if (!FINISH[id]) return mat(PRIMER)
  const s = sheetOf(id); if (!s) return mat(tint(id))
  if (!mats.has(id)) { const map = new THREE.CanvasTexture(s.canvas); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; mats.set(id, new THREE.MeshToonMaterial({ map, gradientMap: ramp })) }
  return mats.get(id)
}
/** A flat piece of a finish at its real size, facing +z until it is turned. */
export function face(parent, w, h, id, pos, rot = [0, 0, 0]) {
  const g = new THREE.PlaneGeometry(w, h), s = FINISH[id] && sheetOf(id), uv = g.attributes.uv
  if (s) for (let i = 0; i < uv.count; i++) { let x = uv.getX(i) * w, y = uv.getY(i) * h; if (s.turned) [x, y] = [(x - y) * .7071, (x + y) * .7071]; uv.setXY(i, x / s.mw, y / s.mh) }
  const m = new THREE.Mesh(g, material(id)); m.position.set(...pos); m.rotation.set(...rot); m.receiveShadow = true; parent.add(m); return m
}
const swatches = new Map()
export function swatch(id) {
  if (!swatches.has(id)) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), s = sheetOf(id), [, kind, a] = FINISH[id]; c.width = c.height = 132
    x.fillStyle = a; x.fillRect(0, 0, 132, 132)
    if (s) { x.save(); const k = 132 / .95; if (s.turned) { x.translate(66, 66); x.rotate(-TAU / 8); x.translate(-66, -66) } for (let i = -2; i < 4; i++) for (let j = -2; j < 4; j++) x.drawImage(s.canvas, i * s.mw * k, j * s.mh * k, s.mw * k + .5, s.mh * k + .5); x.restore() }
    if (kind === 'metal') { const g = x.createLinearGradient(0, 0, 132, 132); g.addColorStop(0, '#ffffff00'); g.addColorStop(.45, '#ffffffb0'); g.addColorStop(.6, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 132, 132) }
    swatches.set(id, c.toDataURL())
  }
  return swatches.get(id)
}
