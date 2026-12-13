/**
 * 계산식 정본 (PRD §4.5). 화면은 여기 있는 함수만 쓴다.
 * 숫자가 화면마다 다르면 신뢰가 죽는다.
 */

import { addMonths, daysInMonth, elapsedDays, remainingDays, ymOf } from './date';
import type { Envelope, EnvelopeKind, LedgerData, Promotion, Txn } from './data';

export function liveTxns(txns: Txn[]): Txn[] {
  return txns.filter((t) => !t.deletedAt && t.status === 'posted');
}

export function txnsIn(data: LedgerData, ym: string): Txn[] {
  return liveTxns(data.txns).filter((t) => ymOf(t.occurredOn) === ym);
}

export function envelopeById(data: LedgerData, id?: string): Envelope | undefined {
  if (!id) return undefined;
  return data.envelopes.find((e) => e.id === id);
}

export function kindOf(data: LedgerData, envelopeId?: string): EnvelopeKind | undefined {
  return envelopeById(data, envelopeId)?.kind;
}

/** 그 달의 봉투 계획 금액. 월 override가 없으면 봉투 기본값 */
export function planFor(data: LedgerData, envelopeId: string, ym: string): number {
  const override = data.envelopeMonths[envelopeId]?.[ym];
  if (typeof override === 'number') return override;
  return envelopeById(data, envelopeId)?.plannedAmount ?? 0;
}

export function envelopesOfKind(data: LedgerData, kinds: EnvelopeKind[]): Envelope[] {
  return data.envelopes.filter((e) => kinds.includes(e.kind));
}

export function envelopeSpent(data: LedgerData, envelopeId: string, ym: string): number {
  return txnsIn(data, ym)
    .filter((t) => t.kind === 'expense' && t.envelopeId === envelopeId)
    .reduce((s, t) => s + t.amount, 0);
}

/** 월 소비: 지출 중 이체·투자 제외, 환불은 음수로 합산 */
export function monthConsumption(data: LedgerData, ym: string): number {
  return txnsIn(data, ym)
    .filter((t) => t.kind === 'expense' && kindOf(data, t.envelopeId) !== 'invest')
    .reduce((s, t) => s + t.amount, 0);
}

export function monthIncome(data: LedgerData, ym: string): number {
  return txnsIn(data, ym)
    .filter((t) => t.kind === 'income')
    .reduce((s, t) => s + t.amount, 0);
}

/** 생활비 예산 = 고정 + 변동 봉투 계획 합 */
export function livingPlan(data: LedgerData, ym: string): number {
  return envelopesOfKind(data, ['fixed', 'variable']).reduce((s, e) => s + planFor(data, e.id, ym), 0);
}

/** 생활비 지출 = 고정·변동 봉투에 귀속된 실적 */
export function livingSpent(data: LedgerData, ym: string): number {
  const ids = envelopesOfKind(data, ['fixed', 'variable']).map((e) => e.id);
  return txnsIn(data, ym)
    .filter((t) => t.kind === 'expense' && t.envelopeId && ids.includes(t.envelopeId))
    .reduce((s, t) => s + t.amount, 0);
}

export function livingLeft(data: LedgerData, ym: string): number {
  return livingPlan(data, ym) - livingSpent(data, ym);
}

export function usageRate(data: LedgerData, ym: string): number {
  const plan = livingPlan(data, ym);
  if (plan <= 0) return 0;
  return (livingSpent(data, ym) / plan) * 100;
}

/** 오늘 쓸 수 있는 돈 = 남은 생활비 ÷ 남은 일수 */
export function dailyAllowance(data: LedgerData, ym: string, today: string): number {
  const left = livingLeft(data, ym);
  const days = remainingDays(ym, today);
  if (days <= 0) return left;
  return Math.floor(left / days);
}

/** 이번 주 쓸 수 있는 금액 = 하루 × 7 */
export function weeklyAllowance(data: LedgerData, ym: string, today: string): number {
  const left = livingLeft(data, ym);
  const days = remainingDays(ym, today);
  if (days <= 0) return left;
  return Math.floor((left / days) * 7);
}

/**
 * 지금 속도로 갔을 때 월말 변동 생활비.
 * 고정비는 달 초에 한 번에 나가므로 속도 계산에서 빼야 앞부분에서 겁을 주지 않는다.
 */
