import * as THREE from 'three'
import { G, add, group, bake, rng } from './kit.js'

// Stars come from shared quests. Each milestone adds something to the island for good.
export const ZONES = [
  { id: 'garden', stars: 2, name: 'Flower garden', text: 'Beds of tulips around the cottage', at: [-4.6, -2.6] },
  { id: 'picnic', stars: 5, name: 'Picnic corner', text: 'A blanket, a basket and cake for two', at: [6.2, 2.6] },
  { id: 'pond', stars: 9, name: 'Duck pond', text: 'Three ducks who like being tapped', at: [-6.4, 2.6] },
  { id: 'shell', stars: 14, name: 'Shell islet', text: 'A bridge east to a sandcastle and palms', at: [20.5, 6.5] },
  { id: 'lanterns', stars: 20, name: 'Lantern path', text: 'String lights that glow every evening', at: [0, 4] },
  { id: 'windmill', stars: 28, name: 'Windmill islet', text: 'A bridge west to a turning windmill', at: [-21, -3] },
  { id: 'swing', stars: 38, name: 'Swing for two', text: 'Under the biggest blossom tree', at: [7, -4.6] },
  { id: 'lighthouse', stars: 50, name: 'Lighthouse', text: 'A bridge north, and a beam at night', at: [9.5, -20] },
  { id: 'carousel', stars: 65, name: 'Carousel', text: 'It never stops turning', at: [-6.8, -6.4] },
  { id: 'castle', stars: 82, name: 'Rainbow castle', text: 'A castle in the clouds behind the island', at: [-9, -30] },
]
const LANDS = [
  { id: 'main', c: [0, 0], r: 13.5, ph: 1 }, { id: 'shell', c: [20.5, 6.5], r: 5, ph: 2.2 },
  { id: 'windmill', c: [-21, -3], r: 5.6, ph: .4 }, { id: 'lighthouse', c: [9.5, -20], r: 4.8, ph: 3.1 },
]
const edge = (l, a) => l.r * (1 + .045 * Math.sin(3 * a + l.ph) + .03 * Math.sin(5 * a + l.ph * 2))
export const ratio = (l, x, z) => { const dx = x - l.c[0], dz = z - l.c[1]; return Math.hypot(dx, dz) / edge(l, Math.atan2(dz, dx)) }
const bridges = {}
for (const l of LANDS.slice(1)) {
  const a = Math.atan2(l.c[1], l.c[0]), d = Math.hypot(...l.c), u = [Math.cos(a), Math.sin(a)]
  const s = edge(LANDS[0], a) * .8, e = d - edge(l, a + Math.PI) * .78
  bridges[l.id] = { a: [u[0] * s, u[1] * s], b: [u[0] * e, u[1] * e], angle: a, len: e - s }
}
const onBridge = (b, x, z) => {
  const dx = x - b.a[0], dz = z - b.a[1], c = Math.cos(b.angle), s = Math.sin(b.angle)
  const along = dx * c + dz * s, side = Math.abs(dz * c - dx * s)
  return along > -.6 && along < b.len + .6 && side < .75 ? Math.min(1, Math.max(0, along / b.len)) : -1
}
const BLOSSOM = [['#ffb7d0', '#ffcade', '#f79fbe'], ['#d9bff6', '#e8d6fb', '#c4a3ec'], ['#a9e0b8', '#c3ecc9', '#8fd2a4'], ['#ffd2ae', '#ffe2c7', '#f9bd90']]

export function tree(parent, x, z, kind, s, rand) {
  const g = group(parent, [x, 0, z], rand() * 6, s), [a, b, c] = BLOSSOM[kind]
  add(g, G.cyl(.16, .27, 1.3, 10), '#b58468', [0, .6, 0])
  for (const [px, py, pz, r, col] of [[0, 2.05, 0, 1.05, a], [.65, 1.65, .2, .68, c], [-.62, 1.7, .25, .72, b], [.05, 1.6, -.6, .7, c], [.15, 2.75, .1, .66, b], [.1, 1.6, .65, .6, a]])
    add(g, G.ball(), col, [px, py, pz], [r, r * .9, r])
  for (let i = 0; i < 9; i++) { const t = rand() * 6.28, y = 1.5 + rand() * 1.2; add(g, G.ball(), '#ffffff', [Math.cos(t) * .98, y, Math.sin(t) * .98], .06) }
  return g
}
export const flower = (g, x, z, col, s = 1, y = 0) => {
  add(g, G.cyl(.02, .025, .34, 6), '#79bf7a', [x, y + .16 * s, z], s)
  for (let i = 0; i < 5; i++) add(g, G.ball(), col, [x + Math.cos(i * 1.257) * .085 * s, y + .36 * s, z + Math.sin(i * 1.257) * .085 * s], [.07 * s, .05 * s, .07 * s])
  add(g, G.ball(), '#ffd95e', [x, y + .39 * s, z], .05 * s)
}
const tulip = (g, x, z, col, y = 0) => {
  add(g, G.cyl(.02, .025, .36, 6), '#79bf7a', [x, y + .18, z]); add(g, G.ball(), col, [x, y + .42, z], [.095, .13, .095])
  add(g, G.ball(), '#8fd08b', [x + .07, y + .16, z], [.03, .13, .05], [0, 0, -.45])
}
export const palm = (g, x, z, s, ry) => {
  const p = group(g, [x, 0, z], ry, s)
  for (let i = 0; i < 7; i++) add(p, G.cyl(.13, .17, .42, 9), i % 2 ? '#c99a78' : '#d7ab88', [i * i * .018, .2 + i * .37, 0], 1, [0, 0, -i * .045])
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add(p, G.ball(), i % 2 ? '#8ad0a0' : '#a5deb0', [.7 + Math.cos(a) * .72, 2.6, Math.sin(a) * .72], [.82, .06, .23], [0, -a, -.38]) }
  for (let i = 0; i < 3; i++) add(p, G.ball(), '#b07d5f', [.7 + Math.cos(i * 2) * .17, 2.45, Math.sin(i * 2) * .17], .13)
}
export function landMesh(l, top = []) {
  const bands = [[0, 0, '#b9e8a8'], [.35, 0, '#aee3a2'], [.62, 0, '#a5dd9b'], [.775, 0, '#9ad694'], [.79, -.03, '#8bcb8a'], [.8, -.16, '#83bd80'], [.802, -.17, '#fbe9c4'], [.93, -.25, '#f8e1b4'], [1, -.46, '#f2d6a5'], [1.12, -1, '#e8c795'], [1.2, -1.7, '#dcb783']]
  top.forEach((c, i) => { bands[i][2] = c })
  const N = 96, pos = [], col = [], idx = [], c = new THREE.Color()
  for (const [r, y, hex] of bands) for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, R = edge(l, a) * r
    pos.push(l.c[0] + Math.cos(a) * R, y, l.c[1] + Math.sin(a) * R); c.set(hex); col.push(c.r, c.g, c.b)
  }
  for (let b = 0; b < bands.length - 1; b++) for (let i = 0; i < N; i++) { const p = b * (N + 1) + i, q = p + N + 1; idx.push(p, p + 1, q, q, p + 1, q + 1) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx); g.computeVertexNormals()
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true
  return m
}
function bridge(parent, b) {
  const g = group(parent, [b.a[0], 0, b.a[1]], -b.angle), n = Math.round(b.len / .42), arc = t => Math.sin(t * Math.PI) * .75
  for (let i = 0; i <= n; i++) { const t = i / n; add(g, G.box(.37, .1, 1.6, .04), i % 2 ? '#e7bd98' : '#dcae88', [t * b.len, arc(t) - .02, 0]) }
  for (const s of [-.82, .82]) for (let i = 0; i <= 6; i++) {
    const t = i / 6, y = arc(t)
    add(g, G.cyl(.06, .07, .7, 8), '#fff3e6', [t * b.len, y + .3, s]); add(g, G.ball(), '#ffafc9', [t * b.len, y + .68, s], .1)
    if (i < 6) { const y2 = arc((i + 1) / 6), dx = b.len / 6; add(g, G.cyl(.03, .03, 1, 6), '#fff3e6', [t * b.len + dx / 2, (y + y2) / 2 + .5, s], [1, Math.hypot(dx, y2 - y), 1], [0, 0, Math.atan2(y2 - y, dx) - Math.PI / 2]) }
  }
  return bake(g)
}

