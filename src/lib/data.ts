/** 도메인 타입과 기본값. 화면은 이 타입만 본다. */

export type EnvelopeKind = 'fixed' | 'variable' | 'event' | 'impulse_pot' | 'invest';
export type ControlStage = 'observed' | 'classified' | 'patterned' | 'budgeted';
export type TxnKind = 'expense' | 'income' | 'transfer';

export interface Category {
  id: string;
  name: string;
  emoji: string;
  kind: 'expense' | 'income';
  /** 이 카테고리로 저장하면 기본으로 들어가는 봉투 종류 */
  defaultEnvelopeKind: EnvelopeKind;
}

export interface Tag {
  id: string;
  name: string;
  emoji: string;
  system: boolean;
}

export interface Envelope {
  id: string;
  name: string;
  kind: EnvelopeKind;
  plannedAmount: number;
  startsOn: string;
  source: 'template' | 'manual' | 'promoted';
  tagId?: string;
  note?: string;
}

export interface Txn {
  id: string;
  kind: TxnKind;
  occurredOn: string;
  /** 지출은 양수, 환불은 음수. 이체 금액은 양수 */
  amount: number;
  categoryId?: string;
  envelopeId?: string;
  tagId?: string;
  stage?: ControlStage;
  accountId?: string;
  toAccountId?: string;
  merchant?: string;
  memo?: string;
  memberName?: string;
  status: 'posted' | 'pending';
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface Promotion {
  id: string;
  patternKey: string;
  kind: 'tag_repeat' | 'merchant_repeat' | 'pot_raise';
  tagId?: string;
  envelopeId: string;
  monthlyAmount: number;
  effectiveFrom: string;
  evidenceTxnIds: string[];
  acceptedAt: string;
  revokedAt?: string;
}

export interface Account {
  id: string;
  name: string;
  kind: 'checking' | 'savings' | 'card' | 'securities' | 'pension' | 'real_estate' | 'loan' | 'cash';
  institution?: string;
  isLiability: boolean;
  includeInNetworth: boolean;
}

export interface Snapshot {
  id: string;
  accountId: string;
  asOf: string;
  balance: number;
}

export interface LedgerData {
  schema: 'll2';
  onboarded: boolean;
  memberName: string;
  template: string;
  categories: Category[];
  tags: Tag[];
  envelopes: Envelope[];
  /** envelopeId → { 'YYYY-MM': 계획금액 } */
  envelopeMonths: Record<string, Record<string, number>>;
  txns: Txn[];
  promotions: Promotion[];
  dismissals: { key: string; until: string }[];
  accounts: Account[];
  snapshots: Snapshot[];
}

export const ENVELOPE_META: Record<EnvelopeKind, { label: string; color: string; soft: string }> = {
  fixed: { label: '고정 생활비', color: '#5D9C79', soft: '#E8F1EA' },
  variable: { label: '변동 생활비', color: '#F43F5E', soft: '#FFE4E6' },
  event: { label: '이벤트·경조사', color: '#FB923C', soft: '#FFEDD5' },
  impulse_pot: { label: '돌발 충당금', color: '#FB7185', soft: '#FFE4E6' },
  invest: { label: '투자·저축', color: '#8E7CC3', soft: '#EFEAF7' },
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_food', name: '식비', emoji: '🍚', kind: 'expense', defaultEnvelopeKind: 'variable' },
  { id: 'cat_cafe', name: '카페', emoji: '☕', kind: 'expense', defaultEnvelopeKind: 'variable' },
  { id: 'cat_shop', name: '쇼핑', emoji: '🛍️', kind: 'expense', defaultEnvelopeKind: 'variable' },
  { id: 'cat_transit', name: '교통', emoji: '🚌', kind: 'expense', defaultEnvelopeKind: 'variable' },
  { id: 'cat_med', name: '의료', emoji: '💊', kind: 'expense', defaultEnvelopeKind: 'variable' },
  { id: 'cat_life', name: '생활', emoji: '🏠', kind: 'expense', defaultEnvelopeKind: 'variable' },
  { id: 'cat_fun', name: '여가', emoji: '🎬', kind: 'expense', defaultEnvelopeKind: 'variable' },
  { id: 'cat_edu', name: '교육', emoji: '📚', kind: 'expense', defaultEnvelopeKind: 'variable' },
  { id: 'cat_event', name: '경조사', emoji: '💌', kind: 'expense', defaultEnvelopeKind: 'event' },
  { id: 'cat_rent', name: '주거·공과금', emoji: '🏡', kind: 'expense', defaultEnvelopeKind: 'fixed' },
  { id: 'cat_tel', name: '통신·보험', emoji: '📱', kind: 'expense', defaultEnvelopeKind: 'fixed' },
  { id: 'cat_etc', name: '기타', emoji: '✨', kind: 'expense', defaultEnvelopeKind: 'variable' },
  { id: 'cat_income', name: '월급', emoji: '💜', kind: 'income', defaultEnvelopeKind: 'variable' },
  { id: 'cat_income_etc', name: '기타 수입', emoji: '💸', kind: 'income', defaultEnvelopeKind: 'variable' },
];

export const DEFAULT_TAGS: Tag[] = [
  { id: 'tag_spree', name: '지름신', emoji: '👻', system: true },
  { id: 'tag_gift', name: '경조사', emoji: '💌', system: true },
  { id: 'tag_travel', name: '여행', emoji: '✈️', system: true },
  { id: 'tag_urge', name: '충동', emoji: '🛍️', system: true },
  { id: 'tag_etc', name: '기타', emoji: '✨', system: true },
];

export interface Template {
  id: string;
  name: string;
  desc: string;
  fixed: number;
  variable: number;
  event: number;
  pot: number;
}

export const TEMPLATES: Template[] = [
  {
    id: 'single',
    name: '외벌이',
    desc: '한 사람 월급으로 생활비를 짜는 기본값',
    fixed: 1100000,
    variable: 1400000,
    event: 200000,
    pot: 150000,
  },
  {
    id: 'dual',
    name: '맞벌이',
    desc: '두 사람 월급을 합쳐 짜는 기본값',
    fixed: 1350000,
    variable: 1750000,
    event: 250000,
    pot: 180000,
  },
  {
    id: 'custom',
    name: '직접 정할게요',
    desc: '금액을 내가 직접 넣을게요',
    fixed: 1100000,
    variable: 1400000,
    event: 200000,
    pot: 150000,
  },
];

export function uid(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${rand}`;
}

export function emptyData(): LedgerData {
  return {
    schema: 'll2',
    onboarded: false,
    memberName: '',
    template: 'single',
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    tags: DEFAULT_TAGS.map((t) => ({ ...t })),
    envelopes: [],
    envelopeMonths: {},
    txns: [],
    promotions: [],
    dismissals: [],
    accounts: [],
    snapshots: [],
  };
}

export function templateEnvelopes(t: Template, ym: string): Envelope[] {
  const startsOn = `${ym}-01`;
  return [
    { id: 'env_fixed', name: '고정 생활비', kind: 'fixed', plannedAmount: t.fixed, startsOn, source: 'template' },
    { id: 'env_variable', name: '변동 생활비', kind: 'variable', plannedAmount: t.variable, startsOn, source: 'template' },
    { id: 'env_event', name: '이벤트·경조사', kind: 'event', plannedAmount: t.event, startsOn, source: 'template' },
    {
      id: 'env_pot',
      name: '돌발 충당금',
      kind: 'impulse_pot',
      plannedAmount: t.pot,
      startsOn,
      source: 'template',
    },
    {
      id: 'env_invest',
      name: '투자·저축',
      kind: 'invest',
      plannedAmount: 0,
      startsOn,
      source: 'template',
      note: '이체로 넣은 돈은 소비로 잡지 않아요',
    },
  ];
}
