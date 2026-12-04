// On-device voice analysis. Estimates emotion from loudness, brightness (spectral centroid),
// loudness variation and pauses. This is a simple heuristic, not a clinical tool.
export function classifyVoice(f) {
  const s = { happy: 0, calm: 0, neutral: 1.2, sad: 0, anxious: 0, angry: 0 }
  const hiE = f.energy > 0.09, loE = f.energy < 0.03
  const hiV = f.variance > 0.0012, loV = f.variance < 0.0003
  const hiC = f.centroid > 1800, loC = f.centroid < 1000
  if (loE) { s.sad += 2; s.calm += 1.5 }
  if (loV) { s.sad += 1.2; s.neutral += 1; s.calm += 1 }
  if (loC) { s.sad += 1.2; s.calm += 1 }
  if (f.pauses > 0.55) s.sad += 1.5
  if (hiE && hiV) { s.happy += 2; s.angry += 1.2 }
  if (hiC) { s.happy += 1; s.anxious += 1.4 }
  if (hiE && hiC && f.pauses < 0.2) { s.angry += 1.5; s.anxious += 0.6 }
  if (hiV && !hiE) s.anxious += 1.5
  const sorted = Object.entries(s).sort((a, b) => b[1] - a[1])
  const [mood, top] = sorted[0]
  const sum = Object.values(s).reduce((a, b) => a + b, 0)
  return { mood, conf: Math.round(Math.min(85, Math.max(55, 40 + (top / sum) * 100))) }
}

export const demoFeatures = () => ({
  energy: 0.02 + Math.random() * 0.1, variance: Math.random() * 0.002,
  centroid: 700 + Math.random() * 1500, pauses: Math.random() * 0.7
})

// Records from the microphone for `ms` milliseconds. onTick(level 0-1, secondsLeft)
export async function recordFeatures(ms, onTick) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  const an = ctx.createAnalyser(); an.fftSize = 2048
  ctx.createMediaStreamSource(stream).connect(an)
  const td = new Float32Array(an.fftSize), fd = new Uint8Array(an.frequencyBinCount)
  const E = [], C = []; let silent = 0, count = 0
  const t0 = performance.now()
  await new Promise(done => {
    const tick = () => {
      const el = performance.now() - t0
      an.getFloatTimeDomainData(td); an.getByteFrequencyData(fd)
      let sum = 0; for (const x of td) sum += x * x
      const rms = Math.sqrt(sum / td.length)
      let num = 0, den = 0
      for (let i = 0; i < fd.length; i++) { num += i * fd[i]; den += fd[i] }
      const cen = den ? (num / den) * (ctx.sampleRate / an.fftSize) : 0
      count++
      if (rms < 0.012) silent++; else { E.push(rms); C.push(cen) }
      onTick(Math.min(1, rms * 6), Math.max(0, Math.ceil((ms - el) / 1000)))
      el < ms ? setTimeout(tick, 60) : done()
    }
    tick()
  })
  stream.getTracks().forEach(t => t.stop()); ctx.close()
  if (E.length < 10) return null
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length
  const energy = mean(E)
  return { energy, variance: mean(E.map(x => (x - energy) ** 2)), centroid: mean(C), pauses: silent / count }
}
