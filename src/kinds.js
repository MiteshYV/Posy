// Ready-made lists. A kind only fills in the form; everything it sets can be changed.
// mode: tick  = one thing, done or not
//       count = finished entries against a target
//       sum   = each entry's amount, added up
//       latest = newest reading, on its way from `start` to `target`
//       all   = every entry on the list finished
//       rhythm = `times` a `per` (day, week, month); full bloom once `enough` % of the periods are met
//       streak = `target` days in a row, in attempts the person starts and gives up
//       avoid  = runs on the calendar by itself; entries are the missed days
//       best   = best result so far against `target`; `lower` when smaller is better
const f = (id, type, name, options) => ({ id, type, name, ...(options && { options }) })
const notes = (name = 'Notes') => f('notes', 'long', name)
const photo = (name = 'Photo') => f('photo', 'photo', name)
const rating = f('rating', 'stars', 'Rating')
const feeling = f('feeling', 'choice', 'How it felt', ['Great', 'Good', 'Okay', 'Tough'])

export const WORDS = ['To do', 'In progress', 'Done']
export const KINDS = {
  tick: { name: 'Tick off once', mode: 'tick', fields: [] },
  books: { name: 'Books', test: /\b(books?|novels?|read|reading)\b/i, mode: 'count', target: 12, unit: 'books', noun: 'book', words: ['To read', 'Reading', 'Read'],
    fields: [f('author', 'text', 'Author'), rating, notes('What I thought'), photo('Cover')] },
  films: { name: 'Films and shows', test: /\b(films?|movies?|shows?|series|documentar(y|ies)|watch)\b/i, mode: 'count', target: 24, unit: 'films', noun: 'film', words: ['To watch', 'Watching', 'Watched'],
    fields: [rating, f('where', 'text', 'Where I watched it'), notes('What I thought'), photo('Poster')] },
  places: { name: 'Places', test: /\b(places?|travel|trips?|countr(y|ies)|cit(y|ies)|visit|hikes?|treks?)\b/i, mode: 'count', target: 5, unit: 'places', noun: 'place', words: ['Want to go', 'Booked', 'Visited'],
    fields: [f('with', 'text', 'Who with'), rating, f('link', 'link', 'Map or booking link'), notes('Memories'), photo()] },
  food: { name: 'Restaurants and recipes', test: /\b(restaurants?|recipes?|cook|cooking|cafes?|dish(es)?|food)\b/i, mode: 'count', target: 12, unit: 'dishes', noun: 'dish', words: ['To try', 'Planned', 'Tried'],
    fields: [rating, f('link', 'link', 'Recipe or location'), f('again', 'yes', 'Would have again'), notes(), photo()] },
  articles: { name: 'Articles', test: /\b(articles?|essays?|blogs?|newsletters?)\b/i, mode: 'count', target: 12, unit: 'articles', noun: 'article',
    fields: [f('link', 'link', 'Link'), notes('Key points')] },
  videos: { name: 'Videos and posts', test: /\b(videos?|vlogs?|reels?|podcasts?|episodes?|posts?)\b/i, mode: 'count', target: 12, unit: 'videos', noun: 'video', words: ['Idea', 'Making it', 'Posted'],
    fields: [f('link', 'link', 'Link'), f('steps', 'steps', 'To do'), notes('What I learned')] },
  games: { name: 'Games', test: /\b(games?|platinums?|troph(y|ies)|playstation|ps5|xbox|switch)\b/i, mode: 'count', target: 12, unit: 'games', noun: 'game', words: ['To play', 'Playing', 'Finished'],
    fields: [rating, f('hours', 'number', 'Hours played'), notes(), photo()] },
  people: { name: 'People and conversations', test: /\b(strangers?|people|friends?|conversations?|dates?|network\w*)\b/i, mode: 'count', target: 12, unit: 'people', noun: 'person', words: ['To meet', 'Planned', 'Met'],
    fields: [f('where', 'text', 'Where'), notes('What we talked about')] },
  learn: { name: 'Courses and skills', test: /\b(courses?|learn|stud(y|ies)|certificat(e|ion)s?|class(es)?|lessons?)\b/i, mode: 'count', target: 3, unit: 'courses', noun: 'course', words: ['To start', 'Learning', 'Finished'],
    fields: [f('link', 'link', 'Link'), f('steps', 'steps', 'Chapters'), rating, notes('Key takeaways')] },
  savings: { name: 'Savings', test: /\b(sav(e|ing|ings)|money|invest|rupees|rs|inr|usd|dollars?|fund)\b|[₹$€£]/i, mode: 'sum', target: 1000, unit: '', noun: 'deposit',
    fields: [f('from', 'text', 'Where it came from'), notes()] },
  sessions: { name: 'Habits and sessions', test: /\b(sessions?|times|gym|yoga|meditat\w*|work ?outs?|working out|climb(ing)?|badminton|tennis|football|swim(ming)?|practi[cs]e|abs|calls?|days?|habit|journal)\b/i, mode: 'count', target: 52, unit: 'sessions', noun: 'session', done: true,
    fields: [feeling, f('minutes', 'number', 'Minutes'), notes()] },
  distance: { name: 'Runs, rides and walks', test: /\b(runs?|running|km|kms|miles?|cycl(e|ing)|walk(ing)?|steps)\b/i, mode: 'sum', target: 300, unit: 'km', noun: 'activity',
    fields: [f('minutes', 'number', 'Minutes'), feeling, notes(), photo()] },
  measure: { name: 'Weight or other measurement', test: /\b(weigh|weight|waist|body fat|bench|deadlift|squat|personal best)\b/i, mode: 'latest', target: '', unit: 'kg', noun: 'reading', fields: [notes()] },
  projects: { name: 'Projects and to-dos', test: /\b(projects?|tasks?|to-?dos?|house|home|declutter|organi[sz]e|renovat\w*|bucket list)\b/i, mode: 'all', noun: 'task',
    fields: [f('due', 'date', 'Due'), f('steps', 'steps', 'Steps'), notes()] },
  milestone: { name: 'One big thing, in steps', mode: 'all', noun: 'step', words: ['To do', 'Doing', 'Done'],
    fields: [f('due', 'date', 'Due'), f('link', 'link', 'Link'), notes(), photo()] },
  habit: { name: 'Daily habit', mode: 'rhythm', times: 1, per: 'day', noun: 'day', fields: [notes()] },
  avoid: { name: 'Something to avoid', mode: 'avoid', noun: 'missed day', fields: [] },
  record: { name: 'Personal best', mode: 'best', target: '', unit: 'min', lower: true, noun: 'attempt', fields: [f('where', 'text', 'Where'), notes(), photo()] },
  hard75: { name: '75 Hard', mode: 'streak', target: 75, noun: 'day', fields: [f('w1', 'yes', 'Workout 1'), f('w2', 'yes', 'Workout 2, outdoors'), f('diet', 'yes', 'Stuck to the diet, no alcohol'), f('water', 'yes', 'Drank a gallon of water'), f('pages', 'yes', 'Read 10 pages'), photo('Progress photo'), notes()] },
  challenge: { name: 'Days in a row', mode: 'streak', target: 30, noun: 'day', fields: [notes()] },
  custom: { name: 'My own list', mode: 'count', target: 10, unit: '', noun: 'entry', fields: [notes()] }
}
export const TYPES = {
  text: 'Short text', long: 'Notes', stars: 'Star rating', number: 'Number', date: 'Date',
  choice: 'Choice', yes: 'Yes or no', link: 'Link', steps: 'Checklist', photo: 'Photo'
}
export const MODES = {
  count: 'Number of finished entries', rhythm: 'A regular rhythm', streak: 'Days in a row', avoid: 'Time passing, minus missed days',
  sum: 'Amounts added together', latest: 'The latest number', best: 'The best result', all: 'Everything on the list'
}
export const PER = { day: 'day', week: 'week', month: 'month' }
// Logged with one tap; no name needed.
export const isQuick = i => i.mode === 'streak' || i.mode === 'rhythm' && ['habit', 'sessions', 'distance', 'custom'].includes(i.kind)
export const isAmount = i => ['sum', 'latest', 'best'].includes(i.mode)

