// Honest accuracy test: train on 80% of the dataset, test on the 20% the model has never seen.
//   npm run evaluate               averages 10 random splits and prints details for split 1
//   node scripts/evaluate.mjs 5    print details for split number 5
import fs from 'fs'
import { fileURLToPath } from 'url'
import path from 'path'
import { parseCSV } from '../src/lib/csv.js'
import { trainClassifier } from '../src/lib/nb.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const data = parseCSV(fs.readFileSync(path.join(root, 'datasets/emotion_dataset.csv'), 'utf8'))
const labels = [...new Set(data.map(d => d.label))].sort()

function runSplit(seed) {
  const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296) // small seeded random
  const train = [], test = []
  for (const l of labels) { // split each emotion separately so every emotion is tested
    const rows = data.filter(d => d.label === l).sort(() => rand() - 0.5)
    const cut = Math.max(1, Math.round(rows.length * 0.2))
    test.push(...rows.slice(0, cut)); train.push(...rows.slice(cut))
  }
  const model = trainClassifier(train)
  const conf = Object.fromEntries(labels.map(a => [a, Object.fromEntries(labels.map(b => [b, 0]))]))
  const wrong = []
  for (const { text, label } of test) {
    const p = model.classify(text).label
    conf[label][p]++
    if (p !== label) wrong.push({ text, label, p })
  }
  return { train: train.length, test: test.length, ok: test.length - wrong.length, conf, wrong }
}

const detailSeed = Number(process.argv[2]) || 1
const runs = Array.from({ length: 10 }, (_, i) => runSplit(i + 1))
const accs = runs.map(r => r.ok / r.test * 100)
const mean = accs.reduce((a, b) => a + b, 0) / accs.length
console.log(`\nDataset: ${data.length} sentences, ${labels.length} emotions`)
console.log(`Accuracy on unseen sentences, averaged over 10 random 80/20 splits: ${mean.toFixed(1)}%`)
console.log(`  best split ${Math.max(...accs).toFixed(1)}%, worst split ${Math.min(...accs).toFixed(1)}%   [random guessing would be about ${(100 / labels.length).toFixed(0)}%]`)

const r = runs[detailSeed - 1] || runs[0]
console.log(`\nDetails for split ${detailSeed}: trained on ${r.train}, tested on ${r.test} unseen sentences (${(r.ok / r.test * 100).toFixed(1)}% correct)\n`)
console.log('Per emotion (recognised correctly):')
for (const l of labels) { const n = Object.values(r.conf[l]).reduce((a, b) => a + b, 0); console.log(`  ${l.padEnd(8)} ${r.conf[l][l]}/${n}  ${(r.conf[l][l] / n * 100).toFixed(0)}%`) }
console.log('\nConfusion table (rows = true emotion, columns = predicted):')
console.log('          ' + labels.map(l => l.slice(0, 7).padEnd(8)).join(''))
for (const a of labels) console.log('  ' + a.padEnd(8) + labels.map(b => String(r.conf[a][b]).padEnd(8)).join(''))
if (r.wrong.length) { console.log('\nSome mistakes:'); r.wrong.slice(0, 6).forEach(w => console.log(`  "${w.text}"  true: ${w.label}, predicted: ${w.p}`)) }
console.log('\nTip: add more varied sentences for weak emotions to datasets/emotion_dataset.csv, then run again.\n')
