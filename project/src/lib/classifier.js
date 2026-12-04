// Trains the emotion model once at start-up from datasets/emotion_dataset.csv.
// To improve it, add more rows to that CSV (text,label). Labels: happy, calm, neutral, sad, anxious, angry.
import raw from '../../datasets/emotion_dataset.csv?raw'
import { parseCSV } from './csv.js'
import { trainClassifier, tokenize } from './nb.js'

const model = trainClassifier(parseCSV(raw))

export { tokenize }
export const datasetInfo = model.info
export const classifyText = model.classify
