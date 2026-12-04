// Builds a shareable PNG of your week: garden + a few numbers. No notes or journal text are included.
import { lastDays, dayMood, streak, mostCommon, MOODS } from './moods.js'

const COL = { happy: '#f6c93f', calm: '#35c995', neutral: '#9aa3b5', sad: '#5b86e8', anxious: '#ee82bb', angry: '#ee6a5a' }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function flower(x, G, mood) {
  const h = 70 + MOODS[mood].y * 34, top = G - h, col = COL[mood]
  const petals = [0, 60, 120, 180, 240, 300].map(a => `<circle cx="${x + 17 * Math.cos(a * Math.PI / 180)}" cy="${top + 17 * Math.sin(a * Math.PI / 180)}" r="14" fill="${col}"/>`).join('')
  return `<path d="M${x} ${G} Q${x + 12} ${G - h / 2} ${x} ${top}" stroke="#4cae7f" stroke-width="6" fill="none" stroke-linecap="round"/>
    <ellipse cx="${x - 16}" cy="${G - h * 0.38}" rx="16" ry="8" fill="#5fc08f" transform="rotate(-28 ${x - 16} ${G - h * 0.38})"/>
    <ellipse cx="${x + 18}" cy="${G - h * 0.58}" rx="16" ry="8" fill="#5fc08f" transform="rotate(28 ${x + 18} ${G - h * 0.58})"/>${petals}<circle cx="${x}" cy="${top}" r="10" fill="#fff6d2"/>`
}

export async function makeWeekCard(records, name) {
  const W = 1080, H = 1080, days = lastDays(14), G = 700, slot = 70, x0 = (W - 14 * slot) / 2 + slot / 2
  const week = records.filter(r => r.t > Date.now() - 7 * 86400000)
  const mc = mostCommon(week), st = streak(records)
  const plants = days.map((d, i) => {
    const m = dayMood(records, d), x = x0 + i * slot
    return (m ? flower(x, G, m) : `<circle cx="${x}" cy="${G + 10}" r="6" fill="#d4cdec"/>`) +
      `<text x="${x}" y="${G + 62}" text-anchor="middle" font-size="22" fill="#6a6585" font-family="Arial,sans-serif" font-weight="700">${d.toLocaleDateString(undefined, { weekday: 'narrow' })}</text>`
  }).join('')
  const stat = (x, v, l) => `<text x="${x}" y="880" text-anchor="middle" font-size="56" font-family="Georgia,serif" font-weight="700" fill="#27223f">${esc(v)}</text><text x="${x}" y="918" text-anchor="middle" font-size="24" fill="#6a6585" font-family="Arial,sans-serif">${esc(l)}</text>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <rect width="${W}" height="${H}" fill="#f6f4fc"/>
    <circle cx="930" cy="150" r="240" fill="#ece7ff"/>
    <text x="70" y="130" font-size="30" fill="#6a6585" font-family="Arial,sans-serif" font-weight="700">MINDCARE</text>
    <text x="70" y="230" font-size="76" font-family="Georgia,serif" font-weight="700" fill="#27223f">${esc(name ? name + "'s week" : 'My week')}</text>
    <text x="70" y="290" font-size="30" fill="#6a6585" font-family="Arial,sans-serif">A flower for every day I checked in</text>
    <rect x="40" y="${G}" width="${W - 80}" height="130" rx="30" fill="#f1eefb"/>
    ${plants}
    ${stat(220, String(week.length), 'check-ins this week')}
    ${stat(540, st + (st === 1 ? ' day' : ' days'), 'current streak')}
    ${stat(860, mc ? MOODS[mc.mood].label : '-', 'most common mood')}
    <text x="${W / 2}" y="1010" text-anchor="middle" font-size="24" fill="#6a6585" font-family="Arial,sans-serif">Private by design. Made with MindCare.</text>
  </svg>`
  const img = new Image()
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) })
  const c = document.createElement('canvas'); c.width = W; c.height = H
  c.getContext('2d').drawImage(img, 0, 0)
  return new Promise(res => c.toBlob(res, 'image/png'))
}

export async function shareOrDownload(blob) {
  const file = new File([blob], 'my-mindcare-week.png', { type: 'image/png' })
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'My week with MindCare' }); return 'shared' } catch { return 'cancelled' }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = 'my-mindcare-week.png'; a.click(); URL.revokeObjectURL(a.href)
  return 'downloaded'
}
