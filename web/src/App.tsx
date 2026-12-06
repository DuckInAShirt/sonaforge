import { useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { PipelineSection } from './components/PipelineSection';
import { StudioSection } from './components/StudioSection';
import { MaterialLab } from './lab/MaterialLab';
import { LocaleProvider, useI18n } from './lib/i18n';
import { ThemeProvider } from './lib/theme';

function AppShell() {
  const [engineOnline, setEngineOnline] = useState(false);
  const { t } = useI18n();

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--ink-primary)]">
      <Navbar
        engineOnline={engineOnline}
        onJumpToStudio={() => scrollTo('studio')}
      />

      <main>
        <HeroSection
          onEnterStudio={() => scrollTo('studio')}
          onExplorePipeline={() => scrollTo('pipeline')}
        />
        <PipelineSection />
        <StudioSection onOnlineChange={setEngineOnline} />
      </main>

      <footer className="border-t border-[var(--hairline)] bg-[var(--bg-page)] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-xs text-[var(--ink-muted)] sm:flex-row">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-[var(--ink-primary)]">
              SONAFORGE
            </span>
            <span>· {t.footerDesc}</span>
          </div>
          <div>{t.footerNotice}</div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  const labParam =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('lab') : null;

  return (
    <ThemeProvider>
      <LocaleProvider>
        {labParam ? <MaterialLab shotMode={labParam === 'shot'} /> : <AppShell />}
      </LocaleProvider>
    </ThemeProvider>
  );
}
