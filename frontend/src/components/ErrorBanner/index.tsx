import type { ErrorBannerProps } from './types';

export const ErrorBanner = ({ message }: ErrorBannerProps) =>
  message ? (
    <p role="alert" className="rounded-xl border-[3px] border-ink bg-red-100 px-4 py-2 text-sm font-bold text-red-700">
      {message}
    </p>
  ) : null;
