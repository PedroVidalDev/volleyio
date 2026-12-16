import { lazy, Suspense } from 'react';

import { Logo } from '@/components/Logo';

import { PREVIEW_HIGHLIGHTS } from './consts';

/** three.js loads after the form is already usable. */
const ShowcaseView = lazy(() =>
  import('@/game/showcase/ShowcaseView').then((module) => ({ default: module.ShowcaseView })),
);

/** Left banner: the live bots match with the pitch for the game at the bottom. */
export const GamePreview = () => (
  <aside className="flex w-[56%] p-3">
    <div className="arena-background relative flex-1 overflow-hidden rounded-[1.75rem]">
      <Suspense fallback={null}>
        <ShowcaseView className="absolute inset-0" />
      </Suspense>
      {/* Shades keep the logo and the text readable over any part of the court. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-linear-to-b from-ink/50 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-ink via-ink/70 to-transparent" />

      <Logo className="absolute top-7 left-8 text-5xl" />

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-10 text-white">
        <p className="eyebrow text-accent">Vôlei arcade 3D multiplayer</p>
        <h2 className="font-display text-5xl leading-[1.05] font-bold">Mire, salte e corte.</h2>
        <p className="max-w-lg text-lg text-white/85">
          A bola vai exatamente para onde você mira. Monte sua party com amigos, encare jogadores online ou treine com
          bots.
        </p>
        <ul className="mt-1 flex flex-wrap gap-2">
          {PREVIEW_HIGHLIGHTS.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 text-sm font-semibold ring-1 ring-white/20 backdrop-blur"
            >
              <Icon className="h-4 w-4 text-accent" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  </aside>
);
