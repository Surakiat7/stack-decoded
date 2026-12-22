// Expected: error[E0502]: cannot borrow `titles` as mutable because it is also borrowed as immutable
fn main() {
    let mut titles = vec![String::from("Review checkout")];
    let first = &titles[0];
    titles.push(String::from("Ship release"));
    println!("{first}");
}
