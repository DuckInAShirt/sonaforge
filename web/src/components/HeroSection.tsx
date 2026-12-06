import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowDown, Play, SlidersHorizontal } from 'lucide-react';
import WebThreads from './reactbits/WebThreads/WebThreads';
import BlurText from './reactbits/BlurText/BlurText';
import Magnet from './reactbits/Magnet/Magnet';
import { useI18n } from '../lib/i18n';

interface HeroSectionProps {
  onEnterStudio: () => void;
  onExplorePipeline: () => void;
}

export function HeroSection({ onEnterStudio, onExplorePipeline }: HeroSectionProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const { t } = useI18n();

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 16,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: 'power3.out',
        delay: 0.18,
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="hero"
      ref={containerRef}
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden pt-24 pb-10"
    >
      {/* Acoustic Horizon WebGL2 Field — positioned low so headline sits on calm obsidian space */}
      <div className="pointer-events-auto absolute inset-0 z-0">
        <WebThreads
          colors={['#e86a2c', '#c9561e', '#9a3412', '#f59e0b']}
          coreColor="#f8d2b8"
          backgroundColor="#08090c"
          threadCount={8}
          speed={0.2}
          frequency={2.8}
          spread={0.22}
          position={0.74}
          pinch={0.34}
          glow={0.016}
          falloff={0.72}
          thickness={1.0}
          brightness={0.46}
          opacity={0.86}
          mouseInteraction={true}
          mouseStrength={0.45}
          pulseOnClick={true}
          shimmer={false}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, #08090c 0%, rgba(8,9,12,0.88) 38%, rgba(8,9,12,0.18) 72%, #08090c 100%)',
          }}
        />
      </div>

      {/* Upper Optical-Center Editorial Copy Block */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-start justify-center px-6 pb-20 sm:pb-28">
        <h1 className="font-display text-5xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-7xl lg:text-[5rem] lg:leading-[1.04]">
          <BlurText
            text="SONAFORGE"
            animateBy="letters"
            effect="focus"
            direction="bottom"
            delay={38}
            stepDuration={0.28}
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
          <Magnet padding={36} magnetStrength={0.22} maxOffset={8} scale={1.01}>
            <button
              type="button"
              onClick={onEnterStudio}
              className="btn-tactile inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--ink-primary)] px-6 py-3 text-sm font-medium text-[#08090c] hover:bg-white"
            >
              <Play className="h-4 w-4 fill-current" strokeWidth={1.75} />
              <span>{t.heroPrimaryCta}</span>
            </button>
          </Magnet>

          <button
            type="button"
            onClick={onExplorePipeline}
            className="btn-tactile inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)]/85 px-5 py-3 text-sm font-medium text-[var(--ink-primary)] backdrop-blur-sm hover:bg-[var(--bg-elevated)]"
          >
            <SlidersHorizontal className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
            <span>{t.heroSecondaryCta}</span>
          </button>
        </div>
      </div>

      {/* Quiet Architecture Telemetry Strip */}
      <div className="hero-reveal relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] px-6 pt-4 text-xs text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono-data">
          <span>{t.heroSpec1}</span>
          <span>{t.heroSpec2}</span>
          <span>{t.heroSpec3}</span>
        </div>

        <button
          type="button"
          onClick={onExplorePipeline}
          className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
        >
          <span>{t.scrollDown}</span>
          <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </section>
  );
}
