import React from 'react';
import { useI18n } from '../../i18n/I18nContext';

interface Props {
  years: number[];
  yearIndex: number;
  onChangeYearIndex: (idx: number) => void;
  playing: boolean;
  onTogglePlay: () => void;
  playSpeedMs: number;
  onChangeSpeed: (ms: number) => void;
}

export const TimelinePlayer: React.FC<Props> = ({
  years,
  yearIndex,
  onChangeYearIndex,
  playing,
  onTogglePlay,
  playSpeedMs,
  onChangeSpeed,
}) => {
  const { t } = useI18n();
  if (years.length === 0) return null;
  return (
    <div className="player-bar">
      <div className="player-controls">
        <button
          type="button"
          className="btn btn-icon"
          onClick={() => onChangeYearIndex(Math.max(0, yearIndex - 1))}
          aria-label={t('prevYearAria')}
        >
          ◀
        </button>
        <button type="button" className="btn btn-play" onClick={onTogglePlay}>
          {playing ? t('pause') : t('play')}
        </button>
        <button
          type="button"
          className="btn btn-icon"
          onClick={() => onChangeYearIndex(Math.min(years.length - 1, yearIndex + 1))}
          aria-label={t('nextYearAria')}
        >
          ▶
        </button>
        <select value={playSpeedMs} onChange={(e) => onChangeSpeed(Number(e.target.value))}>
          <option value={1200}>0.5x</option>
          <option value={600}>1x</option>
          <option value={300}>2x</option>
          <option value={150}>4x</option>
        </select>
      </div>

      <div className="timeline-row">
        <span>{years[0]}</span>
        <input
          type="range"
          min={0}
          max={years.length - 1}
          value={yearIndex}
          onChange={(e) => onChangeYearIndex(Number(e.target.value))}
          aria-label={t('simYearAria')}
        />
        <span>{years[years.length - 1]}</span>
      </div>
    </div>
  );
};
