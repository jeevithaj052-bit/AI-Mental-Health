// MindCare channel server: connects WhatsApp (Cloud API) and Instagram (Messaging API) to the
// same chatbot engine the app uses. Zero dependencies, Node 18+.   Run: npm run server
import fs from 'fs'
import http from 'http'
import path from 'path'
import crypto from 'crypto'
import { fileURLToPath } from 'url'
import { parseCSV } from '../src/lib/csv.js'
import { trainClassifier } from '../src/lib/nb.js'
import { createEngine } from '../src/lib/engine.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
try { // tiny .env loader
  for (const l of fs.readFileSync(path.join(root, '.env'), 'utf8').split('\n')) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2]
  }
} catch { /* no .env */ }
const E = process.env, PORT = +E.PORT || 8787, GV = E.GRAPH_VERSION || 'v21.0'
const model = trainClassifier(parseCSV(fs.readFileSync(path.join(root, 'datasets/emotion_dataset.csv'), 'utf8')))
const getReply = createEngine(JSON.parse(fs.readFileSync(path.join(root, 'src/data/responses.json'), 'utf8')), model.classify)

// ---- Minimal per-user store. IDs are hashed; message text is never saved, only mood labels.
const DB = path.join(root, 'server/data/users.json'); fs.mkdirSync(path.dirname(DB), { recursive: true })
let users = {}; try { users = JSON.parse(fs.readFileSync(DB, 'utf8')) } catch { /* first run */ }
const save = () => fs.writeFileSync(DB, JSON.stringify(users))
const uid = (ch, id) => crypto.createHash('sha256').update(ch + ':' + id + (E.HASH_SALT || '')).digest('hex').slice(0, 24)
const seen = new Set() // de-duplicate webhook retries

const CHANNELS = {
  whatsapp: {
    ready: () => E.WHATSAPP_TOKEN && E.WHATSAPP_PHONE_ID && E.WHATSAPP_VERIFY_TOKEN,
    max: 4000,
    send: (to, body) => graph(`https://graph.facebook.com/${GV}/${E.WHATSAPP_PHONE_ID}/messages`, E.WHATSAPP_TOKEN,
      { messaging_product: 'whatsapp', to, type: 'text', text: { body } })
  },
  instagram: {
    ready: () => E.INSTAGRAM_TOKEN && E.INSTAGRAM_VERIFY_TOKEN,
    max: 900, // Instagram text messages are limited to 1000 bytes
    send: (to, text) => graph(`https://graph.instagram.com/${GV}/me/messages`, E.INSTAGRAM_TOKEN,
      { recipient: { id: to }, message: { text } })
  }
}
async function graph(url, token, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
  if (!r.ok) console.error('send failed', r.status, (await r.text()).slice(0, 300))
}

// ---- Conversation logic: commands first, then the shared chatbot engine.
const MENU = 'MindCare commands:\nMOOD 1-5 – rate how strong your last mood is\nSUMMARY – your last 7 days\nBREATHE – 1-minute breathing guide\nSTOP – pause messages\nDELETE – erase your data\nOr just tell me how you feel.'
const BREATHE = 'Breathe in through your nose for 4… hold for 4… out slowly for 6. Repeat 5 times, softening your shoulders each time.'
const WELCOME = 'Hi, I\'m MindCare, a wellness companion (not a doctor or therapist). I only keep mood labels, never your messages, and you can send DELETE anytime to erase them. Reply HELP for commands.\n\n'
const EMOJI = { happy: '😊', calm: '😌', neutral: '😐', sad: '😔', anxious: '😟', angry: '😠' }

export function handle(channel, from, text) {
  const id = uid(channel, from), u = users[id] ||= { moods: [], optedOut: false, welcomed: false }
  const cmd = text.trim().toUpperCase()
  let out
  if (cmd === 'STOP') { u.optedOut = true; out = 'Okay, I\'ll stay quiet. Send START whenever you want to talk again.' }
  else if (cmd === 'START') { u.optedOut = false; out = 'Welcome back. How are you feeling?' }
  else if (u.optedOut) return null
  else if (cmd === 'DELETE') { delete users[id]; save(); return 'All your MindCare data has been erased.' }
  else if (cmd === 'HELP' || cmd === 'MENU') out = MENU
  else if (cmd === 'BREATHE') out = BREATHE
  else if (/^MOOD\s*[1-5]$/.test(cmd) && u.moods.length) { u.moods.at(-1).intensity = +cmd.slice(-1); out = 'Saved. Thanks for checking in.' }
  else if (cmd === 'SUMMARY') {
    const w = u.moods.filter(m => m.t > Date.now() - 7 * 864e5), n = {}
    w.forEach(m => n[m.mood] = (n[m.mood] || 0) + 1)
    out = w.length ? 'Your last 7 days:\n' + Object.entries(n).map(([k, v]) => `${EMOJI[k] || ''} ${k}: ${v}`).join('\n') : 'No check-ins yet this week. Tell me how you feel today.'
  } else {
    const r = getReply(text)
    if (r.mood && !r.crisis) u.moods.push({ mood: r.mood, t: Date.now() }), u.moods = u.moods.slice(-200)
    out = r.text
  }
  if (!u.welcomed) { u.welcomed = true; out = WELCOME + out }
  save(); return out
}