// One tap finishes it. Off unless chosen, except for plain checklists.
export const oneTap = i => i.tap ?? i.mode === 'all'
export const canTap = i => !isAmount(i) && i.mode !== 'avoid'

// Shelf groups. A goal goes where most of its items belong until the person moves it.
export const GROUPS = ['Fitness', 'Food', 'Habits', 'Learning', 'Creative', 'Adventures', 'Fun', 'People', 'Money', 'Milestones']
const GROUP_OF = { distance: 'Fitness', sessions: 'Fitness', record: 'Fitness', measure: 'Fitness', hard75: 'Fitness', challenge: 'Habits', habit: 'Habits', avoid: 'Habits', food: 'Food', books: 'Learning', articles: 'Learning', learn: 'Learning', videos: 'Creative', places: 'Adventures', films: 'Fun', games: 'Fun', people: 'People', savings: 'Money' }
export const groupOf = g => {
  if (g.group) return g.group
  const votes = g.items.map(i => GROUP_OF[i.kind] ?? 'Milestones')
  return votes.sort((a, b) => votes.filter(v => v === b).length - votes.filter(v => v === a).length)[0] ?? 'Milestones'
}
export const inGroups = goals => {
  const m = new Map(), rank = n => GROUPS.includes(n) ? GROUPS.indexOf(n) : -1 // the person's own groups come first
  for (const g of goals) m.set(groupOf(g), [...m.get(groupOf(g)) ?? [], g])
  return [...m].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
}

