'use client'
import { ArrowDown, ArrowUp, CheckSquare, Copy, MessageSquareText, Plus, Trash2 } from 'lucide-react'
import type { AnalysisState, Question } from '@/lib/types'

export function buildClientReply(questions: Question[]) {
  const clientQuestions = questions.map(question => question.text.trim()).filter(Boolean)
  return [
    'Hi, thanks for sharing your project request.',
    '',
    'To make sure I understand what you need, could you help me clarify:',
    ...(clientQuestions.length ? clientQuestions.map((question, index) => `${index + 1}. ${question}`) : ['What would you like to make sure we cover before getting started?']),
    '',
    'Once I have a little more detail, I can put together a clear brief and next steps.',
    '',
    'Best,',
  ].join('\n')
}

export function Outputs({ analysis, update, copy }: { analysis: AnalysisState; update: (next: AnalysisState) => void; copy: (value: string, label: string) => void }) {
  const checklist = analysis.checklist
  const questions = analysis.questions
  const reply = analysis.replies[0] ?? buildClientReply(questions)
  function move(index: number, direction: number) { const next = [...questions]; const target = index + direction; if (target < 0 || target >= next.length) return; [next[index], next[target]] = [next[target], next[index]]; update({ ...analysis, questions: next }) }
  return <div className="outputs-grid"><section className="panel output-panel" aria-labelledby="checklist-heading"><div className="output-head"><div><div className="eyebrow">READY TO SHAPE</div><h2 id="checklist-heading">Deliverables checklist <span className="draft-inline">Draft</span></h2><p>Only explicitly stated deliverables appear here. Add your own as you agree on scope.</p></div><CheckSquare size={20}/></div>
    <div className="edit-list">{checklist.length === 0 && <p className="list-empty">No explicit deliverables identified yet.</p>}{checklist.map((item, index) => <div className="edit-row" key={item.id}><input type="checkbox" checked={item.checked} aria-label={`Mark deliverable ${index + 1} complete`} onChange={e => update({ ...analysis, checklist: checklist.map(x => x.id === item.id ? { ...x, checked: e.target.checked } : x) })}/><input aria-label={`Deliverable ${index + 1}`} value={item.text} onChange={e => update({ ...analysis, checklist: checklist.map(x => x.id === item.id ? { ...x, text: e.target.value } : x) })}/><button className="icon-button" aria-label={`Remove deliverable ${index + 1}`} onClick={() => update({ ...analysis, checklist: checklist.filter(x => x.id !== item.id) })}><Trash2 size={16}/></button></div>)}</div>
    <div className="output-actions"><button className="text-button" onClick={() => update({ ...analysis, checklist: [...checklist, { id: crypto.randomUUID(), text: '', checked: false }] })}><Plus size={15}/> Add item</button><button className="text-button" onClick={() => copy(checklist.map(x => `- [${x.checked ? 'x' : ' '}] ${x.text}`).join('\n'), 'Checklist')}><Copy size={15}/> Copy checklist</button></div>
  </section><section className="panel output-panel" aria-labelledby="questions-heading"><div className="output-head"><div><div className="eyebrow">KEEP THE CONVERSATION GOING</div><h2 id="questions-heading">Questions for the client <span className="draft-inline">Draft</span></h2><p>Start with the essentials. Edit or reorder before sharing.</p></div><MessageIcon/></div><div className="edit-list">{questions.map((question, index) => <div className="edit-row" key={question.id}><span className="question-number">{index + 1}.</span><div className="question-grow" data-replicated-value={question.text}><textarea rows={1} aria-label={`Question ${index + 1}`} value={question.text} onChange={e => update({ ...analysis, questions: questions.map(x => x.id === question.id ? { ...x, text: e.target.value } : x) })}/></div><button className="icon-button" disabled={index === 0} aria-label={`Move question ${index + 1} up`} onClick={() => move(index, -1)}><ArrowUp size={15}/></button><button className="icon-button" disabled={index === questions.length - 1} aria-label={`Move question ${index + 1} down`} onClick={() => move(index, 1)}><ArrowDown size={15}/></button><button className="icon-button" aria-label={`Remove question ${index + 1}`} onClick={() => update({ ...analysis, questions: questions.filter(x => x.id !== question.id) })}><Trash2 size={15}/></button></div>)}</div><div className="output-actions"><button className="text-button" onClick={() => update({ ...analysis, questions: [...questions, { id: crypto.randomUUID(), text: '', priority: 99 }] })}><Plus size={15}/> Add question</button><button className="text-button" onClick={() => copy(questions.map((q, i) => `${i + 1}. ${q.text}`).join('\n'), 'Questions')}><Copy size={15}/> Copy questions</button></div></section>
  <section className="panel output-panel reply-composer" aria-labelledby="client-reply-heading"><div className="output-head"><div><div className="eyebrow">READY TO PERSONALIZE</div><h2 id="client-reply-heading">Client reply <span className="draft-inline">Draft</span></h2><p>A starting point built from your clarification questions. Edit it before sharing.</p></div><MessageSquareText size={20}/></div><label className="reply-label" htmlFor="client-reply">MESSAGE</label><textarea id="client-reply" className="reply-textarea" value={reply} onChange={event => update({ ...analysis, replies: [event.target.value, ...analysis.replies.slice(1)] })} /><div className="output-actions"><span className="reply-private-note">Saved with this browser draft. Nothing is sent.</span><button className="text-button" onClick={() => copy(reply, 'Client reply')}><Copy size={15}/> Copy reply</button></div></section>
  </div>
}
function MessageIcon() { return <span className="question-mark-icon">?</span> }
