import { describe, expect, it } from 'vitest'
import { findQuoteRange, quoteExists, verifyPoints } from '../lib/verifier'
import type { Point } from '../lib/types'

describe('quote verifier', () => {
  it('ignores casing and repeated whitespace', () => expect(quoteExists('Build a\n  Modern website', 'MODERN   website')).toBe(true))
  it('rejects invented and empty quotes', () => { expect(quoteExists('A website', 'a mobile app')).toBe(false); expect(quoteExists('A website', '  ')).toBe(false) })
  it('drops unsupported confirmed and unclear items but keeps missing', () => {
    const points: Point[] = [{ id: '1', label: 'confirmed', field: 'features', quote: 'payments', source: 'ai' }, { id: '2', label: 'unclear', field: 'style', quote: 'modern', source: 'rules' }, { id: '3', label: 'missing', field: 'pages', source: 'rules' }]
    expect(verifyPoints('A modern site', points).map(p => p.id)).toEqual(['2', '3'])
  })
  it('maps a normalized quote to original offsets', () => { const text = 'A MODERN\n  website'; const range = findQuoteRange(text, 'modern website'); expect(range && text.slice(...range)).toBe('MODERN\n  website') })
})
