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
    // Prefer a base URL, not /api/v1 baked in everywhere
    BASE_URL: getEnv("VITE_API_BASE_URL") || getEnv("VITE_API_URL") || getEnv("REACT_APP_API_URL") || "http://localhost:3001",
    // Keep versioned prefix here so it’s consistent
    API_PREFIX: getEnv("VITE_API_PREFIX") || "/api/v1",
  },

  /**
   * Direct external API mode (local dev only)
   * If you keep this, NEVER enable it in production.
   */
  DIRECT_ATTOM: {
    ENABLED: DIRECT_ATTOM_ENABLED,
    // If enabled, you can optionally provide a key for local testing ONLY
    API_KEY: DIRECT_ATTOM_ENABLED ? (getEnv("VITE_ATTOM_API_KEY") || "") : "",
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

// Convenience helper so your services don’t duplicate string concatenation
export const apiBase = () => `${CONFIG.BACKEND.BASE_URL}${CONFIG.BACKEND.API_PREFIX}`;
