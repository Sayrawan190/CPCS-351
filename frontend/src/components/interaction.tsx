import { useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { CircleHelp } from 'lucide-react';
import { useAppearance } from '../app/appearance-context';
import { IconButton } from './controls';

export function Tooltip({
  label,
  children,
}: {
  label: string;
  children: string;
}) {
  const id = useId();
  const [dismissed, setDismissed] = useState(false);
  return (
    <span
      className="ui-tooltip"
      data-dismissed={dismissed}
      onPointerEnter={() => setDismissed(false)}
      onFocus={() => setDismissed(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          setDismissed(true);
        }
      }}
    >
      <IconButton
        label={label}
        aria-describedby={id}
        onClick={() => setDismissed(false)}
      >
        <CircleHelp size={18} aria-hidden="true" />
      </IconButton>
      <span role="tooltip" id={id} className="ui-tooltip-text">
        {children}
      </span>
    </span>
  );
}

type Tab = { id: string; label: string; content: ReactNode };

export function Tabs({
  label,
  items,
}: {
  label: string;
  items: readonly [Tab, ...Tab[]];
}) {
  const id = useId();
  const { language } = useAppearance();
  const [selected, setSelected] = useState(items[0].id);
  const controls = useRef<(HTMLButtonElement | null)[]>([]);
  const active = items.some((item) => item.id === selected)
    ? selected
    : items[0].id;

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const direction = language === 'ar' ? -1 : 1;
    const offsets = { ArrowRight: direction, ArrowLeft: -direction };
    let next: number;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      next = (index + offsets[event.key] + items.length) % items.length;
    } else return;
    event.preventDefault();
    const item = items[next];
    if (item) {
      setSelected(item.id);
      controls.current[next]?.focus();
    }
  }

  return (
    <div>
      <div className="ui-tabs" role="tablist" aria-label={label}>
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            ref={(element) => {
              controls.current[index] = element;
            }}
            id={id + '-tab-' + item.id}
            aria-selected={active === item.id}
            tabIndex={active === item.id ? 0 : -1}
            aria-controls={id + '-panel-' + item.id}
            onClick={() => setSelected(item.id)}
            onKeyDown={(event) => move(event, index)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={id + '-panel-' + item.id}
          aria-labelledby={id + '-tab-' + item.id}
          hidden={item.id !== active}
          tabIndex={0}
          className="ui-tab-panel"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
