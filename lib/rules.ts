import type { Field, Point, ProjectType } from './types'

const typePatterns: [ProjectType, RegExp][] = [
  ['mobile app', /\b(?:mobile app|android app|ios app|app)\b/i],
  ['website', /\b(?:website|web site|webpage|web page|landing page)\b/i],
  ['logo/design', /\b(?:logo|branding|brand identity|graphic design)\b/i],
  ['video', /\b(?:video|film|footage)\b/i],
  ['content writing', /\b(?:copywriting|content writing|blog post|article|write|writing)\b/i],
]
export function detectProjectType(text: string): ProjectType {
  return typePatterns.find(([, regex]) => regex.test(text))?.[0] ?? 'other'
}

const vagueWords = /\b(?:something\s+like|similar\s+to|user[ -]friendly|modern|simple|clean|quickly|quick|asap|nice|professional|etc|soon|attractive|good)\b/gi
const timeWords = /^(?:quick|quickly|asap|soon)$/i
const contextualVagueness = /^(?:something\s+like|similar\s+to|etc)$/i
const patterns: { field: Field; regex: RegExp; reason: string }[] = [
  { field: 'pages', regex: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:web\s+)?pages?\b/gi, reason: 'A page count was stated.' },
  { field: 'deadline', regex: /\b(?:by|due(?:\s+on)?|deadline(?:\s+is|\s+of)?|before)\s+(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d{1,4}[/-]\d{1,2}(?:[/-]\d{1,4})?|(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?:\s+\d{1,2})?)\b/gi, reason: 'A date was stated in a deadline context.' },
  { field: 'budget', regex: /(?:[$£€]\s?\d[\d,.]*|\b\d[\d,.]*\s?(?:USD|GBP|EUR)\b)/gi, reason: 'An amount was stated.' },
  { field: 'constraints', regex: /\b\d+(?:\.\d+)?\s*(?:days?|weeks?|months?|hours?|minutes?|words?)\b/gi, reason: 'A quantity or duration was stated; its role needs review.' },
  { field: 'audience', regex: /\bfor\s+(?:my|our|the)\s+(?:customers|clients|users|students)\b/gi, reason: 'The intended audience is mentioned in the request.' },
]

export function analyseRules(text: string): Point[] {
  const points: Point[] = []
  const detected = typePatterns.find(([, regex]) => regex.test(text))
  const typeQuote = detected && text.match(detected[1])?.[0]
  if (typeQuote) points.push({ id: 'rules-type', label: 'confirmed', field: 'projectType', quote: typeQuote, reason: 'The project type is mentioned in the request.', source: 'rules' })
  for (const { field, regex, reason } of patterns) {
    for (const match of text.matchAll(regex)) points.push({ id: `rules-${field}-${match.index}`, label: 'confirmed', field, quote: match[0], reason, source: 'rules' })
  }
  const featureMatches: { start: number; end: number; quote: string }[] = []
  const featureRegex = /\b[a-z][\w-]*\s+features?\b|\b(?:need|needs|want|wants|require|requires)\s+(?:an?\s+)?([a-z][\w-]*\s+(?:page|system|option))\b/gi
  for (const match of text.matchAll(featureRegex)) {
    const quote = match[1] ?? match[0]
    const start = match.index + match[0].lastIndexOf(quote)
    if (/\b(?:no|without|not|don't need|do not need)\s+(?:an?\s+)?$/i.test(text.slice(Math.max(0, start - 30), start))) continue
    featureMatches.push({ start, end: start + quote.length, quote })
    points.push({ id: `rules-features-${start}`, label: 'confirmed', field: 'features', quote, reason: 'A feature is mentioned in the request; its details may need clarification.', source: 'rules' })
  }
  for (const match of text.matchAll(vagueWords)) {
    const word = match[0]
    const start = match.index
    const timing = timeWords.test(word)
    const clauseStart = Math.max(text.lastIndexOf('.', start - 1), text.lastIndexOf(';', start - 1), text.lastIndexOf('!', start - 1), text.lastIndexOf('?', start - 1)) + 1
    const nextBoundary = text.slice(start).search(/[.;!?]/)
    const clauseEnd = nextBoundary < 0 ? text.length : start + nextBoundary
    let field: Field = timing ? 'deadline' : 'style'
    let quote = word
    if (contextualVagueness.test(word)) {
      const anchors: { field: Field; start: number; end: number }[] = featureMatches.map(feature => ({ field: 'features', start: feature.start, end: feature.end }))
      for (const point of points.filter(point => point.label === 'confirmed' && point.field !== 'features' && point.quote)) {
        const index = text.toLowerCase().indexOf(point.quote!.toLowerCase(), clauseStart)
        if (index >= 0) anchors.push({ field: point.field, start: index, end: index + point.quote!.length })
      }
      const fieldWords: [Field, RegExp][] = [['features', /\b(?:features?|functionality)\b/gi], ['pages', /\bpages?\b/gi], ['style', /\b(?:style|design|visuals?)\b/gi], ['deadline', /\b(?:deadline|date)\b/gi], ['content', /\b(?:content|copy|images?)\b/gi], ['audience', /\b(?:audience|customers|clients|users|students)\b/gi], ['platform', /\b(?:platform|devices?)\b/gi], ['budget', /\bbudget\b/gi]]
      for (const [anchorField, regex] of fieldWords) for (const found of text.matchAll(regex)) anchors.push({ field: anchorField, start: found.index, end: found.index + found[0].length })
      const distance = (anchor: { start: number; end: number }) => anchor.end <= start ? start - anchor.end : anchor.start >= start + word.length ? anchor.start - start - word.length : 0
      const nearest = anchors.filter(anchor => anchor.start >= clauseStart && anchor.end <= clauseEnd).sort((a, b) => distance(a) - distance(b) || Number(b.field === 'features') - Number(a.field === 'features'))[0]
      if (nearest) {
        field = nearest.field
        const nearbyFeature = featureMatches.find(feature => feature.start === nearest.start && feature.end === nearest.end)
        if (nearbyFeature) quote = text.slice(Math.min(start, nearbyFeature.start), Math.max(start + word.length, nearbyFeature.end))
      }
    }
    const question = field === 'features' ? /\bbooking\b/i.test(quote) ? `You said “${quote}”: who books, what do they book, and is payment needed?` : `You said “${quote}”: who uses it, what should it do, and is payment needed?` : timing ? `You said “${quote}”: what date do you have in mind?` : `You said “${quote}”: what does that mean for ${field === 'style' ? 'the visual direction' : 'this part of the project'}?`
    points.push({ id: `rules-vague-${start}`, label: 'unclear', field, quote, reason: timing ? 'This describes timing without a specific date.' : 'This can mean different things to different people.', question, source: 'rules' })
  }
  return points
}
