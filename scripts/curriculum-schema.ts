import { z } from 'zod'

const planned = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  number: z.number().int().min(1),
  level: z.union([z.literal(101), z.literal(201), z.literal(301)]),
  th: z.string().min(1),
  en: z.string().min(1),
})

/** The full planned syllabus. Only lessons with a folder under content/ are published. */
export const curriculumSchema = z.object({
  rust: z.array(planned).length(20),
  nestjs: z.array(planned).length(12),
  go: z.array(planned).length(12),
  csharp: z.array(planned).length(12),
  fastapi: z.array(planned).length(12),
  postgresql: z.array(planned).length(12),
})
export type Curriculum = z.infer<typeof curriculumSchema>
