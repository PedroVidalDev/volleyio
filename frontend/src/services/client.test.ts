import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError, OFFLINE_MESSAGE, request } from './client';

function answer(status: number, body: unknown) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })));
}

async function failure(): Promise<ApiError> {
  try {
    await request('/anything');
  } catch (error) {
    if (error instanceof ApiError) return error;
  }
  throw new Error('request did not fail with an ApiError');
}

describe('request', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('says the game cannot be reached when the server does not answer', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const error = await failure();
    expect(error.status).toBe(0);
    expect(error.message).toBe(OFFLINE_MESSAGE);
  });

  it("shows a refusal's message as the server wrote it", async () => {
    answer(401, { message: 'E-mail ou senha incorretos.' });
    expect((await failure()).message).toBe('E-mail ou senha incorretos.');
  });

  it('never shows what came with a server failure', async () => {
    answer(502, { message: 'Bad gateway: upstream connect error' });
    const error = await failure();
    expect(error.status).toBe(502);
    expect(error.message).toBe('Algo deu errado do nosso lado. Tente de novo em instantes.');
  });
});
