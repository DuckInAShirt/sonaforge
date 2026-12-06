export interface Book {
  id: number;
  title: string;
  author: string;
  genre: string;
  cover_path?: string | null;
  total_chapters: number;
  ready_chapters?: number;
  created_at?: string;
}

export interface Chapter {
  id: number;
  book_id: number;
  chapter_index: number;
  title: string;
  status: 'pending' | 'analyzing' | 'synthesizing' | 'ready' | 'error' | 'cancelled';
  progress: number;
  bgm_mood?: string;
  duration_sec?: number;
  last_position_sec?: number;
  error_message?: string;
}

export interface Character {
  id: number;
  book_id: number;
  name: string;
  gender: string;
  age_group?: string;
  personality?: string;
  voice_id: string;
  voice_locked?: number | boolean;
}

export interface ScriptLine {
  id?: number;
  line_index: number;
  speaker_name: string;
  voice_id: string;
  emotion?: string;
  text: string;
  start_ms: number;
  end_ms: number;
  pause_ms?: number;
}

export interface ChapterStatusResponse {
  chapter_id: number;
  book_id: number;
  chapter_index: number;
  title: string;
  status: Chapter['status'];
  progress: number;
  bgm_mood?: string;
  duration_sec: number;
  last_position_sec: number;
  error_message?: string;
  audio_url?: string | null;
  script_lines?: ScriptLine[];
}

export interface VoicePreset {
  voice_id: string;
  name: string;
  speaker: string;
  gender: string;
  age_group: string;
  tier: string;
  tags: string[];
  accent_hex: string;
  sample_text: string;
  description: string;
}

export interface GenrePack {
  id: string;
  name: string;
  default_narrator: string;
  description: string;
}

export interface StudioSettings {
  brand_name: string;
  enable_intro_watermark: boolean;
  enable_bgm: boolean;
  bgm_volume: number;
}

const API_BASE = '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  if (!res.ok) {
    let msg = `请求失败 (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) msg = String(err.detail);
    } catch {
      // ignore json parse error
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string }>('/api/health'),
  getBooks: () => request<{ books: Book[] }>('/api/books'),
  getBookDetail: (bookId: number) =>
    request<{ book: Book; chapters: Chapter[]; characters: Character[] }>(`/api/books/${bookId}`),
  importBook: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<{ book: Book; chapters_count: number }>('/api/books/import', {
      method: 'POST',
      body: fd,
    });
  },
  deleteBook: (bookId: number) =>
    request<{ deleted: boolean }>(`/api/books/${bookId}`, { method: 'DELETE' }),
  updateBookGenre: (bookId: number, genre: string) =>
    request<{ book_id: number; genre: string }>(`/api/books/${bookId}/genre`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ genre }),
    }),
  getBookCoverUrl: (bookId: number) => `${API_BASE}/api/books/${bookId}/cover`,

  generateChapter: (chapterId: number, force = false) =>
    request<{ chapter_id: number; status: string; queued: boolean; message: string }>(
      `/api/chapters/${chapterId}/generate${force ? '?force=true' : ''}`,
      { method: 'POST' },
    ),
  cancelChapter: (chapterId: number) =>
    request<{ chapter_id: number; cancelled: boolean }>(`/api/chapters/${chapterId}/cancel`, {
      method: 'POST',
    }),
  getChapterStatus: (chapterId: number, includeScript = false) =>
    request<ChapterStatusResponse>(
      `/api/chapters/${chapterId}/status${includeScript ? '?include_script=true' : ''}`,
    ),
  getChapterAudioUrl: (chapterId: number) => `${API_BASE}/api/chapters/${chapterId}/audio`,
  saveChapterProgress: (chapterId: number, position_sec: number) =>
    request<{ ok?: boolean }>(`/api/chapters/${chapterId}/progress`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ position_sec }),
    }),

  getVoices: () => request<{ voices: VoicePreset[] }>('/api/voices'),
  getVoicePreviewUrl: (voiceId: string) => `${API_BASE}/api/voices/${voiceId}/preview`,
  updateCharacterVoice: (characterId: number, voice_id: string) =>
    request<{ character_id: number; voice_id: string }>(`/api/characters/${characterId}/voice`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voice_id }),
    }),

  getGenres: () => request<{ genres: GenrePack[] }>('/api/genres'),
  getSettings: () => request<StudioSettings>('/api/settings'),
  updateSettings: (patch: Partial<StudioSettings>) =>
    request<StudioSettings>('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }),
};
