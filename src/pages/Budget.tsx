import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { addMonths, currentYm, daysInMonth, monthTitle, todayKST } from '../lib/date';
import { approxWon, formatWon } from '../lib/money';
import {
  dailyAllowance,
  envelopeSpent,
  envelopesOfKind,
  kindOf,
  eventState,
  livingLeft,
  livingPlan,
  livingSpent,
  paceDelta,
  planFor,
  potState,
  erosion,
  usageRate,
} from '../lib/calc';
import type { Envelope, EnvelopeKind } from '../lib/data';
import { useLedger } from '../store/useLedger';
import { useToast } from '../components/Toast';
import { Btn, Card, Chip, Progress, SectionHead, Segmented, Sheet } from '../components/ui';
import type { Tab } from '../components/AppShell';

export function Budget({ onTab }: { onTab: (t: Tab) => void }) {
  const data = useLedger();
  const ym = useLedger((s) => s.ym);
  const setYm = useLedger((s) => s.setYm);
  const show = useToast((s) => s.show);
  const [editing, setEditing] = useState<Envelope | null>(null);
  const [adding, setAdding] = useState(false);

  const today = todayKST();
  const plan = livingPlan(data, ym);
  const spent = livingSpent(data, ym);
  const left = livingLeft(data, ym);
  const rate = usageRate(data, ym);
  const pace = paceDelta(data, ym, today);
  const pot = potState(data, ym);
  const ev = eventState(data, ym);
  const eaten = erosion(data, ym);
  const isCurrent = ym === currentYm();

  const fixed = envelopesOfKind(data, ['fixed']);
  const variable = envelopesOfKind(data, ['variable']);
  const events = envelopesOfKind(data, ['event']);
  const invests = envelopesOfKind(data, ['invest']);
  const transferSum = data.txns
    .filter((t) => !t.deletedAt && t.kind === 'transfer' && t.occurredOn.startsWith(ym))
    .reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">예산</h1>
          <p className="mt-0.5 text-[12px] text-sub">계획과 실적을 따로 봐요</p>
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
        <div className="space-y-4 lg:col-span-7">
          <Card className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12.5px] font-medium text-sub">이번 달 남은 생활비</p>
                <p className="num mt-2 text-[32px] font-bold leading-none">{formatWon(left)}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  spent > plan ? 'bg-lovely-100 text-lovely' : 'bg-sage-100 text-sage'
                }`}
              >
                {spent > plan ? `계획보다 ${approxWon(spent - plan)} 더` : '계획 안'}
              </span>
            </div>
            <div className="mt-4">
              <Progress value={rate} tone={rate >= 100 ? 'impulse' : rate >= 80 ? 'event' : 'sage'} />
              <div className="mt-2 flex justify-between text-[11.5px] text-sub">
                <span className="num">
                  {formatWon(spent)} / {formatWon(plan)}
                </span>
                <span className="num">{Math.round(rate)}%</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[12px]">
              <div>
                <p className="text-sub">오늘 쓸 수 있는 돈</p>
                <p className="num mt-0.5 text-[14px] font-semibold">{formatWon(dailyAllowance(data, ym, today))}</p>
              </div>
              <div className="text-right">
                <p className="text-sub">이 속도면 월말</p>
                <p className={`num mt-0.5 text-[14px] font-semibold ${pace < 0 ? 'text-impulse' : ''}`}>
                  {pace < 0 ? `−${approxWon(Math.abs(pace))}` : approxWon(pace)}
                </p>
              </div>
            </div>
            {!isCurrent && (
              <p className="mt-4 rounded-2xl bg-bg px-3 py-2 text-[11.5px] text-sub">
                지난 달 예산이에요. 바꾸면 이 달 기록에만 적용돼요.
              </p>
            )}
          </Card>

          <EnvelopeGroup
            title="고정 생활비"
            hint="매달 같은 돈"
            envs={fixed}
            ym={ym}
            onEdit={setEditing}
            tone="fixed"
          />
          <EnvelopeGroup
            title="변동 생활비"
            hint="달마다 달라지는 돈"
            envs={variable}
            ym={ym}
            onEdit={setEditing}
            tone="variable"
          />

          <WeeklyCard ym={ym} />
        </div>

        <div className="space-y-4 lg:col-span-5">
          <Card className="p-5">
            <SectionHead
              title="이벤트·경조사"
              hint={`${ym.slice(0, 4)}년 누적`}
              action={<span className="num text-[12px] text-sub">잔액 {approxWon(ev.balance)}</span>}
            />
            <div className="space-y-3">
              {events.length === 0 && <p className="text-[12.5px] text-sub">이벤트 봉투가 없어요.</p>}
              {events.map((env) => {
                const planned = planFor(data, env.id, ym);
                const s = envelopeSpent(data, env.id, ym);
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => setEditing(env)}
                    className="w-full rounded-2xl bg-bg/70 p-3 text-left"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-medium">{env.name}</span>
                      <span className="num text-[12.5px] text-sub">{formatWon(planned)} 적립</span>
                    </div>
                    <p className="mt-1 text-[11.5px] text-sub">
                      올해 모은 돈 {approxWon(ev.planYTD)} · 쓴 돈 {approxWon(ev.spentYTD)}
                    </p>
                    <div className="mt-2">
                      <Progress value={planned > 0 ? (s / planned) * 100 : 0} tone="event" height={6} />
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <SectionHead title="돌발 충당금" hint="예상 못 한 지출을 맞는 돈" />
            <dl className="space-y-2 text-[12.5px]">
              <div className="flex justify-between">
                <dt className="text-sub">이번 달 적립</dt>
                <dd className="num">{formatWon(pot.deposit)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sub">이번 달 돌발</dt>
                <dd className="num">−{formatWon(pot.spent)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2">
                <dt className="text-sub">남은 충당금</dt>
                <dd className={`num font-semibold ${pot.balance < 0 ? 'text-impulse' : ''}`}>
                  {pot.balance < 0 ? `−${formatWon(Math.abs(pot.balance))}` : formatWon(pot.balance)}
                </dd>
              </div>
            </dl>
            {eaten > 0 ? (
              <div className="mt-3 rounded-2xl bg-lovely-50 px-3 py-3">
                <p className="text-[12px] leading-relaxed text-ink">
                  충당금보다 {approxWon(eaten)} 더 썼어요.
                  <br />
                  생활비에서 끌어왔어요.
                </p>
                <button
                  type="button"
                  onClick={() => onTab('impulse')}
                  className="mt-2 text-[12px] font-semibold text-lovely"
                >
                  충당금 올리기 제안 보기 →
                </button>
              </div>
            ) : (
              <p className="mt-3 rounded-2xl bg-bg px-3 py-2.5 text-[11.5px] leading-relaxed text-sub">
                충당금 안에서 돌발을 맞고 있어요. 이번 달은 끌어온 돈이 없어요.
              </p>
            )}
          </Card>

          <Card className="p-5">
            <SectionHead title="투자·저축" hint="소비로 잡지 않아요" />
            {invests.map((env) => (
              <button
                key={env.id}
                type="button"
                onClick={() => setEditing(env)}
                className="mb-2 flex w-full items-center justify-between rounded-2xl bg-bg/70 px-3 py-2.5 text-left"
              >
                <span className="text-[13px]">{env.name}</span>
                <span className="num text-[12.5px] text-sub">계획 {formatWon(planFor(data, env.id, ym))}</span>
              </button>
            ))}
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="text-sub">이번 달 이체로 넣은 돈</span>
              <span className="num font-semibold">{formatWon(transferSum)}</span>
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-sub">
              이체는 지출이 아니에요. 저축률에 그대로 반영돼요.
            </p>
          </Card>

          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-card border border-dashed border-line py-3.5 text-[12.5px] text-sub hover:text-ink"
          >
            <Plus size={15} /> 예산 항목 추가
          </button>
        </div>
      </div>

      <EditPlan
        envelope={editing}
        ym={ym}
        onClose={() => setEditing(null)}
        onSaved={(name) => show(`${name} 계획을 바꿨어요`)}
      />
      <AddEnvelope open={adding} onClose={() => setAdding(false)} onDone={(name) => show(`${name}을 만들었어요`)} />
    </div>
  );
}

function EnvelopeGroup({
  title,
  hint,
  envs,
  ym,
  onEdit,
  tone,
}: {
  title: string;
  hint: string;
  envs: Envelope[];
  ym: string;
  onEdit: (e: Envelope) => void;
  tone: 'fixed' | 'variable';
}) {
  const data = useLedger();
  const planTotal = envs.reduce((s, e) => s + planFor(data, e.id, ym), 0);
  const spentTotal = envs.reduce((s, e) => s + envelopeSpent(data, e.id, ym), 0);

  return (
    <Card className="p-5">
      <SectionHead
        title={title}
        hint={hint}
        action={
          envs.length > 1 ? (
            <span className="num text-[12px] text-sub">
              쓴 {approxWon(spentTotal)} · 계획 {approxWon(planTotal)}
            </span>
          ) : undefined
        }
      />
      {envs.length === 1 ? (
        <SingleEnvelope env={envs[0]} ym={ym} tone={tone} onEdit={onEdit} />
      ) : (
        <ul className="space-y-1">
          {envs.map((env) => {
            const planned = planFor(data, env.id, ym);
            const spent = envelopeSpent(data, env.id, ym);
            const remain = planned - spent;
            const over = remain < 0;
            return (
              <li key={env.id}>
                <button
                  type="button"
                  onClick={() => onEdit(env)}
                  className="w-full rounded-2xl px-1 py-2.5 text-left transition hover:bg-bg/60"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="flex items-center gap-2 text-[13px] font-medium">
                      {env.name}
                      {env.source === 'promoted' && (
                        <span className="rounded-full bg-lavender-100 px-1.5 py-0.5 text-[9.5px] font-medium text-lavender">
                          데려옴
                        </span>
                      )}
                    </span>
                    <span className="num text-[12.5px]">
                      <span className={over ? 'font-semibold text-impulse' : 'font-semibold'}>
                        {over ? `−${formatWon(Math.abs(remain))}` : formatWon(remain)}
                      </span>
                      <span className="ml-1 text-sub">남음</span>
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <Progress value={planned > 0 ? (spent / planned) * 100 : 0} tone={over ? 'impulse' : 'lovely'} height={6} />
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] text-sub">
                    <span className="num">계획 {formatWon(planned)}</span>
                    <span className="num">쓴 돈 {formatWon(spent)}</span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function SingleEnvelope({
  env,
  ym,
  tone,
  onEdit,
}: {
  env: Envelope;
  ym: string;
  tone: 'fixed' | 'variable';
  onEdit: (e: Envelope) => void;
}) {
  const data = useLedger();
  const planned = planFor(data, env.id, ym);
  const spent = envelopeSpent(data, env.id, ym);
  const remain = planned - spent;
  const over = remain < 0;

  return (
    <button type="button" onClick={() => onEdit(env)} className="w-full rounded-2xl px-1 text-left">
      <div className="flex items-end justify-between">
        <div>
          <p className="num text-[19px] font-bold leading-tight">
            {formatWon(Math.abs(remain))}
            <span className={`ml-1 text-[11px] font-medium ${over ? 'text-impulse' : 'text-sub'}`}>
              {over ? '더 썼어요' : '남았어요'}
            </span>
          </p>
          <p className="num mt-0.5 text-[11px] text-sub">계획 {formatWon(planned)}</p>
        </div>
        <p className="num text-[11.5px] text-sub">쓴 돈 {formatWon(spent)}</p>
      </div>
      <div className="mt-2.5">
        <Progress
          value={planned > 0 ? (spent / planned) * 100 : 0}
          tone={tone === 'fixed' ? 'sage' : over ? 'impulse' : 'lovely'}
          height={7}
        />
      </div>
    </button>
  );
}

function WeeklyCard({ ym }: { ym: string }) {
  const data = useLedger();
  const today = todayKST();
  const plan = envelopesOfKind(data, ['variable']).reduce((s, e) => s + planFor(data, e.id, ym), 0);
  const total = daysInMonth(ym);
  const starts = [1, 8, 15, 22, 29].filter((d) => d <= total);
  const rows = starts.map((start, i) => {
    const end = i === starts.length - 1 ? total : start + 6;
    const days = end - start + 1;
    const spent = data.txns
      .filter(
        (t) =>
          !t.deletedAt &&
          t.kind === 'expense' &&
          t.occurredOn >= `${ym}-${String(start).padStart(2, '0')}` &&
          t.occurredOn <= `${ym}-${String(end).padStart(2, '0')}` &&
          kindOf(data, t.envelopeId) === 'variable',
      )
      .reduce((s, t) => s + t.amount, 0);
    const weekPlan = Math.round((plan * days) / total);
    const now = Number(today.slice(8, 10));
    return { start, end, spent, weekPlan, isNow: ym === currentYm() && now >= start && now <= end };
  });

  return (
    <Card className="p-5">
      <SectionHead title="주차별" hint="변동 생활비 기준" />
      <ul className="space-y-2.5">
        {rows.map((r) => (
          <li key={r.start}>
            <div className="flex items-baseline justify-between text-[11.5px]">
              <span className={r.isNow ? 'font-semibold text-ink' : 'text-sub'}>
                {r.start}~{r.end}일{r.isNow ? ' · 이번 주' : ''}
              </span>
              <span className="num text-sub">
                <span className={r.spent > r.weekPlan ? 'text-impulse' : 'text-ink'}>{formatWon(r.spent)}</span> /{' '}
                {formatWon(r.weekPlan)}
              </span>
            </div>
            <div className="mt-1">
              <Progress
                value={r.weekPlan > 0 ? (r.spent / r.weekPlan) * 100 : 0}
                tone={r.spent > r.weekPlan ? 'impulse' : 'sage'}
                height={5}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function EditPlan({
  envelope,
  ym,
  onClose,
  onSaved,
}: {
  envelope: Envelope | null;
  ym: string;
  onClose: () => void;
  onSaved: (name: string) => void;
}) {
  const data = useLedger();
  const setEnvelopePlan = useLedger((s) => s.setEnvelopePlan);
  const initial = envelope ? planFor(data, envelope.id, ym) : 0;
  const [value, setValue] = useState(String(initial));
  const [key, setKey] = useState('');
  // 봉투가 바뀌면 입력값 초기화
  if (envelope && key !== envelope.id + ym) {
    setKey(envelope.id + ym);
    setValue(String(initial));
  }

  if (!envelope) return null;
  const num = Number(value.replace(/[^0-9]/g, '')) || 0;
  const spent = envelopeSpent(data, envelope.id, ym);

  return (
    <Sheet
      open={!!envelope}
      onClose={onClose}
      title={envelope.name}
      subtitle={`${monthTitle(ym)} 계획 · 쓴 돈 ${formatWon(spent)}`}
      footer={
        <Btn
          size="lg"
          className="w-full"
          onClick={() => {
            setEnvelopePlan(envelope.id, ym, num);
            onSaved(envelope.name);
            onClose();
          }}
        >
          이 금액으로 할게요
        </Btn>
      }
    >
      <div className="pb-3">
        <div className="flex items-end justify-end gap-1">
          <input
            value={Number(value || 0).toLocaleString('ko-KR')}
            inputMode="numeric"
            onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ''))}
            className="num w-[180px] border-b border-line bg-transparent pb-1 text-right text-[30px] font-bold focus:border-ink/30"
            aria-label="계획 금액"
          />
          <span className="pb-1 text-[15px] font-semibold text-sub">원</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {[100000, 200000, 500000].map((d) => (
            <Chip key={d} onClick={() => setValue(String(num + d))}>
              +{Math.round(d / 10000)}만
            </Chip>
          ))}
          {[100000, 50000].map((d) => (
            <Chip key={`m${d}`} onClick={() => setValue(String(Math.max(0, num - d)))}>
              −{Math.round(d / 10000)}만
            </Chip>
          ))}
        </div>
        <p className="mt-4 rounded-2xl bg-bg px-3 py-2.5 text-[11.5px] leading-relaxed text-sub">
          {monthTitle(ym)}에만 적용돼요. 다른 달은 그 달 예산으로 따로 잡혀요.
        </p>
      </div>
    </Sheet>
  );
}

function AddEnvelope({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: (name: string) => void;
}) {
  const addEnvelope = useLedger((s) => s.addEnvelope);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<EnvelopeKind>('variable');
  const [amount, setAmount] = useState('100000');

  return (
    <Sheet open={open} onClose={onClose} title="예산 항목 추가" subtitle="이름과 금액만 정하면 돼요">
      <div className="space-y-4 pb-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="예: 리아 학원비"
          className="w-full rounded-2xl border border-line px-4 py-3 text-[14px] placeholder:text-sub/60"
        />
        <Segmented<EnvelopeKind>
          value={kind}
          onChange={setKind}
          options={[
            { value: 'fixed', label: '고정' },
            { value: 'variable', label: '변동' },
            { value: 'event', label: '이벤트' },
            { value: 'impulse_pot', label: '충당금' },
            { value: 'invest', label: '투자' },
          ]}
        />
        <div className="flex items-center justify-between rounded-2xl bg-bg px-4 py-3">
          <span className="text-[13px] text-sub">한 달 계획</span>
          <div className="flex items-center gap-1">
            <input
              value={Number(amount || 0).toLocaleString('ko-KR')}
              inputMode="numeric"
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
              className="num w-[120px] bg-transparent text-right text-[16px] font-semibold"
            />
            <span className="text-[12px] text-sub">원</span>
          </div>
        </div>
        <Btn
          size="lg"
          className="w-full"
          disabled={!name.trim()}
          onClick={() => {
            addEnvelope(name, kind, Number(amount) || 0);
            onDone(name.trim());
            setName('');
            onClose();
          }}
        >
          만들기
        </Btn>
      </div>
    </Sheet>
  );
}
