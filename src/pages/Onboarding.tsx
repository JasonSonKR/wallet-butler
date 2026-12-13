import { useState } from 'react';
import { TEMPLATES } from '../lib/data';
import { formatNumber, koreanAmount } from '../lib/money';
import { useLedger } from '../store/useLedger';
import { Btn, Card } from '../components/ui';

const FIELDS = [
  { key: 'fixed' as const, label: '고정 생활비', hint: '월세·관리비·통신비처럼 매달 같은 돈' },
  { key: 'variable' as const, label: '변동 생활비', hint: '식비·카페·쇼핑처럼 달마다 달라지는 돈' },
  { key: 'event' as const, label: '이벤트·경조사', hint: '매달 조금씩 모아두는 돈' },
  { key: 'pot' as const, label: '돌발 충당금', hint: '예상 못 한 지출을 맞는 완충 예산' },
];

export function Onboarding() {
  const init = useLedger((s) => s.init);
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState('single');
  const [amounts, setAmounts] = useState({
    fixed: TEMPLATES[0].fixed,
    variable: TEMPLATES[0].variable,
    event: TEMPLATES[0].event,
    pot: TEMPLATES[0].pot,
  });

  const living = amounts.fixed + amounts.variable;

  const pickTemplate = (id: string) => {
    setTemplateId(id);
    const t = TEMPLATES.find((x) => x.id === id);
    if (t) setAmounts({ fixed: t.fixed, variable: t.variable, event: t.event, pot: t.pot });
  };

  return (
    <div className="min-h-screen bg-bg">
      <div className="mx-auto flex min-h-screen w-full max-w-[460px] flex-col px-6 pb-10 pt-[calc(2.5rem+env(safe-area-inset-top,0px))] md:max-w-[560px] md:py-16">
        <div className="mb-10 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-lovely text-[13px] font-bold text-white">
            ♥
          </div>
          <span className="text-[14px] font-semibold tracking-tight">Lovely Ledger</span>
        </div>

        {step === 0 && (
          <div className="flex flex-1 flex-col fade-in">
            <h1 className="text-[30px] font-bold leading-[1.28] tracking-tight">
              우리 둘만 보는
              <br />
              가계부예요.
            </h1>
            <p className="mt-4 text-[14px] leading-relaxed text-sub">
              폰에서 3초면 기록 끝.
              <br />
              나무라지 않고, 돌발비용에 이름을 붙여가요.
            </p>
            <div className="mt-10">
              <label htmlFor="name" className="mb-2 block text-[12px] font-medium text-sub">
                어떻게 불러드릴까요?
              </label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="이름"
                autoFocus
                className="w-full rounded-2xl border border-line bg-surface px-4 py-4 text-[17px] font-medium placeholder:text-sub/50"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && name.trim()) setStep(1);
                }}
              />
            </div>
            <div className="mt-auto pt-10">
              <Btn size="lg" className="w-full" disabled={!name.trim()} onClick={() => setStep(1)}>
                다음
              </Btn>
              <p className="mt-3 text-center text-[11.5px] text-sub">이름은 이 기기에만 저장돼요.</p>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-1 flex-col fade-in">
            <h1 className="text-[26px] font-bold leading-[1.3] tracking-tight">
              먼저 예산을
              <br />
              정해볼까요?
            </h1>
            <p className="mt-3 text-[13.5px] leading-relaxed text-sub">
              처음엔 이 정도로 시작하고, 언제든 바꿀 수 있어요.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => pickTemplate(t.id)}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition ${
                    templateId === t.id ? 'border-lovely bg-lovely-50' : 'border-line bg-surface'
                  }`}
                >
                  <div>
                    <p className="text-[14px] font-semibold">{t.name}</p>
                    <p className="mt-0.5 text-[11.5px] text-sub">{t.desc}</p>
                  </div>
                  <span className="num text-[12.5px] text-sub">
                    생활비 {Math.round((t.fixed + t.variable) / 10000)}만
                  </span>
                </button>
              ))}
            </div>

            <Card className="mt-4 p-4">
              <div className="space-y-3">
                {FIELDS.map((f) => (
                  <div key={f.key} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium">{f.label}</p>
                      <p className="truncate text-[11px] text-sub">{f.hint}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <input
                        value={formatNumber(amounts[f.key])}
                        inputMode="numeric"
                        onChange={(e) => {
                          const v = Number(e.target.value.replace(/[^0-9]/g, '')) || 0;
                          setAmounts((a) => ({ ...a, [f.key]: v }));
                        }}
                        className="num w-[96px] rounded-xl bg-line/40 px-2 py-2 text-right text-[13.5px] font-semibold"
                        aria-label={f.label}
                      />
                      <span className="text-[11.5px] text-sub">원</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                <span className="text-[12px] text-sub">한 달 생활비</span>
                <span className="num text-[13.5px] font-semibold">{koreanAmount(living)}</span>
              </div>
            </Card>

            <div className="mt-auto flex gap-2 pt-8">
              <Btn variant="ghost" size="lg" onClick={() => setStep(0)}>
                이전
              </Btn>
              <Btn size="lg" className="flex-1" onClick={() => setStep(2)}>
                이걸로 시작할게요
              </Btn>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-1 flex-col fade-in">
            <h1 className="text-[28px] font-bold leading-[1.3] tracking-tight">
              좋아요, {name.trim()} 님.
              <br />
              이제 3초만 써요.
            </h1>
            <p className="mt-4 text-[14px] leading-relaxed text-sub">
              아래 ＋ 를 누르면 금액 넣고 저장하면 끝이에요.
              <br />
              이번 달 돌발비용은 [돌발] 탭에서 이름을 붙여요.
            </p>
            <Card className="mt-8 p-5">
              <p className="text-[12px] text-sub">이번 달 시작값</p>
              <div className="mt-3 space-y-2 text-[13.5px]">
                <div className="flex justify-between">
                  <span className="text-sub">고정 생활비</span>
                  <span className="num font-semibold">{koreanAmount(amounts.fixed)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sub">변동 생활비</span>
                  <span className="num font-semibold">{koreanAmount(amounts.variable)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sub">이벤트·경조사 적립</span>
                  <span className="num font-semibold">{koreanAmount(amounts.event)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sub">돌발 충당금</span>
                  <span className="num font-semibold">{koreanAmount(amounts.pot)}</span>
                </div>
              </div>
            </Card>
            <div className="mt-auto pt-10">
              <Btn size="lg" className="w-full" onClick={() => init(name, templateId, amounts)}>
                홈으로
              </Btn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
