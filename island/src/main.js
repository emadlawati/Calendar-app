import '@fontsource-variable/baloo-bhaijaan-2/wght.css'
import './style.css'
import { call, listen, send, localDay } from './net.js'
import { makeGame, picture, still, HELD } from './game.js'
import { PERSON, ROOMS, FINISH, optionName, roomOf, partOf, doneIn, isFinished, BRICKS, ANIMALS, YIELD, FOODS, KEEPSAKES, GROWN, MAX_ANIMALS, stageOf, TOYS, SHELLS } from './catalog.js'
import { toyModel } from './play.js'
import { makeAnimal } from './farm.js'
import { swatch } from './finishes.js'
import { model } from './renovate.js'
import { ZONES } from './world.js'
import { PLACES, HOME, DRINKS, homeOf } from './places.js'
import { COLORS, LOOKS } from './character.js'
import { play, isMuted, toggleMute } from './sound.js'
import { prayerNow, PRAYERS } from './prayer.js'
import { prayingPicture } from './praying.js'
import { ageOf, sizeOf } from './family.js'
import { makeExtras, isDish, TREATS } from './extras.js'

const $ = s => document.querySelector(s)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const svg = (d, fill) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
const I = {
  paw: svg('<ellipse cx="12" cy="15.500" rx="4.200" ry="3.600"/><circle cx="6" cy="10.500" r="1.900"/><circle cx="18" cy="10.500" r="1.900"/><circle cx="9.500" cy="6.500" r="1.900"/><circle cx="14.500" cy="6.500" r="1.900"/>', 1),
  check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), close: svg('<path d="m6 6 12 12M18 6 6 18"/>'),
  list: svg('<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4.5V3h6v1.5M9 11h6M9 15.5h4"/>'), shirt: svg('<path d="M8 4 3 7.5 5 12l2.5-1V20h9v-9l2.5 1 2-4.5L16 4a4 4 0 0 1-8 0Z"/>'),
  map: svg('<ellipse cx="12" cy="16.5" rx="9" ry="3.7"/><path d="M12 13V6c-2-2.500-5-2-6 0M12 6c2-2.500 5-2 6 0"/>'), mail: svg('<rect x="3" y="5.5" width="18" height="13.5" rx="3"/><path d="m4 8 8 6 8-6"/>'),
  star: svg('<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1.100 5.900L12 16.800l-5.300 2.900 1.100-5.900L3.500 9.700l5.900-.8Z"/>', 1), heart: svg('<path d="M12 20S3.500 15 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 6-8.500 11-8.500 11Z"/>', 1),
  pearl: '<i class="pearl"></i>', repeat: svg('<path d="m17 3 3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4"/>'),
  cal: svg('<rect x="4" y="5" width="16" height="15.500" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>'), left: svg('<path d="m14.500 6-6 6 6 6"/>'), right: svg('<path d="m9.500 6 6 6-6 6"/>'), photo: svg('<rect x="3.500" y="5" width="17" height="14" rx="3"/><path d="m4 16 4.500-4.500 4 4 2.500-2.500 5 4.500"/><circle cx="15.500" cy="9.500" r="1.200"/>'), sprout: svg('<path d="M12 20v-8M12 13c0-4-3-6-7-6 0 4 3 6 7 6ZM12 11c0-3.500 2.500-5.500 7-5.500 0 4-3 6-7 5.500Z"/>'),
  boat: svg('<path d="M12 3v12M12 4c4 2 6 6 6 9h-6M4 16h16l-2.500 4h-11Z"/>'), cup: svg('<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5ZM16 10h1.500a2.500 2.500 0 0 1 0 5H16M8 3v2.500M12 3v2.500"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="9" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  brick: svg('<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M3.500 12h17M10 5v7M15 12v7"/>'), roller: svg('<rect x="4" y="4" width="13" height="6" rx="2"/><path d="M17 7h3v5h-8v3M10.500 15h3v6h-3Z"/>'), book: svg('<path d="M12 6c-2-1.500-5-2-8-1.500V19c3-.500 6 0 8 1.500 2-1.500 5-2 8-1.500V4.500C17 4 14 4.500 12 6ZM12 6v14"/>'),
}

let resting = false // the quest card was put away until the next visit
let S, game, sheet = null, tab = 'mine', slot = 'hat', skip = 0, editing = null, draft = null, sure = null, who = 'me', lastSeen = 0, busy = false, version = 0
let pet = null, adopt = { kind: null, coat: null }, sips = 0 // the animal being looked at, the one being chosen, and how much of the cup is gone
let R = { room: null, part: null, picks: {} } // the room being worked on, and what is only being tried
const mateId = () => S.me === 'a' ? 'b' : 'a', mine = () => S.players[S.me], mate = () => S.players[mateId()]
const mateName = () => mate().name || mate().realName || 'Partner'
const FUR = { cream: 'Cream', ginger: 'Ginger', smoke: 'Grey', night: 'Black', cocoa: 'Brown', bark: 'Dark brown', pink: 'Pink', sky: 'Sky blue', lilac: 'Lilac', mint: 'Mint' }
const flat = p => ({ name: p.name, color: p.color || 'cream', ...p.look, ...p.equipped })
const coatOf = d => ({ color: d.color, look: who === 'cat' ? { pattern: d.pattern, eyes: d.eyes, ears: d.ears } : Object.fromEntries(Object.keys(PERSON).map(k => [k, d[k]])) })
const listId = t => t === 'mine' ? S.me : t === 'mate' ? mateId() : 'shared'
const tell = m => send({ ...m, who: S.me })

/* ---------- state ---------- */
function take(next, animate = true) {
  const had = !!S, was = S?.stars ?? 0, before = S?.renovation?.rooms; S = next
  const built = had && ROOMS.find(r => !isFinished(before, r.id) && isFinished(S.renovation?.rooms, r.id))
  const place = had && PLACES.find(p => p.stars > was && p.stars <= S.stars)
  const fresh = game.setState(S, animate && had)
  if (fresh.length) celebrate(fresh.at(-1))
  if (place) setTimeout(() => news('A new place to visit', place.name, 'Take the boat whenever you like'), fresh.length ? 5200 : 0)
  if (built) { news('A room is finished', built.name, 'You did this together'); play('open'); game.cheer() }
  hud()
  const typing = document.activeElement?.matches?.('#sheet input, #sheet textarea')
  if (sheet && sheet !== 'form' && sheet !== 'setup' && sheet !== 'home' && sheet !== 'idea' && sheet !== 'parcel' && !KEEP.includes(sheet) && !typing) draw()
}
async function act(action, data) {
  if (busy) return null
  busy = true; version++
  try { const next = await call(action, data); take(next); tell({ type: 'changed' }); return S }
  catch (e) { play('no'); toast(e.message); if (!e.offline) setTimeout(refresh); return null }
  finally { busy = false }
}
async function refresh() {
  const v = version
  try { const next = await call('state'); if (v === version && !busy) take(next) } catch { /* the next refresh catches up */ }
}

