// The chatbot's decision logic. Pure JavaScript with no imports.
// Order: safety check -> topic keywords -> trained emotion model -> gentle fallback.
// createEngine(responses, classify) returns getReply(text) -> { text, mood?, rule, probs? }
const CRISIS = /(suicid|kill myself|end my life|want to die|self.?harm|hurt myself|no reason to live|khudkushi|marna chah|mar jana chah|jeena nahi|zindagi khatam|khud ko khatam)/i

export function createEngine(R, classify, rng = Math.random) {
  const pick = a => a[Math.floor(rng() * a.length)]
  const rules = R.keywords.map(k => ({ ...k, re: new RegExp(k.pattern, 'i') }))

  return function getReply(text) {
    if (CRISIS.test(text)) return { text: R.crisis, crisis: true, rule: 'safety' }
    const c = classify(text)
    for (const k of rules) if (k.re.test(text)) return { text: pick(k.replies), mood: k.mood, rule: 'keyword', probs: c.probs }
    if (c.known >= 1 && c.confidence >= 0.35)
      return { text: pick(R.emotions[c.label]), mood: c.label, confidence: c.confidence, probs: c.probs, rule: 'classifier' }
    return { text: pick(R.fallback), probs: c.probs, rule: 'fallback' }
  }
}
