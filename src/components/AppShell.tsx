import { type ReactNode } from 'react';
import clsx from 'clsx';
import { Ghost, Home, Landmark, NotebookText, Plus, Settings, Wallet } from 'lucide-react';
import { useLedger } from '../store/useLedger';
import { monthTitle } from '../lib/date';

export type Tab = 'home' | 'ledger' | 'budget' | 'impulse' | 'assets';

const TABS: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: '홈', icon: Home },
  { id: 'ledger', label: '장부', icon: NotebookText },
  { id: 'budget', label: '예산', icon: Wallet },
  { id: 'impulse', label: '돌발', icon: Ghost },
  { id: 'assets', label: '자산', icon: Landmark },
];

export function AppShell({
  tab,
  onTab,
  onQuickAdd,
  onSettings,
  children,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
  onQuickAdd: () => void;
  onSettings: () => void;
  children: ReactNode;
}) {
  const name = useLedger((s) => s.memberName);
  const ym = useLedger((s) => s.ym);

  return (
    <div className="min-h-screen bg-bg">
      {/* 데스크탑: 왼쪽 고정 사이드바 — 모바일을 늘린 게 아니라 따로 설계한 넓은 화면 */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line/70 bg-bg/80 px-5 py-7 backdrop-blur md:flex">
        <div className="flex items-center gap-2.5 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-lovely text-[13px] font-bold text-white">
            ♥
          </div>
          <div>
            <p className="text-[14px] font-semibold leading-tight tracking-tight">Lovely Ledger</p>
            <p className="text-[11px] text-sub">{name} 님의 가계부</p>
          </div>
        </div>

        <nav className="mt-9 space-y-1" aria-label="주요 화면">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onTab(t.id)}
                aria-current={active ? 'page' : undefined}
                className={clsx(
                  'flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13.5px] transition',
                  active ? 'bg-surface font-semibold text-ink shadow-soft' : 'text-sub hover:bg-line/40 hover:text-ink',
                )}
              >
                <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                {t.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onQuickAdd}
          className="mt-6 flex items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-3 text-[13.5px] font-semibold text-white transition hover:bg-ink/90"
        >
          <Plus size={17} /> 빠른 입력
        </button>

        <div className="mt-6 rounded-2xl bg-surface/70 px-3.5 py-3">
          <p className="text-[11px] text-sub">보고 있는 달</p>
          <p className="num mt-0.5 text-[14px] font-semibold">{monthTitle(ym)}</p>
        </div>

        <button
          type="button"
          onClick={onSettings}
          className="mt-auto flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-[13px] text-sub transition hover:bg-line/40 hover:text-ink"
        >
          <Settings size={17} /> 설정
        </button>
      </aside>

      <div className="md:pl-[248px]">
        <main className="mx-auto w-full max-w-[1180px] px-5 pb-[calc(7rem+env(safe-area-inset-bottom,0px))] pt-[calc(1.5rem+env(safe-area-inset-top,0px))] md:px-10 md:pb-16 md:pt-8">{children}</main>
      </div>

      {/* 모바일: 5탭 + 가운데 FAB */}
      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-surface/95 backdrop-blur md:hidden"
        aria-label="주요 화면"
      >
        <div className="relative mx-auto grid h-[66px] max-w-[520px] grid-cols-6 items-center px-2">
          {TABS.slice(0, 2).map((t) => (
            <NavItem key={t.id} t={t} active={tab === t.id} onClick={() => onTab(t.id)} />
          ))}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onQuickAdd}
              aria-label="빠른 입력"
              className="-mt-7 flex h-[54px] w-[54px] items-center justify-center rounded-full bg-lovely text-white shadow-lift transition active:scale-95"
            >
              <Plus size={26} strokeWidth={2.4} />
            </button>
          </div>
          {TABS.slice(2).map((t) => (
            <NavItem key={t.id} t={t} active={tab === t.id} onClick={() => onTab(t.id)} />
          ))}
        </div>
      </nav>
    </div>
  );
}

function NavItem({ t, active, onClick }: { t: { id: Tab; label: string; icon: typeof Home }; active: boolean; onClick: () => void }) {
  const Icon = t.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={clsx('flex flex-col items-center justify-center gap-1 py-2', active ? 'text-ink' : 'text-sub')}
    >
      <Icon size={21} strokeWidth={active ? 2.3 : 1.7} />
      <span className={clsx('text-[10.5px]', active ? 'font-semibold' : '')}>{t.label}</span>
    </button>
  );
}
