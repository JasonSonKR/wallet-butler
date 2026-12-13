import { describe, expect, it } from 'vitest';
import {
  budgetCompliance,
  dailyAllowance,
  erosion,
  eventState,
  impulseIndex,
  impulseSpent,
  livingLeft,
  livingPlan,
  livingSpent,
  monthConsumption,
  monthIncome,
  netWorthAt,
  paceDelta,
  potState,
  projectedSpend,
  promotionCompliance,
  savingsRate,
  weeklyAllowance,
} from './calc';
import { remainingDays, todayKST } from './date';
import { detectProposals } from './patterns';
import { DEFAULT_CATEGORIES, DEFAULT_TAGS, type LedgerData, type Txn } from './data';

const TODAY = '2026-12-13';

function txn(partial: Partial<Txn> & Pick<Txn, 'kind' | 'occurredOn' | 'amount'>): Txn {
  return {
    id: partial.id ?? `t_${Math.random().toString(36).slice(2, 8)}`,
    status: 'posted',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    memberName: '재우',
    ...partial,
  };
}

function makeData(): LedgerData {
  return {
    schema: 'll2',
    onboarded: true,
    memberName: '재우',
    template: 'single',
    categories: DEFAULT_CATEGORIES,
    tags: DEFAULT_TAGS,
    envelopes: [
      { id: 'env_fixed', name: '고정 생활비', kind: 'fixed', plannedAmount: 1100000, startsOn: '2026-01-01', source: 'template' },
      { id: 'env_variable', name: '변동 생활비', kind: 'variable', plannedAmount: 1400000, startsOn: '2026-01-01', source: 'template' },
      { id: 'env_event', name: '이벤트·경조사', kind: 'event', plannedAmount: 200000, startsOn: '2026-01-01', source: 'template' },
      { id: 'env_pot', name: '돌발 충당금', kind: 'impulse_pot', plannedAmount: 150000, startsOn: '2026-10-01', source: 'template' },
      { id: 'env_invest', name: '투자·저축', kind: 'invest', plannedAmount: 0, startsOn: '2026-01-01', source: 'template' },
    ],
    envelopeMonths: {},
    txns: [
      txn({ id: 'inc_dec', kind: 'income', occurredOn: '2026-12-10', amount: 6200000, categoryId: 'cat_income' }),
      txn({ id: 'inc_nov', kind: 'income', occurredOn: '2026-11-10', amount: 6200000, categoryId: 'cat_income' }),
      txn({ id: 'rent', kind: 'expense', occurredOn: '2026-12-01', amount: 700000, envelopeId: 'env_fixed', categoryId: 'cat_rent' }),
      txn({ id: 'tel', kind: 'expense', occurredOn: '2026-12-05', amount: 110000, envelopeId: 'env_fixed', categoryId: 'cat_tel' }),
      txn({ id: 'gro', kind: 'expense', occurredOn: '2026-12-03', amount: 350000, envelopeId: 'env_variable', categoryId: 'cat_food' }),
      txn({ id: 'cafe', kind: 'expense', occurredOn: '2026-12-12', amount: 45000, envelopeId: 'env_variable', categoryId: 'cat_cafe' }),
      txn({
        id: 'imp_dec_1',
        kind: 'expense',
        occurredOn: '2026-12-02',
        amount: 39000,
        envelopeId: 'env_pot',
        tagId: 'tag_spree',
        stage: 'classified',
        merchant: '무신사',
      }),
      txn({
        id: 'imp_dec_2',
        kind: 'expense',
        occurredOn: '2026-12-06',
        amount: 18500,
        envelopeId: 'env_pot',
        stage: 'observed',
        merchant: '배달',
      }),
      txn({ id: 'transfer', kind: 'transfer', occurredOn: '2026-12-07', amount: 500000, toAccountId: 'acc_sec' }),
      txn({
        id: 'travel_nov',
        kind: 'expense',
        occurredOn: '2026-11-28',
        amount: 210000,
        envelopeId: 'env_pot',
        tagId: 'tag_travel',
        stage: 'classified',
        merchant: '호텔',
      }),
      txn({
        id: 'spree_nov',
        kind: 'expense',
        occurredOn: '2026-11-10',
        amount: 180000,
        envelopeId: 'env_pot',
        tagId: 'tag_spree',
        stage: 'classified',
        merchant: '백화점',
      }),
      txn({
        id: 'urge_nov',
        kind: 'expense',
        occurredOn: '2026-11-18',
        amount: 130000,
        envelopeId: 'env_pot',
        tagId: 'tag_urge',
        stage: 'classified',
        merchant: '쿠팡',
      }),
      txn({
        id: 'travel_oct',
        kind: 'expense',
        occurredOn: '2026-10-24',
        amount: 140000,
        envelopeId: 'env_pot',
        tagId: 'tag_travel',
        stage: 'classified',
        merchant: '항공',
      }),
      txn({
        id: 'travel_sep',
        kind: 'expense',
        occurredOn: '2026-09-20',
        amount: 76000,
        envelopeId: 'env_pot',
        tagId: 'tag_travel',
        stage: 'classified',
        merchant: '여행 준비',
      }),
      txn({ id: 'gift_may', kind: 'expense', occurredOn: '2026-05-16', amount: 100000, envelopeId: 'env_event', categoryId: 'cat_event' }),
    ],
    promotions: [],
    dismissals: [],
    accounts: [
      { id: 'acc_check', name: '카카오뱅크', kind: 'checking', isLiability: false, includeInNetworth: true },
      { id: 'acc_sec', name: '직투 계좌', kind: 'securities', isLiability: false, includeInNetworth: true },
      { id: 'acc_loan', name: '신용대출', kind: 'loan', isLiability: true, includeInNetworth: true },
    ],
    snapshots: [
      { id: 's1', accountId: 'acc_check', asOf: '2026-10-31', balance: 4500000 },
      { id: 's2', accountId: 'acc_sec', asOf: '2026-11-30', balance: 24000000 },
      { id: 's3', accountId: 'acc_loan', asOf: '2026-11-30', balance: 5000000 },
    ],
  };
}

