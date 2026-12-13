import { useEffect } from 'react';
import { create } from 'zustand';

interface ToastItem {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastState {
  item: ToastItem | null;
  show: (message: string, opts?: { actionLabel?: string; onAction?: () => void }) => void;
  hide: () => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;

export const useToast = create<ToastState>((set) => ({
  item: null,
  show(message, opts) {
    const id = Date.now();
    set({ item: { id, message, actionLabel: opts?.actionLabel, onAction: opts?.onAction } });
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => set({ item: null }), 5200);
  },
  hide() {
    if (timer) clearTimeout(timer);
    set({ item: null });
  },
}));

export function ToastViewport() {
  const { item, hide } = useToast();
  useEffect(() => {
    if (!item) return;
    const t = setTimeout(() => hide(), 5200);
    return () => clearTimeout(t);
  }, [item, hide]);

  if (!item) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(92px+env(safe-area-inset-bottom,0px))] z-[60] flex justify-center px-4 md:bottom-8">
      <div className="toast-in pointer-events-auto flex items-center gap-3 rounded-full bg-ink/95 py-2.5 pl-5 pr-2.5 text-white shadow-lift backdrop-blur">
        <span className="text-[13px]">{item.message}</span>
        {item.actionLabel && item.onAction && (
          <button
            type="button"
            onClick={() => {
              item.onAction?.();
              hide();
            }}
            className="rounded-full bg-white/15 px-3 py-1 text-[12.5px] font-semibold text-white hover:bg-white/25"
          >
            {item.actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
