-- Task Desk: the minimum schema for the claim exercise.
-- Run only against a throwaway database (see README).
CREATE TABLE IF NOT EXISTS tasks (
    id          integer PRIMARY KEY,
    project_id  integer NOT NULL,
    title       text    NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 80),
    assignee_id integer NULL
);
