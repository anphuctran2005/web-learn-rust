import { describe, expect, it, vi } from 'vitest';
import { challengeOf } from '../data/challenges';
import { extractErrorCodes, runChallengeOnPlayground } from './rustPlayground';

describe('rustPlayground', () => {
  it('tách được mã lỗi rustc không trùng lặp', () => {
    const stderr = 'error[E0382]: borrow of moved value\nerror[E0502]: cannot borrow\nerror[E0382]: again';
    expect(extractErrorCodes(stderr)).toEqual(['E0382', 'E0502']);
  });

  it('trả về ok=true khi Rust Playground báo success', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, stdout: 'PASS: Ch1\n', stderr: '' }),
    });
    const res = await runChallengeOnPlayground('fn greeting(name: &str) -> String { format!("Hello, {}!", name) }', challengeOf(1)!, {
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(res.ok).toBe(true);
    expect(res.stdout).toContain('PASS: Ch1');
    expect(res.errorCodes).toEqual([]);
  });

  it('xử lý lỗi mạng an toàn không ném exception', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const res = await runChallengeOnPlayground('fn main() {}', challengeOf(1)!, {
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(res.ok).toBe(false);
    expect(res.networkError).toBe(true);
    expect(res.stderr).toContain('play.rust-lang.org');
  });
});