export function makeWorld(stage) {
  const scene = group(stage) // everything on the island itself; hidden while somewhere else
  const W = { stage, isle: scene, solids: [], hits: [], anim: [], open: new Set(), night: 0, shells: [], seats: {}, nooks: {} }
  const rand = rng(77)
  const hit = (kind, x, y, z, r, data = {}) => {
    const m = new THREE.Mesh(G.ball(), new THREE.MeshBasicMaterial())
    m.visible = false; m.position.set(x, y, z); m.scale.setScalar(r); m.userData = { kind, x, z, r, ...data }
    scene.add(m); m.updateMatrixWorld(); W.hits.push(m); return m
  }
  const solid = (x, z, r, zone) => W.solids.push({ x, z, r, zone })

  W.hit = hit; W.solid = solid
  // A place that appears once and is always open
  W.addSpot = (kind, x, z, r) => { W.open.add(kind); solid(x, z, r, kind); hit(kind, x, .5, z, r * 1.5, { zone: kind }) }

  // Sky
  const skyU = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, stars: { value: 0 } }
  stage.add(new THREE.Mesh(new THREE.SphereGeometry(95, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform vec3 top,low;uniform float stars;
      float h(vec2 v){return fract(sin(dot(v,vec2(12.9,78.2)))*43758.5);}
      void main(){vec3 c=mix(low,top,smoothstep(-.05,.55,p.y));vec2 g=vec2(atan(p.z,p.x)*24.,p.y*34.);vec2 i=floor(g);
      float s=step(.93,h(i))*smoothstep(.12,.02,length(fract(g)-.5));c+=s*stars*smoothstep(.02,.2,p.y);gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
  })))

  // Sea, with foam that hugs whichever islands are open
  const seaU = {
    t: { value: 0 }, deep: { value: new THREE.Color() }, shallow: { value: new THREE.Color() }, foam: { value: new THREE.Color() }, fog: skyU.low,
    lands: { value: LANDS.map(l => new THREE.Vector4(l.c[0], l.c[1], l.id === 'main' ? l.r : 0, l.ph)) },
  }
  const sea = new THREE.Mesh(new THREE.CircleGeometry(90, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: seaU,
    vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 w;uniform float t;uniform vec3 deep,shallow,foam,fog;uniform vec4 lands[4];
      float n(vec2 p){return sin(p.x*1.3+t*.5)*sin(p.y*1.1-t*.4)+.5*sin(p.x*2.7-t*.6+p.y*1.9);}
      void main(){float d=99.;for(int i=0;i<4;i++){if(lands[i].z<.1)continue;vec2 v=w.xz-lands[i].xy;float a=atan(v.y,v.x);
        float r=lands[i].z*(1.+.045*sin(3.*a+lands[i].w)+.03*sin(5.*a+lands[i].w*2.));d=min(d,length(v)-r);}
        float wob=n(w.xz*.9)*.16;vec3 c=mix(shallow,deep,smoothstep(0.,7.,d+wob));
        float e=d+wob-.12*sin(t*.9);c=mix(c,foam,(1.-smoothstep(.12,.2,abs(e-.12)))*.95);
        c=mix(c,foam,(1.-smoothstep(.05,.1,abs(e-1.05-.18*sin(t*.7))))*.55);
        float r=n(w.xz*1.6+3.);c=mix(c,foam,smoothstep(1.16,1.24,r)*.5*smoothstep(2.,4.,d));
        c=mix(c,fog,smoothstep(38.,80.,length(w.xz)));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }))
  sea.position.y = -.42; stage.add(sea)

  // Light
  const hemi = new THREE.HemisphereLight('#ffffff', '#ffe0ea', 1.6), sun = new THREE.DirectionalLight('#fff3dd', 2)
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .09; sun.shadow.radius = 5
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 })
  stage.add(hemi, sun, sun.target); stage.fog = new THREE.Fog('#fff', 34, 85)

  // Main island
  scene.add(landMesh(LANDS[0]))
  const base = group(scene)
  for (let i = 0; i < 13; i++) add(base, G.cyl(.5, .54, .08, 12), i % 2 ? '#fff1e2' : '#ffe6d4', [Math.sin(i * .8) * .42, .01, -2.5 + i * .95], [1, 1, .78], [0, i, 0])
  for (const [x, z, k, s] of [[-9.9, 1, 0, 1.1], [-8.9, 5.6, 1, 1], [-7.3, 7.7, 0, .85], [9.6, -1.8, 1, 1.1], [9.3, 6.2, 0, 1.05], [4.2, 8.6, 2, .85], [-3.9, -9.3, 2, 1.15], [3.6, -9.4, 0, 1.25], [.2, -10, 1, 1.2], [-9, -6.3, 3, .95]]) {
    tree(base, x, z, k, s, rand); solid(x, z, .55 * s); hit('tree', x, 2 * s, z, 1.25 * s, { color: BLOSSOM[k][0], h: 2.3 * s })
  }
  for (let i = 0; i < 70; i++) {
    const a = rand() * 6.283, r = Math.sqrt(rand()) * 10, x = Math.cos(a) * r, z = Math.sin(a) * r
    if (Math.abs(x) < 1.2 || (Math.abs(x) < 3.2 && z < -3) || ratio(LANDS[0], x, z) > .76) continue
    if (i % 3) for (let j = 0; j < 3; j++) add(base, G.cone(.045, .24, 5), '#86cb88', [x + j * .09 - .09, .1, z], 1, [0, 0, (1 - j) * .3])
    else flower(base, x, z, ['#ffffff', '#ffc5da', '#fff0a8', '#d8c5fb'][i % 4], .75)
  }
  for (const [x, z, s] of [[11.3, 2.4, .4], [-11.4, 3, .5], [-5, 11, .35], [7, 10, .45], [-7, -10.6, .5]]) add(base, G.ball(), '#d9cfe0', [x, -.15, z], [s, s * .7, s * .85])

  // Cottage
  const H = group(base, [0, 0, -5.9])
  add(H, G.cyl(1.95, 2.1, .16, 32), '#f4dcc9', [0, .06, 0]); add(H, G.cyl(1.6, 1.78, 2, 32), '#fff6ea', [0, 1.1, 0])
  add(H, G.lathe([[0, 4.15], [.75, 4], [1.6, 3.35], [2.25, 2.4], [2.4, 1.98], [2.28, 1.84], [1.5, 1.95]], 36), '#f58bb0')
  for (let i = 0; i < 16; i++) { const a = i * 2.4, k = [[.9, 3.93], [1.55, 3.4], [2.05, 2.74], [2.32, 2.2]][i % 4]; add(H, G.ball(), '#ffe5ee', [Math.cos(a) * k[0], k[1], Math.sin(a) * k[0]], .23) }
  add(H, G.box(1.02, 1.5, .2, .3), '#f9b9cf', [0, .85, 1.65]); add(H, G.box(.8, 1.3, .22, .28), '#7cc4be', [0, .78, 1.7])
  add(H, G.heart(), '#fff4e3', [0, 1.02, 1.83], .13); add(H, G.ball(), '#ffd05c', [.26, .72, 1.84], .055)
  add(H, G.cyl(.23, .26, .9, 14), '#ffe9d8', [1.15, 3.55, -.4]); add(H, G.cyl(.31, .31, .13, 14), '#f58bb0', [1.15, 4.02, -.4])
  add(H, G.cyl(.85, .95, .14, 20), '#ffe6d4', [0, .03, 2.15], [1, 1, .6])
  const glass = new THREE.MeshBasicMaterial({ color: '#bfe6fb' })
  for (const s of [-1, 1]) {
    const a = s * .72, x = Math.sin(a) * 1.68, z = Math.cos(a) * 1.68, w = group(H, [x, 1.22, z], a)
    add(w, G.box(.66, .66, .12, .3), '#f9b9cf'); add(w, G.box(.6, .12, .2, .05), '#b58468', [0, -.36, .07])
    for (let i = 0; i < 4; i++) add(w, G.ball(), ['#f76b94', '#ffd05c'][i % 2], [-.22 + i * .15, -.26, .12], .085)
    add(scene, G.box(.48, .48, .06, .22), glass, [x + Math.sin(a) * .07, 1.22, -5.9 + z + Math.cos(a) * .07], 1, [0, a, 0]).castShadow = false
  }
  solid(0, -5.9, 2.25); hit('house', 0, 1.6, -5.4, 2)

  // Quest board and mailbox
  const Q = group(base, [2.7, 0, -1.5], -.35)
  for (const s of [-.62, .62]) add(Q, G.cyl(.07, .08, 1.5, 8), '#b58468', [s, .72, 0])
  add(Q, G.box(1.5, .95, .12, .08), '#d9a983', [0, 1.1, 0]); add(Q, G.box(1.7, .16, .34, .06), '#f58bb0', [0, 1.64, 0])
  for (const [x, y, c, r] of [[-.42, 1.2, '#fff4b8', .1], [.04, 1.02, '#ffffff', -.08], [.44, 1.2, '#ffd3e2', .06]]) { add(Q, G.box(.36, .42, .02, .02), c, [x, y, .08], 1, [0, 0, r]); add(Q, G.ball(), '#ee5d7c', [x, y + .16, .1], .035) }
  solid(2.7, -1.5, .7); hit('board', 2.7, 1.1, -1.5, .85)
  const M = group(base, [-2.6, 0, -1.6], .35)
  add(M, G.cyl(.07, .08, 1, 8), '#fff3e6', [0, .5, 0]); add(M, G.box(.5, .42, .7, .18), '#8cc9ee', [0, 1.12, 0]); add(M, G.box(.04, .3, .08, .02), '#ee5d7c', [.28, 1.32, .05]); add(M, G.heart(), '#ffffff', [0, 1.12, .36], .1)
  solid(-2.6, -1.6, .4); hit('mailbox', -2.6, 1, -1.6, .65)
  bake(base)
  const flag = W.flag = group(scene, [-2.6, 1.9, -1.6]); add(flag, G.heart(), '#f0507f', [0, 0, 0], .2); flag.visible = false

  // Daily shells
  ;[[-2.2, 11.6], [5.6, 10.1], [11.3, -3.6], [-11.3, -1.2], [-9.5, 7.1]].forEach(([x, z], n) => {
    const g = group(scene, [x, -.1, z], n * 1.3)
    for (let i = 0; i < 5; i++) add(g, G.ball(), i % 2 ? '#ffd9e6' : '#ffb3cc', [(i - 2) * .085, .07, -.03 * Math.abs(i - 2)], [.075, .07, .2], [0, (i - 2) * -.3, 0])
    add(g, G.ball(), '#fffaff', [0, .16, .06], .08); bake(g)
    W.shells.push({ g, n, hit: hit('shell', x, .1, z, .65, { n }) })
  })
  W.anim.push(t => W.shells.forEach(s => { s.g.position.y = -.1 + Math.abs(Math.sin(t * 2 + s.n)) * .07 }))

  // Clouds and butterflies
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#ffffff' })
  const clouds = [...Array(8)].map(() => {
    const g = group(scene, [(rand() - .5) * 90, 11 + rand() * 9, -26 - rand() * 30], 0, 1.2 + rand())
    for (const [x, y, r] of [[0, 0, 1.2], [1.2, -.2, .85], [-1.2, -.15, .9], [.5, .55, .8]]) add(g, G.ball(), cloudMat, [x * 1.2, y, 0], [r * 1.2, r * .8, r * .7]).castShadow = false
    g.userData.v = .2 + rand() * .3; return g
  })
  W.anim.push((t, dt) => clouds.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > 55) c.position.x = -55 }))
  const flies = [...Array(6)].map((_, i) => {
    const g = group(scene)
    for (const s of [-1, 1]) { const w = group(g); add(w, G.ball(), ['#ffd05c', '#f58bb0', '#8cc9ee'][i % 3], [s * .1, 0, 0], [.11, .015, .085]); w.userData.s = s }
    return g
  })
  W.anim.push(t => flies.forEach((f, i) => {
    const a = t * .25 + i * 1.05, r = 3.5 + i * .9
    f.visible = W.night < .6; f.rotation.y = -a
    f.position.set(Math.cos(a) * r + Math.sin(t * .9 + i), 1 + Math.sin(t * 1.4 + i * 2) * .4, Math.sin(a) * r)
    f.children.forEach(w => { w.rotation.z = w.userData.s * Math.abs(Math.sin(t * 13 + i)) * 1.1 })
  }))

  // Mist over land that is still locked
  const mist = {}
  for (const l of LANDS.slice(1)) {
    const g = mist[l.id] = group(scene, [l.c[0], .2, l.c[1]])
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = l.r * .75 * Math.sqrt(i / 11); add(g, G.ball(), '#ffffff', [Math.cos(a) * r, rand() * .9, Math.sin(a) * r], [1.7, 1.1, 1.5].map(v => v * (.75 + rand() * .5))) }
    bake(g); g.children[0].castShadow = false
    hit('locked', l.c[0], .6, l.c[1], l.r * .8, { zone: l.id })
  }
  W.anim.push(t => Object.values(mist).forEach((m, i) => { m.position.y = .2 + Math.sin(t * .6 + i * 2) * .18 }))

  const bulbs = []
  W.showLights = v => bulbs.forEach(b => { b.visible = v }) // they hang right where outfits are tried on
  const bulb = (parent, pos, c, r = .09) => { const m = add(parent, G.ball(), new THREE.MeshBasicMaterial({ color: c }), pos, r); m.castShadow = false; m.userData.c = new THREE.Color(c); bulbs.push(m) }
  const canopy = (g, pos, r, h, n, c1, c2) => { for (let i = 0; i < n; i++) add(g, new THREE.ConeGeometry(r, h, 3, 1, true, i * 2 * Math.PI / n, 2 * Math.PI / n), i % 2 ? c1 : c2, pos, 1, [0, 0, 0], { side: 2 }) }

  const BUILD = {
    garden(g) {
      const s = group(g)
      for (const [x, z, w] of [[-4.4, -3.2, 2.2], [4.7, -3.6, 2.2], [-3.9, -5.6, 1.4]]) {
        add(s, G.box(w, .22, 1.2, .1), '#b98a6c', [x, .06, z]); add(s, G.box(w - .16, .22, 1.04, .1), '#8f6650', [x, .1, z])
        const c = Math.round(w / .34)
        for (let i = 0; i < c; i++) for (let j = 0; j < 3; j++) tulip(s, x - w / 2 + .25 + i * (w - .5) / (c - 1), z - .34 + j * .34, ['#f76b94', '#ffd05c', '#ffffff', '#c49cf0', '#ff9a7a'][(i + j * 2) % 5], .18)
        solid(x, z, w * .46, 'garden')
      }
      bake(s)
    },
    picnic(g) {
      const s = group(g, [6.2, .02, 2.6], .4)
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) add(s, G.box(.5, .04, .5, .03), (i + j) % 2 ? '#ffffff' : '#f9a3bf', [(i - 2) * .48, 0, (j - 2) * .48])
      add(s, G.cyl(.04, .05, 2.7, 8), '#fff3e6', [-1.25, 1.3, -1.1]); canopy(s, [-1.25, 2.7, -1.1], 1.5, .62, 8, '#ffffff', '#8cc9ee')
      add(s, G.box(.6, .34, .42, .08), '#d9a983', [.6, .2, -.6]); add(s, G.ring(.24, .035, Math.PI), '#b98a6c', [.6, .36, -.6])
      add(s, G.cyl(.3, .32, .05), '#ffffff', [0, .06, .2]); add(s, G.cyl(.24, .24, .2), '#ffe3ed', [0, .18, .2]); add(s, G.ball(), '#ee4f68', [0, .33, .2], .07)
      for (const x of [-.6, .65]) add(s, G.cyl(.1, .07, .15, 12), '#8fd8c0', [x, .12, .55])
      bake(s); solid(4.6, 2.1, .2, 'picnic')
    },
    pond(g) {
      const s = group(g, [-6.4, 0, 2.6])
      for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; add(s, G.ball(), ['#efe4ee', '#ddd0e0', '#f6eef2'][i % 3], [Math.cos(a) * 2, .05, Math.sin(a) * 1.6], [.36, .2, .3], [0, i, 0]) }
      add(s, G.cyl(1.95, 1.95, .06, 36), '#8fd9ef', [0, .03, 0], [1, 1, .8])
      for (const [x, z] of [[1.1, .6], [-1.2, -.5], [.9, -.8]]) { add(s, G.cyl(.26, .26, .03, 16), '#8fd08b', [x, .08, z]); add(s, G.ball(), '#ffb3cc', [x, .14, z], [.11, .08, .11]) }
      bake(s); solid(-6.4, 2.6, 1.95, 'pond'); hit('duck', -6.4, .3, 2.6, 1.5, { zone: 'pond' })
      for (let i = 0; i < 3; i++) {
        const d = group(g, [0, 0, 0], 0, i ? .62 : 1)
        add(d, G.ball(), '#ffe27d', [0, .12, 0], [.2, .16, .28]); add(d, G.ball(), '#ffe27d', [0, .36, .17], .14); add(d, G.ball(), '#ff9d5c', [0, .34, .32], [.07, .03, .07])
        for (const e of [-1, 1]) add(d, G.ball(), '#4a3040', [e * .07, .4, .28], .022)
        bake(d)
        W.anim.push(t => { const a = t * .4 - i * .5; d.position.set(-6.4 + Math.cos(a) * 1.15, .08 + Math.sin(t * 3 + i) * .015, 2.6 + Math.sin(a) * .85); d.rotation.y = -a })
      }
    },
    shell(g) {
      const s = group(g, [20.5, 0, 6.5]); palm(s, 1.8, -1.8, 1.1, 0); palm(s, -1.6, -2.2, .85, 2)
      const c = group(s, [.4, 0, .5], -.5)
      add(c, G.box(1.7, .7, 1.7, .12), '#f7d9a2', [0, .3, 0])
      for (const x of [-.8, .8]) for (const z of [-.8, .8]) { add(c, G.cyl(.32, .4, 1.2, 14), '#fbe3b4', [x, .55, z]); add(c, G.cone(.4, .5, 14), '#f3c98a', [x, 1.4, z]) }
      add(c, G.cyl(.4, .5, 1.5, 16), '#fbe3b4', [0, 1, 0]); add(c, G.cone(.5, .6, 16), '#f3c98a', [0, 2, 0]); add(c, G.box(.4, .6, .1, .15), '#c99a78', [0, .3, .86]); add(c, G.heart(), '#f76b94', [0, 2.5, 0], .14)
      add(s, G.star(), '#ff9a7a', [-1.8, .05, 1.8], .28, [-1.5, 0, .4])
      bake(s); solid(20.9, 7, 1.35, 'shell'); solid(22.3, 4.7, .3, 'shell'); solid(18.9, 4.3, .3, 'shell')
    },
    lanterns(g) {
      const s = group(g), P = [[-1.7, 1], [1.7, 2.6], [-1.7, 4.4], [1.7, 6.2], [-1.7, 8]]
      for (const [x, z] of P) { add(s, G.cyl(.05, .07, 2.3, 8), '#fff3e6', [x, 1.15, z]); solid(x, z, .15, 'lanterns') }
      bake(s)
      for (let i = 0; i < P.length - 1; i++) for (let j = 0; j <= 8; j++) { const t = j / 8, [a, b] = [P[i], P[i + 1]]; bulb(g, [a[0] + (b[0] - a[0]) * t, 2.3 - Math.sin(t * Math.PI) * .5, a[1] + (b[1] - a[1]) * t], ['#ffd977', '#ff9dbe', '#9adcf5', '#c8aef5'][j % 4]) }
    },
    windmill(g) {
      const s = group(g, [-21, 0, -3])
      add(s, G.cyl(.95, 1.4, 3.6, 22), '#fff6ea', [0, 1.8, 0]); add(s, G.lathe([[0, 1.3], [.5, 1.05], [1.15, 0]]), '#8cc9ee', [0, 3.55, 0]); add(s, G.box(.7, 1.15, .12, .25), '#d9a983', [0, .62, 1.3]); add(s, G.ball(), '#bfe6fb', [0, 2.3, 1.12], [.25, .25, .08])
      for (let i = 0; i < 16; i++) tulip(s, -3 + (i % 8) * .42, 2 + (i >> 3) * .5, ['#f76b94', '#ffd05c', '#c49cf0'][i % 3])
      tree(s, 2.8, -1.4, 3, .8, rand); bake(s); solid(-21, -3, 1.5, 'windmill'); solid(-18.2, -4.4, .5, 'windmill')
      const b = group(g, [-21, 3.5, -1.75])
      for (let i = 0; i < 4; i++) { const a = group(b); a.rotation.z = i * Math.PI / 2; add(a, G.cyl(.05, .05, 2.2, 6), '#b58468', [0, 1.1, 0]); add(a, G.box(.52, 1.6, .04, .04), i % 2 ? '#ffc5da' : '#ffffff', [.27, 1.35, 0]) }
      add(b, G.ball(), '#ffd05c', [0, 0, .05], .16); bake(b); W.anim.push(t => { b.rotation.z = t * .7 })
    },
    swing(g) {
      const s = group(g); tree(s, 8.2, -5.9, 0, 1.6, rand)
      add(s, G.cyl(.09, .11, 2.9, 10), '#b58468', [5.4, 1.45, -4.6]); add(s, G.cyl(.09, .09, 3.3, 10), '#b58468', [6.9, 2.8, -5.1], 1, [0, .33, Math.PI / 2])
      bake(s); solid(8.2, -5.9, .9, 'swing'); solid(5.4, -4.6, .2, 'swing'); solid(6.7, -5, .55, 'swing')
      const w = group(g, [6.7, 2.8, -5], .33)
      for (const x of [-.6, .6]) add(w, G.cyl(.02, .02, 2.2, 6), '#fff3e6', [x, -1.1, 0])
      add(w, G.box(1.5, .1, .5, .05), '#f58bb0', [0, -2.2, 0]); W.anim.push(t => { w.rotation.x = Math.sin(t * 1.5) * .22 })
      const at = new THREE.Vector3(); hit('seat', 6.7, .9, -4.9, 1.05, { key: 'swing', zone: 'swing' })
      W.seats.swing = { place: 'isle', from: [[6.7, -3.7], [7.5, -3.6]], kid: [6.1, -2.7], view: { x: 6.7, z: -4.6 }, move: n => { w.updateWorldMatrix(true, false); at.set(n ? .36 : -.36, -2.33, .02).applyMatrix4(w.matrixWorld); return [at.x, at.y, at.z, .33] } }
    },
    lighthouse(g) {
      const s = group(g, [9.5, 0, -20])
      for (let i = 0; i < 5; i++) add(s, G.cyl(1 - i * .1, 1.1 - i * .1, 1, 24), i % 2 ? '#ffffff' : '#f58bb0', [0, .5 + i, 0])
      add(s, G.cyl(.85, .85, .12, 24), '#fff3e6', [0, 5.05, 0]); add(s, G.lathe([[0, .9], [.4, .6], [.75, 0]]), '#f58bb0', [0, 5.95, 0]); add(s, G.box(.6, 1, .12, .25), '#7cc4be', [0, .5, 1.04])
      for (const [x, z, r] of [[2, 1.4, .5], [-2.2, .6, .6], [1.6, -2, .55]]) add(s, G.ball(), '#d9cfe0', [x, .1, z], [r, r * .7, r])
      bake(s); bulb(g, [9.5, 5.5, -20], '#ffe9a0', .42); solid(9.5, -20, 1.3, 'lighthouse')
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 15, 18, 1, true).translate(0, -7.5, 0).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff2bd', transparent: true, opacity: 0, depthWrite: false, side: 2, fog: false }))
      beam.position.set(9.5, 5.5, -20); g.add(beam); W.anim.push(t => { beam.rotation.y = t * .5; beam.material.opacity = W.night * .22 })
    },
    carousel(g) {
      const r = group(g, [-6.8, 0, -6.4]), s = group(r)
      add(s, G.cyl(1.6, 1.7, .2, 30), '#ffe3ed', [0, .1, 0]); add(s, G.cyl(.16, .16, 2.5, 12), '#ffd05c', [0, 1.4, 0]); canopy(s, [0, 3, 0], 1.85, .95, 10, '#ffffff', '#f58bb0'); add(s, G.star(), '#ffd05c', [0, 3.65, 0], .2)
      bake(s); solid(-6.8, -6.4, 1.75, 'carousel')
      const hs = ['#ffffff', '#c8b4f5', '#ffc5da', '#bfe6fb', '#fff0b8'].map((c, i) => {
        const a = i / 5 * 6.283, h = group(r, [Math.cos(a) * 1.15, .9, Math.sin(a) * 1.15], -a)
        add(h, G.ball(), c, [0, 0, 0], [.17, .18, .33]); add(h, G.ball(), c, [0, .28, .28], [.11, .15, .17]); add(h, G.ball(), '#f58bb0', [0, .3, .12], [.05, .17, .1])
        for (const x of [-.08, .08]) for (const z of [-.2, .2]) add(h, G.cyl(.035, .03, .3, 6), c, [x, -.24, z])
        add(h, G.cyl(.02, .02, 2, 6), '#ffd05c', [0, .6, 0]); return bake(h)
      })
      W.anim.push(t => { r.rotation.y = t * .5; hs.forEach((h, i) => { h.position.y = .85 + Math.sin(t * 2 + i * 2.5) * .16 }) })
      const at = new THREE.Vector3(), to = new THREE.Vector3(); hit('seat', -6.8, 1.1, -6.4, 1.7, { key: 'carousel', zone: 'carousel' })
      W.seats.carousel = { place: 'isle', from: [[-7.4, -4], [-6.2, -4]], kid: [-6, -3.3], view: { x: -6.8, z: -6 }, move: n => { const h = hs[n ? 1 : 0]; h.updateWorldMatrix(true, false); at.set(0, .02, -.06).applyMatrix4(h.matrixWorld); to.set(0, .02, .94).applyMatrix4(h.matrixWorld); return [at.x, at.y, at.z, Math.atan2(to.x - at.x, to.z - at.z)] } }
    },
    castle(g) {
      const s = group(g, [-9, 3, -34], .2, 1.6)
      for (let i = 0; i < 12; i++) add(s, G.ball(), '#ffffff', [(i - 5.5) * .85, -.4 + (i % 3) * .2, (i % 4) * .5 - .5], [1.3, .85, 1.1])
      for (const [x, h, r, c] of [[0, 4.2, .85, '#f58bb0'], [-1.6, 2.8, .65, '#c4a3ec'], [1.6, 3, .65, '#8cc9ee'], [-2.9, 1.8, .5, '#f58bb0'], [2.9, 2, .5, '#c4a3ec']]) { add(s, G.cyl(r, r * 1.1, h, 18), '#fff8f2', [x, h / 2, 0]); add(s, G.cone(r * 1.35, r * 2.1, 18), c, [x, h + r, 0]); add(s, G.ball(), '#ffd05c', [x, h + r * 2.1, 0], .12) }
      add(s, G.box(1, 1.3, .2, .4), '#f9b9cf', [0, .9, .9]); bake(s)
      ;['#ff9db0', '#ffc78f', '#fff0a0', '#b5ebb9', '#a6daf7', '#d3bdf7'].forEach((c, i) => { add(g, new THREE.TorusGeometry(17 - i * .75, .4, 8, 60, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .75, fog: false }), [-3, -2, -42]).castShadow = false })
    },
  }
  const built = {}
  W.setStars = (stars, animate) => {
    const fresh = []
    for (const z of ZONES) {
      const on = stars >= z.stars, i = LANDS.findIndex(l => l.id === z.id)
      if (on && !W.open.has(z.id)) {
        W.open.add(z.id)
        if (!built[z.id]) {
          const g = built[z.id] = group(scene)
          if (i > 0) { g.add(landMesh(LANDS[i])); bridge(g, bridges[z.id]) }
          BUILD[z.id](g)
        }
        if (animate) { fresh.push(z); built[z.id].userData.born = performance.now() }
      } else if (!on) W.open.delete(z.id)
      if (built[z.id]) built[z.id].visible = on
      if (i > 0) { mist[z.id].visible = !on; if (!W.place) seaU.lands.value[i].z = on ? LANDS[i].r : 0 }
    }
    return fresh
  }
  W.setSea = P => {
    sea.visible = !P?.indoor
    LANDS.forEach((l, i) => { const v = seaU.lands.value[i]; if (P) i ? v.z = 0 : P.land && v.set(0, 0, P.land.r, P.land.ph); else v.set(...l.c, !i || W.open.has(l.id) ? l.r : 0, l.ph) })
  }
  W.active = h => (h.userData.place || 'isle') !== (W.at || 'isle') ? false : h.userData.kind === 'locked' ? !W.open.has(h.userData.zone) : !h.userData.zone || W.open.has(h.userData.zone)

  // Walking
  const openLands = () => LANDS.filter(l => l.id === 'main' || W.open.has(l.id))
  const bridgeT = (x, z) => { for (const id in bridges) if (W.open.has(id)) { const t = onBridge(bridges[id], x, z); if (t >= 0) return t } return -1 }
  W.height = (x, z) => {
    if (W.place) return W.place.indoor ? 0 : ratio(W.place.land, x, z) < .795 ? 0 : -.17 - (ratio(W.place.land, x, z) - .8) * .6
    let y = -.3
    for (const l of openLands()) { const r = ratio(l, x, z); if (r < .795) y = 0; else if (r < .97) y = Math.max(y, -.17 - (r - .8) * .6) }
    const t = bridgeT(x, z); return t < 0 ? y : Math.max(y, Math.sin(t * Math.PI) * .75 + .03)
  }
  W.walkable = (x, z) => W.place ? W.place.inside(x, z) : openLands().some(l => ratio(l, x, z) < .95) || bridgeT(x, z) >= 0
  // Pathfinding on a half-metre grid, rebuilt only when something new opens
  const X0 = -28, Z0 = -27, NX = 112, NZ = 84, at = i => [X0 + (i % NX) / 2, Z0 + Math.floor(i / NX) / 2]
  const free = (x, z, pad = .36) => W.walkable(x, z) && !(W.place || W).solids.some(s => (!s.zone || W.open.has(s.zone)) && Math.hypot(x - s.x, z - s.z) < s.r + pad)
  let grid, gridFor = null
  const clear = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .2); for (let i = 1; i < n; i++) if (!free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true }
  W.route = (from, to) => {
    if (free(...to) && clear(from, to)) return [to]
    const key = (W.at || '') + [...W.open].join(); if (gridFor !== key) { gridFor = key; grid = Array.from({ length: NX * NZ }, (_, i) => free(...at(i), .42)) }
    let start = -1, near = 9
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) { // closest open cell to where we stand
      const cx = Math.round((from[0] - X0) * 2) + dx, cz = Math.round((from[1] - Z0) * 2) + dz, i = cz * NX + cx
      if (cx < 0 || cz < 0 || cx >= NX || cz >= NZ || !grid[i]) continue
      const p = at(i), d = Math.hypot(p[0] - from[0], p[1] - from[1]); if (d < near) { near = d; start = i }
    }
    if (start < 0) return [from]
    const cost = new Map([[start, 0]]), came = new Map(), goalD = i => { const p = at(i); return Math.hypot(p[0] - to[0], p[1] - to[1]) }
    const buckets = [[start]]; let best = start, bestD = goalD(start)
    for (let b = 0; b < buckets.length; b++) for (const i of buckets[b] || []) {
      if (Math.round(cost.get(i) * 2) !== b) continue
      const d = goalD(i); if (d < bestD) { bestD = d; best = i }
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const n = i + dz * NX + dx; if (n === i || !grid[n]) continue
        if (dx && dz && (!grid[i + dx] || !grid[i + dz * NX])) continue
        const c = cost.get(i) + (dx && dz ? .707 : .5)
        if (c < (cost.get(n) ?? 1e9) - 1e-6) { cost.set(n, c); came.set(n, i); (buckets[Math.round(c * 2)] ||= []).push(n) }
      }
    }
    const cells = []; for (let i = best; i !== undefined; i = came.get(i)) cells.unshift(at(i))
    if (free(...to) && bestD < .8) cells.push(to)
    const path = []; let here = from // straighten the corners
    for (let i = 0; i < cells.length;) { let k = cells.length - 1; while (k > i && !clear(here, cells[k])) k--; path.push(here = cells[k]); i = k + 1 }
    return path
  }
  // Moves a walker one step along its path. Returns 'arrived', 'moving' or null.
  W.advance = (w, dt) => {
    if (!w.path.length) return null
    const [tx, tz] = w.path[0], dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz), s = Math.min(d, dt * 4.4)
    if (d < .08) { w.path.shift(); return w.path.length ? 'moving' : 'arrived' }
    const x = w.x + dx / d * s, z = w.z + dz / d * s // routes only cross open ground, so just follow them
    if (s > .001) w.heading = Math.atan2(dx, dz)
    w.x = x; w.z = z
    return 'moving'
  }
  // Weather: petals in spring, leaves in autumn, snow in winter
  const query = new URLSearchParams(location.search)
  const month = +(query.get('month') || new Date().getMonth() + 1)
  W.season = [12, 1, 2].includes(month) ? 'winter' : month <= 5 ? 'spring' : month <= 8 ? 'summer' : 'autumn'
  const winter = W.season === 'winter', N = winter ? 260 : W.season === 'summer' ? 0 : 70
  if (N) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: { winter: '#ffffff', spring: '#ffc5da', autumn: '#ffb37a' }[W.season] }), N), D = new THREE.Object3D()
    im.frustumCulled = false; scene.add(im)
    const f = [...Array(N)].map(() => [rand() * 34 - 17, rand() * 14, rand() * 34 - 17, .5 + rand()])
    W.anim.push((t, dt, c) => {
      f.forEach((p, i) => {
        p[1] -= dt * p[3] * .9; if (p[1] < -.2) p[1] = 14
        D.position.set(c.x + p[0] + Math.sin(t * .6 + i) * .7, p[1], c.z + p[2])
        const s = winter ? .03 + p[3] * .022 : .07; D.scale.set(s, winter ? s : s * .3, s); D.rotation.set(t + i, t * .7, 0); D.updateMatrix(); im.setMatrixAt(i, D.matrix)
      }); im.instanceMatrix.needsUpdate = true
    })
  }
  if (winter) {
    const s = group(scene, [3.6, 0, 5])
    add(s, G.ball(), '#ffffff', [0, .45, 0], [.6, .52, .6]); add(s, G.ball(), '#ffffff', [0, 1.15, 0], .4); add(s, G.cone(.07, .34, 8), '#ff9d5c', [0, 1.14, .48], 1, [Math.PI / 2, 0, 0])
    for (const x of [-.13, .13]) add(s, G.ball(), '#4a3040', [x, 1.25, .36], .04)
    add(s, G.ring(.33, .08), '#8cc9ee', [0, .88, 0], 1, [Math.PI / 2, 0, 0]); add(s, G.cyl(.25, .27, .3, 16), '#f58bb0', [0, 1.62, 0]); add(s, G.cyl(.4, .4, .05, 16), '#f58bb0', [0, 1.48, 0])
    for (const [x, z, r] of [[-3, 5.5, 1.2], [5.6, -1, 1], [-5.2, -.6, 1.1], [1.9, 9.6, .9], [8, 4.8, .9]]) add(s, G.ball(), '#ffffff', [x - 3.6, -.03, z - 5], [r, .12, r * .75])
    bake(s); solid(3.6, 5, .6); hit('snowman', 3.6, .9, 5, .75)
  }

  // Time of day follows the clock on the phone
  const K = {
    day: ['#8fd3f7', '#fff0f3', '#63c3e8', '#a9ecec', '#ffffff', 1.75, 2.1, '#fff4e0', 0],
    dusk: ['#b9a4ea', '#ffd0b8', '#8fa8e0', '#f7c9d4', '#fff3ea', 1.7, 2, '#ffc49a', .55],
    night: ['#39407f', '#8d82c4', '#424f97', '#7189c9', '#c5d2ff', 1.35, 1.1, '#c6cfff', 1],
  }
  const hq = query.get('hour'), tmp = new THREE.Color()
  const light = () => {
    const d = new Date(), h = W.mood === 'sunset' ? 17.6 : hq ? +hq : d.getHours() + d.getMinutes() / 60
    const [a, b, k] = h < 5 ? ['night', 'night', 0] : h < 6.5 ? ['night', 'dusk', (h - 5) / 1.5] : h < 8 ? ['dusk', 'day', (h - 6.5) / 1.5] : h < 16 ? ['day', 'day', 0] : h < 17.75 ? ['day', 'dusk', (h - 16) / 1.75] : h < 19.5 ? ['dusk', 'night', (h - 17.75) / 1.75] : ['night', 'night', 0]
    const A = K[a], B = K[b], col = (o, i) => o.set(A[i]).lerp(tmp.set(B[i]), k), num = i => A[i] + (B[i] - A[i]) * k
    col(skyU.top.value, 0); col(skyU.low.value, 1); col(seaU.deep.value, 2); col(seaU.shallow.value, 3); col(seaU.foam.value, 4)
    hemi.intensity = num(5); sun.intensity = num(6); col(sun.color, 7); W.night = num(8)
    hemi.color.set('#ffffff').lerp(tmp.set('#a9b2ff'), W.night * .42); skyU.stars.value = Math.max(0, W.night - .5) * 2
    const M = W.place?.mist; if (M) for (const c of [skyU.top.value, skyU.low.value, seaU.deep.value]) c.lerp(tmp.set(M[0]).lerp(new THREE.Color('#4a5072'), W.night * .8), M[1])
    if (W.place?.indoor) { const R = W.place.room; skyU.top.value.set(W.place.sky); skyU.low.value.set(W.place.sky); skyU.stars.value = 0; hemi.color.set(R.hemi[0]); hemi.intensity = R.hemi[1]; sun.color.set(R.sun[0]); sun.intensity = R.sun[1] }
    stage.fog.color.copy(skyU.low.value); glass.color.set('#bfe6fb').lerp(tmp.set('#ffd98a'), W.night)
    cloudMat.color.set('#ffffff').lerp(tmp.set('#8d8fca'), Math.max(0, W.night * 1.6 - .6))
  }
  W.relight = () => { last = -1 }
  let last = -1
  W.update = (t, dt, focus) => {
    if (Math.floor(t / 20) !== last) { last = Math.floor(t / 20); light() }
    seaU.t.value = t; for (const f of (W.place || W).anim) f(t, dt, focus)
    sun.target.position.copy(focus); sun.position.set(focus.x + 9, 17, focus.z + 9)
    if (flag.visible) { flag.position.y = 1.9 + Math.sin(t * 3) * .08; flag.rotation.y = t }
    for (const id in built) {
      const u = built[id].userData; if (!u.born) continue
      const k = Math.min(1, (performance.now() - u.born) / 1200)
      built[id].position.y = k < 1 ? -4 * (1 - k) ** 3 : 0; if (k === 1) u.born = 0
    }
  }
  return W
}