export function projectedSpend(data: LedgerData, ym: string, today: string): number {
  if (ym !== ymOf(today)) {
    return variableSpent(data, ym);
  }
  const elapsed = elapsedDays(ym, today);
  if (elapsed <= 0) return 0;
  return Math.round((variableSpent(data, ym) / elapsed) * daysInMonth(ym));
}

/** 이 속도면 월말에 남는 변동 생활비(음수면 초과) */
export function paceDelta(data: LedgerData, ym: string, today: string): number {
  return variablePlan(data, ym) - projectedSpend(data, ym, today);
}

export function variablePlan(data: LedgerData, ym: string): number {
  return envelopesOfKind(data, ['variable']).reduce((s, e) => s + planFor(data, e.id, ym), 0);
}

export function variableSpent(data: LedgerData, ym: string): number {
  const ids = envelopesOfKind(data, ['variable']).map((e) => e.id);
  return txnsIn(data, ym)
    .filter((t) => t.kind === 'expense' && t.envelopeId && ids.includes(t.envelopeId))
    .reduce((s, t) => s + t.amount, 0);
}

/** 돌발 지출(태그·관찰 포함) — 투자 봉투 제외 */
export function impulseTxns(data: LedgerData, ym: string): Txn[] {
  return txnsIn(data, ym).filter(
    (t) => t.kind === 'expense' && !!t.stage && kindOf(data, t.envelopeId) !== 'invest',
  );
}

export function impulseSpent(data: LedgerData, ym: string): number {
  return impulseTxns(data, ym).reduce((s, t) => s + t.amount, 0);
}

/** 태그별 돌발 합계 (많은 순) */
export function impulseByTag(data: LedgerData, ym: string): { tagId: string | null; amount: number }[] {
  const map = new Map<string | null, number>();
  for (const t of impulseTxns(data, ym)) {
    const key = t.tagId ?? null;
    map.set(key, (map.get(key) ?? 0) + t.amount);
  }
  return [...map.entries()]
    .map(([tagId, amount]) => ({ tagId, amount }))
    .filter((r) => r.amount !== 0)
    .sort((a, b) => b.amount - a.amount);
}

/** 돌발 지수 = 돌발 지출 ÷ 월 소비 × 100 */
export function impulseIndex(data: LedgerData, ym: string): number {
  const consumed = monthConsumption(data, ym);
  if (consumed <= 0) return 0;
  return Math.round((impulseSpent(data, ym) / consumed) * 100);
}

interface PotMonth {
  carryIn: number;
  deposit: number;
  spent: number;
  balance: number;
}

/** 충당금 잔액: 전월 잔액 + 이번 달 적립 − 이번 달 돌발 지출 */
export function potState(data: LedgerData, ym: string): PotMonth {
  const pot = envelopesOfKind(data, ['impulse_pot'])[0];
  if (!pot) return { carryIn: 0, deposit: 0, spent: 0, balance: 0 };
  const startYm = ymOf(pot.startsOn);
  let balance = 0;
  let cursor = startYm <= ym ? startYm : ym;
  while (cursor <= ym) {
    const deposit = planFor(data, pot.id, cursor);
    const spent = envelopeSpent(data, pot.id, cursor);
    const carryIn = balance;
    balance = carryIn + deposit - spent;
    if (cursor === ym) return { carryIn, deposit, spent, balance };
    cursor = addMonths(cursor, 1);
  }
  return { carryIn: 0, deposit: 0, spent: 0, balance: 0 };
}

/** 충당금 누계(시작~이번 달) */
export function potCumulative(data: LedgerData, ym: string): { deposits: number; spent: number } {
  const pot = envelopesOfKind(data, ['impulse_pot'])[0];
  if (!pot) return { deposits: 0, spent: 0 };
  const startYm = ymOf(pot.startsOn);
  let cursor = startYm <= ym ? startYm : ym;
  let deposits = 0;
  let spent = 0;
  while (cursor <= ym) {
    deposits += planFor(data, pot.id, cursor);
    spent += envelopeSpent(data, pot.id, cursor);
    cursor = addMonths(cursor, 1);
  }
  return { deposits, spent };
}

/** 잠식 = 돌발 누계가 충당금 적립 누계를 넘은 금액 (생활비에서 끌어온 돈) */
export function erosion(data: LedgerData, ym: string): number {
  const { deposits, spent } = potCumulative(data, ym);
  return Math.max(0, spent - deposits);
}

