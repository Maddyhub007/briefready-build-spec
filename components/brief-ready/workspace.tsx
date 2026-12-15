'use client'

import { useEffect, useState } from 'react'
import { ArrowRight, Check, ChevronDown, ClipboardList, Copy, Download, FileText, LockKeyhole, Printer, RotateCcw, ShieldCheck } from 'lucide-react'
import { buildAnalysis, mergeAiRetry } from '@/lib/analysis'
import { briefFields, projectTypes } from '@/lib/packs'
import type { AnalysisState, Point, ProjectType } from '@/lib/types'
import { BriefPanel, fieldLabels, OriginalText, ReviewPanel } from './review-panels'
import { buildClientReply, Outputs } from './outputs'

const samples: Record<string, string> = { website: 'Build a modern website quickly.', app: 'I need a simple mobile app for my customers, with something like a booking feature.', logo: 'Can you make a professional logo for my new coffee shop soon?', video: 'Edit a nice video from my footage and make it attractive.' }
const storageKey = 'briefready-draft-v1'
const escapeMarkdown = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/([\\`*_{}\[\]()#+.!|~-])/g, '\\$1')

export function Workspace() {
  const [input, setInput] = useState('')
  const [analysis, setAnalysis] = useState<AnalysisState | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [tab, setTab] = useState<'request' | 'review' | 'brief'>('request')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [ready, setReady] = useState(false)
  useEffect(() => { try { const saved = localStorage.getItem(storageKey); if (saved) { const draft = JSON.parse(saved); if (typeof draft.input === 'string') setInput(draft.input.slice(0, 3000)); if (draft.analysis?.originalText && Array.isArray(draft.analysis.points)) setAnalysis(draft.analysis) } } catch {} setReady(true) }, [])
  useEffect(() => { if (ready) { try { if (input || analysis) localStorage.setItem(storageKey, JSON.stringify({ input, analysis })); else localStorage.removeItem(storageKey) } catch { setNotice('Browser storage is unavailable; this draft will not persist.') } } }, [input, analysis, ready])
  useEffect(() => { if (selected) document.getElementById('active-evidence')?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, [selected, tab])
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(''), 3500); return () => window.clearTimeout(timer) }, [notice])
  const selectedPoint = analysis?.points.find(p => p.id === selected)
  async function analyse() {
    if (!input.trim()) { setError('Add a client request to get started.'); return }
    setLoading(true); setError(''); setNotice(''); setSelected(null)
    try { const response = await fetch('/api/analyse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: input }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Analysis failed. Please try again.'); setAnalysis(data); setTab('review') } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.') } finally { setLoading(false) }
  }
  async function retryAI() {
    if (!analysis || loading) return
    const originalText = analysis.originalText
    setLoading(true); setError('')
    try {
      const response = await fetch('/api/analyse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: originalText, aiOnly: true }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'AI retry failed. Please try again.')
      setAnalysis(current => current && current.originalText === originalText ? { ...mergeAiRetry(current, data.aiPoints, data.aiUnavailable), aiIssue: data.aiIssue } : current)
      setNotice(data.aiUnavailable ? data.aiIssue === 'billing' ? 'Vercel AI Gateway needs a payment method before AI can run.' : 'AI is still unavailable. Your draft is unchanged.' : 'AI review updated. Your edits are preserved.')
    } catch (e) { setNotice(e instanceof Error ? e.message : 'AI retry failed. Please try again.') } finally { setLoading(false) }
  }
  function selectPoint(point: Point) { if (!point.quote) return; if (selected === point.id) { setSelected(null); return } setSelected(point.id); if (window.matchMedia('(max-width: 900px)').matches) setTab('request') }
  function changeType(type: ProjectType) { if (!analysis) return; const next = buildAnalysis(analysis.originalText, analysis.points.filter(p => p.source === 'ai'), type, analysis.aiUnavailable); const preserved = next.questions.map(question => analysis.questions.find(previous => previous.id === question.id) ?? question); const custom = analysis.questions.filter(question => !question.id.startsWith('question-')); setAnalysis({ ...next, brief: { ...next.brief, ...analysis.brief }, checklist: analysis.checklist, replies: analysis.replies, questions: [...preserved, ...custom], aiIssue: analysis.aiIssue, quoteVerification: analysis.quoteVerification }); setSelected(null) }
  function briefText() { return analysis ? ['# Project brief — Draft', ...briefFields[analysis.projectType].map(field => `**${fieldLabels[field]}:** ${escapeMarkdown(analysis.brief[field] ?? 'To be confirmed')}`)].join('\n\n') : '' }
  async function copy(value: string, label: string) { try { await navigator.clipboard.writeText(value); setNotice(`${label} copied to clipboard.`) } catch { setNotice('Could not copy. Please check your browser clipboard permissions.') } }
  function download() { if (!analysis) return; const reply = analysis.replies[0] ?? buildClientReply(analysis.questions); const content = `${briefText()}\n\n## Deliverables checklist — Draft\n\n${analysis.checklist.map(x => `- [${x.checked ? 'x' : ' '}] ${escapeMarkdown(x.text)}`).join('\n')}\n\n## Questions for the client — Draft\n\n${analysis.questions.map((q, i) => `${i + 1}. ${escapeMarkdown(q.text)}`).join('\n')}\n\n## Client reply — Draft\n\n${escapeMarkdown(reply)}\n`; const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = 'briefready-draft.md'; link.click(); URL.revokeObjectURL(url) }
  function clear() { setInput(''); setAnalysis(null); setSelected(null); setError(''); setNotice('Draft cleared from this browser.'); setTab('request'); try { localStorage.removeItem(storageKey) } catch {} }
  return <><header className="site-header"><div className="brand"><span className="brand-mark"><ClipboardList size={19}/></span><span>BriefReady<span className="brand-dot">.</span></span></div><div className="header-right"><span className="privacy-badge"><LockKeyhole size={13}/> Draft only <span className="badge-detail">– nothing is sent to your client</span></span><button className="clear-button" onClick={clear}><RotateCcw size={14}/> Clear all</button></div></header>
    <main className="app-main"><div className="intro"><div><div className="intro-kicker"><span className="kicker-line"/> FOR FREELANCERS, BY DESIGN</div><h1>Less guessing. <span>Better briefs.</span></h1><p>Turn a vague project request into a clear brief. <strong>Quote-backed. Nothing invented.</strong></p></div><div className="intro-side"><ShieldCheck size={19}/><span>A little clarity goes<br/><strong>a long way.</strong></span></div></div>
      <div className="mobile-tabs" role="tablist" aria-label="Workspace sections">{(['request', 'review', 'brief'] as const).map((name, i) => <button key={name} role="tab" aria-selected={tab === name} onClick={() => setTab(name)}>{['01 Request', '02 Review', '03 Brief'][i]}</button>)}</div>
      <div className="workspace-grid"><div className={`workspace-column ${tab === 'request' ? 'mobile-active' : ''}`}><section className="panel request-panel" aria-labelledby="request-heading"><div className="panel-head"><div><div className="eyebrow"><span className="step-number">01</span> THE REQUEST</div><h2 id="request-heading">Start with their words</h2><p>Paste what your client sent you.</p></div><span className="head-icon"><FileText size={19}/></span></div><div className="request-form"><div className="label-row"><label htmlFor="client-request">CLIENT REQUEST</label><span>{input.length.toLocaleString()} / 3,000</span></div><textarea id="client-request" maxLength={3000} value={input} onChange={e => setInput(e.target.value)} placeholder={'“I need a website for my business. Something modern and easy to use...”'} /><div className="sample-row"><span>Need a starting point?</span><label className="sample-select">Load sample <ChevronDown size={14}/><select aria-label="Load sample request" defaultValue="" onChange={e => { if (e.target.value) { setInput(samples[e.target.value]); setError('') } e.currentTarget.value = '' }}><option value="" disabled>Load sample</option><option value="website">Website request</option><option value="app">Mobile app request</option><option value="logo">Logo request</option><option value="video">Video request</option></select></label></div><button className="primary-button" onClick={analyse} disabled={loading}>{loading ? 'Analysing request…' : 'Analyse request'} <ArrowRight size={17}/></button><p className="privacy-note"><LockKeyhole size={14}/> Don&apos;t paste passwords or sensitive personal data.</p><p className="privacy-explainer">Analysis sends text to the server and, when available, an AI model. Drafts are saved only in this browser.</p>{error && <p className="error-message" role="alert">{error}</p>}</div>{analysis && <div className="source-section"><div className="source-head"><div><div className="eyebrow">THE SOURCE</div><h3>Original request</h3></div><span>READ ONLY</span></div><p>Choose a quote in the review to see it here.</p><OriginalText text={analysis.originalText} quote={selectedPoint?.quote ?? null}/></div>}</section></div>
      <div className={`workspace-column ${tab === 'review' ? 'mobile-active' : ''}`}><ReviewPanel analysis={analysis} selected={selected} onSelect={selectPoint} onRetry={retryAI} retrying={loading}/>{analysis && <div className="type-selector"><label htmlFor="project-type">Decision pack <span>Current: {analysis.projectType}</span></label><select id="project-type" value={analysis.projectType} onChange={e => changeType(e.target.value as ProjectType)}>{projectTypes.map(type => <option key={type} value={type}>{type === 'logo/design' ? 'Logo / design' : type.charAt(0).toUpperCase() + type.slice(1)}</option>)}</select><p>Change the type to ask more relevant questions. This doesn&apos;t change the source.</p></div>}</div>
      <div className={`workspace-column ${tab === 'brief' ? 'mobile-active' : ''}`}><BriefPanel analysis={analysis} updateBrief={(field, value) => analysis && setAnalysis({ ...analysis, brief: { ...analysis.brief, [field]: value } })}/></div></div>
      {analysis && <div className={`brief-outputs ${tab === 'brief' ? 'mobile-active' : ''}`}><div className="section-heading"><div><div className="eyebrow">THE NEXT STEP</div><h2>Make the draft your own.</h2><p>A little more clarity now makes everything easier later.</p></div><span>EDITABLE WORKSPACE</span></div><Outputs analysis={analysis} update={setAnalysis} copy={copy}/><div className="export-bar"><div><strong>Ready when you are.</strong><span>Review and edit your draft before sharing.</span></div><div className="export-buttons"><button onClick={() => copy(briefText(), 'Brief')}><Copy size={15}/> Copy brief</button><button onClick={download}><Download size={15}/> Download Markdown</button><button onClick={() => window.print()}><Printer size={15}/> Print view</button></div></div></div>}
      {notice && <div className="toast" role="status"><Check size={16}/> {notice}</div>}
    </main><footer className="site-footer"><span><strong>BriefReady.</strong> Make the next conversation a better one.</span><span>Made for the work before the work.</span></footer></>
}
