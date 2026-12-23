import { useState } from 'react';
import { post } from '../api';

type Step = 'idle' | 'confirm' | 'sending' | 'done' | 'failed';

export function ResetData({ onReset }: { onReset: () => void }) {
  const [step, setStep] = useState<Step>('idle');

  async function reset() {
    setStep('sending');
    try {
      await post('/api/reset');
      setStep('done');
      onReset();
    } catch {
      setStep('failed');
    }
  }

  return (
    <div className="reset">
      {step === 'idle' || step === 'done' ? (
        <button type="button" className="quiet" autoFocus={step === 'done'} onClick={() => setStep('confirm')}>
          Вернуть данные задания
        </button>
      ) : (
        <div role="group" aria-labelledby="reset-question">
          <p id="reset-question">Удалить все добавленные операции и вернуть исходные данные задания?</p>
          <div className="actions">
            <button type="button" className="quiet" autoFocus onClick={() => setStep('idle')}>
              Отмена
            </button>
            <button type="button" className="primary" disabled={step === 'sending'} onClick={reset}>
              {step === 'sending' ? 'Возвращаем…' : 'Вернуть данные'}
            </button>
          </div>
        </div>
      )}
      <p role="status" className={step === 'failed' ? 'error' : undefined}>
        {step === 'done' && 'Данные задания возвращены.'}
        {step === 'failed' && 'Не удалось вернуть данные: сервер не выполнил запрос. Попробуйте ещё раз.'}
      </p>
    </div>
  );
}
