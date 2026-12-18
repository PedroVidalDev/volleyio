import { getToken } from '@/storage/authToken';

/** Backend origin (REST API and Colyseus share the same server). */
export const SERVER_URL: string = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:2567';

/** Shown when the game cannot be reached at all (player offline, or the server down). */
export const OFFLINE_MESSAGE = 'Não foi possível conectar ao jogo. Confira sua internet e tente de novo em instantes.';
/** Shown for a server failure: whatever came with it (a crash, a proxy page) is not for players. */
const SERVER_FAILURE_MESSAGE = 'Algo deu errado do nosso lado. Tente de novo em instantes.';

export interface ApiIssue {
  path: string;
  message: string;
}

/** Error answered by the API, with its status and (for validation errors) per-field issues. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly issues: ApiIssue[] = [],
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
}

/**
 * JSON request with the stored Bearer token; throws ApiError with the server's message for a
 * refused request (4xx, written for players), and a message of our own otherwise.
 */
export async function request<T>(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`${SERVER_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, OFFLINE_MESSAGE);
  }
  const data: unknown = await response.json().catch(() => ({}));
  if (response.status >= 500) throw new ApiError(response.status, SERVER_FAILURE_MESSAGE);
  if (!response.ok) {
    const payload = data as { message?: string; issues?: ApiIssue[] };
    throw new ApiError(response.status, payload.message ?? 'Algo deu errado. Tente novamente.', payload.issues ?? []);
  }
  return data as T;
}
