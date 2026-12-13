import { useMemo } from 'react';
import { ArrowRight, Ghost } from 'lucide-react';
import { currentYm, dayTitle, hourKST, lastMonths, relativeDay, todayKST, weekDates, weekdayKo } from '../lib/date';
import { approxWon, formatSignedWon, formatWon, koreanAmount, percent } from '../lib/money';
import {
  dailyAllowance,
  impulseSpent,
  liveTxns,
  livingLeft,
  livingPlan,
  livingSpent,
  paceDelta,
  potState,
  erosion,
  untaggedImpulse,
  usageRate,
  envelopesOfKind,
  envelopeSpent,
  planFor,
  monthConsumption,
  monthIncome,
  savingsRate,
  netWorthAt,
} from '../lib/calc';
import { ENVELOPE_META } from '../lib/data';
import type { Txn } from '../lib/data';
import { useLedger } from '../store/useLedger';
import { getCategory } from '../lib/lookup';
import { Btn, Card, Empty, Progress, SectionHead, WeekBars } from '../components/ui';
import type { Tab } from '../components/AppShell';

function greeting(): string {
  const h = hourKST();
  if (h < 6) return '늦은 밤이에요';
  if (h < 11) return '좋은 아침이에요';
  if (h < 17) return '좋은 오후예요';
  if (h < 22) return '좋은 저녁이에요';
  return '늦은 밤이에요';
}

