//! Task Desk building blocks used by Rust 05 (ownership) and 06 (borrowing).

#[derive(Debug, PartialEq)]
pub struct Task {
    pub id: u32,
    pub title: String,
    pub done: bool,
}

// #region take
/// Takes ownership of `title`: the task now owns the text.
pub fn create_task(id: u32, title: String) -> Task {
    Task { id, title, done: false }
}
// #endregion

// #region read
/// Only reads the title, so it borrows a `&str`.
/// Counts Unicode scalar values, not bytes: "งาน" is 3 chars but 9 bytes.
pub fn title_chars(title: &str) -> usize {
    title.chars().count()
}
// #endregion

// #region rename
/// Needs to change the task, so it takes a mutable borrow.
pub fn rename(task: &mut Task, new_title: &str) {
    task.title.clear();
    task.title.push_str(new_title.trim());
}
// #endregion

// #region find
/// Returns a borrow into `tasks`; the slice must outlive the result.
pub fn find_by_id(tasks: &[Task], id: u32) -> Option<&Task> {
    tasks.iter().find(|t| t.id == id)
}
// #endregion

// #region summary-bad
/// Works, but copies every title just to read them.
pub fn summary_cloning(tasks: &[Task]) -> String {
    let titles: Vec<String> = tasks.iter().map(|t| t.title.clone()).collect();
    titles.join(", ")
}
// #endregion

// #region summary-good
/// Same output; borrows each title instead of copying it.
pub fn summary(tasks: &[Task]) -> String {
    let titles: Vec<&str> = tasks.iter().map(|t| t.title.as_str()).collect();
    titles.join(", ")
}
// #endregion

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn create_task_takes_the_title() {
        let title = String::from("Review checkout");
        let task = create_task(1, title);
        // `title` was moved; we can only reach the text through `task` now.
        assert_eq!(task.title, "Review checkout");
        assert!(!task.done);
    }

    #[test]
    fn counts_chars_not_bytes() {
        assert_eq!(title_chars("งาน"), 3);
        assert_eq!("งาน".len(), 9);
        // Tone mark + vowel are separate scalar values: ท ี ่ = 3 chars, 1 visible cluster.
        assert_eq!(title_chars("ที่"), 3);
        assert_eq!(title_chars("Fix 🐛"), 5);
        assert_eq!("Fix 🐛".len(), 8);
    }

    #[test]
    fn rename_changes_in_place() {
        let mut task = create_task(7, String::from("draft"));
        rename(&mut task, "  Ship release  ");
        assert_eq!(task.title, "Ship release");
    }

    #[test]
    fn find_returns_none_instead_of_panicking() {
        let tasks = vec![create_task(1, "a".into()), create_task(2, "b".into())];
        assert_eq!(find_by_id(&tasks, 2).map(|t| t.title.as_str()), Some("b"));
        assert!(find_by_id(&tasks, 99).is_none());
    }

    #[test]
    fn summaries_match() {
        let tasks = vec![create_task(1, "Review checkout".into()), create_task(2, "Ship release".into())];
        assert_eq!(summary(&tasks), summary_cloning(&tasks));
        assert_eq!(summary(&tasks), "Review checkout, Ship release");
    }
}
