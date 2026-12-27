import type { ChapterTheory } from '../types';

/**
 * Lý thuyết cô đặc theo đúng cấu trúc 21 chương của *The Rust Programming Language*.
 * Tập trung vào bản chất (memory model, type system, compiler guarantees) để đọc nhanh trong 7 ngày
 * và đủ nền tảng review/chỉ đạo AI khi viết dự án thật.
 */
export const CHAPTER_THEORY: ChapterTheory[] = [
  {
    chapterId: 1,
    summary: 'Thiết lập toolchain, phân biệt `rustc` và `cargo`, và làm quen cách đọc thông báo lỗi của compiler.',
    mentalModel: 'Compiler Rust không phải kẻ thù — nó là senior reviewer miễn phí báo đúng dòng, mã lỗi và cách sửa trước khi code chạy.',
    sections: [
      {
        heading: '1.1 Toolchain & Cargo là trung tâm',
        essence: '`rustup` quản lý phiên bản compiler, `rustc` biên dịch 1 file lẻ, còn `cargo` quản lý toàn bộ dự án (dependencies, build, test, clippy, fmt). Ngoài bài Hello World, thực tế luôn dùng `cargo`.',
        code: `cargo new my_app
cargo check          # Kiểm tra lỗi cực nhanh, không sinh binary
cargo run            # Biên dịch + chạy bản debug
cargo build --release # Tối ưu tốc độ cao nhất`,
        keyTakeaway: 'Dùng `cargo check` liên tục khi code; chỉ build `--release` khi đo hiệu năng hoặc phát hành.',
      },
      {
        heading: '1.2 Macro (!) khác Hàm thường',
        essence: 'Ký hiệu `!` trong `println!("...")` báo hiệu đây là **macro** (mở rộng ra code Rust lúc biên dịch), không phải hàm. Macro cho phép nhận số lượng tham số tùy biến và kiểm tra format string ngay tại compile-time.',
        code: `fn main() {
    let lang = "Rust";
    println!("Xin chào, {lang}!"); // Macro có dấu !
}`,
        keyTakeaway: 'Thấy lỗi `E0423: expected function, found macro` là quên dấu `!`.',
      },
      {
        heading: '1.3 Cargo.toml vs Cargo.lock',
        essence: '`Cargo.toml` khai báo bạn cần thư viện gì (khoảng phiên bản). `Cargo.lock` khóa chặt phiên bản chính xác để build lại luôn giống nhau. Với ứng dụng (binary) nên commit `Cargo.lock`; với thư viện (library) thì bỏ qua.',
        keyTakeaway: 'Đọc `rustc --explain E0xxx` bất cứ khi nào gặp mã lỗi mới thay vì đoán mò.',
      },
    ],
  },
  {
    chapterId: 2,
    summary: 'Trải nghiệm một chương trình Rust hoàn chỉnh đầu tiên: đọc I/O, dùng crate ngoài, chuyển kiểu và `match`.',
    mentalModel: 'Rust không có exception ẩn: mọi thao tác có thể lỗi (I/O, parse chuỗi) đều trả về `Result<T, E>` buộc bạn xử lý tường minh.',
    sections: [
      {
        heading: '2.1 Nhập xuất & Tham chiếu khả biến `&mut`',
        essence: '`stdin().read_line(&mut guess)` mượn quyền ghi vào biến `guess` mà không chiếm quyền sở hữu. Lưu ý `read_line` **nối thêm** vào chuỗi cũ và giữ luôn ký tự xuống dòng (`\\n` hoặc `\\r\\n`).',
        code: `use std::io;
let mut guess = String::new();
io::stdin().read_line(&mut guess).expect("Lỗi đọc stdin");`,
        keyTakeaway: 'Luôn gọi `.trim()` trước khi `.parse()` chuỗi nhập từ người dùng.',
      },
      {
        heading: '2.2 Shadowing & Xử lý Result thay vì crash',
        essence: 'Shadowing (`let guess: u32 = ...`) cho phép tái sử dụng tên biến khi đổi kiểu. Khi parse dữ liệu người dùng, dùng `match` trên `Result` (`Ok` / `Err`) để lặp lại thay vì `.expect()` làm sập chương trình.',
        code: `let guess: u32 = match guess.trim().parse() {
    Ok(num) => num,
    Err(_) => continue, // Bỏ qua input rác, không panic!
};`,
        keyTakeaway: 'Nếu AI dùng `.unwrap()` cho dữ liệu từ người dùng/mạng, đó là bug tiềm ẩn gây crash.',
      },
      {
        heading: '2.3 So sánh bằng `match` + `Ordering`',
        essence: '`guess.cmp(&secret)` trả về enum `Ordering::{Less, Greater, Equal}`. `match` bắt buộc xử lý đủ mọi nhánh nên không bao giờ bỏ sót trường hợp.',
        keyTakeaway: 'Từ chương 2 đã lộ diện 3 trụ cột của Rust: `let mut`, `Result`, và `match`.',
      },
    ],
  },
  {
    chapterId: 3,
    summary: 'Biến bất biến mặc định, hệ thống kiểu nguyên thủy chặt chẽ, sự khác biệt giữa statement & expression, và vòng lặp.',
    mentalModel: 'Rust là ngôn ngữ hướng biểu thức (expression-based) và không tự ép kiểu ngầm (no implicit coercion).',
    sections: [
      {
        heading: '3.1 `let`, `let mut`, `const` và Shadowing',
        essence: 'Biến mặc định **bất biến** (`let x = 5`). Thêm `mut` để sửa giá trị nhưng không đổi được kiểu. `const` bắt buộc ghi rõ kiểu và phải là hằng số compile-time. Shadowing tạo biến mới cùng tên và có thể đổi kiểu.',
        code: `let spaces = "   ";      // &str
let spaces = spaces.len(); // usize (shadowing đổi kiểu hợp lệ)`,
        keyTakeaway: 'Ưu tiên biến bất biến; chỉ thêm `mut` khi thực sự cần thay đổi trạng thái.',
      },
      {
        heading: '3.2 Kiểu dữ liệu & Tràn số nguyên',
        essence: 'Số nguyên (`i32`, `u64`, `usize` cho chỉ số mảng), số thực (`f64`), `bool`, `char` (4 byte Unicode). Kiểu ghép gồm **tuple** (nhiều kiểu, kích thước cố định) và **array** `[T; N]` (cùng kiểu, cố định trên stack). Ở bản debug tràn số sẽ panic; bản release sẽ wrap.',
        code: `let a: [i32; 3] = [10, 20, 30];
let sum = 250u8.checked_add(10); // None thay vì tràn âm thầm`,
        keyTakeaway: 'Dùng `checked_*` / `saturating_*` khi làm phép tính nhạy cảm với tràn số.',
      },
      {
        heading: '3.3 Statement vs Expression & Control Flow',
        essence: '**Statement** làm hành động và trả `()` (kết thúc bằng `;`). **Expression** tính ra giá trị (không có `;` ở cuối). Cả `if` và `loop` đều là expression nên gán trực tiếp vào `let` được.',
        code: `fn plus_one(x: i32) -> i32 {
    x + 1 // Không có dấu ';' -> đây là giá trị trả về
}
let label = if plus_one(1) > 1 { "lớn" } else { "nhỏ" };`,
        keyTakeaway: 'Dư một dấu `;` ở dòng cuối hàm sẽ đổi kiểu trả về thành `()` và gây lỗi `E0308`.',
      },
    ],
  },
  {
    chapterId: 4,
    summary: 'Chương quan trọng nhất quyển sách: Ownership, Move/Copy, Borrowing (`&T` / `&mut T`) và Slice.',
    mentalModel: 'Không cần Garbage Collector mà vẫn an toàn bộ nhớ: tại mọi thời điểm chỉ có 1 chủ sở hữu, và không bao giờ vừa có quyền sửa vừa có người khác đang đọc cùng vùng nhớ.',
    sections: [
      {
        heading: '4.1 Ba quy tắc Ownership & Move vs Copy',
        essence: '(1) Mỗi giá trị có đúng 1 owner; (2) Tại 1 thời điểm chỉ có 1 owner; (3) Khi owner ra khỏi scope, giá trị tự động bị `drop`. Kiểu giữ dữ liệu trên heap (`String`, `Vec`) sẽ **move** khi gán/truyền hàm; kiểu đơn giản trên stack (`i32`, `bool`, `Copy`) sẽ tự sao chép bit.',
        code: `let s1 = String::from("rust");
let s2 = s1; // s1 bị move -> dùng s1 nữa sẽ lỗi E0382!
let x = 5;
let y = x;   // i32 là Copy -> cả x và y đều dùng được`,
        keyTakeaway: 'Move chỉ copy con trỏ trên stack và vô hiệu hóa biến cũ — chi phí O(1), không copy heap.',
      },
      {
        heading: '4.2 References & Borrowing (Luật đọc/ghi)',
        essence: 'Thay vì chuyển quyền sở hữu, ta **mượn** bằng tham chiếu. Quy tắc sắt đá của Borrow Checker: tại cùng một thời điểm, bạn chỉ được có **nhiều `&T` (chỉ đọc)** HOẶC **đúng một `&mut T` (độc quyền ghi)**, và tham chiếu không bao giờ được sống lâu hơn dữ liệu gốc (không có dangling pointer).',
        code: `let mut s = String::from("hello");
let r1 = &s;
let r2 = &s;
println!("{r1}, {r2}"); // r1, r2 hết vòng đời từ dòng này (NLL)
let r3 = &mut s;        // Hợp lệ vì r1, r2 không còn dùng nữa
r3.push_str(" world");`,
        keyTakeaway: 'Vòng đời tham chiếu kết thúc ở **lần sử dụng cuối cùng**, không phải cuối dấu `}`.',
      },
      {
        heading: '4.3 Slice (`&str`, `&[T]`)',
        essence: 'Slice là con trỏ + độ dài trỏ vào một đoạn liên tiếp của dữ liệu mà không sở hữu nó. Vì slice mượn dữ liệu gốc, compiler ngăn bạn xóa/sửa bộ sưu tập trong khi slice còn đang dùng.',
        code: `fn first_word(s: &str) -> &str { // Nhận được cả &String và &str literal
    match s.find(' ') { Some(i) => &s[..i], None => s }
}`,
        keyTakeaway: 'Tham số hàm chỉ đọc chuỗi luôn viết `&str` (không viết `&String`); mảng luôn viết `&[T]` (không viết `&Vec<T>`).',
      },
    ],
  },
  {
    chapterId: 5,
    summary: 'Gom nhóm dữ liệu có nghĩa bằng `struct`, gắn hành vi trong `impl` và phân biệt `&self` / `&mut self` / `self`.',
    mentalModel: 'Struct gom dữ liệu, `impl` gắn hành vi — tách biệt hoàn toàn dữ liệu và giao diện (không có kế thừa class).',
    sections: [
      {
        heading: '5.1 Ba loại Struct & Ownership của field',
        essence: 'Gồm Named struct (`struct User { name: String }`), Tuple struct (`struct Color(u8, u8, u8)` — rất hữu ích cho pattern Newtype), và Unit struct (`struct Marker;`). Trong giai đoạn đầu, struct nên **sở hữu** dữ liệu (`String`) thay vì giữ tham chiếu (`&str`).',
        code: `#[derive(Debug)]
struct User { active: bool, email: String }
let u1 = User { active: true, email: "a@b.com".into() };
let u2 = User { active: false, ..u1 }; // email bị move sang u2!`,
        keyTakeaway: 'Cú pháp `..u1` sẽ move các field không phải `Copy` ra khỏi `u1`.',
      },
      {
        heading: '5.2 Methods (`&self`, `&mut self`, `self`) & Associated Functions',
        essence: 'Method có tham số đầu là `self`: `&self` để đọc, `&mut self` để sửa tại chỗ, `self` để tiêu thụ hẳn instance (thường dùng khi biến đổi sang kiểu khác). Hàm không có `self` gọi là associated function (thường dùng làm constructor `Type::new(...)`).',
        code: `impl User {
    fn new(email: String) -> Self { Self { active: true, email } }
    fn deactivate(&mut self) { self.active = false; }
}`,
        keyTakeaway: 'Rust tự động thêm `&`/`&mut`/`*` khi gọi method (`u.deactivate()`), nên không cần toán tử `->` như C++.',
      },
    ],
  },
  {
    chapterId: 6,
    summary: 'Algebraic Data Types với `enum`, thay thế `null` bằng `Option<T>`, và `match` bắt buộc đủ nhánh.',
    mentalModel: 'Làm cho các trạng thái bất hợp lệ trở nên **không thể biểu diễn được** bằng kiểu dữ liệu (Make illegal states unrepresentable).',
    sections: [
      {
        heading: '6.1 Enum mang dữ liệu (Tagged Union)',
        essence: 'Khác C/Java, mỗi variant của `enum` Rust có thể đính kèm kiểu dữ liệu riêng (struct, tuple, hoặc không có gì). Kích thước bằng variant lớn nhất + tag phân biệt, nằm gọn trên stack.',
        code: `enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
}`,
        keyTakeaway: 'Khi một giá trị chỉ có thể là 1 trong N trạng thái khác nhau, dùng `enum` thay vì `struct` nhiều field `Option`.',
      },
      {
        heading: '6.2 `Option<T>` — Xóa sổ lỗi Null Pointer',
        essence: 'Rust không có `null`. Giá trị có thể vắng mặt được bọc trong `Option<T>` (`Some(T)` | `None`). Compiler ép bạn phải xử lý `None` trước khi lấy được `T` ra tính toán.',
        code: `fn plus_one(x: Option<i32>) -> Option<i32> {
    x.map(|v| v + 1) // hoặc match x { Some(v) => Some(v + 1), None => None }
}`,
        keyTakeaway: 'Ưu tiên `.map()`, `.unwrap_or()`, `.and_then()`, hoặc `match` thay vì `.unwrap()`.',
      },
      {
        heading: '6.3 `match`, `if let` và `let...else`',
        essence: '`match` kiểm tra **đủ nhánh** (exhaustive) tại compile-time. Khi chỉ quan tâm 1 nhánh, dùng `if let` cho gọn, hoặc `let Some(v) = opt else { return; };` để thoát sớm không bị thụt lề sâu.',
        keyTakeaway: 'Hạn chế viết `_ =>` cho enum nghiệp vụ để khi thêm variant mới compiler sẽ nhắc mọi chỗ cần cập nhật.',
      },
    ],
  },
  {
    chapterId: 7,
    summary: 'Tổ chức dự án lớn với Package, Crate, Module, phạm vi truy cập `pub` và đường dẫn `use`.',
    mentalModel: 'Mọi thứ trong Rust mặc định là **private** — bạn chủ động mở cửa bằng `pub` để giữ ranh giới đóng gói chặt chẽ.',
    sections: [
      {
        heading: '7.1 Package → Crate → Module',
        essence: '1 Package (có `Cargo.toml`) chứa tối đa 1 library crate (`src/lib.rs`) và bao nhiêu binary crate (`src/main.rs`, `src/bin/*.rs`) tùy thích. Cây module bắt đầu từ crate root và khai báo bằng `mod name;`.',
        code: `// src/lib.rs
mod auth;              // Compiler tự tìm src/auth.rs hoặc src/auth/mod.rs
pub use auth::Token;   // Re-export ra API công khai`,
        keyTakeaway: 'Tạo file `.rs` chưa đủ — phải khai báo `mod` đúng 1 lần ở module cha.',
      },
      {
        heading: '7.2 Quy tắc `pub` và `use`',
        essence: '`pub mod` chỉ mở module, item bên trong vẫn private. `pub struct` vẫn giữ các field private (khác với `pub enum`, mở 1 phát mở hết variant). Dùng `crate::` cho đường dẫn tuyệt đối và `super::` để lên module cha.',
        keyTakeaway: 'Đừng đặt `pub` lên field struct chỉ để chiều compiler nếu field đó có điều kiện hợp lệ (invariant).',
      },
    ],
  },
  {
    chapterId: 8,
    summary: 'Ba collection trên heap phổ biến nhất trong `std`: `Vec<T>`, `String` (UTF-8) và `HashMap<K, V>`.',
    mentalModel: 'Tất cả collection đều lưu dữ liệu trên heap nên kích thước co giãn lúc chạy, và tuân theo chặt chẽ luật ownership/borrowing.',
    sections: [
      {
        heading: '8.1 `Vec<T>` & Bẫy mượn khi push',
        essence: 'Truy cập bằng `v[i]` sẽ panic nếu vượt biên, còn `v.get(i)` trả `Option<&T>` an toàn. Không thể giữ tham chiếu `&v[0]` rồi gọi `v.push(...)` vì `push` có thể cấp phát lại vùng nhớ mới làm treo tham chiếu cũ.',
        code: `let mut v = vec![10, 20];
if let Some(first) = v.get(0) { println!("{first}"); }
v.push(30);`,
        keyTakeaway: 'Duyệt sửa từng phần tử dùng `for x in &mut v { *x += 1; }`.',
      },
      {
        heading: '8.2 `String` là UTF-8 — Không index bằng `s[0]`',
        essence: 'Ký tự tiếng Việt hoặc emoji chiếm 2–4 byte UTF-8 nên Rust cấm `s[0]` để tránh cắt nửa ký tự hoặc lầm tưởng O(1). Hãy nói rõ bạn muốn duyệt `.chars()` (ký tự) hay `.bytes()`.',
        keyTakeaway: 'Ghép chuỗi nhanh gọn dùng `format!("{a}-{b}")` vì nó không move các biến đầu vào.',
      },
      {
        heading: '8.3 `HashMap<K, V>` & Entry API',
        essence: 'Chèn giá trị không phải `Copy` vào `HashMap` sẽ move quyền sở hữu vào map. Dùng `.entry(key).or_insert(default)` để vừa tra cứu vừa cập nhật trong 1 lần băm duy nhất.',
        code: `use std::collections::HashMap;
let mut counts = HashMap::new();
*counts.entry("rust").or_insert(0) += 1;`,
        keyTakeaway: 'Thấy AI viết `if map.contains_key(&k) { ... } else { map.insert(...); }` hãy sửa sang `.entry()`.',
      },
    ],
  },
  {
    chapterId: 9,
    summary: 'Phân biệt lỗi không thể phục hồi (`panic!`) và lỗi có thể phục hồi (`Result<T, E>`), làm chủ toán tử `?`.',
    mentalModel: 'Lỗi là một phần của chữ ký hàm — caller nhìn vào kiểu trả về là biết ngay hàm này có thể thất bại hay không.',
    sections: [
      {
        heading: '9.1 Khi nào `panic!`, khi nào `Result`?',
        essence: 'Dùng `panic!` chỉ khi chương trình rơi vào trạng thái bug lập trình/vi phạm hợp đồng không thể cứu vãn (hoặc trong test/prototype). Mọi lỗi dự đoán được (file không tồn tại, mạng rớt, input sai) **bắt buộc** trả `Result<T, E>`.',
        keyTakeaway: 'Trong production code, `.unwrap()` chỉ chấp nhận được khi bạn chứng minh được bằng logic nó không thể `Err`/`None` (ưu tiên `.expect("lý do bất biến")`).',
      },
      {
        heading: '9.2 Lan truyền lỗi bằng `?`',
        essence: 'Toán tử `?` đặt sau `Result` (hoặc `Option`): nếu `Ok(v)` thì lấy `v` dùng tiếp; nếu `Err(e)` thì tự gọi `From::from(e)` chuyển kiểu lỗi rồi `return Err(...)` ngay lập tức.',
        code: `use std::fs;
use std::io;
fn read_username() -> Result<String, io::Error> {
    let s = fs::read_to_string("user.txt")?;
    Ok(s.trim().to_string())
}`,
        keyTakeaway: '`?` giúp xử lý lỗi ngắn như exception nhưng vẫn minh bạch từng điểm có thể thoát hàm.',
      },
    ],
  },
  {
    chapterId: 10,
    summary: 'Trừu tượng hóa zero-cost với Generics, đa hình bằng Traits, và khai báo quan hệ vòng đời bằng Lifetimes (`\'a`).',
    mentalModel: 'Generics được monomorphize thành code riêng cho từng kiểu lúc biên dịch (không chậm hơn viết tay); Lifetimes chỉ là "nhãn nối" cho borrow checker kiểm tra an toàn.',
    sections: [
      {
        heading: '10.1 Generics & Traits (Hành vi chia sẻ)',
        essence: 'Generic `<T>` cần **Trait Bound** (`T: PartialOrd + Display`) để compiler biết `T` làm được phép toán gì. Cú pháp `impl Trait` gọn cho hàm đơn giản; `where` làm sạch chữ ký khi nhiều ràng buộc.',
        code: `fn largest<T: PartialOrd>(list: &[T]) -> Option<&T> {
    list.iter().reduce(|a, b| if b > a { b } else { a })
}`,
        keyTakeaway: 'Orphan Rule: bạn chỉ `impl Trait for Type` được nếu ít nhất 1 trong 2 (`Trait` hoặc `Type`) thuộc crate của bạn.',
      },
      {
        heading: '10.2 Lifetimes (`\'a`) — Không kéo dài tuổi thọ',
        essence: 'Lifetime annotation KHÔNG làm dữ liệu sống lâu hơn. Nó chỉ nói với compiler: "tham chiếu trả về sống tối đa bằng phần giao ngắn nhất của các tham chiếu đầu vào mang nhãn `\'a`".',
        code: `fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() >= y.len() { x } else { y }
}`,
        keyTakeaway: 'Đa số trường hợp compiler tự suy diễn (lifetime elision); chỉ ghi `\'a` khi có nhiều tham chiếu vào và trả về tham chiếu, hoặc khi `struct` chứa tham chiếu.',
      },
    ],
  },
  {
    chapterId: 11,
    summary: 'Hệ thống test tích hợp sẵn trong Cargo: unit test, integration test, `#[should_panic]` và test trả `Result`.',
    mentalModel: 'Test trong Rust là công dân hạng nhất — chạy song song mặc định và kiểm chứng trực tiếp từng biên lỗi.',
    sections: [
      {
        heading: '11.1 Unit Test & Integration Test',
        essence: 'Unit test đặt cùng file trong `#[cfg(test)] mod tests` (biên dịch khi chạy `cargo test`, truy cập được cả hàm private). Integration test nằm trong thư mục `tests/`, chỉ gọi được public API của crate như người dùng thật.',
        code: `#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn works() { assert_eq!(2 + 2, 4); }
    #[test]
    #[should_panic(expected = "negative")]
    fn rejects_negative() { panic!("negative"); }
}`,
        keyTakeaway: 'Chạy `cargo test -- --nocapture` để xem `println!`, hoặc `--test-threads=1` khi test dùng chung tài nguyên.',
      },
    ],
  },
  {
    chapterId: 12,
    summary: 'Kiến trúc CLI thực chiến qua `minigrep`: tách `main.rs` mỏng và `lib.rs` chứa logic dễ test.',
    mentalModel: 'Giữ `main.rs` chỉ làm 3 việc: đọc args/env, gọi `lib::run(config)`, và in lỗi ra `stderr` kèm exit code khác 0.',
    sections: [
      {
        heading: '12.1 Tách biệt Binary & Library',
        essence: 'Mọi logic phân tích cấu hình (`Config::build`) và xử lý nghiệp vụ (`run`, `search`) đặt ở `src/lib.rs` để viết unit test trực tiếp. `src/main.rs` chỉ gọi và dùng `eprintln!` + `process::exit(1)` khi có `Err`.',
        code: `if let Err(e) = minigrep::run(config) {
    eprintln!("Application error: {e}");
    std::process::exit(1);
}`,
        keyTakeaway: 'Luôn in lỗi bằng `eprintln!` (stderr) để không làm bẩn output chuẩn (stdout) khi người dùng redirect `>` ra file.',
      },
    ],
  },
  {
    chapterId: 13,
    summary: 'Lập trình hàm zero-cost: Closures (`Fn`, `FnMut`, `FnOnce`) và Iterators lười (lazy).',
    mentalModel: 'Iterator pipeline trong Rust biên dịch ra mã máy nhanh ngang (thậm chí nhanh hơn) vòng `for` viết tay vì bỏ được kiểm tra vượt biên từng bước.',
    sections: [
      {
        heading: '13.1 Closures & 3 Trait bắt biến môi trường',
        essence: 'Closure tự suy luận cách bắt biến từ ngữ cảnh theo mức tối thiểu: mượn `&T` (`Fn`), mượn `&mut T` (`FnMut`), hoặc chiếm quyền sở hữu (`FnOnce`, hoặc ép bằng từ khóa `move`).',
        keyTakeaway: 'Mọi `Fn` đều là `FnMut`, mọi `FnMut` đều là `FnOnce`.',
      },
      {
        heading: '13.2 Iterator là Lazy (Lười)',
        essence: 'Các **iterator adaptor** (`.map()`, `.filter()`, `.enumerate()`) không thực thi gì cho tới khi gặp **consuming adaptor** (`.collect()`, `.sum()`, `.for_each()`).',
        code: `let total: i32 = nums.iter().copied().filter(|&x| x > 0).map(|x| x * x).sum();`,
        keyTakeaway: 'Thấy warning `unused Map that must be used` là bạn đã tạo iterator nhưng quên gọi consumer.',
      },
    ],
  },
  {
    chapterId: 14,
    summary: 'Tối ưu Cargo cho dự án thực tế: release profile, doc comments (`///`), `pub use` làm phẳng API và Cargo Workspaces.',
    mentalModel: 'Tổ chức code bên trong cho developer dễ bảo trì, nhưng phơi bày public API phẳng và dễ dùng cho caller bằng `pub use`.',
    sections: [
      {
        heading: '14.1 Doc Tests & Public API với `pub use`',
        essence: 'Comment `///` tạo tài liệu HTML (`cargo doc --open`) và mọi khối code Rust bên trong tự động được chạy như test khi gõ `cargo test`! Dùng `pub use internal::Type;` ở gốc `lib.rs` để ẩn cấu trúc module nội bộ.',
        keyTakeaway: 'Workspace (`[workspace] members = [...]`) chia sẻ chung 1 `Cargo.lock` và thư mục `target/`, cực tốt cho dự án lớn nhiều crate.',
      },
    ],
  },
  {
    chapterId: 15,
    summary: 'Smart Pointers (`Deref`, `Drop`): `Box<T>`, `Rc<T>`, `RefCell<T>` và cách tránh memory leak do vòng tham chiếu (`Weak<T>`).',
    mentalModel: 'Chọn đúng con trỏ thông minh bằng 2 câu hỏi: Có nhiều chủ sở hữu không? Có cần sửa dữ liệu qua tham chiếu bất biến không?',
    sections: [
      {
        heading: '15.1 Bản đồ chọn nhanh Smart Pointer',
        essence: '- `Box<T>`: 1 chủ sở hữu, đưa dữ liệu lên heap (dùng cho kiểu đệ quy kích thước không biết trước hoặc trait object `Box<dyn T>`).\n- `Rc<T>`: nhiều chủ sở hữu (đếm tham chiếu, chỉ dùng trong **1 thread**).\n- `RefCell<T>`: Interior Mutability — dời kiểm tra mượn sang **runtime** (vi phạm sẽ panic!).',
        code: `use std::cell::RefCell;
use std::rc::Rc;
let shared = Rc::new(RefCell::new(vec![1, 2]));
shared.borrow_mut().push(3); // Nhả guard ngay sau câu lệnh này`,
        keyTakeaway: 'Giữ biến `let mut g = cell.borrow_mut();` quá dài rồi gọi `cell.borrow()` sẽ gây panic lúc chạy — hãy thu hẹp scope hoặc `drop(g)` sớm.',
      },
    ],
  },
  {
    chapterId: 16,
    summary: 'Fearless Concurrency: `thread::spawn`, `mpsc::channel`, `Arc<Mutex<T>>` và 2 marker trait `Send` / `Sync`.',
    mentalModel: 'Data race bị chặn đứng ngay tại compile-time nhờ hệ thống ownership + hai trait `Send` và `Sync`.',
    sections: [
      {
        heading: '16.1 Message Passing (Channel) & Shared State (`Arc<Mutex<T>>`)',
        essence: '`thread::spawn(move || ...)` yêu cầu closure sở hữu dữ liệu (`move`). Gửi dữ liệu giữa luồng dùng `mpsc::channel` (nhiều sender `tx.clone()`, 1 receiver). Chia sẻ trạng thái khả biến giữa nhiều luồng dùng `Arc<Mutex<T>>` (`Arc` là bản thread-safe của `Rc`).',
        code: `use std::sync::{Arc, Mutex};
let counter = Arc::new(Mutex::new(0));
let c = Arc::clone(&counter);
std::thread::spawn(move || { *c.lock().unwrap() += 1; }).join().unwrap();`,
        keyTakeaway: '`Send` = an toàn để chuyển quyền sở hữu sang thread khác; `Sync` = an toàn để nhiều thread cùng giữ `&T`. `Rc` không phải `Send`!',
      },
    ],
  },
  {
    chapterId: 17,
    summary: 'Lập trình bất đồng bộ (`async`/`await`): bản chất của `Future`, `Pin`, `Poll`, và hợp tác đa nhiệm (cooperative multitasking).',
    mentalModel: '`async fn` không chạy ngay khi gọi — nó chỉ trả về một máy trạng thái (`impl Future`) lười biếng, chỉ tiến bước khi runtime gọi `.poll()` tại các điểm `.await`.',
    sections: [
      {
        heading: '17.1 Future là Pull-based (Khác JS Promise)',
        essence: 'Khác Promise trong JavaScript (chạy ngay khi khởi tạo), `Future` trong Rust không làm gì cho tới khi được `.await` hoặc đưa vào executor (như Tokio). Mỗi điểm `.await` là nơi task có thể nhường CPU cho task khác.',
        code: `// Bản chất Future:
// enum Poll<T> { Ready(T), Pending }
// Khi Pending, Future phải đăng ký cx.waker() để báo runtime poll lại.`,
        keyTakeaway: 'KHÔNG gọi hàm chặn luồng (`std::thread::sleep`, `std::fs` nặng, giữ `std::sync::Mutex` qua `.await`) trong `async fn` — sẽ làm nghẽn toàn bộ worker thread của runtime!',
      },
    ],
  },
  {
    chapterId: 18,
    summary: 'Thiết kế hướng đối tượng kiểu Rust với Trait Objects (`dyn Trait`) và Pattern Matching nâng cao.',
    mentalModel: 'Dùng `enum` khi tập biến thể đã đóng (nhanh, compiler kiểm tra đủ nhánh); dùng `Box<dyn Trait>` khi cần mở rộng thêm kiểu mới từ bên ngoài.',
    sections: [
      {
        heading: '18.1 Static Dispatch (`impl/generic`) vs Dynamic Dispatch (`dyn Trait`)',
        essence: 'Generic tạo mã riêng cho từng kiểu (static dispatch, inline nhanh, nhưng `Vec<T>` chỉ chứa 1 kiểu). Trait object (`Vec<Box<dyn Draw>>`) dùng bảng ảo vtable (dynamic dispatch) để chứa nhiều kiểu khác nhau trong cùng một collection.',
        keyTakeaway: 'Kèm theo pattern nâng cao: destructuring struct/tuple, `..` bỏ phần còn lại, match guard `if`, và `@` để vừa khớp khoảng vừa giữ giá trị (`id @ 1..=10`).',
      },
    ],
  },
  {
    chapterId: 19,
    summary: 'Khối `unsafe` (5 siêu năng lực), trait nâng cao (Associated Types, Newtype, Fully Qualified Syntax) và chuyển đổi `From`/`TryFrom`.',
    mentalModel: '`unsafe` KHÔNG tắt borrow checker — nó chỉ mở khóa 5 thao tác mà compiler không tự chứng minh được, chuyển trách nhiệm chứng minh bất biến sang lập trình viên.',
    sections: [
      {
        heading: '19.1 Năm siêu năng lực của `unsafe` & Quy tắc bọc an toàn',
        essence: 'Trong `unsafe { ... }` bạn chỉ được thêm 5 quyền: (1) giải tham chiếu raw pointer (`*const T`, `*mut T`), (2) gọi hàm/method `unsafe` hoặc FFI, (3) đọc/ghi `static mut`, (4) triển khai `unsafe trait`, (5) truy cập field của `union`.',
        keyTakeaway: 'Luôn cô lập `unsafe` trong khối nhỏ nhất có thể và bọc ngoài bằng một hàm safe kiểm tra đủ điều kiện biên.',
      },
    ],
  },
  {
    chapterId: 20,
    summary: 'Metaprogramming trong Rust: Declarative Macros (`macro_rules!`) và Procedural Macros (`#[derive]`, attribute, function-like).',
    mentalModel: 'Macro viết code sinh ra code Rust hợp lệ ngay trước bước type-check — mạnh nhưng nên dùng sau khi hàm & trait không giải quyết gọn được.',
    sections: [
      {
        heading: '20.1 `macro_rules!` & Procedural Macros',
        essence: '`macro_rules!` khớp mẫu token (`$x:expr`, `$t:ty`, `$i:ident`) và lặp bằng `$( ... ),*`. Procedural macro chạy như 1 crate riêng nhận `TokenStream` đầu vào và trả `TokenStream` đầu ra (cách `#[derive(Serialize, Debug)]` hoạt động).',
        code: `macro_rules! pair {
    ($a:expr, $b:expr) => { ($a, $b) };
}`,
        keyTakeaway: 'Khi gặp lỗi biên dịch trong macro, chạy `cargo expand` (nếu cài) hoặc đọc kỹ span lỗi của `rustc` để thấy code sau khi mở rộng.',
      },
    ],
  },
  {
    chapterId: 21,
    summary: 'Tổng kết toàn bộ sách bằng dự án Multithreaded Web Server: `TcpListener`, HTTP thô, `ThreadPool`, và Graceful Shutdown.',
    mentalModel: 'Kết hợp Ownership + Trait Bounds (`FnOnce + Send + \'static`) + `Arc<Mutex<mpsc::Receiver>>` + `Drop` để xây hệ thống đồng thời không rò rỉ và không deadlock.',
    sections: [
      {
        heading: '21.1 Hai bẫy kinh điển của ThreadPool',
        essence: '(1) Dùng `while let Ok(job) = rx.lock().unwrap().recv()` giữ khóa `MutexGuard` suốt lúc chạy job -> biến server đa luồng thành đơn luồng! Phải gán `let job = rx.lock().unwrap().recv();` để thả khóa ngay trước khi chạy `job()`.\n(2) Trong `impl Drop for ThreadPool`, **phải `drop(self.sender.take())` TRƯỚC khi `join()`** các worker — nếu không worker sẽ chờ `recv()` mãi mãi (deadlock).',
        code: `impl Drop for ThreadPool {
    fn drop(&mut self) {
        drop(self.sender.take()); // Đóng kênh trước!
        for w in &mut self.workers {
            if let Some(h) = w.thread.take() { h.join().unwrap(); }
        }
    }
}`,
        keyTakeaway: 'Nắm trọn 2 bẫy này là bạn đã đủ tư duy hệ thống để kiểm soát AI khi làm backend/CLI/systems bằng Rust.',
      },
    ],
  },
];

export function theoryOf(chapterId: number): ChapterTheory | undefined {
  return CHAPTER_THEORY.find((t) => t.chapterId === chapterId);
}
