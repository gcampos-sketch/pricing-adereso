import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export function DealCardSection({ title, icon, shortcut, hint, children }: {
  title: string; icon: ReactNode; shortcut: ReactNode; hint?: ReactNode; children: ReactNode;
}) {
  return <details className="deal-card-section">
    <summary>
      <span className="deal-card-section-icon" aria-hidden="true">{icon}</span>
      <span className="deal-card-section-title">{title}</span>
      <span className="deal-card-section-value">{shortcut}</span>
      <ChevronDown className="deal-card-section-chevron" size={14} aria-hidden="true" />
      {hint && <span className="deal-card-section-hint">{hint}</span>}
    </summary>
    <div className="deal-card-section-body">{children}</div>
  </details>;
}