// Reads a goal written in plain words: "Read 24 books", "Cycle twice a week", "No soda".
// Returns a kind plus the settings the words give away, or null when nothing fits.
const number = s => Number(s.replace(/,/g, ''))
export function guess(text) {
  if (/^\s*(no|nothing|never|quit|stop|avoid|without|zero)\b/i.test(text)) return { kind: 'avoid' }
  if (/\b75[- ]?hard\b/i.test(text)) return { kind: 'hard75' }
  let m = text.match(/(\d+)[- ]days? (?:in a row|challenge|streak)/i)
  if (m) return { kind: 'challenge', target: +m[1] }
  m = text.match(/\b(?:sub|under|below)[- ]?(\d+(?:\.\d+)?)[- ]?(min|hour|hr|sec|kg)?/i)
  if (m) return { kind: 'record', target: +m[1], lower: true, unit: { hour: 'h', hr: 'h', sec: 's', kg: 'kg' }[m[2]?.toLowerCase()] ?? 'min' }

  const kind = Object.keys(KINDS).find(k => KINDS[k].test?.test(text)), k = KINDS[kind]
  m = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(k\b)?(?:\s*(?:new|different|good)\b)?\s*([a-z]+)?/i)
  const n = m ? number(m[1]) * (m[2] ? 1000 : 1) : undefined, word = m?.[3]
  const often = text.match(/\b(?:(?:every|each|a|per)\s+(day|night|morning|week|month)|(daily|weekly|monthly))\b/i)
  if (often) {
    const per = { daily: 'day', night: 'day', morning: 'day', weekly: 'week', monthly: 'month' }[(often[1] ?? often[2]).toLowerCase()] ?? often[1].toLowerCase()
    const t = text.match(/(\d+)(?:\s*(?:-|–|to)\s*\d+)?\s*(?:times|x)\b/i)
    const times = t ? +t[1] : /\bthrice\b/i.test(text) ? 3 : /\btwice\b/i.test(text) ? 2 : word && k?.test.test(word) && !/^(km|kms|miles?|steps|days?)$/i.test(word) ? n : 1
    // "12k steps every day": the number is how much, not how often.
    if (!t && n && /^(steps|hours?|hrs?|minutes?|mins?|km|kms|miles?|lit(re|er)s?|glasses|pages)$/i.test(word ?? ''))
      return { kind: 'habit', mode: 'rhythm', times: 1, per, min: n, noun: per === 'day' ? 'day' : 'entry', fields: [f('amount', 'number', word[0].toUpperCase() + word.slice(1)), notes()] }
    if (k && k.mode !== 'latest' && k.mode !== 'all') return { kind, mode: 'rhythm', times, per, ...(kind === 'distance' && { fields: [f('km', 'number', 'Distance (km)'), ...k.fields] }) }
    return { kind: 'habit', times, per, noun: per === 'day' ? 'day' : 'time' }
  }
  if (!k) return n > 1 ? { kind: 'custom', target: n, ...(word && { unit: word.toLowerCase() }) } : null
  if (k.mode === 'all' || k.mode === 'latest') return { kind }
  if (!n || n === 1) return { kind: 'milestone' } // "Learn the piano", "1 triathlon"
  return { kind, target: n, ...(word && k.test.test(word) && { unit: word.toLowerCase() }) }
}

