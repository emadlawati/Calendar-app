// Quests are the calendar's own ledger tasks, changed through the same routes the
// ledger page uses. Everything else is /api/island. Supabase only carries live
// movement between two open screens: if it is asleep, the island still works.
const LIVE = ['https://swwiiysrsriwodxyczib.supabase.co', 'sb_publishable_U0h1OHTzqY7sJymzXM5YiA_lZRRK6iK'] // public values: they open nothing but the live channel
const tab = Math.random().toString(36).slice(2)
let channel
export const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

async function http(method, url, body) {
  let res
  try { res = await fetch(url, { method, credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }) }
  catch { throw Object.assign(new Error('No connection. Nothing was changed, so try again in a moment.'), { offline: true }) }
  // Signed out: the calendar answers with its sign-in page instead of data.
  if (res.redirected || res.status === 401) { location.href = '/login'; return new Promise(() => {}) }
  const out = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(res.status === 404 ? 'That is not there any more.' : out.error || 'That did not work. Try again in a moment.')
  return out
}
const TAG = { a: 'husband', b: 'wife', shared: 'family' }
const LEDGER = {
  add({ title, list, due, repeat }) {
    const from = due || localDay(), day = new Date(from + 'T12:00')
    return http('POST', '/api/tasks', { title, personTag: TAG[list], ...(repeat === 'none' ? { dueDate: due || null }
      : { dueDate: from, frequency: repeat, weekday: day.getDay(), monthDay: day.getDate() }) })
  },
  edit: ({ id, series, title, due }) => series ? http('PATCH', `/api/tasks/series/${series}`, { title }) : http('PATCH', `/api/tasks/${id}`, { title, dueDate: due || null }),
  delete: ({ id, series }) => series ? http('DELETE', `/api/tasks/series/${series}`) : http('DELETE', `/api/tasks/${id}`),
  complete: ({ id }) => http('PATCH', `/api/tasks/${id}`, { completed: true }),
  undo: ({ id }) => http('PATCH', `/api/tasks/${id}`, { completed: false }),
}
// Plans and wishes go through the same routes the calendar's own pages use, so
// invitations, reminders and Google keep working exactly as they do there.
const CALENDAR = {
  'plan-add': ({ title, date, time, tag, category, notes }) => http('POST', '/api/events/create', { title: title.trim(), date, time: time || '00:00', allDay: !time, category, personTag: tag, notes: notes?.trim() || null }),
  'plan-accept': ({ id }) => http('POST', '/api/events/action', { action: 'accept', eventId: id }),
  'wish-add': ({ title }) => http('POST', '/api/bucket', { title }),
  'wish-done': ({ id, completed }) => http('PATCH', `/api/bucket/${id}`, { completed }),
}
/** On this computer only: ?day=2027-03-10 tries out another day of the year. */
export const isTest = location.hostname === 'localhost'
const DAY = isTest && new URLSearchParams(location.search).get('day')
export async function call(action, data = {}) {
  if (CALENDAR[action]) return CALENDAR[action](data)
  if (!LEDGER[action]) return http('POST', '/api/island', { action, data: DAY ? { ...data, day: DAY } : data })
  await LEDGER[action](data)
  return http('POST', '/api/island', { action: 'state' })
}
export async function listen(name, onMessage) {
  try {
    const { createClient } = await import('@supabase/supabase-js')
    channel = createClient(...LIVE, { auth: { persistSession: false } }).channel('island-' + name)
      .on('broadcast', { event: 'm' }, e => { const m = e.payload; if (m && m.tab !== tab) onMessage(m) }).subscribe()
  } catch { /* playing alone still works */ }
}
export function send(m) { if (channel?.state === 'joined') channel.send({ type: 'broadcast', event: 'm', payload: { ...m, tab } }) }
