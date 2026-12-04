import { useMemo, useState } from 'react'
import raw from '../../datasets/journal_prompts.csv?raw'
import { parseCSV } from '../lib/csv.js'
import { useStore, addJournal, deleteJournal, addRecord, toast } from '../lib/store.js'
import { MOODS, TRACKER_MOODS, fmt } from '../lib/moods.js'

const PROMPTS = parseCSV(raw)

export default function Journal() {
  const S = useStore(), entries = S.journal || []
  const [offset, setOffset] = useState(0)
  const [text, setText] = useState('')
  const [mood, setMood] = useState(null)
  const [query, setQuery] = useState('')
  const prompt = PROMPTS[(Math.floor(Date.now() / 86400000) + offset) % PROMPTS.length]

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? entries.filter(e => (e.text + ' ' + e.prompt).toLowerCase().includes(q)) : entries
  }, [entries, query])

  function save() {
    if (!text.trim()) return
    addJournal({ prompt: prompt.prompt, text: text.trim(), mood })
    if (mood) addRecord(mood, 'Journal', '')
    setText(''); setMood(null); toast('Entry saved')
  }

  return (
    <>
      <div className="page-head"><h2 className="page">Journal</h2><p className="sub">Writing for a few minutes can untangle your thoughts. Only you can read this.</p></div>
      <div className="card">
        <div className="card-head"><p className="hint" style={{ textTransform: 'capitalize' }}>Today's prompt · {prompt.category}</p>
          <h3 style={{ marginTop: 6, fontSize: 24 }}>{prompt.prompt}</h3></div>
        <label className="sr" htmlFor="j">Your journal entry</label>
        <textarea id="j" className="note" rows="6" placeholder="Start writing…" value={text} onChange={e => setText(e.target.value)} />
        <div className="field">
          <div className="lbl" id="jm">How do you feel after writing?<span>Optional, also saves a check-in</span></div>
          <div className="tags" role="group" aria-labelledby="jm">
            {TRACKER_MOODS.map(k => <button key={k} className="tagchip" aria-pressed={mood === k} onClick={() => setMood(mood === k ? null : k)}>{MOODS[k].e} {MOODS[k].label}</button>)}
          </div>
        </div>
        <div style={{ marginTop: 22, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn" disabled={!text.trim()} onClick={save}>Save entry</button>
          <button className="btn ghost" onClick={() => setOffset(o => o + 1)}>Different prompt</button>
        </div>
      </div>

      <div className="card">
        <div className="card-head" style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <h3 style={{ flex: 1 }}>Your entries {entries.length ? <span className="hint">({entries.length})</span> : null}</h3>
          {entries.length > 0 && <input className="txt" style={{ maxWidth: 240 }} type="search" placeholder="Search entries" aria-label="Search entries" value={query} onChange={e => setQuery(e.target.value)} />}
        </div>
        {!entries.length && <p className="hint">Nothing here yet. Your first entry will appear here.</p>}
        {entries.length > 0 && !shown.length && <p className="hint">No entries match "{query}".</p>}
        <div className="list">
          {shown.map(e => (
            <article className="entry" key={e.id}>
              <div className="entry-top">
                <span className="hint">{fmt(e.t)}</span>
                {e.mood && <span className="tag" style={{ margin: 0 }}>{MOODS[e.mood].e} {MOODS[e.mood].label}</span>}
                <button className="link" style={{ marginLeft: 'auto', color: 'var(--muted)' }} onClick={() => { if (confirm('Delete this entry?')) deleteJournal(e.id) }}>Delete</button>
              </div>
              <p className="entry-prompt">{e.prompt}</p>
              <p className="entry-text">{e.text}</p>
            </article>
          ))}
        </div>
      </div>
    </>
  )
}
