import { request } from './client';
import type { Session, User } from './types';

export interface RegisterData {
  name: string;
  email: string;
  password: string;
}

export interface ProfileUpdate {
  name?: string;
  email?: string;
  password?: string;
  currentPassword?: string;
}

export function register(data: RegisterData): Promise<Session> {
  return request<Session>('/users', { method: 'POST', body: data });
}

export function getMe(): Promise<User> {
  return request<User>('/users/me');
}

export function updateMe(data: ProfileUpdate): Promise<Session> {
  return request<Session>('/users/me', { method: 'PATCH', body: data });
}
