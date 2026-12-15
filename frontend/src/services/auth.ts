import { request } from './client';
import type { Session } from './types';

export function login(email: string, password: string): Promise<Session> {
  return request<Session>('/auth/login', { method: 'POST', body: { email, password } });
}

export interface MessageResponse {
  message: string;
}

/** Always answers the same message, whether or not the e-mail has an account. */
export function requestPasswordReset(email: string): Promise<MessageResponse> {
  return request<MessageResponse>('/auth/password/forgot', { method: 'POST', body: { email } });
}

export function resetPassword(token: string, password: string): Promise<MessageResponse> {
  return request<MessageResponse>('/auth/password/reset', { method: 'POST', body: { token, password } });
}
