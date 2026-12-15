export type ProjectType = 'website' | 'mobile app' | 'logo/design' | 'video' | 'content writing' | 'other'
export type Field = 'projectType' | 'pages' | 'features' | 'style' | 'content' | 'deadline' | 'doneWhen' | 'hosting' | 'revisions' | 'deliverables' | 'budget' | 'constraints' | 'responsibilities' | 'platform' | 'format' | 'audience' | 'length'
export type Point = { id: string; label: 'confirmed' | 'unclear' | 'missing'; field: Field; quote?: string; reason?: string; question?: string; source: 'rules' | 'ai' | 'reply' }
export type Brief = Record<'projectType' | 'pages' | 'features' | 'style' | 'content' | 'deadline' | 'doneWhen', string> & Partial<Record<Field, string>>
export type ChecklistItem = { id: string; text: string; checked: boolean }
export type Question = { id: string; text: string; priority: number }
export type AnalysisState = { originalText: string; replies: string[]; points: Point[]; brief: Brief; checklist: ChecklistItem[]; questions: Question[]; projectType: ProjectType; aiUnavailable: boolean; aiIssue?: 'billing' | 'unavailable'; quoteVerification?: { verified: number; total: number } }
