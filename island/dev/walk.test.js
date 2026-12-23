import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
globalThis.location = { search: '?month=1' }
const { makeWorld } = await import('../src/world.js')
console.time("world"); const W = makeWorld(new THREE.Scene()); W.setStars(99); console.timeEnd("world")
const spots = { start: [.85, .6], shell: [20.5, 9.2], windmill: [-21, .5], lighthouse: [8, -18], beach: [0, 11.5], shellBridge: [14.3, 4.5], pondSide: [-9.2, 3.5], behindHouse: [2.5, -8.4] }
const walk = (from, to) => { const w = { x: from[0], z: from[1], path: W.route(from, to) }; for (let i = 0; i < 2400 && W.advance(w, 1 / 60) !== 'arrived'; i++); return w }
for (const [a, from] of Object.entries(spots)) for (const [b, to] of Object.entries(spots)) if (a !== b)
  test(`${a} to ${b}`, () => { const w = walk(from, to), d = Math.hypot(w.x - to[0], w.z - to[1]); assert.ok(d < 1, `stopped ${d.toFixed(1)} away at ${w.x.toFixed(1)}, ${w.z.toFixed(1)}`) })
test('locked islets cannot be reached', () => { W.setStars(0); const w = walk(spots.start, spots.shell); assert.ok(Math.hypot(w.x, w.z) < 14) })
