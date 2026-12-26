import type { Chapter, ChecklistItem } from '../types';

const BOOK = 'https://doc.rust-lang.org/book/';
const RUSTLINGS = 'https://github.com/rust-lang/rustlings';

/**
 * 21 chặng học theo The Rust Book.
 *
 * Chặng 1-16 và 21 trùng số chương của sách. Chặng 17-20 chia theo rustlings_mapping của lộ trình,
 * nên url trỏ tới đúng trang chứa nội dung đó và bookRef ghi vị trí thật trong mục lục sách.
 */
export const RUST_BOOK: Chapter[] = [
  {
    id: 1,
    title: 'Bắt đầu với Rust và Cargo',
    url: `${BOOK}ch01-00-getting-started.html`,
    bookRef: 'Chương 1',
    focus: 'rustc/cargo, sửa lỗi đầu tiên',
    objectives: [
      'Cài toolchain bằng rustup và kiểm tra rustc, cargo, rustfmt, clippy.',
      'Biên dịch Hello World bằng rustc rồi làm lại bằng cargo new và cargo run.',
      'Phân biệt cargo check, cargo build và cargo build --release.',
      'Đọc được cấu trúc một thông báo lỗi rustc: mã lỗi, vị trí, gợi ý help.',
    ],
    traps: [
      { code: 'E0423', title: 'Quên dấu ! khi gọi macro', detail: 'println("hi") báo "expected function, found macro". println! là macro nên phải có dấu !.' },
      { code: 'E0601', title: 'Không tìm thấy hàm main', detail: 'Binary crate cần fn main() ở gốc src/main.rs. Viết sai tên hoặc đặt nhầm vào module con đều gây lỗi này.' },
      { title: 'linker `link.exe` not found (Windows)', detail: 'Toolchain MSVC cần Visual Studio Build Tools với workload "Desktop development with C++". Đây là lỗi môi trường, không phải lỗi code.' },
    ],
    tips: [
      'Chạy rustc --explain E0423 để đọc giải thích đầy đủ của một mã lỗi ngay trong terminal.',
      'Dùng cargo check trong lúc viết: nhanh hơn build vì không sinh file thực thi.',
    ],
    rustlingsTopics: ['00_intro'],
    extraLinks: [
      { label: '1.1 Installation', url: `${BOOK}ch01-01-installation.html` },
      { label: '1.3 Hello, Cargo!', url: `${BOOK}ch01-03-hello-cargo.html` },
    ],
  },
  {
    id: 2,
    title: 'Lập trình trò chơi đoán số',
    url: `${BOOK}ch02-00-guessing-game-tutorial.html`,
    bookRef: 'Chương 2',
    focus: 'Sách: Guessing Game (rand, std::io, match)',
    objectives: [
      'Đọc input từ bàn phím bằng std::io::stdin().read_line.',
      'Thêm dependency rand vào Cargo.toml và hiểu vai trò của Cargo.lock.',
      'So sánh số bằng match với Ordering::Less, Greater, Equal.',
      'Xử lý input không phải số bằng match trên Result thay vì expect.',
    ],
    traps: [
      { code: 'E0308', title: 'So sánh String với số', detail: 'read_line trả về text. Phải chuyển kiểu: let guess: u32 = guess.trim().parse()... trước khi gọi cmp.' },
      { code: 'E0432', title: 'use rand::... nhưng chưa thêm crate', detail: 'Chạy cargo add rand hoặc khai báo trong [dependencies]. API của rand đổi tên hàm giữa các phiên bản lớn, hãy dùng đúng phiên bản sách ghi.' },
      { title: 'warning: unused Result that must be used', detail: 'read_line trả về Result. Bỏ qua nó là bỏ qua lỗi I/O, hãy gọi expect hoặc match.' },
    ],
    tips: [
      'read_line nối thêm vào chuỗi chứ không ghi đè: tạo String::new() mới trong mỗi vòng lặp.',
      'Trên Windows, Enter tạo ra \\r\\n. trim() loại cả hai ký tự.',
    ],
    rustlingsTopics: [],
    extraLinks: [{ label: 'Tài liệu std::io::Stdin', url: 'https://doc.rust-lang.org/std/io/struct.Stdin.html' }],
  },
  {
    id: 3,
    title: 'Các khái niệm lập trình cơ bản',
    url: `${BOOK}ch03-00-common-programming-concepts.html`,
    bookRef: 'Chương 3',
    focus: 'Biến, hàm, điều kiện, kiểu nguyên thủy',
    objectives: [
      'Dùng đúng let, let mut, const và shadowing.',
      'Nắm kiểu số, bool, char, tuple và array cùng cách truy cập phần tử.',
      'Phân biệt statement và expression, trả giá trị từ hàm không cần return.',
      'Viết if, loop, while, for, và dùng loop label khi lồng vòng lặp.',
    ],
    traps: [
      { code: 'E0384', title: 'Gán lại biến bất biến', detail: 'Biến mặc định là immutable. Thêm mut nếu thật sự cần thay đổi, hoặc dùng shadowing khi chỉ muốn biến đổi giá trị.' },
      { code: 'E0308', title: 'Dấu ; thừa ở cuối hàm', detail: 'x + 1; là statement nên hàm trả về (). Bỏ dấu ; để biểu thức cuối trở thành giá trị trả về.' },
      { code: 'E0308', title: 'if với giá trị không phải bool', detail: 'Rust không tự ép kiểu: if number phải viết thành if number != 0.' },
      { title: 'Tràn số nguyên', detail: 'Bản debug sẽ panic, bản release mặc định quay vòng. Dùng checked_add, wrapping_add hoặc saturating_add để nói rõ ý định.' },
    ],
    tips: [
      'Shadowing cho phép đổi kiểu của cùng một tên, còn mut thì không.',
      'Duyệt mảng bằng for x in arr để tránh lỗi chỉ số vượt biên.',
    ],
    rustlingsTopics: ['01_variables', '02_functions', '03_if', '04_primitive_types', 'quiz1'],
    extraLinks: [
      { label: '3.2 Data Types', url: `${BOOK}ch03-02-data-types.html` },
      { label: '3.5 Control Flow', url: `${BOOK}ch03-05-control-flow.html` },
    ],
  },
  {
    id: 4,
    title: 'Hiểu về Ownership',
    url: `${BOOK}ch04-00-understanding-ownership.html`,
    bookRef: 'Chương 4',
    focus: 'Ownership, move, borrow, mut ref',
    objectives: [
      'Phát biểu được 3 quy tắc ownership và thời điểm giá trị bị drop.',
      'Phân biệt move, clone và kiểu Copy.',
      'Áp dụng quy tắc mượn: nhiều &T hoặc đúng một &mut T tại một thời điểm.',
      'Dùng slice &str và &[T] để tham chiếu một phần dữ liệu.',
    ],
    traps: [
      { code: 'E0382', title: 'Dùng giá trị sau khi đã move', detail: 'Gán hoặc truyền String vào hàm sẽ chuyển quyền sở hữu. Hãy truyền &s nếu còn cần dùng, chỉ clone khi thật sự cần hai bản.' },
      { code: 'E0502', title: 'Mượn &mut khi còn &', detail: 'Tham chiếu bất biến còn sống tới lần dùng cuối cùng. Dời lần dùng đó lên trước khi mượn &mut.' },
      { code: 'E0499', title: 'Hai &mut cùng lúc', detail: 'Tách thành hai scope hoặc dùng xong tham chiếu thứ nhất rồi mới tạo tham chiếu thứ hai.' },
      { code: 'E0106', title: 'Trả về tham chiếu tới biến cục bộ', detail: 'Biến bị drop khi hàm kết thúc nên tham chiếu sẽ treo. Trả về giá trị sở hữu (String) thay cho &String.' },
    ],
    tips: [
      'Vẽ sơ đồ stack/heap cho từng dòng trước khi biên dịch, rồi đoán compiler sẽ báo gì.',
      'Tham số chỉ đọc nên là &str thay vì &String để nhận được cả hai.',
    ],
    rustlingsTopics: ['06_move_semantics'],
    extraLinks: [
      { label: '4.1 What is Ownership?', url: `${BOOK}ch04-01-what-is-ownership.html` },
      { label: '4.2 References and Borrowing', url: `${BOOK}ch04-02-references-and-borrowing.html` },
      { label: '4.3 The Slice Type', url: `${BOOK}ch04-03-slices.html` },
    ],
  },
  {
    id: 5,
    title: 'Tổ chức dữ liệu bằng Struct',
    url: `${BOOK}ch05-00-structs.html`,
    bookRef: 'Chương 5',
    focus: 'Struct, method, associated fn',
    objectives: [
      'Định nghĩa struct thường, tuple struct và unit struct.',
      'Viết method với &self, &mut self, self và biết khi nào chọn loại nào.',
      'Viết associated function như Rectangle::square và gọi bằng cú pháp ::.',
      'In struct bằng #[derive(Debug)], {:?}, {:#?} và dbg!.',
    ],
    traps: [
      { code: 'E0277', title: 'Struct chưa có Display hoặc Debug', detail: '{} cần Display, {:?} cần Debug. Thêm #[derive(Debug)] để in nhanh khi gỡ lỗi.' },
      { code: 'E0382', title: 'Struct update syntax làm move field', detail: '..user1 chuyển quyền sở hữu các field String chưa được ghi đè, sau đó không dùng được cả user1. Các field Copy riêng lẻ vẫn dùng được.' },
      { code: 'E0594', title: 'Sửa field của biến bất biến', detail: 'mut áp dụng cho toàn bộ instance, không cho từng field. Khai báo let mut user = ...' },
      { code: 'E0106', title: 'Field kiểu &str thiếu lifetime', detail: 'Giai đoạn này hãy dùng String trong struct, lifetime sẽ học ở chương 10.' },
    ],
    tips: [
      'dbg! nhận quyền sở hữu rồi trả lại giá trị: dùng dbg!(&rect) nếu không muốn move.',
      'Method nhận self (không có &) sẽ tiêu thụ instance, hợp cho các phép chuyển đổi.',
    ],
    rustlingsTopics: ['07_structs'],
    extraLinks: [{ label: '5.3 Methods', url: `${BOOK}ch05-03-method-syntax.html` }],
  },
  {
    id: 6,
    title: 'Enum và Pattern Matching',
    url: `${BOOK}ch06-00-enums.html`,
    bookRef: 'Chương 6',
    focus: 'Enum, Option, match, if let',
    objectives: [
      'Thiết kế enum có dữ liệu đi kèm từng variant.',
      'Dùng Option<T> thay cho null và lấy giá trị ra an toàn.',
      'Viết match đầy đủ mọi nhánh, dùng _ và biến bắt phần còn lại.',
      'Rút gọn bằng if let và let...else khi chỉ quan tâm một nhánh.',
    ],
    traps: [
      { code: 'E0004', title: 'match chưa đủ nhánh', detail: 'Compiler liệt kê đúng pattern còn thiếu. Ưu tiên ghi rõ từng variant hơn là thêm _, để khi enum đổi compiler còn nhắc.' },
      { code: 'E0277', title: 'Cộng Option<i8> với i8', detail: 'Option<T> là kiểu khác T. Phải xử lý None bằng match, unwrap_or hoặc map trước khi tính toán.' },
      { code: 'E0382', title: 'match làm move dữ liệu bên trong', detail: 'match opt { Some(s) => ... } lấy String ra khỏi opt. Dùng match &opt hoặc opt.as_ref() nếu còn cần opt.' },
    ],
    tips: [
      'if let gọn hơn nhưng mất kiểm tra đủ nhánh, hãy chọn có chủ đích.',
      'let...else giúp giữ luồng chính không bị thụt lề khi cần thoát sớm.',
    ],
    rustlingsTopics: ['08_enums', 'quiz2'],
    extraLinks: [
      { label: '6.2 The match Control Flow Construct', url: `${BOOK}ch06-02-match.html` },
      { label: '6.3 if let và let...else', url: `${BOOK}ch06-03-if-let.html` },
    ],
  },
  {
    id: 7,
    title: 'Package, Crate và Module',
    url: `${BOOK}ch07-00-managing-growing-projects-with-packages-crates-and-modules.html`,
    bookRef: 'Chương 7',
    focus: 'mod, pub, use, workspace',
    objectives: [
      'Phân biệt package, binary crate, library crate và module.',
      'Dùng đường dẫn tuyệt đối crate:: và tương đối self::, super::.',
      'Kiểm soát phạm vi truy cập bằng pub, pub(crate) và re-export bằng pub use.',
      'Tách module ra file riêng đúng quy ước src/foo.rs và src/foo/bar.rs.',
    ],
    traps: [
      { code: 'E0603', title: 'Hàm hoặc module là private', detail: 'pub mod chỉ mở module, từng item bên trong vẫn private cho tới khi có pub riêng.' },
      { code: 'E0583', title: 'Không tìm thấy file cho module', detail: 'mod foo; tìm src/foo.rs hoặc src/foo/mod.rs. Kiểm tra tên file và vị trí khai báo.' },
      { code: 'E0433', title: 'Đường dẫn không phân giải được', detail: 'Tạo file .rs là chưa đủ, phải khai báo mod ở crate root hoặc module cha.' },
      { code: 'E0616', title: 'Truy cập field private', detail: 'pub struct không tự mở các field. Thêm pub cho field hoặc cung cấp method truy cập.' },
    ],
    tips: [
      'mod khai báo cây module, use chỉ tạo tên tắt. Mỗi module chỉ mod một lần.',
      'Quy ước: use tới module cha của hàm (io::stdin), use thẳng tới struct và enum.',
    ],
    rustlingsTopics: ['10_modules'],
    extraLinks: [
      { label: '7.4 Từ khóa use', url: `${BOOK}ch07-04-bringing-paths-into-scope-with-the-use-keyword.html` },
      { label: '7.5 Tách module ra nhiều file', url: `${BOOK}ch07-05-separating-modules-into-different-files.html` },
      { label: '14.3 Cargo Workspaces', url: `${BOOK}ch14-03-cargo-workspaces.html` },
    ],
  },
  {
    id: 8,
    title: 'Các Collection thông dụng',
    url: `${BOOK}ch08-00-common-collections.html`,
    bookRef: 'Chương 8',
    focus: 'Vec, String/&str, HashMap',
    objectives: [
      'Tạo, thêm, duyệt và sửa Vec<T>, chọn giữa v[i] và v.get(i).',
      'Hiểu String là UTF-8 và khác biệt giữa bytes, chars.',
      'Ghép chuỗi bằng push_str, +, format! và biết ai sở hữu kết quả.',
      'Đếm tần suất bằng HashMap với entry().or_insert().',
    ],
    traps: [
      { code: 'E0502', title: 'push vào Vec khi đang giữ tham chiếu phần tử', detail: 'push có thể cấp phát lại bộ nhớ làm tham chiếu cũ treo. Dùng xong phần tử rồi mới push.' },
      { code: 'E0277', title: 'Truy cập String bằng chỉ số', detail: 's[0] không hợp lệ vì một ký tự có thể dài nhiều byte. Dùng s.chars().nth(0) hoặc slice theo byte.' },
      { code: 'E0382', title: 'insert vào HashMap làm move String', detail: 'map.insert(key, value) lấy quyền sở hữu cả hai. Clone hoặc dùng key sau khi lấy lại qua tham chiếu.' },
      { title: 'panic khi cắt giữa ký tự UTF-8', detail: 'Với tiếng Việt, &s[0..1] rất dễ panic. Dùng char_indices để tìm ranh giới hợp lệ.' },
    ],
    tips: [
      '*map.entry(word).or_insert(0) += 1 chỉ tra bảng băm một lần.',
      'v.get(i) trả Option, hợp khi chỉ số đến từ người dùng.',
    ],
    rustlingsTopics: ['05_vecs', '09_strings', '11_hashmaps'],
    extraLinks: [
      { label: '8.2 Strings', url: `${BOOK}ch08-02-strings.html` },
      { label: '8.3 Hash Maps', url: `${BOOK}ch08-03-hash-maps.html` },
    ],
  },
  {
    id: 9,
    title: 'Xử lý lỗi',
    url: `${BOOK}ch09-00-error-handling.html`,
    bookRef: 'Chương 9',
    focus: 'Option, Result, ?, custom error',
    objectives: [
      'Phân biệt lỗi không phục hồi được (panic!) và lỗi phục hồi được (Result).',
      'Truyền lỗi lên trên bằng toán tử ? trong hàm trả về Result hoặc Option.',
      'Viết kiểu lỗi riêng và chuyển đổi bằng From để ? tự hoạt động.',
      'Cho main trả về Result<(), Box<dyn Error>>.',
    ],
    traps: [
      { code: 'E0277', title: 'Dùng ? trong hàm trả về ()', detail: '? cần hàm trả về Result hoặc Option. Đổi chữ ký hàm, hoặc xử lý tại chỗ bằng match.' },
      { code: 'E0277', title: '? không chuyển được kiểu lỗi', detail: '? gọi From::from trên lỗi. Cần impl From<io::Error> for MyError, map_err, hoặc trả về Box<dyn Error>.' },
      { code: 'E0308', title: 'Trộn Option và Result với ?', detail: 'Hai kiểu này không tự chuyển qua lại. Dùng ok_or(...) để từ Option sang Result và .ok() cho chiều ngược lại.' },
    ],
    tips: [
      'expect("lý do vì sao không thể lỗi") cho người đọc sau biết giả định, tốt hơn unwrap().',
      'RUST_BACKTRACE=1 cho thấy chuỗi lời gọi dẫn tới panic.',
    ],
    rustlingsTopics: ['12_options', '13_error_handling'],
    extraLinks: [
      { label: '9.2 Recoverable Errors with Result', url: `${BOOK}ch09-02-recoverable-errors-with-result.html` },
      { label: '9.3 To panic! or Not to panic!', url: `${BOOK}ch09-03-to-panic-or-not-to-panic.html` },
    ],
  },
  {
    id: 10,
    title: 'Generic, Trait và Lifetime',
    url: `${BOOK}ch10-00-generics.html`,
    bookRef: 'Chương 10',
    focus: "Generic, trait bound, lifetime 'a",
    objectives: [
      'Viết hàm, struct và enum generic mà không lặp code.',
      'Định nghĩa trait có phương thức mặc định và implement cho kiểu của mình.',
      'Dùng trait bound, impl Trait và mệnh đề where.',
      'Đọc và ghi chú lifetime cho hàm trả về tham chiếu, struct chứa tham chiếu.',
    ],
    traps: [
      { code: 'E0369', title: 'So sánh hai giá trị kiểu T', detail: 'T chưa chắc có toán tử >. Thêm bound T: PartialOrd.' },
      { code: 'E0106', title: 'Thiếu lifetime specifier', detail: 'Hàm nhận hai &str và trả về &str thì compiler không biết kết quả mượn từ đâu. Ghi rõ fn longest<\'a>(x: &\'a str, y: &\'a str) -> &\'a str.' },
      { code: 'E0597', title: 'Giá trị không sống đủ lâu', detail: 'Lifetime chỉ mô tả quan hệ, không kéo dài tuổi thọ. Dời khai báo của giá trị ra scope ngoài.' },
      { code: 'E0117', title: 'Vi phạm orphan rule', detail: 'Không thể impl trait của crate khác cho kiểu của crate khác. Bọc kiểu đó trong một newtype.' },
    ],
    tips: [
      'Đừng vội thêm \'static khi compiler gợi ý, hãy hỏi trước: dữ liệu này nên thuộc về ai?',
      'Trả về giá trị sở hữu thường là cách gỡ rối lifetime đơn giản nhất.',
    ],
    rustlingsTopics: ['14_generics', '15_traits', '16_lifetimes', 'quiz3'],
    extraLinks: [
      { label: '10.2 Traits', url: `${BOOK}ch10-02-traits.html` },
      { label: '10.3 Lifetimes', url: `${BOOK}ch10-03-lifetime-syntax.html` },
    ],
  },
  {
    id: 11,
    title: 'Viết test tự động',
    url: `${BOOK}ch11-00-testing.html`,
    bookRef: 'Chương 11',
    focus: 'test, assert!, should_panic',
    objectives: [
      'Viết unit test với #[test], assert!, assert_eq!, assert_ne!.',
      'Kiểm tra panic bằng #[should_panic(expected = "...")].',
      'Viết test trả về Result để dùng được toán tử ?.',
      'Tách unit test trong #[cfg(test)] mod tests và integration test trong thư mục tests/.',
    ],
    traps: [
      { code: 'E0369', title: 'assert_eq! với struct chưa so sánh được', detail: 'assert_eq! cần PartialEq để so sánh và Debug để in khi sai. Thêm #[derive(Debug, PartialEq)].' },
      { code: 'E0425', title: 'Test không thấy hàm cần kiểm tra', detail: 'mod tests là module con, cần use super::*; để đưa item của module cha vào phạm vi.' },
      { title: 'Test chạy song song dùng chung trạng thái', detail: 'Các test ghi cùng một file có thể lúc đậu lúc rớt. Dùng file riêng cho từng test, hoặc tạm chạy cargo test -- --test-threads=1.' },
    ],
    tips: [
      'cargo test ten_test chạy test có tên khớp, cargo test -- --nocapture hiện println!.',
      'Integration test chỉ gọi được library crate: hãy giữ main.rs thật mỏng và đặt logic trong lib.rs.',
    ],
    rustlingsTopics: ['17_tests'],
    extraLinks: [{ label: '11.3 Test Organization', url: `${BOOK}ch11-03-test-organization.html` }],
  },
  {
    id: 12,
    title: 'Dự án I/O: minigrep',
    url: `${BOOK}ch12-00-an-io-project.html`,
    bookRef: 'Chương 12',
    focus: 'Sách: minigrep, tách lib.rs',
    objectives: [
      'Đọc tham số dòng lệnh bằng std::env::args và nội dung file bằng fs::read_to_string.',
      'Tách Config, hàm run và logic tìm kiếm ra khỏi main.rs.',
      'Phát triển hàm search theo TDD: viết test hỏng trước.',
      'Dùng biến môi trường IGNORE_CASE và in lỗi ra stderr bằng eprintln!.',
    ],
    traps: [
      { code: 'E0106', title: 'search trả về Vec<&str> thiếu lifetime', detail: "Kết quả mượn từ contents chứ không phải query: fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str>." },
      { title: 'index out of bounds khi thiếu tham số', detail: 'args[0] là tên chương trình, tham số thật bắt đầu từ 1. Kiểm tra độ dài và trả Err thay vì để panic.' },
      { code: 'E0133', title: 'env::set_var trong edition 2024', detail: 'set_var là unsafe từ edition 2024 do có thể gây data race. Khi test, hãy truyền ignore_case làm tham số thay vì sửa biến môi trường.' },
    ],
    tips: [
      'Thử minigrep to poem.txt > output.txt: lỗi vẫn phải hiện trên màn hình nhờ stderr.',
      'process::exit với mã khác 0 giúp script và CI biết chương trình thất bại.',
    ],
    rustlingsTopics: [],
    extraLinks: [
      { label: '12.3 Tách module và xử lý lỗi', url: `${BOOK}ch12-03-improving-error-handling-and-modularity.html` },
      { label: '12.4 TDD cho hàm search', url: `${BOOK}ch12-04-testing-the-librarys-functionality.html` },
    ],
  },
  {
    id: 13,
    title: 'Closure và Iterator',
    url: `${BOOK}ch13-00-functional-features.html`,
    bookRef: 'Chương 13',
    focus: 'Closure, map, filter, collect, fold',
    objectives: [
      'Viết closure và phân biệt Fn, FnMut, FnOnce theo cách bắt biến.',
      'Phân biệt iter(), iter_mut() và into_iter().',
      'Nối chuỗi map, filter, fold, sum, collect thay cho vòng lặp thủ công.',
      'Implement Iterator cho kiểu của mình chỉ với hàm next.',
    ],
    traps: [
      { title: 'Iterator lười: map không chạy', detail: 'warning "iterators are lazy and do nothing unless consumed". Cần collect, for hoặc một phương thức tiêu thụ khác ở cuối.' },
      { code: 'E0283', title: 'collect không biết tạo kiểu gì', detail: 'Ghi rõ đích: let v: Vec<_> = ...collect() hoặc collect::<Vec<_>>().' },
      { code: 'E0382', title: 'Dùng Vec sau into_iter', detail: 'into_iter() và for x in v lấy quyền sở hữu v. Dùng v.iter() hoặc for x in &v để chỉ mượn.' },
      { code: 'E0373', title: 'Closure sống lâu hơn biến nó mượn', detail: 'Thêm move để chuyển quyền sở hữu vào closure, thường gặp khi trả về closure hoặc tạo thread.' },
    ],
    tips: [
      'collect::<Result<Vec<_>, _>>() dừng ở lỗi đầu tiên, rất tiện khi parse nhiều dòng.',
      'filter_map gộp lọc và chuyển đổi làm một bước.',
    ],
    rustlingsTopics: ['18_iterators'],
    extraLinks: [
      { label: '13.1 Closures', url: `${BOOK}ch13-01-closures.html` },
      { label: '13.2 Iterators', url: `${BOOK}ch13-02-iterators.html` },
    ],
  },
  {
    id: 14,
    title: 'Cargo nâng cao và crates.io',
    url: `${BOOK}ch14-00-more-about-cargo.html`,
    bookRef: 'Chương 14',
    focus: 'Cargo.toml, features, release profile, workspace',
    objectives: [
      'Tùy chỉnh [profile.dev] và [profile.release] (opt-level, lto, strip).',
      'Viết tài liệu bằng /// có ví dụ chạy được qua cargo test --doc.',
      'Chia dự án thành workspace nhiều crate dùng chung Cargo.lock.',
      'Khai báo features để bật tắt chức năng và dependency tùy chọn.',
    ],
    traps: [
      { title: 'Profile đặt trong crate con bị bỏ qua', detail: 'Cargo chỉ đọc [profile.*] ở Cargo.toml gốc của workspace và in cảnh báo nếu gặp ở crate con.' },
      { code: 'E0432', title: 'Dùng dependency của crate khác trong workspace', detail: 'Mỗi crate phải tự khai báo dependency của mình, dù cả workspace dùng chung Cargo.lock.' },
      { title: 'Features cộng dồn', detail: 'Khi nhiều crate cùng dùng một dependency, Cargo gộp mọi feature được bật. Feature chỉ nên thêm chức năng, không nên loại trừ lẫn nhau.' },
    ],
    tips: [
      'cargo publish là vĩnh viễn: yank chỉ chặn dự án mới dùng phiên bản đó. Thử cargo publish --dry-run trước.',
      'cargo tree -d liệt kê các dependency bị trùng nhiều phiên bản.',
    ],
    rustlingsTopics: [],
    extraLinks: [
      { label: '14.1 Release Profiles', url: `${BOOK}ch14-01-release-profiles.html` },
      { label: '14.3 Workspaces', url: `${BOOK}ch14-03-cargo-workspaces.html` },
      { label: 'Cargo Book: Features', url: 'https://doc.rust-lang.org/cargo/reference/features.html' },
    ],
  },
  {
    id: 15,
    title: 'Smart Pointer',
    url: `${BOOK}ch15-00-smart-pointers.html`,
    bookRef: 'Chương 15',
    focus: 'Box, Rc, Arc, Cow',
    objectives: [
      'Dùng Box<T> cho kiểu đệ quy và dữ liệu lớn trên heap.',
      'Hiểu Deref, deref coercion và Drop.',
      'Chia sẻ quyền sở hữu bằng Rc<T> trong một thread và Arc<T> giữa nhiều thread.',
      'Dùng RefCell<T> khi cần interior mutability, Cow<T> khi muốn tránh clone không cần thiết.',
    ],
    traps: [
      { code: 'E0072', title: 'Kiểu đệ quy có kích thước vô hạn', detail: 'enum List { Cons(i32, List) } không tính được kích thước. Bọc phần đệ quy trong Box<List>.' },
      { code: 'E0596', title: 'Sửa dữ liệu bên trong Rc', detail: 'Rc<T> chỉ cho mượn bất biến. Dùng Rc<RefCell<T>> hoặc Rc::make_mut.' },
      { code: 'E0040', title: 'Gọi trực tiếp value.drop()', detail: 'Rust cấm gọi tay để tránh giải phóng hai lần. Dùng std::mem::drop(value), tức drop(value).' },
      { title: 'already borrowed: BorrowMutError', detail: 'RefCell dời việc kiểm tra mượn sang lúc chạy. Giữ borrow_mut() trong scope ngắn nhất có thể.' },
    ],
    tips: [
      'Viết Rc::clone(&a) thay cho a.clone() để người đọc biết chỉ tăng bộ đếm.',
      'Vòng tham chiếu Rc gây rò rỉ bộ nhớ: con trỏ ngược từ con về cha nên là Weak<T>.',
    ],
    rustlingsTopics: ['19_smart_pointers'],
    extraLinks: [
      { label: '15.5 RefCell và Interior Mutability', url: `${BOOK}ch15-05-interior-mutability.html` },
      { label: 'Tài liệu std::borrow::Cow', url: 'https://doc.rust-lang.org/std/borrow/enum.Cow.html' },
    ],
  },
  {
    id: 16,
    title: 'Concurrency không sợ hãi',
    url: `${BOOK}ch16-00-concurrency.html`,
    bookRef: 'Chương 16',
    focus: 'thread::spawn, Mutex, mpsc',
    objectives: [
      'Tạo thread bằng thread::spawn và chờ kết quả bằng join.',
      'Truyền dữ liệu giữa thread bằng channel mpsc, dùng nhiều producer.',
      'Chia sẻ trạng thái bằng Arc<Mutex<T>>.',
      'Giải thích vai trò của Send và Sync.',
    ],
    traps: [
      { code: 'E0373', title: 'Closure của thread mượn biến cục bộ', detail: 'Thread có thể sống lâu hơn hàm gọi. Thêm move, hoặc dùng thread::scope nếu muốn mượn an toàn.' },
      { code: 'E0277', title: 'Rc không gửi được giữa thread', detail: 'Rc không có Send vì bộ đếm không nguyên tử. Đổi sang Arc.' },
      { code: 'E0382', title: 'Dùng giá trị sau khi tx.send', detail: 'send chuyển quyền sở hữu sang bên nhận, nhờ đó không thể có data race.' },
      { title: 'Vòng lặp nhận không bao giờ kết thúc', detail: 'for x in rx chỉ dừng khi mọi Sender đã bị drop. Nhớ drop(tx) bản gốc sau khi đã clone.' },
    ],
    tips: [
      'MutexGuard mở khóa khi bị drop: dùng khối { } để thu hẹp thời gian giữ khóa.',
      'Rust chặn data race nhưng không chặn deadlock. Luôn khóa nhiều Mutex theo cùng một thứ tự.',
    ],
    rustlingsTopics: ['20_threads'],
    extraLinks: [
      { label: '16.2 Message Passing', url: `${BOOK}ch16-02-message-passing.html` },
      { label: '16.3 Shared-State Concurrency', url: `${BOOK}ch16-03-shared-state.html` },
    ],
  },
  {
    id: 17,
    title: 'Async/Await và Trait Object',
    url: `${BOOK}ch17-00-async-await.html`,
    bookRef: 'Chương 17 và 18',
    focus: 'trpl/tokio: async/await, Future, Trait Objects',
    objectives: [
      'Hiểu Future là lười, chỉ chạy khi được await hoặc giao cho runtime.',
      'Chạy nhiều tác vụ đồng thời bằng join, select và channel bất đồng bộ của trpl.',
      'Phân biệt khi nào dùng thread, khi nào dùng async.',
      'Dùng Box<dyn Trait> để chứa nhiều kiểu khác nhau và so sánh với generic.',
    ],
    traps: [
      { code: 'E0728', title: 'await ngoài ngữ cảnh async', detail: '.await chỉ dùng được trong async fn hoặc khối async. Đưa code vào trpl::block_on hoặc hàm async.' },
      { code: 'E0752', title: 'fn main không thể là async', detail: 'Cần một runtime khởi động future gốc: trpl::block_on trong sách, hoặc #[tokio::main] khi dùng tokio.' },
      { title: 'warning: futures do nothing unless you .await', detail: 'Gọi async fn mới chỉ tạo future. Thiếu .await thì thân hàm không chạy dòng nào.' },
      { code: 'E0038', title: 'Trait không dùng được với dyn', detail: 'Trait có phương thức generic hoặc trả về Self thì không tạo được trait object. Tách phương thức đó ra hoặc thêm where Self: Sized.' },
    ],
    tips: [
      'Không giữ std::sync::MutexGuard qua điểm .await: future sẽ mất Send và dễ deadlock.',
      'Đừng chạy việc nặng CPU trong async task, hãy dùng tokio::task::spawn_blocking.',
    ],
    rustlingsTopics: [],
    extraLinks: [
      { label: '17.1 Futures and the Async Syntax', url: `${BOOK}ch17-01-futures-and-syntax.html` },
      { label: '17.6 Futures, Tasks, and Threads', url: `${BOOK}ch17-06-futures-tasks-threads.html` },
      { label: '18.2 Trait Objects', url: `${BOOK}ch18-02-trait-objects.html` },
    ],
  },
  {
    id: 18,
    title: 'Pattern và Matching chuyên sâu',
    url: `${BOOK}ch19-00-patterns.html`,
    bookRef: 'Chương 19',
    focus: 'Destructuring, guard, @ bindings',
    objectives: [
      'Kể được mọi vị trí dùng pattern: match, if let, while let, for, let, tham số hàm.',
      'Phân biệt pattern refutable và irrefutable.',
      'Destructure struct, enum, tuple lồng nhau, bỏ qua phần thừa bằng _ và ..',
      'Dùng match guard, khoảng giá trị ..= và @ để vừa kiểm tra vừa giữ giá trị.',
    ],
    traps: [
      { code: 'E0005', title: 'Pattern refutable trong let', detail: 'let Some(x) = opt; bỏ sót None. Dùng let...else hoặc if let.' },
      { code: 'E0027', title: 'Destructure struct thiếu field', detail: 'Phải liệt kê đủ field hoặc thêm .. để bỏ qua phần còn lại.' },
      { title: 'Biến trong nhánh match che biến bên ngoài', detail: 'Some(y) tạo biến y mới chứ không so sánh với y đang có. Muốn so sánh thì viết Some(n) if n == y.' },
      { title: 'Guard áp dụng cho cả cụm |', detail: '4 | 5 | 6 if ok nghĩa là (4 | 5 | 6) if ok, không phải chỉ riêng số 6.' },
    ],
    tips: [
      '_ không bind nên không move, còn _x vẫn bind và có thể move giá trị.',
      'id @ 3..=7 vừa kiểm tra khoảng vừa cho dùng id trong nhánh.',
    ],
    rustlingsTopics: [],
    extraLinks: [
      { label: '19.2 Refutability', url: `${BOOK}ch19-02-refutability.html` },
      { label: '19.3 Pattern Syntax', url: `${BOOK}ch19-03-pattern-syntax.html` },
    ],
  },
  {
    id: 19,
    title: 'Unsafe Rust và chuyển đổi kiểu',
    url: `${BOOK}ch20-01-unsafe-rust.html`,
    bookRef: 'Mục 20.1 đến 20.4',
    focus: 'unsafe, From/Into/TryFrom',
    objectives: [
      'Kể được 5 việc chỉ unsafe mới làm được và những gì compiler vẫn kiểm tra.',
      'Bọc code unsafe trong API an toàn, ghi rõ điều kiện bằng chú thích SAFETY.',
      'Chuyển đổi kiểu bằng From, Into, TryFrom, FromStr và AsRef.',
      'Dùng Clippy thường xuyên và hiểu lý do phía sau từng gợi ý.',
    ],
    traps: [
      { code: 'E0133', title: 'Gọi hàm unsafe ngoài khối unsafe', detail: 'Dereference con trỏ thô và gọi unsafe fn phải nằm trong unsafe { }. Giữ khối này nhỏ nhất có thể.' },
      { code: 'E0277', title: 'Dùng into() khi chưa có From', detail: 'Hãy implement From, Into sẽ có sẵn miễn phí. Implement Into trực tiếp là làm ngược.' },
      { title: 'as cắt cụt giá trị trong im lặng', detail: '300_i32 as u8 cho ra 44. Dùng u8::try_from(x) để nhận Err khi vượt khoảng.' },
      { title: 'extern block trong edition 2024', detail: 'Phải viết unsafe extern "C" { ... }, có thể đánh dấu từng hàm là safe hoặc unsafe.' },
    ],
    tips: [
      'cargo clippy -- -D warnings biến mọi gợi ý thành lỗi, hợp để chạy trong CI.',
      'Chạy cargo miri test (cần nightly) để phát hiện undefined behavior trong code unsafe.',
    ],
    rustlingsTopics: ['22_clippy', '23_conversions'],
    extraLinks: [
      { label: '20.2 Advanced Traits', url: `${BOOK}ch20-02-advanced-traits.html` },
      { label: '20.3 Advanced Types', url: `${BOOK}ch20-03-advanced-types.html` },
      { label: 'Tài liệu std::convert', url: 'https://doc.rust-lang.org/std/convert/index.html' },
    ],
  },
  {
    id: 20,
    title: 'Macro',
    url: `${BOOK}ch20-05-macros.html`,
    bookRef: 'Mục 20.5',
    focus: 'macro_rules!, declarative macros',
    objectives: [
      'Phân biệt macro và hàm: macro sinh code lúc biên dịch, nhận số tham số tùy ý.',
      'Viết macro_rules! với các fragment expr, ident, ty, tt.',
      'Dùng lặp $( ... ),* và cho phép dấu phẩy cuối bằng $(,)?.',
      'Nhận biết ba loại procedural macro: derive, attribute, function-like.',
    ],
    traps: [
      { title: 'cannot find macro in this scope', detail: 'macro_rules! có hiệu lực theo thứ tự văn bản: định nghĩa trước khi dùng. Dùng từ module hoặc crate khác thì cần #[macro_export] hoặc #[macro_use].' },
      { title: 'no rules expected the token', detail: 'Không có nhánh nào khớp input. Kiểm tra dấu phẩy, dấu chấm phẩy và thứ tự nhánh, nhánh cụ thể đặt trước.' },
      { title: 'Biểu thức bị tính nhiều lần', detail: 'Dùng $x hai lần trong thân macro thì biểu thức chạy hai lần. Gán vào biến trước: let value = $x;' },
    ],
    tips: [
      'cargo expand (cài bằng cargo install cargo-expand) cho xem code sau khi macro mở rộng.',
      'Nếu một hàm generic làm được thì đừng viết macro.',
    ],
    rustlingsTopics: ['21_macros'],
    extraLinks: [
      { label: 'Rust Reference: Macros By Example', url: 'https://doc.rust-lang.org/reference/macros-by-example.html' },
    ],
  },
  {
    id: 21,
    title: 'Dự án cuối: Web Server đa luồng',
    url: `${BOOK}ch21-00-final-project-a-web-server.html`,
    bookRef: 'Chương 21',
    focus: 'Sách: TcpListener, ThreadPool, Drop',
    objectives: [
      'Lắng nghe TCP bằng TcpListener, đọc request và trả response HTTP hợp lệ.',
      'Tự xây ThreadPool với Worker, channel và Arc<Mutex<Receiver>>.',
      'Truyền closure dạng Box<dyn FnOnce() + Send + \'static> tới worker.',
      'Dừng server êm: drop sender rồi join từng worker trong Drop.',
    ],
    traps: [
      { code: 'E0382', title: 'Đưa một Receiver cho nhiều worker', detail: 'mpsc chỉ có một consumer. Bọc Receiver trong Arc<Mutex<...>> rồi clone Arc cho từng worker.' },
      { code: 'E0507', title: 'Move JoinHandle ra khỏi &mut self', detail: 'join cần quyền sở hữu. Dùng self.workers.drain(..) hoặc Option::take để lấy handle ra.' },
      { title: 'while let giữ khóa quá lâu', detail: 'while let Ok(job) = rx.lock().unwrap().recv() giữ guard suốt lúc chạy job, làm mất tính song song. Dùng let job = rx.lock().unwrap().recv(); trong loop.' },
      { title: 'Server treo khi tắt', detail: 'Worker đang chờ recv() sẽ không thoát nếu sender còn sống. Phải drop sender trước khi join.' },
    ],
    tips: [
      'Header HTTP kết thúc bằng \\r\\n\\r\\n, và Content-Length tính theo byte chứ không theo ký tự.',
      'Thêm route /sleep để tự kiểm chứng: một request chậm không được chặn request khác.',
    ],
    rustlingsTopics: [],
    extraLinks: [
      { label: '21.2 Multithreaded Server', url: `${BOOK}ch21-02-multithreaded.html` },
      { label: '21.3 Graceful Shutdown and Cleanup', url: `${BOOK}ch21-03-graceful-shutdown-and-cleanup.html` },
    ],
  },
];

export function rustlingsUrl(topic: string): string {
  return topic.startsWith('quiz')
    ? `${RUSTLINGS}/blob/main/exercises/quizzes/${topic}.rs`
    : `${RUSTLINGS}/tree/main/exercises/${topic}`;
}

const NO_AI_ITEMS: ChecklistItem[] = [
  { id: 'noai-autocomplete', label: 'Đã tắt AI và inline autocomplete trong editor' },
  { id: 'noai-typed', label: 'Tự gõ tay toàn bộ ví dụ trong chương, không copy' },
  { id: 'noai-rustc', label: 'Tự đọc hết lỗi rustc và đoán nguyên nhân trước khi tra cứu' },
];

export function chapterChecklist(chapter: Chapter): ChecklistItem[] {
  const exercises: ChecklistItem[] = chapter.rustlingsTopics.map((topic) => ({
    id: `rustlings:${topic}`,
    label: `Hoàn thành rustlings ${topic}`,
    url: rustlingsUrl(topic),
  }));
  if (exercises.length === 0) {
    exercises.push({ id: 'book-practice', label: 'Tự viết lại ví dụ chính của chương từ trang trắng, không nhìn sách' });
  }
  return [...NO_AI_ITEMS, ...exercises];
}
