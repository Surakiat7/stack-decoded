#[derive(Clone, Debug)]
pub struct Task {
    pub id: u32,
    pub title: String,
    pub done: bool,
}

pub fn audit_line(title: String) -> String {
    format!("[audit] done: {title}")
}

/// Marks a task done, records its title in `history`, returns an audit line.
pub fn complete(tasks: &mut Vec<Task>, history: &mut Vec<String>, id: u32) -> Option<String> {
    let task = tasks.iter().find(|t| t.id == id)?;
    task.done = true;
    history.push(task.title);
    Some(audit_line(task.title))
}
