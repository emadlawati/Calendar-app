import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
globalThis.location = { search: '?month=1' }
globalThis.document ||= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) } // the hobby room's screen is painted
const { makeWorld } = await import('../src/world.js')
console.time("world"); const W = makeWorld(new THREE.Scene()); W.setStars(99); console.timeEnd("world")
const spots = { start: [.85, .6], shell: [20.5, 9.2], windmill: [-21, .5], lighthouse: [8, -18], beach: [0, 11.5], shellBridge: [14.3, 4.5], pondSide: [-9.2, 3.5], behindHouse: [2.5, -8.4] }
const walk = (from, to) => { const w = { x: from[0], z: from[1], path: W.route(from, to) }; for (let i = 0; i < 2400 && W.advance(w, 1 / 60) !== 'arrived'; i++); return w }
for (const [a, from] of Object.entries(spots)) for (const [b, to] of Object.entries(spots)) if (a !== b)
  test(`${a} to ${b}`, () => { const w = walk(from, to), d = Math.hypot(w.x - to[0], w.z - to[1]); assert.ok(d < 1, `stopped ${d.toFixed(1)} away at ${w.x.toFixed(1)}, ${w.z.toFixed(1)}`) })
test('locked islets cannot be reached', () => { W.setStars(0); const w = walk(spots.start, spots.shell); assert.ok(Math.hypot(w.x, w.z) < 14) })
test('the seats and favourite places can be reached', async () => {
  W.setStars(99); const { YAMI, SPOTS } = await import('../src/family.js'); W.addSpot('memory', YAMI.x, YAMI.z, .72)
  for (const to of [...YAMI.seat, YAMI.small, ...SPOTS.map(s => s.from || [s.x, s.z])]) { const w = walk(spots.start, to), d = Math.hypot(w.x - to[0], w.z - to[1]); assert.ok(d < .15, `${to} stopped ${d.toFixed(2)} away`) }
})

const { installPlaces } = await import('../src/places.js')
const stage = new THREE.Scene(), V = makeWorld(stage); V.setStars(99); V.addSpot('memory', -99, -99, .1); installPlaces(stage, V); const { TOYS } = await import('../src/catalog.js'); V.setPlay({ toys: Object.keys(TOYS) }); V.celebrate({ id: 'national', start: '2026-11-20' }, null)
const stroll = (from, to) => { const w = { x: from[0], z: from[1], path: V.route(from, to) }; for (let i = 0; i < 2400 && V.advance(w, 1 / 60) !== 'arrived'; i++); return Math.hypot(w.x - to[0], w.z - to[1]) }
for (const id of ['isle', ...V.placeIds]) test(`everything can be reached: ${id}`, () => {
  const start = V.go(id), bad = []
  for (const [key, s] of Object.entries(V.seats)) if (s.place === id) for (const [i, to] of [...(s.from || s.at), s.kid].filter(Boolean).entries()) { const d = stroll(start, to); if (d > .3) bad.push(`${key} ${i} by ${d.toFixed(2)}`) }
  for (const [key, s] of Object.entries(V.nooks)) if (s.place === id) { const d = stroll(start, s.from); if (d > .3) bad.push(`${key} by ${d.toFixed(2)}`) }
  for (const h of V.hits) {
    const u = h.userData; if ((u.place || 'isle') !== id || u.kind === 'seat' || (id === 'isle' && !u.to)) continue
    const l = Math.hypot(start[0] - u.x, start[1] - u.z) || 1, g = u.gap || (u.kind === 'tree' ? 1.2 : 1), to = u.to || [u.x + (start[0] - u.x) / l * g, u.z + (start[1] - u.z) / l * g]
    const w = { x: start[0], z: start[1], path: V.route(start, to) }; for (let i = 0; i < 2400 && V.advance(w, 1 / 60) !== 'arrived'; i++);
    if (Math.hypot(w.x - u.x, w.z - u.z) > 4.2 || (u.to && Math.hypot(w.x - to[0], w.z - to[1]) > .6)) bad.push(`${u.kind} at ${u.x},${u.z} ended ${w.x.toFixed(1)},${w.z.toFixed(1)}`)
  }
  V.go('isle'); assert.deepEqual(bad, [])
})
test('the way in is never blocked', () => { for (const id of V.placeIds) { const s = V.go(id); assert.ok(V.free ? V.free(...s) : V.walkable(...s), id) } V.go('isle') })
test('places put away are not on the boat list', async () => { const { PLACES } = await import('../src/places.js'), { PUT_AWAY } = await import('../src/catalog.js'); assert.ok(PLACES.length > 3 && !PLACES.some(p => PUT_AWAY.includes(p.id))) })
test('prayer times over Muscat', async () => { // against published Ja'fari tables
  const { prayerTimes, prayerNow } = await import('../src/prayer.js'), m = s => +s.slice(0, 2) * 60 + +s.slice(3)
  for (const [day, ...t] of [['2026-01-01', '05:37', '06:49', '12:10', '17:47'], ['2026-03-20', '05:04', '06:11', '12:14', '18:31'], ['2026-06-21', '04:04', '05:21', '12:08', '19:12'], ['2026-09-15', '04:46', '05:53', '12:02', '18:24'], ['2026-12-23', '05:33', '06:45', '12:05', '17:41']]) {
    const g = prayerTimes(day); ['fajr', 'sunrise', 'dhuhr', 'maghrib'].forEach((k, i) => assert.ok(Math.abs(g[k] - m(t[i])) <= 2, `${day} ${k}: ${g[k]} for ${m(t[i])}`))
  }
  const at = (s, zone = -240) => { const d = new Date(`2026-12-23T${s}:00+04:00`); d.getTimezoneOffset = () => zone; return prayerNow(d)?.id }
  assert.deepEqual(['05:20', '05:40', '06:40', '07:00', '12:10', '13:10', '17:30', '17:50', '18:40'].map(s => at(s)), [undefined, 'fajr', 'fajr', undefined, 'dhuhr', undefined, undefined, 'maghrib', undefined])
  assert.equal(at('17:50', 0), undefined) // travelling
})
