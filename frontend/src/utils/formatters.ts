export function formatCurrency(value: number | string | null | undefined, fractionDigits?: number): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (typeof num !== 'number' || Number.isNaN(num)) return '$0.00';
  const digits = fractionDigits ?? 2;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(num);
}

export function formatPrice(value: number | string | null | undefined): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (typeof num !== 'number' || Number.isNaN(num)) return '$0.0000';
  const digits = num < 1 ? 4 : 2;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(num);
}

export function formatPnl(value: number | string | null | undefined): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (typeof num !== 'number' || Number.isNaN(num)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatPercent(value: number | string | null | undefined): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (typeof num !== 'number' || Number.isNaN(num)) return '0.00%';
  return `${num.toFixed(2)}%`;
}

export function formatDuration(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  const diffMonth = Math.floor(diffDay / 30);
  const diffYear = Math.floor(diffDay / 365);

  if (diffSec < 60) return `${diffSec} seconds`;
  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? '' : 's'}`;
  if (diffHour < 24) return `${diffHour} hour${diffHour === 1 ? '' : 's'}`;
  if (diffDay < 30) return `${diffDay} day${diffDay === 1 ? '' : 's'}`;
  if (diffMonth < 12) return `${diffMonth} month${diffMonth === 1 ? '' : 's'}`;
  return `${diffYear} year${diffYear === 1 ? '' : 's'}`;
}
