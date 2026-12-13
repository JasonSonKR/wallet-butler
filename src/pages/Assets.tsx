import { useState } from 'react';
import { Plus } from 'lucide-react';
import { currentYm, lastMonths, monthShort, todayKST } from '../lib/date';
import { approxWon, formatWon } from '../lib/money';
import { monthConsumption, monthIncome, netWorthAt, netWorthSeries, savingsRate } from '../lib/calc';
import type { Account } from '../lib/data';
import { useLedger } from '../store/useLedger';
import { useToast } from '../components/Toast';
import { Btn, Card, Chip, Empty, SectionHead, Sheet, Sparkline } from '../components/ui';

const GROUPS: { id: Account['kind'][]; label: string }[] = [
  { id: ['checking', 'cash'], label: '현금·입출금' },
  { id: ['savings'], label: '예적금' },
  { id: ['securities', 'pension'], label: '투자·연금' },
  { id: ['real_estate'], label: '부동산' },
  { id: ['loan', 'card'], label: '대출·카드' },
];

export function Assets() {
  const data = useLedger();
  const show = useToast((s) => s.show);
  const today = todayKST();
  const ym = currentYm();

  const [snapshotOpen, setSnapshotOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const now = netWorthAt(data, today);
  const prevMonthEnd = `${lastMonths(ym, 2)[0]}-28`;
  const prev = netWorthAt(data, prevMonthEnd);
  const series = netWorthSeries(data, lastMonths(ym, 12), today);
  const delta = now.net - prev.net;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">자산</h1>
          <p className="mt-0.5 text-[12px] text-sub">잔액은 월말 스냅샷이 기준이에요</p>
        </div>
        <Btn size="sm" variant="line" onClick={() => setSnapshotOpen(true)}>
          이번 달 잔액 입력
        </Btn>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Card className="p-6">
            <p className="text-[12.5px] font-medium text-sub">순자산</p>
            <p className="num mt-2 text-[36px] font-bold leading-none">{formatWon(now.net)}</p>
            <p className="mt-2 text-[12px] text-sub">
              {approxWon(now.net)} · 전월 대비{' '}
              <span className={delta < 0 ? 'text-impulse' : delta > 0 ? 'text-sage' : ''}>
                {delta === 0 ? '그대로' : delta > 0 ? `+${approxWon(delta)}` : `−${approxWon(Math.abs(delta))}`}
              </span>
            </p>

            <div className="mt-5">
              <Sparkline values={series} tone="#5D9C79" height={72} />
              <div className="mt-1 flex justify-between text-[10.5px] text-sub">
                <span>{monthShort(lastMonths(ym, 12)[0])}</span>
                <span>{monthShort(ym)}</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[12px]">
              <div>
                <p className="text-sub">자산</p>
                <p className="num mt-0.5 text-[14px] font-semibold">{formatWon(now.assets)}</p>
              </div>
              <div className="text-right">
                <p className="text-sub">부채</p>
                <p className="num mt-0.5 text-[14px] font-semibold">{formatWon(now.liabilities)}</p>
              </div>
            </div>
          </Card>

          {data.accounts.length === 0 ? (
            <Card className="p-2">
              <Empty
                title="계좌를 하나 등록해볼까요?"
                body="잔액을 넣어두면 매달 순자산이 어떻게 움직이는지 보여드려요."
                action={<Btn onClick={() => setAddOpen(true)}>계좌 추가</Btn>}
              />
            </Card>
          ) : (
            GROUPS.map((g) => {
              const accounts = data.accounts.filter((a) => g.id.includes(a.kind));
              if (accounts.length === 0) return null;
              return (
                <Card key={g.label} className="p-5">
                  <SectionHead title={g.label} />
                  <ul className="divide-y divide-line/70">
                    {accounts.map((acc) => {
                      const snaps = data.snapshots
                        .filter((s) => s.accountId === acc.id && s.asOf <= today)
                        .sort((a, b) => (a.asOf < b.asOf ? 1 : -1));
                      const latest = snaps[0];
                      const stale = latest && latest.asOf < `${lastMonths(ym, 2)[0]}-01`;
                      return (
                        <li key={acc.id} className="flex items-center justify-between gap-2 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium">{acc.name}</p>
                            <p className="mt-0.5 text-[11px] text-sub">
                              {acc.institution && !acc.name.includes(acc.institution) ? `${acc.institution} · ` : ''}
                              {latest
                                ? stale
                                  ? `${latest.asOf.slice(5, 7)}월 이후 그대로`
                                  : `${latest.asOf.slice(5, 7)}/${latest.asOf.slice(8, 10)} 기준`
                                : '잔액 없음'}
                            </p>
                          </div>
                          <p className={`num text-[13px] font-semibold ${acc.isLiability ? 'text-sub' : ''}`}>
                            {latest ? formatWon(latest.balance) : '—'}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              );
            })
          )}

          {data.accounts.length > 0 && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-card border border-dashed border-line py-3.5 text-[12.5px] text-sub hover:text-ink"
            >
              <Plus size={15} /> 계좌 추가
            </button>
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <Card className="p-5">
            <SectionHead title="이번 달 저축률" hint="투자 납입은 소비가 아니에요" />
            <p className="num text-[28px] font-bold">{savingsRate(data, ym)}%</p>
            <p className="num mt-1 text-[11.5px] text-sub">
              수입 {formatWon(monthIncome(data, ym))} − 소비 {formatWon(monthConsumption(data, ym))}
            </p>
            <p className="mt-4 rounded-2xl bg-bg px-3 py-2.5 text-[11.5px] leading-relaxed text-sub">
              지난 12개월 순자산은 스냅샷만으로 그려요. 거래 합계로 잔액을 추정하지 않아요.
            </p>
          </Card>

          {now.missing.length > 0 && (
            <Card className="p-5">
              <SectionHead title="잔액이 없는 계좌" hint={`${now.missing.length}개`} />
              <div className="flex flex-wrap gap-1.5">
                {now.missing.map((name) => (
                  <span key={name} className="rounded-full bg-bg px-2.5 py-1.5 text-[11.5px] text-sub">
                    {name}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-sub">모르는 것을 아는 척하지 않아요. 잔액을 넣으면 순자산에 들어가요.</p>
            </Card>
          )}

          <Card className="hidden p-5 lg:block">
            <SectionHead title="최근 6개월 순자산" hint="스냅샷 기준" />
            <ul className="divide-y divide-line/70">
              {lastMonths(ym, 7)
                .slice(1)
                .reverse()
                .map((m) => {
                  const end = `${m}-${String(new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate()).padStart(2, '0')}`;
                  const value = netWorthAt(data, end > today ? today : end).net;
                  return (
                    <li key={m} className="flex items-center justify-between py-2 text-[12.5px]">
                      <span className="text-sub">
                        {Number(m.slice(5, 7))}월
                      </span>
                      <span className="num">{formatWon(value)}</span>
                    </li>
                  );
                })}
            </ul>
          </Card>

          <Card className="p-5">
            <SectionHead title="월말 잔액 입력" hint="3개만 고쳐도 끝나요" />
            <p className="text-[12px] leading-relaxed text-sub">
              마지막으로 넣은 금액을 그대로 채워뒀어요. 달라진 계좌만 고치면 돼요.
            </p>
            <Btn className="mt-3 w-full" onClick={() => setSnapshotOpen(true)}>
              이번 달 잔액 입력
            </Btn>
          </Card>
        </div>
      </div>

      <SnapshotSheet open={snapshotOpen} onClose={() => setSnapshotOpen(false)} onSaved={() => show('잔액을 저장했어요')} />
      <AddAccountSheet open={addOpen} onClose={() => setAddOpen(false)} onDone={() => show('계좌를 추가했어요')} />
    </div>
  );
}

function SnapshotSheet({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const data = useLedger();
  const setSnapshot = useLedger((s) => s.setSnapshot);
  const today = todayKST();
  const [values, setValues] = useState<Record<string, string>>({});

  if (open && Object.keys(values).length === 0 && data.accounts.length > 0) {
    const init: Record<string, string> = {};
    for (const acc of data.accounts) {
      const latest = data.snapshots
        .filter((s) => s.accountId === acc.id)
        .sort((a, b) => (a.asOf < b.asOf ? 1 : -1))[0];
      init[acc.id] = latest ? String(latest.balance) : '';
    }
    setValues(init);
  }

  const save = () => {
    for (const acc of data.accounts) {
      const raw = values[acc.id];
      if (raw === undefined || raw === '') continue;
      const num = Number(raw.replace(/[^0-9]/g, ''));
      if (Number.isNaN(num)) continue;
      setSnapshot(acc.id, today, num);
    }
    onSaved();
    onClose();
    setValues({});
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="이번 달 잔액"
      subtitle={`${today.slice(0, 7).replace('-', '.')} 스냅샷으로 저장해요`}
      footer={
        <Btn size="lg" className="w-full" onClick={save} disabled={data.accounts.length === 0}>
          저장하기
        </Btn>
      }
    >
      <div className="space-y-2.5 pb-2">
        {data.accounts.length === 0 && <p className="text-[12.5px] text-sub">먼저 계좌를 추가해주세요.</p>}
        {data.accounts.map((acc) => (
          <div key={acc.id} className="flex items-center justify-between gap-3 rounded-2xl bg-bg px-3.5 py-3">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium">{acc.name}</p>
              <p className="text-[11px] text-sub">{acc.isLiability ? '부채' : '자산'}</p>
            </div>
            <div className="flex items-center gap-1">
              <input
                value={values[acc.id] ? Number(values[acc.id].replace(/[^0-9]/g, '') || 0).toLocaleString('ko-KR') : ''}
                inputMode="numeric"
                placeholder="0"
                onChange={(e) => setValues((v) => ({ ...v, [acc.id]: e.target.value.replace(/[^0-9]/g, '') }))}
                className="num w-[110px] bg-transparent text-right text-[14px] font-semibold placeholder:text-sub/50"
                aria-label={`${acc.name} 잔액`}
              />
              <span className="text-[11.5px] text-sub">원</span>
            </div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

function AddAccountSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const addAccount = useLedger((s) => s.addAccount);
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [kind, setKind] = useState<Account['kind']>('checking');
  const [liability, setLiability] = useState(false);

  const KINDS: { id: Account['kind']; label: string }[] = [
    { id: 'checking', label: '입출금' },
    { id: 'savings', label: '예적금' },
    { id: 'securities', label: '증권' },
    { id: 'pension', label: '연금' },
    { id: 'real_estate', label: '부동산' },
    { id: 'loan', label: '대출' },
    { id: 'card', label: '카드' },
    { id: 'cash', label: '현금' },
  ];

  return (
    <Sheet open={open} onClose={onClose} title="계좌 추가" subtitle="이름과 종류만 정하면 돼요">
      <div className="space-y-4 pb-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="예: 카카오뱅크 입출금"
          className="w-full rounded-2xl border border-line px-4 py-3 text-[14px] placeholder:text-sub/60"
        />
        <input
          value={institution}
          onChange={(e) => setInstitution(e.target.value)}
          placeholder="기관 (선택) 예: 카카오뱅크"
          className="w-full rounded-2xl border border-line px-4 py-3 text-[14px] placeholder:text-sub/60"
        />
        <div className="flex flex-wrap gap-1.5">
          {KINDS.map((k) => (
            <Chip
              key={k.id}
              active={kind === k.id}
              onClick={() => {
                setKind(k.id);
                setLiability(k.id === 'loan');
              }}
            >
              {k.label}
            </Chip>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setLiability((v) => !v)}
          className="flex w-full items-center justify-between rounded-2xl bg-bg px-4 py-3 text-[13px]"
        >
          <span>갚아야 하는 돈이에요</span>
          <span className={liability ? 'font-semibold text-lovely' : 'text-sub'}>{liability ? '부채' : '자산'}</span>
        </button>
        <Btn
          size="lg"
          className="w-full"
          disabled={!name.trim()}
          onClick={() => {
            addAccount({ name: name.trim(), institution: institution.trim() || undefined, kind, isLiability: liability, includeInNetworth: true });
            onDone();
            setName('');
            setInstitution('');
            onClose();
          }}
        >
          추가
        </Btn>
      </div>
    </Sheet>
  );
}
