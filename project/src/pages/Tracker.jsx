import { useState } from 'react'
import { MOODS, TRACKER_MOODS, TAGS, INTENSITY } from '../lib/moods.js'
import { addRecord, toast } from '../lib/store.js'

export default function Tracker({ go }) {
  const [sel, setSel] = useState(null)
  const [intensity, setIntensity] = useState(3)
  const [tags, setTags] = useState([])
  const [note, setNote] = useState('')
  const toggle = t => setTags(a => (a.includes(t) ? a.filter(x => x !== t) : [...a, t]))

  return (
    <>
      <div className="page-head"><h2 className="page">How are you feeling?</h2><p className="sub">Take a moment to check in with yourself. It takes less than a minute.</p></div>
      <div className="card">
        <div className="card-head"><h3>Pick the mood closest to now</h3></div>
        <div className="moods" role="group" aria-label="Mood">
          {TRACKER_MOODS.map(k => (
            <button key={k} className="mood-btn" aria-pressed={sel === k} style={{ background: MOODS[k].bg }} onClick={() => setSel(k)}>
              <span className="e" aria-hidden="true">{MOODS[k].e}</span>{MOODS[k].label}
            </button>
          ))}
        </div>

        <div className="field">
          <label className="lbl" htmlFor="int">How strongly do you feel it?<span>{INTENSITY[intensity]}</span></label>
          <input id="int" type="range" min="1" max="5" step="1" value={intensity} onChange={e => setIntensity(Number(e.target.value))} />
        </div>

        <div className="field">
          <div className="lbl" id="tag-l">What's it connected to?<span>Optional</span></div>
          <div className="tags" role="group" aria-labelledby="tag-l">
            {TAGS.map(t => <button key={t} className="tagchip" aria-pressed={tags.includes(t)} onClick={() => toggle(t)}>{t}</button>)}
          </div>
        </div>

        <div className="field">
          <label className="lbl" htmlFor="note">Add a note<span>Optional</span></label>
          <textarea className="note" id="note" rows="3" placeholder="How was your day?" value={note} onChange={e => setNote(e.target.value)} />
        </div>

        <div style={{ marginTop: 26 }}>
          <button className="btn" disabled={!sel} onClick={() => { addRecord(sel, 'Mood Tracker', note.trim(), null, { intensity, tags }); toast('Mood saved'); go('dashboard') }}>Save check-in</button>
        </div>
      </div>
    </>
  )
}
