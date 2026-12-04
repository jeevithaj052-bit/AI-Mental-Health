import { useEffect, useRef, useState } from 'react'
import { useStore, update, addRecord, toast } from '../lib/store.js'
import { getReply } from '../lib/chat.js'
import { MOODS, TRACKER_MOODS, fmtTime } from '../lib/moods.js'
import Icon from '../components/Icon.jsx'

const QUICK = [
  'I feel anxious and overwhelmed',
  'I feel sad today',
  'Help me calm down in 2 minutes',
  'I need some motivation',
  'I feel lonely',
  'Help me sleep better'
]

const COPING_TOOLS = [
  { label: '5–4–3–2–1 grounding', prompt: 'Guide me through the 5–4–3–2–1 grounding exercise one step at a time.' },
  { label: 'One-minute reset', prompt: 'Guide me through a gentle one-minute reset with simple breathing instructions.' },
  { label: 'Challenge a thought', prompt: 'Help me gently examine a stressful thought without judging me. Ask one question at a time.' },
  { label: 'Small next step', prompt: 'Help me choose one small, realistic next step for what is bothering me.' },
  { label: 'Gratitude pause', prompt: 'Guide me through a short, pressure-free gratitude reflection.' },
  { label: 'Sleep wind-down', prompt: 'Suggest a gentle 10-minute wind-down routine to help me prepare for sleep.' }
]
const WELCOME = "Hi, I'm MindCare AI. I'm here to listen and support your general wellness. How are you feeling today? You can share as much or as little as you like."
const CALMING = new Set(['sad', 'anxious', 'angry'])

