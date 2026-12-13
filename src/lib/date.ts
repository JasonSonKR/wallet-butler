/**
 * 날짜는 전부 KST 'YYYY-MM-DD' 문자열 하나로 다룬다.
 * UTC ISO 문자열을 화면 날짜로 쓰지 않는다 (자정~오전 9시 입력이 전날로 가는 v1 버그).
 */

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function todayKST(now: Date = new Date()): string {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

export function ymOf(date: string): string {
  return date.slice(0, 7);
}

export function currentYm(now: Date = new Date()): string {
  return ymOf(todayKST(now));
}

export function daysInMonth(ym: string): number {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addMonths(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function monthRange(ym: string): { from: string; to: string } {
  return { from: `${ym}-01`, to: `${ym}-${String(daysInMonth(ym)).padStart(2, '0')}` };
}

/** 두 날짜(YYYY-MM-DD) 사이의 일수. b - a */
export function daysBetween(a: string, b: string): number {
  const ta = Date.parse(`${a}T00:00:00Z`);
  const tb = Date.parse(`${b}T00:00:00Z`);
  return Math.round((tb - ta) / 86400000);
}

export function shiftDate(date: string, days: number): string {
  const t = Date.parse(`${date}T00:00:00Z`) + days * 86400000;
  return new Date(t).toISOString().slice(0, 10);
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function weekdayKo(date: string): string {
  return WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

export function monthTitle(ym: string): string {
  const [y, m] = ym.split('-');
  return `${y}년 ${Number(m)}월`;
}

export function monthShort(ym: string): string {
  return `${Number(ym.slice(5, 7))}월`;
}

/** '12월 12일 (금)' */
export function dayTitle(date: string): string {
  const [, m, d] = date.split('-');
  return `${Number(m)}월 ${Number(d)}일 (${weekdayKo(date)})`;
}

export function relativeDay(date: string, today: string): string {
  const diff = daysBetween(date, today);
  if (diff === 0) return '오늘';
  if (diff === 1) return '어제';
  if (diff === -1) return '내일';
  if (diff > 1 && diff < 7) return `${diff}일 전`;
  return dayTitle(date);
}

/** 오늘이 속한 주(월~일)의 7일 */
export function weekDates(today: string): string[] {
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0=일
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const monday = shiftDate(today, mondayOffset);
  return Array.from({ length: 7 }, (_, i) => shiftDate(monday, i));
}

/** 이번 달 남은 일수(오늘 포함). 지난 달이면 0, 다음 달이면 그 달 전체. */
export function remainingDays(ym: string, today: string): number {
  const thisYm = ymOf(today);
  if (ym < thisYm) return 0;
  if (ym > thisYm) return daysInMonth(ym);
  return daysInMonth(ym) - Number(today.slice(8, 10)) + 1;
}

/** 이번 달 지나간 일수(오늘 포함) */
export function elapsedDays(ym: string, today: string): number {
  const thisYm = ymOf(today);
  if (ym < thisYm) return daysInMonth(ym);
  if (ym > thisYm) return 0;
  return Number(today.slice(8, 10));
}

/** 최근 N개월의 ym 목록 (오래된 것부터) */
export function lastMonths(ym: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addMonths(ym, i - count + 1));
}

export function hourKST(now: Date = new Date()): number {
  return Number(new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(11, 13));
}
