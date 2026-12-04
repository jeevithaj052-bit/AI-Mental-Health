// Calming background sounds generated in the browser (no audio files needed).
let ctx = null, active = null

export function stopAmbient() {
  if (!active) return
  const { gain, src, lfo } = active
  active = null
  try {
    gain.gain.cancelScheduledValues(ctx.currentTime)
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.25)
    setTimeout(() => { try { src.stop(); lfo && lfo.stop() } catch { /* already stopped */ } }, 900)
  } catch { /* ignore */ }
}

// kind: 'rain' | 'deep' | 'ocean'
export function startAmbient(kind) {
  stopAmbient()
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
  ctx.resume()
  const len = ctx.sampleRate * 4
  const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0)
  if (kind === 'rain') for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  else { let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5 } }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true
  const gain = ctx.createGain(); gain.gain.value = 0
  const filt = ctx.createBiquadFilter()
  let target = 0.35, lfo = null
  if (kind === 'rain') { filt.type = 'highpass'; filt.frequency.value = 1200; target = 0.08 }
  else { filt.type = 'lowpass'; filt.frequency.value = kind === 'ocean' ? 450 : 800 }
  src.connect(filt); filt.connect(gain); gain.connect(ctx.destination)
  if (kind === 'ocean') { // slow rise and fall like waves
    lfo = ctx.createOscillator(); lfo.frequency.value = 0.1
    const depth = ctx.createGain(); depth.gain.value = 0.22
    lfo.connect(depth); depth.connect(gain.gain); lfo.start()
  }
  src.start()
  gain.gain.setTargetAtTime(target, ctx.currentTime, 0.8)
  active = { gain, src, lfo }
}
