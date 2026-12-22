#[test]
fn complete_marks_the_stored_task_done() {
    let mut tasks = vec![Task { id: 1, title: "Ship release".into(), done: false }];
    let mut history = Vec::new();

    let line = complete(&mut tasks, &mut history, 1);

    assert_eq!(line.as_deref(), Some("[audit] done: Ship release"));
    assert_eq!(history, ["Ship release"]);
    // The assertion the AI's tests never made: read the list back.
    assert!(tasks[0].done, "the task stored in the list must be marked done");
}
