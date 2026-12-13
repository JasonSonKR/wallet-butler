/**
 * 금액은 원 단위 정수만 쓴다. 부동소수 금지.
 * 표기는 화면마다 같아야 하므로 여기 한 곳에서만 만든다.
 */

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('ko-KR');
}

/** 1,588,000원 */
export function formatWon(n: number): string {
  return `${formatNumber(n)}원`;
}

/** −39,000원 / +6,200,000원 (부호 포함, 0은 부호 없음) */
export function formatSignedWon(n: number): string {
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}${formatNumber(Math.abs(n))}원`;
}

/** 만/억 한글 병기: 320만원 · 1억 2,400만원 · 8,500원 */
export function koreanAmount(n: number): string {
  const v = Math.abs(Math.round(n));
  if (v < 10000) return `${formatNumber(v)}원`;
  const eok = Math.floor(v / 100000000);
  const man = Math.floor((v % 100000000) / 10000);
  const won = v % 10000;
  const parts: string[] = [];
  if (eok) parts.push(`${formatNumber(eok)}억`);
  if (man) parts.push(`${formatNumber(man)}만`);
  if (won) parts.push(formatNumber(won));
  return `${parts.join(' ')}원`;
}

/** 한 줄 요약: 32만원 · 412,000원처럼 짧게 */
export function compactWon(n: number): string {
  return koreanAmount(n);
}

/** 말로 읽는 금액: 19만 9,108원 → 20만원, 3억 1,972만원 */
export function approxWon(n: number): string {
  const v = Math.abs(Math.round(n));
  if (v < 10000) return `${formatNumber(v)}원`;
  if (v < 100000000) return `${formatNumber(Math.round(v / 10000))}만원`;
  const eok = Math.floor(v / 100000000);
  const man = Math.round((v % 100000000) / 10000);
  return man ? `${formatNumber(eok)}억 ${formatNumber(man)}만원` : `${formatNumber(eok)}억원`;
}

/** 1만원 단위 내림 */
export function floor10k(n: number): number {
  return Math.floor(n / 10000) * 10000;
}

/** 1만원 단위 올림 */
export function ceil10k(n: number): number {
  return Math.ceil(n / 10000) * 10000;
}

/** 퍼센트(정수, 최대 999) */
export function percent(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.min(999, Math.round((part / whole) * 100));
}

export function clampRate(n: number): number {
  return Math.max(0, Math.min(100, n));
}
