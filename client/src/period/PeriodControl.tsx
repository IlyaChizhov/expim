import { Choice } from '../ui/Choice';
import { isReversed, presetPeriod, type Period, type Preset } from './period';

const PRESETS = [
  ['all', 'Всё время'],
  ['month', 'Этот месяц'],
  ['week', '7 дней'],
] as const satisfies readonly (readonly [Preset, string])[];

export function PeriodControl({ period, onChange }: { period: Period; onChange: (period: Period) => void }) {
  const reversed = isReversed(period);
  const dateInput = (side: 'from' | 'to', label: string) => (
    <label>
      {label}
      <input
        type="date"
        value={period[side] ?? ''}
        aria-invalid={reversed}
        aria-describedby={reversed ? 'period-error' : undefined}
        onChange={(event) => onChange({ ...period, preset: null, [side]: event.target.value || null })}
      />
    </label>
  );

  return (
    <div className="period">
      <Choice label="Период" options={PRESETS} value={period.preset} onChange={(p) => onChange(presetPeriod(p))} />
      <div className="period-dates">
        {dateInput('from', 'с')}
        {dateInput('to', 'по')}
      </div>
      {reversed && (
        <p id="period-error" className="period-error" role="alert">
          Начало периода позже конца. Исправьте одну из дат.
        </p>
      )}
    </div>
  );
}
