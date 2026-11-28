import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/es';
import type { Currency, Modality } from '@/types';

dayjs.extend(relativeTime);
dayjs.locale('es');

export function money(value: number | undefined | null, currency: Currency | string = 'BOB'): string {
  if (value === undefined || value === null) return '—';
  const symbol = currency === 'USD' ? '$us' : 'Bs';
  return `${symbol} ${Number(value).toLocaleString('es-BO', { maximumFractionDigits: 0 })}`;
}

export function priceLabel(value: number, currency: Currency, modality: Modality): string {
  return `${money(value, currency)}${modality === 'ALQUILER' ? '/mes' : ''}`;
}

export function shortMoney(value: number, currency: Currency): string {
  const symbol = currency === 'USD' ? '$' : 'Bs';
  if (value >= 1000) return `${symbol}${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  return `${symbol}${value}`;
}

export const date = (d?: string | Date | null, fmt = 'D MMM YYYY') => (d ? dayjs(d).format(fmt) : '—');
export const dateTime = (d?: string | Date | null) => (d ? dayjs(d).format('D MMM YYYY, HH:mm') : '—');
export const fromNow = (d?: string | Date | null) => (d ? dayjs(d).fromNow() : '—');
export const daysLeft = (d?: string | Date | null) => (d ? Math.max(0, dayjs(d).diff(dayjs(), 'day')) : 0);

export function distance(m: number): string {
  return m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`;
}

export function initials(name?: string): string {
  return (name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}
