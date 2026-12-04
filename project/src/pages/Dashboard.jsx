import { todaysAffirmation } from '../lib/affirmations.js'
import { useState } from 'react'
import { useStore, update, addRecord, toast } from '../lib/store.js'
import { MOODS, TRACKER_MOODS, fmt, sameDay, mostCommon, streak, greeting } from '../lib/moods.js'
import { MILESTONES } from '../lib/milestones.js'
import RECS from '../data/recommendations.json'
import Breathe from '../components/Breathe.jsx'
import Garden from '../components/Garden.jsx'
import EventCard from '../components/EventCard.jsx'
import { BarChart } from '../components/Charts.jsx'
import { RecordRows, Empty } from '../components/Records.jsx'

const LOW = new Set(['sad', 'anxious', 'angry'])

export default function Dashboard({ go }) {
  const S = useStore(), recs = S.records, l = recs[0], mc = mostCommon(recs)
  const needsLog = S.reminders && !(l && sameDay(l.t, Date.now()))
  const name = S.profile.name
  const [who, setWho] = useState('')
  const st = streak(recs)
  const toolkit = S.toolkit || []

  return (
    <>
      {!S.welcomed && !name && (
        <div className="card welcome">
          <div style={{ flex: 1, minWidth: 220 }}><h3>Welcome to MindCare</h3><p className="hint">What should I call you? You can change this later in Settings.</p></div>
          <input className="txt" style={{ maxWidth: 220 }} aria-label="Your name" placeholder="Your name" maxLength={40} value={who} onChange={e => setWho(e.target.value)} />
          <button className="btn small" onClick={() => update(s => ({ ...s, welcomed: true, profile: { ...s.profile, name: who.trim() } }))}>{who.trim() ? 'Save' : 'Skip'}</button>
        </div>
      )}

      <div className="affirm" role="note"><span aria-hidden="true">✨</span><div><small>Today's thought</small><p>{todaysAffirmation()}</p></div></div>

      <section className="hero">
        <div>
          <p className="greet">{greeting()}{name ? `, ${name}` : ''}</p>
          <h2>How is your mind right now?</h2>
          <div className="hero-actions"><button className="btn" onClick={() => go('ritual')}>Start 1-minute ritual</button></div>
          <p className="quick-label">or just tap a mood</p>
          <div className="quick" role="group" aria-label="Quick mood check-in">
            {TRACKER_MOODS.map(k => (
              <button key={k} className="quick-btn" onClick={() => { addRecord(k, 'Mood Tracker'); toast(`Logged: ${MOODS[k].label}`) }}>
                <span aria-hidden="true">{MOODS[k].e}</span>{MOODS[k].label}
              </button>
            ))}
          </div>
          <p className="quick-note">
            {needsLog ? "You haven't checked in today. " : ''}One tap saves a check-in. <button className="link" onClick={() => go('tracker')}>Add details</button>
          </p>
        </div>
        <Breathe />
      </section>

      <div className="stats">
        <div className="stat"><div className="stat-v">{recs.length}</div><div className="stat-l">Check-ins</div></div>
        <div className="stat"><div className="stat-v">{st}<span style={{ fontSize: 16, fontFamily: 'var(--ui)', fontWeight: 700 }}>{st === 1 ? 'day' : 'days'}</span></div><div className="stat-l">Current streak</div></div>
        <div className="stat"><div className="stat-v">{mc ? MOODS[mc.mood].e : '–'} {mc ? MOODS[mc.mood].label : ''}</div><div className="stat-l">Most common mood</div></div>
        <div className="stat"><div className="stat-v">{(S.journal || []).length}</div><div className="stat-l">Journal entries</div></div>
      </div>

      <EventCard />

      <div className="card">
        <div className="card-head"><h3>Your garden</h3><p className="hint">A flower grows for every day you check in. Its colour is your mood and its height shows how bright it was.</p></div>
        <Garden records={recs} n={14} />
        {!recs.length && <p className="hint center" style={{ marginTop: 10 }}>Log your first mood and your first flower will grow.</p>}
      </div>

      {l ? (
        <div className="card">
          <div className="foryou">
            <div className="fy-mood" style={{ background: MOODS[l.mood].bg }}>{MOODS[l.mood].e}</div>
            <div>
              <h3 className="fy-title">{RECS[l.mood].head}</h3>
              <p className="fy-tip">{RECS[l.mood].tip}</p>
              {LOW.has(l.mood) && toolkit.length > 0 && (
                <div className="fy-toolkit"><b>From your toolkit</b><ul>{toolkit.slice(0, 3).map((t, i) => <li key={i}>{t}</li>)}</ul></div>
              )}
              <p className="hint" style={{ marginTop: 8 }}>Based on your latest check-in, {fmt(l.t)}.</p>
              <div className="fy-links">
                <button className="btn small" onClick={() => go('wellness')}>Open wellness plan</button>
                <button className="btn small ghost" onClick={() => go('journal')}>Write about it</button>
                <button className="btn small ghost" onClick={() => go('chat')}>Talk about it</button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="card"><Empty msg="No check-ins yet. Log a mood above to see your garden, trends and suggestions." go={go} /></div>
      )}

      {recs.length > 0 && (
        <>
          <div className="card"><div className="card-head"><h3>Mood distribution</h3><p className="hint">How often each mood has been recorded.</p></div><BarChart records={recs} /></div>
          <div className="card"><div className="card-head"><h3>Recent check-ins</h3></div><RecordRows list={recs.slice(0, 6)} /></div>
        </>
      )}

      <div className="card">
        <div className="card-head"><h3>Milestones</h3><p className="hint">Small wins for showing up. Nothing here ever expires or counts against you.</p></div>
        <div className="badges">
          {MILESTONES.map(m => {
            const got = m.test(S)
            return (
              <div key={m.id} className={`badge ${got ? 'got' : ''}`} title={got ? m.title : m.hint}>
                <span className="badge-i" aria-hidden="true">{m.icon}</span>
                <b>{m.title}</b><small>{got ? 'Earned' : m.hint}</small>
              </div>
            )
          })}
        </div>
      </div>
      <p className="disclaimer">MindCare AI shares general wellness information and emotional support. It is not a substitute for professional medical care.</p>
    </>
  )
}
