/**
 * 데모 장부 생성기 — 실제 화면 점검용.
 * node scripts/make-demo.mjs > demo/ledger-demo.json
 */
import { writeFileSync, mkdirSync } from 'node:fs';

const envelopes = [
  { id: 'env_fixed', name: '고정 생활비', kind: 'fixed', plannedAmount: 1250000, startsOn: '2026-01-01', source: 'template' },
  { id: 'env_variable', name: '변동 생활비', kind: 'variable', plannedAmount: 1400000, startsOn: '2026-01-01', source: 'template' },
  { id: 'env_event', name: '이벤트·경조사', kind: 'event', plannedAmount: 200000, startsOn: '2026-01-01', source: 'template' },
  { id: 'env_pot', name: '돌발 충당금', kind: 'impulse_pot', plannedAmount: 150000, startsOn: '2026-09-01', source: 'template' },
  { id: 'env_invest', name: '투자·저축', kind: 'invest', plannedAmount: 1500000, startsOn: '2026-01-01', source: 'template', note: '이체로 넣은 돈은 소비로 잡지 않아요' },
];

let seq = 0;
const txns = [];
function add(t) {
  seq += 1;
  const id = `demo_${String(seq).padStart(3, '0')}`;
  txns.push({
    id,
    status: 'posted',
    memberName: '재우',
    createdAt: `${t.occurredOn}T12:00:00.000Z`,
    updatedAt: `${t.occurredOn}T12:00:00.000Z`,
    ...t,
  });
}

const MONTHS = ['2026-09', '2026-10', '2026-11', '2026-12'];

const income = { '2026-09': 6200000, '2026-10': 6200000, '2026-11': 6200000, '2026-12': 6200000 };
const variable = {
  '2026-09': [
    ['02', '이마트', 212000, 'cat_food'],
    ['03', '스타벅스', 12600, 'cat_cafe'],
    ['05', '리아 학원', 160000, 'cat_edu', 'env_fixed'],
    ['08', '주유소', 78000, 'cat_transit'],
    ['11', '배달의민족', 24300, 'cat_food'],
    ['14', '쿠팡', 46000, 'cat_life'],
    ['18', '약국', 18000, 'cat_med'],
    ['22', 'CGV', 28000, 'cat_fun'],
    ['27', '이마트', 156000, 'cat_food'],
    ['29', '미용실', 35000, 'cat_life'],
    ['30', '지하철', 55000, 'cat_transit'],
  ],
  '2026-10': [
    ['02', '이마트', 198000, 'cat_food'],
    ['04', '스타벅스', 9800, 'cat_cafe'],
    ['05', '리아 학원', 160000, 'cat_edu', 'env_fixed'],
    ['07', '주유소', 82000, 'cat_transit'],
    ['10', '배달의민족', 31500, 'cat_food'],
    ['13', '올리브영', 43000, 'cat_life'],
    ['16', '병원', 32000, 'cat_med'],
    ['19', '이마트', 174000, 'cat_food'],
    ['23', '넷플릭스', 17000, 'cat_fun'],
    ['26', '카페', 24500, 'cat_cafe'],
    ['29', '미용실', 35000, 'cat_life'],
    ['31', '지하철', 57200, 'cat_transit'],
  ],
  '2026-11': [
    ['01', '이마트', 224000, 'cat_food'],
    ['03', '스타벅스', 14700, 'cat_cafe'],
    ['05', '리아 학원', 160000, 'cat_edu', 'env_fixed'],
    ['06', '주유소', 76000, 'cat_transit'],
    ['09', '배달의민족', 28900, 'cat_food'],
    ['12', '쿠팡', 58000, 'cat_life'],
    ['15', '병원', 24000, 'cat_med'],
    ['17', '이마트', 182000, 'cat_food'],
    ['20', '영화', 32000, 'cat_fun'],
    ['23', '카페', 31200, 'cat_cafe'],
    ['25', '미용실', 35000, 'cat_life'],
    ['28', '지하철', 56800, 'cat_transit'],
  ],
  '2026-12': [
    ['01', '이마트', 96000, 'cat_food'],
    ['02', '이마트', 84000, 'cat_food'],
    ['03', '스타벅스', 6300, 'cat_cafe'],
    ['04', '주유소', 55000, 'cat_transit'],
    ['05', '리아 학원', 160000, 'cat_edu', 'env_fixed'],
    ['07', '쿠팡', 22000, 'cat_life'],
    ['08', '김밥천국', 12000, 'cat_food'],
    ['04', '약국', 18000, 'cat_med'],
    ['11', '편의점', 9800, 'cat_food'],
    ['12', '커피', 5500, 'cat_cafe'],
    ['13', '미용실', 35000, 'cat_life'],
  ],
};

for (const ym of MONTHS) {
  add({ kind: 'income', occurredOn: `${ym}-10`, amount: income[ym], categoryId: 'cat_income', merchant: '월급' });
  add({ kind: 'expense', occurredOn: `${ym}-01`, amount: 780000, envelopeId: 'env_fixed', categoryId: 'cat_rent', merchant: '래미안 관리비' });
  add({ kind: 'expense', occurredOn: `${ym}-05`, amount: 96000, envelopeId: 'env_fixed', categoryId: 'cat_tel', merchant: 'SKT' });
  add({ kind: 'expense', occurredOn: `${ym}-05`, amount: 124000, envelopeId: 'env_fixed', categoryId: 'cat_tel', merchant: '삼성화재' });
  add({ kind: 'transfer', occurredOn: `${ym}-07`, amount: 1500000, toAccountId: 'acc_sec', merchant: '직투 입금' });
  for (const [day, merchant, amount, categoryId, envelopeId] of variable[ym]) {
    add({
      kind: 'expense',
      occurredOn: `${ym}-${day}`,
      amount,
      envelopeId: envelopeId ?? 'env_variable',
      categoryId,
      merchant,
    });
  }
}

