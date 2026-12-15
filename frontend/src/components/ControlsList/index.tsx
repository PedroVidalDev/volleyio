import { CONTROLS } from './consts';

export const ControlsList = () => (
  <ul className="grid gap-1.5 text-sm">
    {CONTROLS.map(({ keys, action }) => (
      <li key={keys} className="flex items-baseline justify-between gap-4">
        <kbd className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-xs text-white/90 ring-1 ring-white/15">
          {keys}
        </kbd>
        <span className="text-right text-white/75">{action}</span>
      </li>
    ))}
  </ul>
);
