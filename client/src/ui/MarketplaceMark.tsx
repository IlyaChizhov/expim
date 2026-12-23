import type { Marketplace } from '../api';

/** Цветная метка площадки или поступления. Название всегда стоит рядом текстом. */
export function MarketplaceMark({ id }: { id: Marketplace | 'purchase' }) {
  return <span className={`mark ${id}`} aria-hidden="true" />;
}
