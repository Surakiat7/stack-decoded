-- #region old
-- $1 = task_id, $2 = project_id
SELECT assignee_id FROM tasks
WHERE id = $1 AND project_id = $2;

-- the app continues only if assignee_id IS NULL
-- $3 = actor_id from an authenticated, authorized user
UPDATE tasks SET assignee_id = $3
WHERE id = $1 AND project_id = $2
RETURNING id, assignee_id;
-- #endregion
