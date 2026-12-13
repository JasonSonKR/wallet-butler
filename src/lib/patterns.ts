/**
 * 패턴 탐지 — 결정적 규칙만 쓴다 (LLM 없음). PRD §4.4 P1·P4.
 * P2(가맹점 반복)·P3(계절성)·P5(급증)·P6(반복 결제)는 2차로 남긴다.
 * 시스템은 근거를 들고 제안만 하고, 수락은 사람이 한다.
 */

import { addMonths, shiftDate, ymOf } from './date';
import { envelopesOfKind, liveTxns, potState } from './calc';
import { ceil10k, floor10k } from './money';
import type { EnvelopeKind, LedgerData } from './data';

export interface Proposal {
  key: string;
  kind: 'tag_repeat' | 'pot_raise';
  tagId?: string;
  label: string;
  emoji: string;
  count: number;
  months: number;
  monthlyAvg: number;
  monthlyAmount: number;
  envelopeKind: EnvelopeKind;
  envelopeName: string;
  windowLabel: string;
  evidence: { id: string; date: string; merchant: string; amount: number }[];
}

export const MIN_MONTHLY_AVG = 30000;

export function detectProposals(data: LedgerData, today: string): Proposal[] {
  const from = shiftDate(today, -89);
  const txns = liveTxns(data.txns).filter(
    (t) => t.kind === 'expense' && t.occurredOn >= from && t.occurredOn <= today && t.amount > 0,
  );
  const dismissed = new Set(
    data.dismissals.filter((d) => d.until > today).map((d) => d.key),
  );
  const active = new Set(data.promotions.filter((p) => !p.revokedAt).map((p) => p.patternKey));
  const out: Proposal[] = [];

  // P1. 같은 태그 3건 이상 · 2개월 이상 · 월평균 3만원 이상 → 변동 봉투
  for (const tag of data.tags) {
    const rows = txns.filter((t) => t.tagId === tag.id);
    if (rows.length < 3) continue;
    const months = new Set(rows.map((t) => ymOf(t.occurredOn))).size;
    if (months < 2) continue;
    const total = rows.reduce((s, t) => s + t.amount, 0);
    const monthlyAvg = total / months;
    if (monthlyAvg < MIN_MONTHLY_AVG) continue;
    const key = `tag:${tag.id}`;
    if (dismissed.has(key) || active.has(key)) continue;
    out.push({
      key,
      kind: 'tag_repeat',
      tagId: tag.id,
      label: tag.name,
      emoji: tag.emoji,
      count: rows.length,
      months,
      monthlyAvg,
      monthlyAmount: Math.max(10000, floor10k(monthlyAvg)),
      envelopeKind: 'variable',
      envelopeName: `${tag.name} 예산`,
      windowLabel: `최근 ${months}개월 ${rows.length}건`,
      evidence: rows
        .sort((a, b) => (a.occurredOn < b.occurredOn ? 1 : -1))
        .slice(0, 3)
        .map((t) => ({
          id: t.id,
          date: t.occurredOn,
          merchant: t.merchant ?? '이름 없는 지출',
          amount: t.amount,
        })),
    });
  }

  // P4. 충당금이 2개월 연속 음수 → 충당금 올리기 제안
  const thisYm = ymOf(today);
  const prev1 = potState(data, addMonths(thisYm, -1));
  const prev2 = potState(data, addMonths(thisYm, -2));
  const pot = envelopesOfKind(data, ['impulse_pot'])[0];
  const key = 'pot:raise';
  if (pot && prev1.balance < 0 && prev2.balance < 0 && !dismissed.has(key) && !active.has(key)) {
    const shortfall = Math.abs(potState(data, thisYm).balance || prev1.balance);
    out.push({
      key,
      kind: 'pot_raise',
      label: '돌발 충당금',
      emoji: '🫙',
      count: 2,
      months: 2,
      monthlyAvg: shortfall,
      monthlyAmount: Math.max(10000, ceil10k(shortfall / 2)),
      envelopeKind: 'impulse_pot',
      envelopeName: pot.name,
      windowLabel: '두 달 연속 충당금을 넘었어요',
      evidence: [],
    });
  }

  return out.sort((a, b) => b.monthlyAmount - a.monthlyAmount);
}

/** 제안을 수락했을 때 다음 달에 달라지는 것을 한 줄로 */
export function proposalImpact(p: Proposal): string {
  const amount = Math.round(p.monthlyAmount / 10000);
  if (p.kind === 'pot_raise') {
    return `이번 달부터 충당금 적립이 ${amount}만원 늘어나요.`;
  }
  const kindLabel = p.envelopeKind === 'fixed' ? '고정 예산' : '변동 예산';
  return `이번 달 ${kindLabel}에서 ${amount}만원을 옮겨와요. ${p.label} 지출은 자동으로 이 봉투에 들어가요.`;
}
