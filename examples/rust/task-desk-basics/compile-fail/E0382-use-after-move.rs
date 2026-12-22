// Expected: error[E0382]: borrow of moved value: `title`
fn main() {
    let title = String::from("Review checkout");
    let task_title = title;
    println!("{task_title}");
    println!("{title}");
}
