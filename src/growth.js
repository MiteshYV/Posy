// How far a plant is, in words and numbers. No drawing here, so the tests can use it.
const clamp = x => Math.max(0, Math.min(1, x))
export const part = (p, from, to) => clamp((p - from) / (to - from))

// Ten phases each. The first is an untouched goal, the last a finished one.
export const STEPS = [0, .0001, .1, .2, .32, .44, .56, .68, .84, 1]
export const PHASES = {
  flower: ['Seed', 'Sprout', 'Seedling', 'Green bud', 'First colour', 'First petals', 'Half open', 'Opening wide', 'Nearly there', 'Full bloom'],
  bonsai: ['Seed', 'Sprout', 'Seedling', 'Sapling', 'First pads', 'Branching out', 'Filling in', 'Shaped', 'First blossom', 'In blossom'],
  berries: ['Seed', 'Sprout', 'Seedling', 'First canes', 'Leafing out', 'First flowers', 'In flower', 'Green berries', 'Ripening', 'Ripe'],
  succulent: ['Cutting', 'Rooted', 'First leaves', 'Small rosette', 'Second ring', 'New pups', 'Full rosette', 'Flower stalk', 'First flowers', 'In flower'],
  cactus: ['Seed', 'Button', 'Little cactus', 'Growing tall', 'Taller still', 'First arms', 'Full height', 'Budding', 'First flower', 'In flower'],
  monstera: ['Seed', 'Sprout', 'First shoot', 'Curled leaf', 'Unfurling', 'Open leaves', 'First splits', 'Lush', 'Flower spike', 'In flower'],
  lemon: ['Seed', 'Sprout', 'Seedling', 'Sapling', 'Young tree', 'First blossom', 'In blossom', 'Green fruit', 'Ripening', 'Ripe'],
  mushroom: ['Spores', 'Pins', 'Tiny caps', 'Buttons', 'Second cap', 'Third cap', 'First spots', 'Spreading', 'Opening wide', 'Fully grown']
}
export const phaseOf = p => STEPS.findLastIndex(s => p >= s)
// A progress value that shows a phase well: the middle of its range.
export const sample = k => k === 0 || k === 9 ? STEPS[k] : (STEPS[k] + STEPS[k + 1]) / 2

// Shares a plant's parts (pads, canes, arms) between the items. One item fills them one after another;
// many items get one each, and beyond `max` they share.
export function share(items, base, max) {
  const n = items.length, m = Math.max(base, Math.min(max, n))
  if (!n) return Array(m).fill(0)
  return [...Array(m).keys()].map(j => {
    if (n > m) { const mine = items.filter((_, i) => i % m === j); return mine.reduce((a, i) => a + i.p, 0) / mine.length }
    const turn = Math.floor(j / n), turns = Math.ceil((m - j % n) / n), late = turns > 1 ? turn / (turns - 1) * .65 : 0
    const { p } = items[j % n]
    return p >= 1 ? 1 : clamp(p * (1 + late) - late)
  })
}
const FITS = { food: 'lemon', savings: 'lemon', hard75: 'cactus', challenge: 'cactus', avoid: 'cactus', record: 'cactus', habit: 'succulent', sessions: 'succulent', milestone: 'bonsai', learn: 'bonsai', projects: 'bonsai', places: 'monstera', people: 'berries', distance: 'berries', games: 'mushroom', films: 'mushroom', videos: 'mushroom' }
export const suggestPlant = items => items.length > 1 ? 'flower' : FITS[items[0]?.kind] ?? 'flower'