// ---- HTTP
const readBody = req => new Promise(res => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => res(Buffer.concat(c))) })
const json = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)) }
const validSig = (raw, sig) => {
  if (!E.META_APP_SECRET) return E.ALLOW_UNSIGNED === '1'
  const want = 'sha256=' + crypto.createHmac('sha256', E.META_APP_SECRET).update(raw).digest('hex')
  return !!sig && sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))
}
async function reply(ch, to, text) {
  const out = handle(ch, to, text); if (!out) return
  await CHANNELS[ch].send(to, out.slice(0, CHANNELS[ch].max))
}


// ---- Shared support and emergency contacts (stored on the server for all visitors)
const CONTACTS_FILE = path.join(root, 'server/data/contacts.json')
const DEFAULT_CONTACTS = {
  support: { name: 'MindCare support', phone: '7892210295' },
  emergency: [['National emergency', '112'], ['Tele-MANAS (mental health, 24/7)', '14416'],
    ['KIRAN helpline (24/7)', '1800-599-0019'], ['Police', '100'], ['Ambulance', '108'],
    ['Women helpline', '181'], ['CHILDLINE', '1098']]
}
let contacts = DEFAULT_CONTACTS
try { contacts = JSON.parse(fs.readFileSync(CONTACTS_FILE, 'utf8')) } catch { /* use defaults */ }
function saveContacts(c) {
  fs.mkdirSync(path.dirname(CONTACTS_FILE), { recursive: true })
  fs.writeFileSync(CONTACTS_FILE, JSON.stringify(c, null, 2))
}
const validPhone = n => typeof n === 'string' && /^\+?[\d\s()-]{3,18}$/.test(n) && n.replace(/\D/g, '').length >= 3
function validContacts(c) {
  return c && c.support && typeof c.support.name === 'string' && c.support.name.trim().length >= 2 &&
    validPhone(c.support.phone) && Array.isArray(c.emergency) && c.emergency.length <= 100 &&
    c.emergency.every(r => Array.isArray(r) && typeof r[0] === 'string' && r[0].trim().length >= 2 && validPhone(r[1]))
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), p = url.pathname
  try {
    if (req.method === 'GET' && p === '/api/status')
      return json(res, 200, { whatsapp: !!CHANNELS.whatsapp.ready(), instagram: !!CHANNELS.instagram.ready(), signed: !!E.META_APP_SECRET })
    if (req.method === 'GET' && p === '/api/contacts')
      return json(res, 200, contacts)
    if (req.method === 'PUT' && p === '/api/contacts') {
      const c = JSON.parse((await readBody(req)).toString() || '{}')
      if (!validContacts(c)) return json(res, 400, { error: 'Invalid contact list' })
      contacts = { support: { name: c.support.name.trim(), phone: c.support.phone.trim() },
        emergency: c.emergency.map(([n, phone]) => [n.trim(), phone.trim()]) }
      try { saveContacts(contacts); return json(res, 200, { ok: true, contacts }) }
      catch { return json(res, 500, { error: 'Could not save shared contacts' }) }
    }
    if (req.method === 'POST' && p === '/api/simulate') { // used by the Channels page; never sends anything
      const b = JSON.parse((await readBody(req)).toString() || '{}')
      return json(res, 200, { text: handle(b.channel === 'instagram' ? 'instagram' : 'whatsapp', 'sim-' + (b.user || 'demo'), String(b.text || '').slice(0, 1000)) })
    }
    const ch = p === '/webhook/whatsapp' ? 'whatsapp' : p === '/webhook/instagram' ? 'instagram' : null
    if (!ch) return json(res, 404, { error: 'not found' })
    if (req.method === 'GET') { // Meta's one-time webhook verification
      const ok = url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === E[ch.toUpperCase() + '_VERIFY_TOKEN']
      res.writeHead(ok ? 200 : 403); return res.end(ok ? url.searchParams.get('hub.challenge') : 'forbidden')
    }
    const raw = await readBody(req)
    if (!validSig(raw, req.headers['x-hub-signature-256'])) return json(res, 401, { error: 'bad signature' })
    res.writeHead(200); res.end('ok') // acknowledge fast, process after
    const body = JSON.parse(raw.toString())
    const events = ch === 'whatsapp'
      ? (body.entry || []).flatMap(e => e.changes || []).flatMap(c => c.value?.messages || []).map(m => ({ id: m.id, from: m.from, text: m.type === 'text' ? m.text.body : null }))
      : (body.entry || []).flatMap(e => e.messaging || []).filter(m => m.message && !m.message.is_echo).map(m => ({ id: m.message.mid, from: m.sender.id, text: m.message.text || null }))
    for (const ev of events) {
      if (seen.has(ev.id)) continue; seen.add(ev.id); if (seen.size > 5000) seen.clear()
      await reply(ch, ev.from, ev.text ?? 'I can only read text messages for now. Tell me in words how you are feeling.')
    }
  } catch (e) { console.error(e); if (!res.headersSent) json(res, 500, { error: 'server error' }) }
}).listen(PORT, () => console.log(`MindCare channel server on :${PORT}  whatsapp=${!!CHANNELS.whatsapp.ready()} instagram=${!!CHANNELS.instagram.ready()}`))
