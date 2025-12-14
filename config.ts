/**
 * Application Configuration
 *
 * SECURITY:
 * - Do NOT expose paid/secret API keys (ATTOM, Gemini) to the frontend in production.
 * - Preferred architecture: Frontend -> Rails API -> ATTOM/Gemini
 */

// Helper: Vite env access (works in browser)
const viteEnv = (key: string): string | undefined => {
  try {
    // @ts-ignore
    return typeof import.meta !== "undefined" && import.meta.env ? import.meta.env[key] : undefined;
  } catch {
    return undefined;
  }
};

// Optional fallback for non-Vite environments (mostly useful in tests/node)
const nodeEnv = (key: string): string | undefined => {
  // @ts-ignore
  return typeof process !== "undefined" && process.env ? process.env[key] : undefined;
};

const getEnv = (key: string): string | undefined => viteEnv(key) ?? nodeEnv(key);

// Normalize base URL:
// - allow empty string (proxy mode)
// - if provided, remove trailing slash to avoid "//api/v1"
const normalizeBaseUrl = (url: string) => {
  if (!url) return "";
  return url.endsWith("/") ? url.slice(0, -1) : url;
};

// Normalize prefix to always start with "/"
const normalizePrefix = (prefix: string) => {
  if (!prefix) return "/api/v1";
  return prefix.startsWith("/") ? prefix : `/${prefix}`;
};

// Backend mode (Rails API)
const BACKEND_ENABLED =
  getEnv("VITE_USE_BACKEND") === "true" || getEnv("REACT_APP_USE_BACKEND") === "true";

const RAW_BASE_URL =
  getEnv("VITE_API_BASE_URL") ||
  getEnv("VITE_API_URL") ||
  getEnv("REACT_APP_API_URL") ||
  "";

// IMPORTANT: for local dev with Vite proxy, leave BASE_URL as "" (empty)
const BACKEND_BASE_URL = normalizeBaseUrl(RAW_BASE_URL);
const BACKEND_API_PREFIX = normalizePrefix(getEnv("VITE_API_PREFIX") || "/api/v1");

// This is what your api client should use:
export const BACKEND_API_URL = `${BACKEND_BASE_URL}${BACKEND_API_PREFIX}`;

// Direct ATTOM mode (local dev only; NOT recommended for prod)
const DIRECT_ATTOM_ENABLED =
  getEnv("VITE_DIRECT_ATTOM_ENABLED") === "true" || getEnv("REACT_APP_DIRECT_ATTOM_ENABLED") === "true";

export const CONFIG = {
  BACKEND: {
    ENABLED: BACKEND_ENABLED,
    BASE_URL: BACKEND_BASE_URL,
    API_PREFIX: BACKEND_API_PREFIX,
  },

  DIRECT_ATTOM: {
    ENABLED: DIRECT_ATTOM_ENABLED,
    API_KEY: DIRECT_ATTOM_ENABLED ? getEnv("VITE_ATTOM_API_KEY") || "" : "",
  },

  CACHE: {
    ENABLED: true,
    DURATION_MS: 24 * 60 * 60 * 1000,
    PREFIX: "lo_pro_cache_v1_",
  },
} as const;

// Convenience helper if you like it
export const apiBase = () => BACKEND_API_URL;
