import { useEffect, useRef, useState } from 'react'
import { getReply } from '../lib/chat.js'

const SETUP = {
  whatsapp: ['Create a Meta developer app and add the WhatsApp product (free test number included).', 'Copy the access token and phone number ID into .env (see .env.example).', 'Run npm run server, expose port 8787 with a tunnel such as ngrok.', 'In Meta webhooks, set the callback URL to <your-https-url>/webhook/whatsapp, your verify token, and subscribe to "messages".'],
  instagram: ['Switch an Instagram account to Professional (Business or Creator) and link it to your Meta app.', 'Enable Instagram messaging, then copy the access token into .env.', 'Run npm run server and expose it over https.', 'Set the webhook callback to <your-https-url>/webhook/instagram and subscribe to "messages".']
}

export default function Channels() {
  const [ch, setCh] = useState('whatsapp')
  const [status, setStatus] = useState(null)
  const [log, setLog] = useState([{ from: 'bot', text: 'Try the chatbot as it would appear in a message thread. Send HELP to see the commands.' }])
  const [text, setText] = useState('')
  const end = useRef()
  useEffect(() => { fetch('/api/status').then(r => r.json()).then(setStatus).catch(() => setStatus(false)) }, [])
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [log])

  async function send(e) {
    e.preventDefault()
    const t = text.trim(); if (!t) return
    setText(''); setLog(l => [...l, { from: 'me', text: t }])
    let reply
    try { reply = (await (await fetch('/api/simulate', { method: 'POST', body: JSON.stringify({ channel: ch, text: t }) })).json()).text }
    catch { reply = getReply(t).text } // server not running: use the in-browser engine
    if (reply) setLog(l => [...l, { from: 'bot', text: reply }])
  }
  const on = status && status[ch]

  return (
    <>
      <div className="page-head"><h2 className="page">Channels</h2><p className="sub">Let people reach MindCare inside WhatsApp and Instagram. Both use the same chatbot as this app.</p></div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        {['whatsapp', 'instagram'].map(c => <button key={c} className={'btn small' + (c === ch ? '' : ' ghost')} onClick={() => setCh(c)}>{c === 'whatsapp' ? 'WhatsApp' : 'Instagram'}</button>)}
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-head"><h3>Preview</h3><p className="hint">{status === false ? 'Server offline, using the in-browser chatbot.' : 'Talking to the channel server (nothing is sent to Meta).'}</p></div>
          <div style={{ height: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, padding: 4 }} aria-live="polite">
            {log.map((m, i) => <div key={i} style={{ alignSelf: m.from === 'me' ? 'flex-end' : 'flex-start', maxWidth: '82%', whiteSpace: 'pre-wrap', padding: '8px 12px', borderRadius: 14, background: m.from === 'me' ? 'var(--accent, #6a4be0)' : 'rgba(128,128,128,.15)', color: m.from === 'me' ? '#fff' : 'inherit' }}>{m.text}</div>)}
            <div ref={end} />
          </div>
          <form onSubmit={send} style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Type a message" aria-label="Message" style={{ flex: 1 }} />
            <button className="btn small">Send</button>
          </form>
        </div>
        <div className="card">
          <div className="card-head"><h3>{ch === 'whatsapp' ? 'WhatsApp' : 'Instagram'} setup</h3><p className="hint">Status: {on ? 'connected (credentials found)' : 'not connected yet'}</p></div>
          <ol style={{ paddingLeft: 18, display: 'grid', gap: 8 }}>{SETUP[ch].map((s, i) => <li key={i}>{s}</li>)}</ol>
          <p className="hint" style={{ marginTop: 12 }}>Keep tokens in .env on the server, never in the React code. Replies are only allowed within about 24 hours of the person's last message.</p>
        </div>
      </div>
      <div className="card">
        <div className="card-head"><h3>What people can do in chat</h3></div>
        <ul className="check">
          <li><span><b>Just talk:</b> mood detection and supportive replies, with the crisis message and helplines for risk words</span></li>
          <li><span><b>MOOD 1-5, SUMMARY, BREATHE, HELP:</b> quick check-in tools</span></li>
          <li><span><b>STOP / START / DELETE:</b> opt out, opt back in, or erase their data</span></li>
        </ul>
        <p className="hint" style={{ marginTop: 12 }}>Privacy: the server stores only a hashed ID and mood labels, never message text. Meta processes the messages themselves, so tell users that.</p>
      </div>
    </>
  )
}
