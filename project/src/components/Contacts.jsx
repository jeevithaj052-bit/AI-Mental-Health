import { useState } from 'react'
import { useContacts, setContacts, resetContacts, validNumber, display, tel } from '../lib/contacts.js'
import { toast } from '../lib/store.js'

export default function Contacts({ editable = false }) {
  const C = useContacts(), [d, setD] = useState(null), [err, setErr] = useState('')
  const row = (i, k, v) => setD(x => ({ ...x, emergency: x.emergency.map((r, j) => j === i ? Object.assign([...r], { [k]: v }) : r) }))

  async function save() {
    const bad = d.support.name.trim().length < 2 || !validNumber(d.support.phone) || d.emergency.some(([n, p]) => n.trim().length < 2 || !validNumber(p))
    if (bad) return setErr('Every entry needs a name (2+ letters) and a valid phone number.')
    const shared = await setContacts({ support: { name: d.support.name.trim(), phone: d.support.phone.trim() }, emergency: d.emergency.map(([n, p]) => [n.trim(), p.trim()]) })
    setD(null); setErr('')
    toast(shared ? 'Numbers saved for everyone' : 'Saved on this browser only; start the server to share')
  }

  if (d) return (
    <div className="contacts">
      <label className="lbl" htmlFor="cs-n">Support name</label>
      <input className="txt" id="cs-n" maxLength={40} value={d.support.name} onChange={e => setD({ ...d, support: { ...d.support, name: e.target.value } })} />
      <label className="lbl" htmlFor="cs-p" style={{ marginTop: 10 }}>Support number</label>
      <input className="txt" id="cs-p" inputMode="tel" value={d.support.phone} onChange={e => setD({ ...d, support: { ...d.support, phone: e.target.value } })} />
      <div className="sec-t" style={{ marginTop: 14 }}>Emergency numbers</div>
      {d.emergency.map(([n, p], i) => (
        <div className="person-form" key={i}>
          <input className="txt" aria-label="Name" maxLength={40} value={n} onChange={e => row(i, 0, e.target.value)} />
          <input className="txt" aria-label="Number" inputMode="tel" value={p} onChange={e => row(i, 1, e.target.value)} />
          <button type="button" className="chip" onClick={() => setD(x => ({ ...x, emergency: x.emergency.filter((_, j) => j !== i) }))}>Remove</button>
        </div>
      ))}
      <button type="button" className="chip" style={{ marginTop: 10 }} onClick={() => setD(x => ({ ...x, emergency: [...x.emergency, ['', '']] }))}>+ Add a number</button>
      {err && <small className="err" role="alert">{err}</small>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
        <button type="button" className="btn small" onClick={save}>Save</button>
        <button type="button" className="btn small ghost" onClick={() => { setD(null); setErr('') }}>Cancel</button>
        <button type="button" className="btn small ghost" onClick={() => confirm('Restore the original numbers?') && (resetContacts(), setD(null))}>Reset to defaults</button>
      </div>
    </div>
  )

  return (
    <div className="contacts">
      <div className="contact-main">
        <div><b>{C.support.name}</b><small>Questions, feedback or help using the app</small></div>
        <a className="btn small" href={tel(C.support.phone)}>Call {display(C.support.phone)}</a>
      </div>
      <div className="sec-t" style={{ marginTop: 14 }}>Emergency numbers</div>
      <ul className="check">
        {C.emergency.map(([n, num], i) => <li key={i}><span><b>{n}:</b> <a href={tel(num)}>{num}</a></span></li>)}
      </ul>
      <p className="hint">If you are in immediate danger, call 112. Numbers can change, so please check them before relying on them.</p>
      {editable && <button type="button" className="chip" onClick={() => setD(JSON.parse(JSON.stringify(C)))}>Add or edit numbers</button>}
    </div>
  )
}
