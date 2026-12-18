import { Kbd } from '@/components/Kbd';

import { CHARGE_NOTE, CONTROLS } from './consts';

export const ControlsList = () => (
  <div className="grid gap-3">
    <ul className="grid gap-2 text-sm">
      {CONTROLS.map(({ keys, action }) => (
        <li key={keys} className="flex items-center justify-between gap-4">
          <Kbd>{keys}</Kbd>
          <span className="text-right text-ink/70">{action}</span>
        </li>
      ))}
    </ul>
    <p className="text-xs text-ink/60">{CHARGE_NOTE}</p>
  </div>
);
