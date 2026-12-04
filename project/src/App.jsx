import { useEffect, useState } from 'react'
import { useStore, logout } from './lib/store.js'
import { useContacts, display, tel } from './lib/contacts.js'
import Icon from './components/Icon.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Chat from './pages/Chat.jsx'
import Tracker from './pages/Tracker.jsx'
import Analytics from './pages/Analytics.jsx'
import Voice from './pages/Voice.jsx'
import Wellness from './pages/Wellness.jsx'
import Settings from './pages/Settings.jsx'
import Journal from './pages/Journal.jsx'
import Help from './pages/Help.jsx'
import Ritual from './pages/Ritual.jsx'
import Login from './pages/Login.jsx'
import Channels from './pages/Channels.jsx'
import SafetyPlan from './pages/SafetyPlan.jsx'
import { sameDay } from './lib/moods.js'

const PAGES = [
  ['dashboard', 'home', 'Dashboard', Dashboard], ['chat', 'chat', 'Chat', Chat],
  ['tracker', 'smile', 'Mood', Tracker], ['journal', 'book', 'Journal', Journal],
  ['analytics', 'trend', 'Analytics', Analytics], ['voice', 'mic', 'Voice', Voice],
  ['wellness', 'leaf', 'Wellness', Wellness], ['channels', 'chat', 'Channels', Channels],
  ['safety', 'heart', 'Safety plan', SafetyPlan], ['settings', 'gear', 'Settings', Settings],
  ['ritual', 'leaf', 'Ritual', Ritual, true],
  ['help', 'heart', 'Help', Help, true] // hidden from the menu, opened from the "Need help?" links
]

export default function App() {
  const S = useStore(), { theme } = S
  const [route, setRoute] = useState('dashboard')
  const go = r => { setRoute(r); window.scrollTo({ top: 0 }) }
  const Page = PAGES.find(p => p[0] === route)[3]

  useEffect(() => {
    const root = document.documentElement
    theme === 'system' ? root.removeAttribute('data-theme') : root.setAttribute('data-theme', theme)
  }, [theme])

  // The dashboard glow takes on the colour of your latest mood
  const latest = S.records[0]
  useEffect(() => {
    const root = document.documentElement
    latest ? root.style.setProperty('--tint', `color-mix(in srgb, var(--${latest.mood}) 26%, transparent)`) : root.style.removeProperty('--tint')
  }, [latest?.mood])

  // Gentle reminder: once a day, after the chosen time, if you have not checked in
  useEffect(() => {
    const check = () => {
      if (!S.reminders) return
      const [h, m] = (S.reminderTime || '20:00').split(':').map(Number)
      const now = new Date()
      if (now.getHours() * 60 + now.getMinutes() < h * 60 + m) return
      if (S.records[0] && sameDay(S.records[0].t, Date.now())) return
      let last = null
      try { last = localStorage.getItem('mindcare:notified') } catch { /* ignore */ }
      if (last === now.toDateString()) return
      try { localStorage.setItem('mindcare:notified', now.toDateString()) } catch { /* ignore */ }
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted')
        new Notification('MindCare', { body: 'Take a minute to check in with yourself.', icon: '/icon.svg' })
    }
    check()
    const id = setInterval(check, 30000)
    return () => clearInterval(id)
  }, [S.reminders, S.reminderTime, S.records])

  const C = useContacts()
  if (!S.account) return <Login />

  return (
    <div className="app">
      <aside className="side">
        <div className="brand">
          <div className="brand-logo" aria-hidden="true" />
          <div><div className="brand-name">MindCare</div><div className="brand-sub">Wellness companion</div></div>
        </div>
        <nav aria-label="Main">
          {PAGES.filter(p => !p[4]).map(([id, icon, label]) => (
            <button key={id} className="nav" aria-current={id === route ? 'page' : undefined} onClick={() => go(id)}>
              <Icon name={icon} />{label}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <button className="help-link" onClick={() => go('help')}><Icon name="heart" size={16} />Get help now</button>
          <div className="me">{S.account.picture ? <img src={S.account.picture} alt="" referrerPolicy="no-referrer" /> : <span aria-hidden="true">{(S.account.name || '?')[0].toUpperCase()}</span>}<div><b>{S.account.name}</b><small>{S.account.email}</small></div></div>
          <a className="help-link" href={tel(C.support.phone)}>Support: {display(C.support.phone)}</a>
          <button className="help-link" onClick={() => confirm('Sign out? Your data stays on this device.') && logout()}>Sign out{S.account.name ? ` (${S.account.name.split(' ')[0]})` : ''}</button>
          <span>Take care of your mind, one day at a time.</span>
        </div>
      </aside>
      <main><div className="wrap"><Page go={go} /></div></main>
    </div>
  )
}
