import React from 'react';
import { useI18n } from '../../i18n/I18nContext';
import type { AppView, SimulationRecord, ThemeMode } from '../../types/simulator';

interface Props {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  activeSim: SimulationRecord | null;
  runningCount: number;
  onOpenDrawer: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const Topbar: React.FC<Props> = ({
  activeView,
  onChangeView,
  activeSim,
  runningCount,
  onOpenDrawer,
  theme,
  onToggleTheme,
}) => {
  const { lang, setLang, t } = useI18n();

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand">
          <span className="brand-mark">V</span>
          <span>VESPA</span>
        </div>

        <nav className="main-nav" aria-label={t('mainNavAria')}>
          <button
            type="button"
            className={`nav-btn ${activeView === 'simulator' ? 'active' : ''}`}
            onClick={() => onChangeView('simulator')}
          >
            {t('navSimulator')}
          </button>
          <button
            type="button"
            className={`nav-btn ${activeView === 'guide' ? 'active' : ''}`}
            onClick={() => onChangeView('guide')}
          >
            {t('navGuide')}
          </button>
          <button
            type="button"
            className={`nav-btn ${activeView === 'technical' ? 'active' : ''}`}
            onClick={() => onChangeView('technical')}
          >
            {t('navTechnical')}
          </button>
        </nav>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="active-sim-trigger"
          onClick={onOpenDrawer}
          title={t('simSelectTooltip')}
        >
          <span className="sim-trigger-label">{t('simSelectLabel')}</span>
          <span className="sim-trigger-marquee">
            <span className="active-sim-name">
              {activeSim ? activeSim.name : t('simNoneSelected')}
            </span>
          </span>
          {runningCount > 0 && (
            <span className="running-count-badge">
              <span className="pulse-dot" />
              {t('runningInBg', { count: runningCount })}
            </span>
          )}
        </button>

        <div className="segmented" role="group" aria-label={t('langSwitchAria')}>
          <button
            type="button"
            className={`seg-btn ${lang === 'en' ? 'active' : ''}`}
            onClick={() => setLang('en')}
          >
            EN
          </button>
          <button
            type="button"
            className={`seg-btn ${lang === 'pl' ? 'active' : ''}`}
            onClick={() => setLang('pl')}
          >
            PL
          </button>
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={onToggleTheme}
          title={t('themeToggleTooltip')}
        >
          {theme === 'dark' ? t('themeLight') : t('themeDark')}
        </button>
      </div>
    </header>
  );
};
