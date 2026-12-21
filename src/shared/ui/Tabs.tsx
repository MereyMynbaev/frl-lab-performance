import { cx } from '@/shared/lib/format';

export interface TabItem<K extends string> {
  key: K;
  label: string;
}

export function Tabs<K extends string>({ items, value, onChange }: { items: ReadonlyArray<TabItem<K>>; value: K; onChange: (k: K) => void }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((t) => (
        <button key={t.key} role="tab" aria-selected={t.key === value} className={cx('tab', t.key === value && 'tab--active')} onClick={() => onChange(t.key)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
