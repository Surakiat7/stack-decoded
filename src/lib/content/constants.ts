// Dependency-free so the browser bundle can use them without pulling in Zod.
export const LANGS = ['th', 'en'] as const
export type Lang = (typeof LANGS)[number]

export const TRACKS = ['rust', 'nestjs', 'go', 'csharp', 'fastapi', 'postgresql'] as const
export type Track = (typeof TRACKS)[number]
