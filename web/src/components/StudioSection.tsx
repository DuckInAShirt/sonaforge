import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { useTheme } from '../lib/theme';
import { AlabasterStudioView } from './AlabasterStudioView';
import { ConsoleStudioView, type StudioViewProps } from './ConsoleStudioView';
import { CastDrawer, SettingsDrawer } from './StudioDrawers';

interface StudioSectionProps {
  onOnlineChange: (online: boolean) => void;
}

const RATES = [0.8, 1.0, 1.2, 1.5, 2.0];
const VOL_STEPS = [0.1, 0.18, 0.24, 0.34, 0.45];

export function StudioSection({ onOnlineChange }: StudioSectionProps) {
  const { t } = useI18n();
  const { theme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceConnectedRef = useRef(false);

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

  // Unified Audio Transport State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rateIdx, setRateIdx] = useState(1);
  const [audioCacheBust, setAudioCacheBust] = useState(0);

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

  const openChapter = useCallback(
    async (chapter: Chapter) => {
      setActiveChapter(chapter);
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(chapter.duration_sec ?? 0);
      setAudioCacheBust(Date.now());
      setScriptLines([]);
      try {
        const detail = await api.getChapterStatus(chapter.id, true);
        setScriptLines(detail.script_lines ?? []);
      } catch {
        showToast(t.toastScriptFailed);
      }
    },
    [showToast, t.toastScriptFailed],
  );

  useEffect(() => {
    if (!activeChapter && chapters.length > 0) {
      const firstReady = chapters.find((c) => c.status === 'ready');
      if (firstReady) {
        openChapter(firstReady);
      }
    }
  }, [chapters, activeChapter, openChapter]);

  const ensureAnalyser = () => {
    const audio = audioRef.current;
    if (!audio || sourceConnectedRef.current) return;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      sourceConnectedRef.current = true;
    } catch {
      // ignore if AudioContext unavailable
    }
  };

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !activeChapter) return;
    ensureAnalyser();
    if (audioCtxRef.current?.state === 'suspended') {
      await audioCtxRef.current.resume().catch(() => {});
    }
    if (audio.paused) {
      await audio.play().catch(() => {});
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const stopAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setCurrentTime(0);
    setIsPlaying(false);
  };

  const seekTo = (sec: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(duration || 99999, sec));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const cycleRate = () => {
    const next = (rateIdx + 1) % RATES.length;
    setRateIdx(next);
    if (audioRef.current) audioRef.current.playbackRate = RATES[next];
  };

  const cycleBgmVolume = async () => {
    if (!settings) return;
    const idx = VOL_STEPS.findIndex((v) => v > settings.bgm_volume + 0.01);
    const nextVol = VOL_STEPS[idx >= 0 ? idx : 0];
    const updated = await api.updateSettings({ bgm_volume: nextVol });
    setSettings(updated);
    showToast(`${t.bgmVolumeLabel}: ${Math.round(nextVol * 100)}%`);
  };

  const activeLineIdx = useMemo(() => {
    const ms = currentTime * 1000;
    const found = scriptLines.findIndex((l) => ms >= l.start_ms && ms < l.end_ms);
    if (found >= 0) return found;
    // Highlight first line subtly when paused at 0 so the UI demonstrates active-line hierarchy
    return scriptLines.length > 0 && currentTime === 0 ? 0 : -1;
  }, [scriptLines, currentTime]);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chapters.filter((c) => {
      if (statusFilter === 'ready' && c.status !== 'ready') return false;
      if (statusFilter === 'pending' && c.status === 'ready') return false;
      if (q && !c.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [chapters, searchQuery, statusFilter]);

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

  const viewProps: StudioViewProps = {
    books,
    genres,
    selectedBookId,
    selectedBook,
    chapters,
    filteredChapters,
    charactersCount: characters.length,
    activeChapter,
    scriptLines,
    activeLineIdx,
    searchQuery,
    statusFilter,
    uploading,
    isPlaying,
    currentTime,
    duration,
    playbackRate: RATES[rateIdx],
    bgmVolume: settings?.bgm_volume ?? 0.24,
    analyser: analyserRef.current,
    settings,
    onSelectBook: (id) => {
      setSelectedBookId(id);
      setActiveChapter(null);
      setScriptLines([]);
    },
    onDeleteBook: async (book) => {
      if (!window.confirm(t.deleteConfirm(book.title))) return;
      await api.deleteBook(book.id);
      showToast(t.toastDeleted(book.title));
      if (activeChapter?.book_id === book.id) {
        setActiveChapter(null);
        setScriptLines([]);
      }
      await refreshBooks();
    },
    onImportClick: () => fileInputRef.current?.click(),
    onRefreshBooks: refreshBooks,
    onGenreChange: async (genreId) => {
      if (!selectedBookId) return;
      await api.updateBookGenre(selectedBookId, genreId);
      const gName = t.genres[genreId] ?? genres.find((g) => g.id === genreId)?.name ?? genreId;
      showToast(t.toastGenreChanged(gName));
      await refreshBooks();
      await refreshBookDetail(selectedBookId);
    },
    onSearchChange: setSearchQuery,
    onFilterChange: setStatusFilter,
    onOpenChapter: openChapter,
    onGenerateChapter: async (ch, force) => {
      await api.generateChapter(ch.id, force);
      showToast(t.toastQueued(ch.title));
      if (selectedBookId) await refreshBookDetail(selectedBookId);
    },
    onCancelChapter: async (ch) => {
      await api.cancelChapter(ch.id);
      showToast(t.toastCancelled(ch.title));
      if (selectedBookId) await refreshBookDetail(selectedBookId);
    },
    onTogglePlay: togglePlay,
    onStop: stopAudio,
    onSeek: seekTo,
    onCycleRate: cycleRate,
    onCycleBgmVolume: cycleBgmVolume,
    onOpenCast: () => setCastOpen(true),
    onOpenSettings: () => setSettingsOpen(true),
  };

  return (
    <section
      id="studio"
      className="relative border-t border-[var(--hairline)] bg-[var(--bg-page)] px-4 py-16 sm:px-6 sm:py-20"
    >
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

      {activeChapter && (
        <audio
          ref={audioRef}
          src={`${api.getChapterAudioUrl(activeChapter.id)}?t=${audioCacheBust}`}
          crossOrigin="anonymous"
          onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
          onLoadedMetadata={() => {
            if (audioRef.current) {
              setDuration(audioRef.current.duration || activeChapter.duration_sec || 0);
              audioRef.current.playbackRate = RATES[rateIdx];
            }
          }}
          onEnded={() => setIsPlaying(false)}
          onPause={() => setIsPlaying(false)}
          onPlay={() => setIsPlaying(true)}
        />
      )}

      {theme === 'console' ? (
        <ConsoleStudioView {...viewProps} />
      ) : (
        <AlabasterStudioView {...viewProps} />
      )}

      {toast && (
        <div className="fixed right-6 bottom-6 z-50 rounded-xl border border-[var(--hairline-strong)] bg-[#18181b] px-4 py-3 text-xs font-medium text-[#f2efe9] shadow-xl">
          {toast}
        </div>
      )}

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
