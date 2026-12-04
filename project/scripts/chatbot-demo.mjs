// Terminal demo of the MindCare chatbot.
//   npm run chat                          interactive chat
//   node scripts/chatbot-demo.mjs --once "I feel sad today"     one reply, then exit
import fs from 'fs'
import readline from 'readline'
import { fileURLToPath } from 'url'
import path from 'path'
import { parseCSV } from '../src/lib/csv.js'
import { trainClassifier } from '../src/lib/nb.js'
import { createEngine } from '../src/lib/engine.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const data = parseCSV(fs.readFileSync(path.join(root, 'datasets/emotion_dataset.csv'), 'utf8'))
const responses = JSON.parse(fs.readFileSync(path.join(root, 'src/data/responses.json'), 'utf8'))
const model = trainClassifier(data)
const reply = createEngine(responses, model.classify)

const c = { dim: s => `\x1b[2m${s}\x1b[0m`, bold: s => `\x1b[1m${s}\x1b[0m`, purple: s => `\x1b[35m${s}\x1b[0m` }
const EMOJI = { happy: '😊', calm: '😌', neutral: '😐', sad: '😔', anxious: '😟', angry: '😠' }
const RULE = { safety: 'safety check', keyword: 'topic keyword', classifier: 'trained model', fallback: 'fallback question' }

function show(text) {
  const r = reply(text)
  console.log('\n' + c.purple(c.bold('MindCare: ')) + r.text.replace(/\n/g, '\n          '))
  let line = `rule: ${RULE[r.rule]}`
  if (r.mood) line += ` | mood: ${EMOJI[r.mood] || ''} ${r.mood}`
  if (r.confidence) line += ` ${(r.confidence * 100).toFixed(0)}%`
  console.log(c.dim('          [' + line + ']'))
  if (showProbs && r.probs) {
    const bars = Object.entries(r.probs).sort((a, b) => b[1] - a[1])
      .map(([l, p]) => `${l.padEnd(8)} ${'█'.repeat(Math.round(p * 20)).padEnd(20)} ${(p * 100).toFixed(0)}%`)
    console.log(c.dim(bars.map(b => '          ' + b).join('\n')))
  }
  console.log()
}

let showProbs = false
const args = process.argv.slice(2)
if (args[0] === '--once') { showProbs = true; show(args.slice(1).join(' ')); process.exit(0) }

console.log(c.bold('\nMindCare chatbot demo') + c.dim(` (trained on ${model.info.rows} sentences, ${model.info.labels.length} emotions)`))
console.log(c.dim('Type how you feel. Commands: /probs to toggle probabilities, /quit to exit.'))
console.log(c.dim('Not a medical tool. If you are in danger, call your local emergency number (India: 112).\n'))
console.log(c.purple(c.bold('MindCare: ')) + "Hi, I'm MindCare. How are you feeling today?\n")
const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
rl.setPrompt(c.bold('You: ')); rl.prompt()
rl.on('line', line => {
  const t = line.trim()
  if (t === '/quit' || t === '/exit') return rl.close()
  if (t === '/probs') { showProbs = !showProbs; console.log(c.dim(`probabilities ${showProbs ? 'on' : 'off'}\n`)) }
  else if (t) show(t)
  rl.prompt()
})
rl.on('close', () => { console.log(c.dim('\nTake care of yourself. Goodbye.')); process.exit(0) })
