import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { arrangeSankeyColumns, moveSankeyColumn } from '@/lib/sankey-column-order';
import './SankeyColumnOrder.css';

type Column<Key extends string> = { key: Key; label: string; checked?: boolean };

export function useSankeyColumnOrder<Key extends string>(name: string, defaults: readonly Key[], scope = 'default') {
  const storageKey = `adereso_sankey_order_v1:${name}`;
  const [saved, setSaved] = useState<Record<string, unknown>>(() => {
    try {
      const raw: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw as Record<string, unknown>;
    } catch { /* The order still works in memory. */ }
    return {};
  });
  const order = useMemo(() => arrangeSankeyColumns(defaults, saved[scope]), [defaults, saved, scope]);
  const setOrder = (next: readonly Key[]) => {
    const value = { ...saved, [scope]: next };
    setSaved(value);
    try { sessionStorage.setItem(storageKey, JSON.stringify(value)); } catch { /* The order still works in memory. */ }
  };
  return { order, setOrder, resetOrder: () => setOrder(defaults) };
}

export function SankeyColumnList<Key extends string>({ columns, onOrder, onToggle }: {
  columns: Column<Key>[];
  onOrder: (order: Key[]) => void;
  onToggle?: (key: Key, checked: boolean) => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  const pointer = useRef<{ key: Key; pointerId: number; y: number } | null>(null);
  const [dragging, setDragging] = useState<Key | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const move = (from: Column<Key>, to: Column<Key> | undefined) => {
    if (!to || from.key === to.key) return;
    const order = moveSankeyColumn(columns.map(column => column.key), from.key, to.key);
    onOrder(order);
    setAnnouncement(`${from.label}, posición ${order.indexOf(from.key) + 1} de ${order.length}.`);
  };
  const dragMove = (event: PointerEvent<HTMLUListElement>) => {
    const gesture = pointer.current;
    const node = list.current;
    if (!gesture || gesture.pointerId !== event.pointerId || !node) return;
    const column = columns.find(item => item.key === gesture.key);
    if (!column) return;
    if (!dragging && Math.abs(event.clientY - gesture.y) < 5) return;
    setDragging(column.key);
    const bounds = node.getBoundingClientRect();
    if (event.clientY >= bounds.top && event.clientY <= bounds.bottom) {
      if (event.clientY < bounds.top + 22) node.scrollTop -= 18;
      if (event.clientY > bounds.bottom - 22) node.scrollTop += 18;
    }
    const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-sankey-column]');
    if (row && node.contains(row)) move(column, columns.find(item => item.key === row.dataset['sankeyColumn']));
  };
  const stopDrag = () => {
    pointer.current = null;
    setDragging(null);
  };
  return <>
    <p className="sankey-order-hint">{onToggle ? 'Marca las variables y arrástralas para ordenarlas.' : 'Arrastra las columnas o usa las flechas.'}</p>
    <ul ref={list} className="sankey-order-list" aria-label="Orden de las columnas"
      onPointerMove={dragMove} onPointerUp={stopDrag} onPointerCancel={stopDrag} onLostPointerCapture={stopDrag}>
      {columns.map((column, index) => <li key={column.key} data-sankey-column={column.key} data-dragging={dragging === column.key || undefined}>
        <button type="button" className="sankey-order-grip" aria-label={`Arrastrar ${column.label}`}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            pointer.current = { key: column.key, pointerId: event.pointerId, y: event.clientY };
            list.current?.setPointerCapture(event.pointerId);
          }}
          onKeyDown={event => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            move(column, columns[index + (event.key === 'ArrowUp' ? -1 : 1)]);
          }}>
          <GripVertical size={16} aria-hidden="true" />
        </button>
        {onToggle ? <label><input type="checkbox" checked={column.checked === true} onChange={event => onToggle(column.key, event.target.checked)} />{column.label}</label> : <span>{column.label}</span>}
        <div className="sankey-order-arrows">
          <button type="button" aria-label={`Subir ${column.label}`} disabled={index === 0} onClick={() => move(column, columns[index - 1])}><ChevronUp size={14} aria-hidden="true" /></button>
          <button type="button" aria-label={`Bajar ${column.label}`} disabled={index === columns.length - 1} onClick={() => move(column, columns[index + 1])}><ChevronDown size={14} aria-hidden="true" /></button>
        </div>
      </li>)}
    </ul>
    <span className="sr-only" role="status">{announcement}</span>
  </>;
}

export function SankeyOrderControl<Key extends string>({ columns, onOrder, onReset }: {
  columns: Column<Key>[];
  onOrder: (order: Key[]) => void;
  onReset: () => void;
}) {
  return <Popover>
    <PopoverTrigger className="sankey-order-trigger" type="button">Orden de columnas <ChevronDown size={14} aria-hidden="true" /></PopoverTrigger>
    <PopoverContent align="start" focusBackdrop={false} className="sankey-order-popover" aria-label="Orden de columnas">
      <SankeyColumnList columns={columns} onOrder={onOrder} />
      <div className="sankey-order-actions"><button type="button" onClick={onReset}>Restablecer orden</button></div>
    </PopoverContent>
  </Popover>;
}
