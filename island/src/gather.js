// Three more places: our table by the grill, the garden with the wish tree, and the hobby room.
// Also what hangs and stands at home: photographs in the frames, ornaments on the shelf.
import * as THREE from 'three'
import { G, add, group, bake, glow, rng, ramp } from './kit.js'
import { tree, palm, flower } from './world.js'
import { printModel, souvenirModel, plantModel, lanternModel, cakeModel } from './things.js'
import { SOUVENIRS, isOpen } from './catalog.js'

const PI = Math.PI, FLAT = [PI / 2, 0, 0]
/** One mesh for everything plain; whatever glows or is glass stays as it is. */
export const solidify = g => { const keep = []; g.traverse(m => { if (m.isMesh && m.material.isMeshBasicMaterial) keep.push(m) }); keep.forEach(m => { m.removeFromParent(); m.castShadow = false }); bake(g); keep.forEach(m => g.add(m)); return g }
const box = (g, w, h, d, c, p, r = .04, rot) => add(g, G.box(w, h, d, r), c, p, 1, rot)
const smoke = (parent, x, y, z, on, o = {}) => { // soft puffs, only while there is something to smell
  const l = [...Array(o.n || 6)].map(() => { const m = add(parent, G.ball(), new THREE.MeshBasicMaterial({ color: o.color || '#ffffff', transparent: true, depthWrite: false }), [x, y, z], .05); m.castShadow = false; return m })
  return t => { const v = on(); l.forEach((m, i) => { m.visible = v; if (!v) return; const k = (t * .24 + i / l.length) % 1; m.position.set(x + Math.sin(k * 6 + i * 2) * (.08 + k * .12) + (o.wide || 0) * (((i * 37) % 10) / 10 - .5), y + k * (o.up || 1.3), z); m.scale.setScalar(.05 + k * .15); m.material.opacity = .38 * (1 - k) }) }
}
const fill = (slot, list) => { slot.traverse(m => { if (m.isMesh && m.geometry.type === 'BufferGeometry') m.geometry.dispose() }); slot.clear(); list.forEach(m => slot.add(m)) }

