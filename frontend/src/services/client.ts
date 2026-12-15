import { getToken } from '@/storage/authToken';

/** Backend origin (REST API and Colyseus share the same server). */
export const SERVER_URL: string = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:2567';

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

/** JSON request with the stored Bearer token; throws ApiError with the server's message. */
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
    throw new ApiError(0, 'Servidor indisponível. Verifique se o backend está rodando (npm run dev).');
  }
  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const payload = data as { message?: string; issues?: ApiIssue[] };
    throw new ApiError(response.status, payload.message ?? 'Algo deu errado.', payload.issues ?? []);
  }
  return data as T;
}
