import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Cpu, Disc3, FileText, Mic2 } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useTheme } from '../lib/theme';

gsap.registerPlugin(ScrollTrigger);

const STAGE_META = [
  { icon: FileText, waveFreq: 1.2, waveAmp: 0.35 },
  { icon: Cpu, waveFreq: 2.1, waveAmp: 0.58 },
  { icon: Mic2, waveFreq: 3.4, waveAmp: 0.82 },
  { icon: Disc3, waveFreq: 2.6, waveAmp: 0.95 },
];

export function PipelineSection() {
  const { t } = useI18n();
  const { theme } = useTheme();
  const isConsole = theme === 'console';

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef<number>(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px)', () => {
      const trigger = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: '+=2000',
        pin: true,
        scrub: 0.8,
        onUpdate: (self) => {
          progressRef.current = self.progress;
          const idx = Math.min(STAGE_META.length - 1, Math.floor(self.progress * STAGE_META.length));
          setActiveIndex(idx);
        },
      });
      return () => trigger.kill();
    });

    return () => mm.revert();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let time = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      time += 0.022;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const p = progressRef.current;
      const stageIdx = Math.min(STAGE_META.length - 1, Math.round(p * (STAGE_META.length - 1)));
      const meta = STAGE_META[stageIdx];

      ctx.strokeStyle = isConsole
        ? 'rgba(242, 239, 233, 0.1)'
        : 'rgba(24, 24, 27, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(24, h / 2);
      ctx.lineTo(w - 24, h / 2);
      ctx.stroke();

      const layers = 5;
      for (let l = 0; l < layers; l++) {
        const ratio = l / (layers - 1);
        const alpha = 0.18 + (1 - Math.abs(ratio - 0.5) * 2) * 0.62;
        ctx.strokeStyle =
          l === 2 ? '#e85d2a' : `rgba(232, 93, 42, ${alpha.toFixed(2)})`;
        ctx.lineWidth = l === 2 ? 2.0 : 1.0;
        ctx.beginPath();

        const freq = meta.waveFreq * (0.85 + l * 0.14);
        const amp = h * 0.28 * meta.waveAmp * (0.55 + ratio * 0.55);

        for (let x = 24; x <= w - 24; x += 4) {
          const nx = (x - 24) / Math.max(1, w - 48);
          const envelope = Math.sin(nx * Math.PI);
          const y =
            h / 2 +
            Math.sin(nx * Math.PI * 2 * freq + time * (1 + l * 0.18) + p * 6) *
              amp *
              envelope *
              Math.cos(nx * Math.PI * 1.5 - time * 0.5);
          if (x === 24) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      const bars = 36;
      const barSpan = (w - 48) / bars;
      for (let i = 0; i < bars; i++) {
        const nx = i / (bars - 1);
        const env = Math.sin(nx * Math.PI);
        const barH =
          4 +
          Math.abs(Math.sin(i * 0.45 + time * 2.1 + p * 10)) *
            26 *
            meta.waveAmp *
            (0.35 + env * 0.65);
        ctx.fillStyle =
          i / bars <= p + 0.25
            ? 'rgba(232, 93, 42, 0.8)'
            : isConsole
              ? 'rgba(242, 239, 233, 0.16)'
              : 'rgba(24, 24, 27, 0.12)';
        ctx.fillRect(24 + i * barSpan, h - 22 - barH, Math.max(2, barSpan * 0.46), barH);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isConsole]);

  const currentStage = t.stages[activeIndex];
  const ActiveIcon = STAGE_META[activeIndex].icon;

  return (
    <section
      id="pipeline"
      ref={sectionRef}
      className="relative border-t border-[var(--hairline)] bg-[var(--bg-page)] py-20 lg:flex lg:min-h-screen lg:items-center lg:py-0"
    >
      <div className="mx-auto w-full max-w-6xl px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <h2 className="font-display text-3xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-4xl">
            {t.pipelineTitle}
          </h2>
          <p className="max-w-md text-balance text-sm text-[var(--ink-secondary)]">
            {t.pipelineSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 4 stages */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            {t.stages.map((stage, idx) => {
              const Icon = STAGE_META[idx].icon;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    progressRef.current = idx / (t.stages.length - 1);
                  }}
                  className={`btn-tactile cursor-pointer rounded-xl p-5 text-left ${
                    isConsole
                      ? isActive
                        ? 'console-chassis'
                        : 'border border-[var(--hairline)] bg-[#e7e5de]/60 hover:bg-[#ecebe6]'
                      : isActive
                        ? 'border border-[var(--hairline-strong)] bg-white shadow-sm'
                        : 'border border-[var(--hairline)] bg-[var(--bg-well)]/65 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                        isActive
                          ? 'border-[var(--signal)]/30 bg-[var(--signal-soft)] text-[var(--signal)]'
                          : 'border-[var(--hairline)] bg-white/70 text-[var(--ink-secondary)]'
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <div>
                      <div className="font-mono-data text-xs text-[var(--ink-muted)]">
                        {stage.tag}
                      </div>
                      <div className="mt-0.5 text-base font-medium text-[var(--ink-primary)]">
                        {stage.title}
                      </div>
                    </div>
                  </div>
                  {isActive && (
                    <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {stage.summary}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Stage Scope Monitor */}
          <div className="lg:col-span-7">
            <div
              className={`flex h-full min-h-[410px] flex-col justify-between rounded-2xl p-6 sm:p-8 ${
                isConsole
                  ? 'console-chassis'
                  : 'alabaster-shell bg-white'
              }`}
            >
              <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--bg-well)] text-[var(--signal)]">
                    <ActiveIcon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <div>
                    <div className="font-mono-data text-xs text-[var(--ink-muted)]">
                      {currentStage.tag}
                    </div>
                    <h3 className="text-lg font-medium text-[var(--ink-primary)]">
                      {currentStage.title}
                    </h3>
                  </div>
                </div>
                <span className="font-mono-data text-xs text-[var(--ink-muted)]">
                  0{activeIndex + 1} / 0{t.stages.length}
                </span>
              </div>

              <div
                className={`relative my-6 h-56 w-full overflow-hidden rounded-xl ${
                  isConsole
                    ? 'console-oled'
                    : 'border border-[var(--hairline)] bg-[var(--bg-well)]/60'
                }`}
              >
                <canvas ref={canvasRef} className="h-full w-full" />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                {currentStage.specs.map((spec) => (
                  <span
                    key={spec}
                    className={`font-mono-data rounded-lg border border-[var(--hairline)] px-3 py-1.5 text-xs text-[var(--ink-primary)] ${
                      isConsole ? 'bg-[#f6f5f0]' : 'bg-[var(--bg-well)]'
                    }`}
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
