import type { ReactNode } from 'react';
import { STATUS_LABEL, STATUS_TONE, type ClipStatus } from './model';

export function Symbol({ size = 28, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size * 108 / 120} viewBox="0 0 120 108" aria-hidden="true" fill={color}>
      <rect x="0" y="20" width="96" height="24" rx="12" />
      <rect x="24" y="64" width="96" height="24" rx="12" />
      <rect x="68" y="0" width="22" height="108" rx="11" />
    </svg>
  );
}

export function AppIcon({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" aria-hidden="true">
      <rect width="160" height="160" rx="40" fill="#101820" />
      <g transform="translate(26 31)" fill="#C6F34A">
        <rect x="0" y="20" width="96" height="24" rx="12" />
        <rect x="12" y="64" width="96" height="24" rx="12" />
        <rect x="58" y="0" width="22" height="98" rx="11" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo" aria-label="PaceTake">
      <AppIcon size={36} />
      <span className="word">PaceTake</span>
    </span>
  );
}

export function Pill({ tone, children }: { tone: 'info' | 'warn' | 'error' | 'success' | 'neutral'; children: ReactNode }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}

export function StatusPill({ status }: { status: ClipStatus }) {
  return <Pill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Pill>;
}

export function Notice({ tone, title, children, action }: { tone: 'info' | 'warn' | 'error' | 'success'; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={`notice ${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <strong>{title}</strong>
      {children && <div className="small">{children}</div>}
      {action && <div className="row" style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

export function Axis({ ticks }: { ticks: { pos: number; label: string }[] }) {
  return (
    <div className="axis num" aria-hidden="true">
      {ticks.map((t, i) => <span key={i} style={{ left: `${t.pos * 100}%` }}>{t.label}</span>)}
    </div>
  );
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
