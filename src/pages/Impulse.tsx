import { useMemo, useState } from 'react';
import { Ghost, Plus } from 'lucide-react';
import { addMonths, currentYm, todayKST } from '../lib/date';
import { approxWon, formatWon, koreanAmount } from '../lib/money';
import { envelopeById, envelopeSpent, impulseByTag, impulseSpent, impulseTxns, planFor, potState, promotionCompliance, untaggedImpulse } from '../lib/calc';
import { detectProposals, proposalImpact, type Proposal } from '../lib/patterns';
import type { Promotion, Txn } from '../lib/data';
import { useLedger } from '../store/useLedger';
import { useToast } from '../components/Toast';
import { Btn, Card, Chip, Empty, SectionHead, Sheet } from '../components/ui';
import { getTag } from '../lib/lookup';

const TAG_COLORS = ['#FB7185', '#FB923C', '#8E7CC3', '#5D9C79', '#F43F5E', '#2A2326'];
const TAG_COLOR_BY_ID: Record<string, string> = {
  tag_spree: '#FB7185',
  tag_gift: '#FB923C',
  tag_travel: '#8E7CC3',
  tag_urge: '#F43F5E',
  tag_etc: '#5D9C79',
};

function colorForTag(tagId: string | null, index: number): string {
  if (!tagId) return '#D9CFD2';
  return TAG_COLOR_BY_ID[tagId] ?? TAG_COLORS[index % TAG_COLORS.length];
}

