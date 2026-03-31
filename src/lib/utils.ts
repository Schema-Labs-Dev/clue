// ============================================================
// Clue RWA Platform - Utility Functions
// ============================================================

/**
 * Format a number as currency: $125,000
 */
export function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);
}

/**
 * Format a number in compact notation: $1.48M, $520K
 */
export function formatCompact(n: number): string {
  if (Math.abs(n) >= 1_000_000) {
    return `$${(n / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(n) >= 1_000) {
    return `$${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1)}K`;
  }
  return formatCurrency(n);
}

/**
 * Format a percentage with +/- sign: +12.5%, -3.2%
 */
export function formatPercent(n: number): string {
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(2)}%`;
}

/**
 * Truncate a wallet address: 0x1a2b...9f3c
 */
export function truncateAddress(addr: string): string {
  if (addr.length <= 10) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

/**
 * Return a human-readable relative time string.
 */
export function timeAgo(date: Date | string): string {
  const now = new Date();
  const then = typeof date === 'string' ? new Date(date) : date;
  const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);

  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(months / 12);
  return `${years}y ago`;
}

/**
 * Generate sparkline-friendly data points around a base price.
 */
export function generateSparklineData(base: number, points: number): number[] {
  const data: number[] = [];
  let current = base * (0.92 + Math.random() * 0.08);
  for (let i = 0; i < points; i++) {
    const drift = (Math.random() - 0.48) * base * 0.015;
    current = Math.max(base * 0.8, Math.min(base * 1.2, current + drift));
    data.push(parseFloat(current.toFixed(2)));
  }
  return data;
}
