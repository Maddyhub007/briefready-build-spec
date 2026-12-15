'use client'

import { AlertCircle, ArrowUpRight, Check, CircleHelp, FileText, MessageSquareQuote, Sparkles } from 'lucide-react'
import { briefFields } from '@/lib/packs'
import { findQuoteRange } from '@/lib/verifier'
import type { AnalysisState, Field, Point } from '@/lib/types'

export const fieldLabels: Record<Field, string> = { projectType: 'Project type', pages: 'Pages', features: 'Features', style: 'Style', content: 'Content provided by', deadline: 'Deadline', doneWhen: 'Done when', hosting: 'Hosting & domain', revisions: 'Revision rounds', deliverables: 'Deliverables', budget: 'Budget', constraints: 'Constraints', responsibilities: 'Responsibilities', platform: 'Platform', format: 'Final format', audience: 'Audience', length: 'Length & scope' }

export function OriginalText({ text, quote }: { text: string; quote: string | null }) {
  const range = quote ? findQuoteRange(text, quote) : null
  return <div className="source-text" aria-label="Original request text">{range ? <>{text.slice(0, range[0])}<mark id="active-evidence">{text.slice(range[0], range[1])}</mark>{text.slice(range[1])}</> : text}</div>
}

export function ReviewPanel({ analysis, selected, onSelect, onRetry, retrying }: { analysis: AnalysisState | null; selected: string | null; onSelect: (point: Point) => void; onRetry: () => void; retrying: boolean }) {
  const points = analysis?.points.filter(point => point.label !== 'missing' || !analysis.points.some(other => other.field === point.field && other.label === 'unclear')) ?? []
  const confirmed = points.filter(p => p.label === 'confirmed').length
  const unclear = points.filter(p => p.label === 'unclear').length
  const missing = points.filter(p => p.label === 'missing').length
  const groups = new Map<Field, Point[]>()
  for (const point of points) groups.set(point.field, [...(groups.get(point.field) ?? []), point])
  const quoteCount = analysis?.quoteVerification ?? { verified: points.filter(point => point.quote).length, total: points.filter(point => point.quote).length }
  return <section className="panel review-panel" aria-labelledby="review-heading">
    <div className="panel-head"><div><div className="eyebrow"><span className="step-number">02</span> THE REVIEW</div><h2 id="review-heading">What we found</h2><p>Every point starts with the request.</p></div><span className="head-icon"><Sparkles size={19} /></span></div>
    {analysis ? <><div className="review-summary"><span><Check size={14} /> {confirmed} confirmed</span><span><CircleHelp size={14} /> {unclear} unclear</span><span><AlertCircle size={14} /> {missing} missing</span></div>
      <div className="review-status"><span>{quoteCount.verified} of {quoteCount.total} quotes verified in the original text</span>{analysis.aiUnavailable && <><span className="rules-badge">Rules-only mode</span><button type="button" className="text-button" onClick={onRetry} disabled={retrying}>{retrying ? 'Retrying AI…' : 'Retry with AI'}</button>{analysis.aiIssue === 'billing' && <span className="ai-billing-note">Vercel AI Gateway needs a payment method before it can run. <a href="https://vercel.com/selvimadesh007-gmailcoms-projects/~/ai-gateway?modal=add-credit-card" target="_blank" rel="noreferrer">Add payment method</a></span>}</>}</div>
      <div className="review-list">{[...groups].map(([field, items]) => <section className="point-group" key={field} aria-label={fieldLabels[field]}><h3 className="point-group-title">{fieldLabels[field]}</h3>{items.map(point => <div key={point.id} className={`point point-${point.label}`}>
        <div className="point-top"><span className="point-label">{point.label === 'confirmed' ? <Check size={13}/> : point.label === 'unclear' ? <CircleHelp size={13}/> : <AlertCircle size={13}/>} {point.label}</span></div>
        <p className="point-reason">{point.reason}</p>
        {point.quote && <button type="button" className={`quote-button ${selected === point.id ? 'is-selected' : ''}`} aria-pressed={selected === point.id} onClick={() => onSelect(point)}><MessageSquareQuote size={15}/><span>“{point.quote}”</span><ArrowUpRight size={14}/><span className="sr-only"> {selected === point.id ? 'Clear highlighted evidence' : 'Show evidence in original request'}</span></button>}
        {point.label === 'unclear' && point.question && <p className="point-question">Ask: {point.question}</p>}
      </div>)}</section>)}</div></> : <div className="empty-state"><div className="empty-illustration"><MessageSquareQuote size={29}/><span><Check size={13}/></span></div><h3>Clarity lives in the details.</h3><p>Your review will appear here, with every finding linked back to the original words.</p><div className="empty-key"><span><Check size={14}/> Confirmed</span><span><CircleHelp size={14}/> Unclear</span><span><AlertCircle size={14}/> Missing</span></div></div>}
  </section>
}

export function BriefPanel({ analysis, updateBrief }: { analysis: AnalysisState | null; updateBrief: (field: Field, value: string) => void }) {
  const fields = briefFields[analysis?.projectType ?? 'website']
  return <section className="panel brief-panel" aria-labelledby="brief-heading"><div className="panel-head"><div><div className="eyebrow"><span className="step-number">03</span> THE BRIEF</div><h2 id="brief-heading">A clearer starting point</h2><p>A working draft, ready for your edits.</p></div><span className="head-icon"><FileText size={19}/></span></div>
    <div className="brief-sheet"><div className="sheet-top"><div><div className="sheet-kicker">PROJECT BRIEF</div><h3>Your project, outlined.</h3></div><span className="draft-chip">DRAFT</span></div><div className="sheet-note">Built from what was actually said. The rest is yours to clarify.</div>
      <div className="brief-fields">{fields.map(field => <label key={field} className="brief-field"><span>{fieldLabels[field]}</span><textarea rows={1} value={analysis?.brief[field] ?? 'To be confirmed'} disabled={!analysis} onChange={e => updateBrief(field, e.target.value)} aria-label={fieldLabels[field]}/></label>)}</div>
      {!analysis && <p className="sheet-empty">Your editable brief will be ready after analysis.</p>}
    </div>
  </section>
}
