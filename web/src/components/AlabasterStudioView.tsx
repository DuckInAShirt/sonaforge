import { useEffect, useMemo, useRef } from 'react';
import {
  CheckCircle2,
  Loader2,
  Music,
  Pause,
  Play,
  RefreshCw,
  Search,
  Sliders,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { WaveformScrubber } from './AcousticPrimitives';
import type { StudioViewProps } from './ConsoleStudioView';

function fmt(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** ElevenLabs × Apple Logic Pro Pure Gallery-White Alabaster Pro Studio */
export function AlabasterStudioView(props: StudioViewProps) {
  const { t } = useI18n();
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const el = activeLineRef.current;
    if (props.activeLineIdx >= 0 && el) {
      const container = el.closest('.overflow-y-auto') as HTMLElement | null;
      if (container) {
        const targetTop = el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
        container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      }
    }
  }, [props.activeLineIdx]);

  const speakerCount = useMemo(() => {
    const set = new Set(props.scriptLines.map((l) => l.speaker_name || '旁白'));
    return set.size;
  }, [props.scriptLines]);

  return (
    <div className="alabaster-shell mx-auto flex max-w-6xl flex-col overflow-hidden rounded-2xl">
      {/* Top Minimalist App Shell Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[#fbfbf9] px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="font-display text-sm font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
            SONAFORGE
          </span>
          <span className="text-[var(--hairline-strong)]">/</span>
          <span className="truncate text-sm font-medium text-[var(--ink-primary)]">
            {props.selectedBook?.title ?? t.selectBookPrompt}
          </span>
          {props.activeChapter && (
            <>
              <span className="hidden text-[var(--hairline-strong)] sm:inline">/</span>
              <span className="hidden truncate text-sm text-[var(--ink-secondary)] sm:inline">
                {props.activeChapter.title}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {props.selectedBook && (
            <div className="flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-white px-3 py-1 text-xs">
              <Music className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={1.75} />
              <select
                value={props.selectedBook.genre}
                onChange={(e) => props.onGenreChange(e.target.value)}
                className="cursor-pointer bg-transparent font-medium text-[var(--ink-primary)] outline-none"
                aria-label="Genre"
              >
                {props.genres.map((g) => (
                  <option key={g.id} value={g.id}>
                    {t.genres[g.id] ?? g.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={props.onOpenCast}
            className="btn-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-white px-3.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-well)]"
          >
            <Users className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={1.75} />
            <span>{t.castBtn}</span>
          </button>

          <button
            type="button"
            onClick={props.onOpenSettings}
            className="btn-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-white px-3.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-well)]"
          >
            <Sliders className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={1.75} />
            <span>{t.settingsBtn}</span>
          </button>

          <button
            type="button"
            disabled={props.uploading}
            onClick={props.onImportClick}
            className="btn-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#2a2a30] disabled:opacity-60"
          >
            {props.uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            <span>{props.uploading ? t.importingBtn : t.importBtn}</span>
          </button>
        </div>
      </div>

      {/* Main Edge-to-Edge Split: Slim Bone-Alabaster Sidebar + Spacious Center Script Timeline */}
      <div className="grid min-h-[540px] grid-cols-1 lg:grid-cols-12">
        {/* Left Bone-Alabaster Library & Chapter Rail */}
        <aside className="flex flex-col border-b border-[var(--hairline)] bg-[#f3f2ee] p-4 lg:col-span-4 lg:border-r lg:border-b-0">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-[var(--ink-secondary)]">
              {t.libraryLabel} ({props.books.length})
            </span>
            <button
              type="button"
              onClick={props.onRefreshBooks}
              className="cursor-pointer rounded p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              title={t.refreshTitle}
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Minimalist Book Sleeves */}
          <div className="max-h-[196px] space-y-1.5 overflow-y-auto pr-1">
            {props.books.map((book) => {
              const active = book.id === props.selectedBookId;
              return (
                <div
                  key={book.id}
                  onClick={() => props.onSelectBook(book.id)}
                  className={`group flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 transition-colors ${
                    active ? 'bg-white shadow-2xs ring-1 ring-[#e4e2da]' : 'hover:bg-white/60'
                  }`}
                >
                  <div className="h-11 w-8 shrink-0 overflow-hidden rounded border border-[#dedbd2] bg-[#e9e7e0]">
                    {book.cover_path ? (
                      <img
                        src={api.getBookCoverUrl(book.id)}
                        alt={book.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-display text-[10px] font-bold text-[var(--ink-secondary)]">
                        {book.title.slice(0, 2)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-[var(--ink-primary)]">
                      {book.title}
                    </div>
                    <div className="font-mono-data mt-0.5 text-[11px] text-[var(--ink-muted)]">
                      {book.total_chapters} {t.chaptersUnit}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      props.onDeleteBook(book);
                    }}
                    className="rounded p-1 text-[var(--ink-muted)] opacity-0 transition-opacity hover:text-red-600 group-hover:opacity-100"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Divider + Chapters List */}
          <div className="mt-4 flex flex-1 flex-col border-t border-[var(--hairline)] pt-3.5">
            <div className="relative mb-2.5">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="text"
                value={props.searchQuery}
                onChange={(e) => props.onSearchChange(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-lg border border-[var(--hairline)] bg-white py-1.5 pr-3 pl-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--signal)] focus:outline-none"
              />
            </div>

            <div className="max-h-[260px] flex-1 space-y-1 overflow-y-auto pr-1">
              {props.filteredChapters.slice(0, 80).map((ch) => {
                const isBusy = ch.status === 'analyzing' || ch.status === 'synthesizing';
                const isCurrent = props.activeChapter?.id === ch.id;
                return (
                  <div
                    key={ch.id}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                      isCurrent ? 'bg-white font-medium shadow-2xs' : 'hover:bg-white/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => ch.status === 'ready' && props.onOpenChapter(ch)}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <div className="truncate text-[var(--ink-primary)]">{ch.title}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--ink-muted)]">
                        {ch.status === 'ready' && (
                          <span className="inline-flex items-center gap-0.5 text-emerald-700">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            <span>{t.statusReady}</span>
                          </span>
                        )}
                        {isBusy && (
                          <span className="inline-flex items-center gap-1 text-[var(--signal)]">
                            <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            <span>{Math.round(ch.progress)}%</span>
                          </span>
                        )}
                        {ch.status === 'pending' && <span>{t.statusPending}</span>}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      {ch.status === 'ready' && (
                        <>
                          <button
                            type="button"
                            onClick={() => props.onOpenChapter(ch)}
                            className={`cursor-pointer rounded-md px-2 py-1 text-[10px] font-medium ${
                              isCurrent
                                ? 'bg-[var(--signal)] text-white'
                                : 'border border-[var(--hairline)] bg-white text-[var(--ink-primary)] hover:bg-[var(--bg-well)]'
                            }`}
                          >
                            {isCurrent ? t.playingBtn : t.playBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onGenerateChapter(ch, true)}
                            className="cursor-pointer rounded-md p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                            title={t.regenTitle}
                          >
                            <RefreshCw className="h-3 w-3" />
                          </button>
                        </>
                      )}
                      {isBusy && (
                        <button
                          type="button"
                          onClick={() => props.onCancelChapter(ch)}
                          className="cursor-pointer rounded-md border border-red-300 bg-red-50 px-2 py-1 text-[10px] text-red-700"
                        >
                          <X className="inline h-3 w-3" /> {t.cancelBtn}
                        </button>
                      )}
                      {!isBusy && ch.status !== 'ready' && (
                        <button
                          type="button"
                          onClick={() => props.onGenerateChapter(ch, false)}
                          className="cursor-pointer rounded-md border border-[var(--hairline-strong)] bg-white px-2 py-1 text-[10px] font-medium text-[var(--ink-primary)] hover:border-[var(--signal)] hover:text-[var(--signal)]"
                        >
                          {t.generateBtn}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Center-Right Airy Gallery Script Timeline */}
        <main className="flex flex-col bg-[#fbfbf9] p-6 sm:p-10 lg:col-span-8">
          <div className="mb-7">
            <h3 className="text-2xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-3xl">
              {props.activeChapter?.title ?? t.stageIdleTitle}
            </h3>
            <div className="font-mono-data mt-2 flex items-center gap-3 text-xs text-[var(--ink-muted)]">
              {props.activeChapter ? (
                <>
                  <span>{speakerCount} Voices</span>
                  <span>·</span>
                  <span>{fmt(props.duration)}</span>
                  {props.activeChapter.bgm_mood && (
                    <>
                      <span>·</span>
                      <span>
                        {t.moods[props.activeChapter.bgm_mood] ?? props.activeChapter.bgm_mood}
                      </span>
                    </>
                  )}
                </>
              ) : (
                <span>{t.stageIdleDesc}</span>
              )}
            </div>
          </div>

          <div className="script-fade-mask max-h-[390px] flex-1 space-y-2 overflow-y-auto pr-2">
            {props.scriptLines.length === 0 ? (
              <div className="flex h-48 items-center justify-center text-sm text-[var(--ink-muted)]">
                {props.activeChapter ? t.loadingScript : t.stageIdleDesc}
              </div>
            ) : (
              props.scriptLines.map((line, i) => {
                const isActive = i === props.activeLineIdx;
                const rawSpeaker = line.speaker_name || '旁白';
                const speaker = rawSpeaker === '旁白' ? t.narratorName : rawSpeaker;
                const startSec = (line.start_ms ?? 0) / 1000;
                return (
                  <button
                    key={line.id ?? `${line.line_index}-${i}`}
                    ref={isActive ? activeLineRef : null}
                    type="button"
                    onClick={() => {
                      props.onSeek(startSec + 0.05);
                      if (!props.isPlaying) props.onTogglePlay();
                    }}
                    className={`relative flex w-full cursor-pointer items-start gap-4 rounded-xl px-4 py-3.5 text-left transition-colors ${
                      isActive ? 'bg-[#f2efe8]' : 'hover:bg-[#f6f5f0]'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-full bg-[var(--signal)]" />
                    )}
                    <span className="font-mono-data w-11 shrink-0 pt-0.5 text-xs text-[var(--ink-muted)]">
                      {fmt(startSec)}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        isActive
                          ? 'bg-[#f4d8c9] text-[#8c3211]'
                          : 'bg-[#ebe9e3] text-[var(--ink-secondary)]'
                      }`}
                    >
                      {speaker}
                    </span>
                    <p className="flex-1 text-[15px] leading-relaxed text-[var(--ink-primary)]">
                      {line.text}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </main>
      </div>

      {/* Bottom Docked Pure-White Mastering Audio Bar */}
      <div className="flex flex-wrap items-center gap-4 border-t border-[var(--hairline)] bg-white px-5 py-3.5">
        <button
          type="button"
          onClick={props.onTogglePlay}
          disabled={!props.activeChapter}
          className="btn-tactile flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--signal)] text-white hover:bg-[var(--signal-hover)] disabled:opacity-40"
          title={props.isPlaying ? t.pauseTitle : t.playTitle}
        >
          {props.isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          )}
        </button>

        <div className="font-mono-data shrink-0 text-xs text-[var(--ink-secondary)]">
          <strong className="text-[var(--ink-primary)]">{fmt(props.currentTime)}</strong> /{' '}
          {fmt(props.duration)}
        </div>

        <div className="h-10 min-w-[180px] flex-1">
          <WaveformScrubber
            currentTime={props.currentTime}
            duration={props.duration}
            isPlaying={props.isPlaying}
            analyser={props.analyser}
            seedKey={props.activeChapter?.id ?? 1}
            variant="alabaster"
            onSeek={props.onSeek}
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={props.onCycleRate}
            className="btn-tactile font-mono-data cursor-pointer rounded-full border border-[var(--hairline)] bg-[#fbfbf9] px-3 py-1 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-well)]"
          >
            {props.playbackRate.toFixed(1)}x
          </button>
          <button
            type="button"
            onClick={props.onOpenCast}
            className="btn-tactile hidden cursor-pointer rounded-full border border-[var(--hairline)] bg-[#fbfbf9] px-3 py-1 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] sm:inline-flex"
          >
            <span>{t.castBtn}</span>
          </button>
          <button
            type="button"
            onClick={props.onOpenSettings}
            className="btn-tactile hidden cursor-pointer rounded-full border border-[var(--hairline)] bg-[#fbfbf9] px-3 py-1 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] sm:inline-flex"
          >
            <span>{t.settingsBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
