import { BACKEND_API_URL, CONFIG } from "../config";

// Session key (keep consistent across app)
const SESSION_KEY = "loan_officer_pro_session";

/**
 * Build standard headers for API calls.
 * - Adds Authorization: Bearer <token> when present (non-mock).
 */
const getHeaders = (): HeadersInit => {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const session = localStorage.getItem(SESSION_KEY);
  if (session) {
    try {
      const { token } = JSON.parse(session);
      if (token && !token.startsWith("mock-")) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    } catch {
      // ignore invalid session
    }
  }

  return headers;
};

/**
 * Convert params object -> query string (skips null/undefined/empty-string)
 * Supports arrays by repeating keys: key=a&key=b
 */
const toQueryString = (params?: Record<string, any>): string => {
  if (!params) return "";

  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === null || value === undefined || value === "") return;

    if (Array.isArray(value)) {
      value.forEach((v) => {
        if (v === null || v === undefined || v === "") return;
        search.append(key, String(v));
      });
      return;
    }

    search.set(key, String(value));
  });

  const qs = search.toString();
  return qs ? `?${qs}` : "";
};

/**
 * Build the request URL.
 *
 * FE pattern:
 * - In backend-enabled mode for local dev, use relative "/api" so Vite proxy forwards to Rails.
 * - In production / when not using proxy, use BACKEND_API_URL (e.g., https://api.yourdomain.com/api)
 *
 * Expect endpoints like:
 * - "/v1/auth/login"
 * - "/v1/properties/search"
 * - "/v1/attom/property/expandedprofile"
 */
const buildUrl = (endpoint: string, params?: Record<string, any>) => {
  const safeEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const queryString = toQueryString(params);

  // If backend mode is enabled, default to FE pattern: relative "/api" (Vite proxy in dev).
  // In production, you can set BACKEND_API_URL to include "/api" and it will be used.
  const base =
    CONFIG?.BACKEND?.ENABLED
      ? (BACKEND_API_URL?.trim() ? BACKEND_API_URL.replace(/\/+$/, "") : "/api")
      : "/api";

  return `${base}${safeEndpoint}${queryString}`;
};

type RequestOptions = {
  params?: Record<string, any>;
  headers?: HeadersInit;
};

export const api = {
  get: async <T>(endpoint: string, options: RequestOptions = {}): Promise<T> => {
    const res = await fetch(buildUrl(endpoint, options.params), {
      method: "GET",
      headers: { ...getHeaders(), ...(options.headers || {}) },
    });
    return handleResponse(res);
  },

  post: async <T>(
    endpoint: string,
    body: any,
    options: RequestOptions = {}
  ): Promise<T> => {
    const res = await fetch(buildUrl(endpoint, options.params), {
      method: "POST",
      headers: { ...getHeaders(), ...(options.headers || {}) },
      body: JSON.stringify(body),
    });
    return handleResponse(res);
  },

  put: async <T>(
    endpoint: string,
    body: any,
    options: RequestOptions = {}
  ): Promise<T> => {
    const res = await fetch(buildUrl(endpoint, options.params), {
      method: "PUT",
      headers: { ...getHeaders(), ...(options.headers || {}) },
      body: JSON.stringify(body),
    });
    return handleResponse(res);
  },

  delete: async <T>(endpoint: string, options: RequestOptions = {}): Promise<T> => {
    const res = await fetch(buildUrl(endpoint, options.params), {
      method: "DELETE",
      headers: { ...getHeaders(), ...(options.headers || {}) },
    });
    return handleResponse(res);
  },
};

const handleResponse = async (response: Response) => {
  if (!response.ok) {
    let errorMessage = response.statusText;

    try {
      const errorBody = await response.json();
      // supports either {error:"..."} or {error:{message:"..."}}
      errorMessage =
        errorBody?.error?.message ||
        errorBody?.error ||
        errorBody?.message ||
        errorMessage;
    } catch {
      // ignore
    }

    throw new Error(errorMessage);
  }

  if (response.status === 204) return null as any;
  return response.json();
};
