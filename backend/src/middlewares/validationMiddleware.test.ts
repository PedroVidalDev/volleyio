import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { guestLoginDto } from '../auth/dtos/guestLogin.dto.js';
import { validateData } from './validationMiddleware.js';

function run(body: unknown) {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  const next = vi.fn();
  validateData(guestLoginDto)({ body } as Request, res as unknown as Response, next as NextFunction);
  return { res, next };
}

describe('validateData', () => {
  it('answers 400 with the schema messages, written for players', () => {
    const { res, next } = run({ name: 'a' });
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Dados inválidos.',
      issues: [{ path: 'name', message: 'O nome precisa ter pelo menos 2 caracteres.' }],
    });
  });

  it("never sends Zod's default text for a missing or mistyped field", () => {
    for (const body of [{}, { name: 42 }]) {
      const { res } = run(body);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Dados inválidos.',
        issues: [{ path: 'name', message: 'Preencha este campo.' }],
      });
    }
  });

  it('passes a valid body on', () => {
    const body = { name: '  Ana  ' };
    const { next } = run(body);
    expect(next).toHaveBeenCalled();
  });
});
