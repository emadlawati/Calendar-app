// How the island dresses for the family's year. One look at a time, on the
// island and at our table, and gone again a few days later by itself.
import * as THREE from 'three'
import { G, add, group, bake } from './kit.js'
import { flagModel, lanternModel } from './things.js'
import { solidify } from './gather.js'
import { PARTY_COLORS } from './catalog.js'

const LOOK = {
  ramadan: { lights: ['#ffd98a', '#ffc25e'], lanterns: ['#ffc766', '#ff9f5a', '#7fd0c8'], moon: true },
  fitr: { lights: ['#ffd98a', '#ffc4d6', '#bfe6fb'], flags: ['#f58bb0', '#ffd05c', '#8fd8c0', '#c4a3ec'], lanterns: ['#ffc766', '#f58bb0'], moon: true },
  adha: { lights: ['#ffd98a', '#d9f0c4', '#fff0c4'], flags: ['#8fc4a0', '#ffd05c', '#fff6ea', '#e59a6c'], lanterns: ['#ffc766', '#8fd8a8'], moon: true },
  mawlid: { lights: ['#a8e6b4', '#ffffff', '#ffe9a8'], lanterns: ['#a8e6b4', '#fff3d0'] },
  national: { lights: ['#ff5a5f', '#ffffff', '#4fbf78'], flags: ['#d8323c', '#ffffff', '#2f9a55'], poles: true, fireworks: ['#ff5a5f', '#ffffff', '#5fdc8c'] },
  birthday: { lights: ['#ffd98a', '#ffc4d6'], balloons: true, fireworks: ['#ff9dbe', '#ffd98a', '#9adcf5'] },
  anniversary: { lights: ['#ffb0c4', '#ffe0a8'], hearts: true },
}
/** From a to b, sagging in the middle. */
const along = (a, b, n, sag) => [...Array(n)].map((_, i) => { const k = (i + .5) / n; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k] })