// 계획된 경조사 (이벤트 봉투)
add({ kind: 'expense', occurredOn: '2026-05-16', amount: 100000, envelopeId: 'env_event', categoryId: 'cat_event', merchant: '김○○ 결혼식' });
add({ kind: 'expense', occurredOn: '2026-08-22', amount: 50000, envelopeId: 'env_event', categoryId: 'cat_event', merchant: '이○○ 돌잔치' });

// 돌발
const impulse = [
  ['2026-09-20', '여행 준비', 76000, 'tag_travel'],
  ['2026-10-12', '쿠팡', 54000, 'tag_spree'],
  ['2026-10-24', '제주항공', 140000, 'tag_travel'],
  ['2026-11-10', '신세계백화점', 68000, 'tag_spree'],
  ['2026-11-18', '배달의민족', 130000, 'tag_urge'],
  ['2026-11-28', '호텔', 210000, 'tag_travel'],
  ['2026-12-06', '배달의민족', 18500, null],
  ['2026-12-09', '경조사', 100000, 'tag_gift'],
  ['2026-12-10', '무신사', 39000, 'tag_spree'],
  ['2026-12-11', '올리브영', 31000, null],
];
for (const [occurredOn, merchant, amount, tagId] of impulse) {
  add({
    kind: 'expense',
    occurredOn,
    amount,
    envelopeId: 'env_pot',
    tagId: tagId ?? undefined,
    stage: tagId ? 'classified' : 'observed',
    merchant,
    categoryId: tagId === 'tag_gift' ? 'cat_event' : 'cat_shop',
  });
}

const accounts = [
  { id: 'acc_kb', name: '카카오뱅크 입출금', kind: 'checking', institution: '카카오뱅크', isLiability: false, includeInNetworth: true },
  { id: 'acc_woori', name: '우리카드', kind: 'card', institution: '우리카드', isLiability: true, includeInNetworth: true },
  { id: 'acc_sec', name: '미래에셋 직투', kind: 'securities', institution: '미래에셋', isLiability: false, includeInNetworth: true },
  { id: 'acc_isa', name: 'ISA', kind: 'securities', institution: '미래에셋', isLiability: false, includeInNetworth: true },
  { id: 'acc_pension', name: '연금저축', kind: 'pension', institution: '미래에셋', isLiability: false, includeInNetworth: true },
  { id: 'acc_irp', name: 'IRP', kind: 'pension', institution: '삼성증권', isLiability: false, includeInNetworth: true },
  { id: 'acc_home', name: '자택', kind: 'real_estate', institution: '분당', isLiability: false, includeInNetworth: true },
  { id: 'acc_loan', name: '주택담보대출', kind: 'loan', institution: '국민은행', isLiability: true, includeInNetworth: true },
];

const snapshots = [];
const monthEnds = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
monthEnds.forEach((ym, i) => {
  const asOf = `${ym}-${ym === '2026-02' ? '28' : '28'}`;
  const add2 = (acc, balance) =>
    snapshots.push({ id: `snap_${acc}_${ym}`, accountId: acc, asOf, balance: Math.round(balance) });
  add2('acc_kb', 2600000 + i * 42000);
  add2('acc_woori', 1080000 + ((i % 3) - 1) * 120000);
  add2('acc_sec', 15200000 + i * 340000);
  add2('acc_isa', 9000000 + i * 85000);
  add2('acc_pension', 11200000 + i * 145000);
  add2('acc_irp', 5600000 + i * 72000);
  add2('acc_home', 480000000);
  add2('acc_loan', 216000000 - i * 520000);
});

// 12월은 오늘(12/12) 기준
const dec = [
  ['acc_kb', 3226000],
  ['acc_woori', 1284000],
  ['acc_sec', 18940000],
  ['acc_isa', 9935000],
  ['acc_pension', 12795000],
  ['acc_irp', 6392000],
  ['acc_home', 480000000],
  ['acc_loan', 210280000],
];
for (const [acc, balance] of dec) {
  snapshots.push({ id: `snap_${acc}_2026-12`, accountId: acc, asOf: '2026-12-12', balance });
}

const data = {
  schema: 'll2',
  onboarded: true,
  memberName: '재우',
  template: 'single',
  categories: [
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
  ],
  tags: [
    { id: 'tag_spree', name: '지름신', emoji: '👻', system: true },
    { id: 'tag_gift', name: '경조사', emoji: '💌', system: true },
    { id: 'tag_travel', name: '여행', emoji: '✈️', system: true },
    { id: 'tag_urge', name: '충동', emoji: '🛍️', system: true },
    { id: 'tag_etc', name: '기타', emoji: '✨', system: true },
  ],
  envelopes,
  envelopeMonths: {},
  txns: txns.sort((a, b) => (a.occurredOn < b.occurredOn ? -1 : 1)),
  promotions: [],
  dismissals: [],
  accounts,
  snapshots,
};

mkdirSync('demo', { recursive: true });
writeFileSync('demo/ledger-demo.json', JSON.stringify(data, null, 2));
console.log('txns', txns.length, 'snapshots', snapshots.length);
