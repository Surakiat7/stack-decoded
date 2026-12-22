// Expected: error[E0382]: borrow of moved value: `title`
fn save(title: String) -> usize {
    title.len()
}

fn main() {
    let title = String::from("Review checkout");
    let bytes = save(title);
    println!("{bytes} bytes");
    println!("saved {title}");
}
