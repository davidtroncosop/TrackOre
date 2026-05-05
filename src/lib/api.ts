import { userHeaders } from './auth';

const BASE = '/api';

export const api = {
  async get<T = unknown>(path: string): Promise<T> {
    const res = await fetch(`${BASE}${path}`, { headers: userHeaders() });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
  async post<T = unknown>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...userHeaders() },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
  async put<T = unknown>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${BASE}${path}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...userHeaders() },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
  async del(path: string) {
    const res = await fetch(`${BASE}${path}`, { method: 'DELETE', headers: userHeaders() });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },
};