/* ---------- always-on pieces ---------- */
const order = list => {
  const today = localDay() + '~'
  return S.tasks.filter(t => !t.done_at && t.list === list).sort((a, b) => (a.due || today) < (b.due || today) ? -1 : (a.due || today) > (b.due || today) ? 1 : 0)
}
const isNow = t => !t.due || t.due <= localDay()
const nextUp = () => [...order(S.me), ...order('shared')].filter(isNow)
const bricks = n => `${n} brick${n === 1 ? '' : 's'}`
const stars = n => `${n} star${n === 1 ? '' : 's'}`
function level() {
  const i = ZONES.findIndex(z => S.stars < z.stars); if (i < 0) return { part: 1 }
  const next = ZONES[i], from = i ? ZONES[i - 1].stars : 0
  return { next, part: (S.stars - from) / (next.stars - from), left: next.stars - S.stars }
}
function hud() {
  const l = level(), q = nextUp(), t = q[skip % (q.length || 1)]
  $('#stars').innerHTML = `${I.star}<b>${S.stars}</b><span><small>${l.next ? l.next.name : 'Island complete'}</small><i class="bar"><i style="width:${l.part * 100}%"></i></i></span>`
  $('#pearls').innerHTML = `${I.pearl}<b>${mine().pearls}</b>`; $('#pearls').setAttribute('aria-label', `${mine().pearls} pearls. Open outfits`)
  const from = t && (t.list === 'shared' ? 'Shared quest' : t.created_by !== S.me ? `Quest from ${esc(mateName())}` : 'Whenever you like')
  $('#next').innerHTML = t ? `<div class="what"><small>${from}</small><p dir="auto">${esc(t.title)}</p></div>
      <div class="do"><button class="btn main" data-do="complete" data-id="${t.id}">${I.check}I did it!</button><div class="pair">${q.length > 1 ? '<button class="btn soft small" data-do="skip">Another</button>' : ''}<button class="btn soft small" data-do="rest">Not now</button></div></div>`
    : `<div class="what"><small>${more.line() || 'A quiet moment'}</small><p>Nothing to do. Enjoy the island.</p></div><div class="do"><button class="btn soft" data-do="add">${I.plus}Add a quest</button></div>`
  $('#next').hidden = resting && !!t
  const at = game.at(), room = roomOf(at), rooms = S.renovation?.rooms
  if (room || at === 'newhouse') { // while renovating, the card is about the house
    $('#next').hidden = false
    $('#next').innerHTML = `<div class="what"><small>${room ? `${doneIn(rooms, at)} of ${room.parts.length} done` : `${ROOMS.filter(r => isFinished(rooms, r.id)).length} of ${ROOMS.length} rooms finished`}</small><p>${room ? room.name : 'Our new house'}</p></div><div class="do"><button class="btn main" ${room ? `data-do="room" data-room="${at}"` : 'data-open="reno"'}>${I.roller}${room ? 'Renovate' : 'Choose a room'}</button></div>`
  }
  if (at === 'farm') {
    const n = S.farm.animals.length
    $('#next').hidden = false
    $('#next').innerHTML = `<div class="what"><small>Our farm</small><p>${n ? `${n} friend${n === 1 ? '' : 's'}` : 'Ready for a first friend'}</p></div><div class="do"><button class="btn main" data-open="${n ? 'farm' : 'adopt'}">${I.paw}${n ? 'The barn' : 'Welcome one'}</button></div>`
  }
  if (at === 'play') {
    const n = S.play.toys.length
    $('#next').hidden = false
    $('#next').innerHTML = `<div class="what"><small>${esc(kidName())}'s playground</small><p>${n ? `${n} thing${n === 1 ? '' : 's'} to play on` : 'Pick her first toy'}</p></div><div class="do"><button class="btn main" data-open="toys">${I.star}Toys</button></div>`
  }
  const ours = more.card(at); if (ours) { $('#next').hidden = false; $('#next').innerHTML = ours }
  const cup = game.holding(), show = game.canSip() && (cup || game.me().sit)
  $('#sip').hidden = !show; $('#sip').innerHTML = `${I.cup}${isDish(cup) ? 'Take a bite' : 'Take a sip'}`
  $('#nav').innerHTML = [['quests', I.list, 'Quests', 0], ['calendar', I.cal, 'Calendar', more.invites()], ['outfits', I.shirt, 'Outfits', 0], ['island', I.map, 'Island', 0], ['mail', I.mail, 'Mail', S.unread]]
    .map(([k, i, name, c]) => `<button data-open="${k}" aria-label="${name}${c ? `, ${c} waiting` : ''}">${i}<span>${name}</span>${c ? `<em>${c > 99 ? '99+' : c}</em>` : ''}</button>`).join('')
}
let toastTimer, newsTimer
function toast(text) { const el = $('#toast'); el.textContent = text; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3800) }
function celebrate(z) {
  if (game.at() !== 'isle') go('isle')
  open(null); play('open'); const p = game.visit(z.id)
  for (const d of [400, 1100, 1900]) setTimeout(() => game.burst(p.x, 2.5, p.z, game.PARTY, 28), d)
  news('New on your island', z.name, z.text)
}
function news(small, name, text) {
  $('#toast').classList.remove('show'); const el = $('#news'); el.innerHTML = `<small>${small}</small><b>${name}</b><span>${text}</span>`; el.classList.add('show')
  clearTimeout(newsTimer); newsTimer = setTimeout(() => el.classList.remove('show'), 4600)
}

/* ---------- going places ---------- */
const here = (type = 'here') => tell({ type, ...game.me() })
function go(id) {
  const el = $('#veil'); clearTimeout(go.timer); el.classList.add('show'); play(id === 'home' || roomOf(id) || roomOf(game.at()) || id === 'quiet' || game.at() === 'home' || game.at() === 'quiet' ? 'door' : 'open')
  game.go(id); here(); hud(); go.timer = setTimeout(() => el.classList.remove('show'), 260)
}
function hold(item) { sips = 0; game.hold(item); here(); hud(); if (item) more.taste(item) }
function sip() {
  const cup = game.holding(); if (!game.sip()) return
  tell({ type: 'sip' }); if (!cup || ++sips < 5) return
  setTimeout(() => { if (game.holding() !== cup) return; hold(null); play('pop'); toast(isDish(cup) ? 'All gone. Delicious.' : 'All gone. That was lovely.') }, 1900)
}
function busyWith(mode, secs, item, then, face) { game.doing(mode, secs, then, item, face); tell({ type: 'doing', mode, left: secs, item }) }
const beast = (kind, coat, days) => still(`animal.${kind}.${coat}.${stageOf(days)}`, () => makeAnimal(kind, coat, stageOf(days)).root)
const animal = id => S.farm.animals.find(a => a.id === id)
const canGive = a => ANIMALS[a.kind].gives && a.days >= GROWN && a.gave !== S.farm.day
const kindName = a => a.days >= GROWN ? ANIMALS[a.kind].name : ANIMALS[a.kind].baby
const stock = () => `<div class="stock">${Object.entries(YIELD).map(([k, n]) => `<span><b>${S.farm.stock[k] || 0}</b> ${n.toLowerCase()}</span>`).join('')}</div>`
const needs = o => Object.entries(o).map(([k, n]) => `${n} ${n === 1 && k === 'egg' ? 'egg' : YIELD[k].toLowerCase()}`).join(', ')
const enough = o => Object.entries(o).every(([k, n]) => (S.farm.stock[k] || 0) >= n)
const kidName = () => S.family.kid?.name || 'She'
const VOICE = { hen: 'cluck', duck: 'duck', rabbit: 'hop', goat: 'goat', sheep: 'baa', cow: 'moo', donkey: 'neigh', camel: 'moo' }
const heldFoot = () => { const held = game.holding(); return Object.hasOwn(TREATS, held || '') ? `<div class="foot"><button class="btn soft" data-do="finish">Finish it</button><button class="btn main" data-do="hand">${game.mate.near() ? `Hand it to ${esc(mateName())}` : `Send it to ${esc(mateName())}`}</button></div>` : '' }

