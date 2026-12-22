-- #region for-update
BEGIN;
SELECT assignee_id FROM tasks
WHERE id = $1 AND project_id = $2
FOR UPDATE;
-- the app checks assignee_id IS NULL while holding the row lock
UPDATE tasks SET assignee_id = $3
WHERE id = $1 AND project_id = $2;
COMMIT;
-- #endregion
