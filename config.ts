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

/**
 * Backend mode:
 * - If BASE_URL is "" (empty), the app will call relative URLs like "/api/v1/..."
 *   which works great with Vite proxy in local dev.
 * - If BASE_URL is "http://localhost:3001", the app will call Rails directly.
 */
const RAW_BASE_URL =
  getEnv("VITE_API_BASE_URL") ||
  getEnv("VITE_API_URL") ||
  getEnv("REACT_APP_API_URL") ||
  "";

// Normalize base URL:
// - allow empty string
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

// IMPORTANT: Frontend should not hold ATTOM keys.
// Only allow direct ATTOM calls if you *explicitly* opt-in for local dev testing.
const DIRECT_ATTOM_ENABLED =
  getEnv("VITE_DIRECT_ATTOM_ENABLED") === "true" || getEnv("REACT_APP_DIRECT_ATTOM_ENABLED") === "true";

export const CONFIG = {
  /**
   * Backend (Rails API)
   */
  BACKEND: {
    ENABLED: getEnv("VITE_USE_BACKEND") === "true" || getEnv("REACT_APP_USE_BACKEND") === "true",

    // Default to "" (proxy mode). If you set VITE_API_BASE_URL, we’ll use it.
    BASE_URL: normalizeBaseUrl(RAW_BASE_URL),

    // Keep versioned prefix here so it’s consistent.
    API_PREFIX: normalizePrefix(getEnv("VITE_API_PREFIX") || "/api/v1"),

    // Canonical full API base used by api client
    API_URL: "", // computed below
  },

  /**
   * Direct external API mode (local dev only)
   * If you keep this, NEVER enable it in production.
   */
  DIRECT_ATTOM: {
    ENABLED: DIRECT_ATTOM_ENABLED,
    API_KEY: DIRECT_ATTOM_ENABLED ? getEnv("VITE_ATTOM_API_KEY") || "" : "",
  },

  /**
   * Frontend caching (LocalStorage)
   */
  CACHE: {
    ENABLED: true,
    DURATION_MS: 24 * 60 * 60 * 1000,
    PREFIX: "lo_pro_cache_v1_",
  },
} as const;

// Compute API_URL once, after CONFIG exists
// (TypeScript needs this pattern because CONFIG is const)
(Object.assign(CONFIG.BACKEND, {
  API_URL: `${CONFIG.BACKEND.BASE_URL}${CONFIG.BACKEND.API_PREFIX}`,
}) as any);

/**
 * Convenience helper so services don’t duplicate string concatenation.
 * Prefer using CONFIG.BACKEND.API_URL in code, but this is fine too.
 */
export const apiBase = () => CONFIG.BACKEND.API_URL;