/* ---------- sheets ---------- */
function open(name) {
  if (sheet === 'setup' && !mine().name) return
  const had = sheet; sheet = name; sure = null
  if (name !== 'form') editing = null
  if (had === 'home') game.home(S.home)
  if ((had === 'room' || had === 'idea') && name !== 'room' && name !== 'idea') { R = { room: null, part: null, picks: {} }; game.tryOn(null); game.look(null) }
  if (had === 'outfits' || had === 'setup') { game.preview(mine()); for (const k of ['kid', 'cat']) if (S.family[k]) game.previewOf(k, S.family[k]) }
  document.body.classList.toggle('sheeted', !!name); draw()
  if (name) more.opened(name)
  if (name === 'mail' && S.unread) call('seen').then(n => { S = n; game.setState(S); hud() }).catch(() => {})
}
const head = (title, extra = '') => `<header><h2>${title}</h2>${extra}<button class="icon" data-open="" aria-label="Close">${I.close}</button></header>`
function dueText(t) {
  if (!t.due) return ''
  const d = new Date(t.due + 'T12:00'), days = Math.round((d - new Date(localDay() + 'T12:00')) / 864e5)
  const text = { '-1': 'Yesterday', 0: 'Today', 1: 'Tomorrow' }[days] || d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  return days < 0 && !t.done_at ? '<span>Whenever you can</span>' : `<span>${text}</span>`
}
function row(t) {
  const theirs = t.list === mateId(), canEdit = !t.done_at && (!theirs || t.created_by === S.me)
  const meta = [
    t.list === 'shared' ? `<span class="rw">${I.star}${S.reward.stars}</span>` : `<span class="rw">${I.pearl}${S.reward.pearls}</span>`,
    dueText(t), t.repeat !== 'none' ? `<span>${I.repeat}${t.repeat[0].toUpperCase() + t.repeat.slice(1)}</span>` : '',
    t.created_by !== S.me && !theirs ? `<span>from ${esc(mateName())}</span>` : '',
    t.done_by && t.list === 'shared' ? `<span>${t.done_by === S.me ? 'you' : esc(mateName())} did it</span>` : '',
  ].join('')
  const box = theirs || (t.done_at && t.series) ? `<span class="tick theirs ${t.done_at ? 'on' : ''}">${t.done_at ? I.check : ''}</span>`
    : `<button class="tick ${t.done_at ? 'on' : ''}" data-do="${t.done_at ? 'undo' : 'complete'}" data-id="${t.id}" aria-label="${t.done_at ? 'Undo' : 'Finish'}: ${esc(t.title)}">${I.check}</button>`
  const words = `<b dir="auto">${esc(t.title)}</b><span class="meta">${meta}</span>`
  return `<li class="${t.done_at ? 'done' : ''}">${box}${canEdit ? `<button class="words" data-do="edit" data-id="${t.id}" aria-label="Edit: ${esc(t.title)}">${words}</button>` : `<div class="words">${words}</div>`}</li>`
}
const dots = (name, from, value, of) => `<div class="pick dots">${Object.entries(from).map(([k, o]) => { const [label, c, d] = of(k, o); return `<label><input type="radio" name="${name}" value="${k}" ${value === k ? 'checked' : ''} aria-label="${label}"><span style="--c:${c}${d ? `;--d:${d}` : ''}"></span></label>` }).join('')}</div>`
const radios = (name, value, opts) => `<div class="pick">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${String(value) === String(v) ? 'checked' : ''}><span dir="auto">${l}</span></label>`).join('')}</div>`
const SHEETS = {
  quests() {
    const id = listId(tab), all = order(id), done = S.tasks.filter(t => t.done_at && t.list === id).sort((a, b) => a.done_at < b.done_at ? 1 : -1)
    const part = (name, l) => l.length ? `<h3>${name}</h3><ul class="quests">${l.map(row).join('')}</ul>` : ''
    const empty = { mine: 'Nothing on your list. Finishing your own quests earns pearls for outfits.', mate: `Nothing on this list. Add one for ${esc(mateName())} and it lands in their ledger.`, shared: 'No shared quests yet. Either of you can finish these, and each one earns stars that grow the island.' }[tab]
    return head('Quests', `<button class="btn main small" data-do="add">${I.plus}Add</button>`) + `<div class="tabs" role="tablist">${[['mine', 'Mine'], ['mate', mateName()], ['shared', 'Shared']].map(([k, n]) => `<button role="tab" aria-selected="${tab === k}" data-tab="${k}"><span dir="auto">${esc(n)}</span></button>`).join('')}</div>
      <div class="body">${all.length ? '' : `<p class="empty">${empty}</p>`}${part('Now', all.filter(isNow))}${part('Coming up', all.filter(t => !isNow(t)))}${part('Done this week', done)}</div>`
  },
  form() {
    const d = draft, again = editing && d.series
    return head(editing ? 'Edit quest' : 'New quest') + `<form class="body" id="quest">
      <label class="field">What needs doing?<input name="title" dir="auto" maxlength="160" required value="${esc(d.title)}" autocomplete="off" enterkeyhint="done"></label>
      ${editing ? '' : `<fieldset><legend>Whose list?</legend>${radios('list', d.list, [[S.me, 'Mine'], [mateId(), esc(mateName())], ['shared', 'Shared']])}</fieldset>
      <fieldset><legend>Repeats</legend>${radios('repeat', d.repeat, [['none', 'Once'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['fortnightly', 'Every 2 weeks'], ['monthly', 'Monthly']])}</fieldset>`}
      ${again ? `<p class="lead">This one repeats ${esc(d.repeat)}. A new name applies from now on.</p>` : `<label class="field">Day (optional)<input type="date" name="due" value="${esc(d.due)}"></label>`}
      <div class="foot">${editing ? `<button type="button" class="btn soft" data-do="delete" data-id="${editing}">${again ? 'Stop repeating' : 'Delete'}</button>` : ''}<button class="btn main">${editing ? 'Save changes' : 'Add quest'}</button></div></form>`
  },
  parcel() {
    const who = p => p.by === S.me ? 'You' : p.by ? esc(mateName()) : 'Someone'
    return head('While you were away') + `<div class="body"><p class="lead">Finished in the ledger, and counted here too.</p><ul class="letters">${S.parcel.map(p => `<li><span class="badge">${p.to ? I.pearl : I.star}</span><div><p dir="auto">${esc(p.title)}</p><small>${who(p)} · ${p.to ? `${p.amount} pearls${p.to === S.me ? '' : ` for ${esc(mateName())}`}` : stars(p.amount)}</small></div></li>`).join('')}</ul></div>`
  },
  outfits() {
    const p = mine()
    return head('Outfits', `<span class="chip">${I.pearl}<b>${p.pearls}</b></span>`) + `<div class="tabs" role="tablist">${[['hat', 'Hats'], ['body', 'Clothes'], ['back', 'Extras']].map(([k, n]) => `<button role="tab" aria-selected="${slot === k}" data-slot="${k}">${n}</button>`).join('')}</div>
      <div class="body">${[[true, 'One of a kind'], [false, 'Everyday']].map(([sp, title]) => `<h3>${title}</h3><div class="grid ${sp ? 'rare' : ''}">${S.items.filter(i => i.slot === slot && !!i.special === sp && (!i.gift || p.owned.includes(i.id))).map(i => {
        const own = p.owned.includes(i.id), on = p.equipped[i.slot] === i.id, trying = sure === i.id
        return `<button class="item ${on ? 'on' : ''} ${trying ? 'trying' : ''}" data-do="${own ? 'wear' : 'buy'}" data-item="${i.id}" aria-label="${esc(i.name)}, ${on ? 'wearing, tap to take off' : own ? 'owned, tap to wear' : trying ? `tap again to buy for ${i.price} pearls` : `${i.price} pearls, tap to try on`}"><img alt="" src="${picture({ look: p.look, equipped: { [i.slot]: i.id } }, i.slot)}"><b>${esc(i.name)}</b><small>${on ? 'Wearing' : own ? 'Yours' : trying ? (i.price > p.pearls ? `${i.price - p.pearls} more pearls` : `Buy for ${i.price}`) : `${I.pearl}${i.price}`}</small></button>`
      }).join('')}</div>`).join('')}</div>`
  },
  island() {
    const at = game.at(), isle = { id: 'isle', stars: 0, name: 'Our island', text: 'Back to the garden' }
    return head('Island', `<span class="chip">${I.star}<b>${S.stars}</b></span>`) + `<div class="body">${more.shortcuts()}<h3>Places</h3><ul class="zones">${[isle, ...PLACES].map(p => {
      const on = S.stars >= p.stars, now = at === p.id || (p.id === 'squ' && at === 'quiet') || (p.id === 'newhouse' && !!roomOf(at))
      return `<li class="${on ? 'on' : ''}"><span class="badge">${on ? I.boat : I.lock}</span><div><b>${p.name}</b><span>${on ? p.text : `${stars(p.stars - S.stars)} to go`}</span></div>${now ? '<small>You are here</small>' : on ? `<button class="btn soft small" data-do="go" data-place="${p.id}" aria-label="Go to ${p.name}">Go</button>` : ''}</li>`
    }).join('')}</ul><a class="btn soft away" href="/">Back to the calendar</a><h3>In the garden</h3><p class="lead">Finish shared quests to earn stars and grow the island.</p><ul class="zones">${ZONES.map(z => {
      const on = S.stars >= z.stars
      return `<li class="${on ? 'on' : ''}"><span class="badge">${on ? I.check : I.lock}</span><div><b>${z.name}</b><span>${on ? z.text : `${stars(z.stars - S.stars)} to go`}</span></div>${on ? `<button class="btn soft small" data-do="visit" data-zone="${z.id}" aria-label="Look at ${z.name}">Look</button>` : ''}</li>`
    }).join('')}</ul></div>`
  },
  mail() {
    const say = { note: m => esc(m.body), hug: () => 'Sent you a hug', drink: m => `Made you ${TREATS[m.body]?.a || 'a treat'}` }, icon = { note: I.mail, hug: I.heart, drink: I.cup }
    const when = at => { const m = Math.floor((Date.now() - new Date(at)) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }
    return head('Mail') + `<form id="note"><input name="body" dir="auto" maxlength="280" placeholder="Write to ${esc(mateName())}" aria-label="Note to ${esc(mateName())}" autocomplete="off" enterkeyhint="send"><button class="btn main">Send</button><button type="button" class="btn soft hug" data-do="hug" aria-label="Send a hug">${I.heart}</button></form>
      <div class="body">${S.mail.length ? `<ul class="letters">${S.mail.map(m => `<li class="${m.kind}"><span class="badge">${icon[m.kind]}</span><div><p dir="auto">${say[m.kind](m)}</p><small>${esc(mateName())} · ${when(m.at)}</small></div></li>`).join('')}</ul>` : `<p class="empty">No mail yet. Notes and hugs from ${esc(mateName())} arrive here.</p>`}</div>`
  },
  coffee() {
    const held = game.holding(), foot = heldFoot()
    return head('Coffee bar') + `<div class="body"><div class="menu">${Object.entries(DRINKS).map(([k, d]) => `<button class="item ${held === k ? 'on' : ''}" data-do="brew" data-drink="${k}"><img alt="" src="${picture({ look: mine().look, equipped: { back: k } }, 'back')}"><b>${d.name}</b></button>`).join('')}</div>
      ${foot || '<p class="lead small">Pick one and it is made for you.</p>'}</div>`
  },
  farm() {
    const F = S.farm, l = F.animals, hungry = l.some(a => a.fed !== F.day), ready = l.some(canGive)
    return head('Our farm', `<span class="chip">${I.pearl}<b>${mine().pearls}</b></span>`) + `<div class="body">${stock()}
      ${l.length ? `<div class="pair wide"><button class="btn main" data-do="feed" ${hungry ? '' : 'disabled'}>${hungry ? 'Feed everyone' : 'Everyone has eaten'}</button><button class="btn soft" data-do="gather" ${ready ? '' : 'disabled'}>${ready ? 'Collect' : 'Nothing to collect'}</button></div>
      <ul class="zones herd">${l.map(a => { const left = GROWN - a.days
        return `<li class="on"><img alt="" src="${beast(a.kind, a.coat, a.days)}"><div><b dir="auto">${esc(a.name)}</b><span>${kindName(a)}${left > 0 ? `, grown after ${left} more feed${left === 1 ? '' : 's'}` : ''}</span></div><button class="btn soft small" data-do="meet" data-id="${esc(a.id)}" aria-label="Visit ${esc(a.name)}">Visit</button></li>` }).join('')}</ul>` : '<p class="empty">The barn is warm and waiting. Your first friend is a present.</p>'}
      <button class="btn soft away" data-open="adopt">${I.plus}Welcome a new friend</button></div>`
  },
  toys() {
    const own = S.play.toys, free = !own.length
    return head(`Toys for ${esc(kidName())}`, `<span class="chip">${I.pearl}<b>${mine().pearls}</b></span>`) + `<div class="body"><p class="lead">${free ? 'Her first toy is a present. What would she like?' : 'Whichever of you gets it, it is hers for good.'}</p><ul class="zones herd">${Object.entries(TOYS).map(([id, o]) => { const on = own.includes(id), short = !free && o.price > mine().pearls
      return `<li class="on"><img alt="" src="${still('toy.' + id, () => toyModel(id))}"><div><b>${o.name}</b><span>${o.text}</span></div>${on ? `<button class="btn soft small" data-do="playOn" data-toy="${id}" aria-label="Play on the ${o.name.toLowerCase()}">Play</button>` : `<button class="btn main small" data-do="toy" data-toy="${id}" ${short ? 'disabled' : ''} aria-label="${o.name}, ${free ? 'a present' : `${o.price} pearls`}">${free ? 'Choose' : `${I.pearl}${o.price}`}</button>`}</li>` }).join('')}</ul></div>`
  },
  adopt() {
    const l = S.farm.animals, k = adopt.kind, A = k && ANIMALS[k], free = !l.length, short = k && !free && A.price > mine().pearls
    if (!k) return head('A new friend', `<span class="chip">${I.pearl}<b>${mine().pearls}</b></span>`) + `<div class="body">${l.length >= MAX_ANIMALS ? '<p class="empty">The farm is full. Everyone has a cosy spot.</p>' : `<p class="lead">${free ? 'The first one is a present. Who will it be?' : 'They arrive as babies and grow as you both look after them.'}</p><div class="grid">${Object.entries(ANIMALS).map(([id, a]) => `<button class="item" data-do="choose" data-kind="${id}"><img alt="" src="${beast(id, a.coats[0], 0)}"><b>${a.name}</b><small>${free ? 'A present' : `${I.pearl}${a.price}`}</small></button>`).join('')}</div>`}</div>`
    return head(A.name) + `<form class="body" id="adopt"><div class="grid">${A.coats.map(c => `<button type="button" class="item ${adopt.coat === c ? 'on' : ''}" data-do="coat" data-coat="${c}" aria-label="${c}" aria-pressed="${adopt.coat === c}"><img alt="" src="${beast(k, c, 0)}"></button>`).join('')}</div>
      <label class="field">Name<input name="name" dir="auto" maxlength="20" required value="${esc(adopt.name || '')}" autocomplete="off" enterkeyhint="done"></label>
      <p class="lead small">${A.gives ? `Grown up, ${A.name === 'Sheep' ? 'they give wool' : A.gives === 'egg' ? 'they lay eggs' : 'they give milk'}.` : ''}${A.ride ? ' You can ride them round the field.' : ''}${!A.gives && !A.ride ? 'Just for cuddles.' : ''}</p>
      <div class="foot"><button type="button" class="btn soft" data-do="choose">Back</button><button class="btn main" ${short ? 'disabled' : ''}>${free ? 'Welcome home' : short ? `${A.price - mine().pearls} more pearls` : `Welcome home, ${A.price} pearls`}</button></div></form>`
  },
  animal() {
    const a = animal(pet), A = ANIMALS[a.kind], left = GROWN - a.days, fed = a.fed === S.farm.day
    return head(esc(a.name)) + `<div class="body"><div class="friend"><img alt="" src="${beast(a.kind, a.coat, a.days)}"><div><b>${kindName(a)}</b><span>${left > 0 ? `Grown after ${left} more day${left === 1 ? '' : 's'} of feeding` : A.gives ? `Gives ${YIELD[A.gives].toLowerCase()} once a day` : 'All grown up'}</span><i class="bar"><i style="width:${Math.min(1, a.days / GROWN) * 100}%"></i></i></div></div>
      <div class="menu four"><button class="btn main" data-do="feed" data-id="${esc(a.id)}" ${fed ? 'disabled' : ''}>${fed ? 'Has eaten' : 'Feed'}</button><button class="btn soft" data-do="stroke">Pet</button>${A.gives ? `<button class="btn soft" data-do="gather" data-id="${esc(a.id)}" ${canGive(a) ? '' : 'disabled'}>${a.days < GROWN ? 'Still little' : canGive(a) ? `Collect ${YIELD[A.gives].toLowerCase()}` : 'Tomorrow'}</button>` : ''}${A.ride ? `<button class="btn soft" data-do="ride" ${left > 0 ? 'disabled' : ''}>${left > 0 ? 'Too little to ride' : 'Ride'}</button>` : ''}</div>
      <form id="rename" class="line"><input name="name" dir="auto" maxlength="20" required value="${esc(a.name)}" aria-label="Name" autocomplete="off" enterkeyhint="done"><button class="btn soft">Rename</button></form></div>`
  },
  cook() {
    const held = game.holding()
    return head('From the farm') + `<div class="body">${stock()}<div class="menu">${Object.entries(FOODS).map(([k, f]) => `<button class="item ${held === k ? 'on' : ''}" data-do="cook" data-food="${k}" ${enough(f.needs) ? '' : 'disabled'}><img alt="" src="${picture({ look: mine().look, equipped: { back: k } }, 'back')}"><b>${f.name}</b><small>${needs(f.needs)}</small></button>`).join('')}</div>${heldFoot()}
      <h3>From wool</h3><ul class="zones">${Object.entries(KEEPSAKES).map(([k, o]) => { const done = S.farm.made.includes(k); return `<li class="on ${done ? '' : 'todo'}"><span class="badge">${done ? I.check : I.heart}</span><div><b>${o.name}</b><span>${done ? o.text : needs(o.needs)}</span></div>${done ? '<small>Made</small>' : `<button class="btn soft small" data-do="make" data-item="${k}" ${enough(o.needs) ? '' : 'disabled'}>Make</button>`}</li>` }).join('')}</ul></div>`
  },
  home() {
    const names = { wall: 'Walls', floor: 'Floor', sofa: 'Sofa', rug: 'Rug' }, lights = { day: 'Daylight', warm: 'Warm', rosy: 'Rosy', stars: 'Fairy lights' }
    return head('Decorate') + `<form class="body" id="decorate">${Object.entries(names).map(([k, n]) => `<fieldset><legend>${n}</legend><div class="pick dots">${Object.entries(HOME[k]).map(([v, c]) => `<label><input type="radio" name="${k}" value="${v}" ${draft[k] === v ? 'checked' : ''} aria-label="${v}"><span style="--c:${c}"></span></label>`).join('')}</div></fieldset>`).join('')}
      <fieldset><legend>Lights</legend><div class="wrap">${radios('light', draft.light, Object.entries(lights))}</div></fieldset><div class="foot"><button class="btn main">Save</button></div></form>`
  },
  reno() {
    const rooms = S.renovation?.rooms, ideas = S.renovation?.ideas || [], at = game.at()
    return head('Our new house', `<span class="chip">${I.brick}<b>${S.bricks}</b></span>`) + `<div class="body"><p class="lead">Start in any room you like. Every quest either of you finishes brings ${BRICKS === 1 ? 'a brick' : bricks(BRICKS)}.</p>
      <ul class="zones">${ROOMS.map(r => { const n = doneIn(rooms, r.id), full = n === r.parts.length
        return `<li class="on ${full ? '' : 'todo'}"><span class="badge">${full ? I.check : I.roller}</span><div><b>${esc(r.name)}</b><span>${full ? 'Finished. Change anything, any time' : n ? `${n} of ${r.parts.length} done` : 'Ready when you are'}</span><i class="bar"><i style="width:${n / r.parts.length * 100}%"></i></i></div>${at === r.id ? '<small>You are here</small>' : `<button class="btn soft small" data-do="go" data-place="${r.id}" aria-label="Go to ${esc(r.name)}">Go in</button>`}</li>` }).join('')}</ul>
      <h3>Ideas for the real house</h3>${ideas.length ? `<ul class="ideas">${ideas.map(i => `<li><div><b>${esc(roomOf(i.room)?.name)}</b><small>${i.by === S.me ? 'you' : esc(mateName())}, ${new Date(i.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</small></div>${chosen(i.room, i.picks)}${i.note ? `<p dir="auto">${esc(i.note)}</p>` : ''}<div class="pair"><button class="btn soft small" data-do="showIdea" data-id="${esc(i.id)}">See it in the room</button><button class="btn soft small" data-do="dropIdea" data-id="${esc(i.id)}">Remove</button></div></li>`).join('')}</ul>` : '<p class="lead">When you like how a room looks, save it here to use for the real one.</p>'}</div>`
  },
  room() {
    const { room: id, part } = R, r = roomOf(id), p = partOf(id, part), built = S.renovation?.rooms?.[id] || {}, sel = R.picks[part] || built[part]
    const like = (who, o) => S.renovation?.likes?.[who]?.[`${id}.${part}`] === o
    const liked = o => like(S.me, o) && like(mateId(), o) ? 'You both love it' : like(S.me, o) ? 'You like it' : like(mateId(), o) ? `${esc(mateName())} likes it` : ''
    const short = p.cost - S.bricks, say = !sel ? 'Pick one to try it' : sel === built[part] ? 'In place' : built[part] ? 'Change it, free' : short > 0 ? `${bricks(short)} to go` : `Put it in, ${bricks(p.cost)}`
    return head(esc(r.name), `<button class="chip" data-open="reno" aria-label="${bricks(S.bricks)}. All rooms">${I.brick}<b>${S.bricks}</b></button>`) + `<div class="parts" role="tablist">${r.parts.map(q => `<button role="tab" aria-selected="${q.id === part}" data-do="part" data-part="${q.id}">${q.name}${R.picks[q.id] && R.picks[q.id] !== built[q.id] ? '<i class="dot" title="Trying"></i>' : built[q.id] ? I.check : ''}</button>`).join('')}</div>
      <div class="body"><div class="grid finishes">${p.options.map(o => `<button class="item ${sel === o ? 'on' : ''}" data-do="try" data-option="${o}" aria-pressed="${sel === o}"><img alt="" src="${look(id, part, o)}"><b>${optionName(o)}</b>${liked(o) ? `<small class="liked">${I.heart}${liked(o)}</small>` : built[part] === o ? '<small>In place</small>' : ''}</button>`).join('')}</div></div>
      <div class="foot dock"><button class="btn soft round ${sel && like(S.me, sel) ? 'loved' : ''}" data-do="like" aria-label="${sel && like(S.me, sel) ? 'Take back your heart' : 'I like this one'}" ${sel ? '' : 'disabled'}>${I.heart}</button><button class="btn soft round" data-do="keep" aria-label="Save this look for the real house">${I.book}</button><button class="btn main" data-do="build" ${!sel || sel === built[part] ? 'disabled' : ''}>${say}</button></div>`
  },
  idea() {
    return head('Save this look') + `<form class="body" id="idea"><p class="lead">Kept with your ideas for the real ${esc(roomOf(R.room).name.replace(/^Yusr's room$/, 'room for Yusr').toLowerCase().replace('yusr', 'Yusr'))}.</p>${chosen(R.room, shown())}<label class="field">Note (optional)<input name="note" dir="auto" maxlength="200" placeholder="Shop, price, size" autocomplete="off" enterkeyhint="done"></label><div class="foot"><button type="button" class="btn soft" data-do="back">Back</button><button class="btn main">Save</button></div></form>`
  },
  setup() {
    const d = draft, first = !mine().name, F = S.family, kid = who === 'kid'
    const tabs = [['me', 'You'], F.kid && ['kid', F.kid.name], F.cat && ['cat', F.cat.name]].filter(Boolean)
    const words = k => radios(k, d[k], Object.entries(PERSON[k]).map(([v, o]) => [v, o[0]])), tint = k => dots(k, PERSON[k], d[k], (v, o) => [o[0], o[1], o[2]])
    const wear = (k, title) => { const l = S.items.filter(i => i.slot === k && S.kidItems.includes(i.id)); return l.length ? `<fieldset><legend>${title}</legend><div class="wrap">${radios(k, d[k] || '', [['', 'None'], ...l.map(i => [i.id, esc(i.name)])])}</div></fieldset>` : '' }
    return (first ? '<header><h2>Welcome to your island</h2></header>' : head(who === 'me' ? 'Your character' : esc(F[who].name))) + (first || tabs.length < 2 ? '' : `<div class="tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" aria-selected="${who === k}" data-who="${k}"><span dir="auto">${esc(n)}</span></button>`).join('')}</div>`) + `<form class="body" id="profile" data-hair="${d.hair}" data-cut="${d.cut}">
      ${who === 'me' ? `<label class="field">Your name<input name="name" dir="auto" maxlength="20" required value="${esc(d.name)}" autocomplete="off" enterkeyhint="done"></label>
` : ''}${who === 'cat' ? `<fieldset><legend>Fur</legend>${dots('color', COLORS, d.color, (k, c) => [FUR[k], c[0], c[2]])}</fieldset>
      <fieldset><legend>Markings</legend><div class="wrap">${radios('pattern', d.pattern || 'plain', Object.entries(LOOKS.pattern))}</div></fieldset>
      <fieldset><legend>Eyes</legend>${dots('eyes', LOOKS.eyes, d.eyes || 'dark', (k, c) => [`${k} eyes`, c])}</fieldset>
      <fieldset><legend>Ears</legend>${radios('ears', d.ears || 'up', Object.entries(LOOKS.ears))}</fieldset>` : `
      <fieldset><legend>Skin</legend>${tint('skin')}</fieldset>
      <fieldset><legend>Hair</legend><div class="wrap">${words('hair')}</div></fieldset>
      <fieldset class="locks"><legend>Hair colour</legend>${tint('shade')}</fieldset>
      <fieldset class="veils"><legend>Hijab colour</legend>${tint('veil')}</fieldset>
      ${kid ? '' : `<fieldset><legend>Beard</legend><div class="wrap">${words('beard')}</div></fieldset>`}
      <fieldset><legend>Eyes</legend>${tint('iris')}</fieldset>
      <fieldset><legend>Everyday clothes</legend>${words('cut')}<div class="gap"></div>${tint('tone')}</fieldset>`}
      ${kid ? `${wear('hat', 'Hat')}${wear('body', 'Clothes')}${wear('back', 'Extras')}<p class="lead small">She can borrow anything either of you owns.</p><button type="button" class="btn soft" data-do="match">Dress her like me</button>` : ''}
      <div class="foot">${first || who !== 'me' ? '' : `<button type="button" class="btn soft" data-do="mute">Sound: ${isMuted() ? 'off' : 'on'}</button>`}<button class="btn main">${first ? 'Step onto the island' : 'Save'}</button></div></form>`
  },
}
/** What a choice looks like: its real pattern, or the piece itself. */
const look = (room, part, o) => FINISH[o] ? swatch(o) : still(`${room}.${part}.${o}`, () => model(room, part, o))
const shown = () => ({ ...S.renovation?.rooms?.[R.room], ...R.picks })
const chosen = (room, picks) => `<ul class="chosen">${(roomOf(room)?.parts || []).filter(p => picks[p.id]).map(p => `<li><img alt="" src="${look(room, p.id, picks[p.id])}"><span><small>${p.name}</small>${optionName(picks[p.id])}</span></li>`).join('')}</ul>`
function draw() {
  const el = $('#sheet')
  if (!sheet) { el.classList.remove('open'); el.inert = true; return game.setPortrait(false, 0) }
  const same = el.dataset.name === sheet, y = same ? el.querySelector('.body')?.scrollTop : 0
  el.dataset.name = sheet; el.innerHTML = SHEETS[sheet](); el.inert = false; el.classList.add('open')
  el.querySelector('.body').scrollTop = y || 0
  const tabs = el.querySelector('.parts'), now = tabs?.querySelector('[aria-selected=true]'); if (now) tabs.scrollLeft = now.offsetLeft - (tabs.clientWidth - now.offsetWidth) / 2
  const pose = sheet === 'outfits' || sheet === 'setup'
  game.setPortrait(pose && (sheet === 'setup' ? who : 'me'), innerWidth < 700 ? el.offsetHeight : 1, sheet === 'outfits' && slot === 'back' && !!(sure || mine().equipped.back) && !HELD.includes(sure || mine().equipped.back))
}

/* ---------- actions ---------- */
const DO = {
  async complete({ id }) {
    const had = [S.stars, mine().pearls, S.bricks]
    if (!await act('complete', { id })) return
    play('done'); game.cheer(); tell({ type: 'cheer' }); unpack()
    const [s, p] = [S.stars - had[0], mine().pearls - had[1]], won = s > 0 ? `+${stars(s)}` : p > 0 ? `+${p} pearls` : '', brick = S.bricks - had[2]
    if (won && brick > 0) setTimeout(() => toast(`And ${brick === 1 ? 'a brick' : bricks(brick)} for the new house.`), sheet ? 2200 : 900)
    sheet || !won ? toast(`Done! ${won}`) : game.floatText(won)
  },
  async undo({ id }) { if (await act('undo', { id })) toast('Moved back to the list.') },
  rest() { resting = true; play('tap'); hud(); toast('Put away. Your quests are in the list whenever you want them.') },
  match() { const e = mine().equipped; for (const k of ['hat', 'body', 'back']) draft[k] = S.kidItems.includes(e[k]) ? e[k] : ''; play('pop'); game.previewOf('kid', { ...coatOf(draft), equipped: { hat: draft.hat, body: draft.body, back: draft.back } }); $('#sheet').dataset.name = ''; draw() },
  skip() { skip++; play('tap'); hud() },
  add() {
    draft = { title: '', list: sheet === 'quests' ? listId(tab) : S.me, repeat: 'none', due: '' }; open('form')
    if (matchMedia('(hover:hover)').matches) $('#quest').title.focus()
  },
  edit({ id }) { const t = S.tasks.find(q => q.id === id); if (!t) return; draft = { ...t, due: t.due || '' }; editing = id; open('form') },
  async delete({ id }, b) {
    if (sure !== id) { sure = id; b.textContent = draft.series ? 'Tap again to stop' : 'Tap again to delete'; return }
    if (await act('delete', { id, series: draft.series })) { open('quests'); toast(draft.series ? 'It will not come back.' : 'Quest deleted.') }
  },
  async buy({ item }) {
    const i = S.items.find(q => q.id === item)
    if (sure !== item || i.price > mine().pearls) { play('pop'); sure = item; game.preview({ ...mine(), equipped: { ...mine().equipped, [i.slot]: item } }); return draw() }
    sure = null; if (await act('buy', { item })) { play('buy'); game.cheer(); toast(`${i.name} is yours.`) }
  },
  async wear({ item }) { sure = null; if (await act('wear', { item })) play('pop') },
  go({ place }) { open(null); go(place) },
  room({ room, part }) { // the next thing to do, unless a piece was tapped
    const r = roomOf(room), done = S.renovation?.rooms?.[room] || {}
    R = { room, part: part || (r.parts.find(p => !done[p.id]) || r.parts[0]).id, picks: {} }; play('tap'); open('room'); game.look(room, R.part)
  },
  part({ part }) { R.part = part; play('tap'); game.look(R.room, part); $('#sheet').dataset.name = ''; draw() },
  try({ option }) { R.picks[R.part] = option; play('pop'); game.tryOn(R); draw() },
  async like() { const o = shown()[R.part]; if (!o) return; const had = S.renovation?.likes?.[S.me]?.[`${R.room}.${R.part}`] === o; if (await act('like', { room: R.room, part: R.part, option: o }) && !had) { play('hug'); if (S.renovation.likes?.[mateId()]?.[`${R.room}.${R.part}`] === o) toast('You both love this one.') } },
  async build() {
    const { room, part } = R, option = shown()[part], p = partOf(room, part), short = p.cost - S.bricks, done = !!S.renovation?.rooms?.[room]?.[part]
    if (!done && short > 0) { play('no'); return toast('Try as much as you like. Finished quests bring the bricks.') }
    if (await act('renovate', { room, part, option })) { delete R.picks[part]; game.tryOn(R); play('buy'); draw(); const v = p.look; game.burst(v[0], v[1] + .4, v[2] + .6, game.PARTY, 26); if (!isFinished(S.renovation.rooms, room)) toast(done ? `${p.name} changed.` : `${p.name} done. It looks lovely.`) }
  },
  keep() { if (!Object.keys(shown()).length) return toast('Try something in the room first, then save it.'); play('tap'); open('idea') },
  back() { play('tap'); open('room') },
  showIdea({ id }) { const i = S.renovation.ideas.find(q => q.id === id); if (!i) return; if (game.at() !== i.room) go(i.room); DO.room({ room: i.room, part: Object.keys(i.picks)[0] }); R.picks = { ...i.picks }; game.tryOn(R); draw() },
  async dropIdea({ id }, b) { if (sure !== id) { sure = id; b.textContent = 'Tap again to remove'; return } sure = null; if (await act('idea-drop', { id })) toast('Removed.') },
  brew({ drink }) {
    play('brew'); hold(drink); game.steam(DRINKS[drink].steam); toast(`${DRINKS[drink].name}, just how you like it.`); draw()
  },
  finish() { open(null); sips = 4; sip() },
  sip() { sip() },
  playOn({ toy }) { open(null); if (game.at() !== 'play') go('play'); game.goNook('toy:' + toy) },
  async toy({ toy }, b) {
    if (S.play.toys.length && sure !== toy) { sure = toy; play('tap'); b.textContent = `Buy for ${TOYS[toy].price}`; return }
    sure = null; if (!await act('toy-buy', { toy })) return
    play('open'); open(null); if (game.at() !== 'play') go('play'); game.cheer(); toast(`${TOYS[toy].name} for ${kidName()}!`); setTimeout(() => game.goNook('toy:' + toy), 1200)
  },
  meet({ id }) { pet = id; play(VOICE[animal(id).kind]); open('animal') },
  choose({ kind }) { adopt = { kind: kind || null, coat: kind ? ANIMALS[kind].coats[0] : null, name: $('#adopt')?.name.value || '' }; play('tap'); $('#sheet').dataset.name = ''; draw() },
  coat({ coat }) { adopt.coat = coat; adopt.name = $('#adopt').name.value; play('pop'); draw() },
  async feed({ id }) {
    const some = S.farm.animals.filter(a => (!id || a.id === id) && a.fed !== S.farm.day), small = some.map(a => [a.id, stageOf(a.days)])
    if (!await act('farm-feed', id ? { id } : {})) return
    play('munch'); for (const a of some) { game.animal('feed', a.id); tell({ type: 'animal', id: a.id, kind: 'feed' }) }
    const grew = small.map(([q, was]) => [animal(q), was]).filter(([a, was]) => stageOf(a.days) > was)
    if (grew.length) { play('open'); toast(`${grew.map(([a]) => a.name).join(' and ')} grew a little today.`) } else toast(some.length === 1 ? `${some[0].name} loved that.` : 'Happy tummies, all of them.')
  },
  async gather({ id }) {
    const was = { ...S.farm.stock }; if (!await act('farm-gather', id ? { id } : {})) return
    const got = Object.keys(YIELD).map(k => [k, (S.farm.stock[k] || 0) - (was[k] || 0)]).filter(([, n]) => n > 0)
    play('buy'); if (id) game.animal('pet', id, 'star'); toast(got.length ? `+${got.map(([k, n]) => `${n} ${n === 1 && k === 'egg' ? 'egg' : YIELD[k].toLowerCase()}`).join(', ')}` : 'Nothing new just now.')
  },
  stroke() { const a = animal(pet); play(VOICE[a.kind]); game.animal('pet', pet, 'love'); tell({ type: 'animal', id: pet, kind: 'love' }) },
  ride() { const a = animal(pet); open(null); game.sitAt('ride:' + a.id) },
  async cook({ food }) {
    if (!await act('farm-cook', { food })) return
    open(null); hold(null); play('brew'); busyWith('stir', 2.6, 'whisk', () => { hold(food); play('done'); game.steam('#fff4e3'); toast(`${FOODS[food].name}, still warm.`) })
  },
  async make({ item }) { if (await act('farm-make', { item })) { play('buy'); game.cheer(); toast(`${KEEPSAKES[item].name} is waiting at home.`) } },
  async hand() {
    const d = game.holding(), near = game.mate.near()
    if (near) { hold(null); tell({ type: 'drink', drink: d }); game.mate.hold(d); play('hug'); game.mate.hearts(); open(null); return toast(`${mateName()} has ${TREATS[d].a}.`) }
    if (await act('mail', { kind: 'drink', body: d })) { hold(null); play('hug'); open(null); toast(`${TREATS[d].name} is waiting for ${mateName()}.`) }
  },
  visit({ zone }) { open(null); if (game.at() !== 'isle') go('isle'); game.visit(zone); play('tap') },
  async hug() { if (await act('mail', { kind: 'hug' })) { play('hug'); game.hearts(); game.mate.hearts(); tell({ type: 'hug' }); toast(`Hug sent to ${mateName()}.`) } },
  mute(_, b) { toggleMute(); play('tap'); b.textContent = `Sound: ${isMuted() ? 'off' : 'on'}` },
}
const KEEP = ['planNew', 'surprise', 'arcade'] // half-written things are never redrawn under someone's fingers
const more = makeExtras({ esc, I, head, radios, act, toast, news, open, draw, play, hold, tell, busyWith, still, row, go, hud, localDay, mateName, mateId, heldFoot, send: call, state: () => S, game: () => game, sheet: () => sheet, busy: v => v === undefined ? busy : busy = v,
  async quiet(action, data) { if (busy) return; busy = true; version++; try { take(await call(action, data)) } catch { /* next time */ } finally { busy = false } } })
Object.assign(SHEETS, more.SHEETS); Object.assign(DO, more.DO)
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !S) return
  const d = b.dataset
  if (d.do) DO[d.do](d, b)
  else if ('open' in d) { play('tap'); open(d.open === sheet ? null : d.open || null) }
  else if (d.tab) { tab = d.tab; play('tap'); $('#sheet').dataset.name = ''; draw() }
  else if (d.slot) { slot = d.slot; sure = null; game.preview(mine()); play('tap'); $('#sheet').dataset.name = ''; draw() }
  else if ('settings' in d) { who = 'me'; draft = flat(mine()); open('setup') }
  else if (d.who) { who = d.who; draft = flat(who === 'me' ? mine() : S.family[who]); play('tap'); $('#sheet').dataset.name = ''; draw() }
})
document.addEventListener('input', e => {
  const f = e.target.form; if (e.target.dataset.fil) more.colour(e.target.dataset.fil)
  if (f?.id === 'decorate') { Object.assign(draft, Object.fromEntries(new FormData(f))); game.home(draft) }
  if (f?.id === 'profile') { Object.assign(draft, Object.fromEntries(new FormData(f))); f.dataset.hair = draft.hair; f.dataset.cut = draft.cut
    who === 'me' ? game.preview({ ...coatOf(draft), equipped: mine().equipped }) : game.previewOf(who, { ...coatOf(draft), equipped: { hat: draft.hat, body: draft.body, back: draft.back } }) }
})
document.addEventListener('submit', async e => {
  if (e.target.method === 'dialog') return
  e.preventDefault(); const f = e.target; if (!S) return begin()
  const d = Object.fromEntries(new FormData(f))
  document.activeElement?.blur()
  if (more.SUBMIT[f.id]) return more.SUBMIT[f.id](d, f)
  if (f.id === 'quest') {
    if (!d.title.trim()) return toast('Write what needs doing first.')
    const was = editing, list = was ? draft.list : d.list
    if (await act(was ? 'edit' : 'add', { ...d, id: was, series: was && draft.series, due: d.due || null })) {
      play('pop'); tab = list === S.me ? 'mine' : list === 'shared' ? 'shared' : 'mate'; open('quests')
      if (!was && list === mateId()) toast(`Quest sent to ${mateName()}.`)
    }
  }
  if (f.id === 'note') {
    if (!d.body.trim()) return toast('Write something first.')
    if (await act('mail', { kind: 'note', body: d.body })) { play('hug'); toast(`Sent to ${mateName()}.`) }
    else if ($('#note')) $('#note').body.value = d.body
  }
  if (f.id === 'adopt' && await act('farm-adopt', { kind: adopt.kind, coat: adopt.coat, name: d.name })) {
    const a = S.farm.animals.at(-1); play('open'); open(null); if (game.at() !== 'farm') go('farm'); game.cheer(); return toast(`Welcome home, ${a.name}.`)
  }
  if (f.id === 'rename' && await act('farm-name', { id: pet, name: d.name })) { play('pop'); draw(); return toast('A lovely name.') }
  if (f.id === 'idea' && await act('idea', { room: R.room, picks: shown(), note: d.note })) { play('buy'); open('room'); return toast('Saved with your ideas.') }
  if (f.id === 'decorate' && await act('home', d)) { play('buy'); open(null); game.cheer(); return toast('It looks lovely.') }
  if (f.id === 'profile' && await (who === 'me' ? act('profile', d) : act('family', { ...d, who }))) { play('buy'); open(null); game.cheer() }
})
addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) open(null) })
addEventListener('resize', () => { if (sheet && !document.activeElement?.matches?.('input')) draw() })

/* ---------- start ---------- */
// At prayer time the island opens on all of us, praying together. A tap puts the picture away.
let prayed = ''
function prayer(again) {
  const q = location.hostname === 'localhost' && new URLSearchParams(location.search).get('pray') // ?pray=fajr, for trying it out here
  const now = q ? { id: q, key: q, name: PRAYERS[q], time: '' } : prayerNow(), el = $('#prayer')
  if (!now || !mine().name || sheet === 'setup' || el.open || (again && prayed === now.key)) return
  const f = S.family, name = k => S.players[k].name || S.players[k].realName, all = [name('a'), name('b'), f.kid?.name, f.cat?.name, f.memory?.name].filter(Boolean)
  try {
    const src = prayingPicture(now.id, { imad: S.players.a, budoor: S.players.b, kid: f.kid && { ...f.kid, size: sizeOf(ageOf(f.kid.born)) }, cat: f.cat, memory: f.memory })
    el.innerHTML = `<img alt="${esc(all.slice(0, -1).join(', '))} and ${esc(all.at(-1))}, each praying on a prayer mat with a turbah" src="${src}"><div><p><b id="prayername">${now.name}</b>${now.time ? `<span>${now.time}</span>` : ''}</p><form method="dialog"><button class="btn main">Close</button></form></div>`
    el.showModal(); prayed = now.key
  } catch { /* a picture is never worth stopping the island for */ }
}
$('#prayer').addEventListener('click', () => $('#prayer').close())
// The parcel is only for things finished elsewhere; once seen, or finished here, it is put away.
const unpack = () => { if (S.parcel.length) call('unpack').then(n => { S.parcel = n.parcel }).catch(() => {}) }
const welcomeBack = () => { if (S.parcel.length && mine().name && !sheet) { open('parcel'); play('open'); unpack() } }
const wait = html => { $('#gate').innerHTML = html; $('#gate').hidden = false }
async function begin() {
  wait('<p class="wait">Sailing over…</p>')
  let first
  try { first = await call('state') } catch (e) { return wait(`<form><h1>Our Island</h1><p>${esc(e.message)}</p><button class="btn main">Try again</button></form>`) }
  S = first
  game = makeGame($('#scene'), {
    tapOutside: () => { if (!sheet) return false; open(null); return true },
    calm: (v, asleep) => { document.body.classList.toggle('calm', v); document.body.classList.toggle('dozing', !!asleep); if (game) hud() },
    sip, // nothing asks for anything while they sit together
    move: m => tell({ type: 'go', ...m }),
    async use(kind, u) {
      if (more.use(kind, u)) return
      if (kind === 'house') go('home')
      if (kind === 'wardrobe') open('outfits')
      if (kind === 'paint') { draft = homeOf(S.home); open('home') }
      if (kind === 'coffee' || kind === 'cafe') open('coffee')
      if (kind === 'animal' && animal(u.id)) DO.meet(u)
      if (kind === 'barn') open(S.farm.animals.length ? 'farm' : 'adopt')
      if (kind === 'eggs') { play('cluck'); S.farm.animals.some(a => ANIMALS[a.kind].gives === 'egg' && canGive(a)) ? DO.gather({}) : toast('Warm straw, and no eggs just now.') }
      if (kind === 'table' || kind === 'cook') open('cook')
      if (kind === 'print') { play('brew'); toast('Printing…'); busyWith('type', 2.8, null, () => { hold('toy'); play('done'); toast('A little star, still warm from the printer.') }) }
      if (kind === 'bakhoor') { play('calm'); game.world.incense = performance.now() + 9e4; tell({ type: 'bakhoor' }); toast('The house smells lovely.') }
      if (kind === 'toypad') open('toys')
      if (kind === 'busy') toast('Someone is there already.')
      if (kind === 'nook') { play('kid'); tell({ type: 'nook', key: u.key }); if (u.toy) {
        if (u.again) game.say(['Hehe!', 'Wheee!', 'Again!'][Math.floor(Math.random() * 3)]); else toast(`${kidName()} loves the ${TOYS[u.toy].name.toLowerCase()}.`)
        if (u.treat && !u.again) setTimeout(() => { if (!game.playing(u.key)) return; game.say((S.family.kid.calls || {})[S.me] || 'For you!'); play('kid'); hold('strawcake'); toast(`${kidName()} made you a pretend cake. Take a bite!`) }, 12000)
      } else toast(u.mode === 'lie' ? `Night night, ${S.family.kid?.name || 'little one'}.` : `${S.family.kid?.name || 'She'} is off to play.`) }
      if (kind === 'boat') open('island')
      if (kind === 'exit') game.at() === 'home' || u.back ? go(u.back || 'isle') : open('island')
      if (kind === 'door') go('quiet')
      if (kind === 'newdoor') open('reno')
      if (kind === 'piece') DO.room(u)
      if (kind === 'karak') { play('brew'); hold('karak'); game.steam(DRINKS.karak.steam); toast('One karak, extra hot.') }
      if (kind === 'books' || kind === 'bookshop') { const put = game.holding() === 'book'; play('pop'); hold(put ? null : 'book'); toast(put ? 'Back on the shelf.' : 'A good book. Find somewhere to sit.') }
      if (kind === 'umbrellas') { const put = game.holding() === 'umbrella'; play('pop'); hold(put ? null : 'umbrella') }
      if (kind === 'phone') { play('ring'); open('mail') }
      if (kind === 'dates') toast('Sweet dates, straight from the palm.')
      if (kind === 'mailbox') open('mail')
      if (kind === 'mate') DO.hug()
      if (kind === 'kid') { play('kid'); game.say((S.family.kid.calls || {})[S.me] || 'Hehe!') }
      if (kind === 'cat') { play('purr'); game.catHearts(); if (S.gift && await act('gift')) { play('buy'); game.catHearts(true); game.floatText('+5 pearls'); toast(`${S.family.cat.name} brought you a little gift.`) } }
      if (kind === 'sit') { play(u.key === 'bath' || u.key === 'shower' ? 'splash' : u.key.startsWith('ride:') ? 'neigh' : 'calm'); here() }
      if (kind === 'locked') { const z = ZONES.find(q => q.id === u.zone); toast(`Something is hidden in the mist. ${stars(z.stars - S.stars)} to go.`) }
      const had = Object.keys(S.extras.album)
      if (kind === 'shell' && !S.shells.includes(u.n) && await act('shell', { n: u.n })) { play('pop'); game.floatText('+2 pearls'); const got = Object.keys(S.extras.album).filter(k => SHELLS[k] && !had.includes(k))[0]; if (got) toast(`${SHELLS[got][0]}, for the album.`); game.burst(u.x, .4, u.z, ['#ffffff', '#ffd9e6'], 12) }
    },
  }, S.me === 'a')
  if (location.hostname === 'localhost') window.island = Object.assign(game, { more }) // for trying things out on this computer
  $('#gate').hidden = true; document.body.classList.add('ready'); take(first, false); more.load()
  if (!mine().name) { who = 'me'; draft = { ...flat(mine()), name: mine().realName }; open('setup'); game.preview({ ...coatOf(draft), equipped: {} }) }
  else welcomeBack()
  prayer()
  listen(S.channel, m => {
    if (m.who === S.me) { if (m.type === 'changed') refresh(); return }
    if (m.type === 'bye') { lastSeen = 0; return game.mate.online(false) }
    lastSeen = Date.now(); game.mate.online(true); more.heard(m)
    if (m.type === 'changed') refresh()
    if (m.type === 'hello' || m.type === 'here') game.mate.at(m)
    if (m.type === 'hello') here('here')
    if (m.type === 'go') game.mate.go(m.from, m.to, m.p)
    if (m.type === 'drink' && Object.hasOwn(TREATS, m.drink)) { hold(m.drink); play('hug'); game.hearts(); toast(`${mateName()} made you ${TREATS[m.drink].a}.`) }
    if (m.type === 'sip') game.mate.sip()
    if (m.type === 'doing') game.mate.doing(m)
    if (m.type === 'nook' && game.mate.near()) game.nook(m.key)
    if (m.type === 'animal') game.animal(m.kind === 'feed' ? 'feed' : 'pet', m.id, 'love')
    if (m.type === 'bakhoor') game.world.incense = performance.now() + 9e4
    if (m.type === 'cheer') game.mate.cheer()
    if (m.type === 'hug') { game.hearts(); game.mate.hearts(); play('hug'); toast(`${mateName()} gave you a hug!`) }
  })
  setTimeout(() => here('hello'), 1500)
  setInterval(() => { if (!document.hidden) here('here'); if (Date.now() - lastSeen > 50000) game.mate.online(false) }, 20000)
  setInterval(() => { if (!document.hidden) refresh() }, 60000); setInterval(() => { if (!document.hidden) more.load() }, 300000)
  document.addEventListener('visibilitychange', () => { if (document.hidden) tell({ type: 'bye' }); else { prayer(true); refresh().then(welcomeBack); more.load(); here('hello') } })
  addEventListener('pagehide', () => tell({ type: 'bye' }))
}
begin()
