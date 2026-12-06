import { AudioWaveform, ArrowUpRight, Globe } from 'lucide-react';
import { useI18n } from '../lib/i18n';

interface NavbarProps {
  engineOnline: boolean;
  onJumpToStudio: () => void;
}

export function Navbar({ engineOnline, onJumpToStudio }: NavbarProps) {
  const { locale, toggleLocale, t } = useI18n();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-[var(--hairline)] bg-[#08090c]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <a
          href="#hero"
          className="group flex items-center gap-3 text-[var(--ink-primary)] no-underline"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--signal)]">
            <AudioWaveform className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <span className="font-display text-base font-bold tracking-[-0.015em]">
            SONAFORGE
          </span>
          <span className="hidden text-xs text-[var(--ink-muted)] sm:inline">
            {t.brandSub}
          </span>
        </a>

        <nav className="hidden items-center gap-8 text-sm text-[var(--ink-secondary)] md:flex">
          <a
            href="#pipeline"
            className="transition-colors duration-150 hover:text-[var(--ink-primary)]"
          >
            {t.navPipeline}
          </a>
          <a
            href="#studio"
            className="transition-colors duration-150 hover:text-[var(--ink-primary)]"
          >
            {t.navStudio}
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <div
            className="hidden items-center gap-2 text-xs text-[var(--ink-secondary)] sm:flex"
            title={engineOnline ? t.engineOnline : t.engineOffline}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                engineOnline ? 'bg-emerald-500' : 'bg-[var(--ink-muted)]'
              }`}
            />
            <span>{engineOnline ? t.engineOnline : t.engineOffline}</span>
          </div>

          <button
            type="button"
            onClick={toggleLocale}
            className="btn-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--hairline-strong)] hover:text-[var(--ink-primary)]"
            aria-label="Switch language"
            title={locale === 'zh' ? 'Switch to English' : '切换为中文'}
          >
            <Globe className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="font-mono-data">{locale === 'zh' ? 'EN' : '中文'}</span>
          </button>

          <button
            type="button"
            onClick={onJumpToStudio}
            className="btn-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-4 py-2 text-xs font-medium text-[#08090c] hover:bg-white"
          >
            <span>{t.enterStudio}</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </header>
  );
}
