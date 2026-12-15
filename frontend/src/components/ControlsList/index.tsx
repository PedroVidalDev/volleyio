import { CONTROLS } from './consts';

export const ControlsList = () => (
  <ul className="grid gap-1.5 text-sm">
    {CONTROLS.map(({ keys, action }) => (
      <li key={keys} className="flex items-baseline justify-between gap-4">
        <kbd className="rounded-lg border-2 border-ink bg-white px-2 py-0.5 font-sans text-xs font-bold text-ink shadow-[0_2px_0_var(--color-ink)]">
          {keys}
        </kbd>
        <span className="text-right font-medium text-ink/75">{action}</span>
      </li>
    ))}
  </ul>
);
