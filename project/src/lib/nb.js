// Multinomial Naive Bayes text-emotion classifier. Pure JavaScript with no imports,
// so it runs in the app, in the terminal demo and in the evaluation script.
// Usage: const model = trainClassifier([{ text, label }, ...]); model.classify('I feel down')
const STOP = new Set(['i','am','is','are','the','a','an','and','to','of','it','my','me','so','that','this','was','be','in','on','at','for','with','as','just','really','very'])
const NEG = new Set(['not', "don't", 'dont', "can't", 'cant', 'never', 'no', "isn't", "aren't", "wasn't", 'hardly'])

export function tokenize(text) {
  const w = text.toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean)
  const out = []
  for (let i = 0; i < w.length; i++) {
    if (STOP.has(w[i]) && !NEG.has(w[i])) continue
    // simple negation handling: "not happy" becomes the single token NOT_happy
    out.push(NEG.has(w[i - 1]) && !NEG.has(w[i]) ? 'NOT_' + w[i] : w[i])
  }
  return out
}

// alpha is the smoothing amount. 0.25 scored best in our 10-split test (see scripts/evaluate.mjs).
export function trainClassifier(data, alpha = 0.25) {
  const labels = [...new Set(data.map(d => d.label))]
  const wordCounts = Object.fromEntries(labels.map(l => [l, {}]))
  const totals = Object.fromEntries(labels.map(l => [l, 0]))
  const docCounts = Object.fromEntries(labels.map(l => [l, 0]))
  const vocab = new Set()
  for (const { text, label } of data) {
    docCounts[label]++
    for (const t of tokenize(text)) {
      wordCounts[label][t] = (wordCounts[label][t] || 0) + 1
      totals[label]++
      vocab.add(t)
    }
  }
  // Returns { label, confidence (0-1), known (recognised words), probs: { label: probability } }
  function classify(text) {
    const toks = tokenize(text)
    const known = toks.filter(t => vocab.has(t)).length
    const logp = {}
    for (const l of labels) {
      let s = Math.log(docCounts[l] / data.length)
      for (const t of toks) {
        if (!vocab.has(t)) continue
        s += Math.log(((wordCounts[l][t] || 0) + alpha) / (totals[l] + alpha * vocab.size))
      }
      logp[l] = s
    }
    const max = Math.max(...Object.values(logp))
    const exp = Object.fromEntries(labels.map(l => [l, Math.exp(logp[l] - max)]))
    const sum = Object.values(exp).reduce((a, b) => a + b, 0)
    const probs = Object.fromEntries(labels.map(l => [l, exp[l] / sum]))
    const best = labels.reduce((a, b) => (probs[a] > probs[b] ? a : b))
    return { label: best, confidence: probs[best], known, probs }
  }
  return { labels, info: { rows: data.length, labels, vocab: vocab.size }, classify }
}
