import type { Pool } from 'pg'

export class ConflictError extends Error {}
export class NotFoundError extends Error {}

export async function claimTask(db: Pool, projectId: number, taskId: number, actorId: number) {
  const { rows } = await db.query(
    'SELECT assignee_id FROM tasks WHERE id = $1 AND project_id = $2',
    [taskId, projectId],
  )
  if (rows.length === 0) throw new NotFoundError()
  if (rows[0].assignee_id !== null) throw new ConflictError()

  const updated = await db.query(
    'UPDATE tasks SET assignee_id = $3 WHERE id = $1 AND project_id = $2 RETURNING id, assignee_id',
    [taskId, projectId, actorId],
  )
  return updated.rows[0]
}
