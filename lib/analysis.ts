import { packs } from './packs'
import { analyseRules, detectProjectType } from './rules'
import { normalizeQuote, verifyPoints } from './verifier'
import type { AnalysisState, Brief, Point, ProjectType } from './types'

export const emptyBrief: Brief = { projectType: 'To be confirmed', pages: 'To be confirmed', features: 'To be confirmed', style: 'To be confirmed', content: 'To be confirmed', deadline: 'To be confirmed', doneWhen: 'To be confirmed' }

export function buildAnalysis(originalText: string, aiPoints: Point[] = [], projectType: ProjectType = detectProjectType(originalText), aiUnavailable = false): AnalysisState {
  const ambiguous = /\b(?:something\s+like|user[ -]friendly|modern|simple|clean|quickly|quick|asap|nice|professional|etc|soon|attractive|good)\b/i
  const safeAiPoints = aiPoints.filter(point => point.label === 'confirmed' && point.quote && !ambiguous.test(point.quote))
  const verified = verifyPoints(originalText, [...analyseRules(originalText), ...safeAiPoints])
  const seen = new Set<string>()
  const points = verified.filter(point => {
    const key = `${point.label}:${point.field}:${normalizeQuote(point.quote ?? '')}`
    if (seen.has(key)) return false
    seen.add(key); return true
  })
  const confirmed = points.filter(point => point.label === 'confirmed')
  const missing: Point[] = packs[projectType].filter(decision => !confirmed.some(point => point.field === decision.id)).map(decision => ({ id: `missing-${decision.id}`, label: 'missing', field: decision.id, reason: `${decision.label} has not been clearly established.`, question: decision.question, source: 'rules' }))
  const brief = { ...emptyBrief }
  for (const field of Object.keys(brief) as (keyof Brief)[]) {
    const quotes = confirmed.filter(point => point.field === field && point.quote).map(point => point.quote!)
    if (quotes.length) brief[field] = [...new Set(quotes)].join('; ')
  }
  const checklist = confirmed.filter(point => point.field === 'deliverables').map((point, index) => ({ id: `check-${index}`, text: point.quote!, checked: false }))
  const questions = [...missing.map(point => ({ id: `question-${point.id}`, text: point.question!, priority: packs[projectType].find(decision => decision.id === point.field)?.priority ?? 10 })), ...points.filter(point => point.label === 'unclear' && point.question).map(point => ({ id: `question-${point.id}`, text: point.question!, priority: packs[projectType].find(decision => decision.id === point.field)?.priority ?? 9 }))].sort((a, b) => a.priority - b.priority)
  return { originalText, replies: [], points: [...points, ...missing], brief, checklist, questions, projectType, aiUnavailable }
}