// An item's settings, from a kind and whatever the words or the person changed.
export function setup({ kind, ...given }) {
  const k = KINDS[kind]
  return { kind, mode: k.mode, target: k.target, unit: k.unit ?? '', noun: k.noun, words: k.words ?? WORDS, fields: k.fields, times: k.times ?? 1, per: k.per ?? 'week', enough: 80, lower: k.lower, min: undefined, start: undefined, ...given }
}
// Only the settings that matter for the mode get saved.
export const settings = r => ({
  kind: r.kind, mode: r.mode, unit: r.mode === 'tick' ? '' : (r.unit ?? '').trim(), fields: r.fields, noun: r.noun?.trim() || 'entry',
  words: (r.words ?? WORDS).map((w, i) => w.trim() || WORDS[i]),
  target: ['tick', 'all', 'rhythm', 'avoid'].includes(r.mode) ? 1 : Number(r.target),
  ...(r.mode === 'rhythm' && { times: Math.max(1, Math.round(Number(r.times)) || 1), per: r.per, ...(Number(r.min) > 0 && r.fields.some(d => d.id === 'amount') && { min: Number(r.min) }) }),
  ...((r.mode === 'rhythm' || r.mode === 'avoid') && { enough: Math.min(100, Math.max(1, Number(r.enough) || 80)) }),
  ...((r.mode === 'rhythm' || r.mode === 'avoid') && r.from && { from: r.from }),
  ...(canTap(r) && r.tap !== undefined && { tap: !!r.tap }),
  ...(r.mode === 'best' && { lower: !!r.lower }),
  ...((r.mode === 'latest' || r.mode === 'best') && r.start !== undefined && r.start !== '' && { start: Number(r.start) })
})
export function describe(i) {
  const name = KINDS[i.kind]?.name ?? '', u = i.unit ? ` ${i.unit}` : ''
  if (i.mode === 'rhythm') return `${i.times === 1 ? 'Every' : `${i.times} times a`} ${i.per}${i.min ? `, at least ${i.min.toLocaleString()}` : ''}${isQuick(i) ? '' : ` · ${name}`}`
  return { tick: 'Tick off once', avoid: 'Runs by date, you add any missed days', streak: `${i.target} days in a row`, best: `Personal best, ${i.lower ? 'under' : 'over'} ${i.target}${u}`, all: name, latest: name }[i.mode] ?? `${name} · ${Number(i.target).toLocaleString()}${u}`
}

// A pasted list. "Fitness:" starts a bunch, a blank line ends it, "> step" adds a step to the goal above.
export function readList(text) {
  const out = []
  let bunch = null, item = null
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^(?:[-*•]|\d+[.)])\s+/, '')
    if (!line) { bunch = null; item = null; continue }
    if (line.startsWith('>')) { if (item) { item.steps.push(line.slice(1).trim()); if (item.kind === 'tick') Object.assign(item, setup({ kind: 'milestone' })) } continue }
    if (/:$/.test(line)) { bunch = { title: line.slice(0, -1).trim(), bunch: true, items: [] }; out.push(bunch); item = null; continue }
    item = { title: line, steps: [], ...setup(guess(line) ?? { kind: 'tick' }) }
    if (bunch) bunch.items.push(item)
    else out.push({ title: line, bunch: false, items: [item] })
  }
  return out.filter(g => g.title && g.items.length)
}

// Items saved by version 1.0 had only a target and a unit.
export function upgrade(i) {
  if (i.mode) return i
  if (i.target === 1) return { ...i, kind: 'tick', mode: 'tick', fields: [] }
  const kind = [i.unit, i.title].map(s => s && Object.keys(KINDS).find(k => KINDS[k].test?.test(s))).find(Boolean), t = KINDS[kind]
  return t && (t.mode === 'count' || t.mode === 'sum') ? { ...i, kind, mode: t.mode, fields: t.fields, words: t.words, noun: t.noun }
    : { ...i, kind: 'custom', mode: 'sum', fields: KINDS.custom.fields, noun: 'entry' }
}
