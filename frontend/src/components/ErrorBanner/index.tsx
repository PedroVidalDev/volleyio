import { Info } from 'lucide-react';

import type { ErrorBannerProps } from './types';

export const ErrorBanner = ({ message }: ErrorBannerProps) =>
  message ? (
    <p
      role="alert"
      className="flex animate-pop items-start gap-2.5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-200"
    >
      <Info className="mt-px h-4 w-4 shrink-0" />
      {message}
    </p>
  ) : null;
