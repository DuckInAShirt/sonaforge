import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowDown, Play, SlidersHorizontal } from 'lucide-react';
import WebThreads from './reactbits/WebThreads/WebThreads';
import BlurText from './reactbits/BlurText/BlurText';
import Magnet from './reactbits/Magnet/Magnet';
import { useI18n } from '../lib/i18n';
import { useTheme } from '../lib/theme';

interface HeroSectionProps {
  onEnterStudio: () => void;
  onExplorePipeline: () => void;
}

export function HeroSection({ onEnterStudio, onExplorePipeline }: HeroSectionProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const { t } = useI18n();
  const { theme } = useTheme();
  const isConsole = theme === 'console';

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 14,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        delay: 0.12,
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  if (isConsole) {
    /* Console Mode: Anodized Aluminum Hardware Faceplate + Recessed Dark OLED WebThreads Scope */
    return (
      <section
        id="hero"
        ref={containerRef}
        className="relative flex min-h-[100svh] w-full flex-col justify-center bg-[var(--bg-page)] px-6 pt-24 pb-12"
      >
        <div className="console-chassis mx-auto w-full max-w-6xl rounded-3xl p-6 sm:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left Hardware Faceplate Typography */}
            <div className="lg:col-span-6">
              <h1 className="font-display text-4xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-6xl">
                <BlurText
                  text="SONAFORGE"
                  animateBy="letters"
                  effect="focus"
                  direction="bottom"
                  delay={34}
                  stepDuration={0.26}
                  trigger="load"
                  className="justify-start"
                />
              </h1>

              <p className="hero-reveal mt-4 text-xl font-medium leading-snug text-[var(--ink-primary)] sm:text-2xl">
                {t.heroSubtitle}
              </p>

              <p className="hero-reveal mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {t.heroBody}
              </p>

              <div className="hero-reveal mt-7 flex flex-wrap items-center gap-3">
                <Magnet padding={28} magnetStrength={0.18} maxOffset={6} scale={1.01}>
                  <button
                    type="button"
                    onClick={onEnterStudio}
                    className="console-key-accent inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium"
                  >
                    <Play className="h-4 w-4 fill-current" strokeWidth={1.75} />
                    <span>{t.heroPrimaryCta}</span>
                  </button>
                </Magnet>

                <button
                  type="button"
                  onClick={onExplorePipeline}
                  className="console-key inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium text-[var(--ink-primary)]"
                >
                  <SlidersHorizontal className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span>{t.heroSecondaryCta}</span>
                </button>
              </div>
            </div>

            {/* Right Recessed Matte-Black OLED Acoustic Oscilloscope */}
            <div className="lg:col-span-6">
              <div className="console-oled relative h-[320px] w-full overflow-hidden rounded-2xl sm:h-[360px]">
                <WebThreads
                  colors={['#e85d2a', '#f59e0b', '#c2410c']}
                  coreColor="#ffd6b8"
                  backgroundColor="#0f1116"
                  threadCount={8}
                  speed={0.22}
                  frequency={3.1}
                  spread={0.26}
                  position={0.5}
                  pinch={0.34}
                  glow={0.018}
                  falloff={0.68}
                  thickness={1.1}
                  brightness={0.56}
                  opacity={0.95}
                  mouseInteraction={true}
                  mouseStrength={0.5}
                  pulseOnClick={true}
                  shimmer={false}
                />
                <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between font-mono-data text-[11px] text-[#9a968e]">
                  <span>OLED // ACOUSTIC FIELD</span>
                  <span className="text-[#e85d2a]">24 kHz · -19 LUFS</span>
                </div>
                <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between font-mono-data text-[11px] text-[#7a7770]">
                  <span>{t.heroSpec1}</span>
                  <span>{t.heroSpec2}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Engraved Hardware Spec Footer */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] pt-4 font-mono-data text-xs text-[var(--ink-secondary)]">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <span>{t.heroSpec1}</span>
              <span>{t.heroSpec2}</span>
              <span>{t.heroSpec3}</span>
            </div>
            <button
              type="button"
              onClick={onExplorePipeline}
              className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <span>{t.scrollDown}</span>
              <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </section>
    );
  }

  /* Alabaster Mode: Pure Gallery-White Editorial Canvas + Delicate Light-Mode Acoustic Threads */
  return (
    <section
      id="hero"
      ref={containerRef}
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[var(--bg-page)] pt-24 pb-10"
    >
      <div className="pointer-events-auto absolute inset-0 z-0">
        <WebThreads
          colors={['#e85d2a', '#9a8f80', '#d97706']}
          coreColor="#e85d2a"
          backgroundColor="#fbfbf9"
          lightMode={true}
          threadCount={7}
          speed={0.18}
          frequency={2.6}
          spread={0.22}
          position={0.76}
          pinch={0.34}
          glow={0.01}
          falloff={0.75}
          thickness={0.95}
          brightness={0.48}
          opacity={0.78}
          mouseInteraction={true}
          mouseStrength={0.4}
          pulseOnClick={true}
          shimmer={false}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, #fbfbf9 0%, rgba(251,251,249,0.92) 40%, rgba(251,251,249,0.2) 74%, #fbfbf9 100%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-start justify-center px-6 pb-20 sm:pb-24">
        <h1 className="font-display text-5xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-7xl lg:text-[4.8rem] lg:leading-[1.04]">
          <BlurText
            text="SONAFORGE"
            animateBy="letters"
            effect="focus"
            direction="bottom"
            delay={34}
            stepDuration={0.26}
            trigger="load"
            className="justify-start"
          />
        </h1>

        <p className="hero-reveal mt-5 max-w-2xl text-xl font-medium leading-snug text-[var(--ink-primary)] sm:text-3xl">
          {t.heroSubtitle}
        </p>

        <p className="hero-reveal mt-4 max-w-xl text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
          {t.heroBody}
        </p>

        <div className="hero-reveal mt-8 flex flex-wrap items-center gap-3">
          <Magnet padding={32} magnetStrength={0.18} maxOffset={6} scale={1.01}>
            <button
              type="button"
              onClick={onEnterStudio}
              className="btn-tactile inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--ink-primary)] px-6 py-3 text-sm font-medium text-white hover:bg-[#2a2a30]"
            >
              <Play className="h-4 w-4 fill-current" strokeWidth={1.75} />
              <span>{t.heroPrimaryCta}</span>
            </button>
          </Magnet>

          <button
            type="button"
            onClick={onExplorePipeline}
            className="btn-tactile inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--hairline-strong)] bg-white px-5 py-3 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-well)]"
          >
            <SlidersHorizontal className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
            <span>{t.heroSecondaryCta}</span>
          </button>
        </div>
      </div>

      <div className="hero-reveal relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] px-6 pt-4 text-xs text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono-data">
          <span>{t.heroSpec1}</span>
          <span>{t.heroSpec2}</span>
          <span>{t.heroSpec3}</span>
        </div>

        <button
          type="button"
          onClick={onExplorePipeline}
          className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <span>{t.scrollDown}</span>
          <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </section>
  );
}
