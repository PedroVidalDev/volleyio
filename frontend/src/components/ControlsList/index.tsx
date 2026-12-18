import { Kbd } from '@/components/Kbd';

import { CONTROLS } from './consts';

export const ControlsList = () => (
  <ul className="grid gap-2 text-sm">
    {CONTROLS.map(({ keys, action }) => (
      <li key={keys} className="flex items-center justify-between gap-4">
        <Kbd>{keys}</Kbd>
        <span className="text-right text-ink/70">{action}</span>
      </li>
    ))}
  </ul>
);
