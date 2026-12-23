// The sheets for everything beyond quests, outfits, the house and the farm: the
// calendar, photos, wishes, habits, the table, the album and the hobby room.
import { GRILL, FEAST, LAID, FOODS, SHELLS, SOUVENIRS, PRINTS, FILAMENT, MAX_PRINTS, HOME_SHELF, HABITS, CAKES, PARTY_COLORS, isOpen } from './catalog.js'
import { isEid, isFriday, plus, between } from './year.js'
import { printModel, souvenirModel, shellModel, plantModel, cakeModel } from './things.js'
import { DRINKS } from './places.js'
import { isTest } from './net.js'
import { heldModel } from './character.js'

export const TREATS = { ...DRINKS, ...FOODS, ...GRILL, ...FEAST }
/** Eaten rather than sipped. */
export const isDish = id => Object.hasOwn(TREATS, id || '') && !Object.hasOwn(DRINKS, id) && !TREATS[id].drink

const KIND = { betime: 'Just us', family: 'Family', child: 'Yusr', faith: 'Faith', travel: 'Travel', occasions: 'Occasions', social: 'Social', appointments: 'Errands', other: 'Other' }
const HUE = { betime: '#ee5d7c', family: '#f2ae2e', child: '#8cc9ee', faith: '#3f9d86', travel: '#7f8fd8', occasions: '#c4a3ec', social: '#ff9a7a', appointments: '#9aa3b5' }
const at = d => new Date(d + 'T12:00'), long = d => at(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), short = d => at(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
export const clock = t => { const [h, m] = (t || '').split(':').map(Number); return Number.isFinite(h) ? `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}` : '' }

export function makeExtras(c) {
  const { esc, I, head, radios, act, toast, news, open, draw, play, hold, tell, busyWith, still, row, send, go, hud } = c
  const S = () => c.state(), game = () => c.game(), me = () => S().me, X = () => S().extras
  let A = null, month = null, day = null, plan = null, frame = null, shot = null, print = { design: 'cat', color: 'rose' }, failed = false, wanted = 0
  let jar = { mine: 0, theirs: 0, full: false }
  const name = who => who === me() ? 'you' : who === 'kid' ? S().family.kid?.name || 'our little one' : c.mateName()
  const today = () => A?.today || c.localDay()

  /* ---- fetching ---- */
  async function load(m = month) {
    const n = ++wanted
    try { const next = await send('almanac', { month: m }); if (n !== wanted) return; A = next; month = A.month; day ||= A.today; failed = false }
    catch { failed = true; if (n === wanted) redraw(); return }
    show(); redraw(); hud(); greet()
  }
  const LIVE = ['board', 'calendar', 'plan', 'photos', 'photo', 'wishes', 'feast', 'grill'], redraw = () => { if (LIVE.includes(c.sheet()) && !document.activeElement?.matches?.('#sheet input, #sheet textarea')) draw() }
  const feastOf = () => A?.now.find(e => LAID[e.id]) || null
  function show() { // dress the world for what the calendar says
    const w = game().world, e = A.now[0] || null, laid = feastOf(), kind = laid?.id || (A.tonight ? 'dinner' : 'plain'), P = A.party
    w.celebrate(e, P, { today: A.today, friday: isFriday(A.today), note: !!A.tonight || !!e }); w.setPhotos(A.photos.map(p => p.src)); w.setWishes({ done: A.wishes.filter(q => q.completed).length, open: A.wishes.filter(q => !q.completed).length })
    w.setTable(kind, kind === 'birthday' ? { cake: P?.cake, palette: PARTY_COLORS[P?.colors], gift: !!P?.by } : null)
  }
  const once = (key, f) => { try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1') } catch { /* tell them again next time */ } f() }
  const HELLO = { ramadan: ['Ramadan kareem', 'Lanterns are lit. Dates and qahwa are on the noticeboard'], fitr: ['Eid mubarak', 'Sweets on the noticeboard, and eidiya for the little one'], adha: ['Eid mubarak', isOpen('table') ? 'The shuwa pit is open at our table' : 'Sweets on the noticeboard, and eidiya for the little one'], mawlid: ['Mawlid', 'The lights are up around the island'], national: ['Happy National Day', 'Flags are flying. Look up after dark'], anniversary: ['Happy anniversary', 'The island at sunset, for the two of you'] }
  function greet() {
    const e = A.now[0]; if (!e || !S().players[me()].name) return
    once(`island-hello-${e.id}-${e.who || ''}-${e.start}`, () => { const mine = e.id === 'birthday' && e.who === me(), [t, d] = e.id === 'birthday' ? [mine ? 'Happy birthday!' : `${e.title} today`, mine && A.party?.by ? 'Something is waiting for you on the noticeboard' : 'There is cake on the noticeboard'] : HELLO[e.id]; if (e.id === 'birthday' && e.start !== A.today) return; setTimeout(() => { news(esc(long(A.today)), esc(t), esc(d)); play('open'); if (e.id !== 'mawlid') game().cheer() }, 1200) })
  }

  /* ---- pieces ---- */
  const waiting = () => failed ? '<p class="empty">The calendar could not be reached. Everything else still works.</p><div class="foot"><button class="btn main" data-do="again">Try again</button></div>' : '<p class="empty">Opening the calendar…</p>'
  const whose = e => e.tag === 'husband' || e.tag === 'wife' ? esc(name(e.tag === 'husband' ? 'a' : 'b')).replace(/^you$/, 'You') : e.tag === 'couple' ? 'Us two' : e.tag === 'family' || !e.tag ? 'All of us' : esc(name('kid'))
  const when = e => e.time ? clock(e.time) + (e.end ? ` to ${clock(e.end)}` : '') : 'All day'
  const planRow = (e, dated) => `<li><button class="plan" data-do="plan" data-id="${esc(e.id)}"><i style="--c:${HUE[e.category] || '#e8a0b8'}"></i><div><b dir="auto">${esc(e.title)}</b><span>${dated ? `${dated === 'near' ? near(e.from) : short(e.from)}, ` : ''}${when(e)} · ${whose(e)}</span></div>${e.waiting && e.by !== me() ? '<small>New</small>' : ''}</button></li>`
  const plans = (l, dated) => `<ul class="plans">${l.map(e => planRow(e, dated)).join('')}</ul>`
  const on = d => A.events.filter(e => e.from <= d && e.to >= d)
  const near = d => { const n = between(today(), d); return n <= 0 ? 'Today' : n === 1 ? 'Tomorrow' : short(d) }
  const inDays = n => n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`
  const secret = () => A?.prepare ? `<li class="on"><span class="badge heart">${I.heart}</span><div><b>${esc(A.prepare.name)}'s birthday</b><span>${A.prepare.ready ? 'Your surprise is ready' : `${inDays(A.prepare.days)}. ${A.prepare.who === 'kid' ? 'Get the cake ready' : 'Only you can see this'}`}</span></div><button class="btn soft small" data-open="surprise">${A.prepare.ready ? 'Change' : 'Prepare'}</button></li>` : ''
  const thing = { drink: id => still('held.' + id, () => heldModel(id)), shell: id => still('shell.' + id, () => shellModel(id)), souvenir: id => still('souvenir.' + id, () => souvenirModel(id)), print: (d, k) => still(`print.${d}.${k}`, () => printModel(d, k)) }
  const cell = (img, label, extra = '', attrs = '') => `<${attrs ? `button ${attrs}` : 'div'} class="item"><img alt="" src="${img}"><b>${label}</b>${extra}</${attrs ? 'button' : 'div'}>`
  const heldFoot = () => c.heldFoot() || ''

  /* ---- sheets ---- */
  const SHEETS = {
    board() {
      const q = S().tasks.filter(t => !t.done_at && t.list !== c.mateId() && (!t.due || t.due <= c.localDay())).length, d = A && on(A.today), next = A && A.events.filter(e => e.from > A.today && between(A.today, e.from) <= 7).slice(0, 4), s = A?.specials.slice(0, 3)
      return head('Noticeboard') + `<div class="body">${A ? `<p class="date"><b>${long(A.today)}</b><span>${esc(A.hijri)}</span></p>
        ${A.now.map(e => LAID[e.id] ? `<button class="feast open" data-open="feast"><span>${esc(e.title)}</span><small>${e.id === 'birthday' ? 'Cake' : 'Have something'}</small></button>` : `<p class="feast">${esc(e.title)}</p>`).join('')}
        ${A.tonight ? `<button class="note" ${isOpen('table') ? 'data-do="goTable"' : `data-do="plan" data-id="${esc(A.tonight.id)}"`}><small>${A.tonight.time ? `Today, ${clock(A.tonight.time)}` : 'Today'}</small><b dir="auto">${esc(A.tonight.title)}</b>${isOpen('table') ? '<span>The table is laid</span>' : ''}</button>` : ''}
        ${d.length ? `<h3>Today</h3>${plans(d.filter(e => e !== A.tonight))}` : A.tonight ? '' : '<p class="lead">Nothing planned today. A day to take slowly.</p>'}
        ${next.length ? `<h3>This week</h3>${plans(next, 'near')}` : ''}
        ${secret() ? `<h3>A secret</h3><ul class="zones">${secret()}</ul>` : ''}
        ${s.length ? `<h3>Looking forward to</h3>${special(s)}` : ''}` : waiting()}
        <div class="pair wide"><button class="btn main" data-open="quests">${I.list}${q ? `Quests, ${q}` : 'Quests'}</button><button class="btn soft" data-open="calendar">${I.cal}Calendar</button></div></div>`
    },
    calendar() {
      if (!A) return head('Calendar') + `<div class="body">${waiting()}</div>`
      const first = month + '-01', lead = (at(first).getDay() + 6) % 7, n = new Date(+month.slice(0, 4), +month.slice(5), 0).getDate(), due = d => S().tasks.filter(t => t.due === d && !t.done_at), feast = d => A.specials.some(s => s.on === d)
      const days = [...Array(n)].map((_, i) => { const d = plus(first, i), l = on(d); return `<button data-do="day" data-day="${d}" class="${d === A.today ? 'now' : ''}" aria-pressed="${d === day}" aria-label="${long(d)}${l.length ? `, ${l.length} planned` : ''}"><b>${i + 1}</b><span>${feast(d) ? I.star : ''}${l.slice(0, 3).map(e => `<i style="--c:${HUE[e.category] || '#e8a0b8'}"></i>`).join('')}${due(d).length ? '<i class="sq"></i>' : ''}</span></button>` }).join('')
      const l = on(day), t = due(day), sp = A.specials.filter(s => s.on === day)
      return head('Calendar', `<button class="btn main small" data-do="planNew">${I.plus}Add</button>`) + `<div class="body"><div class="month"><button class="icon" data-do="month" data-by="-1" aria-label="Month before">${I.left}</button><b>${at(first).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b><button class="icon" data-do="month" data-by="1" aria-label="Next month">${I.right}</button></div>
        <div class="days" style="--lead:${lead + 1}"><i>M</i><i>T</i><i>W</i><i>T</i><i>F</i><i>S</i><i>S</i>${days}</div>
        <h3>${near(day) === short(day) ? long(day) : `${near(day)}, ${at(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`}</h3>
        ${sp.map(s => `<p class="feast">${esc(s.title)}</p>`).join('')}${l.length ? plans(l) : ''}${t.length ? `<ul class="quests">${t.map(row).join('')}</ul>` : ''}${l.length || t.length || sp.length ? '' : '<p class="lead">Nothing planned.</p>'}
        ${secret() ? `<h3>A secret</h3><ul class="zones">${secret()}</ul>` : ''}<h3>Special days</h3>${special(A.specials)}<div class="pair wide"><a class="btn soft" href="/calendar">Full calendar</a><a class="btn soft" href="/ledger">Full ledger</a></div></div>`
    },
    plan() {
      const e = A?.events.find(q => q.id === plan); if (!e) return head('Plan') + '<div class="body"><p class="empty">That is not there any more.</p></div>'
      return head('Plan') + `<div class="body"><p class="big" dir="auto">${esc(e.title)}</p><p class="lead">${long(e.from)}${e.to !== e.from ? ` to ${long(e.to)}` : ''}<br>${when(e)}<br>${whose(e)}${KIND[e.category] ? ` · ${KIND[e.category].replace('Yusr', esc(name('kid')))}` : ''}${e.repeats ? '<br>Repeats' : ''}</p>${e.notes ? `<p class="card" dir="auto">${esc(e.notes)}</p>` : ''}
        ${e.waiting ? e.by !== me() ? `<p class="lead">${esc(c.mateName())} is asking.</p>` : `<p class="lead">Waiting for ${esc(c.mateName())} to say yes.</p>` : ''}<div class="foot"><button class="btn soft" data-open="calendar">Back</button>${e.waiting && e.by !== me() ? `<button class="btn main" data-do="accept" data-id="${esc(e.id)}">${I.check}Sounds lovely</button>` : ''}</div><a class="btn soft away" href="/calendar">Change it in the calendar</a></div>`
    },
    planNew() {
      return head('New plan') + `<form class="body" id="plan"><label class="field">What are we doing?<input name="title" dir="auto" maxlength="120" required autocomplete="off" enterkeyhint="done"></label>
        <div class="two"><label class="field">Day<input type="date" name="date" required value="${esc(day || today())}"></label><label class="field">Time<input type="time" name="time"></label></div><p class="lead small">Leave the time empty for the whole day.</p>
        <fieldset class="wrap"><legend>Who is it for?</legend>${radios('tag', 'family', [['family', 'All of us'], ['couple', 'Us two'], [me() === 'a' ? 'husband' : 'wife', 'Me'], [me() === 'a' ? 'wife' : 'husband', esc(c.mateName())], ...(A?.kidTag ? [[A.kidTag, esc(name('kid'))]] : [])])}</fieldset>
        <fieldset class="wrap"><legend>What kind?</legend>${radios('category', 'family', Object.entries(KIND).map(([k, v]) => [k, v.replace('Yusr', esc(name('kid')))]))}</fieldset>
        <label class="field">Note (optional)<textarea name="notes" dir="auto" maxlength="400" rows="2"></textarea></label><p class="lead small">It goes into your calendar, and ${esc(c.mateName())} is invited just as from there.</p>
        <div class="foot"><button type="button" class="btn soft" data-open="calendar">Back</button><button class="btn main">Add to our calendar</button></div></form>`
    },
    photos() {
      if (!A) return head('Our photos') + `<div class="body">${waiting()}</div>`
      return head(frame === null ? 'Our photos' : 'Pick a photo for the frame') + `<div class="body">${A.photos.length ? `<div class="photos">${A.photos.map((p, i) => `<button data-do="photo" data-n="${i}" aria-label="${esc(p.title || 'Photo')}, ${short(p.day)}"><img alt="" loading="lazy" src="${esc(p.src)}"></button>`).join('')}</div>` : `<p class="empty">Photos you keep in the calendar hang here and in the frames at home.</p><a class="btn soft away" href="/memories">Open our memories</a>`}</div>`
    },
    photo() {
      const p = A?.photos[shot]; if (!p) return head('Photo') + '<div class="body"></div>'
      return head(esc(p.title || 'Our photo')) + `<div class="body"><img class="shot" alt="" src="${esc(p.src)}"><p class="lead">${long(p.day)}, ${p.day.slice(0, 4)}</p><fieldset><legend>Hang it at home</legend><div class="pair">${['Left', 'Middle', 'Right', 'By the bed'].map((l, n) => `<button class="btn soft small" data-do="hang" data-n="${n}">${l}</button>`).join('')}</div></fieldset><div class="foot"><button class="btn soft" data-open="photos">All photos</button></div></div>`
    },
    wishes() {
      if (!A) return head('Our wishes') + `<div class="body">${waiting()}</div>`
      const l = A.wishes.filter(w => !w.completed), d = A.wishes.filter(w => w.completed), li = w => `<li class="${w.completed ? 'done' : ''}"><button class="tick ${w.completed ? 'on' : ''}" data-do="wish" data-id="${esc(w.id)}" aria-label="${w.completed ? 'Not yet' : 'It came true'}: ${esc(w.title)}">${I.check}</button><div class="words"><b dir="auto">${esc(w.title)}</b></div></li>`
      return head('Our wishes') + `<form id="wish" class="line body-top"><input name="title" dir="auto" maxlength="160" required placeholder="One day we will…" aria-label="A new wish" autocomplete="off" enterkeyhint="done"><button class="btn main">Tie it on</button></form><div class="body">${l.length || d.length ? '' : '<p class="empty">Your bucket list lives in this tree. Each wish is a ribbon, and the ones that come true turn into hearts that glow.</p>'}${l.length ? `<h3>Ribbons</h3><ul class="quests">${l.map(li).join('')}</ul>` : ''}${d.length ? `<h3>Came true</h3><ul class="quests true">${d.map(li).join('')}</ul>` : ''}</div>`
    },
    habits() {
      const H = S().habits, mine = H.mine, tall = ['A seed', 'A first sprout', 'Growing leaves', 'In bud', 'In flower', 'Full of flowers', 'As lovely as it gets']
      return head('My little garden') + `<div class="body"><p class="lead">${mine.length ? 'Tend one whenever you like. Nothing here ever wilts.' : 'Choose what you would like to grow. Each one becomes a plant.'}</p>${mine.length ? `<ul class="zones herd">${mine.map((h, i) => `<li class="on"><img alt="" src="${still(`plant.${i}.${h.stage}`, () => plantModel(i, h.stage))}"><div><b>${HABITS[h.id]}</b><span>${tall[h.stage]}</span></div><button class="btn ${h.today ? 'soft' : 'main'} small" data-do="tend" data-id="${h.id}" aria-pressed="${h.today}" aria-label="${HABITS[h.id]}, ${h.today ? 'tended today, tap to undo' : 'tend it today'}">${h.today ? `${I.check}Today` : 'Tend'}</button></li>`).join('')}</ul>` : ''}
        <h3>What I am growing</h3><div class="chips">${Object.entries(HABITS).map(([id, n]) => `<button class="btn ${mine.some(h => h.id === id) ? 'main' : 'soft'} small" data-do="grow" data-id="${id}" aria-pressed="${mine.some(h => h.id === id)}">${n}</button>`).join('')}</div>
        <p class="lead small">Only you can see what these are. ${esc(c.mateName())} sees flowers, nothing more${H.theirs.length ? `, and has ${H.theirs.length} of their own growing opposite` : ''}.</p></div>`
    },
    grill() {
      const held = game().holding()
      return head('On the coals') + `<div class="body"><div class="menu three">${Object.entries(GRILL).map(([k, f]) => `<button class="item ${held === k ? 'on' : ''}" data-do="roast" data-food="${k}"><img alt="" src="${thing.drink(k)}"><b>${f.name}</b></button>`).join('')}</div>${heldFoot() || `<p class="lead small">Pick one. ${esc(c.mateName())} can turn them while you sit.</p>`}</div>`
    },
    feast() {
      const e = feastOf(), l = e ? LAID[e.id] : [], P = A?.party, eid = A && isEid(A.now), given = eid && (X().eidiya[`${eid.id}-${eid.start}`] || []).includes(me()), kid = S().family.kid
      const cake = e?.id === 'birthday' && P ? `<div class="friend"><img alt="" src="${still(`cake.${P.cake}.${P.colors}`, () => cakeModel(P.cake, PARTY_COLORS[P.colors]))}"><div><b>${esc(P.who === me() ? 'Happy birthday to you' : `Happy birthday, ${P.name}`)}</b><span>${P.by ? P.who === me() ? `${esc(c.mateName())} made this for you` : `From ${P.by === me() ? 'you' : esc(c.mateName())}` : 'From all of us'}</span></div></div>${P.letter ? `<p class="letter" dir="auto">${esc(P.letter)}</p>` : ''}` : ''
      return head(e ? esc(e.title) : 'Our table') + `<div class="body">${cake}${A?.tonight ? `<p class="note flat"><small>${A.tonight.time ? `Today, ${clock(A.tonight.time)}` : 'Today'}</small><b dir="auto">${esc(A.tonight.title)}</b></p>` : ''}${l.length ? `<div class="menu ${l.length < 4 ? 'three' : ''}">${l.map(k => `<button class="item ${game().holding() === k ? 'on' : ''}" data-do="take" data-food="${k}"><img alt="" src="${thing.drink(k)}"><b>${TREATS[k].name}</b></button>`).join('')}</div>` : `<p class="lead">${A?.tonight ? 'Everything is laid. Enjoy it.' : 'A quiet table for now. It lays itself for dinners in your calendar, and for every feast of the year.'}</p>`}${heldFoot()}
        ${eid && kid ? `<ul class="zones"><li class="on"><span class="badge heart">${I.heart}</span><div><b>Eidiya for ${esc(kid.name)}</b><span>${given ? 'She is still smiling' : 'And new Eid clothes for you'}</span></div>${given ? '<small>Given</small>' : '<button class="btn main small" data-do="eidiya">Give it</button>'}</li></ul>` : ''}${l.length ? '' : '<div class="foot"><button class="btn main" data-open="grill">Cook something</button></div>'}</div>`
    },
    surprise() {
      const p = A?.prepare; if (!p) return head('Surprise') + '<div class="body"><p class="empty">Nothing to prepare just now.</p></div>'
      const d = p.ready || { cake: 'strawberry', colors: 'rose', letter: '' }, own = p.who === 'kid'
      return head(own ? `${esc(p.name)}'s birthday` : `A surprise for ${esc(p.name)}`) + `<form class="body" id="surprise"><p class="lead">${long(p.start)}. ${own ? 'You can both add to this.' : `${esc(p.name)} will not see any of it until the day.`}</p><fieldset><legend>The cake</legend><div class="pick cakes">${Object.entries(CAKES).map(([k, n]) => `<label><input type="radio" name="cake" value="${k}" ${d.cake === k ? 'checked' : ''}><span><img alt="" src="${still(`cake.${k}.${d.colors}`, () => cakeModel(k, PARTY_COLORS[d.colors]))}">${n}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>Balloons and ribbons</legend><div class="pick stripes">${Object.entries(PARTY_COLORS).map(([k, l]) => `<label><input type="radio" name="colors" value="${k}" aria-label="${k}" ${d.colors === k ? 'checked' : ''}><span style="background:linear-gradient(90deg,${l[0]} 33%,${l[1]} 33% 66%,${l[2]} 66%)"></span></label>`).join('')}</div></fieldset>
        <label class="field">A letter<textarea name="letter" dir="auto" maxlength="600" rows="4" placeholder="${own ? 'Something for her to read one day' : 'To be read on the day'}">${esc(d.letter)}</textarea></label><div class="foot"><button class="btn main">${p.ready ? 'Save' : 'Hide it until the day'}</button></div></form>`
    },
    album() {
      const a = X().album, sec = (t, l, f) => { const got = l.filter(k => a[k]); return got.length ? `<h3>${t}</h3><div class="grid">${got.map(f).join('')}</div>` : '' }
      const body = sec('Sipped', [...Object.keys(DRINKS), 'qahwa'], k => cell(thing.drink(k), TREATS[k].name)) + sec('Tasted', Object.keys(TREATS).filter(isDish), k => cell(thing.drink(k), TREATS[k].name)) + sec('From the beach', Object.keys(SHELLS), k => cell(thing.shell(k), SHELLS[k][0])) + sec('From London', Object.keys(SOUVENIRS), k => cell(thing.souvenir(k), SOUVENIRS[k].name)) + (X().prints.length ? `<h3>Made at home</h3><div class="grid">${X().prints.map(p => cell(thing.print(p.design, p.color), PRINTS[p.design])).join('')}</div>` : '') + (X().books.length ? `<h3>Read</h3><p class="lead">${X().books.map(b => esc(b.title)).join(' · ')}</p>` : '')
      return head('Our album') + `<div class="body">${body || '<p class="empty">What you taste, find and make on the island is kept here.</p>'}</div>`
    },
    print() {
      const full = X().prints.length >= MAX_PRINTS
      return head('3D printer') + `<div class="body"><div class="pick dots">${Object.entries(FILAMENT).map(([k, v]) => `<label><input type="radio" name="fil" value="${k}" data-fil="${k}" ${print.color === k ? 'checked' : ''} aria-label="${k}"><span style="--c:${v}"></span></label>`).join('')}</div><div class="grid" style="margin-top:12px">${Object.entries(PRINTS).map(([k, n]) => `<button class="item ${print.design === k ? 'on' : ''}" data-do="design" data-design="${k}" aria-pressed="${print.design === k}"><img alt="" src="${thing.print(k, print.color)}"><b>${n}</b></button>`).join('')}</div></div><div class="foot dock"><button class="btn soft" data-open="shelf">Shelves</button><button class="btn main" data-do="print" ${full ? 'disabled' : ''}>${full ? 'The shelves are full' : `Print the ${PRINTS[print.design].toLowerCase()}`}</button></div>`
    },
    shelf() {
      const P = X().prints, home = P.filter(p => p.home).length, s = Object.keys(SOUVENIRS).filter(k => X().album[k])
      return head('On the shelves') + `<div class="body">${P.length || s.length ? '' : '<p class="empty">Print something small, or bring something back from London.</p>'}${P.length ? `<ul class="zones herd">${P.map(p => `<li class="on"><img alt="" src="${thing.print(p.design, p.color)}"><div><b>${PRINTS[p.design]}</b><span>${p.home ? 'At home' : 'In the hobby room'}, by ${esc(name(p.by))}</span></div><button class="btn soft small" data-do="shift" data-id="${p.id}" ${!p.home && home >= HOME_SHELF ? 'disabled' : ''}>${p.home ? 'Bring back' : 'Take home'}</button><button class="icon small" data-do="unprint" data-id="${p.id}" aria-label="Take down the ${PRINTS[p.design]}">${I.close}</button></li>`).join('')}</ul>` : ''}${s.length ? `<h3>From London</h3><div class="grid">${s.map(k => cell(thing.souvenir(k), SOUVENIRS[k].name)).join('')}</div>` : ''}<div class="foot"><button class="btn main" data-do="toPrinter">Print something</button></div></div>`
    },
    books() {
      const l = [...X().books].reverse()
      return head('Books we have read') + `<form id="book" class="line body-top"><input name="title" dir="auto" maxlength="120" required placeholder="A book you finished" aria-label="A book you finished" autocomplete="off" enterkeyhint="done"><button class="btn main">Add</button></form><div class="body">${l.length ? `<ul class="letters">${l.map(b => `<li><span class="badge">${I.book}</span><div><p dir="auto">${esc(b.title)}</p><small>${esc(name(b.by))}, ${at(b.at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</small></div><button class="icon small" data-do="unbook" data-id="${b.id}" aria-label="Remove ${esc(b.title)}">${I.close}</button></li>`).join('')}</ul>` : '<p class="empty">Every book you add stands on this shelf.</p>'}<div class="foot"><button class="btn soft" data-do="borrow">Take one to the sofa</button></div></div>`
    },
    stall() {
      const l = Object.entries(SOUVENIRS)
      return head('Little things from London') + `<div class="body"><p class="lead">Take one home with you, whenever you visit.</p><div class="grid">${l.map(([k, o]) => cell(thing.souvenir(k), o.name, X().album[k] ? '<small>At home</small>' : `<small>${esc(o.text)}</small>`, X().album[k] ? '' : `data-do="keepsake" data-id="${k}"`)).join('')}</div></div>`
    },
    arcade() { return head('The star jar') + `<div class="body"><p class="lead">Tap the stars as they fall. You are both filling the same jar.</p><canvas id="jar" aria-label="Falling stars. Tap them to catch them."></canvas><p class="lead small" id="jarText"></p></div>` },
  }
  const special = l => `<ul class="special">${l.map(s => `<li><b dir="auto">${esc(s.title)}</b><span>${short(s.on)}</span><em>${s.days === 0 ? 'Today' : s.days === 1 ? 'Tomorrow' : `${s.days} days`}</em></li>`).join('')}</ul>`

  /* ---- the star jar: one jar, two pairs of hands ---- */
  const FULL = 40
  function startJar() {
    const el = document.getElementById('jar'); if (!el || el.on) return; el.on = true; jar = { mine: 0, theirs: jar.full ? 0 : jar.theirs, full: false }
    const x = el.getContext('2d'), k = Math.min(2, devicePixelRatio), W = el.clientWidth, H = el.clientHeight; el.width = W * k; el.height = H * k; x.scale(k, k)
    let list = [], pops = [], last = performance.now(), wait = 0; const col = ['#ffd05c', '#ff9dbe', '#8cc9ee', '#8fd8c0', '#c4a3ec'], count = () => Math.min(FULL, jar.mine + jar.theirs)
    const star = (cx, cy, r, c, a = 0) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const q = a + i * Math.PI / 5 - Math.PI / 2, s = i % 2 ? r * .48 : r; x.lineTo(cx + Math.cos(q) * s, cy + Math.sin(q) * s) } x.fill() }
    el.addEventListener('pointerdown', e => { if (jar.full) { jar = { mine: 0, theirs: 0, full: false }; tell({ type: 'star', n: 0, again: 1 }); return } const b = el.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top, s = list.map((q, i) => [Math.hypot(q.x - px, q.y - py), i]).sort((a, b) => a[0] - b[0])[0]; if (!s || s[0] > 42) return; const [q] = list.splice(s[1], 1); pops.push({ ...q, t: 0 }); jar.mine++; play('pop'); tell({ type: 'star', n: jar.mine }) })
    const step = now => {
      if (!el.isConnected || c.sheet() !== 'arcade') return
      const dt = Math.min(.05, (now - last) / 1000); last = now; wait -= dt; x.clearRect(0, 0, W, H); const n = count()
      if (n >= FULL && !jar.full) { jar.full = true; play('open'); game().cheer(); tell({ type: 'cheer' }) }
      if (!jar.full && wait < 0 && list.length < 9) { wait = .45 + Math.random() * .5; list.push({ x: 28 + Math.random() * (W - 56), y: -20, v: 38 + Math.random() * 30, c: col[Math.floor(Math.random() * 5)], a: Math.random() * 6 }) }
      const jx = W / 2, jy = H - 14, jw = 58, jh = 92; x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.fillStyle = '#ffffff30'; x.beginPath(); x.roundRect(jx - jw, jy - jh, jw * 2, jh, 20); x.fill(); x.stroke(); x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(jx - jw + 8, jy - jh - 9, jw * 2 - 16, 10, 5); x.fill()
      for (let i = 0; i < n; i++) star(jx - 42 + (i % 7) * 14 + (Math.floor(i / 7) % 2) * 5, jy - 13 - Math.floor(i / 7) * 13, 8, col[i % 5], i)
      list = list.filter(q => q.y < H + 20); for (const q of list) { q.y += q.v * dt; q.a += dt; star(q.x, q.y, 17, q.c, Math.sin(q.a) * .4) } pops = pops.filter(q => (q.t += dt * 2.2) < 1); for (const q of pops) { const e = q.t * q.t; star(q.x + (jx - q.x) * e, q.y + (jy - 50 - q.y) * e, 17 - 9 * e, q.c) }
      const text = document.getElementById('jarText'); if (text) text.textContent = jar.full ? `The jar is full${jar.theirs ? ', and you filled it together' : ''}. Tap to pour it out and start again.` : jar.theirs ? `${c.mateName()} is catching too.` : game().mate.near() ? `${c.mateName()} can join from the same screen.` : 'No hurry. They keep falling.'
      requestAnimationFrame(step)
    }; requestAnimationFrame(step)
  }

  /* ---- actions ---- */
  const calendarly = async (f, done) => { if (c.busy()) return; c.busy(true); try { await f(); await load(); tell({ type: 'plans' }); done?.() } catch (e) { play('no'); toast(e.message) } finally { c.busy(false) } }
  const taste = id => { if (!X() || X().album[id] || id === 'shuwa' || !Object.hasOwn(TREATS, id)) return; setTimeout(() => c.quiet('taste', { id }), 400) }
  const DO = {
    again() { failed = false; draw(); load() }, goTable() { open(null); if (game().at() !== 'table') go('table') },
    day({ day: d }) { day = d; play('tap'); draw() },
    month({ by }) { const d = at(month + '-15'); d.setMonth(d.getMonth() + +by); month = d.toISOString().slice(0, 7); day = month === today().slice(0, 7) ? today() : month + '-01'; play('tap'); draw(); load(month) },
    plan({ id }) { plan = id; play('tap'); open('plan') }, planNew() { play('tap'); open('planNew') },
    accept({ id }) { calendarly(() => send('plan-accept', { id }), () => { play('hug'); game().hearts(); toast('It is a plan.') }) },
    photo({ n }) { if (frame !== null) return DO.hang({ n: frame }, null, +n); shot = +n; play('tap'); open('photo') },
    async hang({ n }, _, i = shot) { const p = A.photos[i]; if (p && await act('frame', { n: +n, src: p.src })) { play('buy'); frame = null; open(null); toast('It looks lovely there.') } },
    wish({ id }) { const w = A.wishes.find(q => q.id === id), yes = !w.completed; calendarly(() => send('wish-done', { id, completed: yes }), () => { if (yes) { play('open'); game().cheer(); news('A wish came true', esc(w.title), 'It glows in the tree now') } }) },
    async tend({ id }) { const was = S().habits.mine.find(h => h.id === id); if (!await act('habit', { id })) return; const now = S().habits.mine.find(h => h.id === id); if (now.today) { play(now.stage > was.stage ? 'open' : 'done'); toast(now.stage > was.stage ? 'Look how it has grown.' : 'It loved that.'); if (game().at() === 'grove') game().burst(me() === 'a' ? -3.45 : 3.45, .9, .5, ['#8fd8c0', '#bfe6fb', '#ffd05c'], 14) } },
    async grow({ id }) { const l = S().habits.mine.map(h => h.id); if (await act('habits', { chosen: l.includes(id) ? l.filter(q => q !== id) : [...l, id] })) play('pop') },
    roast({ food }) { const f = GRILL[food]; open(null); hold(null); game().reach('grill', face => { play('sizzle'); game().world.grill(food, f.secs); tell({ type: 'grill', food }); toast(`${f.name}, slowly over the coals.`); busyWith('stir', f.secs, 'whisk', () => { hold(food); play('done'); game().steam('#fff4e3'); toast(`${f.name}, just right.`) }, face) }) },
    take({ food }) { play('pop'); hold(food); if (TREATS[food].drink) game().steam('#f6d2a6'); if (food === 'partycake') { game().cheer(); play('birthday'); tell({ type: 'cheer' }) } draw() },
    async eidiya() { const kid = S().family.kid; if (!await act('eidiya')) return; play('buy'); open(null); game().say((kid.calls || {})[me()] ? kid.calls[me()] : 'Yay'); game().burst(game().me().x, 1.2, game().me().z, ['#ffd05c', '#ffe9a6'], 26); news('Eid mubarak', `${esc(kid.name)} has her eidiya`, 'New Eid clothes are in your outfits') },
    design({ design }) { print.design = design; play('tap'); draw() },
    async print() { const { design, color } = print; if (!await act('print', { design, color })) return; open(null); game().reach('printer', face => { play('brew'); game().world.printing(design, color, 4.5); tell({ type: 'printing', design, color }); busyWith('type', 4.5, null, () => { play('done'); toast(S().extras.prints.at(-1)?.home ? 'Still warm. It is on the shelf at home.' : 'Still warm. It is on the shelf above.') }, face) }) },
    async shift({ id }) { if (await act('print-move', { id })) play('pop') }, async unprint({ id }, b) { if (b.dataset.sure) { if (await act('print-drop', { id })) play('pop'); return } b.dataset.sure = 1; b.classList.add('sure'); toast('Tap again to take it down.') },
    toPrinter() { if (game().at() !== 'den') go('den'); open('print') },
    async unbook({ id }, b) { if (b.dataset.sure) { await act('book-drop', { id }); return } b.dataset.sure = 1; b.classList.add('sure'); toast('Tap again to remove it.') }, borrow() { open(null); hold('book'); play('pop'); toast('A good book. Find somewhere to sit.') },
    async keepsake({ id }) { if (await act('souvenir', { id })) { play('buy'); toast(`${SOUVENIRS[id].name}. ${isOpen('den') ? 'It will stand in the hobby room.' : 'It is in your album.'}`) } },
    pictures() { frame = null; play('tap'); open('photos') },
  }
  const SUBMIT = {
    plan(d) { if (!d.title.trim()) return toast('Write what you are doing first.'); calendarly(() => send('plan-add', d), () => { day = d.date; play('buy'); open('calendar'); toast(`${d.title.trim()}, ${near(d.date).replace(/^To/, 'to')}. It is in your calendar.`); if (d.date.slice(0, 7) !== month) load(d.date.slice(0, 7)) }) },
    wish(d, f) { if (!d.title.trim()) return; calendarly(() => send('wish-add', { title: d.title.trim() }), () => { f.reset?.(); play('pop'); draw(); toast('Tied on with a ribbon.') }) },
    async book(d) { if (await act('book-add', { title: d.title })) { play('buy'); draw(); toast('On the shelf it goes.') } },
    async surprise(d) { if (await act('surprise', { ...d, who: A.prepare.who })) { play('buy'); open(null); await load(); toast(A.prepare?.who === 'kid' ? 'All ready for her day.' : 'Hidden. Not a word until the day.') } },
  }
  /** Something in the world was used. True when it was one of ours. */
  function use(kind, u) {
    if (kind === 'board') open('board'); else if (kind === 'frame') { frame = u.n; open('photos') }
    else if (kind === 'homeshelf' || kind === 'shelf') open('shelf'); else if (kind === 'printer') open('print'); else if (kind === 'bookshelf') open('books'); else if (kind === 'arcade') open('arcade')
    else if (kind === 'wish') open('wishes'); else if (kind === 'stall') open('stall'); else if (kind === 'grill') open('grill'); else if (kind === 'feast') open('feast')
    else if (kind === 'plants') { if (u.side === me()) open('habits'); else { play('pop'); toast(S().habits.theirs.length ? `${c.mateName()}'s garden. It smells wonderful.` : `${c.mateName()}'s side, waiting for its first seed.`) } }
    else if (kind === 'pit') pit()
    else return false
    return true
  }
  async function pit() {
    const p = X().pit, eid = A && isEid(A.now)
    if (p && !p.ready) { play('calm'); return toast('Still cooking slowly under the sand. It will wait for you.') }
    if (!p && !eid) return toast('The shuwa pit is opened at Eid.')
    if (!await act('pit')) return
    if (p) { play('open'); hold('shuwa'); game().steam('#fff4e3'); game().cheer(); toast('The shuwa is ready. Tender all the way through.') } else { play('brew'); toast('Spiced, wrapped and buried. Come back in a few hours, or tomorrow.') }
  }
  function heard(m) {
    if (m.type === 'plans') load(); if (m.type === 'grill' && Object.hasOwn(GRILL, m.food)) game().world.grill(m.food, GRILL[m.food].secs)
    if (m.type === 'printing' && Object.hasOwn(PRINTS, m.design) && Object.hasOwn(FILAMENT, m.color)) game().world.printing(m.design, m.color, 4.5)
    if (m.type === 'star') { if (m.again) jar = { mine: 0, theirs: 0, full: false }; else jar.theirs = Math.max(0, Math.min(FULL, +m.n || 0)) }
  }
  /** The card at the bottom while in one of these places. */
  function card(place) {
    const box = (small, big, what, icon, label) => `<div class="what"><small>${small}</small><p dir="auto">${big}</p></div><div class="do"><button class="btn main" data-open="${what}">${icon}${label}</button></div>`
    if (place === 'table') { const e = feastOf(), t = A?.tonight; return e ? box('At our table', esc(e.title), 'feast', I.heart, 'See the table') : t ? box(`Today${t.time ? `, ${clock(t.time)}` : ''}`, esc(t.title), 'grill', I.cup, 'Cook') : box('Our table', 'Dinner by the fire?', 'grill', I.cup, 'Cook') }
    if (place === 'grove') { const l = S().habits.mine, n = l.filter(h => h.today).length; return box('The wishing garden', l.length ? n === l.length ? 'All tended. Enjoy the shade' : 'Your plants say hello' : 'Plant something small', 'habits', I.sprout, 'My garden') }
    if (place === 'den') return box('Hobby room', 'Make, read, lift or play', 'print', I.star, 'Print')
    return null
  }
  /** One quiet line for when nothing needs doing. */
  const line = () => { const e = A?.tonight || (A && on(A.today).find(q => q.time)); return e ? `Today${e.time ? `, ${clock(e.time)}` : ''}: ${esc(e.title)}` : A?.now[0] ? esc(A.now[0].title) : '' }
  const invites = () => A ? A.events.filter(e => e.waiting && e.by !== me() && e.from >= A.today).length : 0
  const shortcuts = () => `<div class="shortcuts">${[['album', I.star, 'Album'], ['pictures', I.photo, 'Photos'], ...(isOpen('grove') ? [['wishes', I.heart, 'Wishes'], ['habits', I.sprout, 'My garden']] : [])].map(([k, i, n]) => `<button ${k === 'pictures' ? 'data-do' : 'data-open'}="${k}">${i}<span>${n}</span></button>`).join('')}</div>`
  return {
    SHEETS, DO, SUBMIT, load, use, heard, card, line, invites, shortcuts, taste,
    opened(n) { if (n === 'arcade') requestAnimationFrame(startJar); if (n !== 'photos' && n !== 'photo') frame = null; if ((n === 'calendar' || n === 'board') && !A) load() },
    colour(k) { print.color = k; draw() }, look: () => (isTest ? A : null),
  }
}
