import type { ChapterChallenge } from '../types';

/**
 * 21 thử thách code chạy bằng rustc thật trên Rust Playground (chỉ dùng std).
 * Mỗi bài tập trung vào 1 trong 3 kỹ năng: sửa lỗi compiler, nắm bản chất, hoặc review code AI.
 */
export const CHAPTER_CHALLENGES: ChapterChallenge[] = [
  {
    id: 'ch01-macro-hello',
    chapterId: 1,
    kind: 'fix_compiler',
    title: 'Sửa lỗi macro đầu tiên (E0423)',
    prompt: 'Hàm `greeting` dùng sai cú pháp macro `format` và `println`. Sửa lại để trả về chuỗi `"Hello, Rust!"` và biên dịch sạch.',
    aiReviewFocus: 'Luôn phân biệt macro (có `!`, mở rộng lúc biên dịch) với hàm thường. Khi AI viết `vec(...)` hay `println(...)`, bạn phải nhận ra ngay.',
    starterCode: `fn greeting(name: &str) -> String {
    let msg = format("Hello, {}!", name);
    println("{}", msg);
    msg
}`,
    testHarness: `
fn main() {
    assert_eq!(greeting("Rust"), "Hello, Rust!");
    assert_eq!(greeting("7-Day Sprint"), "Hello, 7-Day Sprint!");
    println!("PASS: Ch1");
}`,
    hint: 'Thêm dấu `!` sau `format` và `println`: `format!(...)` và `println!(...)`.',
  },
  {
    id: 'ch02-safe-guess',
    chapterId: 2,
    kind: 'ai_review',
    title: 'AI dùng unwrap() gây panic khi nhập chữ',
    prompt: 'AI viết hàm `parse_guess` nhưng sẽ crash nếu người dùng nhập `"abc"` hoặc số ngoài khoảng `1..=100`. Sửa lại để trả `Err` an toàn thay vì panic.',
    aiReviewFocus: 'AI rất hay sinh `.unwrap()` ở biên I/O (stdin, CLI args, HTTP). Code chạy được ở happy-path nhưng sẽ crash ngay ngoài thực tế.',
    starterCode: `fn parse_guess(input: &str) -> Result<u32, &'static str> {
    let n: u32 = input.trim().parse().unwrap();
    Ok(n)
}`,
    testHarness: `
fn main() {
    assert_eq!(parse_guess(" 42\\r\\n"), Ok(42));
    assert_eq!(parse_guess("1"), Ok(1));
    assert_eq!(parse_guess("100"), Ok(100));
    assert!(parse_guess("abc").is_err(), "Chữ không hợp lệ phải trả Err");
    assert!(parse_guess("0").is_err(), "0 ngoài khoảng 1..=100 phải trả Err");
    assert!(parse_guess("101").is_err(), "101 ngoài khoảng 1..=100 phải trả Err");
    println!("PASS: Ch2");
}`,
    hint: 'Dùng `let n: u32 = input.trim().parse().map_err(|_| "not a number")?;` rồi kiểm tra `if !(1..=100).contains(&n) { return Err("out of range"); }`.',
  },
  {
    id: 'ch03-expressions-mut',
    chapterId: 3,
    kind: 'fix_compiler',
    title: 'Bẫy dấu chấm phẩy & biến bất biến (E0384 / E0308)',
    prompt: 'Sửa hàm `sum_even_up_to(n)` để tính tổng các số chẵn từ `0` đến `n` (bao gồm `n`). Hiện code có 3 lỗi cơ bản về `mut`, `if` và expression.',
    aiReviewFocus: 'Trong Rust, biểu thức cuối hàm KHÔNG có `;` mới là giá trị trả về, và `if` chỉ nhận `bool` thuần (không ép kiểu số sang bool).',
    starterCode: `fn sum_even_up_to(n: u32) -> u32 {
    let total = 0;
    for i in 0..=n {
        if i % 2 == 0 {
            total += i;
        }
    }
    total;
}`,
    testHarness: `
fn main() {
    assert_eq!(sum_even_up_to(0), 0);
    assert_eq!(sum_even_up_to(6), 12);
    assert_eq!(sum_even_up_to(7), 12);
    println!("PASS: Ch3");
}`,
    hint: 'Đổi `let total = 0;` thành `let mut total = 0;` và bỏ dấu `;` ở dòng `total`.',
  },
  {
    id: 'ch04-ownership-borrow',
    chapterId: 4,
    kind: 'fix_compiler',
    title: 'Sửa lỗi Use-after-move & Slice (E0382)',
    prompt: 'Hàm `analyze` đang làm move `String` nên không dùng tiếp được ở dòng sau. Hãy đổi `first_word` nhận `&str` và sửa `analyze` để KHÔNG cần `.clone()`.',
    aiReviewFocus: 'Khi gặp lỗi borrow checker, phản xạ tệ nhất của AI là nhét `.clone()` khắp nơi. Hãy kiểm tra xem hàm chỉ đọc có nên nhận `&str` / `&[T]` không.',
    starterCode: `fn first_word(s: String) -> String {
    match s.find(' ') {
        Some(idx) => s[..idx].to_string(),
        None => s,
    }
}

fn analyze(text: String) -> (String, usize) {
    let first = first_word(text);
    let len = text.len();
    (first, len)
}`,
    testHarness: `
fn main() {
    let (w, len) = analyze(String::from("rust ownership"));
    assert_eq!(w, "rust");
    assert_eq!(len, 14);
    assert_eq!(analyze(String::from("single")), (String::from("single"), 6));
    println!("PASS: Ch4");
}`,
    hint: 'Đổi chữ ký `fn first_word(s: &str) -> &str` (trả về `&s[..idx]` hoặc `s`), rồi trong `analyze` gọi `let first = first_word(&text).to_string();`.',
  },
  {
    id: 'ch05-struct-methods',
    chapterId: 5,
    kind: 'essence',
    title: 'Thiết kế Struct với &self và &mut self',
    prompt: 'Hoàn thiện struct `Rect` với `new`, `area(&self) -> u32`, `scale(&mut self, factor: u32)` và `can_hold(&self, other: &Rect) -> bool`.',
    aiReviewFocus: 'Kiểm tra chữ ký method AI viết: chỉ đọc dùng `&self`, thay đổi trạng thái dùng `&mut self`, chỉ dùng `self` khi muốn tiêu thụ hẳn instance.',
    starterCode: `#[derive(Debug, PartialEq)]
struct Rect {
    width: u32,
    height: u32,
}

impl Rect {
    fn new(width: u32, height: u32) -> Self {
        Self { width, height }
    }

    fn area(&self) -> u32 {
        todo!()
    }

    fn scale(&mut self, factor: u32) {
        todo!()
    }

    fn can_hold(&self, other: &Rect) -> bool {
        todo!()
    }
}`,
    testHarness: `
fn main() {
    let mut r = Rect::new(3, 4);
    assert_eq!(r.area(), 12);
    r.scale(2);
    assert_eq!(r, Rect::new(6, 8));
    assert!(r.can_hold(&Rect::new(5, 7)));
    assert!(!r.can_hold(&Rect::new(6, 9)));
    println!("PASS: Ch5");
}`,
    hint: '`area` trả `self.width * self.height`; `scale` nhân cả hai cạnh với `factor`; `can_hold` trả `self.width > other.width && self.height > other.height`.',
  },
  {
    id: 'ch06-enum-exhaustive',
    chapterId: 6,
    kind: 'ai_review',
    title: 'AI dùng `_ =>` che mất nhánh Enum mới',
    prompt: 'Enum `Action` vừa thêm variant `Reset`, nhưng code AI dùng `_ => balance` nên `Reset` không đưa số dư về `0`, còn `Withdraw` cũng không chặn rút âm. Sửa hàm `apply` với `match` đủ nhánh và trả `Option<i32>`.',
    aiReviewFocus: 'Tránh lạm dụng `_ =>` trên enum nghiệp vụ. Match đủ từng variant giúp compiler báo lỗi ngay khi enum thêm trạng thái mới.',
    starterCode: `enum Action {
    Deposit(i32),
    Withdraw(i32),
    Reset,
}

fn apply(balance: i32, action: Action) -> Option<i32> {
    match action {
        Action::Deposit(v) => Some(balance + v),
        _ => Some(balance),
    }
}`,
    testHarness: `
fn main() {
    assert_eq!(apply(100, Action::Deposit(50)), Some(150));
    assert_eq!(apply(100, Action::Withdraw(40)), Some(60));
    assert_eq!(apply(100, Action::Withdraw(150)), None);
    assert_eq!(apply(100, Action::Reset), Some(0));
    println!("PASS: Ch6");
}`,
    hint: 'Xử lý đủ 3 nhánh: `Action::Withdraw(v) if v <= balance => Some(balance - v)`, `Action::Withdraw(_) => None`, và `Action::Reset => Some(0)`.',
  },
  {
    id: 'ch07-module-visibility',
    chapterId: 7,
    kind: 'fix_compiler',
    title: 'Mở đúng phạm vi pub & giữ invariant (E0603)',
    prompt: 'Module `auth` đang khóa hết thành phần private. Hãy mở đúng `pub` cho `Token`, hàm `issue`, `as_str`, và re-export `pub use auth::Token;` nhưng GIỮ field `secret` là private.',
    aiReviewFocus: 'AI hay đặt `pub` cho tất cả field của struct để hết lỗi nhanh, làm phá vỡ bất biến (invariant). Chỉ `pub` constructor và method cần thiết.',
    starterCode: `mod auth {
    struct Token {
        secret: String,
    }

    impl Token {
        fn issue(raw: &str) -> Option<Self> {
            if raw.len() >= 4 {
                Some(Self { secret: raw.to_string() })
            } else {
                None
            }
        }

        fn as_str(&self) -> &str {
            &self.secret
        }
    }
}`,
    testHarness: `
fn main() {
    let tok = Token::issue("rust7day").expect("valid token");
    assert_eq!(tok.as_str(), "rust7day");
    assert!(Token::issue("123").is_none());
    println!("PASS: Ch7");
}`,
    hint: 'Đặt `pub struct Token`, `pub fn issue`, `pub fn as_str` (giữ `secret: String` private), và thêm `pub use auth::Token;` bên ngoài `mod auth`.',
  },
  {
    id: 'ch08-collections-map',
    chapterId: 8,
    kind: 'essence',
    title: 'Đếm tần suất từ với HashMap::entry',
    prompt: 'Viết hàm `word_counts(text: &str) -> HashMap<String, usize>` đếm số lần xuất hiện của mỗi từ (chuyển về chữ thường, tách theo khoảng trắng).',
    aiReviewFocus: 'Kiểm tra cách AI dùng `HashMap`: dùng `.entry(k).or_insert(0)` thay vì `.contains_key()` rồi `.insert()` hai lần.',
    starterCode: `use std::collections::HashMap;

fn word_counts(text: &str) -> HashMap<String, usize> {
    let mut counts = HashMap::new();
    // TODO: tách từ bằng split_whitespace(), to_lowercase(), cập nhật bằng entry().or_insert(0)
    let _ = text;
    counts
}`,
    testHarness: `
fn main() {
    let m = word_counts("Rust rust   is FAST and rust");
    assert_eq!(m.get("rust"), Some(&3));
    assert_eq!(m.get("is"), Some(&1));
    assert_eq!(m.get("fast"), Some(&1));
    assert_eq!(m.len(), 4);
    println!("PASS: Ch8");
}`,
    hint: '`for word in text.split_whitespace() { *counts.entry(word.to_lowercase()).or_insert(0) += 1; }`',
  },
  {
    id: 'ch09-error-propagation',
    chapterId: 9,
    kind: 'ai_review',
    title: 'Thay chuỗi unwrap() bằng toán tử ? và lỗi có ngữ cảnh',
    prompt: 'AI viết hàm `parse_host_port` dùng `.unwrap()` 2 lần. Hãy viết lại trả `Result<(String, u16), String>` sử dụng `?` để không bao giờ panic với input hỏng.',
    aiReviewFocus: 'Mọi hàm thư viện nên trả `Result` và đẩy lỗi lên bằng `?` kèm thông điệp rõ ràng, chỉ quyết định thoát/panic ở tầng `main`.',
    starterCode: `fn parse_host_port(spec: &str) -> Result<(String, u16), String> {
    let mut parts = spec.split(':');
    let host = parts.next().unwrap();
    let port: u16 = parts.next().unwrap().parse().unwrap();
    Ok((host.to_string(), port))
}`,
    testHarness: `
fn main() {
    assert_eq!(parse_host_port("localhost:8080"), Ok(("localhost".to_string(), 8080)));
    assert!(parse_host_port("localhost").is_err());
    assert!(parse_host_port(":8080").is_err());
    assert!(parse_host_port("localhost:abc").is_err());
    assert!(parse_host_port("a:80:90").is_err());
    println!("PASS: Ch9");
}`,
    hint: 'Dùng `let (host, port_str) = spec.split_once(\':\').ok_or("missing colon")?;`, kiểm tra `!host.is_empty()`, rồi `port_str.parse::<u16>().map_err(|e| e.to_string())?`.',
  },
  {
    id: 'ch10-generics-lifetimes',
    chapterId: 10,
    kind: 'fix_compiler',
    title: 'Thêm Trait Bound & Lifetime (E0106 / E0369)',
    prompt: 'Hai hàm `longest` và `max_item` đang thiếu lifetime `\'a` và trait bound `PartialOrd`. Sửa chữ ký để cả hai biên dịch và chạy đúng.',
    aiReviewFocus: 'Lifetime KHÔNG kéo dài tuổi thọ dữ liệu — nó chỉ khai báo quan hệ giữa tham chiếu vào và ra để borrow checker kiểm chứng.',
    starterCode: `fn longest(x: &str, y: &str) -> &str {
    if x.len() >= y.len() { x } else { y }
}

fn max_item<T>(items: &[T]) -> Option<&T> {
    let mut best = items.first()?;
    for item in &items[1..] {
        if item > best {
            best = item;
        }
    }
    Some(best)
}`,
    testHarness: `
fn main() {
    assert_eq!(longest("rust", "ownership"), "ownership");
    assert_eq!(max_item(&[3, 9, 2, 7]), Some(&9));
    assert_eq!(max_item::<i32>(&[]), None);
    println!("PASS: Ch10");
}`,
    hint: 'Đổi thành `fn longest<\'a>(x: &\'a str, y: &\'a str) -> &\'a str` và `fn max_item<T: PartialOrd>(items: &[T]) -> Option<&T>`.',
  },
  {
    id: 'ch11-unit-tests',
    chapterId: 11,
    kind: 'essence',
    title: 'Viết Unit Test & #[should_panic]',
    prompt: 'Hoàn thiện hàm `clamp_percent(v: i32) -> u8` (nếu `v < 0` thì panic `"negative"`, nếu `> 100` thì trả `100`) và viết đủ 2 unit test (1 test thường, 1 test `#[should_panic(expected = "negative")]`).',
    aiReviewFocus: 'Khi bảo AI viết code, hãy yêu cầu test cả biên âm/rỗng/lỗi. Test chỉ có giá trị khi nó thực sự kiểm chứng hành vi lỗi.',
    runAsTests: true,
    starterCode: `pub fn clamp_percent(v: i32) -> u8 {
    if v < 0 {
        panic!("negative value: {}", v);
    }
    if v > 100 { 100 } else { v as u8 }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clamps_normal_and_high_values() {
        // TODO: kiểm tra 0, 50 và 150
        assert_eq!(clamp_percent(50), 99);
    }

    #[test]
    #[should_panic(expected = "negative")]
    fn panics_on_negative() {
        // TODO: gọi với số âm để kích hoạt panic đúng mong đợi
        let _ = clamp_percent(10);
    }
}`,
    testHarness: `
#[cfg(test)]
mod verifier {
    use super::*;
    #[test]
    fn verify_impl() {
        assert_eq!(clamp_percent(0), 0);
        assert_eq!(clamp_percent(100), 100);
        assert_eq!(clamp_percent(250), 100);
    }
}`,
    hint: 'Trong test 1 sửa `assert_eq!(clamp_percent(50), 50)` và thêm `assert_eq!(clamp_percent(150), 100)`. Trong test 2 gọi `clamp_percent(-1)`.',
  },
  {
    id: 'ch12-minigrep-search',
    chapterId: 12,
    kind: 'essence',
    title: 'Trái tim minigrep: tìm dòng không phân biệt hoa/thường',
    prompt: 'Cài đặt `search<\'a>(query: &str, contents: &\'a str, ignore_case: bool) -> Vec<&\'a str>` trả về các dòng chứa `query` mà không cấp phát bản sao từng dòng kết quả.',
    aiReviewFocus: 'Chú ý lifetime `\'a` gắn với `contents` chứ không phải `query` — vì kết quả mượn lát cắt trực tiếp từ nội dung file.',
    starterCode: `fn search<'a>(query: &str, contents: &'a str, ignore_case: bool) -> Vec<&'a str> {
    let mut results = Vec::new();
    let _ = (query, contents, ignore_case);
    results
}`,
    testHarness: `
fn main() {
    let text = "Rust:\\nsafe, fast, productive.\\nPick three.\\nTrust me.";
    assert_eq!(search("duct", text, false), vec!["safe, fast, productive."]);
    assert_eq!(search("rUsT", text, true), vec!["Rust:", "Trust me."]);
    assert!(search("rUsT", text, false).is_empty());
    println!("PASS: Ch12");
}`,
    hint: 'Nếu `ignore_case`, tính `let q = query.to_lowercase();` 1 lần ngoài vòng lặp, rồi lọc `line.to_lowercase().contains(&q)`.',
  },
  {
    id: 'ch13-iterator-pipeline',
    chapterId: 13,
    kind: 'ai_review',
    title: 'Tối ưu vòng lặp AI bằng Iterator zero-cost',
    prompt: 'Hoàn thiện `sum_positive_squares` bằng iterator (`iter`, `filter`, `map`, `sum`) và closure nhận ngưỡng `min_val` từ môi trường.',
    aiReviewFocus: 'Iterator trong Rust là lazy (lười): không gọi consumer như `.sum()` hay `.collect()` thì không có gì chạy cả.',
    starterCode: `fn sum_positive_squares(nums: &[i32], min_val: i32) -> i32 {
    // TODO: lọc các phần tử > min_val và > 0, bình phương chúng, rồi tính tổng bằng iterator
    let _ = (nums, min_val);
    0
}`,
    testHarness: `
fn main() {
    assert_eq!(sum_positive_squares(&[-5, -1, 0, 2, 3, 4], 2), 25);
    assert_eq!(sum_positive_squares(&[-3, 1, 2], -10), 5);
    assert_eq!(sum_positive_squares(&[], 0), 0);
    println!("PASS: Ch13");
}`,
    hint: '`nums.iter().copied().filter(|&x| x > 0 && x > min_val).map(|x| x * x).sum()`',
  },
  {
    id: 'ch14-crate-api-design',
    chapterId: 14,
    kind: 'essence',
    title: 'Thiết kế Public API gọn gàng với pub use',
    prompt: 'Re-export `Config` và `Mode` ra cấp crate gốc bằng `pub use` để người dùng chỉ cần gọi `Mode::Release` và `Config::new(Mode::Release)` thay vì đường dẫn sâu `internal::config::...`.',
    aiReviewFocus: 'Khi dự án lớn lên, dùng `pub use` ở `lib.rs` để tách cấu trúc file nội bộ khỏi API công khai.',
    starterCode: `mod internal {
    pub mod config {
        #[derive(Debug, PartialEq)]
        pub enum Mode { Debug, Release }

        #[derive(Debug, PartialEq)]
        pub struct Config { pub mode: Mode }

        impl Config {
            pub fn new(mode: Mode) -> Self { Self { mode } }
        }
    }
}

// TODO: re-export Config và Mode tại đây bằng pub use`,
    testHarness: `
fn main() {
    let cfg = Config::new(Mode::Release);
    assert_eq!(cfg.mode, Mode::Release);
    println!("PASS: Ch14");
}`,
    hint: 'Thêm dòng `pub use internal::config::{Config, Mode};`.',
  },
  {
    id: 'ch15-box-rc-refcell',
    chapterId: 15,
    kind: 'fix_compiler',
    title: 'Kiểu đệ quy vô hạn (E0072) & RefCell an toàn',
    prompt: 'Enum `List` đang lỗi kích thước vô hạn (`E0072`) vì thiếu `Box`, và hàm `push_and_len` mượn `borrow_mut` chồng lên `borrow` gây panic lúc chạy. Sửa cả hai lỗi.',
    aiReviewFocus: '`RefCell` chuyển kiểm tra mượn từ compile-time sang runtime — nếu AI giữ `RefMut` quá dài rồi gọi `.borrow()`, chương trình sẽ panic!',
    starterCode: `use std::cell::RefCell;
use std::rc::Rc;

enum List {
    Cons(i32, List),
    Nil,
}

fn sum_list(list: &List) -> i32 {
    match list {
        List::Cons(head, tail) => head + sum_list(tail),
        List::Nil => 0,
    }
}

fn push_and_len(log: &Rc<RefCell<Vec<i32>>>, val: i32) -> usize {
    let mut guard = log.borrow_mut();
    guard.push(val);
    log.borrow().len()
}`,
    testHarness: `
fn main() {
    let l = List::Cons(10, Box::new(List::Cons(20, Box::new(List::Nil))));
    assert_eq!(sum_list(&l), 30);
    let log = Rc::new(RefCell::new(vec![1]));
    assert_eq!(push_and_len(&log, 2), 2);
    assert_eq!(push_and_len(&log, 3), 3);
    println!("PASS: Ch15");
}`,
    hint: 'Đổi `Cons(i32, Box<List>)`. Trong `push_and_len`, đọc `guard.len()` trực tiếp hoặc `drop(guard)` trước khi gọi `log.borrow().len()`.',
  },
  {
    id: 'ch16-threads-channel',
    chapterId: 16,
    kind: 'fix_compiler',
    title: 'Đa luồng: thiếu `move` (E0373) & gửi kết quả qua Channel',
    prompt: 'Sửa hàm `parallel_double` để chia mảng thành từng thread con (hoặc gửi qua `mpsc::channel`), tính `x * 2` và cộng tổng không bị lỗi lifetime closure.',
    aiReviewFocus: '`thread::spawn` yêu cầu closure `\'static`, nên phải dùng `move` để chuyển quyền sở hữu dữ liệu (hoặc `Arc`) vào luồng con.',
    starterCode: `use std::sync::mpsc;
use std::thread;

fn parallel_sum_doubled(nums: Vec<i32>) -> i32 {
    let (tx, rx) = mpsc::channel();
    for n in nums {
        let tx_clone = tx.clone();
        thread::spawn(|| {
            tx_clone.send(n * 2).unwrap();
        });
    }
    drop(tx);
    rx.iter().sum()
}`,
    testHarness: `
fn main() {
    assert_eq!(parallel_sum_doubled(vec![1, 2, 3, 4]), 20);
    assert_eq!(parallel_sum_doubled(vec![]), 0);
    println!("PASS: Ch16");
}`,
    hint: 'Thêm từ khóa `move` trước closure: `thread::spawn(move || { ... })`. Lưu ý dòng `drop(tx);` giúp `rx.iter()` kết thúc sạch!',
  },
  {
    id: 'ch17-future-essence',
    chapterId: 17,
    kind: 'essence',
    title: 'Bản chất Async: tự viết một Future trả Pending rồi Ready',
    prompt: 'Hiểu đúng bản chất `async/await`: hoàn thiện `impl Future for CountdownFuture` để lần `poll` đầu (khi `remaining > 0`) giảm `remaining` đi 1, gọi `cx.waker().wake_by_ref()` và trả `Poll::Pending`; khi `remaining == 0` trả `Poll::Ready("done")`.',
    aiReviewFocus: 'Future trong Rust là máy trạng thái thụ động (pull-based): không có runtime poll nó thì không có gì chạy, và quên gọi `waker` sẽ làm task treo vĩnh viễn.',
    starterCode: `use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll};

struct CountdownFuture {
    remaining: u8,
}

impl Future for CountdownFuture {
    type Output = &'static str;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output> {
        let _ = cx;
        let _ = &mut self.remaining;
        todo!()
    }
}`,
    testHarness: `
fn main() {
    use std::task::{RawWaker, RawWakerVTable, Waker};
    fn noop_raw() -> RawWaker {
        fn clone(_: *const ()) -> RawWaker { noop_raw() }
        fn noop(_: *const ()) {}
        static VTABLE: RawWakerVTable = RawWakerVTable::new(clone, noop, noop, noop);
        RawWaker::new(std::ptr::null(), &VTABLE)
    }
    let waker = unsafe { Waker::from_raw(noop_raw()) };
    let mut cx = Context::from_waker(&waker);
    let mut fut = CountdownFuture { remaining: 2 };
    let mut pin = Pin::new(&mut fut);
    assert_eq!(pin.as_mut().poll(&mut cx), Poll::Pending);
    assert_eq!(pin.as_mut().poll(&mut cx), Poll::Pending);
    assert_eq!(pin.as_mut().poll(&mut cx), Poll::Ready("done"));
    println!("PASS: Ch17");
}`,
    hint: '`if self.remaining == 0 { Poll::Ready("done") } else { self.remaining -= 1; cx.waker().wake_by_ref(); Poll::Pending }`',
  },
  {
    id: 'ch18-trait-objects-patterns',
    chapterId: 18,
    kind: 'ai_review',
    title: 'Trait Object (`dyn`) & Pattern Matching nâng cao',
    prompt: 'Sửa hàm `render_all` nhận slice các `&dyn Render` (hoặc `Box<dyn Render>`) và dùng pattern matching với guard/`@` trong `classify_temp` để phân loại đúng nhiệt độ.',
    aiReviewFocus: 'Phân biệt Static Dispatch (`impl Trait` / generic — nhanh, đơn kiểu) và Dynamic Dispatch (`dyn Trait` — chứa được nhiều kiểu khác nhau trong 1 `Vec`).',
    starterCode: `trait Render {
    fn render(&self) -> String;
}

struct Badge(String);
struct Divider;

impl Render for Badge {
    fn render(&self) -> String { format!("[{}]", self.0) }
}
impl Render for Divider {
    fn render(&self) -> String { "---".to_string() }
}

fn render_all(items: &[Box<dyn Render>]) -> String {
    items.iter().map(|i| i.render()).collect::<Vec<_>>().join(" ")
}

fn classify_temp(c: i32) -> &'static str {
    match c {
        ..=0 => "freezing",
        1..=25 => "mild",
        _ => "mild", // AI quên sửa nhánh nóng!
    }
}`,
    testHarness: `
fn main() {
    let ui: Vec<Box<dyn Render>> = vec![
        Box::new(Badge("Rust".into())),
        Box::new(Divider),
        Box::new(Badge("7d".into())),
    ];
    assert_eq!(render_all(&ui), "[Rust] --- [7d]");
    assert_eq!(classify_temp(-5), "freezing");
    assert_eq!(classify_temp(20), "mild");
    assert_eq!(classify_temp(35), "hot");
    println!("PASS: Ch18");
}`,
    hint: 'Trong `classify_temp`, đổi nhánh `_ => "mild"` thành `26.. => "hot"` (hoặc `_ => "hot"`).',
  },
  {
    id: 'ch19-safe-unsafe-wrapper',
    chapterId: 19,
    kind: 'essence',
    title: 'Bọc `unsafe` bằng API an toàn & TryFrom',
    prompt: 'Hoàn thiện `split_two_mut(slice, mid)` kiểm tra bất biến `mid <= slice.len()` trước khi dùng `unsafe` tách 2 lát cắt `&mut` không chồng lấn.',
    aiReviewFocus: 'Quy tắc vàng của `unsafe` trong Rust: giữ khối `unsafe` nhỏ nhất có thể và luôn chứng minh bất biến (bounds/aliasing) ở lớp bọc safe bên ngoài.',
    starterCode: `use std::slice;

fn split_two_mut(values: &mut [i32], mid: usize) -> Option<(&mut [i32], &mut [i32])> {
    let len = values.len();
    if mid > len {
        return None;
    }
    let ptr = values.as_mut_ptr();
    // TODO: dùng unsafe { (slice::from_raw_parts_mut(ptr, mid), slice::from_raw_parts_mut(ptr.add(mid), len - mid)) }
    let _ = ptr;
    None
}`,
    testHarness: `
fn main() {
    let mut data = [1, 2, 3, 4, 5];
    let (a, b) = split_two_mut(&mut data, 2).expect("valid split");
    a[0] = 10;
    b[2] = 50;
    assert_eq!(data, [10, 2, 3, 4, 50]);
    assert!(split_two_mut(&mut data, 6).is_none());
    println!("PASS: Ch19");
}`,
    hint: 'Trả về `Some(unsafe { (slice::from_raw_parts_mut(ptr, mid), slice::from_raw_parts_mut(ptr.add(mid), len - mid)) })`.',
  },
  {
    id: 'ch20-declarative-macro',
    chapterId: 20,
    kind: 'essence',
    title: 'Viết Declarative Macro `map!`',
    prompt: 'Hoàn thiện `macro_rules! map` để khởi tạo nhanh `HashMap` theo cú pháp `map! { "a" => 1, "b" => 2 }` (hỗ trợ cả dấu phẩy thừa ở cuối).',
    aiReviewFocus: 'Hiểu `macro_rules!` giúp bạn đọc được các macro phổ biến như `vec!`, `serde_json::json!`, `tracing::info!` mà không thấy "ma thuật đen".',
    starterCode: `use std::collections::HashMap;

macro_rules! map {
    ( $( $k:expr => $v:expr ),* $(,)? ) => {{
        let mut m = HashMap::new();
        // TODO: lặp $( m.insert($k, $v); )*
        m
    }};
}`,
    testHarness: `
fn main() {
    let scores = map! {
        "rust" => 100,
        "sprint" => 7,
    };
    assert_eq!(scores.get("rust"), Some(&100));
    assert_eq!(scores.get("sprint"), Some(&7));
    assert_eq!(scores.len(), 2);
    println!("PASS: Ch20");
}`,
    hint: 'Thay dòng `// TODO` bằng `$( m.insert($k, $v); )*`.',
  },
  {
    id: 'ch21-graceful-worker-pool',
    chapterId: 21,
    kind: 'ai_review',
    title: 'Web Server: AI quên drop Sender gây Deadlock khi tắt',
    prompt: 'Trong `MiniPool::drop`, AI gọi `handle.join()` TRƯỚC khi `drop(self.sender.take())` nên worker chờ `recv()` mãi mãi (deadlock!). Sửa lại để tắt êm và chạy đủ job.',
    aiReviewFocus: 'Lỗi kinh điển của chương 21: worker thread chỉ thoát vòng `recv()` khi MỌI `Sender` đã bị drop. Luôn drop `sender` trước rồi mới `join`.',
    starterCode: `use std::sync::{mpsc, Arc, Mutex};
use std::thread;

type Job = Box<dyn FnOnce() + Send + 'static>;

struct MiniPool {
    workers: Vec<Option<thread::JoinHandle<()>>>,
    sender: Option<mpsc::Sender<Job>>,
}

impl MiniPool {
    fn new(size: usize) -> Self {
        let (tx, rx) = mpsc::channel::<Job>();
        let rx = Arc::new(Mutex::new(rx));
        let mut workers = Vec::with_capacity(size);
        for _ in 0..size {
            let rx = Arc::clone(&rx);
            workers.push(Some(thread::spawn(move || loop {
                let job = rx.lock().unwrap().recv();
                match job {
                    Ok(f) => f(),
                    Err(_) => break,
                }
            })));
        }
        Self { workers, sender: Some(tx) }
    }

    fn execute<F: FnOnce() + Send + 'static>(&self, f: F) {
        if let Some(tx) = &self.sender {
            tx.send(Box::new(f)).unwrap();
        }
    }
}

impl Drop for MiniPool {
    fn drop(&mut self) {
        // BUG: Nếu join trước khi drop sender, worker sẽ kẹt ở recv() mãi mãi!
        for w in &mut self.workers {
            if let Some(h) = w.take() {
                h.join().unwrap();
            }
        }
        drop(self.sender.take());
    }
}`,
    testHarness: `
fn main() {
    use std::sync::atomic::{AtomicUsize, Ordering};
    let counter = Arc::new(AtomicUsize::new(0));
    {
        let pool = MiniPool::new(2);
        for _ in 0..6 {
            let c = Arc::clone(&counter);
            pool.execute(move || { c.fetch_add(1, Ordering::SeqCst); });
        }
    } // Drop chạy tại đây: nếu deadlock sẽ timeout!
    assert_eq!(counter.load(Ordering::SeqCst), 6);
    println!("PASS: Ch21");
}`,
    hint: 'Đưa dòng `drop(self.sender.take());` lên TRƯỚC vòng `for w in &mut self.workers`.',
  },
];

export function challengeOf(chapterId: number): ChapterChallenge | undefined {
  return CHAPTER_CHALLENGES.find((c) => c.chapterId === chapterId);
}
