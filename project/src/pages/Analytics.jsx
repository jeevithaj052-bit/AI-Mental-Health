import { useState } from 'react'
import { useStore, toast } from '../lib/store.js'
import { makeWeekCard, shareOrDownload } from '../lib/shareCard.js'
import { MOODS, lastDays, dayMood, sameDay } from '../lib/moods.js'
import { weekSummary, tagEffects } from '../lib/insights.js'
import { LineChart } from '../components/Charts.jsx'
import { RecordRows, Empty } from '../components/Records.jsx'

const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function Analytics({ go }) {
  const S = useStore(), recs = S.records, total = recs.length
  const [busy, setBusy] = useState(false)
  async function share() {
    setBusy(true)
    try {
      const r = await shareOrDownload(await makeWeekCard(recs, S.profile.name))
      if (r === 'downloaded') toast('Image saved')
    } catch { toast('Could not create the image') }
    setBusy(false)
  }
  const head = <div className="page-head"><h2 className="page">Analytics</h2><p className="sub">Patterns in how you feel over time.</p></div>
  if (!total) return <>{head}<div className="card"><Empty msg="Analytics appear after you log a few moods." go={go} /></div></>

  const counts = Object.keys(MOODS).map(k => [k, recs.filter(r => r.mood === k).length]).filter(x => x[1] > 0)
  let acc = 0
  const stops = counts.map(([k, n]) => { const a = acc / total * 100; acc += n; return `${MOODS[k].c} ${a}% ${acc / total * 100}%` }).join(',')
  const voice = recs.filter(r => r.source === 'Voice Detection').slice(0, 4)
  const days = lastDays(28)
  const summary = weekSummary(recs), effects = tagEffects(recs)
  const maxD = Math.max(0.5, ...effects.map(e => Math.abs(e.diff)))

  const by = Array.from({ length: 7 }, () => [])
  recs.forEach(r => by[new Date(r.t).getDay()].push(MOODS[r.mood].y))
  const avgs = by.map((a, i) => (a.length ? [i, a.reduce((s, x) => s + x, 0) / a.length] : null)).filter(Boolean)
  const best = total >= 5 && avgs.length >= 2 ? [...avgs].sort((a, b) => b[1] - a[1])[0][0] : null
  const week = recs.filter(r => r.t > Date.now() - 7 * 86400000).length

  return (
    <>
      {head}
      <div className="card">
        <div className="card-head" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}><h3 style={{ flex: 1 }}>Your week in words</h3>
          <button className="btn small ghost" disabled={busy} onClick={share}>{busy ? 'Creating…' : 'Share my week'}</button></div>
        {summary.length ? <ul className="summary">{summary.map(t => <li key={t}>{t}</li>)}</ul> : <p className="hint">Check in a few times this week to get a summary.</p>}
        <div className="insights" style={{ marginTop: 18 }}>
          <div className="insight"><small>Brightest weekday overall</small><b>{best !== null ? DOW[best] : 'Keep logging'}</b></div>
          <div className="insight"><small>Check-ins this week</small><b>{week}</b></div>
          <div className="insight"><small>All-time check-ins</small><b>{total}</b></div>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3>What lifts or weighs on your mood</h3>
          <p className="hint">Compares days with each tag to your average. This shows patterns, not causes.</p></div>
        {effects.length ? (
          <div className="effects">
            {effects.map(e => (
              <div className="effect" key={e.tag}>
                <span className="effect-name">{e.tag}<small>{e.n}×</small></span>
                <div className="effect-bar" role="img" aria-label={`${e.tag}: ${e.diff > 0 ? 'lifts' : 'weighs on'} your mood`}>
                  <i style={{ width: `${Math.min(50, Math.abs(e.diff) / maxD * 50)}%`, [e.diff >= 0 ? 'left' : 'right']: '50%', background: e.diff >= 0 ? 'var(--ok)' : 'var(--anxious)' }} />
                </div>
                <span className="effect-note">{Math.abs(e.diff) < 0.15 ? 'neutral' : e.diff > 0 ? 'lifts' : 'weighs on'}</span>
              </div>
            ))}
          </div>
        ) : <p className="hint">Add tags (like Work or Sleep) to at least 3 check-ins each and patterns will show up here.</p>}
      </div>

      <div className="card">
        <div className="card-head"><h3>Mood trend</h3><p className="hint">Your last {Math.min(12, total)} check-ins, oldest to newest.</p></div>
        {total >= 2 ? <LineChart records={recs} /> : <p className="empty">Log at least two moods to see a trend.</p>}
      </div>

      <div className="card">
        <div className="card-head"><h3>Last 28 days</h3><p className="hint">The outlined square is today.</p></div>
        <div className="cal">
          {days.map(d => {
            const m = dayMood(recs, d)
            return (
              <div key={d.toISOString()} className={`cal-cell ${sameDay(d, Date.now()) ? 'today' : ''}`} style={m ? { background: MOODS[m].bg } : null}
                title={`${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}: ${m ? MOODS[m].label : 'no check-in'}`}>
                {m ? MOODS[m].e : <small style={{ color: 'var(--muted)', fontSize: 12 }}>{d.getDate()}</small>}
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><h3>Mood composition</h3><p className="hint">Across all {total} check-ins.</p></div>
          <div className="donut-wrap">
            <div className="donut" style={{ background: `conic-gradient(${stops})` }} role="img" aria-label="Mood composition" />
            <div className="legend">{counts.map(([k, n]) => <div key={k}><i style={{ background: MOODS[k].c }} />{MOODS[k].label}: {n} ({Math.round(n / total * 100)}%)</div>)}</div>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h3>Voice check-ins</h3><p className="hint">Your most recent ones.</p></div>
          {voice.length ? <RecordRows list={voice} /> : <p className="hint">None yet. Try one from the Voice page.</p>}
        </div>
      </div>
    </>
  )
}
