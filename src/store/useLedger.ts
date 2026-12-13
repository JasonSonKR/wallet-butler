import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { currentYm } from '../lib/date';
import { emptyData, templateEnvelopes, uid } from '../lib/data';
import type {
  Account,
  ControlStage,
  Envelope,
  EnvelopeKind,
  LedgerData,
  Promotion,
  Txn,
  TxnKind,
} from '../lib/data';
import type { Proposal } from '../lib/patterns';

export interface NewTxnInput {
  kind: TxnKind;
  amount: number;
  occurredOn: string;
  categoryId?: string;
  envelopeId?: string;
  tagId?: string;
  stage?: ControlStage;
  accountId?: string;
  toAccountId?: string;
  merchant?: string;
  memo?: string;
}

export interface LedgerState extends LedgerData {
  ym: string;
  init: (name: string, templateId: string, amounts: { fixed: number; variable: number; event: number; pot: number }) => void;
  rename: (name: string) => void;
  setYm: (ym: string) => void;
  addTxn: (input: NewTxnInput) => Txn;
  updateTxn: (id: string, patch: Partial<Txn>) => void;
  deleteTxn: (id: string) => void;
  restoreTxn: (id: string) => void;
  tagTxn: (id: string, tagId: string | null) => void;
  addTag: (name: string, emoji: string) => void;
  addEnvelope: (name: string, kind: EnvelopeKind, amount: number) => Envelope;
  setEnvelopePlan: (envelopeId: string, ym: string, amount: number) => void;
  acceptProposal: (p: Proposal, today: string) => void;
  dismissProposal: (key: string, today: string) => void;
  revokePromotion: (id: string) => void;
  addAccount: (account: Omit<Account, 'id'>) => void;
  removeAccount: (id: string) => void;
  setSnapshot: (accountId: string, asOf: string, balance: number) => void;
  replaceAll: (data: LedgerData) => void;
  resetAll: () => void;
}

function nowIso(): string {
  return new Date().toISOString();
}

function withDefaults(data: LedgerData): LedgerData {
  return { ...emptyData(), ...data, schema: 'll2' };
}

export function createInitialState(): LedgerState {
  const base = emptyData();
  return {
    ...base,
    ym: currentYm(),
    ...actions(),
  } as LedgerState;
}

