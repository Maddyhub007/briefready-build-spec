import type { Point } from './types'

export function normalizeQuote(text: string): string {
  return text.toLocaleLowerCase().replace(/\s+/g, ' ').trim()
}

export function quoteExists(original: string, quote: string): boolean {
  const normalized = normalizeQuote(quote)
  return normalized.length > 0 && normalizeQuote(original).includes(normalized)
}

export function verifyPoints(original: string, points: Point[]): Point[] {
  return points.filter(point => point.label === 'missing' || (typeof point.quote === 'string' && quoteExists(original, point.quote)))
}

// Maps normalized characters back to the original string so highlighting preserves whitespace.
export function findQuoteRange(original: string, quote: string): [number, number] | null {
  const target = normalizeQuote(quote)
  if (!target) return null
  let normalized = ''
  const starts: number[] = []
  const ends: number[] = []
  for (let i = 0; i < original.length; i++) {
    const char = original[i]
    if (/\s/.test(char)) {
      if (normalized && normalized[normalized.length - 1] !== ' ') { normalized += ' '; starts.push(i); ends.push(i + 1) }
      else if (normalized.endsWith(' ')) ends[ends.length - 1] = i + 1
    } else {
      const lower = char.toLocaleLowerCase()
      for (const c of lower) { normalized += c; starts.push(i); ends.push(i + 1) }
    }
  }
  const index = normalized.indexOf(target)
  return index < 0 ? null : [starts[index], ends[index + target.length - 1]]
}
