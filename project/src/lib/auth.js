// Local accounts. Passwords are salted + hashed (PBKDF2) and kept in this browser only.
// This separates users on one device; it is not server-side security.
const K = 'mindcare:users'
const load = () => { try { return JSON.parse(localStorage.getItem(K)) || {} } catch { return {} } }
const save = u => localStorage.setItem(K, JSON.stringify(u))
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
const unhex = s => Uint8Array.from(s.match(/../g).map(h => parseInt(h, 16)))
async function hash(pw, salt) {
  if (!globalThis.crypto?.subtle) throw new Error('Passwords need a secure page. Open the app on localhost or https.')
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 150000 }, k, 256))
}
const fails = {}

export async function register({ name, email, phone, password }) {
  const u = load(), e = email.toLowerCase()
  if (u[e]) return { error: u[e].hash ? 'An account with this email already exists. Please sign in.' : 'This email already uses Google sign-in. Tap Continue with Google.' }
  const salt = crypto.getRandomValues(new Uint8Array(16))
  u[e] = { name, phone, salt: hex(salt), hash: await hash(password, salt) }; save(u)
  return { account: { name, email: e, phone, via: 'form' } }
}
export async function verify(email, password) {
  const e = email.toLowerCase(), u = load()[e], f = fails[e] || { n: 0, until: 0 }
  if (Date.now() < f.until) return { error: `Too many attempts. Try again in ${Math.ceil((f.until - Date.now()) / 1000)} seconds.` }
  if (u && !u.hash) return { error: 'This email uses Google sign-in. Tap Continue with Google.' }
  const ok = u && (await hash(password, unhex(u.salt))) === u.hash
  if (!ok) { f.n++; if (f.n >= 5) { f.n = 0; f.until = Date.now() + 30000 } fails[e] = f; return { error: 'Email or password is incorrect.' } }
  fails[e] = { n: 0, until: 0 }
  return { account: { name: u.name, email: e, phone: u.phone || '', via: 'form' } }
}
export function registerGoogle(p) { const u = load(), e = p.email.toLowerCase(); u[e] = { ...u[e], name: u[e]?.name || p.name }; save(u) }
