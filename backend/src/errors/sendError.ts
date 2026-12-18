import type { Response } from 'express';

import { AppError } from './AppError.js';

/** Maps domain errors to their HTTP status; anything unexpected becomes a logged 500. */
export function sendError(res: Response, error: unknown): void {
  if (error instanceof AppError) {
    res.status(error.status).json({ message: error.message });
    return;
  }
  console.error(error);
  res.status(500).json({ message: 'Algo deu errado do nosso lado. Tente de novo em instantes.' });
}