export function Home({
  onTab,
  onSettings,
  onOpenTxn,
  onQuickAdd,
}: {
  onTab: (t: Tab) => void;
  onSettings: () => void;
  onOpenTxn: (t: Txn) => void;
  onQuickAdd: () => void;
}) {
  const data = useLedger();
  const today = todayKST();
  const ym = currentYm();

  const plan = livingPlan(data, ym);
  const spent = livingSpent(data, ym);
  const left = livingLeft(data, ym);
  const rate = usageRate(data, ym);
  const pot = potState(data, ym);
  const eaten = erosion(data, ym);
  const impulse = impulseSpent(data, ym);
  const untagged = untaggedImpulse(data, ym);
  const pace = paceDelta(data, ym, today);

  const week = useMemo(() => {
    const dates = weekDates(today);
    const sums = dates.map((d) =>
      liveTxns(data.txns)
        .filter((t) => t.kind === 'expense' && t.occurredOn === d)
        .reduce((s, t) => s + t.amount, 0),
    );
    return { dates, sums, total: sums.reduce((s, v) => s + v, 0) };
  }, [data.txns, today]);

  const recent = useMemo(
    () =>
      liveTxns(data.txns)
        .filter((t) => t.kind !== 'transfer')
        .sort((a, b) => (a.occurredOn < b.occurredOn ? 1 : -1))
        .slice(0, 3),
    [data.txns],
  );

  const prevImpulse = impulseSpent(data, lastMonths(ym, 2)[0]);

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between px-1 pt-1">
        <div>
          <p className="text-[12.5px] text-sub">{dayTitle(today)}</p>
          <h1 className="mt-1 text-[22px] font-bold tracking-tight">
            {greeting()}, {data.memberName} 님
          </h1>
        </div>
        <button
          type="button"
          onClick={onSettings}
          aria-label="설정"
          className="mt-1 flex h-10 w-10 items-center justify-center rounded-full bg-surface text-[13px] font-semibold text-lovely shadow-soft"
        >
          {data.memberName.slice(0, 1) || '나'}
        </button>
      </header>

      {plan <= 0 ? (
        <Card className="p-2">
          <Empty
            title="아직 이번 달 계획이 없어요"
            body="예산부터 정하면 오늘 얼마 쓸 수 있는지 알려드릴게요."
            action={<Btn onClick={() => onTab('budget')}>예산 정하기</Btn>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <Card className="p-6">
              <div className="flex items-start justify-between">
                <p className="text-[12.5px] font-medium text-sub">이번 달 남은 생활비</p>
                <span className="rounded-full bg-sage-100 px-2.5 py-1 text-[11px] font-medium text-sage">
                  {ym.slice(5, 7)}월
                </span>
              </div>
              <p className="num mt-2 text-[38px] font-bold leading-none tracking-tight">{formatWon(left)}</p>
              <p className="mt-2 text-[12px] text-sub">{koreanAmount(left)}</p>

              <div className="mt-5">
                <Progress value={rate} tone={rate >= 100 ? 'impulse' : rate >= 80 ? 'event' : 'sage'} label="생활비 사용률" />
                <div className="mt-2 flex items-center justify-between text-[11.5px] text-sub">
                  <span className="num">
                    지출 {formatWon(spent)} · 예산 {formatWon(plan)}
                  </span>
                  <span className="num">{Math.round(rate)}%</span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                <div>
                  <p className="text-[12.5px] text-sub">오늘 쓸 수 있는 돈</p>
                  <p className="num mt-0.5 text-[17px] font-semibold">{formatWon(dailyAllowance(data, ym, today))}</p>
                </div>
                <p
                  className={`max-w-[190px] text-right text-[12px] leading-relaxed ${
                    pace < 0 ? 'text-impulse' : 'text-sub'
                  }`}
                >
                  {spent === 0
                    ? '이번 달은 아직 시작 전이에요'
                    : pace < 0
                      ? `이 속도면 월말에 ${approxWon(Math.abs(pace))} 넘어요`
                      : `이 속도면 월말에 ${approxWon(pace)} 남아요`}
                </p>
              </div>
            </Card>

            <Card className="p-5">
              <SectionHead
                title="이번 주"
                hint={`${week.sums.some((v) => v > 0) ? approxWon(week.total) : '아직 조용해요'}`}
              />
              <WeekBars
                values={week.sums}
                labels={week.dates.map((d) => weekdayKo(d))}
                highlightIndex={week.dates.indexOf(today)}
              />
            </Card>

            <Card className="hidden p-5 lg:block">
              <SectionHead
                title="이번 달 예산"
                hint="봉투별 진행"
                action={
                  <button type="button" onClick={() => onTab('budget')} className="text-[12px] text-sub hover:text-ink">
                    예산 →
                  </button>
                }
              />
              <ul className="space-y-3">
                {envelopesOfKind(data, ['fixed', 'variable', 'event', 'impulse_pot', 'invest']).map((env) => {
                  const planned = planFor(data, env.id, ym);
                  const used = envelopeSpent(data, env.id, ym);
                  const pct = planned > 0 ? Math.min(100, (used / planned) * 100) : 0;
                  return (
                    <li key={env.id}>
                      <div className="flex items-baseline justify-between text-[12.5px]">
                        <span className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full" style={{ background: ENVELOPE_META[env.kind].color }} />
                          {env.name}
                        </span>
                        <span className="num text-sub">
                          {formatWon(used)} / {formatWon(planned)}
                        </span>
                      </div>
                      <div className="mt-1.5">
                        <Progress value={pct} tone={env.kind === 'fixed' ? 'sage' : env.kind === 'event' ? 'event' : 'lovely'} height={5} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Ghost size={18} className="text-impulse" strokeWidth={2} />
                  <p className="text-[12.5px] font-medium text-sub">이번 달 돌발</p>
                </div>
                <span className="num text-[11.5px] text-sub">
                  {untagged.length > 0 ? `${untagged.length}건 이름 없음` : impulse > 0 ? '다 이름 붙였어요' : '아직 없어요'}
                </span>
              </div>
              <p className="num mt-2 text-[26px] font-bold leading-none">{formatWon(impulse)}</p>
              <p className="mt-2 text-[12px] text-sub">
                지난달 {approxWon(prevImpulse)} · 충당금 {approxWon(pot.deposit)} 적립
              </p>
              <div className="mt-4 space-y-1.5 text-[12px]">
                <div className="flex justify-between">
                  <span className="text-sub">충당금에서 쓴 돈</span>
                  <span className="num">{formatWon(pot.spent)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sub">충당금 남은 돈</span>
                  <span className={`num ${pot.balance < 0 ? 'text-impulse' : ''}`}>
                    {pot.balance < 0 ? `−${formatWon(Math.abs(pot.balance))}` : formatWon(pot.balance)}
                  </span>
                </div>
                {eaten > 0 && (
                  <div className="flex justify-between rounded-xl bg-lovely-50 px-2.5 py-2">
                    <span className="text-ink">생활비에서 끌어온 돈</span>
                    <span className="num font-semibold text-lovely">{formatWon(eaten)}</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => onTab('impulse')}
                className="mt-4 flex w-full items-center justify-between rounded-2xl bg-ink px-4 py-3 text-[13px] font-semibold text-white"
              >
                {untagged.length > 0 ? `이름 붙일 ${untagged.length}건 보기` : '돌발 관제실 열기'}
                <ArrowRight size={16} />
              </button>
            </Card>

            <Card className="p-5">
              <SectionHead
                title="최근"
                action={
                  <button type="button" onClick={() => onTab('ledger')} className="text-[12px] text-sub hover:text-ink">
                    장부 →
                  </button>
                }
              />
              {recent.length === 0 ? (
                <p className="py-6 text-center text-[12.5px] text-sub">오늘은 아직 조용해요.</p>
              ) : (
                <ul className="divide-y divide-line/70">
                  {recent.map((t) => {
                    const cat = getCategory(data, t.categoryId);
                    return (
                      <li key={t.id}>
                        <button
                          type="button"
                          onClick={() => onOpenTxn(t)}
                          className="flex w-full items-center gap-3 py-2.5 text-left"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-line/40 text-[15px]">
                            {cat?.emoji ?? (t.kind === 'income' ? '💜' : '🧾')}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-medium">
                              {t.merchant ?? cat?.name ?? '이름 없는 내역'}
                            </span>
                            <span className="block text-[11px] text-sub">
                              {relativeDay(t.occurredOn, today)} · {cat?.name ?? '기타'}
                            </span>
                          </span>
                          <span
                            className={`num text-[13.5px] font-semibold ${
                              t.kind === 'income' ? 'text-lavender' : ''
                            }`}
                          >
                            {formatSignedWon(t.kind === 'income' ? t.amount : -t.amount)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card className="hidden p-5 lg:block">
              <SectionHead title="이번 달 요약" hint={monthShortLabel(ym)} />
              <dl className="space-y-2.5 text-[12.5px]">
                <SummaryRow label="소비" value={formatWon(monthConsumption(data, ym))} />
                <SummaryRow label="수입" value={formatWon(monthIncome(data, ym))} />
                <SummaryRow label="저축률" value={`${savingsRate(data, ym)}%`} />
                <div className="border-t border-line pt-2.5">
                  <SummaryRow label="순자산" value={formatWon(netWorthAt(data, today).net)} />
                </div>
              </dl>
            </Card>

            <button
              type="button"
              onClick={onQuickAdd}
              className="hidden w-full items-center justify-center gap-2 rounded-card border border-dashed border-line bg-surface/60 py-4 text-[13px] font-medium text-sub hover:text-ink md:flex"
            >
              ＋ 3초 입력
            </button>
          </div>
        </div>
      )}

      {plan > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
          <MiniStat label="사용률" value={`${percent(spent, plan)}%`} hint={`남은 ${approxWon(left)}`} />
          <MiniStat label="돌발 지수" value={`${percent(impulse, spent || 1)}%`} hint={`돌발 ${approxWon(impulse)}`} />
        </div>
      )}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-sub">{label}</dt>
      <dd className="num font-medium">{value}</dd>
    </div>
  );
}

function monthShortLabel(ym: string): string {
  return `${ym.slice(0, 4)}년 ${Number(ym.slice(5, 7))}월`;
}

function MiniStat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-card bg-surface p-4 shadow-soft">
      <p className="text-[11.5px] text-sub">{label}</p>
      <p className="num mt-1 text-[20px] font-semibold">{value}</p>
      <p className="mt-0.5 text-[11px] text-sub">{hint}</p>
    </div>
  );
}
