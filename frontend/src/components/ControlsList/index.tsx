import { Kbd } from '@/components/Kbd';

import { CONTROL_TIPS, CONTROLS } from './consts';
import type { ControlsListProps } from './types';

export const ControlsList = ({ withTips = false }: ControlsListProps) => (
  <div className="grid gap-4">
    <ul className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
      {CONTROLS.map(({ keys, action }) => (
        <li key={keys} className="flex items-center gap-2 whitespace-nowrap">
          <Kbd>{keys}</Kbd>
          <span className="text-ink/70">{action}</span>
        </li>
      ))}
    </ul>
    {withTips && (
      <ul className="grid gap-1.5 text-xs text-ink/70">
        {CONTROL_TIPS.map(({ title, text }) => (
          <li key={title}>
            <strong className="font-semibold text-ink">{title}:</strong> {text}
          </li>
        ))}
      </ul>
    )}
  </div>
);
