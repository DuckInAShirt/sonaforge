import { useMemo, useState } from 'react';
import { ConsoleStudioView, type StudioViewProps } from '../components/ConsoleStudioView';
import { RotaryDial } from '../components/AcousticPrimitives';
import {
  MOCK_BOOKS,
  MOCK_CHAPTERS,
  MOCK_GENRES,
  MOCK_SCRIPT_LINES,
  MOCK_SETTINGS,
} from './mockData';

const RATES = [0.8, 1.0, 1.2, 1.5, 2.0];
const VOLS = [0.05, 0.15, 0.24, 0.35, 0.5];

export function MaterialLab({ shotMode = false }: { shotMode?: boolean }) {
  const [selectedBookId, setSelectedBookId] = useState<number>(1);
  const [genre, setGenre] = useState<string>('wuxia_xianxia');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ready' | 'pending'>('all');
  const [activeChapterId, setActiveChapterId] = useState<number>(101);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(28);
  const [rateIdx, setRateIdx] = useState<number>(1);
  const [volIdx, setVolIdx] = useState<number>(2);

  const books = useMemo(
    () => MOCK_BOOKS.map((b) => (b.id === selectedBookId ? { ...b, genre } : b)),
    [selectedBookId, genre],
  );
  const selectedBook = books.find((b) => b.id === selectedBookId) ?? books[0];
  const activeChapter = MOCK_CHAPTERS.find((c) => c.id === activeChapterId) ?? MOCK_CHAPTERS[0];

  const filteredChapters = useMemo(() => {
    return MOCK_CHAPTERS.filter((c) => {
      if (statusFilter === 'ready' && c.status !== 'ready') return false;
      if (statusFilter === 'pending' && c.status !== 'pending') return false;
      if (searchQuery && !c.title.includes(searchQuery)) return false;
      return true;
    });
  }, [statusFilter, searchQuery]);

  const viewProps: StudioViewProps = {
    books,
    genres: MOCK_GENRES,
    selectedBookId,
    selectedBook,
    chapters: MOCK_CHAPTERS,
    filteredChapters,
    charactersCount: 14,
    activeChapter,
    scriptLines: MOCK_SCRIPT_LINES,
    activeLineIdx: 1,
    searchQuery,
    statusFilter,
    uploading: false,
    isPlaying,
    currentTime,
    duration: 729,
    playbackRate: RATES[rateIdx],
    bgmVolume: VOLS[volIdx],
    analyser: null,
    settings: MOCK_SETTINGS,
    onSelectBook: setSelectedBookId,
    onDeleteBook: () => {},
    onImportClick: () => {},
    onRefreshBooks: () => {},
    onGenreChange: setGenre,
    onSearchChange: setSearchQuery,
    onFilterChange: setStatusFilter,
    onOpenChapter: (ch) => setActiveChapterId(ch.id),
    onGenerateChapter: () => {},
    onCancelChapter: () => {},
    onTogglePlay: () => setIsPlaying((p) => !p),
    onStop: () => {
      setIsPlaying(false);
      setCurrentTime(0);
    },
    onSeek: (sec) => setCurrentTime(Math.max(0, Math.min(729, sec))),
    onCycleRate: () => setRateIdx((i) => (i + 1) % RATES.length),
    onCycleBgmVolume: () => setVolIdx((i) => (i + 1) % VOLS.length),
    onOpenCast: () => {},
    onOpenSettings: () => {},
  };

  if (shotMode) {
    return (
      <div
        data-theme="console"
        className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] p-8"
      >
        <div id="lab-console-target" className="w-full">
          <ConsoleStudioView {...viewProps} />
        </div>
      </div>
    );
  }

  return (
    <div data-theme="console" className="min-h-screen bg-[var(--bg-page)] px-6 py-8 text-[var(--ink-primary)]">
      <div className="mx-auto max-w-[1440px] space-y-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/15 pb-4">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">SONAFORGE 材质调试台 (Material Lab)</h1>
            <p className="text-xs text-[var(--ink-secondary)]">
              实时交互完整播放器，并在下方与概念图局部并排对照 · 截图模式请访问 <code>?lab=shot</code>
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <a
              href="/?lab=shot"
              className="rounded-md border border-black/25 bg-[#e5e2da] px-3 py-1.5 font-medium hover:bg-[#eeebe3]"
            >
              进入纯净截图模式
            </a>
            <a
              href="/"
              className="rounded-md border border-black/25 bg-[#e5e2da] px-3 py-1.5 font-medium hover:bg-[#eeebe3]"
            >
              返回主页
            </a>
          </div>
        </header>

        {/* Full Console Preview */}
        <section>
          <ConsoleStudioView {...viewProps} />
        </section>

        {/* Side-by-side Concept Reference */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold tracking-wide uppercase text-[var(--ink-secondary)]">
            概念图完整参照
          </h2>
          <div className="overflow-hidden rounded-2xl border border-black/15 bg-black/5 p-3">
            <img
              src="/design-ref/concept.jpg"
              alt="Concept Reference"
              className="mx-auto max-h-[540px] w-auto rounded-lg shadow-lg"
            />
          </div>
        </section>

        {/* Component Zoom Comparison */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold tracking-wide uppercase text-[var(--ink-secondary)]">
            关键组件局部对照
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-black/15 bg-[#d6d3cb]/70 p-4">
              <div className="mb-3 text-xs font-semibold text-[#3f3c36]">旋钮 (Knobs) — 实际 vs 概念图</div>
              <div className="flex items-center justify-around gap-4 rounded-lg bg-[#cbc6bc] p-6">
                <div className="flex items-center gap-4">
                  <RotaryDial
                    normalized={(RATES[rateIdx] - 0.8) / 1.2}
                    onClick={() => setRateIdx((i) => (i + 1) % RATES.length)}
                  />
                  <span className="font-mono-data text-base font-medium text-[#1b1916]">
                    {RATES[rateIdx].toFixed(1)}x
                  </span>
                  <RotaryDial
                    normalized={(VOLS[volIdx] - 0.05) / 0.45}
                    onClick={() => setVolIdx((i) => (i + 1) % VOLS.length)}
                  />
                </div>
                <img
                  src="/design-ref/knobs.png"
                  alt="Concept knobs"
                  className="h-20 w-auto rounded border border-black/15"
                />
              </div>
            </div>

            <div className="rounded-xl border border-black/15 bg-[#d6d3cb]/70 p-4">
              <div className="mb-3 text-xs font-semibold text-[#3f3c36]">概念图：卡带与左舱</div>
              <img
                src="/design-ref/cartridge.png"
                alt="Concept cartridge"
                className="mx-auto h-44 w-auto rounded border border-black/15"
              />
            </div>

            <div className="rounded-xl border border-black/15 bg-[#d6d3cb]/70 p-4">
              <div className="mb-3 text-xs font-semibold text-[#3f3c36]">概念图：播放键与 scrub</div>
              <img
                src="/design-ref/keys.png"
                alt="Concept keys"
                className="mx-auto h-20 w-auto rounded border border-black/15"
              />
            </div>

            <div className="rounded-xl border border-black/15 bg-[#d6d3cb]/70 p-4">
              <div className="mb-3 text-xs font-semibold text-[#3f3c36]">概念图：OLED 与台词纸面</div>
              <div className="space-y-2">
                <img
                  src="/design-ref/oled.png"
                  alt="Concept OLED"
                  className="mx-auto h-28 w-auto rounded border border-black/15"
                />
                <img
                  src="/design-ref/paper.png"
                  alt="Concept paper"
                  className="mx-auto h-28 w-auto rounded border border-black/15"
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
