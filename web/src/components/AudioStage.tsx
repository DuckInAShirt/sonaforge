import { useEffect, useRef, useState } from 'react';
import {
  FastForward,
  Pause,
  Play,
  Rewind,
  Volume2,
} from 'lucide-react';
import { api, type Chapter, type ScriptLine } from '../lib/api';
import { useI18n } from '../lib/i18n';

interface AudioStageProps {
  bookTitle: string;
  chapter: Chapter | null;
  scriptLines: ScriptLine[];
  moodLabel?: string;
}

const RATES = [0.8, 1.0, 1.2, 1.5, 2.0];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function AudioStage({ bookTitle, chapter, scriptLines, moodLabel }: AudioStageProps) {
  const { t } = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceConnectedRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rateIdx, setRateIdx] = useState(1); // 1.0x
  const [audioCacheBust, setAudioCacheBust] = useState(0);

  const chapterId = chapter?.id ?? null;

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(chapter?.duration_sec ?? 0);
    setAudioCacheBust(Date.now());
  }, [chapterId, chapter?.duration_sec]);

  // Connect Web Audio AnalyserNode on first play
  const ensureAnalyser = () => {
    const audio = audioRef.current;
    if (!audio || sourceConnectedRef.current) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
      // Fallback gracefully if AudioContext cannot attach
    }
  };

  // Real-time Canvas Acoustic Visualizer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;
    const bins = new Uint8Array(64);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      phase += 0.04;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const barCount = 44;
      const gap = 3;
      const barW = Math.max(2, (w - gap * (barCount - 1)) / barCount);

      let hasLive = false;
      if (isPlaying && analyserRef.current) {
        analyserRef.current.getByteFrequencyData(bins);
        hasLive = true;
      }

      for (let i = 0; i < barCount; i++) {
        const norm = i / (barCount - 1);
        const centerWeight = Math.sin(norm * Math.PI);
        let amp = 0.08 + centerWeight * 0.08 * (0.5 + 0.5 * Math.sin(phase + i * 0.35));
        if (hasLive) {
          const binVal = bins[Math.min(bins.length - 1, Math.floor(i * 1.1))] / 255;
          amp = Math.max(0.08, binVal * 0.92);
        }
        const barH = Math.max(3, amp * (h - 6));
        const x = i * (barW + gap);
        const y = (h - barH) / 2;

        ctx.fillStyle = isPlaying
          ? `rgba(255, 107, 44, ${(0.32 + amp * 0.68).toFixed(2)})`
          : 'rgba(244, 241, 234, 0.16)';
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isPlaying]);

  // Active script line index
  const currentMs = currentTime * 1000;
  const activeLineIdx = scriptLines.findIndex(
    (line) => currentMs >= line.start_ms && currentMs < line.end_ms,
  );

  // Smooth scroll teleprompter when active line changes
  useEffect(() => {
    if (activeLineIdx >= 0 && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLineIdx]);

  // Periodically save playback progress
  useEffect(() => {
    if (!chapterId || !isPlaying) return;
    const timer = window.setInterval(() => {
      if (audioRef.current && audioRef.current.currentTime > 1) {
        api.saveChapterProgress(chapterId, audioRef.current.currentTime).catch(() => {});
      }
    }, 6000);
    return () => window.clearInterval(timer);
  }, [chapterId, isPlaying]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !chapterId) return;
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
    if (audioRef.current) {
      audioRef.current.playbackRate = RATES[next];
    }
  };

  if (!chapter) {
    return (
      <div className="flex h-full min-h-[540px] flex-col items-center justify-center rounded-2xl border border-[var(--hairline)] bg-[#0b0d13] p-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--hairline-strong)] bg-[#12151e] text-[var(--signal)]">
          <Volume2 className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-[var(--ink-primary)]">
          {t.stageIdleTitle}
        </h3>
        <p className="mt-2 max-w-xs text-sm text-[var(--ink-secondary)]">
          {t.stageIdleDesc}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-[560px] flex-col justify-between rounded-2xl border border-[var(--hairline)] bg-[#0b0d13] p-5">
      {/* Hidden native audio element */}
      <audio
        ref={audioRef}
        src={`${api.getChapterAudioUrl(chapter.id)}?t=${audioCacheBust}`}
        crossOrigin="anonymous"
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration || chapter.duration_sec || 0);
            audioRef.current.playbackRate = RATES[rateIdx];
          }
        }}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Top Stage Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[var(--hairline)] pb-4">
        <div className="min-w-0">
          <div className="truncate text-xs text-[var(--ink-secondary)]">{bookTitle}</div>
          <h3 className="mt-1 truncate text-base font-semibold text-[var(--ink-primary)]">
            {chapter.title}
          </h3>
        </div>
        {moodLabel && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--ink-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal)]" />
            <span>{moodLabel}</span>
          </span>
        )}
      </div>

      {/* Live Synchronized Script Teleprompter */}
      <div className="script-fade-mask my-4 flex-1 overflow-y-auto px-1 py-6" style={{ maxHeight: '320px' }}>
        {scriptLines.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-[var(--ink-muted)]">
            {t.loadingScript}
          </div>
        ) : (
          <div className="space-y-3">
            {scriptLines.map((line, i) => {
              const isActive = i === activeLineIdx;
              const rawSpeaker = line.speaker_name || '旁白';
              const isNarrator = rawSpeaker === '旁白';
              const speaker = isNarrator ? t.narratorName : rawSpeaker;
              const startSec = (line.start_ms ?? 0) / 1000;
              return (
                <button
                  key={line.id ?? `${line.line_index}-${i}`}
                  ref={isActive ? activeLineRef : null}
                  type="button"
                  onClick={() => {
                    seekTo(startSec + 0.05);
                    if (audioRef.current?.paused) togglePlay();
                  }}
                  className={`btn-tactile block w-full cursor-pointer rounded-xl border p-3.5 text-left ${
                    isActive
                      ? 'border-[var(--signal)]/50 bg-[#151822] text-[var(--ink-primary)]'
                      : 'border-transparent bg-transparent text-[var(--ink-secondary)]/75 hover:bg-[#11141c] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={
                        isActive
                          ? 'font-semibold text-[var(--signal)]'
                          : isNarrator
                            ? 'text-[var(--ink-muted)]'
                            : 'text-[var(--ink-secondary)]'
                      }
                    >
                      {speaker}
                      {line.emotion ? ` · ${line.emotion}` : ''}
                    </span>
                    <span className="font-mono-data text-[10px] text-[var(--ink-muted)]">
                      {formatTime(startSec)}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed">{line.text}</p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Acoustic Spectrum + Transport Controls */}
      <div className="border-t border-[var(--hairline)] pt-4">
        <div className="mb-3 h-11 w-full">
          <canvas ref={canvasRef} className="h-full w-full" />
        </div>

        <input
          type="range"
          min={0}
          max={Math.max(1, duration)}
          step={0.1}
          value={Math.min(currentTime, Math.max(1, duration))}
          onChange={(e) => seekTo(Number(e.target.value))}
          className="acoustic-range w-full cursor-pointer"
          aria-label="播放进度"
        />

        <div className="mt-1.5 flex items-center justify-between font-mono-data text-[11px] text-[var(--ink-muted)]">
          <span>{formatTime(currentTime)}</span>
          <span>-{formatTime(Math.max(0, duration - currentTime))}</span>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={cycleRate}
            className="btn-tactile font-mono-data cursor-pointer rounded-full border border-[var(--hairline)] bg-[#12151e] px-3 py-1.5 text-xs text-[var(--ink-primary)] hover:border-[var(--hairline-strong)]"
          >
            {RATES[rateIdx].toFixed(1)}x
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => seekTo(currentTime - 15)}
              className="btn-tactile flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--hairline)] bg-[#12151e] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              title={t.rewindTitle}
            >
              <Rewind className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              className="btn-tactile flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[var(--signal)] text-[#08090c] hover:bg-[var(--signal-hover)]"
              title={isPlaying ? t.pauseTitle : t.playTitle}
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => seekTo(currentTime + 15)}
              className="btn-tactile flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--hairline)] bg-[#12151e] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              title={t.forwardTitle}
            >
              <FastForward className="h-4 w-4" />
            </button>
          </div>

          <span className="font-mono-data text-[11px] text-[var(--ink-muted)]">
            {scriptLines.length > 0 ? `${scriptLines.length} ${t.linesUnit}` : 'AUDIO'}
          </span>
        </div>
      </div>
    </div>
  );
}
