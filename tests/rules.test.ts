import { describe, expect, it } from 'vitest'
import { analyseRules, detectProjectType } from '../lib/rules'
import { buildAnalysis } from '../lib/analysis'

describe('rules analysis', () => {
  it('detects types and vague terms with exact evidence', () => { const points = analyseRules('Build a modern website quickly'); expect(detectProjectType('Build a modern website quickly')).toBe('website'); expect(points.filter(p => p.label === 'unclear').map(p => p.quote)).toEqual(['modern', 'quickly']) })
  it('finds page counts, contextual deadlines and budget', () => { const p = analyseRules('A website with 3 pages by June 15, 2027 for $500'); expect(p.map(x => x.field)).toEqual(expect.arrayContaining(['projectType', 'pages', 'deadline', 'budget'])) })
  it('does not invent a deadline from a bare date', () => expect(analyseRules('Our company started June 15, 2020').some(p => p.field === 'deadline')).toBe(false))
  it('keeps missing decisions and does not promote vague terms into the brief', () => { const state = buildAnalysis('A modern website quickly'); expect(state.brief.style).toBe('To be confirmed'); expect(state.brief.deadline).toBe('To be confirmed'); expect(state.points.some(p => p.label === 'missing' && p.field === 'pages')).toBe(true) })
  it('uses type-specific packs after an override', () => expect(buildAnalysis('A project', [], 'video').points.some(p => p.label === 'missing' && p.field === 'length')).toBe(true))
  it('does not promote ambiguous AI quotes into confirmed fields', () => { const state = buildAnalysis('A modern website', [{ id: 'ai-1', label: 'confirmed', field: 'style', quote: 'modern', source: 'ai' }]); expect(state.brief.style).toBe('To be confirmed'); expect(state.points.some(p => p.label === 'confirmed' && p.field === 'style')).toBe(false) })
})
