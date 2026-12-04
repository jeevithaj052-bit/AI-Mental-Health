import { MOODS } from './moods.js'

const avg = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null)
const DAY = 86400000

// Plain-language summary of the last 7 days
export function weekSummary(records) {
  const now = Date.now()
  const thisW = records.filter(r => r.t > now - 7 * DAY)
  const lastW = records.filter(r => r.t <= now - 7 * DAY && r.t > now - 14 * DAY)
  if (!thisW.length) return []
  const out = [`You checked in ${thisW.length} ${thisW.length === 1 ? 'time' : 'times'} in the last 7 days.`]
  const c = {}
  thisW.forEach(r => (c[r.mood] = (c[r.mood] || 0) + 1))
  const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]
  out.push(`${MOODS[top[0]].label} showed up most often (${top[1]} of ${thisW.length}).`)
  const a1 = avg(thisW.map(r => MOODS[r.mood].y)), a0 = avg(lastW.map(r => MOODS[r.mood].y))
  if (a0 !== null) {
    const d = a1 - a0
    out.push(Math.abs(d) < 0.3 ? 'Your overall mood was about the same as the week before.'
      : d > 0 ? 'Your overall mood was brighter than the week before.'
      : 'Your overall mood was lower than the week before. Be gentle with yourself.')
  }
  const byDay = {}
  thisW.forEach(r => { const k = new Date(r.t).toDateString(); (byDay[k] = byDay[k] || []).push(MOODS[r.mood].y) })
  const days = Object.entries(byDay).map(([k, v]) => [k, avg(v)]).sort((a, b) => b[1] - a[1])
  if (days.length >= 2 && days[0][1] > days[days.length - 1][1])
    out.push(`Your brightest day was ${new Date(days[0][0]).toLocaleDateString(undefined, { weekday: 'long' })}.`)
  return out
}

// How each tag relates to your mood, compared with your overall average. Needs 3+ uses of a tag.
export function tagEffects(records) {
  const overall = avg(records.map(r => MOODS[r.mood].y))
  const m = {}
  records.forEach(r => (r.tags || []).forEach(t => (m[t] = m[t] || []).push(MOODS[r.mood].y)))
  return Object.entries(m).filter(([, v]) => v.length >= 3)
    .map(([tag, v]) => ({ tag, n: v.length, diff: avg(v) - overall }))
    .sort((a, b) => b.diff - a.diff)
}
