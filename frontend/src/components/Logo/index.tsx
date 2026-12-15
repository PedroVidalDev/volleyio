import { Volleyball } from 'lucide-react';

import type { LogoProps } from './types';

/** "VolleyIO" wordmark with a bobbing ball, sized by the font size in className. */
export const Logo = ({ className = '' }: LogoProps) => (
  <h1 className={`flex items-center gap-[0.18em] tracking-tight ${className}`}>
    <span className="cartoon-title">
      Volley<span className="text-accent">IO</span>
    </span>
    <span className="inline-flex animate-float rounded-full bg-white p-[0.08em] text-ink shadow-[0_0.06em_0_var(--color-ink)] ring-[0.05em] ring-ink">
      <Volleyball className="h-[0.62em] w-[0.62em]" strokeWidth={2.4} />
    </span>
  </h1>
);
