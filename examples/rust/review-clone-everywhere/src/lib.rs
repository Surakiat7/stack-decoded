//! Review case `rust-clone-everywhere`.
//! `ai_patch` is the change under review, copied verbatim; `reviewed` is the fix.

#[derive(Clone, Debug)]
pub struct Task {
    pub id: u32,
    pub title: String,
    pub done: bool,
}

pub mod ai_patch {
    use super::Task;

    pub fn audit_line(title: String) -> String {
        format!("[audit] done: {title}")
    }

    pub fn complete(tasks: &mut Vec<Task>, history: &mut Vec<String>, id: u32) -> Option<String> {
        let mut task = tasks.iter().find(|t| t.id == id)?.clone();
        task.done = true;
        history.push(task.title.clone());
        Some(audit_line(task.title.clone()))
    }
}

pub mod reviewed {
    use super::Task;

    // #region fixed
    pub fn audit_line(title: &str) -> String {
        format!("[audit] done: {title}")
    }

    pub fn complete(tasks: &mut [Task], history: &mut Vec<String>, id: u32) -> Option<String> {
        let task = tasks.iter_mut().find(|t| t.id == id)?;
        task.done = true;
        // history outlives the task list, so it needs its own copy: this clone is intended.
        history.push(task.title.clone());
        Some(audit_line(&task.title))
    }
    // #endregion
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fixture() -> Vec<Task> {
        vec![Task { id: 1, title: "Ship release".into(), done: false }]
    }

    #[test]
    fn ai_patch_returns_the_right_line_but_never_marks_the_task() {
        let mut tasks = fixture();
        let mut history = Vec::new();
        let line = ai_patch::complete(&mut tasks, &mut history, 1);
        assert_eq!(line.as_deref(), Some("[audit] done: Ship release"));
        assert_eq!(history, ["Ship release"]);
        // The bug: only the clone was marked done.
        assert!(!tasks[0].done);
    }

    #[test]
    fn reviewed_marks_the_stored_task_done() {
        let mut tasks = fixture();
        let mut history = Vec::new();
        let line = reviewed::complete(&mut tasks, &mut history, 1);
        assert_eq!(line.as_deref(), Some("[audit] done: Ship release"));
        assert_eq!(history, ["Ship release"]);
        assert!(tasks[0].done);
    }

    #[test]
    fn unknown_id_changes_nothing() {
        let mut tasks = fixture();
        let mut history = Vec::new();
        assert!(reviewed::complete(&mut tasks, &mut history, 99).is_none());
        assert!(history.is_empty());
        assert!(!tasks[0].done);
    }
}
