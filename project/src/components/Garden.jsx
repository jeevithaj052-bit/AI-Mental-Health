import { MOODS, lastDays, dayMood, sameDay } from '../lib/moods.js'

// One flower per day with a check-in. Colour = mood, height = how bright the mood was.
export default function Garden({ records, n = 14 }) {
  const days = lastDays(n), SLOT = 50, W = n * SLOT, H = 214, G = 172
  const checked = days.filter(d => dayMood(records, d)).length
  return (
    <svg className="garden" viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label={`Garden of the last ${n} days. ${checked} flowers have grown from your check-ins.`}>
      <rect x="0" y={G} width={W} height={H - G} rx="14" fill="var(--sunk)" />
      {days.map((d, i) => {
        const m = dayMood(records, d), x = SLOT / 2 + i * SLOT, today = sameDay(d, Date.now())
        const label = d.toLocaleDateString(undefined, { weekday: 'narrow' })
        return (
          <g key={d.toISOString()}>
            {m ? (() => {
              const h = 44 + MOODS[m].y * 19, top = G - h, col = MOODS[m].c
              return (
                <g className="plant" style={{ animationDelay: `${(i % 5) * -0.9}s` }}>
                  <title>{d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}: {MOODS[m].label}</title>
                  <path d={`M${x} ${G} Q${x + 7} ${G - h / 2} ${x} ${top}`} stroke="#4cae7f" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                  <ellipse cx={x - 9} cy={G - h * 0.38} rx="9" ry="4.5" fill="#5fc08f" transform={`rotate(-28 ${x - 9} ${G - h * 0.38})`} />
                  <ellipse cx={x + 10} cy={G - h * 0.58} rx="9" ry="4.5" fill="#5fc08f" transform={`rotate(28 ${x + 10} ${G - h * 0.58})`} />
                  {[0, 60, 120, 180, 240, 300].map(a => (
                    <circle key={a} cx={x + 9.5 * Math.cos(a * Math.PI / 180)} cy={top + 9.5 * Math.sin(a * Math.PI / 180)} r="8" fill={col} />
                  ))}
                  <circle cx={x} cy={top} r="5.5" fill="#fff6d2" />
                </g>
              )
            })() : (
              <g><title>{d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}: no check-in</title>
                <circle cx={x} cy={G + 5} r="3.5" fill="var(--line-strong)" /></g>
            )}
            <text x={x} y={H - 8} textAnchor="middle" className={today ? 'g-today' : ''}>{label}</text>
          </g>
        )
      })}
    </svg>
  )
}
