import { useState } from 'react'
import { useStore, update } from '../lib/store.js'

// The user's own list of things that help. Shown on Wellness and on the dashboard when mood is low.
export default function Toolkit() {
  const { toolkit = [] } = useStore()
  const [text, setText] = useState('')
  const add = () => {
    const t = text.trim()
    if (!t || toolkit.length >= 8) return
    update(s => ({ ...s, toolkit: [...(s.toolkit || []), t] })); setText('')
  }
  return (
    <div className="card">
      <div className="card-head"><h3>My coping toolkit</h3><p className="hint">Things that have helped you before. You will see these on harder days.</p></div>
      {toolkit.length > 0 && (
        <ul className="check" style={{ marginBottom: 14 }}>
          {toolkit.map((t, i) => (
            <li key={i}><span>{t}</span>
              <button className="link" style={{ color: 'var(--muted)', fontSize: 13 }} aria-label={`Remove ${t}`} onClick={() => update(s => ({ ...s, toolkit: s.toolkit.filter((_, j) => j !== i) }))}>Remove</button></li>
          ))}
        </ul>
      )}
      {toolkit.length < 8 ? (
        <div className="toolkit-add">
          <input className="txt" aria-label="Add something that helps" maxLength={80} placeholder="e.g. Call Didi, tea on the balcony, my favourite playlist"
            value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
          <button className="btn small" disabled={!text.trim()} onClick={add}>Add</button>
        </div>
      ) : <p className="hint">Your toolkit is full (8 items). Remove one to add another.</p>}
    </div>
  )
}
