import { AudioLines } from 'lucide-react';
import { useId, useRef, useState, useEffect } from 'react';
import './DiioSource.css';

// The mapping identifies the field, not the last writer of the CRM value.
export function DiioSource({ value, field }: { value?: string; field?: string }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const button = trigger.current;
    const tip = hint.current;
    if (!open || !button || !tip) return;
    const close = () => setOpen(false);
    const outside = (event: PointerEvent) => { if (!button.contains(event.target as Node)) close(); };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); close(); }
    };
    // Top layer keeps the hint visible inside scrollers, dialogs and clipped table cells.
    tip.showPopover?.();
    const rect = button.getBoundingClientRect();
    const x = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, rect.left + rect.width / 2 - tip.offsetWidth / 2));
    const above = rect.top > tip.offsetHeight + 14;
    tip.style.left = x + 'px';
    tip.style.top = Math.max(8, above ? rect.top - tip.offsetHeight - 6 : rect.bottom + 6) + 'px';
    tip.style.transformOrigin = (rect.left + rect.width / 2 - x) + 'px ' + (above ? 'bottom' : 'top');
    tip.style.visibility = 'visible';
    window.addEventListener('pointerdown', outside, true);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', escape, true);
    return () => {
      window.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('keydown', escape, true);
    };
  }, [open]);
  return <>
    <button type="button" ref={trigger} className="diio-origin" aria-label="Origen del dato · Diio"
      aria-describedby={open ? id : undefined}
      onPointerEnter={e => { if (e.pointerType === 'mouse') setOpen(true); }}
      onPointerLeave={e => { if (e.pointerType === 'mouse') setOpen(false); }}
      onFocus={e => { if (e.currentTarget.matches(':focus-visible')) setOpen(true); }}
      onBlur={() => setOpen(false)}
      onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}>
      <AudioLines size={13} aria-hidden="true" />
    </button>
    {open && <span popover="manual" role="tooltip" id={id} ref={hint} className="diio-origin-hint">
      {field && <strong>{field}</strong>}
      Diio puede completar este campo desde transcripciones de reuniones. Ves el valor actual de HubSpot.
      {value && <b>{value}</b>}
    </span>}
  </>;
}
