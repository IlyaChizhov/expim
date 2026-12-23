import type { RequestError } from '../api';

export function LoadError({ error, onRetry }: { error: RequestError; onRetry: () => void }) {
  return (
    <div className="load-error" role="alert">
      <p>
        <strong>{error.message}.</strong> Данные не загружены.
      </p>
      <button type="button" className="primary" onClick={onRetry}>
        Повторить
      </button>
    </div>
  );
}
