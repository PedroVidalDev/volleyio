import type { AuthLayoutProps } from './types';

/** Sky backdrop with the logo and a sticker card, shared by the login and register pages. */
export const AuthLayout = ({ title, children, footer }: AuthLayoutProps) => (
  <main className="sky-background flex h-full items-center justify-center overflow-y-auto p-6">
    <section className="flex w-full max-w-md flex-col gap-6">
      <h1 className="cartoon-title text-center text-6xl tracking-tight">
        Volley<span className="text-accent">IO</span> 🏐
      </h1>
      <div className="cartoon-panel flex flex-col gap-4 p-6">
        <h2 className="text-2xl font-bold text-ink">{title}</h2>
        {children}
      </div>
      <p className="text-center font-semibold text-ink">{footer}</p>
    </section>
  </main>
);
