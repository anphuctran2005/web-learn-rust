import type { ChapterChallenge } from '../types';

export const PLAYGROUND_URL = 'https://play.rust-lang.org/execute';
export const DEFAULT_TIMEOUT_MS = 15000;

export interface PlaygroundResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  errorCodes: string[];
  timedOut?: boolean;
  networkError?: boolean;
}

interface PlaygroundApiResponse {
  success?: boolean;
  stdout?: string;
  stderr?: string;
  error?: string;
}

const ERROR_CODE_RE = /error\[(E\d{4})\]/g;

export function extractErrorCodes(stderr: string): string[] {
  const found = new Set<string>();
  let match: RegExpExecArray | null;
  ERROR_CODE_RE.lastIndex = 0;
  while ((match = ERROR_CODE_RE.exec(stderr)) !== null) {
    if (match[1]) found.add(match[1]);
  }
  return [...found];
}

export function buildExecutableSource(userCode: string, challenge: ChapterChallenge): string {
  return `${userCode.trimEnd()}\n\n// --- Bộ kiểm chứng tự động (${challenge.id}) ---\n${challenge.testHarness.trimStart()}\n`;
}

export function playgroundShareUrl(code: string): string {
  const params = new URLSearchParams({
    version: 'stable',
    mode: 'debug',
    edition: '2021',
    code,
  });
  return `https://play.rust-lang.org/?${params.toString()}`;
}

export async function runChallengeOnPlayground(
  userCode: string,
  challenge: ChapterChallenge,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<PlaygroundResult> {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  const code = buildExecutableSource(userCode, challenge);

  try {
    const response = await fetchImpl(PLAYGROUND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        channel: 'stable',
        mode: 'debug',
        edition: '2021',
        crateType: 'bin',
        tests: Boolean(challenge.runAsTests),
        code,
        backtrace: false,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        stdout: '',
        stderr: `Rust Playground trả về HTTP ${response.status}. Hãy thử lại sau vài giây.`,
        errorCodes: [],
        networkError: true,
      };
    }

    const data = (await response.json()) as PlaygroundApiResponse;
    if (data.error) {
      return {
        ok: false,
        stdout: '',
        stderr: data.error,
        errorCodes: extractErrorCodes(data.error),
      };
    }

    const stdout = data.stdout ?? '';
    const stderr = data.stderr ?? '';
    return {
      ok: Boolean(data.success),
      stdout,
      stderr,
      errorCodes: extractErrorCodes(stderr),
    };
  } catch (err) {
    const aborted = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      stdout: '',
      stderr: aborted
        ? 'Quá thời gian chờ (15s) — kiểm tra vòng lặp vô hạn / deadlock hoặc kết nối mạng.'
        : 'Không kết nối được tới Rust Playground (play.rust-lang.org). Kiểm tra mạng hoặc dùng tạm nút "Ghi nợ bản chất" để học tiếp.',
      errorCodes: [],
      timedOut: aborted,
      networkError: !aborted,
    };
  } finally {
    globalThis.clearTimeout(timer);
  }
}
