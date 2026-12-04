import { longestStreak } from './moods.js'

// Gentle badges. They celebrate showing up and never punish missed days.
export const MILESTONES = [
  { id: 'first',   icon: '🌱', title: 'First flower',     hint: 'Log your first check-in',          test: s => s.records.length >= 1 },
  { id: 'ten',     icon: '🌼', title: 'Ten check-ins',    hint: 'Log 10 check-ins',                 test: s => s.records.length >= 10 },
  { id: 'streak3', icon: '🌿', title: 'Three days',       hint: 'Check in 3 days in a row',         test: s => longestStreak(s.records) >= 3 },
  { id: 'streak7', icon: '🌳', title: 'A full week',      hint: 'Check in 7 days in a row',         test: s => longestStreak(s.records) >= 7 },
  { id: 'write',   icon: '📖', title: 'First words',      hint: 'Save a journal entry',             test: s => (s.journal || []).length >= 1 },
  { id: 'ritual',  icon: '🌬️', title: 'Slow breath',      hint: 'Finish a daily ritual',            test: s => s.records.some(r => r.source === 'Ritual') },
  { id: 'tags',    icon: '🔎', title: 'Pattern finder',   hint: 'Tag 10 check-ins',                 test: s => s.records.filter(r => r.tags?.length).length >= 10 },
  { id: 'toolkit', icon: '🧰', title: 'Own toolkit',      hint: 'Add 3 things that help you',       test: s => (s.toolkit || []).length >= 3 },
  { id: 'backup',  icon: '💾', title: 'Safe and sound',   hint: 'Download a backup',                test: s => !!s.flags?.backup }
]
