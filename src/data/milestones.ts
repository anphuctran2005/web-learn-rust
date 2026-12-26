import type { Milestone } from '../types';

export const MILESTONES: Milestone[] = [
  {
    id: 'foundation',
    title: 'Nền tảng',
    goal: 'Đọc hiểu lỗi compiler và làm chủ ownership.',
    chapterIds: [1, 2, 3, 4, 5, 6],
    projectIds: ['guessing-game'],
    weeks: [
      { week: 1, title: 'Cargo, cú pháp và trò chơi đầu tiên', chapterIds: [1, 2, 3], projectId: 'guessing-game' },
      { week: 2, title: 'Ownership, struct và enum', chapterIds: [4, 5, 6] },
    ],
  },
  {
    id: 'core',
    title: 'Công cụ cốt lõi',
    goal: 'Tổ chức module, xử lý lỗi, trừu tượng hóa và viết test.',
    chapterIds: [7, 8, 9, 10, 11],
    projectIds: [],
    weeks: [
      { week: 3, title: 'Module, collection và xử lý lỗi', chapterIds: [7, 8, 9] },
      { week: 4, title: 'Generic, trait, lifetime và test', chapterIds: [10, 11] },
    ],
  },
  {
    id: 'cli',
    title: 'Công cụ dòng lệnh',
    goal: 'Tự viết CLI hoàn chỉnh theo phong cách ripgrep.',
    chapterIds: [12, 13, 14, 15],
    projectIds: ['minigrep', 'task-cli'],
    weeks: [
      { week: 5, title: 'minigrep, closure và iterator', chapterIds: [12, 13], projectId: 'minigrep' },
      { week: 6, title: 'Cargo nâng cao và smart pointer', chapterIds: [14, 15], projectId: 'task-cli' },
    ],
  },
  {
    id: 'systems',
    title: 'Lập trình hệ thống',
    goal: 'Xử lý đồng thời, async, unsafe và dựng server đa luồng.',
    chapterIds: [16, 17, 18, 19, 20, 21],
    projectIds: ['web-server'],
    weeks: [
      { week: 7, title: 'Thread, async và pattern', chapterIds: [16, 17, 18] },
      { week: 8, title: 'Unsafe, macro và web server', chapterIds: [19, 20, 21], projectId: 'web-server' },
    ],
  },
];

export function milestoneOf(chapterId: number): Milestone | undefined {
  return MILESTONES.find((m) => m.chapterIds.includes(chapterId));
}