/** 이벤트 잔액 = 연간 적립 누계 − 이벤트 지출 누계 (음수 허용) */
export function eventState(data: LedgerData, ym: string): { planYTD: number; spentYTD: number; balance: number } {
  const events = envelopesOfKind(data, ['event']);
  const year = ym.slice(0, 4);
  let planYTD = 0;
  let spentYTD = 0;
  for (let m = 1; m <= Number(ym.slice(5, 7)); m += 1) {
    const cursor = `${year}-${String(m).padStart(2, '0')}`;
    for (const env of events) {
      if (cursor < ymOf(env.startsOn)) continue;
      planYTD += planFor(data, env.id, cursor);
      spentYTD += envelopeSpent(data, env.id, cursor);
    }
  }
  return { planYTD, spentYTD, balance: planYTD - spentYTD };
}

/** 저축률 = (수입 − 소비) ÷ 수입 × 100 */
export function savingsRate(data: LedgerData, ym: string): number {
  const income = monthIncome(data, ym);
  if (income <= 0) return 0;
  return Math.round(((income - monthConsumption(data, ym)) / income) * 100);
}

/** 예산 준수율: 지출 ≤ 계획이면 100%, 초과 시 계획 ÷ 지출 × 100 */
export function budgetCompliance(planned: number, spent: number): number {
  if (planned <= 0) return spent > 0 ? 0 : 100;
  if (spent <= planned) return 100;
  return Math.round((planned / spent) * 100);
}

export interface NetWorth {
  assets: number;
  liabilities: number;
  net: number;
  missing: string[];
}

/** 순자산 = 비부채 계좌 최신 스냅샷 − 부채 계좌 최신 스냅샷 */
export function netWorthAt(data: LedgerData, asOf: string): NetWorth {
  let assets = 0;
  let liabilities = 0;
  const missing: string[] = [];
  for (const acc of data.accounts) {
    if (!acc.includeInNetworth) continue;
    const snaps = data.snapshots.filter((s) => s.accountId === acc.id && s.asOf <= asOf);
    if (snaps.length === 0) {
      missing.push(acc.name);
      continue;
    }
    const latest = snaps.sort((a, b) => (a.asOf < b.asOf ? 1 : -1))[0];
    if (acc.isLiability) liabilities += latest.balance;
    else assets += latest.balance;
  }
  return { assets, liabilities, net: assets - liabilities, missing };
}

export function monthEnd(ym: string): string {
  return `${ym}-${String(daysInMonth(ym)).padStart(2, '0')}`;
}

export function netWorthSeries(data: LedgerData, months: string[], today: string): number[] {
  return months.map((m) => {
    const end = monthEnd(m);
    return netWorthAt(data, end > today ? today : end).net;
  });
}

/** 승격 준수: 승격 후 3개월 중 계획을 지킨 달의 수 */
export function promotionCompliance(data: LedgerData, promo: Promotion, today: string): { kept: number; months: number } {
  if (promo.kind === 'pot_raise') return { kept: 0, months: 0 };
  const start = ymOf(promo.effectiveFrom);
  const now = ymOf(today);
  let kept = 0;
  let months = 0;
  for (let i = 0; i < 3; i += 1) {
    const m = addMonths(start, i);
    if (m > now) break;
    months += 1;
    const planned = planFor(data, promo.envelopeId, m);
    const spent = envelopeSpent(data, promo.envelopeId, m);
    if (planned > 0 && spent <= planned) kept += 1;
  }
  return { kept, months };
}

/** 그 달 돌발 인박스(이름 없는 돌발) */
export function untaggedImpulse(data: LedgerData, ym: string): Txn[] {
  return impulseTxns(data, ym)
    .filter((t) => !t.tagId)
    .sort((a, b) => (a.occurredOn < b.occurredOn ? 1 : -1));
}

/** 최근 30일 가장 많이 쓴 카테고리 (빠른 입력 기본 선택) */
export function recentCategoryId(data: LedgerData, today: string): string | undefined {
  const from = `${addMonths(ymOf(today), -1)}-${today.slice(8, 10)}`;
  const counts = new Map<string, number>();
  for (const t of liveTxns(data.txns)) {
    if (t.kind !== 'expense' || !t.categoryId) continue;
    if (t.occurredOn < from || t.occurredOn > today) continue;
    counts.set(t.categoryId, (counts.get(t.categoryId) ?? 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return top?.[0];
}