function downloadTranscript(messages) {
  const content = messages.map(m => `[${m.t ? new Date(m.t).toLocaleString() : 'Session'}] ${m.role === 'user' ? 'You' : 'MindCare AI'}:\n${m.text}`).join('\n\n')
  const blob = new Blob([`MindCare AI conversation\nFor personal reflection only.\n\n${content}`], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = `mindcare-chat-${new Date().toISOString().slice(0, 10)}.txt`; a.click()
  URL.revokeObjectURL(url)
  toast('Conversation export prepared')
}

export default function Chat({ go }) {
  const S = useStore()
  const [typing, setTyping] = useState(false)
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const [checkMood, setCheckMood] = useState('')
  const [intensity, setIntensity] = useState(3)
  const [checkNote, setCheckNote] = useState('')
  const [toolsOpen, setToolsOpen] = useState(false)
  const box = useRef(null)
  const recognition = useRef(null)
  const chat = S.chat.length ? S.chat : [{ role: 'bot', text: WELCOME }]
  const last = chat.length - 1

  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight }, [S.chat, typing])
  useEffect(() => () => { if (recognition.current) recognition.current.stop() }, [])

  function send(value = text) {
    const message = String(value ?? '').trim()
    if (!message || typing) return
    const history = S.chat.length ? S.chat : [{ role: 'bot', text: WELCOME, t: Date.now() }]
    const userMessage = { role: 'user', text: message, t: Date.now() }
    setText('')
    update(s => ({ ...s, chat: [...(s.chat.length ? s.chat : history), userMessage].slice(-100) }))
    setTyping(true)
    // The current local model is deterministic apart from choosing among supportive response variants.
    const reply = getReply(message)
    window.setTimeout(() => {
      setTyping(false)
      update(s => ({ ...s, chat: [...s.chat, { role: 'bot', text: reply.text, mood: reply.mood, crisis: !!reply.crisis, t: Date.now() }].slice(-100) }))
    }, 450)
  }

  function listen(textToRead) {
    if (!('speechSynthesis' in window)) return toast('Text-to-speech is not supported in this browser')
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(textToRead)
    utterance.rate = 0.95
    window.speechSynthesis.speak(utterance)
  }

  function voiceInput() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return toast('Voice input is not supported here. Try Chrome or type your message.')
    if (listening && recognition.current) { recognition.current.stop(); setListening(false); return }
    const r = new SpeechRecognition()
    recognition.current = r
    r.lang = 'en-IN'; r.interimResults = true; r.continuous = false
    r.onstart = () => setListening(true)
    r.onresult = e => {
      const transcript = Array.from(e.results).map(x => x[0].transcript).join(' ')
      setText(transcript)
    }
    r.onerror = () => { setListening(false); toast('Could not capture speech. Please try again or type.') }
    r.onend = () => setListening(false)
    r.start()
  }

  function logMood(i, mood) {
    if (!MOODS[mood]) return
    addRecord(mood, 'Chat')
    update(s => ({ ...s, chat: s.chat.map((m, j) => j === i ? { ...m, logged: true } : m) }))
    toast(`Logged: ${MOODS[mood].label}`)
  }

  function saveCheckIn() {
    if (!checkMood) return toast('Choose a mood first')
    addRecord(checkMood, 'Chat check-in', checkNote.trim(), null, { intensity })
    setCheckNote(''); toast('Check-in saved to your mood tracker')
  }

  function saveReply(m) {
    const exists = (S.savedReplies || []).some(x => x.text === m.text && x.t === m.t)
    if (exists) return toast('Already saved to your reflection library')
    update(s => ({ ...s, savedReplies: [{ text: m.text, t: m.t || Date.now() }, ...(s.savedReplies || [])].slice(0, 50) }))
    toast('Reply saved for later reflection')
  }

  function rateReply(m, rating) {
    update(s => ({ ...s, chatFeedback: { ...(s.chatFeedback || {}), [m.t || m.text.slice(0, 24)]: rating } }))
    toast('Thanks for your feedback')
  }

  function clearChat() {
    if (!window.confirm('Clear this conversation from this browser? This cannot be undone.')) return
    update(s => ({ ...s, chat: [] }))
    toast('Conversation cleared')
  }

  return (
    <>
      <div className="page-head"><h2 className="page">MindCare AI Chat</h2><p className="sub">A private-feeling space to reflect, find small next steps, and practise wellness skills.</p></div>
      <div className="card checkin-card">
        <div className="card-head"><h3>Quick mood check-in</h3><p className="hint">A small check-in can help you notice patterns. You can skip this anytime.</p></div>
        <div className="mood-picks" role="group" aria-label="Choose your current mood">
          {TRACKER_MOODS.map(k => <button key={k} className="mood-pick" aria-pressed={checkMood === k} onClick={() => setCheckMood(k)}>{MOODS[k].e} <span>{MOODS[k].label}</span></button>)}
        </div>
        <div className="checkin-bottom">
          <label className="intensity-control">Intensity: <b>{intensity}/5</b><input type="range" min="1" max="5" value={intensity} onChange={e => setIntensity(Number(e.target.value))} aria-label="Mood intensity from 1 to 5" /></label>
          <input className="txt checkin-note" value={checkNote} onChange={e => setCheckNote(e.target.value)} placeholder="Optional note (avoid private identifying details)" aria-label="Optional check-in note" maxLength={240} />
          <button className="btn small" onClick={saveCheckIn} disabled={!checkMood}>Save check-in</button>
        </div>
      </div>
      <div className="card chat">
        <div className="chat-head">
          <div className="chat-av" aria-hidden="true" />
          <div><b>MindCare AI</b><small>Wellness companion · not a therapist</small></div>
          <button className="btn small ghost" title="Download conversation as a text file" onClick={() => downloadTranscript(chat)}>Export</button>
          {S.chat.length > 0 && <button className="btn small ghost" onClick={clearChat}>Clear</button>}
          <button className="link" style={{ fontSize: 13 }} onClick={() => go('help')}>Get help</button>
        </div>
        <div className="coping-tools">
          <button className="qchip" onClick={() => setToolsOpen(v => !v)} aria-expanded={toolsOpen}>✦ Wellness tools {toolsOpen ? '−' : '+'}</button>
          {toolsOpen && <div className="tool-grid">{COPING_TOOLS.map(tool => <button key={tool.label} className="tool-tile" onClick={() => { send(tool.prompt); setToolsOpen(false) }} disabled={typing}><b>{tool.label}</b><span>Start guided support</span></button>)}</div>}
        </div>
        <div className="msgs" ref={box} role="log" aria-live="polite" aria-relevant="additions text">
          {chat.map((m, i) => m.role === 'user' ? (
            <div className="m user" key={`${m.t || i}-${i}`}><div className="bub">{m.text}</div>{m.t && <div className="meta">You · {fmtTime(m.t)}</div>}</div>
          ) : (
            <div className="m" key={`${m.t || i}-${i}`}>
              <div className="bub">{m.text}</div>
              <div className="meta">{m.t && <span>{fmtTime(m.t)}</span>}<button onClick={() => listen(m.text)}>Listen</button><button onClick={() => { navigator.clipboard?.writeText(m.text).then(() => toast('Reply copied')).catch(() => toast('Copy is unavailable in this browser')) }}>Copy</button><button onClick={() => saveReply(m)}>☆ Save</button></div>
              {m.role !== 'user' && <div className="reply-feedback" aria-label="Rate this reply"><span>Was this helpful?</span><button aria-pressed={S.chatFeedback?.[m.t] === 'yes'} onClick={() => rateReply(m, 'yes')}>👍</button><button aria-pressed={S.chatFeedback?.[m.t] === 'no'} onClick={() => rateReply(m, 'no')}>👎</button></div>}
              {m.crisis && <div className="act-row"><button className="act" onClick={() => go('help')}>Open support resources</button><a className="act" href="https://findahelpline.com/" target="_blank" rel="noreferrer">Find a helpline</a></div>}
              {i === last && m.mood && MOODS[m.mood] && (
                <div className="act-row">
                  <button className="act" disabled={m.logged} onClick={() => logMood(i, m.mood)}>{m.logged ? `Logged as ${MOODS[m.mood].label}` : `Save mood: ${MOODS[m.mood].label} ${MOODS[m.mood].e}`}</button>
                  {CALMING.has(m.mood) && <button className="act" onClick={() => go('wellness')}>Try a breathing exercise</button>}
                  <button className="act" onClick={() => go('journal')}>Reflect in journal</button>
                </div>
              )}
            </div>
          ))}
          {typing && <div className="m"><div className="bub"><div className="dots" aria-label="MindCare AI is preparing a reply"><i /><i /><i /></div></div></div>}
        </div>
        <div className="qchips" aria-label="Suggested prompts">{QUICK.map(q => <button key={q} className="qchip" onClick={() => send(q)} disabled={typing}>{q}</button>)}</div>
        <div className="composer">
          <textarea rows="1" placeholder="Write what's on your mind… (Enter to send)" aria-label="Message" value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
          <button className="send" aria-label={listening ? 'Stop voice input' : 'Speak message'} title={listening ? 'Stop voice input' : 'Voice input'} onClick={voiceInput} style={{ opacity: listening ? 0.65 : 1 }}><Icon name="mic" size={18} /></button>
          <button className="send" aria-label="Send message" title="Send message" onClick={() => send()} disabled={!text.trim() || typing}><Icon name="send" size={18} /></button>
        </div>
      </div>
      {(S.savedReplies || []).length > 0 && <div className="card saved-replies"><div className="card-head"><h3>Saved reflections <span className="hint">({S.savedReplies.length})</span></h3><p className="hint">Replies you chose to keep for later.</p></div>{S.savedReplies.slice(0, 3).map((r, i) => <article className="saved-reply" key={`${r.t}-${i}`}><p>{r.text}</p><small>{fmtTime(r.t)}</small><button className="link" onClick={() => { update(s => ({ ...s, savedReplies: s.savedReplies.filter((_, j) => j !== i) })); toast('Saved reply removed') }}>Remove</button></article>)}{S.savedReplies.length > 3 && <p className="hint">Showing the 3 most recent saved replies.</p>}</div>}
      <p className="disclaimer">Your conversation is stored in this browser on this device and is not sent to a server by this demo. Avoid entering identifying or highly sensitive details. MindCare AI offers general wellness support, not diagnosis or emergency care.</p>
    </>
  )
}
