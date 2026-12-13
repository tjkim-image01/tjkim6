import type { Lecture } from './types'

export function splitParas(s?: string): string[]
export function lectureLines(l: Lecture): { n: number; key: string; where: string; text: string }[]
