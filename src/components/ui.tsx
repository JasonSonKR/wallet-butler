import { type ReactNode } from 'react';
import clsx from 'clsx';
import { X } from 'lucide-react';

export function Card({
  children,
  className,
  onClick,
  tone = 'surface',
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  tone?: 'surface' | 'soft' | 'ink';
}) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      onClick={onClick}
      className={clsx(
        'rounded-card shadow-soft text-left',
        tone === 'surface' && 'bg-surface',
        tone === 'soft' && 'bg-white/70 backdrop-blur',
        tone === 'ink' && 'bg-ink text-white',
        onClick && 'transition hover:shadow-lift active:scale-[0.995]',
        className,
      )}
    >
      {children}
    </Comp>
  );
}

export function SectionHead({
  title,
  hint,
  action,
  className,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx('mb-3 flex items-baseline justify-between px-1', className)}>
      <div className="flex items-baseline gap-2">
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {hint && <span className="text-[12px] text-sub">{hint}</span>}
      </div>
      {action}
    </div>
  );
}

export function Progress({
  value,
  tone = 'sage',
  height = 8,
  label,
}: {
  value: number;
  tone?: 'sage' | 'lovely' | 'event' | 'impulse' | 'lavender' | 'ink';
  height?: number;
  label?: string;
}) {
  const colors: Record<string, string> = {
    sage: 'bg-sage',
    lovely: 'bg-lovely',
    event: 'bg-event',
    impulse: 'bg-impulse',
    lavender: 'bg-lavender',
    ink: 'bg-ink',
  };
  return (
    <div
      className="w-full overflow-hidden rounded-full bg-line"
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(Math.min(100, Math.max(0, value)))}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={clsx('h-full rounded-full transition-[width] duration-300', colors[tone])}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Chip({
  children,
  active,
  onClick,
  tone = 'default',
  className,
}: {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  tone?: 'default' | 'impulse' | 'event' | 'lavender';
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={clsx(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] transition',
        active
          ? 'border-transparent bg-ink text-white'
          : 'border-line bg-surface text-sub hover:border-ink/20 hover:text-ink',
        active && tone === 'impulse' && 'bg-impulse text-white',
        active && tone === 'event' && 'bg-event text-white',
        active && tone === 'lavender' && 'bg-lavender text-white',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Btn({
  children,
  variant = 'primary',
  size = 'md',
  className,
  onClick,
  disabled,
  type = 'button',
  ariaLabel,
}: {
  children: ReactNode;
  variant?: 'primary' | 'soft' | 'ghost' | 'line' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  ariaLabel?: string;
}) {
  return (
    <button
      type={type}
      aria-label={ariaLabel}
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        'inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-40',
        size === 'sm' && 'px-3 py-1.5 text-[12.5px]',
        size === 'md' && 'px-4 py-2.5 text-[14px]',
        size === 'lg' && 'px-5 py-3.5 text-[15px]',
        variant === 'primary' && 'bg-lovely text-white hover:brightness-105 active:brightness-95',
        variant === 'soft' && 'bg-lovely-100 text-lovely hover:bg-lovely-100/80',
        variant === 'ghost' && 'text-sub hover:bg-line/60 hover:text-ink',
        variant === 'line' && 'border border-line bg-surface text-ink hover:border-ink/20',
        variant === 'danger' && 'bg-ink text-white hover:bg-ink/90',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: { value: T; label: string; tone?: string }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={clsx('flex rounded-full bg-line/70 p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={clsx(
            'flex-1 rounded-full py-2 text-[13px] font-medium transition',
            value === o.value ? 'bg-surface text-ink shadow-soft' : 'text-sub',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="닫기"
        className="absolute inset-0 bg-ink/30 fade-in"
        onClick={onClose}
      />
      <div className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-sheet bg-surface shadow-lift sheet-in sm:max-w-[520px] sm:rounded-sheet">
        {(title || subtitle) && (
          <div className="flex items-start justify-between px-6 pb-2 pt-5">
            <div>
              {title && <h3 className="text-[17px] font-semibold">{title}</h3>}
              {subtitle && <p className="mt-1 text-[12.5px] text-sub">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="-mr-2 rounded-full p-2 text-sub hover:bg-line/60"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-3 no-scrollbar">{children}</div>
        {footer && <div className="safe-bottom px-6 pb-5 pt-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Sparkline({
  values,
  tone = '#5D9C79',
  height = 64,
  className,
}: {
  values: number[];
  tone?: string;
  height?: number;
  className?: string;
}) {
  const width = 240;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const pad = (max - min) * 0.12 || Math.max(1, max * 0.02);
  const span = max - min + pad * 2 || 1;
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const pts = values.map((v, i) => {
    const x = i * step;
    const y = height - 10 - ((v - min + pad) / span) * (height - 20);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const area = `0,${height} ${pts.join(' ')} ${width},${height}`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={clsx('w-full', className)}
      style={{ height }}
      aria-hidden
    >
      <polygon points={area} fill={tone} opacity={0.08} />
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={tone}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function WeekBars({
  values,
  labels,
  highlightIndex,
}: {
  values: number[];
  labels: string[];
  highlightIndex?: number;
}) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex items-end gap-1.5">
      {values.map((v, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
          <div className="flex h-14 w-full items-end justify-center">
            <div
              className={clsx(
                'w-[22px] rounded-t-[6px] rounded-b-[3px] transition-all',
                i === highlightIndex ? 'bg-lovely' : v > 0 ? 'bg-lovely/30' : 'bg-line',
              )}
              style={{ height: `${v > 0 ? Math.max(10, (v / max) * 100) : 5}%` }}
            />
          </div>
          <span className={clsx('text-[10.5px]', i === highlightIndex ? 'text-ink' : 'text-sub')}>
            {labels[i]}
          </span>
        </div>
      ))}
    </div>
  );
}

export function Empty({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      {icon && <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-lovely-50 text-lovely">{icon}</div>}
      <p className="text-[14px] font-semibold text-ink">{title}</p>
      {body && <p className="mt-1.5 max-w-[260px] text-[12.5px] leading-relaxed text-sub">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
