import { useSyncExternalStore } from 'react'
import moodCsv from '../../datasets/mood_history_sample.csv?raw'
import { parseCSV } from './csv.js'

const LEGACY = 'mindcare:v1', SESSION = 'mindcare:session'
const userKey = e => 'mindcare:u:' + e
const read = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
let current = null
const DEFAULT = { records: [], journal: [], profile: { name: '', photo: '' }, reminders: true, theme: 'system', welcomed: false, toolkit: [], event: null, reminderTime: '20:00', flags: {}, chat: [], chatFeedback: {}, savedReplies: [], safetyPlan: {}, account: null }

// Each signed-in account has its own data. Data from earlier single-user versions moves to the matching email.
function init() {
  const old = read(LEGACY)
  current = localStorage.getItem(SESSION) || old?.account?.email || null
  const raw = current && (read(userKey(current)) || (old?.account?.email === current ? old : null))
  if (!raw) { current = null; return { ...DEFAULT } }
  return { ...DEFAULT, ...raw }
}
let state = init()
const subs = new Set()
const emit = () => subs.forEach(s => s())
const persist = () => { if (!current) return; try { localStorage.setItem(userKey(current), JSON.stringify(state)); localStorage.setItem(SESSION, current) } catch { /* storage blocked */ } }

export function update(fn) { state = fn(state); persist(); emit() }
export function login(a) {
  const email = a.email.trim().toLowerCase(), old = read(LEGACY)
  const base = read(userKey(email)) || (old?.account?.email === email ? old : {})
  current = email
  state = { ...DEFAULT, theme: state.theme, ...base, welcomed: true, account: { ...a, email, t: Date.now() },
    profile: { name: base.profile?.name || a.name, photo: base.profile?.photo || a.picture || '' } }
  persist(); emit()
}
export function logout() {
  current = null; try { localStorage.removeItem(SESSION) } catch { /* ignore */ }
  state = { ...DEFAULT, theme: state.theme }; emit()
}
export const useStore = () =>
  useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => state)

// extra: optional { intensity: 1-5, tags: [] }
export const addRecord = (mood, source, note = '', conf = null, extra = {}) =>
  update(s => ({ ...s, records: [{ id: Date.now() + Math.random(), mood, source, note, conf, ...extra, t: Date.now() }, ...s.records] }))

// Loads datasets/mood_history_sample.csv as example history
export function loadSampleData() {
  const now = Date.now()
  const rows = parseCSV(moodCsv).map((r, i) => ({
    id: now - i, mood: r.mood, source: r.source, note: r.note,
    conf: r.confidence ? Number(r.confidence) : null,
    intensity: r.intensity ? Number(r.intensity) : undefined,
    tags: r.tags ? r.tags.split(';').filter(Boolean) : undefined,
    t: now - Number(r.days_ago) * 86400000 + i * 3600000
  }))
  update(s => ({ ...s, records: [...rows, ...s.records].sort((a, b) => b.t - a.t) }))
}
export const resetAll = () => update(s => ({ ...DEFAULT, account: s.account, theme: s.theme, reminderTime: s.reminderTime, welcomed: true }))

// Restore a backup file's contents (validated by the caller)
export const restore = obj => update(s => ({ ...DEFAULT, theme: s.theme, welcomed: true, ...obj, account: s.account, records: obj.records, journal: obj.journal || [], chat: obj.chat || [], chatFeedback: obj.chatFeedback || {}, savedReplies: obj.savedReplies || [], safetyPlan: obj.safetyPlan || {} }))

export const setFlag = k => update(s => ({ ...s, flags: { ...(s.flags || {}), [k]: true } }))
export const addJournal = (entry) =>
  update(s => ({ ...s, journal: [{ id: Date.now() + Math.random(), t: Date.now(), ...entry }, ...(s.journal || [])] }))
export const deleteJournal = id => update(s => ({ ...s, journal: s.journal.filter(e => e.id !== id) }))

export function toast(msg) {
  const el = document.createElement('div')
  el.className = 'toast'; el.textContent = msg
  document.body.appendChild(el); setTimeout(() => el.remove(), 2400)
}