describe('월 계산 (§4.5)', () => {
  it('월 소비는 이체·투자를 빼고 환불은 음수로 더한다', () => {
    const data = makeData();
    data.txns.push(txn({ kind: 'expense', occurredOn: '2026-12-09', amount: -10000, envelopeId: 'env_variable' }));
    // 700,000 + 110,000 + 350,000 + 45,000 + 39,000 + 18,500 − 10,000
    expect(monthConsumption(data, '2026-12')).toBe(1252500);
  });

  it('수입은 그 달 수입만 더한다', () => {
    expect(monthIncome(makeData(), '2026-12')).toBe(6200000);
  });

  it('생활비 예산은 고정+변동 봉투 계획의 합', () => {
    expect(livingPlan(makeData(), '2026-12')).toBe(2500000);
  });

  it('생활비 지출은 고정·변동 봉투 실적만 센다', () => {
    expect(livingSpent(makeData(), '2026-12')).toBe(1205000);
  });

  it('남은 생활비 = 예산 − 지출', () => {
    expect(livingLeft(makeData(), '2026-12')).toBe(1295000);
  });

  it('페이스: 남은 일수로 나눈 하루·주 금액', () => {
    const data = makeData();
    expect(remainingDays('2026-12', TODAY)).toBe(19);
    expect(dailyAllowance(data, '2026-12', TODAY)).toBe(68157);
    expect(weeklyAllowance(data, '2026-12', TODAY)).toBe(477105);
  });

  it('변동 생활비 속도로 월말을 예상한다(고정비 제외)', () => {
    const data = makeData();
    expect(projectedSpend(data, '2026-12', TODAY)).toBe(941923);
    expect(paceDelta(data, '2026-12', TODAY)).toBe(458077);
  });

  it('충당금 잔액은 전월 잔액 + 적립 − 돌발', () => {
    const data = makeData();
    expect(potState(data, '2026-10').balance).toBe(10000);
    expect(potState(data, '2026-11').balance).toBe(-360000);
    const dec = potState(data, '2026-12');
    expect(dec.carryIn).toBe(-360000);
    expect(dec.deposit).toBe(150000);
    expect(dec.spent).toBe(57500);
    expect(dec.balance).toBe(-267500);
  });

  it('잠식은 충당금 적립 누계를 넘은 돌발 누계', () => {
    expect(erosion(makeData(), '2026-12')).toBe(267500);
  });

  it('돌발 지출은 태그·관찰 모두 포함한다', () => {
    expect(impulseSpent(makeData(), '2026-12')).toBe(57500);
  });

  it('돌발 지수 = 돌발 ÷ 월 소비 × 100', () => {
    expect(impulseIndex(makeData(), '2026-12')).toBe(5);
  });

  it('저축률에서 이체는 소비가 아니다', () => {
    expect(savingsRate(makeData(), '2026-12')).toBe(80);
  });

  it('예산 준수율: 초과하면 계획÷지출', () => {
    expect(budgetCompliance(1400000, 395000)).toBe(100);
    expect(budgetCompliance(1000000, 1200000)).toBe(83);
  });

  it('이벤트 잔액은 그 해 적립 누계 − 지출 누계', () => {
    const ev = eventState(makeData(), '2026-12');
    expect(ev.planYTD).toBe(2400000);
    expect(ev.spentYTD).toBe(100000);
    expect(ev.balance).toBe(2300000);
  });

  it('순자산은 계좌별 최신 스냅샷으로만 계산한다', () => {
    const nw = netWorthAt(makeData(), TODAY);
    expect(nw.assets).toBe(28500000);
    expect(nw.liabilities).toBe(5000000);
    expect(nw.net).toBe(23500000);
    expect(nw.missing).toEqual([]);
  });

  it('스냅샷이 없는 계좌는 0으로 세지 않고 알려준다', () => {
    const data = makeData();
    data.accounts.push({ id: 'acc_new', name: '새 통장', kind: 'savings', isLiability: false, includeInNetworth: true });
    const nw = netWorthAt(data, TODAY);
    expect(nw.net).toBe(23500000);
    expect(nw.missing).toContain('새 통장');
  });
});

