import { useEffect, useState } from 'react'
import { useStore } from '../lib/store.js'
import { MOODS } from '../lib/moods.js'
import { startAmbient, stopAmbient } from '../lib/ambient.js'
import RECS from '../data/recommendations.json'
import Breathe from '../components/Breathe.jsx'
import Toolkit from '../components/Toolkit.jsx'

const SOUNDS = [['off', 'Off'], ['rain', 'Soft rain'], ['deep', 'Deep calm'], ['ocean', 'Ocean']]

export default function Wellness({ go }) {
  const l = useStore().records[0]
  const R = l ? RECS[l.mood] : null
  const [sound, setSound] = useState('off')
  useEffect(() => () => stopAmbient(), []) // stop when leaving the page
  const pick = k => { setSound(k); k === 'off' ? stopAmbient() : startAmbient(k) }

  return (
    <>
      <div className="page-head"><h2 className="page">Wellness</h2>
        <p className="sub">{l ? `Suggestions for your latest mood: ${MOODS[l.mood].label.toLowerCase()} ${MOODS[l.mood].e}` : 'Start with a few slow breaths. Log a mood to get music, movement and tips that fit.'}</p></div>

      <div className="card">
        <div className="card-head center"><h3>Guided breathing</h3><p className="hint">Follow the circle. Breathe in as it grows, out as it shrinks.</p></div>
        <Breathe large />
        <div className="center" style={{ marginTop: 18 }}>
          <p className="hint" id="amb" style={{ marginBottom: 10 }}>Background sound</p>
          <div className="seg" role="group" aria-labelledby="amb">
            {SOUNDS.map(([k, label]) => <button key={k} aria-pressed={sound === k} onClick={() => pick(k)}>{label}</button>)}
          </div>
          <p className="hint" style={{ marginTop: 8, fontSize: 12.5 }}>Sounds are generated on your device. Turn your volume down first.</p>
        </div>
      </div>

      <Toolkit />

      {R ? (
        <>
          <div className="card"><h3 style={{ marginBottom: 6 }}>{R.head}</h3><p className="hint" style={{ fontSize: 15 }}>{R.tip}</p></div>
          <div className="grid-2">
            <div className="card">
              <div className="card-head"><h3>Music</h3><p className="hint">{R.music.t}: {R.music.d}.</p></div>
              <a className="btn small spotify" style={{ textDecoration: 'none', display: 'inline-block' }} target="_blank" rel="noopener noreferrer"
                href={`https://open.spotify.com/search/${encodeURIComponent(R.music.q)}`}>Open in Spotify</a>
            </div>
            <div className="card">
              <div className="card-head"><h3>Movement</h3><p className="hint">{R.ex.d}.</p></div>
              <ul className="check">{R.ex.list.map(x => <li key={x}><span>{x}</span></li>)}</ul>
            </div>
          </div>
        </>
      ) : (
        <div className="card center"><p className="hint" style={{ marginBottom: 14 }}>No check-ins yet.</p><button className="btn small" onClick={() => go('tracker')}>Log a mood</button></div>
      )}
      <p className="disclaimer">These are general wellness suggestions, not medical advice.</p>
    </>
  )
}
