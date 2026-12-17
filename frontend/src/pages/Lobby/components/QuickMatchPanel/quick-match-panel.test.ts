import type { PartyView } from '@volleyio/shared';
import { describe, expect, it } from 'vitest';

import { quickMatchSubtitle, searchTitle } from './helpers';

const party: PartyView = {
  id: 'p',
  code: 'ABC234',
  leaderId: 'ana',
  members: [
    { id: 'ana', name: 'Ana', guest: false },
    { id: 'guest-1', name: 'Bia', guest: true },
  ],
  invited: [],
};

describe('quick match copy', () => {
  it('says whether the search is worth PDL', () => {
    expect(quickMatchSubtitle(null, 4, false)).toBe('Ranqueada · 4x4 com jogadores online · vale PDL');
    expect(quickMatchSubtitle(null, 2, true)).toBe('Amistosa · 2x2 com outros convidados · sem PDL');
    expect(quickMatchSubtitle(party, 3, true)).toBe('Amistosa · sua party (2) joga junta · 3x3');
    expect(searchTitle(4, false)).toBe('Buscando 4x4 amistosa…');
  });
});