describe('KST 날짜', () => {
  it('자정 직전 입력도 그날 날짜로 남는다', () => {
    expect(todayKST(new Date('2026-12-31T14:59:00Z'))).toBe('2026-12-31');
    expect(todayKST(new Date('2026-12-31T15:00:00Z'))).toBe('2027-01-01');
  });
});

describe('승격', () => {
  it('같은 태그 3건·2개월이면 변동 봉투를 제안한다', () => {
    const proposals = detectProposals(makeData(), TODAY);
    const travel = proposals.find((p) => p.key === 'tag:tag_travel');
    expect(travel).toBeDefined();
    expect(travel?.count).toBe(3);
    expect(travel?.monthlyAmount).toBe(140000);
    expect(travel?.evidence).toHaveLength(3);
  });

  it('승격 준수율은 승격 후 3개월 중 지킨 달', () => {
    const data = makeData();
    data.envelopes.push({
      id: 'env_promo',
      name: '지름신 예산',
      kind: 'variable',
      plannedAmount: 30000,
      startsOn: '2026-10-01',
      source: 'promoted',
      tagId: 'tag_spree',
    });
    data.txns.push(
      txn({ kind: 'expense', occurredOn: '2026-10-05', amount: 20000, envelopeId: 'env_promo', tagId: 'tag_spree', stage: 'budgeted' }),
      txn({ kind: 'expense', occurredOn: '2026-11-05', amount: 45000, envelopeId: 'env_promo', tagId: 'tag_spree', stage: 'budgeted' }),
      txn({ kind: 'expense', occurredOn: '2026-12-05', amount: 10000, envelopeId: 'env_promo', tagId: 'tag_spree', stage: 'budgeted' }),
    );
    data.promotions.push({
      id: 'promo1',
      patternKey: 'tag:tag_spree',
      kind: 'tag_repeat',
      tagId: 'tag_spree',
      envelopeId: 'env_promo',
      monthlyAmount: 30000,
      effectiveFrom: '2026-10-01',
      evidenceTxnIds: [],
      acceptedAt: '2026-10-01',
    });
    expect(promotionCompliance(data, data.promotions[0], TODAY)).toEqual({ kept: 2, months: 3 });
  });
});
