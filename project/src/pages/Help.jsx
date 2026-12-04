import Contacts from '../components/Contacts.jsx'
const STEPS = [
  ['5', 'things you can see'], ['4', 'things you can touch'], ['3', 'things you can hear'],
  ['2', 'things you can smell'], ['1', 'thing you can taste']
]
export default function Help({ go }) {
  return (
    <>
      <div className="page-head"><h2 className="page">Get help</h2><p className="sub">If things feel like too much right now, you deserve support from a real person. You don't have to handle this alone.</p></div>

      <div className="card help-urgent">
        <h3>If you are in immediate danger</h3>
        <p>Call your local emergency number now. In India, dial <b>112</b>. If you can, tell someone near you what is happening.</p>
      </div>

      <div className="card"><div className="card-head"><h3>Support and emergency numbers</h3></div><Contacts editable /></div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><h3>Talk to someone</h3><p className="hint">Free, confidential support lines.</p></div>
          <ul className="check">
            <li><span><b>Tele-MANAS (India):</b> 14416 or 1800-891-4416, 24/7</span></li>
            <li><span><b>KIRAN (India):</b> 1800-599-0019, 24/7</span></li>
            <li><span><b>Outside India:</b> findahelpline.com lists lines by country</span></li>
          </ul>
          <p className="hint" style={{ marginTop: 12 }}>Numbers can change, so please check them before relying on them.</p>
        </div>
        <div className="card">
          <div className="card-head"><h3>Ground yourself: 5-4-3-2-1</h3><p className="hint">Look around you and name slowly:</p></div>
          <ul className="check">{STEPS.map(([n, t]) => <li key={n}><span><b>{n}</b> {t}</span></li>)}</ul>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3>Small things that can help right now</h3></div>
        <ul className="check">
          <li><span>Message or call someone you trust, even just to say "I'm not okay today".</span></li>
          <li><span>Drink some water and sit somewhere comfortable.</span></li>
          <li><span>Breathe out slowly, longer than you breathe in, for one minute.</span></li>
        </ul>
        <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn small" onClick={() => go('wellness')}>Guided breathing</button>
          <button className="btn small ghost" onClick={() => go('chat')}>Talk in chat</button>
        </div>
      </div>
      <p className="disclaimer">MindCare AI is not a medical service and cannot diagnose or treat any condition.</p>
    </>
  )
}
