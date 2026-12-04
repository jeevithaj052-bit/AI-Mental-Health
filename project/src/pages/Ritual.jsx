import { useState } from 'react'
import raw from '../../datasets/journal_prompts.csv?raw'
import { parseCSV } from '../lib/csv.js'
import { useStore, addRecord, addJournal } from '../lib/store.js'
import { MOODS, TRACKER_MOODS, streak } from '../lib/moods.js'
import Breathe from '../components/Breathe.jsx'
import Garden from '../components/Garden.jsx'

const GRATITUDE = parseCSV(raw).filter(p => p.category === 'gratitude')

// A 1-minute daily ritual: breathe, name your mood, write one line. Ends with a new flower.
export default function Ritual({ go }) {
  const S = useStore()
  const [step, setStep] = useState(0)
  const [mood, setMood] = useState(null)
  const [text, setText] = useState('')
  const prompt = GRATITUDE[Math.floor(Date.now() / 86400000) % GRATITUDE.length]
  const titles = ['Breathe', 'Check in', 'One line']

  function finish() {
    addRecord(mood, 'Ritual')
    if (text.trim()) addJournal({ prompt: prompt.prompt, text: text.trim(), mood })
    setStep(3)
  }

  return (
    <div className="ritual">
      {step < 3 && (
        <div className="steps" aria-label={`Step ${step + 1} of 3: ${titles[step]}`}>
          {titles.map((t, i) => <span key={t} className={`step ${i === step ? 'on' : i < step ? 'done' : ''}`}>{t}</span>)}
        </div>
      )}

      {step === 0 && (
        <div className="card center">
          <h2 className="page" style={{ fontSize: 28 }}>Three slow breaths</h2>
          <p className="sub" style={{ margin: '8px auto 6px' }}>Breathe in as the circle grows, out as it shrinks.</p>
          <Breathe auto target={3} onDone={() => setStep(1)} />
          <button className="link" onClick={() => setStep(1)}>Skip the breathing</button>
        </div>
      )}

      {step === 1 && (
        <div className="card center">
          <h2 className="page" style={{ fontSize: 28 }}>How do you feel right now?</h2>
          <div className="moods" style={{ margin: '24px 0' }} role="group" aria-label="Mood">
            {TRACKER_MOODS.map(k => (
              <button key={k} className="mood-btn" aria-pressed={mood === k} style={{ background: MOODS[k].bg }} onClick={() => setMood(k)}>
                <span className="e" aria-hidden="true">{MOODS[k].e}</span>{MOODS[k].label}
              </button>
            ))}
          </div>
          <button className="btn" disabled={!mood} onClick={() => setStep(2)}>Next</button>
        </div>
      )}

      {step === 2 && (
        <div className="card">
          <p className="hint">One line, if you like</p>
          <h2 className="page" style={{ fontSize: 26, margin: '6px 0 16px' }}>{prompt.prompt}</h2>
          <label className="sr" htmlFor="rt">Your answer</label>
          <textarea id="rt" className="note" rows="3" placeholder="A few words are enough…" value={text} onChange={e => setText(e.target.value)} />
          <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn" onClick={finish}>Finish ritual</button>
            <button className="btn ghost" onClick={() => { setText(''); finish() }}>Skip writing</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="card center">
          <h2 className="page" style={{ fontSize: 30 }}>A new flower has grown</h2>
          <p className="sub" style={{ margin: '8px auto 18px' }}>Thank you for taking a minute for yourself. {streak(S.records) > 1 ? `That is ${streak(S.records)} days in a row.` : 'Welcome to your garden.'}</p>
          <Garden records={S.records} n={7} />
          <div style={{ marginTop: 22, display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => go('dashboard')}>Back to dashboard</button>
            <button className="btn ghost" onClick={() => go('wellness')}>More calm</button>
          </div>
        </div>
      )}
    </div>
  )
}
