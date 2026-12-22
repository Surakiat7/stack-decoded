-- #region safe
UPDATE tasks
SET assignee_id = $3
WHERE id = $1
  AND project_id = $2
  AND assignee_id IS NULL
RETURNING id, assignee_id;
-- #endregion
