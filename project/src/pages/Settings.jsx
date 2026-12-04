import { useRef, useState } from 'react'
import { useStore, update, resetAll, restore, setFlag, toast } from '../lib/store.js'
import { datasetInfo } from '../lib/classifier.js'
import Icon from '../components/Icon.jsx'

const Avatar = ({ src, lg }) => <div className={`avatar ${lg ? 'lg' : ''}`}>{src ? <img src={src} alt="Profile" /> : <Icon name="user" size={lg ? 44 : 24} />}</div>

export default function Settings() {
  const S = useStore(), p = S.profile
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(p.name)
  const [photo, setPhoto] = useState(p.photo)
  const file = useRef(null)
  const backup = useRef(null)

  function onFile(e) {
    const f = e.target.files[0]; if (!f) return
    if (f.size > 3 * 1024 * 1024) return toast('Choose a photo under 3 MB')
    const fr = new FileReader()
    fr.onload = () => {
      const img = new Image()
      img.onload = () => { // crop to a small square so it fits in localStorage
        const c = document.createElement('canvas'), s = 240, r = Math.min(img.width, img.height)
        c.width = c.height = s
        c.getContext('2d').drawImage(img, (img.width - r) / 2, (img.height - r) / 2, r, r, 0, 0, s, s)
        setPhoto(c.toDataURL('image/jpeg', 0.8))
      }
      img.src = fr.result
    }
    fr.readAsDataURL(f)
  }

  function download() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `mindcare-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click(); URL.revokeObjectURL(a.href)
    setFlag('backup')
    toast('Backup downloaded')
  }
  function onRestore(e) {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    const fr = new FileReader()
    fr.onload = () => {
      try {
        const obj = JSON.parse(fr.result)
        if (!Array.isArray(obj.records)) throw new Error('bad file')
        if (confirm(`Restore ${obj.records.length} check-ins${obj.journal ? ` and ${obj.journal.length} journal entries` : ''}? This replaces your current data.`)) { restore(obj); toast('Backup restored') }
      } catch { toast('That file is not a MindCare backup') }
    }
    fr.readAsText(f)
  }

  return (
    <>
      <div className="page-head"><h2 className="page">Settings</h2><p className="sub">Manage your MindCare AI preferences.</p></div>
      <div className="card">
        <div className="sec-t">Account</div>
        {editing ? (
          <>
            <div className="center" style={{ paddingTop: 8 }}>
              <Avatar src={photo} lg />
              <input ref={file} type="file" accept="image/*" hidden onChange={onFile} />
              <button className="btn small" onClick={() => file.current.click()}>Choose profile photo</button>{' '}
              <button className="btn small ghost" onClick={() => setPhoto('')}>Remove photo</button>
            </div>
            <label className="lbl" htmlFor="nm" style={{ marginTop: 18 }}>Your name</label>
            <input className="txt" id="nm" maxLength={40} value={name} onChange={e => setName(e.target.value)} />
            <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
              <button className="btn small" onClick={() => { update(s => ({ ...s, profile: { name: name.trim(), photo } })); setEditing(false); toast('Profile saved') }}>Save profile</button>
              <button className="btn small ghost" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </>
        ) : (
          <div className="set-row"><Avatar src={p.photo} />
            <div className="t"><b>Profile</b><small>Welcome, {p.name || 'friend'}</small></div>
            <button className="btn small ghost" onClick={() => { setName(p.name); setPhoto(p.photo); setEditing(true) }}>Edit</button></div>
        )}

        <div className="sec-t">Appearance</div>
        <div className="set-row"><div className="t"><b>Theme</b><small>Match your device, or choose one.</small></div>
          <div className="seg" role="group" aria-label="Theme">
            {[['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => (
              <button key={v} aria-pressed={S.theme === v} onClick={() => update(s => ({ ...s, theme: v }))}>{l}</button>
            ))}
          </div></div>

        <div className="sec-t">Wellness</div>
        <div className="set-row"><div className="t"><b>Daily wellness reminders</b>
          <small>{S.reminders ? 'Reminders are enabled' : 'Reminders are off'}</small>
          {S.reminders && <><br /><small style={{ color: 'var(--ok)' }}>Daily reminder is active</small></>}</div>
          <button className="switch" role="switch" aria-checked={S.reminders} aria-label="Daily wellness reminders" onClick={() => update(s => ({ ...s, reminders: !s.reminders }))} /></div>
        {S.reminders && (
          <div className="set-row"><div className="t"><b>Reminder time</b><small>Shown while MindCare is open in a browser tab or installed app.</small></div>
            <input className="txt" style={{ width: 130 }} type="time" aria-label="Reminder time" value={S.reminderTime || '20:00'} onChange={e => update(s => ({ ...s, reminderTime: e.target.value }))} />
            {typeof Notification !== 'undefined' && Notification.permission !== 'granted' && (
              <button className="btn small ghost" onClick={async () => { const r = await Notification.requestPermission(); toast(r === 'granted' ? 'Notifications on' : 'Notifications are blocked in this browser') }}>Allow notifications</button>
            )}
          </div>
        )}

        <div className="sec-t">Privacy</div>
        <div className="set-row"><div className="t"><b>Mood data</b><small>Your mood records are stored locally in your browser.</small></div>
          <span style={{ color: 'var(--ok)', fontWeight: 800, fontSize: 13 }}>On this device only</span></div>
        <div className="set-row"><div className="t"><b>Privacy information</b><small>Learn how MindCare AI handles your information.</small></div>
          <button className="btn small ghost" onClick={() => alert('MindCare AI keeps your mood records, chat and profile in this browser only. Voice is analysed on your device and never recorded or uploaded. Using "Clear all data" removes everything.')}>View</button></div>

        <div className="sec-t">Dataset</div>
        <div className="set-row"><div className="t"><b>Emotion dataset</b>
          <small>{datasetInfo.rows} labelled sentences, {datasetInfo.labels.length} emotions, {datasetInfo.vocab} words. Edit datasets/emotion_dataset.csv to improve the chat.</small></div></div>

        <div className="sec-t">Your data</div>
        <div className="set-row"><div className="t"><b>Download backup</b><small>Saves check-ins, journal and profile to a file you keep.</small></div>
          <button className="btn small ghost" onClick={download}>Download</button></div>
        <div className="set-row"><div className="t"><b>Restore from backup</b><small>Load a backup file. This replaces your current data.</small></div>
          <input ref={backup} type="file" accept="application/json,.json" hidden onChange={onRestore} />
          <button className="btn small ghost" onClick={() => backup.current.click()}>Choose file</button></div>
        <div className="set-row"><div className="t"><b>Clear all data</b><small>Deletes check-ins, journal, chat and profile from this browser.</small></div>
          <button className="btn small danger" onClick={() => { if (confirm('Delete all your MindCare AI data from this browser?')) { resetAll(); toast('All data cleared') } }}>Clear</button></div>
      </div>
    </>
  )
}
