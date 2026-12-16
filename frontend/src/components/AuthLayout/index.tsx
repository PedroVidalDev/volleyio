import { Logo } from '@/components/Logo';

import type { AuthLayoutProps } from './types';

/** Form column of the login, register and password pages: a white card with the title, form and footer link. */
export const AuthLayout = ({ title, subtitle, children, footer }: AuthLayoutProps) => (
  <div className="m-auto flex w-full max-w-md animate-rise flex-col gap-6">
    {/* Wide screens show the logo on the game preview; narrow ones have no preview. */}
    <Logo className="self-center text-5xl lg:hidden" />
    <section className="card-panel flex flex-col gap-6 p-8">
      <div>
        <h2 className="font-display text-4xl font-semibold text-ink">{title}</h2>
        <p className="mt-1.5 text-ink-muted">{subtitle}</p>
      </div>
      {children}
      <p className="border-t border-ink/8 pt-5 text-center text-sm text-ink-muted">{footer}</p>
    </section>
  </div>
);
