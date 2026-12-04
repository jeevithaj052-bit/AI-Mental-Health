import { useState } from 'react'
import { MOODS } from '../lib/moods.js'
import { addRecord, toast } from '../lib/store.js'
import Icon from '../components/Icon.jsx'
import { classifyVoice, recordFeatures, demoFeatures } from '../lib/voice.js'

export default function Voice({ go }) {
  const [busy, setBusy] = useState(false)
  const [level, setLevel] = useState(0)
  const [status, setStatus] = useState('')
  const [res, setRes] = useState(null)   // { mood, conf, demo }
  const [saved, setSaved] = useState(false)
  const [noMic, setNoMic] = useState(false)

  async function start() {
    setRes(null); setSaved(false); setNoMic(false)
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
      setBusy(true)
      const f = await recordFeatures(6000, (lv, s) => { setLevel(lv); setStatus(`Listening… ${s}s`) })
      setBusy(false)
      if (!f) return setStatus("I couldn't hear much. Move closer to your mic and try again.")
      setStatus('Analysis complete.'); setRes({ ...classifyVoice(f), demo: false })
    } catch {
      setBusy(false); setNoMic(true)
      setStatus('Microphone is not available. Allow mic access in your browser, or run a demo analysis instead.')
    }
  }
  const demo = () => { setStatus('Demo result (not from your voice):'); setRes({ ...classifyVoice(demoFeatures()), demo: true }) }
  const save = () => { addRecord(res.mood, 'Voice Detection', '', res.conf); setSaved(true); toast('Voice result saved 💜') }

  return (
    <div className="card voice">
      <div className={`mic ${busy ? 'live' : ''}`} aria-hidden="true"><Icon name="mic" size={38} /></div>
      <h2 className="page" style={{ fontSize: 28 }}>Voice check-in</h2>
      <p className="sub" style={{ margin: '8px auto 22px' }}>Speak naturally for about 6 seconds and MindCare AI will estimate how you sound.</p>
      <button className="btn" disabled={busy} onClick={start}>{res ? 'Record again' : 'Start recording'}</button>
      {busy && <div className="meter"><i style={{ width: `${level * 100}%` }} /></div>}
      <p className="hint" style={{ marginTop: 16 }} aria-live="polite">{status}</p>
      {noMic && <button className="btn ghost small" style={{ marginTop: 12 }} onClick={demo}>Run demo analysis</button>}
      {res && (
        <div>
          <div className="result"><div className="big">{MOODS[res.mood].e}</div>
            <div><b style={{ fontSize: 22 }}>{MOODS[res.mood].label}</b><br /><small style={{ color: 'var(--muted)' }}>Confidence {res.conf}%</small></div></div>
          <div style={{ marginTop: 16, display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn small" disabled={saved} onClick={save}>Save to my records</button>
            <button className="btn small ghost" onClick={() => { if (!res.demo && !saved) save(); go('wellness') }}>See recommendations</button>
          </div>
        </div>
      )}
      <p className="disclaimer" style={{ marginTop: 22 }}>This is an estimate from loudness, pitch-like brightness and pauses in your voice. It runs on your device, and no audio is saved or uploaded. It isn't a diagnosis.</p>
    </div>
  )
}
