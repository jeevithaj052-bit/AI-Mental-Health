import { useState } from 'react'
import { useStore, update, toast } from '../lib/store.js'

const FIELDS = [
  ['signs', 'My warning signs', 'Thoughts, moods or situations that tell me things are getting worse'],
  ['coping', 'Things I can do on my own', 'Breathing, a walk, music, a shower…'],
  ['people', 'People and places that help me feel better', 'Names or places that give me a lift'],
  ['safe', 'Making my space safer', 'One step to put distance between me and anything I could use to hurt myself']
]
const MSG = "Hi, I'm not feeling great right now. Can we talk for a bit?"
const waLink = n => { const d = n.replace(/\D/g, ''); return `https://wa.me/${d.length === 10 ? '91' + d : d}?text=${encodeURIComponent(MSG)}` }

export default function SafetyPlan({ go }) {
  const { safetyPlan = {} } = useStore(), list = safetyPlan.contacts || []
  const [c, setC] = useState({ name: '', wa: '', ig: '' }), [err, setErr] = useState('')
  const set = (k, v) => update(s => ({ ...s, safetyPlan: { ...(s.safetyPlan || {}), [k]: v } }))

  function add(e) {
    e.preventDefault()
    const wa = c.wa.replace(/[\s-]/g, ''), ig = c.ig.trim().replace(/^@/, '')
    if (c.name.trim().length < 2) return setErr('Enter a name')
    if (!wa && !ig) return setErr('Add a WhatsApp number or an Instagram username')
    if (wa && !/^\+?\d{10,14}$/.test(wa)) return setErr('WhatsApp number: 10 digits, or with country code like +91…')
    if (ig && !/^[A-Za-z0-9._]{1,30}$/.test(ig)) return setErr('Instagram username can have letters, numbers, dots and underscores')
    set('contacts', [...list, { id: Date.now(), name: c.name.trim(), wa, ig }]); setC({ name: '', wa: '', ig: '' }); setErr('')
  }
  function dm(ct) { // Instagram cannot prefill text, so copy it first
    navigator.clipboard?.writeText(MSG); toast('Message copied. Paste it in the chat.')
    window.open(`https://ig.me/m/${ct.ig}`, '_blank', 'noopener')
  }
  const planText = () => FIELDS.map(([k, t]) => `${t}\n${safetyPlan[k] || '-'}`).join('\n\n')

  return (
    <>
      <div className="page-head"><h2 className="page">My safety plan</h2><p className="sub">Write this when you feel okay, so it is ready when you do not. It stays on this device.</p></div>
      {FIELDS.map(([k, title, hint], i) => (
        <div className={`card tone-${i}`} key={k}>
          <div className="card-head"><h3>{title}</h3><p className="hint">{hint}</p></div>
          <textarea className="txt" rows={3} value={safetyPlan[k] || ''} onChange={e => set(k, e.target.value)} aria-label={title} style={{ width: '100%' }} />
        </div>
      ))}

      <div className="card">
        <div className="card-head"><h3>People I can message</h3><p className="hint">One tap opens WhatsApp or Instagram with them, ready to send.</p></div>
        {list.map(ct => (
          <div className="person" key={ct.id}>
            <b>{ct.name}</b>
            <div className="person-actions">
              {ct.wa && <a className="chip wa" href={waLink(ct.wa)} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
              {ct.ig && <button className="chip ig" onClick={() => dm(ct)}>Instagram</button>}
              <button className="chip" aria-label={`Remove ${ct.name}`} onClick={() => set('contacts', list.filter(x => x.id !== ct.id))}>Remove</button>
            </div>
          </div>
        ))}
        <form onSubmit={add} className="person-form">
          <input className="txt" placeholder="Name" aria-label="Contact name" maxLength={40} value={c.name} onChange={e => setC({ ...c, name: e.target.value })} />
          <input className="txt" placeholder="WhatsApp number" aria-label="WhatsApp number" inputMode="tel" value={c.wa} onChange={e => setC({ ...c, wa: e.target.value })} />
          <input className="txt" placeholder="Instagram @username" aria-label="Instagram username" value={c.ig} onChange={e => setC({ ...c, ig: e.target.value })} />
          <button className="btn small">Add person</button>
        </form>
        {err && <small className="err" role="alert">{err}</small>}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
          <a className="chip wa" href={`https://wa.me/?text=${encodeURIComponent(MSG)}`} target="_blank" rel="noopener noreferrer">Message someone on WhatsApp</a>
          <button className="chip" onClick={() => go('channels')}>Chat with MindCare on WhatsApp or Instagram</button>
        </div>
      </div>

      <div className="card help-urgent">
        <h3>If you might act on thoughts of harming yourself</h3>
        <p>Call 112 now, or Tele-MANAS at <b>14416</b> (India, 24/7).</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
          <button className="btn small" onClick={() => go('help')}>Open help page</button>
          <button className="btn small ghost" onClick={() => { navigator.clipboard?.writeText(planText()); toast('Plan copied') }}>Copy my plan</button>
          <a className="btn small ghost" style={{ textDecoration: 'none' }} href={`https://wa.me/?text=${encodeURIComponent(planText())}`} target="_blank" rel="noopener noreferrer">Share plan on WhatsApp</a>
        </div>
      </div>
    </>
  )
}
