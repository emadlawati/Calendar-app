// The family's year. Pure dates and no pictures, so the server and the page agree.
// Islamic dates start from Umm al-Qura and move with the calendar's own Hijri setting.
const DAY = 864e5
const at = day => new Date(day + 'T12:00:00Z')
export const plus = (day, n) => new Date(at(day).getTime() + n * DAY).toISOString().slice(0, 10)
export const between = (a, b) => Math.round((at(b) - at(a)) / DAY)
let hijri
function lunar(day, offset = 0) {
  hijri ||= new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', timeZone: 'UTC' })
  const p = hijri.formatToParts(at(plus(day, offset))); return [+p.find(q => q.type === 'month').value, +p.find(q => q.type === 'day').value]
}
// Each stays a few days after its first, so nobody has to hurry. First match wins.
const LUNAR = [
  { id: 'fitr', title: 'Eid al-Fitr', month: 10, from: 1, to: 7 }, { id: 'adha', title: 'Eid al-Adha', month: 12, from: 10, to: 16 },
  { id: 'mawlid', title: 'Mawlid', month: 3, from: 12, to: 17 }, { id: 'ramadan', title: 'Ramadan', month: 9, from: 1, to: 30 },
]
/**
 * o: { offset, birthdays: [{ who, name, on: 'MM-DD' }], anniversary: 'MM-DD' }
 * Everything being celebrated on this day, the most personal first. `start` is its first day.
 */
export function celebrating(day, o = {}) {
  const solar = (on, days) => { if (!on) return null; for (let n = 0; n < days; n++) if (plus(day, -n).slice(5) === on) return plus(day, -n); return null }
  const out = []
  for (const b of o.birthdays || []) { const start = solar(b.on, 4); if (start) out.push({ id: 'birthday', who: b.who, title: `${b.name}'s birthday`, start }) }
  const love = solar(o.anniversary, 4); if (love) out.push({ id: 'anniversary', title: 'Our anniversary', start: love })
  const [m, d] = lunar(day, o.offset)
  for (const e of LUNAR) if (e.month === m && d >= e.from && d <= e.to) out.push({ id: e.id, title: e.title, start: plus(day, e.from - d) })
  const flag = solar('11-20', 4); if (flag) out.splice(out.findIndex(e => e.id === 'ramadan') >>> 0, 0, { id: 'national', title: 'National Day', start: flag })
  return out
}
/** What is coming, soonest first. */
export function ahead(day, o = {}, days = 200) {
  const out = []
  for (let n = 1; n <= days; n++) { const d = plus(day, n); for (const e of celebrating(d, o)) if (e.start === d) out.push({ ...e, days: n }) }
  return out
}
export const isEid = list => list.find(e => e.id === 'fitr' || e.id === 'adha')
export const isFriday = day => at(day).getUTCDay() === 5
const MEAL = /\b(dinner|supper|iftar|suhoor|bbq|barbecue|grill|mashakeek|restaurant|date night)\b|عشاء|إفطار|افطار|فطور|سحور|مشاكيك|مطعم/i
export const isMeal = title => MEAL.test(title || '')
