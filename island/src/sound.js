let ctx, muted = localStorage.getItem('island-muted') === '1'
export const isMuted = () => muted
export const toggleMute = () => { muted = !muted; localStorage.setItem('island-muted', muted ? '1' : '0') }
const TUNES = {
  tap: [[660, 0]], pop: [[520, 0], [780, .05]], done: [[523, 0], [659, .08], [784, .16], [1047, .26]],
  buy: [[784, 0], [988, .08], [1319, .16]], open: [[523, 0], [659, .1], [784, .2], [1047, .3], [1319, .42], [1568, .56]],
  purr: [[92, 0], [98, .16], [92, .32], [98, .48], [92, .64]], kid: [[880, 0], [1175, .1], [988, .2]], calm: [[392, 0], [494, .25], [587, .5]],
  brew: [[196, 0], [220, .18], [247, .36], [523, .7], [784, .8]], goat: [[420, 0], [380, .09], [420, .18], [370, .27]], bus: [[392, 0], [392, .22]], ring: [[880, 0], [1100, .07], [880, .14], [1100, .21], [880, .5], [1100, .57], [880, .64]], door: [[262, 0], [330, .12]],
  sip: [[330, .5], [294, .62], [523, 1.15]], munch: [[392, 0], [440, .1]], moo: [[165, 0], [147, .16], [139, .32]], baa: [[330, 0], [311, .08], [330, .16], [294, .26]], cluck: [[587, 0], [523, .09], [698, .18]], neigh: [[494, 0], [440, .1], [392, .2], [330, .3]], hop: [[784, 0], [988, .08]], splash: [[262, 0], [392, .06], [523, .12]],
  sizzle: [[220, 0], [233, .12], [220, .24], [247, .36]], birthday: [[523, 0], [523, .22], [587, .44], [523, .88], [698, 1.32], [659, 1.76]],
  hug: [[659, 0], [880, .12]], duck: [[330, 0], [290, .1]], no: [[300, 0], [250, .1]],
}
export function play(name) {
  if (muted) return
  try {
    ctx ||= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume()
    for (const [f, d] of TUNES[name] || []) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + d
      o.type = name === 'duck' ? 'sawtooth' : 'triangle'; o.frequency.value = f
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.11, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .38)
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .4)
    }
  } catch { /* sound is optional */ }
}
