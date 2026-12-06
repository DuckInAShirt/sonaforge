import { useEffect, useMemo, useRef } from 'react';
import {
  FastForward,
  Loader2,
  Music,
  Pause,
  Play,
  RefreshCw,
  Search,
  Sliders,
  Square,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { Book, Chapter, GenrePack, ScriptLine, StudioSettings } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { RotaryDial, WaveformScrubber } from './AcousticPrimitives';
import keySquareImg from '../assets/hw/key_square.png';
import keySquarePressedImg from '../assets/hw/key_square_pressed.png';
import keySquareAccentImg from '../assets/hw/key_square_accent.png';
import keyPillScrubImg from '../assets/hw/key_pill_scrub.png';
import keyPillScrubPressedImg from '../assets/hw/key_pill_scrub_pressed.png';
import keyPillImportImg from '../assets/hw/key_pill_import.png';
import keyPillImportPressedImg from '../assets/hw/key_pill_import_pressed.png';

export interface StudioViewProps {
  books: Book[];
  genres: GenrePack[];
  selectedBookId: number | null;
  selectedBook: Book | null;
  chapters: Chapter[];
  filteredChapters: Chapter[];
  charactersCount: number;
  activeChapter: Chapter | null;
  scriptLines: ScriptLine[];
  activeLineIdx: number;
  searchQuery: string;
  statusFilter: 'all' | 'ready' | 'pending';
  uploading: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  bgmVolume: number;
  analyser: AnalyserNode | null;
  settings: StudioSettings | null;
  onSelectBook: (id: number) => void;
  onDeleteBook: (book: Book) => void;
  onImportClick: () => void;
  onRefreshBooks: () => void;
  onGenreChange: (genreId: string) => void;
  onSearchChange: (q: string) => void;
  onFilterChange: (f: 'all' | 'ready' | 'pending') => void;
  onOpenChapter: (ch: Chapter) => void;
  onGenerateChapter: (ch: Chapter, force: boolean) => void;
  onCancelChapter: (ch: Chapter) => void;
  onTogglePlay: () => void;
  onStop: () => void;
  onSeek: (sec: number) => void;
  onCycleRate: () => void;
  onCycleBgmVolume: () => void;
  onOpenCast: () => void;
  onOpenSettings: () => void;
}

function fmt(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** High-Fidelity Anodized Hardware Mastering Console (v3 Material System) */
export function ConsoleStudioView(props: StudioViewProps) {
  const { locale, toggleLocale, t } = useI18n();
  const scriptScrollRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const container = scriptScrollRef.current;
    const el = activeLineRef.current;
    if (props.activeLineIdx >= 0 && container && el) {
      // Scroll ONLY inside the script container so clicking library items never jumps the outer page
      const targetTop = el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
      container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    }
  }, [props.activeLineIdx]);

  const activeSpeakers = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const l of props.scriptLines) {
      const name = l.speaker_name || '旁白';
      if (!seen.has(name)) {
        seen.add(name);
        list.push(name);
      }
      if (list.length >= 4) break;
    }
    return list;
  }, [props.scriptLines]);

  const currentSpeaker =
    props.activeLineIdx >= 0 ? props.scriptLines[props.activeLineIdx]?.speaker_name || '旁白' : null;

  const rateNorm = (props.playbackRate - 0.8) / (2.0 - 0.8);
  const volNorm = (props.bgmVolume - 0.05) / (0.5 - 0.05);

  return (
    <div className="hw-chassis">
      <div className="hw-chassis-inner">
        {/* TOP MACHINED FACEPLATE BAR (Separated by real 1.5px milled groove) */}
        <div className="hw-panel flex flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <div className="flex items-center gap-3.5">
            <span className="hw-brand-logo text-[25px] leading-none">
              SONAFORGE
            </span>
            {/* Recessed glowing amber jewel LED */}
            <span className="hw-jewel-led h-3 w-3 rounded-full" />

            {/* L0 Recessed Genre Nameplate Window (quietly embedded) */}
            {props.selectedBook && (
              <div className="hw-recess-slot hidden items-center gap-1.5 rounded-md px-2.5 py-1 text-xs sm:flex">
                <Music className="h-3.5 w-3.5 text-[#4e4a43]" strokeWidth={1.8} />
                <select
                  value={props.selectedBook.genre}
                  onChange={(e) => props.onGenreChange(e.target.value)}
                  className="cursor-pointer bg-transparent font-medium text-[#24211d] outline-none"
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
          </div>

          <div className="flex items-center gap-3">
            {/* L1 Quiet Secondary Hardware Keys (Cast & Mix) */}
            <button
              type="button"
              onClick={props.onOpenCast}
              className="hw-key-l1 hidden cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:inline-flex"
            >
              <Users className="h-3.5 w-3.5 opacity-80" strokeWidth={1.8} />
              <span>
                {t.castBtn} ({props.charactersCount})
              </span>
            </button>

            <button
              type="button"
              onClick={props.onOpenSettings}
              className="hw-key-l1 hidden cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:inline-flex"
            >
              <Sliders className="h-3.5 w-3.5 opacity-80" strokeWidth={1.8} />
              <span>{t.settingsBtn}</span>
            </button>

            {/* L2 Mechanical EN / ZH Toggle Switch */}
            <button
              type="button"
              onClick={toggleLocale}
              className="flex cursor-pointer items-center gap-2 text-xs font-medium tracking-wider text-[#2c2823]"
              title="Switch Language"
            >
              <span>EN /</span>
              <span className="hw-toggle-track relative inline-flex h-6 w-12 items-center rounded-full px-0.5">
                <span
                  className={`hw-toggle-thumb h-4.5 w-4.5 rounded-full transition-transform duration-200 ${
                    locale === 'zh' ? 'translate-x-5.5' : 'translate-x-0'
                  }`}
                />
                <span
                  className={`pointer-events-none absolute font-mono-data text-[10px] font-semibold text-[#ece8df] ${
                    locale === 'zh' ? 'left-1.5' : 'right-1.5'
                  }`}
                >
                  {locale === 'zh' ? 'ZH' : 'EN'}
                </span>
              </span>
            </button>

            {/* L2 3D Rendered Metallic IMPORT Pill Key */}
            <button
              type="button"
              disabled={props.uploading}
              onClick={props.onImportClick}
              className="hw-img-btn h-[36px] min-w-[104px] cursor-pointer rounded-full px-5 text-xs font-semibold tracking-[0.06em] text-[#1a1815] uppercase disabled:opacity-60"
            >
              <img src={keyPillImportImg} alt="" draggable={false} className="hw-btn-tex hw-btn-tex-idle" />
              <img src={keyPillImportPressedImg} alt="" draggable={false} className="hw-btn-tex hw-btn-tex-pressed" />
              <span className="relative z-10">{props.uploading ? t.importingBtn : 'IMPORT'}</span>
            </button>
          </div>
        </div>

        {/* MAIN TWO-BAY CHASSIS (Real 2px milled vertical groove between left & right bays) */}
        <div className="hw-bays">
          {/* LEFT BAY: Deep Milled Cartridge Tray + Debossed Cassette + Engraved Chapters */}
          <div className="hw-panel flex flex-col p-5">
            <div className="hw-well-frame flex flex-1 flex-col">
              <div className="hw-well-pocket flex flex-1 flex-col justify-between px-2.5 py-3">
                {/* Top: Chunky 3D Mechanical Book Cartridges */}
                <div>
                  <div className="mb-2.5 flex items-center justify-between px-1">
                    <span className="hw-engraved font-mono-data text-[11px] font-medium tracking-[0.08em] uppercase">
                      {t.libraryLabel} · {props.books.length}
                    </span>
                    <button
                      type="button"
                      onClick={props.onRefreshBooks}
                      className="hw-engraved cursor-pointer rounded p-1 transition-colors hover:text-[#1a1815]"
                      title={t.refreshTitle}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="max-h-[234px] space-y-2.5 overflow-y-auto px-0.5 pt-0.5 pb-2.5">
                    {props.books.map((book) => {
                      const active = book.id === props.selectedBookId;
                      return (
                        <div
                          key={book.id}
                          data-active={active ? 'true' : 'false'}
                          onClick={() => props.onSelectBook(book.id)}
                          className="hw-cartridge group flex cursor-pointer items-center gap-1.5"
                        >
                          {/* Left mechanical locking ear */}
                          <div className="hw-cartridge-ear flex h-10 shrink-0 flex-col items-center justify-center gap-1">
                            <span className="h-[1px] w-1 bg-black/30" />
                            <span className="h-[1px] w-1 bg-black/30" />
                            <span className="h-[1px] w-1 bg-black/30" />
                          </div>

                          {/* Recessed pale warm label face */}
                          <div className="hw-cartridge-label flex min-w-0 flex-1 items-center justify-between px-3 py-2">
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[17px] leading-snug font-medium tracking-[-0.01em] text-[#1a1815]">
                                {book.title}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6d675d]">
                                <span className="truncate">{t.genres[book.genre] ?? book.genre}</span>
                                <span className="font-mono-data shrink-0 opacity-85">
                                  · {book.total_chapters} {t.chaptersUnit}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                props.onDeleteBook(book);
                              }}
                              className="ml-1 shrink-0 rounded p-1 text-[#6d675d] opacity-0 transition-opacity hover:text-red-700 group-hover:opacity-100"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* Recessed glowing vertical LED slot */}
                          <div className="hw-led-slot shrink-0">
                            <span
                              className="hw-led-bar"
                              data-active={active ? 'true' : 'false'}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Debossed Stamped Cassette Silhouette (Dual-stroke top dark / bottom highlight) */}
                  <div className="my-2.5 flex items-center justify-center px-3">
                    <svg viewBox="0 0 240 50" className="h-9 w-full">
                      {/* Bright lower bevel */}
                      <g transform="translate(0, 1.1)" opacity="0.62">
                        <path
                          d="M 16 44 L 28 8 L 212 8 L 224 44 Z"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.4"
                          strokeLinejoin="round"
                        />
                        <circle cx="64" cy="29" r="6" fill="none" stroke="#ffffff" strokeWidth="1.3" />
                        <circle cx="88" cy="32" r="3.4" fill="none" stroke="#ffffff" strokeWidth="1.2" />
                        <circle cx="152" cy="32" r="3.4" fill="none" stroke="#ffffff" strokeWidth="1.2" />
                        <circle cx="176" cy="29" r="6" fill="none" stroke="#ffffff" strokeWidth="1.3" />
                      </g>
                      {/* Dark upper stamped groove */}
                      <g opacity="0.42">
                        <path
                          d="M 16 44 L 28 8 L 212 8 L 224 44 Z"
                          fill="none"
                          stroke="#2b2620"
                          strokeWidth="1.4"
                          strokeLinejoin="round"
                        />
                        <circle cx="64" cy="29" r="6" fill="none" stroke="#2b2620" strokeWidth="1.3" />
                        <circle cx="88" cy="32" r="3.4" fill="none" stroke="#2b2620" strokeWidth="1.2" />
                        <circle cx="152" cy="32" r="3.4" fill="none" stroke="#2b2620" strokeWidth="1.2" />
                        <circle cx="176" cy="29" r="6" fill="none" stroke="#2b2620" strokeWidth="1.3" />
                      </g>
                    </svg>
                  </div>
                </div>

                {/* Bottom: Engraved Chapter Selector (All controls kept, L0/L1 quiet styling) */}
                <div className="pt-1">
                  <div className="mb-2.5 flex items-center gap-1.5">
                    {/* L0 Recessed Search Slot */}
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#57524a]" />
                      <input
                        type="text"
                        value={props.searchQuery}
                        onChange={(e) => props.onSearchChange(e.target.value)}
                        placeholder={t.searchPlaceholder}
                        className="hw-recess-slot w-full rounded-md py-1.5 pr-2.5 pl-8 text-xs text-[#1a1815] placeholder:text-[#666056] focus:border-[var(--hw-signal)] focus:outline-none"
                      />
                    </div>

                    {/* L1 Compact Filter Switch */}
                    <div className="hw-recess-slot flex rounded-md p-0.5 text-[11px]">
                      {(
                        [
                          ['all', t.filterAll],
                          ['ready', t.filterReady],
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => props.onFilterChange(k)}
                          className={`cursor-pointer rounded px-2 py-0.5 transition-colors ${
                            props.statusFilter === k
                              ? 'hw-key-l1 font-semibold text-[#1a1815]'
                              : 'text-[#57524a] hover:text-[#1a1815]'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="max-h-[198px] overflow-y-auto pr-0.5">
                    {props.filteredChapters.slice(0, 80).map((ch) => {
                      const isBusy = ch.status === 'analyzing' || ch.status === 'synthesizing';
                      const isCurrent = props.activeChapter?.id === ch.id;
                      return (
                        <div
                          key={ch.id}
                          className={`hw-chapter-rule flex items-center justify-between gap-2 py-2.5 text-xs transition-colors ${
                            isCurrent
                              ? 'rounded-md bg-black/[0.06] px-2 shadow-[inset_0_1px_2px_rgba(26,22,17,0.14)]'
                              : 'px-1.5 hover:bg-black/[0.025]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => ch.status === 'ready' && props.onOpenChapter(ch)}
                            className="min-w-0 flex-1 cursor-pointer text-left"
                          >
                            <div
                              className={`truncate text-[13px] ${
                                isCurrent
                                  ? 'font-semibold text-[#1a1815]'
                                  : 'font-medium text-[#3b3731]'
                              }`}
                            >
                              {ch.title}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#666056]">
                              {ch.status === 'ready' && (
                                <span className="inline-flex items-center gap-1">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-700/80" />
                                  <span>{t.statusReady}</span>
                                </span>
                              )}
                              {isBusy && (
                                <span className="inline-flex items-center gap-1 text-[#c44112]">
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  <span className="font-mono-data">{Math.round(ch.progress)}%</span>
                                </span>
                              )}
                              {ch.status === 'pending' && (
                                <span className="inline-flex items-center gap-1">
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#8a8377]" />
                                  <span>{t.statusPending}</span>
                                </span>
                              )}
                            </div>
                          </button>

                          <div className="flex shrink-0 items-center gap-1">
                            {ch.status === 'ready' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => props.onOpenChapter(ch)}
                                  className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium ${
                                    isCurrent
                                      ? 'bg-[var(--hw-signal)] text-white shadow-[0_1px_2px_rgba(130,40,10,0.4)]'
                                      : 'hw-key-l1'
                                  }`}
                                >
                                  {isCurrent ? t.playingBtn : t.playBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => props.onGenerateChapter(ch, true)}
                                  className="hw-key-l1 cursor-pointer rounded p-1 text-[#4e4a43]"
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
                                className="hw-key-l1 cursor-pointer rounded px-1.5 py-0.5 text-[11px] font-medium text-red-800"
                                title="Cancel"
                              >
                                <X className="inline h-3 w-3" />
                              </button>
                            )}
                            {!isBusy && ch.status !== 'ready' && (
                              <button
                                type="button"
                                onClick={() => props.onGenerateChapter(ch, false)}
                                className="hw-key-l1 cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium"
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
              </div>
            </div>
          </div>

          {/* RIGHT BAY: Upper Deck (OLED + Transport + Knobs) | Milled Groove | Lower Paper Well */}
          <div className="hw-right-stack">
            {/* UPPER DECK */}
            <div className="hw-panel p-5">
              {/* 1. Three-Layer Sunken Glass OLED Monitor */}
              <div className="hw-oled-cutout">
                <div className="hw-oled-bezel">
                  <div className="hw-oled-glass px-5 py-4">
                    {/* Subtle diagonal studio glass reflection */}
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(158deg, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0.015) 34%, transparent 35%, transparent 100%)',
                      }}
                    />

                    {/* Top OLED Header Row */}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-mono-data text-xs text-[#8f8a80]">
                          {props.activeChapter?.title ?? t.stageIdleTitle}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {activeSpeakers.slice(0, 3).map((sp) => (
                          <span
                            key={`top-${sp}`}
                            className="rounded-full border border-white/20 bg-white/[0.03] px-3 py-0.5 text-xs text-[#c8c4bc]"
                          >
                            {sp === '旁白' ? t.narratorName : sp}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* High-Density 210-Needle Copper-Amber Waveform */}
                    <div className="relative z-10 my-2 h-32 w-full">
                      <WaveformScrubber
                        currentTime={props.currentTime}
                        duration={props.duration}
                        isPlaying={props.isPlaying}
                        analyser={props.analyser}
                        seedKey={props.activeChapter?.id ?? 1}
                        variant="oled"
                        onSeek={props.onSeek}
                      />
                    </div>

                    {/* Bottom OLED Telemetry & Speaker Capsules */}
                    <div className="relative z-10 flex items-center justify-between gap-2 pt-0.5">
                      <div className="font-mono-data text-[15px] tracking-tight text-[#847f76]">
                        <strong className="font-medium text-[#ede9e0]">{fmt(props.currentTime)}</strong>{' '}
                        / {fmt(props.duration)}
                      </div>

                      <div className="flex items-center gap-2">
                        {activeSpeakers.slice(0, 2).map((sp) => {
                          const speaking = sp === currentSpeaker;
                          const label = sp === '旁白' ? t.narratorName : sp;
                          return (
                            <span
                              key={`bot-${sp}`}
                              className={`rounded-full px-3.5 py-0.5 text-xs font-medium transition-all ${
                                speaking
                                  ? 'bg-[#ef5f28] text-white shadow-[0_0_12px_rgba(239,95,40,0.55)]'
                                  : 'border border-[#ef5f28]/50 bg-[#23140e] text-[#d67a54]'
                              }`}
                            >
                              {label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. L3 3D Rendered Mechanical Keycaps + Dual 3D Machined Knobs */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 px-1">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (!props.isPlaying) props.onTogglePlay();
                    }}
                    disabled={!props.activeChapter}
                    className={`hw-img-btn h-12 w-12 cursor-pointer rounded-[10px] disabled:opacity-45 ${
                      props.isPlaying ? 'text-white' : 'text-[#1c1a17]'
                    }`}
                    title={t.playTitle}
                  >
                    <img
                      src={props.isPlaying ? keySquareAccentImg : keySquareImg}
                      alt=""
                      draggable={false}
                      className="hw-btn-tex hw-btn-tex-idle"
                    />
                    <img
                      src={props.isPlaying ? keySquareAccentImg : keySquarePressedImg}
                      alt=""
                      draggable={false}
                      className="hw-btn-tex hw-btn-tex-pressed"
                    />
                    <Play className="relative z-10 ml-0.5 h-4 w-4 fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (props.isPlaying) props.onTogglePlay();
                    }}
                    disabled={!props.activeChapter}
                    className="hw-img-btn h-12 w-12 cursor-pointer rounded-[10px] text-[#1c1a17] disabled:opacity-45"
                    title={t.pauseTitle}
                  >
                    <img src={keySquareImg} alt="" draggable={false} className="hw-btn-tex hw-btn-tex-idle" />
                    <img src={keySquarePressedImg} alt="" draggable={false} className="hw-btn-tex hw-btn-tex-pressed" />
                    <Pause className="relative z-10 h-4 w-4 fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={props.onStop}
                    disabled={!props.activeChapter}
                    className="hw-img-btn h-12 w-12 cursor-pointer rounded-[10px] text-[#1c1a17] disabled:opacity-45"
                    title="Stop"
                  >
                    <img src={keySquareImg} alt="" draggable={false} className="hw-btn-tex hw-btn-tex-idle" />
                    <img src={keySquarePressedImg} alt="" draggable={false} className="hw-btn-tex hw-btn-tex-pressed" />
                    <Square className="relative z-10 h-3.5 w-3.5 fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={() => props.onSeek(props.currentTime + 15)}
                    disabled={!props.activeChapter}
                    className="hw-img-btn h-12 w-12 cursor-pointer rounded-[10px] text-[#1c1a17] disabled:opacity-45"
                    title={t.forwardTitle}
                  >
                    <img src={keySquareImg} alt="" draggable={false} className="hw-btn-tex hw-btn-tex-idle" />
                    <img src={keySquarePressedImg} alt="" draggable={false} className="hw-btn-tex hw-btn-tex-pressed" />
                    <FastForward className="relative z-10 h-4 w-4 fill-current" />
                  </button>

                  {/* Wide 3D rendered 'scrub' capsule key */}
                  <button
                    type="button"
                    onClick={() => props.onSeek(Math.max(0, props.currentTime - 15))}
                    disabled={!props.activeChapter}
                    className="hw-img-btn ml-1 h-12 w-[128px] cursor-pointer rounded-full text-[14px] font-medium tracking-wide text-[#1c1a17] disabled:opacity-45"
                    title={t.rewindTitle}
                  >
                    <img src={keyPillScrubImg} alt="" draggable={false} className="hw-btn-tex hw-btn-tex-idle" />
                    <img src={keyPillScrubPressedImg} alt="" draggable={false} className="hw-btn-tex hw-btn-tex-pressed" />
                    <span className="relative z-10">scrub</span>
                  </button>
                </div>

                {/* Dual 3D Machined Knobs flanking 1.0x readout */}
                <div className="flex items-center gap-3">
                  <RotaryDial
                    compact
                    normalized={rateNorm}
                    onClick={props.onCycleRate}
                    title={`Playback speed: ${props.playbackRate.toFixed(1)}x (click or drag)`}
                  />
                  <div className="min-w-[52px] text-center">
                    <div className="font-mono-data text-[16px] font-medium text-[#1a1815]">
                      {props.playbackRate.toFixed(1)}x
                    </div>
                    <div className="hw-engraved font-mono-data text-[11px]">
                      BGM {Math.round(props.bgmVolume * 100)}%
                    </div>
                  </div>
                  <RotaryDial
                    compact
                    normalized={volNorm}
                    onClick={props.onCycleBgmVolume}
                    title={`BGM volume: ${Math.round(props.bgmVolume * 100)}% (click or drag)`}
                  />
                </div>
              </div>
            </div>

            {/* LOWER WELL: Beveled Lip + Clean Warm-Paper Synchronized Script Sheet */}
            <div className="hw-panel flex-1 p-5">
              <div className="hw-paper-frame h-full">
                <div ref={scriptScrollRef} className="hw-paper-sheet h-[264px] overflow-y-auto py-3.5">
                  {props.scriptLines.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-sm text-[#7a746a]">
                      {props.activeChapter ? t.loadingScript : t.stageIdleDesc}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {props.scriptLines.map((line, i) => {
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
                            className={`group relative flex w-full cursor-pointer items-start gap-5 py-3 pr-6 pl-8 text-left transition-colors ${
                              isActive ? 'text-[#181613]' : 'text-[#44403a] hover:bg-black/[0.02]'
                            }`}
                          >
                            {/* Flush-left solid warm-orange mechanical tab */}
                            <span
                              className={`absolute top-2 bottom-2 left-0 w-3 rounded-r-[3px] bg-[#f4642c] transition-all duration-200 ${
                                isActive
                                  ? 'translate-x-0 opacity-100 shadow-[1px_0_4px_rgba(244,100,44,0.35)]'
                                  : '-translate-x-full opacity-0'
                              }`}
                            />

                            <span
                              className={`w-20 shrink-0 pt-0.5 text-[15px] ${
                                isActive ? 'font-semibold text-[#181613]' : 'font-normal text-[#787268]'
                              }`}
                            >
                              {speaker}
                            </span>

                            <span
                              className={`flex-1 rounded-[4px] px-2.5 py-0.5 text-[16px] leading-[1.8] ${
                                isActive ? 'bg-[#f4dfd2] font-medium text-[#181613]' : ''
                              }`}
                            >
                              {line.text}
                            </span>

                            <span className="font-mono-data shrink-0 pt-1.5 text-[11px] text-[#8f897e]">
                              {fmt(startSec)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
