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
const emit = () => subs.forEach(s => s())
export const setContacts = c => { data = c; try { localStorage.setItem(K, JSON.stringify(c)) } catch { /* ignore */ } emit() }
export const resetContacts = () => { try { localStorage.removeItem(K) } catch { /* ignore */ } data = DEFAULTS; emit() }
export const useContacts = () => useSyncExternalStore(cb => (subs.add(cb), () => subs.delete(cb)), () => data)
export const validNumber = n => /^\+?[\d\s()-]{3,18}$/.test(n) && n.replace(/\D/g, '').length >= 3
export const tel = n => 'tel:' + (/^\d{10}$/.test(n) ? '+91' : '') + n.replace(/[^\d+]/g, '')
export const display = p => /^\d{10}$/.test(p) ? `+91 ${p.slice(0, 5)} ${p.slice(5)}` : p
