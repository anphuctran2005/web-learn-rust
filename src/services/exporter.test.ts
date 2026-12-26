import { describe, expect, it } from 'vitest';
import { PROJECTS } from '../data/projects';
import { exportJson, exportMarkdown, parseImport } from './exporter';
import { completePomodoro, createEmptyProgress, toggleProjectStep, updateChapter } from './progress';

const NOW = new Date('2026-03-10T09:00:00.000Z');

function sample() {
  const project = PROJECTS[0]!;
  let p = updateChapter(createEmptyProgress(), 4, {
    status: 'done',
    checklist: { 'noai-typed': true },
    notes: 'Mượn & "trả" — dấu tiếng Việt\ndòng 2',
    snippet: 'let s = "```";\nprintln!("{s}");',
  }, NOW);
  p = toggleProjectStep(p, project.id, project.steps[0]!.id, NOW);
  return completePomodoro(p, NOW);
}

describe('JSON backup', () => {
  it('export rồi import khôi phục nguyên vẹn', () => {
    const p = sample();
    expect(parseImport(exportJson(p, NOW))).toEqual({ ok: true, progress: p });
  });
  it('nhận cả nội dung thô của rust-progress.json', () => {
    const p = sample();
    expect(parseImport(JSON.stringify(p))).toEqual({ ok: true, progress: p });
  });
  it.each(['', 'abc', '[]', '{"app":"khác"}'])('từ chối file không hợp lệ: %j', (text) => {
    expect(parseImport(text)).toMatchObject({ ok: false });
  });
});

describe('Markdown', () => {
  const md = exportMarkdown(sample(), NOW);

  it('có tiến độ tổng, đủ 21 chương và 4 dự án', () => {
    expect(md).toContain('1/21');
    expect(md.match(/^\| \d+ \|/gm)).toHaveLength(21);
    for (const project of PROJECTS) expect(md).toContain(project.title);
  });
  it('có ghi chú nhiều dòng và trạng thái bước dự án', () => {
    expect(md).toContain('Mượn & "trả" — dấu tiếng Việt\ndòng 2');
    expect(md).toContain(`- [x] ${PROJECTS[0]!.steps[0]!.title}`);
    expect(md).toContain(`- [ ] ${PROJECTS[0]!.steps[1]!.title}`);
  });
  it('snippet chứa ``` được bọc bằng fence dài hơn', () => {
    expect(md).toContain('````rust\nlet s = "```";');
  });
});
