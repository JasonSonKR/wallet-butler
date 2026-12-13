import { useEffect, useMemo, useState } from 'react';
import { Delete } from 'lucide-react';
import clsx from 'clsx';
import { dayTitle, todayKST } from '../lib/date';
import { formatNumber } from '../lib/money';
import { recentCategoryId } from '../lib/calc';
import { useLedger } from '../store/useLedger';
import { useToast } from './Toast';
import { Btn, Chip, Segmented, Sheet } from './ui';

type Mode = 'living' | 'impulse' | 'income';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'];

export function QuickAdd({ open, onClose }: { open: boolean; onClose: () => void }) {
  const data = useLedger();
  const addTxn = useLedger((s) => s.addTxn);
  const show = useToast((s) => s.show);
  const today = todayKST();

  const [mode, setMode] = useState<Mode>('living');
  const [digits, setDigits] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>(undefined);
  const [tagId, setTagId] = useState<string | null>(null);
  const [merchant, setMerchant] = useState('');
  const [occurredOn, setOccurredOn] = useState(today);

  const recent = useMemo(() => recentCategoryId(data, today), [data, today]);

  useEffect(() => {
    if (!open) return;
    setMode('living');
    setDigits('');
    setCategoryId(recent ?? 'cat_food');
    setTagId(null);
    setMerchant('');
    setOccurredOn(today);
  }, [open, recent, today]);

  const amount = Number(digits || '0');
  const categories = data.categories.filter((c) => c.kind === (mode === 'income' ? 'income' : 'expense'));

  const press = (key: string) => {
    if (key === '⌫') {
      setDigits((d) => d.slice(0, -1));
      return;
    }
    setDigits((d) => {
      const next = (d + key).replace(/^0+(?=\d)/, '');
      return next.length > 9 ? d : next;
    });
  };

  const save = () => {
    if (amount <= 0) return;
    addTxn({
      kind: mode === 'income' ? 'income' : 'expense',
      amount,
      occurredOn,
      categoryId,
      tagId: mode === 'impulse' ? tagId ?? undefined : undefined,
      stage: mode === 'impulse' ? (tagId ? 'classified' : 'observed') : undefined,
      merchant: merchant || (categories.find((c) => c.id === categoryId)?.name ?? undefined),
    });
    show('저장했어요');
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="새 내역"
      subtitle="금액만 넣고 저장해도 돼요"
      footer={
        <Btn size="lg" className="w-full" onClick={save} disabled={amount <= 0}>
          {amount > 0 ? `${formatNumber(amount)}원 저장하기` : '금액을 넣어주세요'}
        </Btn>
      }
    >
      <div className="pb-2">
        <Segmented<Mode>
          value={mode}
          onChange={(m) => {
            setMode(m);
            const list = data.categories.filter((c) => c.kind === (m === 'income' ? 'income' : 'expense'));
            setCategoryId(list[0]?.id);
          }}
          options={[
            { value: 'living', label: '생활비' },
            { value: 'impulse', label: '돌발' },
            { value: 'income', label: '수입' },
          ]}
        />

        <div className="mt-5 flex items-end justify-between">
          <label className="relative cursor-pointer rounded-full bg-line/40 px-3 py-1.5 text-[12px] text-sub">
            {occurredOn === today ? '오늘' : dayTitle(occurredOn)}
            <input
              type="date"
              value={occurredOn}
              max={today}
              onChange={(e) => setOccurredOn(e.target.value || today)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              aria-label="날짜"
            />
          </label>
          <div
            className={clsx(
              'num text-right text-[34px] font-bold leading-none tracking-tight',
              amount === 0 ? 'text-sub/50' : 'text-ink',
            )}
          >
            {amount === 0 ? '0' : formatNumber(amount)}
            <span className="ml-1 text-[16px] font-semibold text-sub">원</span>
          </div>
        </div>

        <input
          value={merchant}
          onChange={(e) => setMerchant(e.target.value)}
          placeholder="어디에 썼어요? (선택)"
          className="mt-4 w-full border-b border-line bg-transparent pb-2 text-[14px] placeholder:text-sub/60 focus:border-ink/30"
        />

        <div className="mt-4 grid grid-cols-3 gap-1.5">
          {KEYS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => press(k)}
              aria-label={k === '⌫' ? '지우기' : k}
              className={clsx(
                'flex h-[46px] items-center justify-center rounded-2xl text-[19px] font-semibold text-ink transition active:bg-lovely-100',
                k === '⌫' ? 'text-sub' : 'bg-line/35 hover:bg-line/60',
              )}
            >
              {k === '⌫' ? <Delete size={19} /> : k}
            </button>
          ))}
        </div>

        <div className="mt-5">
          <p className="mb-2 px-1 text-[12px] font-medium text-sub">분류</p>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <Chip
                key={c.id}
                active={categoryId === c.id}
                onClick={() => setCategoryId(c.id)}
                className="px-3 py-1.5 text-[12.5px]"
              >
                <span>{c.emoji}</span>
                {c.name}
              </Chip>
            ))}
          </div>
        </div>

        {mode === 'impulse' && (
          <div className="mt-5 rounded-2xl bg-lovely-50/70 p-3">
            <p className="mb-2 px-1 text-[12px] font-medium text-sub">어떤 돌발이었어요?</p>
            <div className="flex flex-wrap gap-1.5">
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
              <Chip active={tagId === null} onClick={() => setTagId(null)}>
                나중에 붙일게요
              </Chip>
            </div>
            <p className="mt-2.5 px-1 text-[11.5px] leading-relaxed text-sub">
              지금은 돌발 충당금에서 나가고, 이름을 붙이면 돌발 탭에서 관리할 수 있어요.
            </p>
          </div>
        )}
      </div>
    </Sheet>
  );
}
