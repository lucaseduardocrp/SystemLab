import type { ReactNode } from 'react';

export interface TabItem<T extends string> { id: T; label: ReactNode; icon?: ReactNode }

export function Tabs<T extends string>({ items, value, onChange, label }: { items: TabItem<T>[]; value: T; onChange: (id: T) => void; label: string }) {
  return (
    <div className="side-tabs" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button key={item.id} type="button" role="tab" aria-selected={value === item.id} className={value === item.id ? 'active' : ''} onClick={() => onChange(item.id)}>
          {item.icon}{item.label}
        </button>
      ))}
    </div>
  );
}
