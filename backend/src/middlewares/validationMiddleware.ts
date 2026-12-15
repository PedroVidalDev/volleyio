import type { NextFunction, Request, Response } from 'express';
import type { z } from 'zod';

/** Validates (and normalizes) the JSON body with a Zod schema, answering 400 with the issues. */
export function validateData(schema: z.ZodType) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        message: 'Dados inválidos.',
        issues: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
      });
      return;
    }
    req.body = result.data;
    next();
  };
}
