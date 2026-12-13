import type { Curriculum, Item, Lecture, Level, Status } from './types'

export const LEVELS: Record<Level, { label: string; mean: string; needs: string }>
export const STATUSES: Record<Status, { label: string; who: string }>
export const MANUAL_CHECKS: { id: string; label: string }[]
export interface Check { id: string; level: 'owner' | 'review'; label: string; ok: boolean; hint: string }
export function lectureChecks(lecture: Lecture, items?: Record<string, Item>): Check[]
export function blockers(lecture: Lecture, items: Record<string, Item>, status: Status): Check[]
export function itemBlockers(item: Item, status: Status): string[]
export const ALLOWED_COLUMNS: Record<string, string>
export function parseSheetRow(text: string): { item: Item; taken: string[]; ignored: string[] }
export function skeleton(curriculum: Curriculum, id: string): Lecture
export const INTERVIEW: string[]