export function installGather(W, BUILD, { outdoors, pair, bench, room }) {
  /* ---- what is known, kept so a place built later shows it too ---- */
  let X = { prints: [], album: {}, books: [], frames: [], pit: null }, habits = { a: [], b: [] }, wishes = { done: 0, open: 0 }, laid = 'plain', party = null, food = null, cooked = 0
  let table = null, grove = null, den = null, home = null
  const shelfOf = home => X.prints.filter(p => !!p.home === home)

  /* ---- our table ---- */
  const dish = (g, x, z, c, r = .19) => { add(g, G.cyl(r, r * .75, .035, 24), '#fffaf2', [x, .5, z]); if (c) add(g, G.ball(), c, [x, .53, z], [r * .7, .045, r * .7]) }
  const glass = (g, x, z, c = '#d9eef4') => add(g, G.cyl(.05, .04, .13, 14), c, [x, .55, z])
  const candle = (g, x, z, h = .16) => { add(g, G.cyl(.035, .035, h, 12), '#fff6e6', [x, .49 + h / 2, z]); add(g, G.ball(), glow('#ffd35c'), [x, .52 + h, z], [.018, .04, .018]).userData.flame = 1 }
  const dallah = (g, x, z) => { add(g, G.lathe([[.05, .3], [.045, .23], [.09, .15], [.12, .06], [.1, 0]]), '#e9b84a', [x, .48, z]); add(g, G.cone(.065, .13, 14), '#ffd977', [x, .84, z]); add(g, G.cyl(.012, .025, .16, 8), '#e9b84a', [x + .13, .7, z], 1, [0, 0, -.9]) }
  const plates = g => { for (const x of [-.6, .6]) { dish(g, x, -.32); glass(g, x + .27, -.3); box(g, .02, .012, .2, '#c9ced8', [x - .27, .49, -.32], .004) } dish(g, 1.32, -.02, null, .15) }
  const SETTING = {
    plain(g) { add(g, G.cyl(.09, .07, .2, 16), '#8cc9ee', [0, .57, 0]); for (let i = 0; i < 7; i++) { const a = i * 2.4; add(g, G.cyl(.008, .008, .2, 5), '#6fb574', [Math.cos(a) * .05, .74, Math.sin(a) * .05]); add(g, G.ball(), ['#f58bb0', '#ffd05c', '#ffffff'][i % 3], [Math.cos(a) * .09, .85 + (i % 2) * .05, Math.sin(a) * .09], .05) } },
    dinner(g) { plates(g); candle(g, -.12, .06); candle(g, .12, .06, .22); dish(g, -1.05, .18, '#8fd06a', .22); dish(g, -.55, .26, '#f3c98a', .2); dish(g, .6, .26, '#ffeec4', .25); for (let i = 0; i < 5; i++) add(g, G.ball(), '#8a4a30', [.5 + i * .05, .58, .24 + (i % 2) * .05], .035) },
    ramadan(g) { dallah(g, 0, .02); for (let i = 0; i < 3; i++) add(g, G.lathe([[.045, .07], [.03, 0]], 14), '#ffffff', [.24 + i * .13, .48, .1]); dish(g, -.4, .1, '#7a3f22', .22); for (let i = 0; i < 8; i++) add(g, G.ball(), i % 2 ? '#7a3f22' : '#96562e', [-.4 + Math.cos(i * 2.4) * .1, .57, .1 + Math.sin(i * 2.4) * .1], [.045, .028, .028], [0, i, 0]); plates(g); for (const x of [-1.05, .98]) { add(g, G.lathe([[.15, .1], [.12, .03], [.07, 0]]), '#fff3e6', [x, .48, .18]); add(g, G.cyl(.135, .13, .015, 20), '#e8a24f', [x, .57, .18]) } dish(g, .72, .3, null, .19); for (let i = 0; i < 6; i++) add(g, G.cone(.055, .06, 3), '#e3ad5c', [.72 + Math.cos(i * 1.05) * .09, .55, .3 + Math.sin(i * 1.05) * .09], 1, [0, i, 0]) },
    fitr(g) { dallah(g, 0, 0); for (const [x, c] of [[-.45, '#a5481f'], [.42, '#f5d59a'], [-1.05, '#ffd3e2'], [1, '#b7dba0']]) { dish(g, x, .14, c, .22); for (let i = 0; i < 7; i++) add(g, G.ball(), i % 2 ? '#ffffff' : '#ffd05c', [x + Math.cos(i * 2.4) * .1, .575, .14 + Math.sin(i * 2.4) * .1], .02) } for (const x of [-.7, .7]) add(g, G.lathe([[.045, .07], [.03, 0]], 14), '#ffffff', [x, .48, -.28]); add(g, G.lathe([[.2, .13], [.15, .04], [.09, 0]]), '#dcb58a', [.1, .48, .36]); for (let i = 0; i < 7; i++) add(g, G.ball(), ['#ff9d5c', '#e2574c', '#9ad28c'][i % 3], [.1 + Math.cos(i * 2.4) * .1, .62 + (i > 4 ? .06 : 0), .36 + Math.sin(i * 2.4) * .1], .06) },
    adha(g) { SETTING.fitr(g); dish(g, -.2, -.3, '#ffeec4', .34); add(g, G.ball(), '#8a4a2b', [-.2, .61, -.3], [.18, .08, .13]); add(g, G.cyl(.02, .02, .22, 8), '#fff3e2', [.02, .63, -.3], 1, [0, 0, -1.1]) },
    mawlid(g) { dallah(g, 0, 0); dish(g, -.5, .1, '#a5481f', .22); dish(g, .5, .1, '#7a3f22', .2); candle(g, -.95, .05); candle(g, .95, .05); for (const x of [-.75, .75]) add(g, G.lathe([[.045, .07], [.03, 0]], 14), '#ffffff', [x, .48, -.26]) },
    national(g) { dallah(g, 0, 0); dish(g, -.5, .1, '#a5481f', .22); for (const [i, c] of ['#ffffff', '#d8323c', '#2f9a55'].entries()) { add(g, G.cyl(.07, .05, .09, 16), c, [.42 + i * .2, .53, .14]); add(g, G.ball(), '#fff6ee', [.42 + i * .2, .6, .14], [.075, .05, .075]) } },
    birthday(g) { const c = cakeModel(party?.cake, party?.palette); c.position.set(0, .48, 0); g.add(c); c.updateMatrix(); for (const x of [-1, 1]) { dish(g, x * .95, -.1, null, .17); glass(g, x * .72, -.26, party?.palette?.[1]) } if (party?.gift) { const p = group(g, [1.25, .48, .2], .4); box(p, .36, .28, .36, party.palette[0], [0, .14, 0], .03); box(p, .08, .29, .37, party.palette[2], [0, .14, 0], .01); box(p, .37, .29, .08, party.palette[2], [0, .14, 0], .01); for (const s of [-1, 1]) add(p, G.ball(), party.palette[2], [s * .08, .33, 0], [.09, .05, .05], [0, 0, s * .5]) } },
    anniversary(g) { plates(g); for (const [x, h] of [[-.3, .2], [0, .28], [.3, .2]]) candle(g, x, .05, h); for (let i = 0; i < 16; i++) add(g, G.ball(), i % 2 ? '#e25b8b' : '#ffa9c4', [Math.sin(i * 2.4) * 1.2, .485, Math.cos(i * 1.7) * .4], [.035, .008, .024], [0, i, 0]); add(g, G.heart(), '#ee5d7c', [0, .56, .34], .07, [-.5, 0, 0]) },
  }
  // Everything on it is merged except flames, which flicker
  const layTable = () => { if (!table) return; const g = new THREE.Group(); (SETTING[laid] || SETTING.plain)(g); g.updateMatrixWorld(true); const flames = []; g.traverse(m => { if (m.isMesh && m.userData.flame) flames.push(m) })
    for (const f of flames) { const p = f.getWorldPosition(new THREE.Vector3()); f.removeFromParent(); f.position.copy(p) } bake(g); flames.forEach(f => { f.castShadow = false; g.add(f) }); fill(table.top, [g]); table.flames = flames }
  const RAW = '#c9735a', DONE = '#8a4527'
  const layFood = () => { if (!table) return; const g = new THREE.Group(), n = food ? { mashakeek: 6, steak: 2, burger: 2 }[food] || 2 : 0
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (food === 'mashakeek' ? .22 : .5); if (food === 'mashakeek') { add(g, G.cyl(.012, .012, .95, 6), '#d8b27c', [x, 0, .1], 1, FLAT); for (let k = 0; k < 6; k++) add(g, G.ball(), table.meat, [x, .01, -.2 + k * .09], .05) } else add(g, food === 'steak' ? G.ball() : G.cyl(.17, .17, .07, 22), table.meat, [x, .03, 0], food === 'steak' ? [.23, .06, .16] : 1) }
    fill(table.fire, [g]) }
  BUILD.table = () => {
    const P = outdoors('table', ['#f3e4c3', '#efdeb8', '#dfe0a8', '#c0dd9c', '#a9d08f', '#97c380'], { ph: 4.1 }), s = group(P.g), R = rng(17)
    for (let i = 0; i < 7; i++) add(s, G.cyl(.46, .5, .06, 12), i % 2 ? '#f7ecd8' : '#eadcc0', [Math.sin(i * 1.1) * .25, .01, 8.6 - i * 1], [1, 1, .8], [0, i, 0])
    // A rug, a low table and cushions
    box(s, 5.6, .05, 3.9, '#b8465a', [0, .02, -.5], .05); box(s, 5.2, .055, 3.5, '#f3e2c8', [0, .025, -.5], .05); for (let i = 0; i < 13; i++) for (const z of [-2.1, 1.1]) add(s, G.box(.2, .06, .2, .01), i % 2 ? '#b8465a' : '#3f7f86', [-2.4 + i * .4, .026, z], 1, [0, PI / 4, 0])
    box(s, 3.3, .09, 1.15, '#a9774f', [0, .43, -.5], .05); for (const x of [-1.45, 1.45]) for (const z of [-.95, -.05]) box(s, .13, .4, .13, '#8f6243', [x, .22, z], .03); box(s, .95, .02, 1.17, '#fff6ea', [0, .475, -.5], .01)
    for (const [x, c] of [[-.62, '#e98aa8'], [.62, '#7fb3c9']]) { box(s, .92, .16, .72, c, [x, .12, -1.72], .08); box(s, .92, .5, .16, c, [x, .4, -2.1], .08, [-.18, 0, 0]) } box(s, .6, .15, .6, '#ffd98a', [2.4, .11, -.45], .07)
    P.block(-1.4, -.5, 1.4, -.5, .5); P.block(-1, -1.95, 1, -1.95, .42); table = { top: group(P.g, [0, 0, -.5]), fire: group(P.g, [-4.7, 1.06, -3.6], .5), flames: [], meat: new THREE.MeshToonMaterial({ color: RAW, gradientMap: ramp }) }
    P.seat('dinner', { at: [[-.62, -1.62], [.62, -1.62]], face: [.08, -.08], y: .16, from: [[-1.9, -1.75], [1.9, -1.75]], view: { x: 0, z: -.6 }, kid: [2.4, -.45], kidFace: -PI / 2, lap: [0, .33, -1.55, 0] }, 0, .8, -1.9, 1.05); P.hit('feast', 0, .6, -.35, .75, { to: [0, .75] })
    // The grill: a long brazier on legs, coals inside
    const g = group(s, [-4.7, 0, -3.6], .5); box(g, 1.9, .3, .72, '#5f6570', [0, .82, 0], .05); box(g, 1.98, .06, .8, '#7b818d', [0, .98, 0], .02); for (const x of [-.8, .8]) for (const z of [-.25, .25]) add(g, G.cyl(.04, .04, .75, 8), '#4d525c', [x, .36, z]); for (let i = 0; i < 9; i++) box(g, .03, .03, .76, '#aeb4bf', [-.8 + i * .2, 1.01, 0], .008); box(g, .9, .06, .6, '#c99a72', [1.55, .88, 0], .03); add(g, G.cyl(.035, .035, .8, 8), '#a67c5d', [1.8, .45, 0]); dish(g, 1.55, 0); add(g, G.cyl(.09, .09, .16, 16), '#ee5d7c', [1.32, 1, .14])
    const coal = glow('#ff7a3c').clone(), bed = add(P.g, G.box(1.7, .05, .56, .02), coal, [-4.7, .95, -3.6], 1, [0, .5, 0]); bed.castShadow = false; P.anim.push(t => coal.color.set('#e2582c').lerp(new THREE.Color('#ffb35c'), .5 + .3 * Math.sin(t * 3) + .2 * Math.sin(t * 7.3)))
    P.block(-5.4, -3.2, -3.4, -4.2, .55); P.hit('grill', -4.5, 1, -3.6, 1.3, { to: [-4.15, -2.35] }); P.anim.push(smoke(P.g, -4.7, 1.2, -3.6, () => !!food || W.at === 'table' && cooked > performance.now(), { n: 9, wide: 1.2 }))
    P.anim.push(() => { if (food) table.meat.color.set(RAW).lerp(new THREE.Color(DONE), Math.min(1, (performance.now() - table.since) / 4000)); table.flames.forEach((f, i) => { const k = 1 + Math.sin(performance.now() / 90 + i * 2) * .14; f.scale.y = (f.userData.h ??= f.scale.y) * k }) })
    // The shuwa pit: a ring of stones, sand and palm leaves over it
    const q = group(s, [4.9, 0, -3.5]); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; add(q, G.ball(), ['#cbb196', '#b99c80', '#dcc6ac'][i % 3], [Math.cos(a) * 1.05, .08, Math.sin(a) * .9], [.25, .2, .2], [0, i, 0]) } add(q, G.ball(), '#e4cda4', [0, .02, 0], [.98, .2, .82]); for (let i = 0; i < 7; i++) add(q, G.ball(), i % 2 ? '#8ab37a' : '#9ec48a', [Math.cos(i * 2.1) * .2, .2, Math.sin(i * 2.1) * .16], [.62, .022, .13], [0, i * .9, 0]); box(q, .08, 1.15, .08, '#a67c5d', [1.35, .56, -.75], .02); box(q, .5, .3, .04, '#cbd0d8', [1.35, .06, -.75], .02); P.solid(4.9, -3.5, 1.15); P.solid(6.25, -4.25, .2); P.hit('pit', 4.9, .4, -3.5, 1.15, { to: [3.5, -2.3] }); P.anim.push(smoke(P.g, 4.9, .3, -3.5, () => !!X.pit, { n: 7, up: 1.8, color: '#f4efe8' }))
    // A fire with a log bench
    const f = group(s, [4.5, 0, 3]); for (let i = 0; i < 9; i++) add(f, G.ball(), i % 2 ? '#b9aebc' : '#a89dac', [Math.cos(i * .7) * .5, .07, Math.sin(i * .7) * .5], [.15, .12, .13]); for (let i = 0; i < 4; i++) add(f, G.cyl(.06, .07, .75, 8), '#8f6243', [0, .16, 0], 1, [1.25, i * .8, 0]); P.solid(4.5, 3, .6)
    const fires = [['#ff8a3c', .24, .5], ['#ffc04c', .16, .38], ['#fff0a8', .09, .24]].map(([c, r, h]) => { const m = add(P.g, G.cone(r, h * 1.6, 10), glow(c), [4.5, .2 + h * .7, 3]); m.castShadow = false; return m }); P.anim.push(t => fires.forEach((m, i) => { m.scale.set(1 + Math.sin(t * 6 + i) * .1, 1 + Math.sin(t * 8.5 + i * 2) * .18, 1); m.rotation.y = t * (1 + i) })); P.anim.push(smoke(P.g, 4.5, 1, 3, () => true, { n: 4 }))
    add(s, G.cyl(.24, .26, 2.1, 14), '#a9774f', [4.5, .26, 1.3], 1, [0, 0, PI / 2]); for (const x of [3.45, 5.55]) add(s, G.cyl(.2, .2, .03, 14), '#e3c39c', [x, .26, 1.3], 1, [0, 0, PI / 2]); P.block(3.8, 1.3, 5.2, 1.3, .3); P.seat('fire', { at: [[4.05, 1.32], [4.95, 1.32]], face: [.15, -.15], y: .28, from: [[3.05, 1.7], [5.95, 1.8]], view: { x: 4.5, z: 2 }, kid: [3.4, 3], kidFace: 1.4, lap: [4.5, .45, 1.34, 0] }, 4.5, .6, 1.2, 1)
    // Posts for lights, palms, flowers
    for (const [x, z] of POSTS) { add(s, G.cyl(.05, .07, 2.9, 8), '#c99a72', [x, 1.45, z]); add(s, G.ball(), '#ffd98a', [x, 2.93, z], .08); P.solid(x, z, .15) }
    for (const [x, z, k, a] of [[-7.6, -4.4, 1.15, .6], [-1.6, -7.7, 1.05, 2], [2.4, -7.2, 1.2, 1], [7.8, -1.2, 1, 3], [-7.7, 2.6, 1.05, .2], [6.9, 5.4, .95, 2.4]]) { palm(s, x, z, k, a); P.solid(x, z, .32) } tree(s, -5.4, 5.6, 0, 1, R); P.solid(-5.4, 5.6, .5); P.hit('tree', -5.4, 2.1, 5.6, 1.1, { color: '#ffb7d0', h: 2.4 })
    for (let i = 0; i < 30; i++) { const x = R() * 17 - 8.5, z = R() * 14 - 6; if (Math.hypot(x, z) < 8.7 && Math.hypot(x, z + .5) > 4 && Math.abs(x) > 1 && Math.hypot(x - 4.5, z - 2.2) > 1.8) flower(s, x, z, ['#ffffff', '#ffc5da', '#fff0a8'][i % 3], .7) }
    bake(s); layTable(); layFood(); return P
  }
  const POSTS = [[-3.3, -2.9], [3, -2.9], [-3.3, 1.9], [2.6, 2]]
  W.posts = POSTS

  /* ---- the garden ---- */
  const BEDS = { a: [-3.45, .5], b: [3.45, .5] }, spot = (side, i) => [BEDS[side][0] - 1.36 + i * .68, BEDS[side][1] + (i % 2 ? .16 : -.16)]
  const plantBeds = () => { if (!grove) return; for (const side of ['a', 'b']) { const sign = habits[side].join(); if (grove.sign[side] === sign) continue; grove.sign[side] = sign; fill(grove[side], habits[side].map((stage, i) => { const g = plantModel(i, stage), [x, z] = spot(side, i); g.position.set(x, .24, z); g.scale.setScalar(stage < 2 ? 1.7 : 1.1); g.updateMatrixWorld(true); return bake(g) })) } }
  const hangWishes = () => {
    if (!grove) return; const sign = `${wishes.done}|${wishes.open}`; if (grove.sign.w === sign) return; grove.sign.w = sign
    const r = new THREE.Group(), l = new THREE.Group(), at = (i, k = 0) => { const a = i * 2.4 + k, d = 1 + (i % 4) * .42; return [Math.sin(a) * d, 1.95 + (i % 3) * .22 - d * .06, -3.6 + Math.cos(a) * d + .25] }
    for (let i = 0; i < Math.min(24, wishes.open); i++) { const [x, y, z] = at(i, 1.1); box(r, .06, .42, .014, ['#f58bb0', '#8cc9ee', '#ffd05c', '#c4a3ec', '#8fd8c0'][i % 5], [x, y - .1, z], .006, [0, i, .06]); add(r, G.ball(), '#ffffff', [x, y + .12, z], .035) }
    for (let i = 0; i < Math.min(36, wishes.done); i++) { const [x, y, z] = at(i); add(l, G.cyl(.006, .006, .3, 4), '#a67c5d', [x, y + .22, z]); add(l, G.heart(), glow(['#ffe08f', '#ffc4d6', '#fff0c4'][i % 3]), [x, y, z], .1, [0, i, 0]) }
    grove.hearts = []; l.traverse(m => { if (m.isMesh && m.material.isMeshBasicMaterial) grove.hearts.push(m) }); bake(r); fill(grove.tree, [r, solidify(l)])
  }
  BUILD.grove = () => {
    const P = outdoors('grove', ['#d3ecab', '#c8e6a4', '#b9dd9b', '#a9d391', '#98c983', '#89bc77'], { ph: .9 }), s = group(P.g), R = rng(29)
    for (let i = 0; i < 9; i++) add(s, G.cyl(.46, .5, .06, 12), i % 2 ? '#fff1e2' : '#ffe6d4', [Math.sin(i * .9) * .2, .01, 8.4 - i * 1.05], [1, 1, .8], [0, i, 0])
    // The wish tree
    for (let i = 0; i < 6; i++) add(s, G.cyl(.36 - i * .035, .42 - i * .035, .55, 12), i % 2 ? '#a9785a' : '#b58468', [Math.sin(i * .8) * .07, .25 + i * .45, -3.6]); for (const [a, l] of [[.7, 1.5], [-.8, 1.4], [2.4, 1.2], [3.9, 1.3]]) add(s, G.cyl(.07, .14, l, 8), '#b58468', [Math.sin(a) * l * .4, 2.5, -3.6 + Math.cos(a) * l * .4], 1, [Math.cos(a) * .95, 0, -Math.sin(a) * .95])
    for (const [x, y, z, r, c] of [[0, 3.9, 0, 1.35, '#ffd3e2'], [1.35, 3.35, .2, 1, '#ffc0d6'], [-1.35, 3.4, .1, 1.05, '#fbd0e4'], [.5, 3.3, -1.1, 1, '#ffb7d0'], [-.6, 3.3, -1, .95, '#ffc8dc'], [.2, 3.25, 1, .85, '#ffdce8'], [.1, 4.75, -.1, .9, '#ffe3ee'], [-1.9, 2.95, .1, .62, '#ffc0d6'], [1.95, 2.95, .1, .6, '#fbd0e4']]) add(s, G.ball(), c, [x, y, z - 3.6], [r, r * .82, r]); for (let i = 0; i < 34; i++) { const a = i * 2.4, k = 1.1 + (i % 5) * .22; add(s, G.ball(), i % 2 ? '#ffffff' : '#fff0f5', [Math.sin(a) * k, 3.25 + (i % 6) * .27, -3.6 + Math.cos(a) * k * .95 + .1], .06) }
    P.solid(0, -3.6, .6); P.hit('wish', 0, 2.2, -3.2, 1.7, { to: [0, -1.9] })
    grove = { tree: group(P.g), a: group(P.g), b: group(P.g), sign: {}, hearts: [] }; P.anim.push(t => grove.hearts.forEach((m, i) => { m.rotation.y = Math.sin(t * .6 + i) * .7; m.scale.setScalar(.1 * (1 + Math.sin(t * 1.4 + i * 1.7) * .06)) }))
    // Two beds, one each, and a sign with a paw
    for (const [side, c] of [['a', '#8cc9ee'], ['b', '#f58bb0']]) { const [x, z] = BEDS[side]; box(s, 3.7, .3, 1.35, '#b98a6c', [x, .1, z], .08); box(s, 3.5, .28, 1.15, '#8f6650', [x, .135, z], .06); for (let i = 0; i < 6; i++) add(s, G.ball(), i % 2 ? '#a87a5c' : '#7f5a46', [x - 1.5 + i * .6, .27, z + .3 * Math.sin(i * 3)], [.14, .03, .1]); add(s, G.cyl(.03, .035, .75, 8), '#c99a72', [x + (side === 'a' ? 1.5 : -1.5), .36, z + .8]); add(s, G.heart(), c, [x + (side === 'a' ? 1.5 : -1.5), .8, z + .8], .17); P.block(x - 1.4, z, x + 1.4, z, .62); P.hit('plants', x, .7, z, 1.5, { side, to: [x, z + 1.7] }) }
    // Somewhere to sit, a little stream of flowers, a watering can
    bench(s, -2.9, 4.7, .5, '#c99a72'); P.solid(-2.9, 4.7, .55); P.seat('grovebench', pair(-2.9, 4.7, .5), -2.9, .6, 4.7, .9); const c = group(s, [2.5, 0, 2.7], .6); add(c, G.cyl(.17, .2, .32, 20), '#8fd8c0', [0, .17, 0]); add(c, G.cyl(.02, .04, .36, 8), '#8fd8c0', [.27, .26, 0], 1, [0, 0, -.9]); add(c, G.cyl(.06, .04, .04, 14), '#6fc0a8', [.42, .38, 0], 1, [0, 0, -.9]); add(c, G.ring(.13, .02, PI), '#6fc0a8', [-.12, .3, 0], 1, [0, 0, .6]); P.solid(2.5, 2.7, .25)
    for (const [x, z, k, z2] of [[-7.4, -3.4, 1, 1.1], [7.3, -3.6, 2, 1.1], [-3.7, -7.2, 0, 1.15], [3.9, -7.3, 1, 1.15], [7, 5, 0, .9], [-7.2, 5.2, 2, .9]]) { tree(s, x, z, k, z2, R); P.solid(x, z, .55); P.hit('tree', x, 2.2, z, 1.15, { color: ['#ffb7d0', '#d9bff6', '#a9e0b8'][k], h: 2.5 }) }
    for (let i = 0; i < 90; i++) { const a = R() * 6.283, d = 2 + R() * 6.6, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < .8 && z > -3 || Math.abs(Math.abs(x) - 3.45) < 2.1 && Math.abs(z - .5) < 1.1 || Math.hypot(x + 2.9, z - 4.7) < 1.3) continue; i % 3 ? flower(s, x, z, ['#ffffff', '#ffc5da', '#d8c5fb', '#fff0a8', '#bfe3fb'][i % 5], .6 + R() * .3) : add(s, G.cone(.045, .24, 5), '#86cb88', [x, .1, z]) }
    const sparks = [...Array(16)].map(() => { const m = add(P.g, G.ball(), new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true }), [0, 0, 0], .03); m.castShadow = false; return m }); P.anim.push(t => sparks.forEach((m, i) => { const a = t * .1 + i * .7; m.visible = W.night > .35; m.material.opacity = .35 + .6 * Math.abs(Math.sin(t * .8 + i * 1.7)); m.position.set(Math.cos(a * 1.3 + i) * (2 + i % 5), .6 + (i % 4) * .4, Math.sin(a + i) * (2 + i % 4)) }))
    bake(s); plantBeds(); hangWishes(); return P
  }

  /* ---- the hobby room ---- */
  const stand = (models, x0, step, y, z) => models.map((m, i) => { m.position.set(x0 + i * step, y, z); m.rotation.y = (i % 3 - 1) * .25; m.updateMatrixWorld(true); return m.children.some(q => q.userData.clear) ? m : bake(m) })
  const fillDen = () => {
    if (!den) return; const all = [...Object.keys(SOUVENIRS).filter(k => X.album[k]).map(k => souvenirModel(k)), ...shelfOf(false).map(p => printModel(p.design, p.color))]
    fill(den.shelf, [...stand(all.slice(0, 8), 1.3, .36, 1.62, -3.28), ...stand(all.slice(8, 16), 1.3, .36, 2.22, -3.28), ...stand(all.slice(16, 22), 1.5, .42, 2.8, -3.28)])
    const g = new THREE.Group(), R = rng(8), n = Math.min(66, X.books.length); for (let i = 0, x = -.86, row = 0; i < n; i++) { const w = .055 + R() * .035, h = .27 + R() * .12; if (x + w > .88) { x = -.86; if (++row > 2) break } add(g, G.box(w, h, .22, .01), ['#ee7f92', '#7fa9d8', '#8fc4a0', '#f0c066', '#b79adb', '#e59a6c'][Math.floor(R() * 6)], [x + w / 2, .66 + row * .54 + h / 2, .03]); x += w + .008 } fill(den.books, [bake(g)])
  }
  BUILD.den = () => {
    const P = room('den', 9.4, 7, 3.3, { wall: '#d9d3ee', floor: '#d3ae86', trim: '#fffaf2', mat: '#8cc9ee', sky: '#d9d3ee' }), s = group(P.g); P.room = { hemi: ['#fff1dc', 1.65], sun: ['#ffe6c4', 1.5] }
    // Reading: books they have really read, a soft seat under the window
    const sky = P.lit('#bfe6fb', '#39407f'), B = group(s, [-3.1, 0, -3.25]); box(B, 2, 2.35, .1, '#b98a62', [0, 1.18, -.12], .03); for (const x of [-1, 1]) box(B, .08, 2.4, .4, '#c99a72', [x, 1.2, .04], .02); for (let y = 0; y < 5; y++) box(B, 2, .07, .4, '#c99a72', [0, .08 + y * .54, .04], .02); for (let i = 0; i < 5; i++) box(B, .3, .3, .28, ['#ffe1ea', '#dff1fb', '#e8dcfb'][i % 3], [-.72 + i * .36, .3, .05], .05)
    P.block(-4, -3.2, -2.3, -3.2, .5); P.hit('bookshelf', -3.1, 1.3, -3, 1, { to: [-3.1, -2] })
    add(P.g, G.box(1.8, 1.15, .04, .1), sky, [-.55, 2.1, -3.46]).castShadow = false; for (const y of [1.48, 2.7]) box(s, 2, .1, .14, '#fffaf2', [-.55, y, -3.42], .03); for (const x of [-1.48, -.55, .38]) box(s, .08, 1.2, .1, '#fffaf2', [x, 2.1, -3.42], .03)
    box(s, 2.1, .4, .9, '#8fc4a0', [-.55, .28, -2.85], .13); box(s, 2.1, .6, .28, '#8fc4a0', [-.55, .62, -3.18], .12); for (const x of [-1.6, .5]) box(s, .26, .55, .92, '#7fb692', [x, .4, -2.85], .1); for (const x of [-1.2, .15]) box(s, .4, .4, .14, '#fff3d8', [x, .7, -2.98], .09, [-.25, 0, x > 0 ? .1 : -.1]); add(s, G.cyl(.03, .04, 1.5, 8), '#54506e', [.95, .75, -3.1]); add(s, G.cyl(.18, .2, .04, 18), '#54506e', [.95, .03, -3.1]); add(P.g, G.lathe([[.12, .28], [.24, 0]]), glow('#ffe6b0'), [.95, 1.42, -3.1], 1, [0, 0, 0]).castShadow = false
    P.block(-1.4, -2.95, .9, -2.95, .5); P.seat('readnook', { ...pair(-.55, -2.62, 0, .48, .3), item: 'book', from: [[-1.05, -1.8], [-.05, -1.8]], kid: [.7, -1.7], kidFace: 0 }, -.55, .7, -2.8, 1)
    // The 3D printer on its bench, and the shelves above
    box(s, 2.9, .09, .9, '#fff6ea', [2.6, .84, -2.98], .03); for (const x of [1.25, 3.95]) box(s, .09, .82, .8, '#c99a72', [x, .42, -2.98], .03); box(s, .8, .6, .7, '#b7a3dd', [3.45, .42, -2.98], .04); for (const y of [.3, .55]) add(s, G.ball(), '#fff6ea', [3.45, y, -2.6], .035)
    const M = group(s, [2.35, .89, -3]); box(M, .82, .1, .62, '#54506e', [0, .05, 0], .03); for (const x of [-.36, .36]) box(M, .06, .72, .06, '#54506e', [x, .42, -.1], .02); box(M, .8, .07, .08, '#54506e', [0, .78, -.1], .02); box(M, .46, .025, .42, '#dfe5ea', [0, .12, .02], .01); for (const [x, c] of [[-.22, '#f58bb0'], [.22, '#8cc9ee']]) add(M, G.cyl(.13, .13, .07, 20), c, [x, .95, -.1], 1, FLAT); for (const [i, c] of ['#ffd05c', '#8fd8c0', '#ff9a7a'].entries()) { add(s, G.cyl(.13, .13, .08, 20), c, [3.2 + i * .28, .97, -3.1], 1, FLAT) }
    const nozzle = group(P.g, [2.35, 1.5, -2.98]); box(nozzle, .13, .13, .13, '#ff9a7a', [0, 0, 0], .03); add(nozzle, G.cone(.03, .07, 10), '#e9b84a', [0, -.1, 0], 1, [PI, 0, 0]); const growing = group(P.g, [2.35, 1.03, -2.96]); den = { shelf: group(P.g), books: group(P.g, [-3.1, 0, -3.25]), nozzle, growing, until: 0 }
    P.anim.push(t => { const left = den.until - performance.now(), k = left > 0 ? 1 - left / den.time : 0; nozzle.position.set(2.35 + (left > 0 ? Math.sin(t * 9) * .12 : -.2), 1.2 + k * .26 + (left > 0 ? 0 : .2), -2.96 + (left > 0 ? Math.cos(t * 7) * .06 : 0)); growing.visible = left > 0; growing.scale.set(1, Math.max(.02, k), 1) })
    P.block(1.4, -3, 3.9, -3, .5); P.hit('printer', 2.35, 1.2, -2.8, .6, { to: [2.35, -1.95] }); for (const y of [1.56, 2.16, 2.74]) box(s, 3, .06, .34, '#c99a72', [2.6, y, -3.28], .02); P.hit('shelf', 2.6, 2.25, -3.2, .85, { to: [2.8, -1.95] })
    // Two games: a machine in the corner and a big screen, for one team of two
    const paint = document.createElement('canvas'); paint.width = 192; paint.height = 112; const ctx = paint.getContext('2d'), film = new THREE.CanvasTexture(paint); film.colorSpace = THREE.SRGBColorSpace
    box(s, .1, 1.45, 2.4, '#3f3a55', [-4.55, 1.75, .5], .04); box(s, .5, .4, 2.6, '#fff6ea', [-4.3, .2, .5], .05); for (const z of [-.3, .5, 1.3]) add(s, G.ball(), '#b7a3dd', [-4.04, .22, z], .035); const screen = add(P.g, new THREE.PlaneGeometry(2.24, 1.3), new THREE.MeshBasicMaterial({ map: film }), [-4.44, 1.75, .5], 1, [0, PI / 2, 0]); screen.castShadow = false; P.block(-4.3, -.6, -4.3, 1.6, .35); P.hit('arcade', -4.4, 1.7, .5, .95, { to: [-3.5, 1.9] })
    let last = 0; P.anim.push(t => { if (t - last < .08) return; last = t; const on = W.taken('game', 0) || W.taken('game', 1), q = t * (on ? 46 : 14); ctx.fillStyle = '#2f3566'; ctx.fillRect(0, 0, 192, 112); ctx.fillStyle = '#fff3c4'; for (let i = 0; i < 26; i++) ctx.fillRect((i * 53 - q * .2 % 192 + 384) % 192, (i * 29) % 70, 1.6, 1.6); ctx.fillStyle = '#6fbf95'; for (let i = -1; i < 9; i++) { const x = i * 28 - q % 28; ctx.beginPath(); ctx.arc(x + 14, 112, 20, 0, 7); ctx.fill() }
      ctx.fillStyle = '#ffd05c'; for (let i = 0; i < 4; i++) { const x = 192 - (q * 1.2 + i * 55) % 220; ctx.beginPath(); ctx.arc(x, 52 + (i % 2) * 14, 4, 0, 7); ctx.fill() } for (const [i, c] of ['#8cc9ee', '#f58bb0'].entries()) { const x = 62 + i * 30, y = 84 - Math.abs(Math.sin(t * (on ? 5 : 2) + i * .7)) * (on ? 28 : 9); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 9, y - 3); ctx.lineTo(x - 7, y - 14); ctx.lineTo(x - 1, y - 8); ctx.moveTo(x + 9, y - 3); ctx.lineTo(x + 7, y - 14); ctx.lineTo(x + 1, y - 8); ctx.fill(); ctx.fillStyle = '#3b2d4a'; ctx.fillRect(x + 1, y - 3, 2, 3); ctx.fillRect(x + 5, y - 3, 2, 3) } film.needsUpdate = true })
    for (const [z, c] of [[.02, '#ff9a7a'], [.98, '#8cc9ee']]) { add(s, G.ball(), c, [-1.75, .28, z], [.5, .3, .46]); add(s, G.ball(), c, [-1.45, .5, z], [.26, .36, .4]) } P.solid(-1.6, 0, .4); P.solid(-1.6, 1, .4); P.seat('game', { at: [[-1.85, .02], [-1.85, .98]], face: [-PI / 2, -PI / 2], y: .32, mode: 'type', item: 'gamepad', from: [[-2.6, .02], [-2.6, 1]], view: { x: -2.6, z: .5 }, kid: [-2.7, 1.95], kidFace: -PI / 2, lap: [-1.9, .42, .5, -PI / 2] }, -1.7, .6, .5, .8)
    // Gym corner: a mat, a rack, something to walk on
    box(s, 2.1, .05, 1.7, '#9aa6d6', [2.7, .03, .6], .02); const K = group(s, [4.3, 0, -.6], -PI / 2); for (const y of [.35, .75]) { box(K, 1.3, .06, .32, '#54506e', [0, y, 0], .02); for (let i = 0; i < 3; i++) { add(K, G.cyl(.022, .022, .3, 8), '#c9d2db', [-.42 + i * .42, y + .12, 0], 1, FLAT); for (const z of [-.12, .12]) add(K, G.cyl(.09 - i * .012, .09 - i * .012, .07, 16), ['#f58bb0', '#8cc9ee', '#8fd8c0'][i], [-.42 + i * .42, y + .12, z], 1, FLAT) } } for (const x of [-.62, .62]) box(K, .06, .85, .32, '#54506e', [x, .42, 0], .02); P.block(4.2, -1.1, 4.2, -.1, .3)
    P.seat('lift', { at: [[2.25, .6], [3.15, .6]], face: [.1, -.1], y: .04, mode: 'lift', item: 'weights', from: [[2.25, 1.45], [2.95, 1.4]], view: { x: 2.7, z: .7 }, kid: [1.4, 1.2], kidFace: .3, copy: true }, 2.7, .6, .6, .9)
    const T = group(s, [3.75, 0, 2.15], -PI / 2); box(T, .8, .16, 1.5, '#54506e', [0, .1, 0], .05); box(T, .62, .03, 1.3, '#7c7892', [0, .19, 0], .01); for (const x of [-.36, .36]) add(T, G.cyl(.03, .03, 1.05, 8), '#c9d2db', [x, .65, .68]); box(T, .8, .26, .08, '#fff6ea', [0, 1.2, .7], .04, [-.4, 0, 0]); add(T, G.heart(), '#f58bb0', [0, 1.22, .65], .05); P.block(3.3, 2.15, 4.2, 2.15, .4); P.seat('tread', { one: true, bare: true, at: [[3.8, 2.15], [3.8, 2.15]], face: [-PI / 2, -PI / 2], y: .2, mode: 'walk', from: [[2.6, 2.3], [2.6, 2.3]], view: { x: 3, z: 1.6 }, kid: [2.1, 2.6], kidFace: 1.2 }, 3.75, .8, 2.15, .75)
    add(s, G.cyl(1.05, 1.05, .035, 36), '#ffe3ed', [-.1, .02, 1.1]); add(s, G.heart(), '#f9b9cf', [-.1, .045, 1.1], [.5, .5, .02], [-PI / 2, 0, 0]); for (const [x, y, z] of [[4.62, 2.2, -.6], [4.62, 2.2, .5]]) { box(s, .05, .7, .7, '#ffffff', [x, y, z], .02); add(s, z < 0 ? G.star() : G.heart(), z < 0 ? '#ffd05c' : '#f58bb0', [x - .05, y, z], .18, [0, -PI / 2, 0]) }
    bake(s); fillDen(); return P
  }

  /* ---- at home ---- */
  const FRAMED = [[.52, 2.28, .66, .66], [1.36, 2.36, .66, .84], [2.2, 2.28, .66, .66], [3.4, 2.12, 1.3, .9]], loader = new THREE.TextureLoader()
  W.furnish = (P, s) => { // called while home is being built
    home = { shelf: group(P.g), pics: [] }
    FRAMED.forEach(([x, y, w, h], n) => { box(s, w + .12, h + .12, .05, n % 2 ? '#c99a72' : '#ffffff', [x, y, -3.45], .02); const art = group(P.g); add(art, G.box(w, h, .02, .005), ['#f6b6c6', '#a9cbe8', '#f0c98a', '#cfc0ee'][n], [x, y, -3.42]); add(art, n % 2 ? G.star() : G.heart(), '#ffffff', [x, y, -3.4], .14); bake(art)
      const pic = add(P.g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#f4eee8' }), [x, y, -3.4]); pic.castShadow = false; pic.visible = false; home.pics.push({ pic, art, ratio: w / h, src: '' }); P.hit('frame', x, y, -3.35, Math.min(w, h) * .55, { n, to: [[1.6, -1.7], [1.65, -1.65], [1.7, -1.6], [2, -.6]][n] }) })
    if (isOpen('den')) { box(s, 2.3, .06, .3, '#c99a72', [1.36, 1.5, -3.32], .02); for (const x of [.5, 2.2]) box(s, .05, .16, .22, '#b98a62', [x, 1.41, -3.34], .01); const q = P.hit('homeshelf', 1.36, 1.66, -3.25, 1, { to: [1.65, -1.65] }); q.scale.set(1.15, .2, .2); q.updateMatrixWorld(); }
    fillHome(); hangPhotos()
  }
  const fillHome = () => { if (home && isOpen('den')) fill(home.shelf, stand(shelfOf(true).map(p => printModel(p.design, p.color)), .46, .36, 1.53, -3.3)) }
  let photos = []
  const hangPhotos = () => { if (!home) return; const used = X.frames.filter(Boolean), rest = photos.filter(p => !used.includes(p)); home.pics.forEach((f, n) => { const src = X.frames[n] || rest.shift() || ''; if (f.src === src) return; f.src = src; f.pic.visible = false; f.art.visible = true; if (!src) return
    loader.load(src, map => { if (f.src !== src) return map.dispose(); map.colorSpace = THREE.SRGBColorSpace; const r = map.image.width / map.image.height / f.ratio; r > 1 ? (map.repeat.set(1 / r, 1), map.offset.set((1 - 1 / r) / 2, 0)) : (map.repeat.set(1, r), map.offset.set(0, (1 - r) / 2)); f.pic.material.map?.dispose(); f.pic.material.map = map; f.pic.material.needsUpdate = true; f.pic.visible = true; f.art.visible = false }, undefined, () => { /* the drawing stays */ }) }) }

  W.setExtras = x => { const was = JSON.stringify([X.prints, X.album, X.books.length]), now = JSON.stringify([x.prints, x.album, x.books.length]); X = x; if (was !== now) { fillDen(); fillHome() } hangPhotos() }
  W.setPhotos = l => { photos = l; hangPhotos() }
  W.setHabits = h => { habits = h; plantBeds() }
  W.setWishes = w => { wishes = w; hangWishes() }
  W.setTable = (kind, p) => { const key = JSON.stringify([kind, p]); if (table?.key === key || (!table && W.tableKey === key)) return; W.tableKey = key; laid = kind; party = p; if (table) table.key = key; layTable() }
  /** Something on the grill for a while. */
  W.grill = (item, secs) => { food = item; if (table) { table.since = performance.now(); layFood() } setTimeout(() => { if (food === item) { food = null; cooked = performance.now() + 2500; layFood() } }, secs * 1000) }
  W.printing = (design, color, secs) => { if (!den) return; den.time = secs * 1000; den.until = performance.now() + den.time; const m = printModel(design, color); m.updateMatrixWorld(true); fill(den.growing, [bake(m)]) }
  return { lanternModel }
}