function actions(): Omit<LedgerState, keyof LedgerData | 'ym'> {
  return {
    init(name, templateId, amounts) {
      const ym = currentYm();
      const envelopes = templateEnvelopes(
        { id: templateId, name: templateId, desc: '', ...amounts },
        ym,
      );
      // 투자·저축 봉투는 금액을 따로 정하지 않는다(이체로 넣은 금액이 실적)
      return useLedger.setState((s) => ({
        ...s,
        onboarded: true,
        memberName: name.trim(),
        template: templateId,
        envelopes,
        ym,
      }));
    },
    rename(name) {
      useLedger.setState({ memberName: name.trim() });
    },
    setYm(ym) {
      useLedger.setState({ ym });
    },
    addTxn(input) {
      const state = useLedger.getState();
      const isImpulse = !!input.tagId || !!input.stage;
      let envelopeId = input.envelopeId;
      let stage = input.stage;
      let tagId = input.tagId;

      if (tagId) {
        const promo = state.promotions.find((p) => p.tagId === tagId && !p.revokedAt);
        if (promo && !envelopeId) {
          envelopeId = promo.envelopeId;
          stage = 'budgeted';
        }
      }
      if (!envelopeId && input.kind === 'expense') {
        if (isImpulse) {
          envelopeId = state.envelopes.find((e) => e.kind === 'impulse_pot')?.id;
        } else {
          const cat = state.categories.find((c) => c.id === input.categoryId);
          const kind = cat?.defaultEnvelopeKind ?? 'variable';
          envelopeId = state.envelopes.find((e) => e.kind === kind)?.id;
        }
      }
      if (isImpulse && !stage) stage = tagId ? 'classified' : 'observed';

      const txn: Txn = {
        id: uid('txn'),
        kind: input.kind,
        amount: input.amount,
        occurredOn: input.occurredOn,
        categoryId: input.categoryId,
        envelopeId,
        tagId,
        stage,
        accountId: input.accountId,
        toAccountId: input.toAccountId,
        merchant: input.merchant?.trim() || undefined,
        memo: input.memo?.trim() || undefined,
        memberName: state.memberName,
        status: 'posted',
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      useLedger.setState((s) => ({ ...s, txns: [...s.txns, txn] }));
      return txn;
    },
    updateTxn(id, patch) {
      useLedger.setState((s) => ({
        ...s,
        txns: s.txns.map((t) =>
          t.id === id ? { ...t, ...patch, updatedAt: nowIso() } : t,
        ),
      }));
    },
    deleteTxn(id) {
      useLedger.setState((s) => ({
        ...s,
        txns: s.txns.map((t) =>
          t.id === id ? { ...t, deletedAt: nowIso(), updatedAt: nowIso() } : t,
        ),
      }));
    },
    restoreTxn(id) {
      useLedger.setState((s) => ({
        ...s,
        txns: s.txns.map((t) => (t.id === id ? { ...t, deletedAt: undefined } : t)),
      }));
    },
    tagTxn(id, tagId) {
      useLedger.setState((s) => ({
        ...s,
        txns: s.txns.map((t) =>
          t.id === id
            ? {
                ...t,
                tagId: tagId ?? undefined,
                stage: tagId ? 'classified' : 'observed',
                updatedAt: nowIso(),
              }
            : t,
        ),
      }));
    },
    addTag(name, emoji) {
      const clean = name.trim();
      if (!clean) return;
      useLedger.setState((s) =>
        s.tags.some((t) => t.name === clean)
          ? s
          : { ...s, tags: [...s.tags, { id: uid('tag'), name: clean, emoji: emoji || '🏷️', system: false }] },
      );
    },
    addEnvelope(name, kind, amount) {
      const env: Envelope = {
        id: uid('env'),
        name: name.trim() || '새 예산',
        kind,
        plannedAmount: amount,
        startsOn: `${currentYm()}-01`,
        source: 'manual',
      };
      useLedger.setState((s) => ({ ...s, envelopes: [...s.envelopes, env] }));
      return env;
    },
    setEnvelopePlan(envelopeId, ym, amount) {
      useLedger.setState((s) => ({
        ...s,
        envelopeMonths: {
          ...s.envelopeMonths,
          [envelopeId]: { ...(s.envelopeMonths[envelopeId] ?? {}), [ym]: Math.max(0, Math.round(amount)) },
        },
      }));
    },
    acceptProposal(p, today) {
      const state = useLedger.getState();
      const ym = currentYm();
      const startsOn = `${ym}-01`;
      const promotionId = uid('promo');

      if (p.kind === 'pot_raise') {
        const pot = state.envelopes.find((e) => e.kind === 'impulse_pot');
        if (!pot) return;
        useLedger.setState((s) => ({
          ...s,
          envelopes: s.envelopes.map((e) =>
            e.id === pot.id ? { ...e, plannedAmount: e.plannedAmount + p.monthlyAmount } : e,
          ),
          envelopeMonths: {
            ...s.envelopeMonths,
            [pot.id]: { ...(s.envelopeMonths[pot.id] ?? {}), [ym]: pot.plannedAmount + p.monthlyAmount },
          },
          promotions: [
            ...s.promotions,
            {
              id: promotionId,
              patternKey: p.key,
              kind: 'pot_raise',
              envelopeId: pot.id,
              monthlyAmount: p.monthlyAmount,
              effectiveFrom: startsOn,
              evidenceTxnIds: [],
              acceptedAt: today,
            },
          ],
        }));
        return;
      }

      const existing = state.envelopes.find(
        (e) => e.tagId === p.tagId && p.tagId && e.source === 'promoted' && e.plannedAmount > 0,
      );
      const envelope: Envelope =
        existing ?? {
          id: uid('env'),
          name: p.envelopeName,
          kind: p.envelopeKind,
          plannedAmount: p.monthlyAmount,
          startsOn,
          source: 'promoted',
          tagId: p.tagId,
          note: `${p.windowLabel} 근거로 데려온 돌발`,
        };

      const variableMain = state.envelopes.find((e) => e.kind === 'variable' && e.source === 'template');
      const variablePlan = variableMain ? state.envelopeMonths[variableMain.id]?.[ym] ?? variableMain.plannedAmount : 0;

      useLedger.setState((s) => {
        const envelopes = existing
          ? s.envelopes
          : [...s.envelopes.map((e) => (e.id === variableMain?.id ? { ...e, plannedAmount: Math.max(0, e.plannedAmount - p.monthlyAmount) } : e)), envelope];
        const envelopeMonths = { ...s.envelopeMonths };
        if (variableMain) {
          envelopeMonths[variableMain.id] = {
            ...(envelopeMonths[variableMain.id] ?? {}),
            [ym]: Math.max(0, variablePlan - p.monthlyAmount),
          };
        }
        envelopeMonths[envelope.id] = {
          ...(envelopeMonths[envelope.id] ?? {}),
          [ym]: (envelopeMonths[envelope.id]?.[ym] ?? 0) + p.monthlyAmount,
        };

        const promo: Promotion = {
          id: promotionId,
          patternKey: p.key,
          kind: p.kind,
          tagId: p.tagId,
          envelopeId: envelope.id,
          monthlyAmount: p.monthlyAmount,
          effectiveFrom: startsOn,
          evidenceTxnIds: p.evidence.map((e) => e.id),
          acceptedAt: today,
        };

        return {
          ...s,
          envelopes,
          envelopeMonths,
          promotions: [...s.promotions, promo],
          // 승격 전에 이름 없던 같은 태그 사례는 그대로 둔다 — 과거를 바꾸지 않는다
        };
      });
    },
    dismissProposal(key, today) {
      const d = new Date(`${today}T00:00:00Z`);
      d.setUTCMonth(d.getUTCMonth() + 6);
      useLedger.setState((s) => ({
        ...s,
        dismissals: [
          ...s.dismissals.filter((x) => x.key !== key),
          { key, until: d.toISOString().slice(0, 10) },
        ],
      }));
    },
    revokePromotion(id) {
      useLedger.setState((s) => {
        const promo = s.promotions.find((p) => p.id === id);
        return {
          ...s,
          promotions: s.promotions.map((p) => (p.id === id ? { ...p, revokedAt: nowIso() } : p)),
          envelopes: s.envelopes.map((e) =>
            promo && e.id === promo.envelopeId ? { ...e, plannedAmount: 0, note: '해제된 봉투' } : e,
          ),
        };
      });
    },
    addAccount(account) {
      useLedger.setState((s) => ({ ...s, accounts: [...s.accounts, { ...account, id: uid('acc') }] }));
    },
    removeAccount(id) {
      useLedger.setState((s) => ({
        ...s,
        accounts: s.accounts.filter((a) => a.id !== id),
        snapshots: s.snapshots.filter((x) => x.accountId !== id),
      }));
    },
    setSnapshot(accountId, asOf, balance) {
      useLedger.setState((s) => {
        const rest = s.snapshots.filter((x) => !(x.accountId === accountId && x.asOf === asOf));
        return { ...s, snapshots: [...rest, { id: uid('snap'), accountId, asOf, balance: Math.round(balance) }] };
      });
    },
    replaceAll(data) {
      const next = withDefaults(data);
      useLedger.setState({ ...next, ym: currentYm() });
    },
    resetAll() {
      useLedger.setState({ ...emptyData(), ym: currentYm() });
    },
  };
}

export const useLedger = create<LedgerState>()(
  persist(
    () => createInitialState(),
    {
      name: 'lovely-ledger-v2',
      version: 3,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        const { schema, onboarded, memberName, template, categories, tags, envelopes, envelopeMonths, txns, promotions, dismissals, accounts, snapshots } = s;
        return { schema, onboarded, memberName, template, categories, tags, envelopes, envelopeMonths, txns, promotions, dismissals, accounts, snapshots } as LedgerState;
      },
      migrate: (persisted) => {
        const p = persisted as Partial<LedgerData> | undefined;
        if (p && p.schema === 'll2') {
          return { ...createInitialState(), ...p } as LedgerState;
        }
        // v1(localStorage 같은 키, 다른 구조)은 버린다 — 새 앱으로 시작
        return createInitialState();
      },
    },
  ),
);
