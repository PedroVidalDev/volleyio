import type { NextFunction, Request, Response } from 'express';
import type { z } from 'zod';

/**
 * Validates (and normalizes) the JSON body with a Zod schema, answering 400 with the issues.
 * Schemas carry their own messages; a missing or mistyped field gets Zod's default text (in
 * English, for developers), so it is replaced with one for players.
 */
export function validateData(schema: z.ZodType) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        message: 'Dados inválidos.',
        issues: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.code === 'invalid_type' ? 'Preencha este campo.' : issue.message,
        })),
      });
      return;
    }
    req.body = result.data;
    next();
  };
}
