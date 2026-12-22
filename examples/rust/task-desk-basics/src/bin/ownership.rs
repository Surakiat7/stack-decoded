// Rust 05 · Ownership. Run with: cargo run --bin ownership
fn main() {
    // #region move
    let title = String::from("Review checkout");
    let task_title = title;
    println!("{task_title}");
    // println!("{title}");
    // #endregion

    // #region borrow
    let title = String::from("Review checkout");
    let task_title = &title;
    println!("{task_title}");
    println!("{title}");
    // #endregion

    // #region clone
    let title = String::from("Review checkout");
    let task_title = title.clone();
    println!("{task_title}");
    println!("{title}");
    // #endregion
}
