import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { addMonths, currentYm, dayTitle, monthTitle, todayKST } from '../lib/date';
import { approxWon, formatSignedWon, formatWon } from '../lib/money';
import {
  impulseSpent,
  kindOf,
  liveTxns,
  livingSpent,
  monthConsumption,
  monthIncome,
  savingsRate,
} from '../lib/calc';
import type { Txn } from '../lib/data';
import { useLedger } from '../store/useLedger';
import { getCategory, getTag } from '../lib/lookup';
import { Card, Chip, Empty } from '../components/ui';

type Filter = 'all' | 'living' | 'impulse' | 'income';

export function Ledger({ onOpenTxn }: { onOpenTxn: (t: Txn) => void }) {
  const data = useLedger();
  const setYm = useLedger((s) => s.setYm);
  const ym = useLedger((s) => s.ym);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [tagId, setTagId] = useState<string | null>(null);
  const today = todayKST();

  const rows = useMemo(() => {
    const within = liveTxns(data.txns).filter((t) => t.occurredOn.startsWith(ym));
    return within
      .filter((t) => {
        if (filter === 'income' && t.kind !== 'income') return false;
        if (filter === 'living') {
          const k = kindOf(data, t.envelopeId);
          if (t.kind !== 'expense' || t.stage || (k !== 'fixed' && k !== 'variable')) return false;
        }
        if (filter === 'impulse' && !t.stage) return false;
        if (tagId && t.tagId !== tagId) return false;
        if (q.trim()) {
          const hay = `${t.merchant ?? ''} ${t.memo ?? ''} ${getCategory(data, t.categoryId)?.name ?? ''}`;
          if (!hay.includes(q.trim())) return false;
        }
        return true;
      })
      .sort((a, b) => (a.occurredOn < b.occurredOn ? 1 : a.occurredOn > b.occurredOn ? -1 : a.id < b.id ? 1 : -1));
  }, [data, filter, q, tagId, ym]);

  const groups = useMemo(() => {
    const map = new Map<string, Txn[]>();
    for (const t of rows) {
      const list = map.get(t.occurredOn) ?? [];
      list.push(t);
      map.set(t.occurredOn, list);
    }
    return [...map.entries()];
  }, [rows]);

  const isCurrent = ym === currentYm();

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">장부</h1>
          <p className="mt-0.5 text-[12px] text-sub">
            {isCurrent ? '이번 달' : '지난 달'} · {rows.length}건
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-surface p-1 shadow-soft">
          <button
            type="button"
            aria-label="이전 달"
            onClick={() => setYm(addMonths(ym, -1))}
            className="rounded-full p-2 text-sub hover:bg-line/60 hover:text-ink"
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            onClick={() => setYm(currentYm())}
            className="num min-w-[92px] px-1 text-center text-[13px] font-semibold"
          >
            {monthTitle(ym)}
          </button>
          <button
            type="button"
            aria-label="다음 달"
            onClick={() => setYm(addMonths(ym, 1))}
            className="rounded-full p-2 text-sub hover:bg-line/60 hover:text-ink"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="sticky top-[env(safe-area-inset-top,0px)] z-10 space-y-2 bg-bg/95 pb-1 pt-1 backdrop-blur">
            <div className="flex items-center gap-2 rounded-full bg-surface px-4 py-2.5 shadow-soft">
              <Search size={16} className="text-sub" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="가맹점·메모로 찾기"
                className="w-full bg-transparent text-[13.5px] placeholder:text-sub/60"
                aria-label="검색"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {(
                [
                  ['all', '전체'],
                  ['living', '생활비'],
                  ['impulse', '돌발'],
                  ['income', '수입'],
                ] as [Filter, string][]
              ).map(([id, label]) => (
                <Chip
                  key={id}
                  active={filter === id}
                  onClick={() => {
                    setFilter(id);
                    if (id !== 'impulse') setTagId(null);
                  }}
                >
                  {label}
                </Chip>
              ))}
              {filter === 'impulse' && (
                <>
                  <span className="mx-1 w-px shrink-0 self-stretch bg-line" />
                  <Chip active={tagId === null} onClick={() => setTagId(null)}>
                    태그 전체
                  </Chip>
                  {data.tags.map((t) => (
                    <Chip key={t.id} tone="impulse" active={tagId === t.id} onClick={() => setTagId(t.id)}>
                      {t.emoji} {t.name}
                    </Chip>
                  ))}
                </>
              )}
            </div>
          </div>

          <Card className="overflow-hidden">
            {groups.length === 0 ? (
              <Empty
                title={q ? '찾는 내역이 없어요' : '이 달은 아직 조용해요'}
                body={q ? '다른 말로 찾아보거나, 달을 바꿔보세요.' : '아래 ＋로 3초면 기록할 수 있어요.'}
              />
            ) : (
              <ul>
                {groups.map(([date, list]) => {
                  const dayTotal = list
                    .filter((t) => t.kind === 'expense')
                    .reduce((s, t) => s + t.amount, 0);
                  return (
                    <li key={date} className="border-b border-line/60 last:border-0">
                      <div className="flex items-center justify-between bg-bg/60 px-5 py-2">
                        <span className="text-[11.5px] font-medium text-sub">
                          {dayTitle(date)}
                          {date === today && <span className="ml-1.5 text-lovely">오늘</span>}
                        </span>
                        {dayTotal > 0 && <span className="num text-[11.5px] text-sub">−{formatWon(dayTotal)}</span>}
                      </div>
                      <ul>
                        {list.map((t) => {
                          const cat = getCategory(data, t.categoryId);
                          const tag = getTag(data, t.tagId);
                          return (
                            <li key={t.id}>
                              <button
                                type="button"
                                onClick={() => onOpenTxn(t)}
                                className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-bg/60"
                              >
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-line/40 text-[15px]">
                                  {cat?.emoji ?? (t.kind === 'income' ? '💜' : t.kind === 'transfer' ? '🔁' : '🧾')}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="flex items-center gap-1.5">
                                    <span className="truncate text-[13.5px] font-medium">
                                      {t.merchant ?? cat?.name ?? '이름 없는 내역'}
                                    </span>
                                    {tag && (
                                      <span className="shrink-0 rounded-full bg-impulse-100 px-1.5 py-0.5 text-[10px] text-ink">
                                        {tag.emoji} {tag.name}
                                      </span>
                                    )}
                                    {t.stage === 'observed' && (
                                      <span className="shrink-0 rounded-full bg-line px-1.5 py-0.5 text-[10px] text-sub">
                                        이름 전
                                      </span>
                                    )}
                                  </span>
                                  <span className="mt-0.5 block text-[11px] text-sub">
                                    {cat?.name ?? '기타'}
                                    {t.memo ? ` · ${t.memo}` : ''} · {t.memberName}
                                  </span>
                                </span>
                                <span
                                  className={`num shrink-0 text-[13.5px] font-semibold ${
                                    t.kind === 'income' ? 'text-lavender' : t.kind === 'transfer' ? 'text-sub' : ''
                                  }`}
                                >
                                  {t.kind === 'income' ? formatSignedWon(t.amount) : `−${formatWon(t.amount)}`}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card className="p-5 lg:sticky lg:top-4">
            <p className="text-[12px] font-medium text-sub">{monthTitle(ym)} 요약</p>
            <dl className="mt-4 space-y-3 text-[13px]">
              <Row label="소비" value={formatWon(monthConsumption(data, ym))} />
              <Row label="생활비" value={formatWon(livingSpent(data, ym))} />
              <Row label="돌발" value={formatWon(impulseSpent(data, ym))} />
              <Row label="수입" value={formatWon(monthIncome(data, ym))} accent="lavender" />
              <div className="border-t border-line pt-3">
                <Row label="저축률" value={`${savingsRate(data, ym)}%`} strong />
              </div>
            </dl>
            <p className="mt-4 rounded-2xl bg-bg px-3 py-2.5 text-[11.5px] leading-relaxed text-sub">
              이체와 투자 납입은 소비로 잡지 않아요. {approxWon(monthIncome(data, ym))} 중{' '}
              {approxWon(monthConsumption(data, ym))}을 썼어요.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  accent,
  strong,
}: {
  label: string;
  value: string;
  accent?: 'lavender';
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-sub">{label}</dt>
      <dd
        className={`num ${accent === 'lavender' ? 'text-lavender' : ''} ${strong ? 'text-[15px] font-semibold' : 'font-medium'}`}
      >
        {value}
      </dd>
    </div>
  );
}
