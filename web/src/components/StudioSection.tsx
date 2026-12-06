import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Loader2,
  Music,
  Play,
  RefreshCw,
  Search,
  Sliders,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  api,
  type Book,
  type Chapter,
  type Character,
  type GenrePack,
  type ScriptLine,
  type StudioSettings,
  type VoicePreset,
} from '../lib/api';
import { useI18n } from '../lib/i18n';
import { AudioStage } from './AudioStage';
import { CastDrawer, SettingsDrawer } from './StudioDrawers';

interface StudioSectionProps {
  onOnlineChange: (online: boolean) => void;
}

export function StudioSection({ onOnlineChange }: StudioSectionProps) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [books, setBooks] = useState<Book[]>([]);
  const [genres, setGenres] = useState<GenrePack[]>([]);
  const [voices, setVoices] = useState<VoicePreset[]>([]);
  const [settings, setSettings] = useState<StudioSettings | null>(null);

  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);

  const [activeChapter, setActiveChapter] = useState<Chapter | null>(null);
  const [scriptLines, setScriptLines] = useState<ScriptLine[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ready' | 'pending'>('all');
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [castOpen, setCastOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const refreshBooks = useCallback(async () => {
    try {
      const [{ books: list }, { genres: gList }, { voices: vList }, st] = await Promise.all([
        api.getBooks(),
        api.getGenres(),
        api.getVoices(),
        api.getSettings(),
      ]);
      onOnlineChange(true);
      setBooks(list);
      setGenres(gList);
      setVoices(vList);
      setSettings(st);
      setSelectedBookId((prev) => {
        if (prev && list.some((b) => b.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch {
      onOnlineChange(false);
    }
  }, [onOnlineChange]);

  useEffect(() => {
    refreshBooks();
  }, [refreshBooks]);

  const refreshBookDetail = useCallback(async (bookId: number) => {
    try {
      const detail = await api.getBookDetail(bookId);
      setSelectedBook(detail.book);
      setChapters(detail.chapters);
      setCharacters(detail.characters);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    if (selectedBookId) {
      refreshBookDetail(selectedBookId);
    } else {
      setSelectedBook(null);
      setChapters([]);
      setCharacters([]);
    }
  }, [selectedBookId, refreshBookDetail]);

  const hasActiveJob = useMemo(
    () => chapters.some((c) => c.status === 'analyzing' || c.status === 'synthesizing'),
    [chapters],
  );

  useEffect(() => {
    if (!selectedBookId || !hasActiveJob) return;
    const timer = window.setInterval(() => {
      refreshBookDetail(selectedBookId);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [selectedBookId, hasActiveJob, refreshBookDetail]);

  const openChapter = async (chapter: Chapter) => {
    setActiveChapter(chapter);
    setScriptLines([]);
    try {
      const detail = await api.getChapterStatus(chapter.id, true);
      setScriptLines(detail.script_lines ?? []);
    } catch {
      showToast(t.toastScriptFailed);
    }
  };

  useEffect(() => {
    if (!activeChapter && chapters.length > 0) {
      const firstReady = chapters.find((c) => c.status === 'ready');
      if (firstReady) {
        openChapter(firstReady);
      }
    }
  }, [chapters, activeChapter]);

  const handleImportFile = async (file: File) => {
    setUploading(true);
    try {
      const res = await api.importBook(file);
      showToast(t.toastImported(res.book.title, res.chapters_count));
      await refreshBooks();
      setSelectedBookId(res.book.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setUploading(false);
    }
  };

  const handleGenerate = async (chapter: Chapter, force = false) => {
    try {
      await api.generateChapter(chapter.id, force);
      showToast(t.toastQueued(chapter.title));
      if (selectedBookId) await refreshBookDetail(selectedBookId);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Generation failed');
    }
  };

  const handleCancel = async (chapter: Chapter) => {
    try {
      await api.cancelChapter(chapter.id);
      showToast(t.toastCancelled(chapter.title));
      if (selectedBookId) await refreshBookDetail(selectedBookId);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cancel failed');
    }
  };

  const handleGenreChange = async (genreId: string) => {
    if (!selectedBookId) return;
    try {
      await api.updateBookGenre(selectedBookId, genreId);
      const gName = t.genres[genreId] ?? genres.find((g) => g.id === genreId)?.name ?? genreId;
      showToast(t.toastGenreChanged(gName));
      await refreshBooks();
      await refreshBookDetail(selectedBookId);
    } catch {
      showToast('Genre update failed');
    }
  };

  const handleDeleteBook = async (book: Book) => {
    if (!window.confirm(t.deleteConfirm(book.title))) return;
    try {
      await api.deleteBook(book.id);
      showToast(t.toastDeleted(book.title));
      if (activeChapter?.book_id === book.id) {
        setActiveChapter(null);
        setScriptLines([]);
      }
      await refreshBooks();
    } catch {
      showToast('Delete failed');
    }
  };

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chapters.filter((c) => {
      if (statusFilter === 'ready' && c.status !== 'ready') return false;
      if (statusFilter === 'pending' && c.status === 'ready') return false;
      if (q && !c.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [chapters, searchQuery, statusFilter]);

  return (
    <section
      id="studio"
      className="relative border-t border-[var(--hairline)] bg-[var(--bg-obsidian)] py-20"
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-lg">
            <h2 className="font-display text-3xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-4xl">
              {t.studioTitle}
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              {t.studioSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".epub,.txt"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="btn-tactile inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--ink-primary)] px-4 py-2 text-xs font-medium text-[#08090c] hover:bg-white disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <Upload className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span>{uploading ? t.importingBtn : t.importBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setCastOpen(true)}
              className="btn-tactile inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--hairline-strong)] hover:bg-[var(--bg-elevated)]"
            >
              <Users className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
              <span>
                {t.castBtn} ({characters.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="btn-tactile inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--hairline-strong)] hover:bg-[var(--bg-elevated)]"
            >
              <Sliders className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
              <span>{t.settingsBtn}</span>
            </button>
          </div>
        </div>

        {toast && (
          <div className="fixed bottom-6 right-6 z-50 rounded-xl border border-[var(--signal)]/45 bg-[var(--bg-elevated)] px-4 py-3 text-xs font-medium text-[var(--ink-primary)] shadow-2xl">
            {toast}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Column 1: Library */}
          <div className="flex flex-col rounded-2xl border border-[var(--hairline)] bg-[var(--bg-surface)] p-4 lg:col-span-3">
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">
                {t.libraryLabel} ({books.length})
              </span>
              <button
                type="button"
                onClick={refreshBooks}
                className="btn-tactile cursor-pointer rounded-lg p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                title={t.refreshTitle}
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto pr-1" style={{ maxHeight: '540px' }}>
              {books.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--hairline-strong)] p-6 text-center text-xs text-[var(--ink-muted)]">
                  <BookOpen className="mx-auto mb-2 h-5 w-5 text-[var(--ink-secondary)]" />
                  {t.emptyLibrary}
                </div>
              ) : (
                books.map((book) => {
                  const isSelected = book.id === selectedBookId;
                  return (
                    <div
                      key={book.id}
                      onClick={() => setSelectedBookId(book.id)}
                      className={`btn-tactile group flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 ${
                        isSelected
                          ? 'border-[var(--hairline-strong)] bg-[var(--bg-elevated)]'
                          : 'border-transparent bg-transparent hover:border-[var(--hairline)] hover:bg-[var(--bg-elevated)]/60'
                      }`}
                    >
                      <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md border border-[var(--hairline)] bg-[#191d29]">
                        {book.cover_path ? (
                          <img
                            src={api.getBookCoverUrl(book.id)}
                            alt={book.title}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center p-1 text-center font-display text-[10px] font-bold leading-tight text-[var(--ink-secondary)]">
                            {book.title.slice(0, 2)}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                          {book.title}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                          <span className="min-w-0 truncate">
                            {t.genres[book.genre] ?? book.genre}
                          </span>
                          <span className="font-mono-data shrink-0 whitespace-nowrap">
                            · {book.total_chapters} {t.chaptersUnit}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteBook(book);
                        }}
                        className="rounded-md p-1.5 text-[var(--ink-muted)] opacity-0 transition-opacity hover:bg-red-500/15 hover:text-red-400 group-hover:opacity-100"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Column 2: Chapters */}
          <div className="flex flex-col rounded-2xl border border-[var(--hairline)] bg-[var(--bg-surface)] p-4 lg:col-span-5">
            {selectedBook ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-medium text-[var(--ink-primary)]">
                      {selectedBook.title}
                    </h3>
                    <div className="font-mono-data mt-0.5 text-[11px] text-[var(--ink-muted)]">
                      {t.readyProgress(
                        chapters.filter((c) => c.status === 'ready').length,
                        chapters.length,
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-lg border border-[var(--hairline)] bg-[var(--bg-elevated)] px-2.5 py-1.5">
                    <Music className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                    <select
                      value={selectedBook.genre}
                      onChange={(e) => handleGenreChange(e.target.value)}
                      className="cursor-pointer bg-transparent text-xs font-medium text-[var(--ink-primary)] outline-none"
                      aria-label="Genre"
                    >
                      {genres.map((g) => (
                        <option key={g.id} value={g.id} className="bg-[#0f1116]">
                          {t.genres[g.id] ?? g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="my-3 flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.searchPlaceholder}
                      className="w-full rounded-lg border border-[var(--hairline)] bg-[var(--bg-obsidian)] py-1.5 pr-3 pl-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--signal)]/60 focus:outline-none"
                    />
                  </div>
                  <div className="flex rounded-lg border border-[var(--hairline)] bg-[var(--bg-obsidian)] p-0.5 text-[11px]">
                    {(
                      [
                        ['all', t.filterAll],
                        ['ready', t.filterReady],
                        ['pending', t.filterPending],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setStatusFilter(key)}
                        className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
                          statusFilter === key
                            ? 'bg-[var(--bg-elevated)] font-medium text-[var(--ink-primary)]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto pr-1" style={{ maxHeight: '440px' }}>
                  {filteredChapters.slice(0, 120).map((ch) => {
                    const isBusy = ch.status === 'analyzing' || ch.status === 'synthesizing';
                    const isCurrent = activeChapter?.id === ch.id;
                    return (
                      <div
                        key={ch.id}
                        className={`rounded-xl border p-3 transition-colors ${
                          isCurrent
                            ? 'border-[var(--signal)]/45 bg-[var(--bg-elevated)]'
                            : 'border-[var(--hairline)] bg-[var(--bg-obsidian)]/55 hover:border-[var(--hairline-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                              {ch.title}
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                              {ch.status === 'ready' && (
                                <span className="inline-flex items-center gap-1 text-emerald-400">
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>{t.statusReady}</span>
                                </span>
                              )}
                              {isBusy && (
                                <span className="inline-flex items-center gap-1 text-[var(--signal)]">
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  <span>
                                    {ch.status === 'analyzing'
                                      ? t.statusAnalyzing
                                      : t.statusSynthesizing}{' '}
                                    {Math.round(ch.progress)}%
                                  </span>
                                </span>
                              )}
                              {ch.status === 'pending' && <span>{t.statusPending}</span>}
                              {ch.status === 'error' && (
                                <span className="text-red-400">{t.statusError}</span>
                              )}
                              {ch.bgm_mood && (
                                <span>· {t.moods[ch.bgm_mood] ?? ch.bgm_mood}</span>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {ch.status === 'ready' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openChapter(ch)}
                                  className={`btn-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                                    isCurrent
                                      ? 'bg-[var(--signal)] text-[#08090c] hover:bg-[var(--signal-hover)]'
                                      : 'border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]'
                                  }`}
                                >
                                  <Play className="h-3 w-3 fill-current" strokeWidth={1.75} />
                                  <span>{isCurrent ? t.playingBtn : t.playBtn}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleGenerate(ch, true)}
                                  className="btn-tactile cursor-pointer rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--ink-secondary)] hover:border-[var(--hairline-strong)] hover:text-[var(--ink-primary)]"
                                  title={t.regenTitle}
                                >
                                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </button>
                              </>
                            )}

                            {isBusy && (
                              <button
                                type="button"
                                onClick={() => handleCancel(ch)}
                                className="btn-tactile inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/12 px-2.5 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/22"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>{t.cancelBtn}</span>
                              </button>
                            )}

                            {!isBusy && ch.status !== 'ready' && (
                              <button
                                type="button"
                                onClick={() => handleGenerate(ch, false)}
                                className="btn-tactile cursor-pointer rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--signal)] hover:text-[var(--signal)]"
                              >
                                {t.generateBtn}
                              </button>
                            )}
                          </div>
                        </div>

                        {isBusy && (
                          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#1a1e2b]">
                            <div
                              className="h-full rounded-full bg-[var(--signal)] transition-[width] duration-300"
                              style={{ width: `${Math.max(6, Math.min(100, ch.progress))}%` }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {filteredChapters.length > 120 && (
                    <div className="py-2 text-center text-xs text-[var(--ink-muted)]">
                      {t.showingFirst120}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex h-full min-h-[400px] items-center justify-center text-sm text-[var(--ink-muted)]">
                {t.selectBookPrompt}
              </div>
            )}
          </div>

          {/* Column 3: Audio Stage */}
          <div className="lg:col-span-4">
            <AudioStage
              bookTitle={selectedBook?.title ?? ''}
              chapter={activeChapter}
              scriptLines={scriptLines}
              moodLabel={
                activeChapter?.bgm_mood
                  ? t.moods[activeChapter.bgm_mood] ?? activeChapter.bgm_mood
                  : undefined
              }
            />
          </div>
        </div>
      </div>

      <CastDrawer
        open={castOpen}
        onClose={() => setCastOpen(false)}
        characters={characters}
        voices={voices}
        onAssignVoice={async (charId, voiceId) => {
          await api.updateCharacterVoice(charId, voiceId);
          showToast(t.toastVoiceLocked);
          if (selectedBookId) await refreshBookDetail(selectedBookId);
        }}
      />

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdate={async (patch) => {
          const next = await api.updateSettings(patch);
          setSettings(next);
          showToast(t.toastSettingsSaved);
        }}
      />
    </section>
  );
}
