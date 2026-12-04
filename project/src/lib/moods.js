export const MOODS = {
  happy:   { label: 'Happy',   e: '😊', c: 'var(--happy)',   bg: 'linear-gradient(160deg,#fff2a8,#fbd24e)', y: 5 },
  calm:    { label: 'Calm',    e: '😌', c: 'var(--calm)',    bg: 'linear-gradient(160deg,#c9f7e1,#7be8bd)', y: 4 },
  neutral: { label: 'Neutral', e: '😐', c: 'var(--neutral)', bg: 'linear-gradient(160deg,#e3e5fb,#c6caf2)', y: 3 },
  sad:     { label: 'Sad',     e: '😔', c: 'var(--sad)',     bg: 'linear-gradient(160deg,#d3e2ff,#a9c3fa)', y: 1 },
  anxious: { label: 'Anxious', e: '😟', c: 'var(--anxious)', bg: 'linear-gradient(160deg,#ffd6ec,#f6a9d3)', y: 2 },
  angry:   { label: 'Angry',   e: '😠', c: 'var(--angry)',   bg: 'linear-gradient(160deg,#ffd9d3,#f5a398)', y: 1 }
}
export const TRACKER_MOODS = ['happy', 'calm', 'neutral', 'sad', 'anxious']
export const TAGS = ['Work', 'Study', 'Family', 'Friends', 'Sleep', 'Health', 'Money', 'Exercise']
export const INTENSITY = ['', 'Very mild', 'Mild', 'Moderate', 'Strong', 'Very strong']

export const fmt = t => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
export const fmtTime = t => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
export const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString()

export function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export function mostCommon(records) {
  const c = {}
  records.forEach(r => (c[r.mood] = (c[r.mood] || 0) + 1))
  const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]
  return top ? { mood: top[0], n: top[1] } : null
}

// Consecutive days with at least one record, counting back from today (or yesterday)
export function streak(records) {
  const days = new Set(records.map(r => new Date(r.t).toDateString()))
  const d = new Date()
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1)
  let n = 0
  while (days.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1) }
  return n
}

// The last n calendar days, oldest first
export function lastDays(n) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (n - 1 - i)); return d
  })
}
// Most recent mood recorded on a given day (records are newest first)
export const dayMood = (records, d) => records.find(r => sameDay(r.t, d))?.mood ?? null

// Longest run of consecutive days with a check-in, ever
export function longestStreak(records) {
  const days = [...new Set(records.map(r => new Date(new Date(r.t).toDateString()).getTime()))].sort((a, b) => a - b)
  let best = 0, run = 0
  days.forEach((d, i) => { run = i && Math.round((d - days[i - 1]) / 86400000) === 1 ? run + 1 : 1; best = Math.max(best, run) })
  return best
}
// Whole days from today until a yyyy-mm-dd date (negative if past)
export function daysUntil(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  const target = new Date(y, m - 1, d), today = new Date(); today.setHours(0, 0, 0, 0)
  return Math.round((target - today) / 86400000)
}
