import { CONTROLS } from './consts';

export const ControlsList = () => (
  <ul className="grid gap-2 text-sm">
    {CONTROLS.map(({ keys, action }) => (
      <li key={keys} className="flex items-center justify-between gap-4">
        <kbd className="rounded-lg bg-white px-2 py-0.5 font-display text-xs font-semibold text-ink shadow-[0_2px_0_rgb(42_35_64/0.15)] ring-1 ring-ink/12">
          {keys}
        </kbd>
        <span className="text-right text-ink/70">{action}</span>
      </li>
    ))}
  </ul>
);
