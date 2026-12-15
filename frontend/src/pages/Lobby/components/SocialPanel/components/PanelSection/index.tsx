import type { PanelSectionProps } from './types';

export const PanelSection = ({ title, aside, children }: PanelSectionProps) => (
  <section className="flex flex-col gap-1.5">
    <h3 className="flex items-center justify-between px-1">
      <span className="eyebrow">{title}</span>
      {aside && <span className="text-xs font-semibold text-ink-muted">{aside}</span>}
    </h3>
    {children}
  </section>
);
