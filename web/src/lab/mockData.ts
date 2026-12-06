import type { Book, Chapter, GenrePack, ScriptLine, StudioSettings } from '../lib/api';

export const MOCK_GENRES: GenrePack[] = [
  { id: 'wuxia_xianxia', name: '仙侠武侠', default_narrator: '旁白', description: '仙侠武侠风格' },
  { id: 'western_fantasy', name: '西方魔幻', default_narrator: '旁白', description: '西方魔幻风格' },
  { id: 'horror_suspense', name: '惊悚悬疑', default_narrator: '旁白', description: '惊悚悬疑风格' },
];

export const MOCK_BOOKS: Book[] = [
  { id: 1, title: '孤城雪夜', author: '青崖', genre: 'wuxia_xianxia', total_chapters: 2033, ready_chapters: 12 },
  { id: 2, title: '星穹静默带', author: '陆沉', genre: 'western_fantasy', total_chapters: 1498, ready_chapters: 5 },
  { id: 3, title: '雾港旧钟楼', author: '沈砚', genre: 'horror_suspense', total_chapters: 1603, ready_chapters: 8 },
];

export const MOCK_CHAPTERS: Chapter[] = [
  { id: 101, book_id: 1, chapter_index: 1, title: '第一节：纵身亡魔心仍不悔', status: 'ready', progress: 100, duration_sec: 729 },
  { id: 102, book_id: 1, chapter_index: 2, title: '第二节：逆光阴五百年觉悟', status: 'ready', progress: 100, duration_sec: 684 },
  { id: 103, book_id: 1, chapter_index: 3, title: '第三节：雪夜孤灯听风声', status: 'synthesizing', progress: 64, duration_sec: 0 },
  { id: 104, book_id: 1, chapter_index: 4, title: '第四节：古月方源！', status: 'ready', progress: 100, duration_sec: 540 },
  { id: 105, book_id: 1, chapter_index: 5, title: '第五节：旧城残雪未央', status: 'pending', progress: 0, duration_sec: 0 },
];

export const MOCK_SCRIPT_LINES: ScriptLine[] = [
  {
    id: 1,
    line_index: 0,
    speaker_name: '白霜',
    voice_id: 'v1',
    text: '这天太冷，雪落下来的时候，连城楼上的钟声都像是被冻住了。',
    start_ms: 8000,
    end_ms: 15000,
  },
  {
    id: 2,
    line_index: 1,
    speaker_name: '沈寒衣',
    voice_id: 'v2',
    text: '我早说过，孤城雪夜里，没有谁能真正置身事外。',
    start_ms: 28000,
    end_ms: 36000,
  },
  {
    id: 3,
    line_index: 2,
    speaker_name: '沈寒衣',
    voice_id: 'v2',
    text: '风雪再大，总有人要在天亮前把灯点起来。既然走到了这一步，就别再回头看身后的脚印了。',
    start_ms: 46000,
    end_ms: 58000,
  },
  {
    id: 4,
    line_index: 3,
    speaker_name: '旁白',
    voice_id: 'v0',
    text: '远处传来一声低沉的金属鸣响，仿佛整座旧城在寒夜中缓缓苏醒。',
    start_ms: 61000,
    end_ms: 72000,
  },
];

export const MOCK_SETTINGS: StudioSettings = {
  brand_name: 'SONAFORGE',
  enable_intro_watermark: false,
  enable_bgm: true,
  bgm_volume: 0.24,
};
