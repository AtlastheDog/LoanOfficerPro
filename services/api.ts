import { CONFIG } from "../config";

/**
 * API client for Rails backend (FE → Rails → ATTOM)
 *
 * Uses CONFIG.BACKEND:
 * - BASE_URL (ex: "http://localhost:3001" OR "" if using Vite proxy)
 * - API_PREFIX (ex: "/api/v1")
 *
 * Recommended dev behavior:
 * - Use relative URLs so Vite proxy forwards "/api" → Rails.
 * - That means BASE_URL can be "" in dev, and API_PREFIX should be "/api/v1".
 */

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

const SESSION_KEY = "loan_officer_pro_session";

const getToken = (): string | null => {
  const session = localStorage.getItem(SESSION_KEY);
  if (!session) return null;

  try {
    const parsed = JSON.parse(session);
    const token = parsed?.token;
    if (!token || typeof token !== "string") return null;
    if (token.startsWith("mock-")) return null;
    return token;
  } catch {
    return null;
  }
};

const normalize = (s: string) => (s.startsWith("/") ? s : `/${s}`);

const buildUrl = (endpoint: string): string => {
  const baseUrl = (CONFIG?.BACKEND?.BASE_URL || "").trim(); // can be "" in dev (proxy)
  const apiPrefix = normalize(CONFIG?.BACKEND?.API_PREFIX || "/api/v1");
  const ep = normalize(endpoint);

  // If caller passes "/api/v1/..." already, don't double-prefix.
  const fullPath = ep.startsWith(apiPrefix) ? ep : `${apiPrefix}${ep}`;

  // If BASE_URL is empty, return relative path (best for Vite proxy)
  return baseUrl ? `${baseUrl}${fullPath}` : fullPath;
};

const getHeaders = (): HeadersInit => {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  return headers;
};

const parseError = async (response: Response): Promise<string> => {
  try {
    const data = await response.json();
    if (typeof data?.error === "string") return data.error;
    if (typeof data?.message === "string") return data.message;
    if (Array.isArray(data?.errors) && data.errors.length > 0) return String(data.errors[0]);
    return response.statusText || "Request failed";
  } catch {
    return response.statusText || "Request failed";
  }
};

const request = async <T>(method: HttpMethod, endpoint: string, body?: any): Promise<T> => {
  const url = buildUrl(endpoint);

  const res = await fetch(url, {
    method,
    headers: getHeaders(),
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!res.ok) {
    const message = await parseError(res);
    throw new Error(message);
  }

  // 204 No Content
  if (res.status === 204) return null as unknown as T;

  const text = await res.text();
  if (!text) return null as unknown as T;

  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
};

export const api = {
  get: async <T>(endpoint: string): Promise<T> => request<T>("GET", endpoint),
  post: async <T>(endpoint: string, body: any): Promise<T> => request<T>("POST", endpoint, body),
  put: async <T>(endpoint: string, body: any): Promise<T> => request<T>("PUT", endpoint, body),
  delete: async <T>(endpoint: string): Promise<T> => request<T>("DELETE", endpoint),
};

export const clearSession = () => {
  localStorage.removeItem(SESSION_KEY);
};
