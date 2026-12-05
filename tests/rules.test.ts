import { describe, expect, it } from 'vitest'
import { analyseRules, detectProjectType } from '../lib/rules'
import { buildAnalysis, mergeAiRetry } from '../lib/analysis'
import { briefFields } from '../lib/packs'

describe('rules analysis', () => {
  it('detects types and vague terms with exact evidence', () => { const points = analyseRules('Build a modern website quickly'); expect(detectProjectType('Build a modern website quickly')).toBe('website'); expect(points.filter(p => p.label === 'unclear').map(p => p.quote)).toEqual(['modern', 'quickly']) })
  it('finds page counts, contextual deadlines and budget', () => { const p = analyseRules('A website with 3 pages by June 15, 2027 for $500'); expect(p.map(x => x.field)).toEqual(expect.arrayContaining(['projectType', 'pages', 'deadline', 'budget'])) })
  it('extracts the sample feature and audience without inventing a missing feature', () => {
    const text = 'I need a simple mobile app for my customers, with something like a booking feature.'
    const state = buildAnalysis(text)
    expect(state.points).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'features', label: 'confirmed', quote: 'booking feature' }),
      expect.objectContaining({ field: 'audience', label: 'confirmed', quote: 'for my customers' }),
      expect.objectContaining({ field: 'features', label: 'unclear', quote: 'something like a booking feature' }),
    ]))
    expect(state.points.some(p => p.field === 'features' && p.label === 'missing')).toBe(false)
    expect(state.brief.features).toBe('booking feature')
    expect(state.checklist.map(item => item.text)).toEqual(expect.arrayContaining(['mobile app', 'booking feature']))
    expect(state.questions.filter(q => q.text.includes('booking'))).toHaveLength(1)
    expect(state.questions.find(q => q.text.includes('booking'))?.text).toContain('something like a booking feature')
  })
  it.each(['booking feature', 'with a booking feature', 'need a booking page', 'need a booking system', 'need a booking option'])('recognizes feature wording: %s', text => {
    expect(analyseRules(text)).toContainEqual(expect.objectContaining({ field: 'features', label: 'confirmed', quote: expect.stringMatching(/^booking (feature|page|system|option)$/) }))
  })
  it.each(['customers', 'clients', 'users', 'students'])('recognizes %s as the audience', audience => {
    expect(analyseRules(`An app for my ${audience}`)).toContainEqual(expect.objectContaining({ field: 'audience', label: 'confirmed', quote: `for my ${audience}` }))
  })
  it('attaches vague language to features and removes duplicate questions and missing points', () => {
    const state = buildAnalysis('An app with something like a booking feature, etc')
    expect(state.points.filter(p => p.label === 'unclear' && p.field === 'features')).toHaveLength(2)
    expect(state.points.some(p => p.label === 'missing' && p.field === 'features')).toBe(false)
    expect(state.questions.filter(q => q.text.includes('booking'))).toHaveLength(1)
    const style = buildAnalysis('A modern website')
    expect(style.points.some(p => p.label === 'missing' && p.field === 'style')).toBe(false)
  })
  it('attaches vague phrases to nearby non-style fields', () => {
    const points = analyseRules('The deadline is something like next month. The content is similar to the brochure.')
    expect(points).toEqual(expect.arrayContaining([
      expect.objectContaining({ quote: 'something like', field: 'deadline', label: 'unclear' }),
      expect.objectContaining({ quote: 'similar to', field: 'content', label: 'unclear' }),
    ]))
  })
  it('uses the specified fields for website and mobile app packs', () => {
    expect(briefFields.website).toEqual(['pages', 'features', 'style', 'content', 'deadline', 'doneWhen'])
    expect(briefFields['mobile app']).toEqual(['platform', 'features', 'style', 'content', 'deadline', 'revisions', 'doneWhen'])
  })
  it('merges verified AI retry results without overwriting edits or accepting unsupported quotes', () => {
    const initial = buildAnalysis('A mobile app with a booking feature', [], 'mobile app', true)
    initial.brief.features = 'My edited scope'
    initial.questions[0].text = 'My edited question'
    const result = mergeAiRetry(initial, [
      { id: 'ai-1', label: 'confirmed', field: 'features', quote: 'booking feature', source: 'ai' },
      { id: 'ai-2', label: 'confirmed', field: 'platform', quote: 'iOS', source: 'ai' },
    ], false)
    expect(result.brief.features).toBe('My edited scope')
    expect(result.questions.some(q => q.text === 'My edited question')).toBe(true)
    expect(result.points.some(p => p.quote === 'iOS')).toBe(false)
    expect(result.aiUnavailable).toBe(false)
    expect(result.quoteVerification?.verified).toBeLessThan(result.quoteVerification!.total)
  })
  it('does not invent a deadline from a bare date', () => expect(analyseRules('Our company started June 15, 2020').some(p => p.field === 'deadline')).toBe(false))
  it('keeps missing decisions and does not promote vague terms into the brief', () => { const state = buildAnalysis('A modern website quickly'); expect(state.brief.style).toBe('To be confirmed'); expect(state.brief.deadline).toBe('To be confirmed'); expect(state.points.some(p => p.label === 'missing' && p.field === 'pages')).toBe(true) })
  it('uses type-specific packs after an override', () => expect(buildAnalysis('A project', [], 'video').points.some(p => p.label === 'missing' && p.field === 'length')).toBe(true))
  it('does not promote ambiguous AI quotes into confirmed fields', () => { const state = buildAnalysis('A modern website', [{ id: 'ai-1', label: 'confirmed', field: 'style', quote: 'modern', source: 'ai' }]); expect(state.brief.style).toBe('To be confirmed'); expect(state.points.some(p => p.label === 'confirmed' && p.field === 'style')).toBe(false) })
})
