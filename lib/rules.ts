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

const vagueWords = /\b(?:something\s+like|user[ -]friendly|modern|simple|clean|quickly|quick|asap|nice|professional|etc|soon|attractive|good)\b/gi
const timeWords = /^(?:quick|quickly|asap|soon)$/i
const patterns: { field: Field; regex: RegExp; reason: string }[] = [
  { field: 'pages', regex: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:web\s+)?pages?\b/gi, reason: 'A page count was stated.' },
  { field: 'deadline', regex: /\b(?:by|due(?:\s+on)?|deadline(?:\s+is|\s+of)?|before)\s+(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d{1,4}[/-]\d{1,2}(?:[/-]\d{1,4})?|(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?:\s+\d{1,2})?)\b/gi, reason: 'A date was stated in a deadline context.' },
  { field: 'budget', regex: /(?:[$£€]\s?\d[\d,.]*|\b\d[\d,.]*\s?(?:USD|GBP|EUR)\b)/gi, reason: 'An amount was stated.' },
  { field: 'constraints', regex: /\b\d+(?:\.\d+)?\s*(?:days?|weeks?|months?|hours?|minutes?|words?)\b/gi, reason: 'A quantity or duration was stated; its role needs review.' },
]
export function analyseRules(text: string): Point[] {
  const points: Point[] = []
  const detected = typePatterns.find(([, regex]) => regex.test(text))
  const typeQuote = detected && text.match(detected[1])?.[0]
  if (typeQuote) points.push({ id: 'rules-type', label: 'confirmed', field: 'projectType', quote: typeQuote, reason: 'The project type is mentioned in the request.', source: 'rules' })
  for (const { field, regex, reason } of patterns) {
    for (const match of text.matchAll(regex)) points.push({ id: `rules-${field}-${match.index}`, label: 'confirmed', field, quote: match[0], reason, source: 'rules' })
  }
  for (const match of text.matchAll(vagueWords)) {
    const quote = match[0]
    const timing = timeWords.test(quote)
    points.push({ id: `rules-vague-${match.index}`, label: 'unclear', field: timing ? 'deadline' : 'style', quote, reason: timing ? 'This describes timing without a specific date.' : 'This can mean different things to different people.', question: timing ? 'What date do you have in mind?' : `What does “${quote}” mean for this project?`, source: 'rules' })
  }
  return points
}
