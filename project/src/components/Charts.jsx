import { MOODS, fmt } from '../lib/moods.js'

export function BarChart({ records }) {
  const keys = Object.keys(MOODS)
  const counts = keys.map(k => records.filter(r => r.mood === k).length)
  const max = Math.max(4, ...counts), W = 620, H = 230, L = 34, B = 34, T = 14, bw = (W - L) / keys.length
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bar chart of how often each mood was recorded">
      {Array.from({ length: max + 1 }, (_, i) => {
        const y = T + (H - T - B) * (1 - i / max)
        return <g key={i}><line className="grid" x1={L} x2={W} y1={y} y2={y} /><text x={L - 8} y={y + 4} textAnchor="end">{i}</text></g>
      })}
      {keys.map((k, i) => {
        const h = (H - T - B) * counts[i] / max, x = L + i * bw + bw * 0.18, w = bw * 0.64
        return (
          <g key={k}>
            <rect x={x} y={H - B - h} width={w} height={h} rx="6" fill={MOODS[k].c}><title>{MOODS[k].label}: {counts[i]}</title></rect>
            <text x={x + w / 2} y={H - 10} textAnchor="middle">{MOODS[k].label}</text>
          </g>
        )
      })}
    </svg>
  )
}

export function LineChart({ records }) {
  const recs = records.slice(0, 12).reverse()
  if (recs.length < 2) return null
  const W = 700, H = 300, L = 64, R = 16, T = 16, B = 36, n = recs.length
  const X = i => L + (W - L - R) * i / (n - 1), Y = v => T + (H - T - B) * (1 - (v - 1) / 4)
  const pts = recs.map((r, i) => [X(i), Y(MOODS[r.mood].y)])
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], cx = (x0 + x1) / 2
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`
  }
  return (
    <div className="scroll-x">
      <svg className="chart" style={{ minWidth: 520 }} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Line chart of your last ${n} moods`}>
        {[['Happy', 5], ['Calm', 4], ['Neutral', 3], ['Anxious', 2], ['Low', 1]].map(([l, v]) => (
          <g key={l}><line className="grid" x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} /><text x={L - 10} y={Y(v) + 4} textAnchor="end">{l}</text></g>
        ))}
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p[0]} cy={p[1]} r="6" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2"><title>{MOODS[recs[i].mood].label}, {fmt(recs[i].t)}</title></circle>
            <text x={p[0]} y={H - 12} textAnchor="middle">{i + 1}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}
