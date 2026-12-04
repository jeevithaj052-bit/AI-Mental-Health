import R from '../data/responses.json'
import { classifyText } from './classifier.js'
import { createEngine } from './engine.js'

// getReply(text) -> { text, mood?, rule, probs? }. The logic lives in engine.js so it can also run in Node.
export const getReply = createEngine(R, classifyText)
