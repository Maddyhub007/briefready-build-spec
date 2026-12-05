import { packs } from './packs'
import { analyseRules, detectProjectType } from './rules'
import { normalizeQuote, verifyPoints } from './verifier'
import type { AnalysisState, Brief, Field, Point, ProjectType } from './types'

export const emptyBrief: Brief = { projectType: 'To be confirmed', pages: 'To be confirmed', features: 'To be confirmed', style: 'To be confirmed', content: 'To be confirmed', deadline: 'To be confirmed', doneWhen: 'To be confirmed' }
const ambiguous = /\b(?:something\s+like|similar\s+to|user[ -]friendly|modern|simple|clean|quickly|quick|asap|nice|professional|etc|soon|attractive|good)\b/i

export function safeAiPoints(originalText: string, points: Point[]): Point[] {
  return verifyPoints(originalText, points.filter(point => point.label === 'confirmed' && point.quote && !ambiguous.test(point.quote)))
}

function deduplicate(points: Point[]): Point[] {
  const seen = new Set<string>()
  return points.filter(point => {
    const key = `${point.label}:${point.field}:${normalizeQuote(point.quote ?? '')}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function fieldValue(points: Point[], field: Field): string {
  const quotes = points.filter(point => point.label === 'confirmed' && point.field === field && point.quote).map(point => point.quote!)
  return quotes.length ? [...new Set(quotes)].join('; ') : 'To be confirmed'
}

export function buildAnalysis(originalText: string, aiPoints: Point[] = [], projectType: ProjectType = detectProjectType(originalText), aiUnavailable = false): AnalysisState {
  const rulePoints = analyseRules(originalText)
  const candidates = [...rulePoints, ...aiPoints]
  const points = deduplicate([...verifyPoints(originalText, rulePoints), ...safeAiPoints(originalText, aiPoints)])
  const confirmed = points.filter(point => point.label === 'confirmed')
  const missing: Point[] = packs[projectType].filter(decision => !points.some(point => point.field === decision.id && (point.label === 'confirmed' || point.label === 'unclear'))).map(decision => ({ id: `missing-${decision.id}`, label: 'missing', field: decision.id, reason: `${decision.label} has not been clearly established.`, question: decision.question, source: 'rules' }))
  const brief = { ...emptyBrief }
  for (const field of new Set<Field>([...Object.keys(brief) as Field[], ...packs[projectType].map(decision => decision.id), ...confirmed.map(point => point.field)])) brief[field] = fieldValue(confirmed, field)
  const deliverableQuotes = new Set<string>()
  const deliverables = confirmed.filter(point => {
    if (!point.quote || !['projectType', 'features', 'deliverables'].includes(point.field)) return false
    const key = normalizeQuote(point.quote)
    if (deliverableQuotes.has(key)) return false
    deliverableQuotes.add(key)
    return true
  })
  const checklist = deliverables.map(point => ({ id: `check-${point.id}`, text: point.quote!, checked: false }))
  const questionPoints = [...missing, ...points.filter(point => point.label === 'unclear' && point.question)]
  const byField = new Map<Field, Point>()
  for (const point of questionPoints) {
    const existing = byField.get(point.field)
    if (!existing || (point.label === 'unclear' && existing.label !== 'unclear') || (point.label === existing.label && (point.question?.length ?? 0) > (existing.question?.length ?? 0))) byField.set(point.field, point)
  }
  const questions = [...byField.values()].map(point => ({ id: `question-${point.id}`, text: point.question!, priority: packs[projectType].find(decision => decision.id === point.field)?.priority ?? 9 })).sort((a, b) => a.priority - b.priority)
  const quoted = candidates.filter(point => point.label !== 'missing' && typeof point.quote === 'string')
  return { originalText, replies: [], points: [...points, ...missing], brief, checklist, questions, projectType, aiUnavailable, quoteVerification: { verified: verifyPoints(originalText, quoted).length, total: quoted.length } }
}

export function mergeAiRetry(analysis: AnalysisState, aiPoints: Point[], aiUnavailable: boolean): AnalysisState {
  if (aiUnavailable) return { ...analysis, aiUnavailable: true }
  const accepted = safeAiPoints(analysis.originalText, aiPoints)
  const oldPoints = analysis.points.filter(point => point.label !== 'missing')
  const combined = deduplicate([...oldPoints, ...accepted])
  const missing = analysis.points.filter(point => point.label === 'missing' && !combined.some(existing => existing.field === point.field && (existing.label === 'confirmed' || existing.label === 'unclear')))
  const brief = { ...analysis.brief }
  for (const field of new Set(accepted.map(point => point.field))) {
    const oldValue = fieldValue(oldPoints, field)
    if ((brief[field] ?? 'To be confirmed') === oldValue) brief[field] = fieldValue(combined, field)
  }
  const checklist = [...analysis.checklist]
  for (const point of accepted.filter(point => ['projectType', 'features', 'deliverables'].includes(point.field))) {
    if (!checklist.some(item => normalizeQuote(item.text) === normalizeQuote(point.quote!))) checklist.push({ id: `check-${point.id}`, text: point.quote!, checked: false })
  }
  const questions = analysis.questions.filter(question => {
    const removed = analysis.points.find(point => point.label === 'missing' && question.id === `question-${point.id}` && !missing.includes(point))
    return !removed || question.text !== removed.question
  })
  const ruleQuotes = oldPoints.filter(point => point.source !== 'ai' && point.quote)
  const quotedAi = aiPoints.filter(point => point.quote)
  return { ...analysis, points: [...combined, ...missing], brief, checklist, questions, aiUnavailable: false, quoteVerification: { verified: ruleQuotes.length + verifyPoints(analysis.originalText, quotedAi).length, total: ruleQuotes.length + quotedAi.length } }
}
