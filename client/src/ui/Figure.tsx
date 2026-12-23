import type { ReactNode } from 'react';

interface Props {
  /** Что это за цифра, для программ чтения с экрана. */
  label: string;
  onClick: () => void;
  loss?: boolean;
  children: ReactNode;
}

/** Цифра, по нажатию на которую открывается её расчёт. */
export function Figure({ label, onClick, loss = false, children }: Props) {
  return (
    <button type="button" className={loss ? 'figure loss' : 'figure'} onClick={onClick}>
      <span className="sr">{label}: </span>
      <span className="figure-value">{children}</span>
    </button>
  );
}
