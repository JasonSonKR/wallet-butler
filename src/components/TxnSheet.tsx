import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { todayKST } from '../lib/date';
import { ENVELOPE_META, type Txn, type TxnKind } from '../lib/data';
import { useLedger } from '../store/useLedger';
import { useToast } from './Toast';
import { Btn, Chip, Segmented, Sheet } from './ui';

export function TxnSheet({ txn, onClose }: { txn: Txn | null; onClose: () => void }) {
  const data = useLedger();
  const updateTxn = useLedger((s) => s.updateTxn);
  const deleteTxn = useLedger((s) => s.deleteTxn);
  const restoreTxn = useLedger((s) => s.restoreTxn);
  const show = useToast((s) => s.show);

  const [amount, setAmount] = useState('0');
  const [kind, setKind] = useState<TxnKind>('expense');
  const [occurredOn, setOccurredOn] = useState(todayKST());
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [envelopeId, setEnvelopeId] = useState<string | undefined>();
  const [tagId, setTagId] = useState<string | null>(null);
  const [isImpulse, setIsImpulse] = useState(false);
  const [merchant, setMerchant] = useState('');
  const [memo, setMemo] = useState('');

  useEffect(() => {
    if (!txn) return;
    setAmount(String(Math.abs(txn.amount)));
    setKind(txn.kind);
    setOccurredOn(txn.occurredOn);
    setCategoryId(txn.categoryId);
    setEnvelopeId(txn.envelopeId);
    setTagId(txn.tagId ?? null);
    setIsImpulse(!!txn.stage);
    setMerchant(txn.merchant ?? '');
    setMemo(txn.memo ?? '');
  }, [txn]);

  if (!txn) return null;

  const categories = data.categories.filter((c) => c.kind === (kind === 'income' ? 'income' : 'expense'));

  const save = () => {
    const value = Number(amount.replace(/[^0-9]/g, '')) || 0;
    if (value <= 0) return;
    updateTxn(txn.id, {
      kind,
      amount: kind === 'expense' && txn.amount < 0 ? -value : value,
      occurredOn,
      categoryId,
      envelopeId: isImpulse ? data.envelopes.find((e) => e.kind === 'impulse_pot')?.id ?? envelopeId : envelopeId,
      tagId: isImpulse ? tagId ?? undefined : undefined,
      stage: isImpulse ? (tagId ? 'classified' : 'observed') : undefined,
      merchant: merchant.trim() || undefined,
      memo: memo.trim() || undefined,
    });
    show('수정했어요');
    onClose();
  };

  const remove = () => {
    deleteTxn(txn.id);
    onClose();
    show('삭제했어요', { actionLabel: '실행취소', onAction: () => restoreTxn(txn.id) });
  };

  return (
    <Sheet
      open={!!txn}
      onClose={onClose}
      title="내역"
      subtitle={txn.merchant ?? '이름 없는 내역'}
      footer={
        <div className="flex items-center gap-2">
          <Btn variant="ghost" size="lg" onClick={remove} ariaLabel="삭제" className="px-4">
            <Trash2 size={18} />
          </Btn>
          <Btn size="lg" className="flex-1" onClick={save} disabled={Number(amount) <= 0}>
            저장
          </Btn>
        </div>
      }
    >
      <div className="space-y-5 pb-2">
        <div>
          <Segmented<TxnKind>
            value={kind}
            onChange={(k) => setKind(k)}
            options={[
              { value: 'expense', label: '지출' },
              { value: 'income', label: '수입' },
              { value: 'transfer', label: '이체' },
            ]}
          />
          <div className="mt-4 flex items-end justify-between gap-3">
            <input
              type="date"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value || todayKST())}
              className="rounded-full bg-line/40 px-3 py-1.5 text-[12px] text-sub"
            />
            <div className="flex items-baseline gap-1">
              <input
                value={amount}
                inputMode="numeric"
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
                className="num w-[170px] border-b border-line bg-transparent pb-1 text-right text-[30px] font-bold focus:border-ink/30"
                aria-label="금액"
              />
              <span className="text-[15px] font-semibold text-sub">원</span>
            </div>
          </div>
        </div>

        {kind !== 'transfer' && (
          <div>
            <p className="mb-2 px-1 text-[12px] font-medium text-sub">분류</p>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <Chip
                  key={c.id}
                  active={categoryId === c.id}
                  onClick={() => {
                    setCategoryId(c.id);
                    if (!isImpulse) {
                      const env = data.envelopes.find((e) => e.kind === c.defaultEnvelopeKind);
                      if (env) setEnvelopeId(env.id);
                    }
                  }}
                >
                  <span>{c.emoji}</span>
                  {c.name}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {kind !== 'transfer' && (
          <div>
            <p className="mb-2 px-1 text-[12px] font-medium text-sub">예산</p>
            <select
              value={envelopeId ?? ''}
              onChange={(e) => setEnvelopeId(e.target.value || undefined)}
              className="w-full rounded-2xl border border-line bg-surface px-3 py-3 text-[14px]"
            >
              <option value="">예산 없음</option>
              {data.envelopes.map((env) => (
                <option key={env.id} value={env.id}>
                  {ENVELOPE_META[env.kind].label} · {env.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {kind === 'expense' && (
          <div className="rounded-2xl bg-lovely-50/70 p-3">
            <button
              type="button"
              onClick={() => setIsImpulse((v) => !v)}
              className="flex w-full items-center justify-between px-1 py-1 text-[13px]"
            >
              <span className="font-medium text-ink">돌발로 기록할까요?</span>
              <span className={isImpulse ? 'text-lovely' : 'text-sub'}>{isImpulse ? '돌발이에요' : '생활비예요'}</span>
            </button>
            {isImpulse && (
              <div className="mt-2 flex flex-wrap gap-1.5 px-1 pb-1">
                {data.tags.map((t) => (
                  <Chip
                    key={t.id}
                    tone="impulse"
                    active={tagId === t.id}
                    onClick={() => setTagId(tagId === t.id ? null : t.id)}
                  >
                    <span>{t.emoji}</span>
                    {t.name}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="space-y-2">
          <input
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder="어디에 썼어요?"
            className="w-full rounded-2xl border border-line bg-surface px-3 py-3 text-[14px] placeholder:text-sub/60"
          />
          <input
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="메모 (선택)"
            className="w-full rounded-2xl border border-line bg-surface px-3 py-3 text-[14px] placeholder:text-sub/60"
          />
        </div>
      </div>
    </Sheet>
  );
}
