import React, { useMemo, useState } from 'react';
import { apiClient } from '../../api/client';
import { useI18n } from '../../i18n/I18nContext';
import type { MetaResponse, ParameterSet, SimulationRecord } from '../../types/simulator';

interface Props {
  approvedParams: ParameterSet[];
  meta: MetaResponse | null;
  onClose: () => void;
  onLaunched: (sim: SimulationRecord) => void;
}

export const LaunchSimModal: React.FC<Props> = ({ approvedParams, meta, onClose, onLaunched }) => {
  const { lang, t } = useI18n();
  const { minYear, maxYear, maxCol, maxRow } = useMemo(() => {
    const climateYears = meta?.available_years.climate ?? [];
    return {
      minYear: climateYears.length ? Math.min(...climateYears) : 2004,
      maxYear: climateYears.length ? Math.max(...climateYears) : 2035,
      maxCol: (meta?.grid.cols ?? 706) - 1,
      maxRow: (meta?.grid.rows ?? 546) - 1,
    };
  }, [meta]);

  const [paramId, setParamId] = useState(approvedParams[0]?.id ?? '');
  const [name, setName] = useState(
    `${t('defaultSimNamePrefix')} ${new Date().toLocaleTimeString(lang === 'pl' ? 'pl-PL' : 'en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    })}`
  );
  const [startYear, setStartYear] = useState(minYear);
  const [endYear, setEndYear] = useState(maxYear);
  const [seed, setSeed] = useState(20261026);
  const [trials, setTrials] = useState(1200);
  const [originX, setOriginX] = useState(meta?.grid.origin[0] ?? 275);
  const [originY, setOriginY] = useState(meta?.grid.origin[1] ?? 328);
  const [initCount, setInitCount] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedParam = approvedParams.find((p) => p.id === paramId);

  const validate = (): string | null => {
    if (!paramId) return t('valSelectParam');
    if (!name.trim()) return t('valEnterName');
    if (!Number.isInteger(startYear) || startYear < minYear || startYear > maxYear - 1) {
      return t('valStartYear', { min: minYear, max: maxYear - 1 });
    }
    if (!Number.isInteger(endYear) || endYear < minYear + 1 || endYear > maxYear) {
      return t('valEndYear', { min: minYear + 1, max: maxYear });
    }
    if (endYear <= startYear) {
      return t('valEndGtStart');
    }
    if (!Number.isInteger(seed) || seed < 0 || seed > 2147483647) {
      return t('valSeed');
    }
    if (!Number.isInteger(trials) || trials < 50 || trials > 3000) {
      return t('valTrials');
    }
    if (!Number.isInteger(originX) || originX < 0 || originX > maxCol) {
      return t('valOriginX', { max: maxCol });
    }
    if (!Number.isInteger(originY) || originY < 0 || originY > maxRow) {
      return t('valOriginY', { max: maxRow });
    }
    if (!Number.isInteger(initCount) || initCount < 1 || initCount > 1000) {
      return t('valInitCount');
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validate();
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const sim = await apiClient.launchSimulation({
        name: name.trim(),
        param_set_id: paramId,
        start_year: startYear,
        end_year: endYear,
        seed,
        dispersal_trials_per_source: trials,
        initial_colonies: [{ cell: [originX, originY], count: initCount }],
      });
      onLaunched(sim);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('launchErr'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{t('launchTitle')}</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t('close')}
          </button>
        </div>

        {approvedParams.length === 0 ? (
          <p className="hint">{t('noApprovedParams')}</p>
        ) : (
          <form onSubmit={handleSubmit} className="launch-form" noValidate>
            <label>
              <span>{t('paramSetLabel')}</span>
              <select value={paramId} onChange={(e) => setParamId(e.target.value)} required>
                {approvedParams.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.fitness_score !== null ? ` (fitness: ${p.fitness_score.toFixed(4)})` : ''}
                  </option>
                ))}
              </select>
            </label>

            {selectedParam && (
              <div className="param-preview">
                {selectedParam.id === 'prm_default'
                  ? lang === 'pl'
                    ? 'Domyślny zestaw parametrów modelu.'
                    : 'Default calibrated model parameter set.'
                  : selectedParam.description || t('paramFallbackDesc', { id: selectedParam.id })}
              </div>
            )}

            <label>
              <span>{t('simNameLabel')}</span>
              <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={160} />
            </label>

            <div className="form-row">
              <label>
                <span>{t('startYearLabel', { min: minYear, max: maxYear - 1 })}</span>
                <input
                  type="number"
                  min={minYear}
                  max={maxYear - 1}
                  value={startYear}
                  onChange={(e) => setStartYear(Number(e.target.value))}
                />
              </label>
              <label>
                <span>{t('endYearLabel', { min: minYear + 1, max: maxYear })}</span>
                <input
                  type="number"
                  min={minYear + 1}
                  max={maxYear}
                  value={endYear}
                  onChange={(e) => setEndYear(Number(e.target.value))}
                />
              </label>
              <label>
                <span>Seed</span>
                <input
                  type="number"
                  min={0}
                  max={2147483647}
                  value={seed}
                  onChange={(e) => setSeed(Number(e.target.value))}
                />
              </label>
            </div>

            <div className="param-preview">{t('allowedRangeNote', { min: minYear, max: maxYear })}</div>

            <div className="form-row">
              <label>
                <span>{t('dispersalTrialsLabel')}</span>
                <input
                  type="number"
                  min={50}
                  max={3000}
                  step={50}
                  value={trials}
                  onChange={(e) => setTrials(Number(e.target.value))}
                />
              </label>
              <label>
                <span>{t('startXLabel', { max: maxCol })}</span>
                <input
                  type="number"
                  min={0}
                  max={maxCol}
                  value={originX}
                  onChange={(e) => setOriginX(Number(e.target.value))}
                />
              </label>
              <label>
                <span>{t('startYLabel', { max: maxRow })}</span>
                <input
                  type="number"
                  min={0}
                  max={maxRow}
                  value={originY}
                  onChange={(e) => setOriginY(Number(e.target.value))}
                />
              </label>
              <label>
                <span>{t('initColoniesLabel')}</span>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={initCount}
                  onChange={(e) => setInitCount(Number(e.target.value))}
                />
              </label>
            </div>

            {error && <div className="error-banner">{error}</div>}

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                {t('cancel')}
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? t('submittingBtn') : t('launchInBgBtn')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