export function Impulse({ onOpenTxn }: { onOpenTxn: (t: Txn) => void }) {
  const data = useLedger();
  const show = useToast((s) => s.show);
  const today = todayKST();
  const ym = currentYm();

  const [tagging, setTagging] = useState<Txn | null>(null);
  const [accepting, setAccepting] = useState<Proposal | null>(null);
  const [addingTag, setAddingTag] = useState(false);
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const proposals = useMemo(() => detectProposals(data, today), [data, today]);
  const total = impulseSpent(data, ym);
  const prev = impulseSpent(data, addMonths(ym, -1));
  const avg3 = Math.round(
    [-3, -2, -1].reduce((s, d) => s + impulseSpent(data, addMonths(ym, d)), 0) / 3,
  );
  const byTag = impulseByTag(data, ym);
  const inbox = untaggedImpulse(data, ym);
  const pot = potState(data, ym);
  const activePromotions = data.promotions.filter((p) => !p.revokedAt);
  const cases = activeTag
    ? impulseTxns(data, ym).filter((t) => t.tagId === activeTag)
    : impulseTxns(data, ym).sort((a, b) => (a.occurredOn < b.occurredOn ? 1 : -1));

  return (
    <div className="space-y-4">
      <header className="px-1">
        <h1 className="text-[22px] font-bold tracking-tight">돌발 관제실</h1>
        <p className="mt-0.5 text-[12px] text-sub">이름을 붙이면 다음 달 계획이 돼요</p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Card className="p-6">
            <p className="text-[12.5px] font-medium text-sub">이번 달 돌발</p>
            <p className="num mt-2 text-[34px] font-bold leading-none">{formatWon(total)}</p>
            <p className="mt-2 text-[12px] text-sub">
              지난달 {approxWon(prev)} · 3개월 평균 {approxWon(avg3)}
            </p>

            {byTag.length > 0 ? (
              <>
                <div className="mt-5 flex h-3 w-full overflow-hidden rounded-full bg-line/60">
                  {byTag.map((row, i) => {
                    const tag = getTag(data, row.tagId ?? undefined);
                    return (
                      <button
                        key={row.tagId ?? 'none'}
                        type="button"
                        onClick={() => setActiveTag(row.tagId)}
                        className="h-full transition-opacity hover:opacity-80"
                        style={{
                          width: `${(row.amount / Math.max(total, 1)) * 100}%`,
                          background: colorForTag(row.tagId, i),
                        }}
                        aria-label={`${tag?.name ?? '이름 없음'} 사례 보기`}
                      />
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px]">
                  {byTag.map((row, i) => {
                    const tag = getTag(data, row.tagId ?? undefined);
                    return (
                      <button
                        key={row.tagId ?? 'none'}
                        type="button"
                        onClick={() => setActiveTag(row.tagId)}
                        className={`flex items-center gap-1.5 ${activeTag === row.tagId ? 'text-ink' : 'text-sub'}`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: colorForTag(row.tagId, i) }}
                        />
                        {tag ? `${tag.emoji} ${tag.name}` : '이름 없음'}
                        <span className="num">{Math.round((row.amount / Math.max(total, 1)) * 100)}%</span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="mt-5 rounded-2xl bg-bg px-3 py-3 text-[12px] leading-relaxed text-sub">
                이번 달은 돌발이 없어요 👻 조용한 달이에요.
              </p>
            )}

            <div className="mt-5 flex items-center justify-between rounded-2xl bg-lovely-50 px-4 py-3">
              <div>
                <p className="text-[11.5px] text-sub">충당금 적립</p>
                <p className="num text-[13px] font-semibold">{formatWon(pot.deposit)}</p>
              </div>
              <div className="text-right">
                <p className="text-[11.5px] text-sub">남은 충당금</p>
                <p className={`num text-[13px] font-semibold ${pot.balance < 0 ? 'text-impulse' : ''}`}>
                  {pot.balance < 0 ? `−${formatWon(Math.abs(pot.balance))}` : formatWon(pot.balance)}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <SectionHead
              title="사례"
              hint={activeTag ? `${getTag(data, activeTag)?.emoji} ${getTag(data, activeTag)?.name}` : '이번 달 전체'}
              action={
                activeTag ? (
                  <button type="button" onClick={() => setActiveTag(null)} className="text-[12px] text-sub hover:text-ink">
                    전체 보기
                  </button>
                ) : undefined
              }
            />
            {cases.length === 0 ? (
              <p className="py-3 text-[12px] text-sub">이번 달에 이 이름으로 쓴 돈이 없어요.</p>
            ) : (
              <ul className="divide-y divide-line/70">
                {cases.slice(0, 8).map((t) => {
                  const tag = getTag(data, t.tagId);
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => onOpenTxn(t)}
                        className="flex w-full items-center justify-between gap-2 py-2 text-left"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[12.5px]">{t.merchant ?? '이름 없는 지출'}</span>
                          <span className="text-[11px] text-sub">
                            {t.occurredOn.slice(5).replace('-', '/')}
                            {tag ? ` · ${tag.emoji} ${tag.name}` : ' · 이름 전'}
                          </span>
                        </span>
                        <span className="num shrink-0 text-[12.5px]">{formatWon(t.amount)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <SectionHead
              title={`이름 붙일 돌발 ${inbox.length}건`}
              hint={inbox.length ? '탭 두 번이면 끝나요' : undefined}
            />
            {inbox.length === 0 ? (
              <div className="py-4">
                <Empty icon={<Ghost size={20} />} title="이번 달은 다 이름 붙였어요 🎉" body="다음 돌발이 오면 여기서 알려드릴게요." />
              </div>
            ) : (
              <ul className="divide-y divide-line/70">
                {inbox.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-2 py-2.5">
                    <button type="button" onClick={() => onOpenTxn(t)} className="min-w-0 flex-1 text-left">
                      <p className="truncate text-[13px] font-medium">{t.merchant ?? '이름 없는 지출'}</p>
                      <p className="num mt-0.5 text-[11.5px] text-sub">
                        {t.occurredOn.slice(5).replace('-', '/')} · {formatWon(t.amount)}
                      </p>
                    </button>
                    <Btn variant="soft" size="sm" onClick={() => setTagging(t)}>
                      태그 ＋
                    </Btn>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <Card className="p-5">
            <SectionHead title="패턴 후보" hint={proposals.length ? `${proposals.length}개` : undefined} />
            {proposals.length === 0 ? (
              <p className="rounded-2xl bg-bg px-3 py-3 text-[12px] leading-relaxed text-sub">
                사례가 3개쯤 쌓이면 패턴을 찾아드릴게요.
              </p>
            ) : (
              <div className="space-y-3">
                {proposals.map((p) => (
                  <ProposalCard
                    key={p.key}
                    proposal={p}
                    onAccept={() => setAccepting(p)}
                    onDismiss={() => {
                      useLedger.getState().dismissProposal(p.key, today);
                      show('6개월 동안은 다시 여쭤볼게요');
                    }}
                  />
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <SectionHead title="이미 데려온 돌발" hint={`${activePromotions.length}개`} />
            {activePromotions.length === 0 ? (
              <p className="text-[12px] text-sub">아직 예산으로 데려온 돌발이 없어요.</p>
            ) : (
              <ul className="divide-y divide-line/70">
                {activePromotions.map((promo) => (
                  <PromotionRow key={promo.id} promo={promo} />
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <SectionHead
              title="태그"
              action={
                <button
                  type="button"
                  onClick={() => setAddingTag(true)}
                  className="flex items-center gap-1 text-[12px] text-sub hover:text-ink"
                >
                  <Plus size={13} /> 추가
                </button>
              }
            />
            <div className="flex flex-wrap gap-1.5">
              {data.tags.map((t) => {
                const count = impulseTxns(data, ym).filter((x) => x.tagId === t.id).length;
                return (
                  <span key={t.id} className="inline-flex items-center gap-1 rounded-full bg-bg px-2.5 py-1.5 text-[11.5px]">
                    {t.emoji} {t.name}
                    {count > 0 && <span className="num text-sub">{count}</span>}
                  </span>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-sub">
              태그는 돌발에만 붙여요. 계획된 경조사에는 붙이지 않아요.
            </p>
          </Card>
        </div>
      </div>

      <TagPicker txn={tagging} onClose={() => setTagging(null)} />
      <AcceptSheet proposal={accepting} onClose={() => setAccepting(null)} />
      <AddTagSheet open={addingTag} onClose={() => setAddingTag(false)} />
    </div>
  );
}

function ProposalCard({
  proposal,
  onAccept,
  onDismiss,
}: {
  proposal: Proposal;
  onAccept: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold">
            {proposal.emoji} {proposal.label}
          </p>
          <p className="mt-0.5 text-[11.5px] text-sub">{proposal.windowLabel}</p>
        </div>
        <p className="num shrink-0 text-[13px] font-semibold">{koreanAmount(proposal.monthlyAmount)}</p>
      </div>

      {proposal.evidence.length > 0 && (
        <div className="mt-2.5 rounded-xl bg-bg px-3 py-2">
          <p className="text-[10px] font-medium text-sub">근거 {proposal.evidence.length}건</p>
          <ul className="mt-1 space-y-1">
            {proposal.evidence.map((e) => (
              <li key={e.id} className="flex items-center justify-between text-[11px] text-sub">
                <span className="truncate">
                  {e.date.slice(5).replace('-', '/')} · {e.merchant}
                </span>
                <span className="num shrink-0">{formatWon(e.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-2.5 text-[11.5px] leading-relaxed text-sub">{proposalImpact(proposal)}</p>

      <div className="mt-3 flex items-center gap-1.5">
        <Btn size="sm" onClick={onAccept}>
          {proposal.kind === 'pot_raise' ? '충당금 올리기' : '예산으로 데려오기'}
        </Btn>
        <Btn size="sm" variant="ghost" onClick={onAccept}>
          조정
        </Btn>
        <Btn size="sm" variant="ghost" onClick={onDismiss}>
          아니요
        </Btn>
      </div>
    </div>
  );
}

function PromotionRow({ promo }: { promo: Promotion }) {
  const data = useLedger();
  const revoke = useLedger((s) => s.revokePromotion);
  const show = useToast((s) => s.show);
  const env = envelopeById(data, promo.envelopeId);
  const tag = getTag(data, promo.tagId);
  const { kept, months } = promotionCompliance(data, promo, todayKST());
  const spent = envelopeSpent(data, promo.envelopeId, currentYm());

  return (
    <li className="py-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium">
            {promo.kind === 'pot_raise' ? '🫙 충당금 올림' : `${tag?.emoji ?? '🏷️'} ${tag?.name ?? env?.name ?? '돌발'}`}
          </p>
          <p className="num mt-0.5 text-[11px] text-sub">
            월 {formatWon(promo.monthlyAmount)} · {promo.effectiveFrom.slice(0, 7).replace('-', '.')}부터
            {months > 0 && ` · ${months}개월 중 ${kept}개월 지킴`}
          </p>
          {env && (
            <p className="num mt-0.5 text-[11px] text-sub">
              이번 달 {formatWon(spent)} / {formatWon(planFor(data, env.id, currentYm()))}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            revoke(promo.id);
            show('해제했어요. 지난 기록은 그대로 남아요');
          }}
          className="shrink-0 text-[11.5px] text-sub hover:text-ink"
        >
          해제
        </button>
      </div>
    </li>
  );
}

function TagPicker({ txn, onClose }: { txn: Txn | null; onClose: () => void }) {
  const data = useLedger();
  const tagTxn = useLedger((s) => s.tagTxn);
  const show = useToast((s) => s.show);

  return (
    <Sheet open={!!txn} onClose={onClose} title="이름 붙이기" subtitle={txn ? `${txn.merchant ?? '이름 없는 지출'} · ${formatWon(txn.amount)}` : undefined}>
      <div className="pb-3">
        <div className="flex flex-wrap gap-1.5">
          {data.tags.map((t) => (
            <Chip
              key={t.id}
              tone="impulse"
              active={txn?.tagId === t.id}
              onClick={() => {
                if (!txn) return;
                const prev = txn.tagId ?? null;
                tagTxn(txn.id, t.id);
                onClose();
                show(`'${t.name}' 이름을 붙였어요`, {
                  actionLabel: '실행취소',
                  onAction: () => tagTxn(txn.id, prev),
                });
              }}
              className="px-4 py-2.5 text-[13.5px]"
            >
              {t.emoji} {t.name}
            </Chip>
          ))}
        </div>
        <p className="mt-4 rounded-2xl bg-bg px-3 py-2.5 text-[11.5px] leading-relaxed text-sub">
          이름을 붙여도 예산은 바로 바뀌지 않아요. 같은 이름이 3건, 2개월 넘게 쌓이면 예산으로 데려올지 여쭤볼게요.
        </p>
      </div>
    </Sheet>
  );
}

function AcceptSheet({ proposal, onClose }: { proposal: Proposal | null; onClose: () => void }) {
  const accept = useLedger((s) => s.acceptProposal);
  const show = useToast((s) => s.show);
  const [amount, setAmount] = useState('');
  const [key, setKey] = useState('');

  if (proposal && key !== proposal.key) {
    setKey(proposal.key);
    setAmount(String(proposal.monthlyAmount));
  }
  if (!proposal) return null;
  const num = Number(amount.replace(/[^0-9]/g, '')) || 0;

  return (
    <Sheet
      open={!!proposal}
      onClose={onClose}
      title={proposal.kind === 'pot_raise' ? '충당금 올리기' : '예산으로 데려오기'}
      subtitle={`${proposal.emoji} ${proposal.label} · ${proposal.windowLabel}`}
      footer={
        <Btn
          size="lg"
          className="w-full"
          onClick={() => {
            accept({ ...proposal, monthlyAmount: num }, todayKST());
            onClose();
            show(
              proposal.kind === 'pot_raise'
                ? '충당금을 올렸어요'
                : `${proposal.label} 예산으로 데려왔어요`,
            );
          }}
        >
          데려올게요
        </Btn>
      }
    >
      <div className="space-y-4 pb-2">
        {proposal.evidence.length > 0 && (
          <div className="rounded-2xl bg-bg p-3">
            <p className="px-1 text-[11.5px] font-medium text-sub">근거 사례</p>
            <ul className="mt-1.5 divide-y divide-line/70">
              {proposal.evidence.map((e) => (
                <li key={e.id} className="flex items-center justify-between py-1.5 text-[12px]">
                  <span>
                    {e.date.slice(5).replace('-', '/')} · {e.merchant}
                  </span>
                  <span className="num">{formatWon(e.amount)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-end justify-between">
          <span className="text-[13px] text-sub">한 달 예산</span>
          <div className="flex items-center gap-1">
            <input
              value={Number(amount || 0).toLocaleString('ko-KR')}
              inputMode="numeric"
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
              className="num w-[150px] border-b border-line bg-transparent pb-0.5 text-right text-[22px] font-bold focus:border-ink/30"
              aria-label="월 예산"
            />
            <span className="text-[13px] text-sub">원</span>
          </div>
        </div>

        <p className="rounded-2xl bg-lovely-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-ink">
          {proposalImpact({ ...proposal, monthlyAmount: num })}
        </p>
        <p className="text-[11px] leading-relaxed text-sub">
          지난 기록은 그대로 둬요. 이번 달부터 새 봉투로 따로 잡히고, 같은 이름의 지출은 자동으로 여기 들어가요.
        </p>
      </div>
    </Sheet>
  );
}

function AddTagSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const addTag = useLedger((s) => s.addTag);
  const show = useToast((s) => s.show);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🏷️');

  const EMOJIS = ['🏷️', '🎁', '🐶', '🍺', '🎮', '🧸', '🚗', '💐'];

  return (
    <Sheet open={open} onClose={onClose} title="태그 추가" subtitle="자주 나오는 돌발에 쓸 이름">
      <div className="space-y-4 pb-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="예: 강아지 병원"
          className="w-full rounded-2xl border border-line px-4 py-3 text-[14px] placeholder:text-sub/60"
        />
        <div className="flex flex-wrap gap-1.5">
          {EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => setEmoji(e)}
              className={`flex h-11 w-11 items-center justify-center rounded-full text-[18px] ${
                emoji === e ? 'bg-lovely-100' : 'bg-bg'
              }`}
            >
              {e}
            </button>
          ))}
        </div>
        <Btn
          size="lg"
          className="w-full"
          disabled={!name.trim()}
          onClick={() => {
            addTag(name, emoji);
            show('태그를 만들었어요');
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
