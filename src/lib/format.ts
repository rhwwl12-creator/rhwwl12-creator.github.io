export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function floor10(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value / 10) * 10;
}

export function parseNumberInput(raw: string | number | null | undefined, fallback = 0): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : fallback;
  }
  if (!raw) return fallback;
  const cleaned = String(raw).replace(/[^0-9.-]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('ko-KR').format(Math.round(value));
}

export function formatWon(value: number): string {
  return `${formatNumber(value)}원`;
}

export function formatPercent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(digits)}%`;
}

export function formatKoreanCurrencyWords(value: number): string {
  if (!Number.isFinite(value)) return '0원';
  const rounded = Math.round(value);
  if (rounded === 0) return '0원';

  const negative = rounded < 0;
  let remaining = Math.abs(rounded);

  const jo = Math.floor(remaining / 1_000_000_000_000);
  remaining %= 1_000_000_000_000;

  const eok = Math.floor(remaining / 100_000_000);
  remaining %= 100_000_000;

  const man = Math.floor(remaining / 10_000);
  const won = remaining % 10_000;

  const parts: string[] = [];
  if (jo > 0) parts.push(`${formatNumber(jo)}조`);
  if (eok > 0) parts.push(`${formatNumber(eok)}억`);
  if (man > 0) parts.push(`${formatNumber(man)}만`);
  if (won > 0) parts.push(`${formatNumber(won)}원`);

  const prefix = negative ? '-' : '';
  if (won > 0) {
    return `${prefix}${parts.join(' ')}`;
  }
  return `${prefix}${parts.join(' ')} 원`;
}
