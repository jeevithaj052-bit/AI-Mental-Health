import { useState } from 'react'
import { useStore, update } from '../lib/store.js'
import { daysUntil } from '../lib/moods.js'

function advice(d) {
  if (d > 14) return 'There is time. Plan small, steady steps and protect your sleep.'
  if (d > 3) return 'Keep your routine steady. Short study blocks with real breaks work better than long ones.'
  if (d > 0) return 'Light review only. Sleep, water and a short walk matter more than extra hours.'
  if (d === 0) return 'Today is the day. Breathe slowly, eat something, and trust the work you have done.'
  return 'This date has passed. Well done for getting through it. Add a new event whenever you are ready.'
}

// Countdown to something that matters (exam, interview, deadline), with tips that change as it gets closer
export default function EventCard() {
  const { event } = useStore()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [date, setDate] = useState('')

  if (!event && !editing) return (
    <div className="card event-empty">
      <div><h3>Something coming up?</h3><p className="hint">Add an exam, interview or deadline and I will keep an eye on it with you.</p></div>
      <button className="btn small ghost" onClick={() => setEditing(true)}>Add an event</button>
    </div>
  )
  if (editing) return (
    <div className="card">
      <div className="card-head"><h3>Add an event</h3></div>
      <div className="event-form">
        <div><label className="lbl" htmlFor="en">What is it?</label><input id="en" className="txt" maxLength={40} placeholder="e.g. Maths exam" value={name} onChange={e => setName(e.target.value)} /></div>
        <div><label className="lbl" htmlFor="ed">Date</label><input id="ed" className="txt" type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
      </div>
      <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
        <button className="btn small" disabled={!name.trim() || !date} onClick={() => { update(s => ({ ...s, event: { name: name.trim(), date } })); setEditing(false) }}>Save</button>
        <button className="btn small ghost" onClick={() => setEditing(false)}>Cancel</button>
      </div>
    </div>
  )
  const d = daysUntil(event.date)
  return (
    <div className="card event">
      <div className="event-count"><b>{Math.abs(d)}</b><span>{d === 0 ? 'today' : d > 0 ? (d === 1 ? 'day to go' : 'days to go') : (Math.abs(d) === 1 ? 'day ago' : 'days ago')}</span></div>
      <div style={{ flex: 1, minWidth: 220 }}>
        <h3>{event.name}</h3>
        <p className="hint" style={{ fontSize: 15, marginTop: 6 }}>{advice(d)}</p>
      </div>
      <button className="btn small ghost" onClick={() => update(s => ({ ...s, event: null }))}>{d < 0 ? 'Clear' : 'Remove'}</button>
    </div>
  )
}
