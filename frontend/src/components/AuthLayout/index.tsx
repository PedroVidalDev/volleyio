import { Logo } from '@/components/Logo';

import { AUTH_HIGHLIGHTS } from './consts';
import type { AuthLayoutProps } from './types';

/** Sky backdrop with the brand on one side and the form card on the other (login and register). */
export const AuthLayout = ({ title, subtitle, children, footer }: AuthLayoutProps) => (
  <main className="sky-background flex h-full justify-center overflow-y-auto p-6">
    <section className="my-auto grid w-full max-w-4xl items-center gap-10 md:grid-cols-[1.1fr_1fr]">
      <div className="flex animate-rise flex-col items-center gap-5 text-center md:items-start md:text-left">
        <Logo className="text-6xl md:text-7xl" />
        <p className="max-w-sm text-lg font-medium text-ink/80">
          Vôlei arcade em 3D: mire, corra, salte e corte — a bola vai exatamente para onde você mira.
        </p>
        <ul className="hidden flex-wrap gap-2 md:flex">
          {AUTH_HIGHLIGHTS.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-2 rounded-full bg-white/75 px-3.5 py-1.5 text-sm font-semibold text-ink shadow-sm backdrop-blur"
            >
              <Icon className="h-4 w-4 text-team-a" />
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div className="glass-panel flex animate-pop flex-col gap-5 p-7 [animation-delay:80ms]">
        <div>
          <h2 className="font-display text-3xl font-semibold text-ink">{title}</h2>
          <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
        </div>
        {children}
        <p className="border-t border-ink/8 pt-4 text-center text-sm text-ink/70">{footer}</p>
      </div>
    </section>
  </main>
);
