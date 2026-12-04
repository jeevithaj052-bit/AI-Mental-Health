// Support and emergency numbers. Anyone using the app can edit them on the Help page; saved on this device.
import { useSyncExternalStore } from 'react'
const K = 'mindcare:contacts'
export const DEFAULTS = {
  support: { name: 'MindCare support', phone: '7892210295' },
  emergency: [['National emergency', '112'], ['Tele-MANAS (mental health, 24/7)', '14416'], ['KIRAN helpline (24/7)', '1800-599-0019'],
    ['Police', '100'], ['Ambulance', '108'], ['Women helpline', '181'], ['CHILDLINE', '1098']]
}
const load = () => { try { const c = JSON.parse(localStorage.getItem(K)); if (c?.support && Array.isArray(c.emergency)) return c } catch { /* use defaults */ } return DEFAULTS }
let data = load(); const subs = new Set()
if (typeof fetch === 'function') {
  fetch('/api/contacts').then(r => r.ok ? r.json() : null).then(c => {
    if (c?.support && Array.isArray(c.emergency)) {
      data = c
      try { localStorage.setItem(K, JSON.stringify(c)) } catch { /* ignore */ }
      emit()
    }
  }).catch(() => {})
}
const emit = () => subs.forEach(s => s())
export const setContacts = c => {
  data = c
  try { localStorage.setItem(K, JSON.stringify(c)) } catch { /* ignore */ }
  emit()
  // When the companion server is running, save contacts centrally so all visitors see the same list.
  // If unavailable, keep the browser-local copy as a fallback.
  return fetch('/api/contacts', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) })
    .then(r => { if (!r.ok) throw new Error('Shared contacts are unavailable'); return r.json() })
    .catch(() => null)
}
export const resetContacts = () => { try { localStorage.removeItem(K) } catch { /* ignore */ } return setContacts(DEFAULTS) }
export const useContacts = () => useSyncExternalStore(cb => (subs.add(cb), () => subs.delete(cb)), () => data)
export const validNumber = n => /^\+?[\d\s()-]{3,18}$/.test(n) && n.replace(/\D/g, '').length >= 3
export const tel = n => 'tel:' + (/^\d{10}$/.test(n) ? '+91' : '') + n.replace(/[^\d+]/g, '')
export const display = p => /^\d{10}$/.test(p) ? `+91 ${p.slice(0, 5)} ${p.slice(5)}` : p
