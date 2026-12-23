import { useCallback, useEffect, useState } from 'react';
import type { ApiError } from '../../shared/contract';

export type * from '../../shared/contract';

/** Ошибка запроса. status = 0, если ответа от сервера не было. */
export class RequestError extends Error {
  constructor(
    readonly status: number,
    readonly body: Partial<ApiError>,
  ) {
    super(body.message ?? (status === 0 ? 'Сервер не отвечает' : 'Сервер ответил с ошибкой'));
  }
}

async function request(url: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new RequestError(0, {});
  }
  if (!response.ok) {
    const rejected = response.status === 400 || response.status === 422;
    throw new RequestError(response.status, rejected ? await response.json().catch(() => ({})) : {});
  }
  return response;
}

export async function post<T = void>(url: string, body?: unknown): Promise<T> {
  const response = await request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  return response.status === 204 ? (undefined as T) : response.json();
}

export function withParams(path: string, params: Record<string, string | number | null | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined) query.set(key, String(value));
  }
  return query.size ? `${path}?${query}` : path;
}

interface QueryState<T> {
  data: T | null;
  error: RequestError | null;
  loading: boolean;
}

/**
 * Загружает url и повторяет запрос при смене version. Ответ на устаревший запрос отбрасывается.
 * Прошлые данные остаются до прихода новых. Пока url = null, запроса нет.
 */
export function useQuery<T>(url: string | null, version = 0) {
  const [state, setState] = useState<QueryState<T>>({ data: null, error: null, loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setState((prev) => ({ ...prev, loading: true }));
    if (url === null) return;
    const controller = new AbortController();
    const finish = (next: QueryState<T>) => {
      if (!controller.signal.aborted) setState(next);
    };
    request(url, { signal: controller.signal })
      .then((response) => response.json() as Promise<T>)
      .then(
        (data) => finish({ data, error: null, loading: false }),
        (error) =>
          finish({ data: null, error: error instanceof RequestError ? error : new RequestError(0, {}), loading: false }),
      );
    return () => controller.abort();
  }, [url, version, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}
