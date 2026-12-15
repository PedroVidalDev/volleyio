import { CircleCheck } from 'lucide-react';

import type { SuccessBannerProps } from './types';

export const SuccessBanner = ({ message }: SuccessBannerProps) =>
  message ? (
    <p
      role="status"
      className="flex animate-pop items-start gap-2.5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200"
    >
      <CircleCheck className="mt-px h-4 w-4 shrink-0" />
      {message}
    </p>
  ) : null;
