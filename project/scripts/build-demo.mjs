// Builds the single-file demos in demo/. Each is one HTML file you can double-click to open (no server, no install needed).
//   demo/app-demo.html      the full MindCare app in the original video style (7 pages, sample data preloaded)
//   demo/chatbot-demo.html  a "how the chatbot decides" inspector with a teach-it-a-sentence box
// They embed the real chatbot code and your current dataset, so run this again after editing the dataset or replies:
//   npm run build:demo
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = f => fs.readFileSync(path.join(root, f), 'utf8')
const safe = s => s.replace(/<\/(script)/gi, '<\\/$1') // keep embedded text from closing the script tag

const engine = ['src/lib/csv.js', 'src/lib/nb.js', 'src/lib/engine.js']
  .map(f => read(f).replace(/^export /gm, '').replace(/^import .*$/gm, '')).join('\n')
const dataset = JSON.stringify(read('datasets/emotion_dataset.csv'))
const responses = JSON.stringify(JSON.parse(read('src/data/responses.json')))

for (const [template, out] of [['demo/app-template.html', 'demo/app-demo.html'], ['demo/template.html', 'demo/chatbot-demo.html']]) {
  const html = read(template)
    .replace('/*__ENGINE__*/', () => safe(engine))
    .replace('__DATASET_JSON__', () => safe(dataset))
    .replace('__RESPONSES_JSON__', () => safe(responses))
  fs.writeFileSync(path.join(root, out), html)
  console.log(`Built ${out} (${Math.round(html.length / 1024)} KB)`)
}
console.log('Double-click a file in the demo folder to open it in your browser.')
