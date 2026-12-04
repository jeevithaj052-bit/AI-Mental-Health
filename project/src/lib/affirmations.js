export const AFFIRMATIONS = [
  'Small steps still count as progress.', 'You are allowed to rest without earning it.', 'Feelings pass, like weather does.',
  'Asking for help is a strong move.', 'You have handled hard days before.', 'One breath at a time is enough.',
  'Being kind to yourself is a skill you can practise.', 'Today does not have to be perfect.', 'You matter, even on quiet days.',
  'It is okay to take things slowly.', 'Your best today may look different from yesterday.', 'Talking to someone you trust can lighten the load.'
]
export const todaysAffirmation = () => AFFIRMATIONS[Math.floor(Date.now() / 864e5) % AFFIRMATIONS.length]
