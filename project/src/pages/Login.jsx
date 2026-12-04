import { useEffect, useRef, useState } from 'react'
import { login, toast } from '../lib/store.js'
import { register, verify, registerGoogle } from '../lib/auth.js'
import { GOOGLE_CLIENT_ID } from '../config.js'
import Contacts from '../components/Contacts.jsx'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const ENV_ID = (GOOGLE_CLIENT_ID || import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
const getGid = () => { try { return ENV_ID || localStorage.getItem('mindcare:gid') || '' } catch { return ENV_ID } }

export default function Login() {
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' })
  const [err, setErr] = useState({})
  const [mode, setMode] = useState('signup'), [busy, setBusy] = useState(false)
  const gid = getGid()
  const tc = useRef()
  const set = k => e => setF({ ...f, [k]: e.target.value })

  // Google sign-in uses the app's configured Client ID (VITE_GOOGLE_CLIENT_ID)
  useEffect(() => {
    if (!gid) { console.warn('MindCare: Google sign-in is not configured. Add your Client ID in src/config.js (GOOGLE_CLIENT_ID) or VITE_GOOGLE_CLIENT_ID in .env, then reload.'); return }
    const sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true
    sc.onload = () => {
      tc.current = window.google?.accounts?.oauth2?.initTokenClient({
        client_id: gid, scope: 'openid email profile', error_callback: e => console.warn('MindCare: Google popup problem:', e?.type || e),
        callback: async r => {
          try {
            if (r.error) { console.warn('MindCare: Google error:', r.error, r.error_description || ''); throw new Error(r.error) }
            const p = await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${r.access_token}` } })).json()
            if (!p.email) throw new Error('no email')
            const nm = p.name || p.email.split('@')[0]; registerGoogle({ name: nm, email: p.email }); login({ name: nm, email: p.email, phone: '', picture: p.picture || '', via: 'google' })
          } catch (e) { console.warn('MindCare: Google sign-in failed:', e?.message || e); toast('Google sign-in did not complete. You can use the form below.') }
        }
      })
    }
    document.body.appendChild(sc); return () => sc.remove()
  }, [gid])

  function google() {
    if (!tc.current) { console.warn('MindCare: Google not ready. Client ID set:', !!gid, '| Google script loaded:', !!window.google?.accounts) }
    if (!tc.current) return toast('Google sign-in is not available right now. Please use the form below.')
    tc.current.requestAccessToken({ prompt: 'select_account' })
  }

  async function submit(e) {
    e.preventDefault()
    const up = mode === 'signup'
    const n = f.name.trim(), em = f.email.trim().toLowerCase(), ph = f.phone.replace(/[\s-]/g, '').replace(/^(\+91|0)/, '')
    const x = {}
    if (up && n.length < 2) x.name = 'Enter your name'
    if (!EMAIL.test(em)) x.email = 'Enter a valid email, for example name@gmail.com'
    if (up && ph && !/^[6-9]\d{9}$/.test(ph)) x.phone = 'Enter a 10-digit mobile number'
    if (up ? f.password.length < 8 : !f.password) x.password = up ? 'Use at least 8 characters' : 'Enter your password'
    setErr(x); if (Object.keys(x).length) return
    setBusy(true)
    try {
      const r = up ? await register({ name: n, email: em, phone: ph, password: f.password }) : await verify(em, f.password)
      if (r.error) setErr({ password: r.error }); else login(r.account)
    } catch (ex) { setErr({ password: ex.message || 'Something went wrong. Please try again.' }) }
    setBusy(false)
  }
  const flip = () => { setMode(mode === 'signup' ? 'signin' : 'signup'); setErr({}) }

  return (
    <div className="login">
      <div className="login-card card">
        <div className="brand"><div className="brand-logo" aria-hidden="true" /><div><div className="brand-name">MindCare</div><div className="brand-sub">Wellness companion</div></div></div>
        <h2 className="page" style={{ marginTop: 20 }}>Welcome</h2>
        <p className="sub">Sign in to start your private wellness space.</p>

        <button type="button" className="btn ghost" onClick={google} style={{ width: '100%', margin: '16px 0 4px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
          Continue with Google
        </button>
        <div className="or"><span>or use your details</span></div>

        <form onSubmit={submit} noValidate>
          {mode === 'signup' && <>
            <label className="lbl" htmlFor="ln">Your name</label>
            <input className="txt" id="ln" maxLength={40} autoComplete="name" value={f.name} onChange={set('name')} aria-invalid={!!err.name} />
            {err.name && <small className="err" role="alert">{err.name}</small>}
          </>}
          <label className="lbl" htmlFor="le" style={{ marginTop: mode === 'signup' ? 14 : 0 }}>Gmail or email</label>
          <input className="txt" id="le" type="email" autoComplete="email" placeholder="name@gmail.com" value={f.email} onChange={set('email')} aria-invalid={!!err.email} />
          {err.email && <small className="err" role="alert">{err.email}</small>}
          {mode === 'signup' && <>
            <label className="lbl" htmlFor="lp" style={{ marginTop: 14 }}>Mobile number (optional)</label>
            <input className="txt" id="lp" type="tel" inputMode="numeric" autoComplete="tel" placeholder="10-digit number" value={f.phone} onChange={set('phone')} aria-invalid={!!err.phone} />
            {err.phone && <small className="err" role="alert">{err.phone}</small>}
          </>}
          <label className="lbl" htmlFor="lw" style={{ marginTop: 14 }}>Password</label>
          <input className="txt" id="lw" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder={mode === 'signup' ? 'At least 8 characters' : ''} value={f.password} onChange={set('password')} aria-invalid={!!err.password} />
          {err.password && <small className="err" role="alert">{err.password}</small>}
          <button className="btn" disabled={busy} style={{ width: '100%', marginTop: 20 }}>{mode === 'signup' ? 'Create account' : 'Sign in'}</button>
          <p className="hint" style={{ textAlign: 'center', marginTop: 10 }}>{mode === 'signup' ? 'Already have an account?' : 'New here?'} <button type="button" className="link" onClick={flip}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button></p>
        </form>
        <p className="hint" style={{ marginTop: 12 }}>Anyone can create an account. Your details and check-ins stay in this browser and are not sent to MindCare. Passwords cannot be recovered.</p>
        <details className="login-help"><summary>Need help or an emergency number?</summary><Contacts /></details>
      </div>
    </div>
  )
}
