'use client';

import React, { useRef } from 'react';

/** A shared splitter for mouse, touch and keyboard panel resizing. */
export function PanelResizeHandle({ label, value, min, max, defaultValue, direction = 1, onChange, className = '' }: {
  label: string; value: number; min: number; max: number; defaultValue: number;
  direction?: 1 | -1; onChange: (value: number) => void; className?: string;
}) {
  const drag = useRef<{ x: number; value: number } | null>(null);
  const update = (next: number) => onChange(Math.round(Math.max(min, Math.min(max, next))));
  return <div
    role="separator" tabIndex={0} aria-label={label} aria-orientation="vertical"
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={`${value} pixels`}
    title="Arraste para redimensionar. Use as setas ou dê dois cliques para restaurar."
    className={`absolute inset-y-0 z-20 w-2 cursor-col-resize touch-none select-none rounded hover:bg-primary/15 focus-visible:bg-primary/15 focus-visible:outline-2 focus-visible:outline-primary ${className}`}
    onPointerDown={event => {
      if (event.button !== 0) return;
      event.preventDefault();
      drag.current = { x: event.clientX, value };
      event.currentTarget.focus();
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }}
    onPointerMove={event => { if (drag.current) update(drag.current.value + (event.clientX - drag.current.x) * direction); }}
    onPointerUp={event => { drag.current = null; if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
    onPointerCancel={() => { drag.current = null; }}
    onLostPointerCapture={() => { drag.current = null; }}
    onDoubleClick={() => update(defaultValue)}
    onKeyDown={event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      update(event.key === 'Home' ? min : event.key === 'End' ? max : value + (event.key === 'ArrowRight' ? 1 : -1) * direction * (event.shiftKey ? 40 : 16));
    }}
  ><span aria-hidden="true" className="absolute left-1/2 top-12 h-10 w-0.5 -translate-x-1/2 rounded bg-outline-variant"/></div>;
}
