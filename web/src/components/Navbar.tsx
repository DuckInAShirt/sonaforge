import { ArrowUpRight, Globe, Layers, Sliders } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useTheme } from '../lib/theme';

interface NavbarProps {
  engineOnline: boolean;
  onJumpToStudio: () => void;
}

export function Navbar({ engineOnline, onJumpToStudio }: NavbarProps) {
  const { locale, toggleLocale, t } = useI18n();
  const { theme, setTheme } = useTheme();
  const isConsole = theme === 'console';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 border-b border-[var(--hairline)] backdrop-blur-md ${
        isConsole ? 'bg-[#eae9e3]/90' : 'bg-[#fbfbf9]/90'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <a
          href="#hero"
          className="flex items-center gap-2.5 text-[var(--ink-primary)] no-underline"
        >
          <span className="font-display text-base font-bold tracking-[-0.015em]">
            SONAFORGE
          </span>
          <span
            className="h-2 w-2 rounded-full bg-[var(--signal)]"
            title={engineOnline ? t.engineOnline : t.engineOffline}
          />
          <span className="hidden text-xs text-[var(--ink-muted)] sm:inline">
            {t.brandSub}
          </span>
        </a>

        <nav className="hidden items-center gap-7 text-sm text-[var(--ink-secondary)] md:flex">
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

        <div className="flex items-center gap-2.5">
          {/* Dual Aesthetic Switcher: Console <-> Alabaster */}
          <div
            className={`flex items-center rounded-lg p-0.5 text-xs ${
              isConsole
                ? 'console-well'
                : 'border border-[var(--hairline)] bg-[var(--bg-well)]'
            }`}
            role="group"
            aria-label="Theme style"
          >
            <button
              type="button"
              onClick={() => setTheme('console')}
              className={`btn-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium ${
                isConsole
                  ? 'bg-[#f8f7f3] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{t.themeConsole}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('alabaster')}
              className={`btn-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium ${
                !isConsole
                  ? 'bg-white text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{t.themeAlabaster}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={toggleLocale}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] ${
              isConsole
                ? 'console-key'
                : 'btn-tactile border border-[var(--hairline)] bg-white'
            }`}
            aria-label="Switch language"
          >
            <Globe className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="font-mono-data">{locale === 'zh' ? 'EN' : '中文'}</span>
          </button>

          <button
            type="button"
            onClick={onJumpToStudio}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium ${
              isConsole
                ? 'console-key-accent'
                : 'btn-tactile bg-[var(--ink-primary)] text-white hover:bg-[#2a2a2f]'
            }`}
          >
            <span>{t.enterStudio}</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </header>
  );
}
