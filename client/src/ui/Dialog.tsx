import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

interface Props {
  title: string;
  subtitle?: string;
  variant: 'panel' | 'form';
  onClose: () => void;
  children: ReactNode;
}

/** Модальное окно на <dialog>: фокус внутри, Esc и возврат фокуса делает браузер. */
export function Dialog({ title, subtitle, variant, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`dialog ${variant}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (ref.current && !ref.current.open) onClose();
      }}
      // Форму щелчок мимо окна не закрывает, чтобы не потерять введённое.
      onClick={(event) => {
        if (variant === 'panel' && event.target === ref.current) onClose();
      }}
    >
      <div className="dialog-body">
        <header className="dialog-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p className="soft">{subtitle}</p>}
          </div>
          <button type="button" className="quiet" onClick={onClose}>
            Закрыть
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
