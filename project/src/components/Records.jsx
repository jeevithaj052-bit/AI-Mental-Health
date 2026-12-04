import { MOODS, fmt } from '../lib/moods.js'
import { loadSampleData } from '../lib/store.js'

const SOURCE = { 'Voice Detection': 'Voice check-in', 'Mood Tracker': 'Mood tracker', Chat: 'From chat', Journal: 'From journal', Ritual: 'Daily ritual' }

export function RecordRows({ list }) {
  return (
    <div className="list">
      {list.map(r => (
        <div className="row" key={r.id}>
          <div className="chip-e" style={{ background: MOODS[r.mood].bg }}>{MOODS[r.mood].e}</div>
          <div className="row-main">
            <b>{MOODS[r.mood].label}{r.intensity ? <span className="row-sub"> · {['', 'very mild', 'mild', 'moderate', 'strong', 'very strong'][r.intensity]}</span> : null}</b>
            <span className="row-sub">
              {SOURCE[r.source] || r.source}{r.conf ? ` · ${r.conf}% confidence` : ''}{r.note ? ` · ${r.note}` : ''}
            </span>
            {r.tags?.length ? <div>{r.tags.map(t => <span className="tag" key={t}>{t}</span>)}</div> : null}
          </div>
          <div className="when">{fmt(r.t)}</div>
        </div>
      ))}
    </div>
  )
}

export function Empty({ msg, go }) {
  return (
    <div className="empty">
      <div className="glyph" aria-hidden="true">🌱</div>
      <p>{msg}</p>
      <button className="btn small" onClick={() => go('tracker')}>Log a mood</button>
      <button className="btn small ghost" onClick={loadSampleData}>Load sample data</button>
    </div>
  )
}
