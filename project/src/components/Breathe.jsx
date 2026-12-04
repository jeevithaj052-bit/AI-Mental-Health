import { useEffect, useState } from 'react'

// 4 seconds in, 4 hold, 6 out: a slow pattern that calms the body
const PHASES = [
  { key: 'in',   label: 'Breathe in',  ms: 4000, scale: 1 },
  { key: 'hold', label: 'Hold',        ms: 4000, scale: 1 },
  { key: 'out',  label: 'Breathe out', ms: 6000, scale: 0.62 }
]
const IDLE_SCALE = 0.74

export default function Breathe({ large, auto = false, target = 0, onDone }) {
  const [on, setOn] = useState(auto)
  const [phase, setPhase] = useState(null)
  const [cycles, setCycles] = useState(0)

  useEffect(() => {
    if (!on) { setPhase(null); return }
    let i = 0, timer
    const step = () => {
      const p = PHASES[i % 3]
      setPhase(p)
      timer = setTimeout(() => { if (i % 3 === 2) setCycles(c => c + 1); i++; step() }, p.ms)
    }
    step()
    return () => clearTimeout(timer)
  }, [on])

  // Guided mode: stop and report back after `target` full breaths
  useEffect(() => {
    if (auto && target && cycles >= target) { setOn(false); onDone && onDone() }
  }, [cycles]) // eslint-disable-line react-hooks/exhaustive-deps

  const scale = phase ? phase.scale : IDLE_SCALE
  const dur = phase && phase.key !== 'hold' ? phase.ms : 600

  return (
    <div className={`breathe ${large ? 'lg' : ''}`}>
      <div className="orb-stage">
        <button className="orb" aria-pressed={on} onClick={() => { setOn(!on); if (on) setCycles(0) }}
          style={{ transform: `scale(${scale})`, transitionDuration: `${dur}ms` }}
          aria-label={on ? 'Stop breathing exercise' : 'Start breathing exercise'}>
          <span className="orb-text">
            {phase ? phase.label : 'Take a breath'}
            <span className="orb-sub">{on ? 'tap to stop' : 'tap to begin'}</span>
          </span>
        </button>
      </div>
      <p className="breathe-info" aria-live="polite">
        {on ? `${cycles} ${cycles === 1 ? 'breath' : 'breaths'} completed` : 'In 4, hold 4, out 6. A minute is enough.'}
      </p>
    </div>
  )
}