export function installFestive(W, built) {
  const BULB = new THREE.SphereGeometry(1, 10, 8), note = add(W.isle, G.star(), '#ffd05c', [2.7, 2.35, -1.5], .15); let blink = 0, noted = false
  const GATE = [[-2, -3.2], [2, -3.2], [-1.75, 9.6], [1.75, 9.6]]
  let now = null, key = '', isle = null, bulbs = [], tied = [], friday = false
  const SPOTS = {
    isle: { strings: [[[-2, 2.75, -3.2], [2, 2.75, -3.2], .5], [[-2, 2.75, -3.2], [-1.3, 2.7, -4.35], .2], [[2, 2.75, -3.2], [1.3, 2.7, -4.35], .2], [[-1.75, 2.75, 9.6], [1.75, 2.75, 9.6], .5]], poles: GATE, stand: [[-1.35, -3.35], [1.35, -3.35], [-1.35, 9.75], [1.35, 9.75]], flags: [[-3.6, .7, .3], [3.6, 1.7, -.2]], moon: [-6, 11, -24] },
    table: { strings: null, poles: [], stand: [[-2.9, -1.9], [2.75, -1.9], [-2.9, 1.3], [2.2, 1.45]], flags: [[-2.4, -4.6, .2], [2.2, -4.6, -.2]], moon: [3, 13, -24] },
  }
  const tableStrings = () => { const P = W.posts.map(([x, z]) => [x, 2.85, z]); return [[P[0], P[1], .55], [P[0], P[2], .45], [P[1], P[3], .45]] }
  const dress = (parent, id) => {
    const L = LOOK[now?.id], S = SPOTS[id], strings = S.strings || tableStrings(), g = group(parent), s = group(g), palette = now?.palette
    if (id === 'table' && !L) for (const [a, b, sag] of strings) for (const p of along(a, b, 9, sag)) bulb(g, p, '#ffe6ae') // its own everyday lights
    if (!L) { light(g); bake(s); return g }
    for (const [x, z] of S.poles) { add(s, G.cyl(.05, .07, 2.8, 8), '#fffaf2', [x, 1.4, z]); add(s, G.ball(), palette?.[0] || L.lights[0], [x, 2.84, z], .09) }
    strings.forEach(([a, b, sag], k) => {
      const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.round(long / .42)), ry = -Math.atan2(b[2] - a[2], b[0] - a[0])
      along(a, b, n, sag).forEach((p, i) => bulb(g, p, L.lights[i % L.lights.length], i))
      const flags = palette && L.balloons ? palette : L.flags; if (flags) along(a, b, n, sag).forEach(([x, y, z], i) => add(s, G.cone(.13, .28, 3), flags[i % flags.length], [x, y - .2, z], [1, 1, .1], [Math.PI, ry, 0]))
      if (L.lanterns && long > 2) along(a, b, Math.round(long / 1.3), sag).forEach(([x, y, z], i) => { const m = lanternModel(L.lanterns[(i + k) % L.lanterns.length]); m.position.set(x, y - .72, z); m.scale.setScalar(.95); solidify(m); g.add(m); tied.push([m, i + k]) })
      if (L.hearts) along(a, b, n, sag).forEach(([x, y, z], i) => i % 2 && add(s, G.heart(), i % 4 === 1 ? '#ee5d7c' : '#ffa9c4', [x, y - .2, z], .1, [0, ry, 0]))
    })
    if (L.lanterns) S.stand.forEach(([x, z], i) => { const m = lanternModel(L.lanterns[i % L.lanterns.length]); m.position.set(x, 0, z); m.scale.setScalar(1.15); g.add(solidify(m)) })
    if (L.poles) for (const [x, z, a] of S.flags) { const f = flagModel(); f.position.set(x, 0, z); f.rotation.y = a; g.add(bake(f)) }
    if (L.balloons) S.stand.forEach(([x, z], k) => { const b = group(g, [x, 0, z]); for (let i = 0; i < 3; i++) { const q = [(i - 1) * .24, 1.55 + (i % 2) * .35, (i % 2) * .1]; add(b, G.ball(), palette[i % 3], q, [.2, .24, .2]); add(b, G.cyl(.006, .006, q[1] - .2, 4), '#ffffff', [q[0] * .5, q[1] / 2, 0], 1, [0, 0, -q[0] / q[1]]) } add(b, G.ball(), palette[1], [0, .1, 0], [.13, .1, .13]); bake(b); tied.push([b, k]) })
    if (L.moon) { const m = add(g, G.ring(1.5, .34, 4), new THREE.MeshBasicMaterial({ color: '#fff0c0', fog: false }), S.moon, 1, [0, 0, 1.1]); m.castShadow = false; const st = add(g, G.star(), m.material, [S.moon[0] + .8, S.moon[1] + .3, S.moon[2]], .42); st.castShadow = false }
    light(g); bake(s); return g
  }
  // Lights on one string are one mesh, so a phone draws them in one go
  let lit = []; const bulb = (_, p, c, i = 0) => lit.push([p, new THREE.Color(c), i]), M = new THREE.Matrix4(), tint = new THREE.Color()
  const light = g => { if (!lit.length) return; const m = new THREE.InstancedMesh(BULB, new THREE.MeshBasicMaterial(), lit.length); lit.forEach(([p, c], i) => { m.setMatrixAt(i, M.makeScale(.065, .065, .065).setPosition(...p)); m.setColorAt(i, c) }); m.frustumCulled = false; m.userData.lit = lit; lit = []; g.add(m); bulbs.push(m) }
  const undress = g => { if (!g) return; g.removeFromParent(); g.traverse(m => { if (m.isMesh && m.geometry.type === 'BufferGeometry') m.geometry.dispose() }) }

  // Fireworks out over the sea, soft and only after dark
  const sky = [...Array(4)].map((_, k) => {
    const N = 90, pos = new Float32Array(N * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: .42, transparent: true, depthWrite: false, fog: false })); p.visible = false; p.frustumCulled = false; W.stage.add(p)
    return { p, pos, N, dirs: [...Array(N)].map((_, i) => { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.4; return [Math.cos(a) * r, y, Math.sin(a) * r] }), off: k * 1.55, n: -1 }
  })
  const always = (t, dt) => {
    if (t - blink > .1 || t < blink) { blink = t; for (const b of bulbs) { b.userData.lit.forEach(([, c, i], n) => b.setColorAt(n, tint.copy(c).multiplyScalar(.82 + .18 * Math.sin(t * 1.3 + i * 1.4)))); b.instanceColor.needsUpdate = true } }
    note.visible = noted; note.position.y = 2.35 + Math.sin(t * 2) * .06; note.rotation.y = t * .8
    tied.forEach(([m, i]) => { m.rotation.z = Math.sin(t * 1.1 + i * 1.7) * .05 })
    const show = LOOK[now?.id]?.fireworks && W.night > .6 && !W.place?.indoor && ['isle', 'table'].includes(W.at)
    for (const f of sky) {
      f.p.visible = !!show; if (!show) continue
      const e = t + f.off, n = Math.floor(e / 6.2), k = (e - n * 6.2) / 2.6; if (n !== f.n) { f.n = n; const h = Math.abs(Math.sin(n * 91.7 + f.off * 13)); f.at = [(h - .5) * 34, 11 + (h * 7.3 % 1) * 6, -26 - (h * 3.1 % 1) * 8]; f.p.material.color.set(LOOK[now.id].fireworks[(n + Math.round(f.off)) % 3]) }
      f.p.material.opacity = k > 1 ? 0 : 1 - k * k; if (k > 1) continue
      const r = 4.6 * (1 - (1 - k) ** 3); f.dirs.forEach((d, i) => f.pos.set([f.at[0] + d[0] * r, f.at[1] + d[1] * r - k * k * 1.6, f.at[2] + d[2] * r], i * 3)); f.p.geometry.attributes.position.needsUpdate = true
    }
  }
  // Fridays: bakhoor by the front door
  const burner = group(W.isle, [-1.15, 0, -3.75]); add(burner, G.cyl(.1, .15, .16, 14), '#c98a4b', [0, .08, 0]); add(burner, G.lathe([[.15, .12], [.13, .04], [.08, 0]], 14), '#ffd05c', [0, .16, 0]); bake(burner); burner.visible = false
  const puffs = [...Array(5)].map(() => { const m = add(W.isle, G.ball(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }), [0, 0, 0], .05); m.castShadow = false; m.visible = false; return m })
  W.anim.push(t => { burner.visible = friday; puffs.forEach((m, i) => { m.visible = friday; if (!friday) return; const k = (t * .2 + i / 5) % 1; m.position.set(-1.15 + Math.sin(k * 6 + i) * .12, .32 + k * 1.3, -3.75); m.scale.setScalar(.04 + k * .13); m.material.opacity = .4 * (1 - k) }) })
  W.anim.push(always)

  const redo = () => { bulbs = []; tied = []; undress(isle); isle = dress(W.isle, 'isle'); const P = built.table; if (P) { undress(P.dressed); P.dressed = dress(P.g, 'table') } }
  W.dressPlace = id => { const P = built.table; if (id !== 'table' || !P || P.dressed) return; P.anim.push(always); P.dressed = dress(P.g, 'table') }
  for (const [x, z] of GATE) W.solid(x, z, .16, 'party')
  /** e: { id, start, who } or null. p: how a birthday was prepared. */
  W.celebrate = (e, p, o = {}) => {
    friday = !!o.friday; noted = !!o.note; W.mood = e?.id === 'anniversary' && o.today === e.start ? 'sunset' : null; W.relight()
    const colors = PARTY_COLORS[p?.colors] || PARTY_COLORS.rose, next = e ? { ...e, palette: e.id === 'birthday' ? colors : null } : null, k = JSON.stringify([next?.id, next?.palette]); if (k === key) return
    key = k; now = next; LOOK[now?.id] ? W.open.add('party') : W.open.delete('party'); redo()
  }
}
