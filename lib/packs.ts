import type { Field, ProjectType } from './types'

export type Decision = { id: Field; label: string; question: string; priority: number; keywords: string[] }
const deadline: Decision = { id: 'deadline', label: 'Deadline', question: 'When does this need to be finished?', priority: 1, keywords: ['deadline', 'by', 'due'] }
const style: Decision = { id: 'style', label: 'Visual direction', question: 'What style or references should guide the work?', priority: 5, keywords: ['style', 'brand', 'look'] }
const content: Decision = { id: 'content', label: 'Content ownership', question: 'Who will provide the content and assets?', priority: 4, keywords: ['content', 'copy', 'images'] }
const done: Decision = { id: 'doneWhen', label: 'Definition of done', question: 'What needs to be true for this project to be complete?', priority: 6, keywords: ['complete', 'done', 'approval'] }
const revisions: Decision = { id: 'revisions', label: 'Revision rounds', question: 'How many revision rounds are included?', priority: 8, keywords: ['revisions', 'rounds'] }
const features: Decision = { id: 'features', label: 'Features', question: 'What must the project include or do?', priority: 3, keywords: ['features', 'functionality'] }
const pages: Decision = { id: 'pages', label: 'Pages', question: 'How many pages are needed, and what are they?', priority: 2, keywords: ['page', 'pages'] }
const platform: Decision = { id: 'platform', label: 'Platform', question: 'Which platforms or devices should this support?', priority: 2, keywords: ['ios', 'android', 'platform'] }
const format: Decision = { id: 'format', label: 'Final format', question: 'Which final formats and sizes do you need?', priority: 3, keywords: ['format', 'size', 'files'] }
const audience: Decision = { id: 'audience', label: 'Audience', question: 'Who is this for?', priority: 3, keywords: ['audience', 'customers'] }
const length: Decision = { id: 'length', label: 'Length and scope', question: 'How long should the final work be?', priority: 2, keywords: ['length', 'minutes', 'words'] }

export const packs: Record<ProjectType, Decision[]> = {
  website: [deadline, pages, features, content, style, done, { id: 'hosting', label: 'Hosting and domain', question: 'Who will provide the hosting and domain?', priority: 7, keywords: ['hosting', 'domain'] }, revisions],
  'mobile app': [deadline, platform, features, content, style, done, revisions],
  'logo/design': [deadline, format, audience, content, style, done, revisions],
  video: [deadline, length, format, content, style, done, revisions],
  'content writing': [deadline, length, audience, content, style, done, revisions],
  other: [deadline, features, content, style, done, revisions],
}
export const briefFields: Record<ProjectType, Field[]> = {
  website: ['pages', 'features', 'style', 'content', 'deadline', 'doneWhen'],
  'mobile app': ['platform', 'features', 'style', 'content', 'deadline', 'revisions', 'doneWhen'],
  'logo/design': ['format', 'audience', 'style', 'content', 'deadline', 'revisions', 'doneWhen'],
  video: ['length', 'format', 'style', 'content', 'deadline', 'revisions', 'doneWhen'],
  'content writing': ['length', 'audience', 'style', 'content', 'deadline', 'revisions', 'doneWhen'],
  other: ['features', 'style', 'content', 'deadline', 'revisions', 'doneWhen'],
}
export const projectTypes: ProjectType[] = ['website', 'mobile app', 'logo/design', 'video', 'content writing', 'other']
