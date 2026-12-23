// When it is time to pray, worked out from the sun over Muscat the Ja'fari way:
// Fajr with the sun 16 degrees down, Maghrib once it is 4 degrees down.
// Dhuhr with Asr and Maghrib with Isha are prayed together, so there are three times a day.
const LAT = 23.588, LON = 58.383, ZONE = 4, R = Math.PI / 180
export const STAYS = 45 // minutes the picture greets you after Dhuhr and Maghrib. For Fajr, until sunrise.
export const PRAYERS = { fajr: 'Fajr', dhuhr: 'Dhuhr', maghrib: 'Maghrib' }

/** Minutes after midnight in Muscat, for a day written YYYY-MM-DD. */
export function prayerTimes(day) {
  const noon = Date.parse(day + 'T12:00:00Z') / 864e5 - 10957.5 - ZONE / 24 // days since the start of 2000
  const g = (357.529 + .98560028 * noon) * R, q = 280.459 + .98564736 * noon, L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = 23.439 * R
  const tilt = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / R / 15
  const eq = ((q / 15 - ra) % 24 + 36) % 24 - 12, mid = 12 + ZONE - LON / 15 - eq
  const from = down => Math.acos((-Math.sin(down * R) - Math.sin(LAT * R) * Math.sin(tilt)) / (Math.cos(LAT * R) * Math.cos(tilt))) / R / 15
  const at = h => Math.round(h * 60)
  return { fajr: at(mid - from(16)), sunrise: at(mid - from(.833)), dhuhr: Math.ceil(mid * 60 + 1), maghrib: at(mid + from(4)) }
}
const clock = m => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'am' : 'pm'}`
/** The prayer whose time has just come in, or null. Quiet away from Oman's clock, where these times would be wrong. */
export function prayerNow(now = new Date()) {
  if (now.getTimezoneOffset() !== -ZONE * 60) return null
  const local = new Date(now.getTime() + ZONE * 36e5).toISOString(), day = local.slice(0, 10), m = +local.slice(11, 13) * 60 + +local.slice(14, 16), t = prayerTimes(day)
  const id = m >= t.fajr && m < t.sunrise ? 'fajr' : ['dhuhr', 'maghrib'].find(k => m >= t[k] && m < t[k] + STAYS)
  return id ? { id, name: PRAYERS[id], key: `${day} ${id}`, time: clock(t[id]) } : null
}
