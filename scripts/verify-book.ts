import assert from 'node:assert/strict';
import { RUST_BOOK } from '../src/data/rustBook';
import { validateRustBook } from '../src/data/validateBook';

assert(RUST_BOOK.length === 21, `RUST_BOOK phải có 21 chương, đang có ${RUST_BOOK.length}`);
const errors = validateRustBook(RUST_BOOK);
assert(errors.length === 0, `RUST_BOOK không hợp lệ:\n- ${errors.join('\n- ')}`);
console.log(`verify-book: OK, ${RUST_BOOK.length} chương, id 1..21, url và rustlingsTopics hợp lệ.`);
